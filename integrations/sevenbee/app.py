from __future__ import annotations
import base64, hashlib, hmac, json, math, os, sqlite3, statistics, threading, time, urllib.request, urllib.error, webbrowser
from dataclasses import dataclass, asdict
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse, urlencode
from memory_paths import resolve_paths
from circular_memory import configure, guard, recycle, physical_bytes, MAX_BYTES
from paper_account import PaperAccount
from paper_ledger_view import CachedPaperLedgerView
from synthetic_signals import DEFINITIONS as LEGACY_DEFINITIONS
from btc_robots import definitions, signals as btc_signals
DEFINITIONS=definitions(LEGACY_DEFINITIONS)
from collective_adapter import CollectiveMemory, decide

ROOT=Path(__file__).resolve().parent

def load_dotenv(path):
    p=Path(path)
    if not p.exists(): return
    for line in p.read_text(encoding='utf-8-sig').splitlines():
        line=line.strip()
        if not line or line.startswith('#') or '=' not in line: continue
        k,v=line.split('=',1); k=k.strip(); v=v.strip().strip('\"').strip("'")
        if k and k not in os.environ: os.environ[k]=v

load_dotenv(ROOT/'.env')
CFG=json.loads((ROOT/'config.json').read_text(encoding='utf-8'))
CFG.update(resolve_paths())
STATE={'mode':'PAPER','running':False,'cycleBusy':False,'market':{},'bees':[],'consensus':{},'memory':{},'last_action':None,'error':None,'started':time.time(),'history':{},'crypto':{'credentialsLoaded':False,'connected':False,'provider':'Crypto.com Exchange'},'cryptoPublic':{'state':'IDLE','connected':False},'localMemory':{'connected':False},'vfb':{'enabled':True,'connected':False,'mode':'neutral'}}
LOCK=threading.Lock()

def sha256(path:Path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for b in iter(lambda:f.read(4*1024*1024),b''): h.update(b)
    return h.hexdigest()

class MasterMemory:
    """Strict read-only adapter. Never creates/migrates/writes the V8 database."""
    def __init__(self,path): self.path=Path(path) if path else None; self.hash0=None
    def connect(self):
        if self.path is None or not self.path.is_file(): raise FileNotFoundError(str(self.path))
        # mode=ro forbids writes while still seeing a normal SQLite database.
        db=sqlite3.connect(f'file:{self.path.as_posix()}?mode=ro', uri=True, timeout=5)
        db.execute('PRAGMA query_only=ON')
        return db
    def inspect(self):
        if self.path is None or not self.path.is_file(): return {'available':False,'path':str(self.path) if self.path else None,'reason':'NOT_FOUND'}
        self.hash0=None
        with self.connect() as db:
            tables={r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
            out={'available':True,'path':str(self.path),'hash':None,'readOnly':True,'verification':'SQLITE_MODE_RO','tables':sorted(tables)}
            if 'strategic_learning' in tables:
                out['strategicExperiences']=db.execute('SELECT COUNT(*) FROM strategic_learning').fetchone()[0]
            if 'universal_memory' in tables:
                out['universalEntries']=db.execute('SELECT COUNT(*) FROM universal_memory').fetchone()[0]
            if 'observations' in tables:
                out['observations']=db.execute('SELECT COUNT(*) FROM observations').fetchone()[0]
            return out
    def knowledge(self,instrument):
        result={'strategies':{},'experiences':[],'universal':[]}
        if self.path is None or not self.path.is_file(): return result
        with self.connect() as db:
            tables={r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
            if 'strategic_learning' in tables:
                rows=db.execute("SELECT ticker,action,strategy_id,learning_reward,monetary_pnl,prediction_error,timing FROM strategic_learning ORDER BY recorded_at DESC LIMIT 2000").fetchall()
                for t,a,s,r,p,e,timing in rows:
                    key=s or 'UNKNOWN'; d=result['strategies'].setdefault(key,{'n':0,'reward':0.0,'pnl':0.0,'error':0.0})
                    d['n']+=1; d['reward']+=float(r or 0); d['pnl']+=float(p or 0); d['error']+=abs(float(e or 0))
                    result['experiences'].append({'ticker':t,'action':a,'strategy':key,'reward':r,'pnl':p,'error':e,'timing':timing})
                for d in result['strategies'].values():
                    n=max(1,d['n']); d['reward']/=n; d['pnl']/=n; d['error']/=n
            if 'universal_memory' in tables:
                rows=db.execute("SELECT memory_key,category,quality,uses,payload_json FROM universal_memory ORDER BY quality DESC,uses DESC LIMIT 256").fetchall()
                for k,c,q,u,p in rows:
                    try: payload=json.loads(p or '{}')
                    except: payload={}
                    result['universal'].append({'key':k,'category':c,'quality':q,'uses':u,'payload':payload})
        return result
    def unchanged(self):
        return bool(self.hash0 and self.path and self.path.is_file() and sha256(self.path)==self.hash0)

class LocalMemory:
    def __init__(self,path):
        p=Path(path); self.path=p if p.is_absolute() else ROOT/p; self.path.parent.mkdir(parents=True,exist_ok=True)
        if not self.path.is_file():raise RuntimeError('MEMORY_OFFLINE: no empty 7BEE fallback')
        self.db=sqlite3.connect(self.path.as_uri()+'?mode=rw',uri=True,check_same_thread=False)
        self.lock=threading.RLock()
        self.db.execute('PRAGMA journal_mode=WAL')
        self.db.execute('PRAGMA synchronous=FULL')
        self.db.executescript('''CREATE TABLE IF NOT EXISTS decisions(id INTEGER PRIMARY KEY,ts REAL,instrument TEXT,mode TEXT,price REAL,action TEXT,confidence REAL,detail_json TEXT); CREATE TABLE IF NOT EXISTS trades(id INTEGER PRIMARY KEY,ts REAL,mode TEXT,instrument TEXT,side TEXT,price REAL,notional REAL,fee REAL,pnl REAL,status TEXT,external_id TEXT,detail_json TEXT); CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT);'''); self.db.commit()
        configure(self.db, MAX_BYTES)
    def add_decision(self,*x):
        with self.lock:
            guard(self.db,len(json.dumps(x).encode()))
            recycle(self.db,'decisions',288,48)
            with self.db:
                self.db.execute('INSERT INTO decisions(ts,instrument,mode,price,action,confidence,detail_json) VALUES(?,?,?,?,?,?,?)',x)
            recycle(self.db,'decisions',288,48)
    def add_trade(self,*x):
        with self.lock:
            guard(self.db,len(json.dumps(x).encode()))
            with self.db:
                self.db.execute('INSERT INTO trades(ts,mode,instrument,side,price,notional,fee,pnl,status,external_id,detail_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)',x)
    def summary(self):
        n=self.db.execute('SELECT COUNT(*) FROM decisions').fetchone()[0]; t=self.db.execute('SELECT COUNT(*) FROM trades').fetchone()[0]; pnl=self.db.execute('SELECT COALESCE(SUM(pnl),0) FROM trades').fetchone()[0]
        return {'decisions':n,'trades':t,'pnl':pnl,'path':str(self.path)}

class CryptoCom:
    def __init__(self):
        self.env=os.getenv('CRYPTOCOM_ENV','production').lower(); self.base='https://api.crypto.com/exchange/v1' if self.env!='uat' else 'https://uat-api.3ona.co/exchange/v1'
        self.key=os.getenv('CRYPTOCOM_API_KEY',''); self.secret=os.getenv('CRYPTOCOM_API_SECRET','')
    def call(self,method,params=None,private=False):
        params=params or {}
        if not private:
            # Crypto.com Exchange v1 public REST methods are GET requests.
            # Do not send the WebSocket/private JSON envelope to public REST endpoints.
            from urllib.parse import urlencode
            url=f'{self.base}/{method}'
            if params:
                url += '?' + urlencode(params)
            req=urllib.request.Request(url,headers={'Accept':'application/json','User-Agent':'DNA-Market-Helix-7BEE/1.1'},method='GET')
            with urllib.request.urlopen(req,timeout=12) as r:
                return json.loads(r.read())
        body={'id':str(int(time.time()*1000)%10_000_000_000),'method':method,'params':params,'nonce':str(int(time.time()*1000))}
        if not self.key or not self.secret: raise RuntimeError('CRYPTO.COM API credentials missing')
        body['api_key']=self.key; body['sig']=self.sign(body)
        req=urllib.request.Request(f'{self.base}/{method}',data=json.dumps(body).encode(),headers={'Content-Type':'application/json'},method='POST')
        with urllib.request.urlopen(req,timeout=12) as r: return json.loads(r.read())
    def sign(self,b):
        def flat(o,level=0):
            if level>=3:return str(o)
            if isinstance(o,dict):return ''.join(str(k)+flat(o[k],level+1) for k in sorted(o))
            if isinstance(o,list):return ''.join(flat(x,level+1) for x in o)
            if o is None:return 'null'
            return str(o)
        payload=b['method']+str(b['id'])+self.key+flat(b.get('params',{}))+str(b['nonce'])
        return hmac.new(self.secret.encode(),payload.encode(),hashlib.sha256).hexdigest()
    def ticker(self,instrument):
        # REST public ticker. Instrument names are discovered/validated by Crypto.com.
        data=self.call('public/get-tickers',{'instrument_name':instrument})
        if int(data.get('code',0))!=0: raise RuntimeError(data.get('message') or str(data))
        r=data.get('result',{}); d=r.get('data',r)
        if isinstance(d,list): d=d[0] if d else {}
        price=float(d.get('a') or d.get('k') or d.get('last_price') or d.get('p') or 0)
        return {'instrument':instrument,'price':price,'raw':d,'ts':time.time()}
    def candles(self,instrument,timeframe='1m',count=500):
        # Crypto.com public/get-candlestick. Request up to the configured history
        # and paginate backwards if the server returns fewer rows.
        wanted=max(20,int(count)); by_ts={} ; end_ts=None
        while len(by_ts)<wanted:
            ask=min(500,wanted-len(by_ts))
            params={'instrument_name':instrument,'timeframe':timeframe,'count':ask}
            if end_ts is not None: params['end_ts']=end_ts
            data=self.call('public/get-candlestick',params)
            if int(data.get('code',0))!=0: raise RuntimeError(data.get('message') or str(data))
            result=data.get('result') or {}; rows=result.get('data') or []
            if not rows: break
            oldest=None
            for x in rows:
                try:
                    ts=int(x.get('t')); by_ts[ts]={'t':ts,'o':float(x['o']),'h':float(x['h']),'l':float(x['l']),'c':float(x['c']),'v':float(x.get('v') or 0)}
                    oldest=ts if oldest is None else min(oldest,ts)
                except (KeyError,TypeError,ValueError): pass
            if oldest is None: break
            nxt=oldest-1
            if end_ts==nxt: break
            end_ts=nxt
        return [by_ts[k] for k in sorted(by_ts)][-wanted:]
    def test_private_connection(self):
        # NOTE (V1.8 fix): earlier versions signed a GET to
        # https://wapi.crypto.com/v1/crypto-account using Cdc-Api-Key/-Timestamp/-Signature
        # headers. That host/path/signature scheme does not exist on the real Crypto.com
        # Exchange API and always failed regardless of whether the keys were valid.
        # The real, documented way to verify private credentials without touching
        # trading is a signed POST to private/user-balance on the same v1 JSON-RPC
        # endpoint used by create_market_order (see call()/sign() above).
        loaded=bool(self.key and self.secret)
        diag={
            'credentialsLoaded':loaded,
            'apiKeyLength':len(self.key),
            'secretLength':len(self.secret),
            'apiKeyFingerprint':hashlib.sha256(self.key.encode('utf-8')).hexdigest()[:8] if self.key else None,
            'secretFingerprint':hashlib.sha256(self.secret.encode('utf-8')).hexdigest()[:8] if self.secret else None,
            'endpoint':self.base,
            'method':'POST',
            'path':'private/user-balance',
            'signatureScheme':'HMAC-SHA256 / Hex (Exchange v1 JSON-RPC)',
            'clockEpochMs':int(time.time()*1000),
            'env':'production' if self.env!='uat' else 'uat'
        }
        if not loaded:
            return {'connected':False,'credentialsLoaded':False,'provider':'Crypto.com Exchange','state':'NO_KEYS','error':'API credentials missing','diagnostic':diag}
        try:
            data=self.call('private/user-balance',{},True)
            code=int(data.get('code',-1)) if isinstance(data,dict) else -1
            ok=(code==0)
            out={'connected':ok,'credentialsLoaded':True,'provider':'Crypto.com Exchange','state':'ON' if ok else 'OFF','diagnostic':diag}
            if ok:
                result=data.get('result') or {}
                accounts=result.get('data') or []
                out['walletCount']=len(accounts) if isinstance(accounts,list) else None
            else:
                out['error']=str(data.get('message') or ('code '+str(code)))
                out['response']={k:data[k] for k in ('code','message') if isinstance(data,dict) and k in data}
            return out
        except Exception as e:
            return {'connected':False,'credentialsLoaded':True,'provider':'Crypto.com Exchange','state':'OFF','error':str(e),'diagnostic':diag}
    def create_market_order(self,instrument,side,notional_usd):
        params={'instrument_name':instrument,'side':side,'type':'MARKET'}
        if side=='BUY': params['notional']=f'{notional_usd:.8f}'
        else: raise RuntimeError('LIVE SELL requires explicit base quantity; disabled in V1 safety gate')
        return self.call('private/create-order',params,True)

class VFBExternal:
    """External, read-only VFBquery adapter. Failure is neutral/fail-open."""
    def __init__(self):
        self.base=CFG.get('vfb_base','https://v3-cached.virtualflybrain.org').rstrip('/')
        self.cache=None; self.cache_ts=0.0; self.refresh_lock=threading.Lock()
    def _get(self,path,params=None,timeout=8):
        url=self.base+path
        if params: url += '?' + urlencode(params)
        req=urllib.request.Request(url,headers={'Accept':'application/json','User-Agent':'DNA-Market-Helix-7BEE/1.4'})
        with urllib.request.urlopen(req,timeout=timeout) as r:
            raw=r.read()
            try: return json.loads(raw)
            except Exception: return raw.decode('utf-8','replace')
    def refresh(self,force=False):
        with self.refresh_lock:
            return self._refresh_locked(force)
    def _refresh_locked(self,force=False):
        ttl=min(3600,max(60,float(CFG.get('vfb_cache_seconds',86400)))) if self.cache and self.cache.get('connected') else 30
        if self.cache and not force and time.time()-self.cache_ts < ttl: return self.cache
        out={'enabled':True,'connected':False,'mode':'neutral','source':'VFBquery','base':self.base}
        try:
            health=self._get('/health',timeout=5)
            # Structural query only. It never receives account/order data and never places trades.
            conn=self._get('/query_connectivity',{'upstream_type':'Kenyon cell','downstream_type':'mushroom body output neuron'},timeout=12)
            def weights(x):
                vals=[]
                if isinstance(x,dict):
                    for k,v in x.items():
                        if str(k).lower() in ('weight','synapses','synapse_count','n_synapses'):
                            try: vals.append(float(v))
                            except: pass
                        vals.extend(weights(v))
                elif isinstance(x,list):
                    for v in x: vals.extend(weights(v))
                return vals
            ws=weights(conn); total=sum(w for w in ws if w>0); n=len([w for w in ws if w>0])
            # bounded topology gain: neutral at 1.0, never a BUY/SELL signal itself
            gain=1.0 if not ws else max(.90,min(1.10,1.0 + math.tanh(math.log1p(total)/12.0)*0.10))
            out.update({'connected':True,'mode':'connectome-informed','health':str(health)[:40],'circuit':'Kenyon cell -> mushroom body output neuron','weightsFound':n,'synapticWeightSum':round(total,3),'topologyGain':round(gain,4),'updated':time.time()})
        except Exception as e:
            out.update({'error':str(e),'topologyGain':1.0,'updated':time.time()})
        self.cache=out; self.cache_ts=time.time(); out.update(automatic=True,retrySeconds=3600 if out.get('connected') else 30); return out
    def modulate(self,score):
        st=self.refresh(); gain=float(st.get('topologyGain',1.0)) if st.get('connected') else 1.0
        return max(-1.0,min(1.0,score*gain)), st

@dataclass
class Bee:
    id:str
    strategy:str
    action:str='WAIT'
    confidence:float=0.0
    score:float=0.0
    memory_weight:float=0.0
    reason:str=''
    strategy_score:float=0.0
    rct_state:str='OBSERVE'
    rct_score:float=0.0
    vfb_score:float=0.0
    memory_samples:int=0
    memory_source:str="SEVENBEE_EXECUTED_RESULTS"

def ema(v,n):
    if not v:return 0
    a=2/(n+1); x=v[0]
    for y in v[1:]:x=a*y+(1-a)*x
    return x

def rsi(v,n=14):
    if len(v)<n+1:return 50
    d=[v[i]-v[i-1] for i in range(1,len(v))][-n:]; g=sum(max(x,0) for x in d)/n; l=sum(max(-x,0) for x in d)/n
    return 100 if l==0 else 100-100/(1+g/l)

class Engine:
    def __init__(self):
        self.synthetic_definitions=DEFINITIONS; self.candles=[]; self.master=MasterMemory(CFG['master_memory']); self.local=LocalMemory(CFG['local_memory']); STATE['localMemory']={'connected':True,'state':'ON','path':str(self.local.path)}; self.api=CryptoCom(); self.vfb=VFBExternal(); self.rct_states={}; self.rct_ticks={}; self.prices=[]; self.history_bootstrapped=False; self.position=0.0; self.cash=float(CFG['paper_capital_usd']); self.entry=0.0; self.stop=False
        self.collective_memory=CollectiveMemory(self.local); self.paper_account=PaperAccount(self.local,CFG)
        saved=self.paper_account.state();self.cash=saved['cash'];self.position=saved['quantity'];self.entry=saved['entry_cost']/self.position if self.position else 0.0
        STATE['paperAccount']=saved
        STATE['memory']={'available':False,'path':CFG['master_memory'],'readOnly':True,'decisionAuthority':False,'required':False,'verification':'OPTIONAL_CONTEXT_NOT_LOADED'}
        self.knowledge={'strategies':{},'experiences':[],'universal':[]}
        STATE['decisionPolicy']={'owner':'SEVENBEE','architecture':'SEVENBEE_AUTONOMOUS_V1','helixRequired':False,'scope':'PAPER_ONLY','positionPolicy':'ONE_LONG_POSITION_OWNER_EXIT','entryArbitration':'FIRST_SIGNAL_IN_ST_MACD_SMA_ORDER','confidenceValidated':False}
        STATE['robots']=[{'family':family,'connected':True,'scope':'PAPER_ONLY','beeIds':[d['beeAssignment'][0] for d in self.synthetic_definitions if d['family']==family]} for family in dict.fromkeys(d['family'] for d in self.synthetic_definitions)]
        STATE['vfb']={'enabled':False,'connected':False,'mode':'BYPASSED_AUTONOMOUS_ROBOTS','decisionAuthority':False}
    def _warm_vfb(self):
        # Independent of trading cycles and memory commits, including OBSERVE mode.
        while not self.stop:
            st=self.vfb.refresh()
            with LOCK: STATE['vfb']=st
            time.sleep(5)
    def bootstrap_history(self):
        rows=self.api.candles(CFG['instrument'],CFG.get('candle_timeframe','1m'),int(CFG.get('historical_candles',500)))
        self.candles=[x for x in rows if x['t']+60000<=time.time()*1000]
        self.prices=[float(x['c']) for x in self.candles if float(x.get('c') or 0)>0]
        self.prices=self.prices[-int(CFG.get('historical_candles',500)):]
        self.history_bootstrapped=len(self.prices)>0
        STATE['history']={'loaded':len(self.prices),'requested':int(CFG.get('historical_candles',500)),'timeframe':CFG.get('candle_timeframe','1m'),'ready':len(self.prices)>=50}
        if not self.prices: raise RuntimeError('Crypto.com returned no candlestick history')
    def prior(self,name):
        vals=[]
        for k,d in self.knowledge.get('strategies',{}).items():
            if name.lower().split()[0] in k.lower(): vals.append(max(-1,min(1,d['reward']*20 + d['pnl']*.1 - d['error']*2)))
        return statistics.mean(vals) if vals else 0.0
    def rct(self,bid,strategy_score,confidence,risk,has_position):
        """7BEE transposition of the V8.38 RCT behavioural state machine.
        IMPORTANT: strategy evidence enters RCT first. VFB is applied only AFTER this method.
        """
        state=self.rct_states.get(bid,'OBSERVE')
        age=self.rct_ticks.get(bid,0)+1
        strength=min(1.0,abs(float(strategy_score)))
        certainty=min(1.0,max(0.0,float(confidence)))
        risk=max(0.0,min(1.0,float(risk)))

        if has_position:
            if risk>.78 or strategy_score<-.34: nxt='WITHDRAW'
            elif state in ('COMMIT','APPROACH','WAIT'): nxt='EXPERIENCE'
            elif state=='WITHDRAW': nxt='RECOVER'
            else: nxt='EXPERIENCE' if strength>.50 else 'RECONSIDER'
        elif state=='WITHDRAW':
            nxt='RECOVER'
        elif state=='RECOVER':
            nxt='OBSERVE'
        elif state=='OBSERVE':
            nxt='EXPLORE' if certainty>.36 else 'OBSERVE'
        elif state=='EXPLORE':
            nxt='APPROACH' if strength>.40 and risk<.76 else ('OBSERVE' if strength<.27 else 'EXPLORE')
        elif state=='APPROACH':
            nxt='WAIT' if certainty>.42 and strength>.46 and risk<.70 else ('WITHDRAW' if risk>.78 else 'APPROACH')
        elif state=='WAIT':
            nxt='COMMIT' if certainty>.50 and strength>.50 and risk<.66 else ('RECONSIDER' if risk>.76 or strength<.32 else 'WAIT')
        elif state=='COMMIT':
            nxt='EXPERIENCE'
        elif state=='EXPERIENCE':
            nxt='RECONSIDER'
        elif state=='RECONSIDER':
            nxt='APPROACH' if strength>.44 and risk<.68 else 'OBSERVE'
        else:
            nxt='OBSERVE'

        if nxt!=state:
            age=0
        self.rct_states[bid]=nxt
        self.rct_ticks[bid]=age

        # Behavioural gate. RCT does not invent market evidence; it controls commitment.
        factor={
            'OBSERVE':.18,'EXPLORE':.35,'APPROACH':.62,'WAIT':.48,
            'COMMIT':1.00,'EXPERIENCE':.82,'RECONSIDER':.42,
            'WITHDRAW':.90,'RECOVER':.20
        }.get(nxt,.25)
        rct_score=float(strategy_score)*factor
        if nxt=='WITHDRAW' and has_position:
            rct_score=-max(.55,abs(float(strategy_score)))
        return max(-1.0,min(1.0,rct_score)),nxt

    def bees(self,p):
        out=[]
        self.btc_signals=btc_signals(self.candles)
        for definition in self.synthetic_definitions:
            bid=definition['beeAssignment'][0]
            signal=self.btc_signals[definition['family']]
            score=-1.0 if self.position>0 and signal['exit'] else 1.0 if self.position<=0 and signal['entry'] else 0.0
            action='SELL' if score<0 else 'BUY' if score>0 else 'HOLD' if self.position>0 else 'OBSERVE'
            reason=signal['reason'] if score or not signal['ready'] else 'BTC_HOLD_POSITION' if self.position>0 else 'BTC_ANALYZING_NO_ENTRY'
            confidence=.75 if score else .5
            out.append(Bee(bid,definition['name'],action,confidence,score,0.0,reason,score,'BYPASSED_BTC_SIGNALS',score,score,0))
        return out

    def cycle(self):
        with LOCK:
            if STATE.get('cycleBusy'):return
            STATE.update(cycleBusy=True,cycleStartedAt=time.time(),cycleStage='HISTORY',cycleStageAt=time.time())
        started=time.monotonic()
        try:
            self.bootstrap_history()
            STATE.update(cycleStage='QUOTE',cycleStageAt=time.time())
            t=self.api.ticker(CFG['instrument']);p=t['price']
            if not math.isfinite(p) or p<=0:raise ValueError('Invalid public price')
            STATE.update(cycleStage='ORDER_BOOK',cycleStageAt=time.time())
            book_started=time.monotonic();book=self.api.call('public/get-book',{'instrument_name':CFG['instrument'],'depth':10})
            rows=(book.get('result') or {}).get('data') or []
            depth=rows[0] if rows else {};bids=depth.get('bids') or [];asks=depth.get('asks') or []
            book_time=float(depth.get('t') or (book.get('result') or {}).get('t') or 0)
            if book_time and book_time<1e12:book_time*=1000
            fresh=(0<=time.time()*1000-book_time<60000) if book_time else time.monotonic()-book_started<5
            t['bookFreshnessBasis']='EXCHANGE_TIMESTAMP' if book_time else 'REST_ROUND_TRIP_UNDER_5S'
            t['liquidityNotional']=min(sum(float(x[0])*float(x[1]) for x in bids),sum(float(x[0])*float(x[1]) for x in asks)) if bids and asks and fresh else None
            t['exitFeasible']=bool(bids) if fresh else None
            STATE.update(cycleStage='BEES_AND_VFB',cycleStageAt=time.time())
            bees=self.bees(p)
            STATE.update(cycleStage='COLLECTIVE_DECISION',cycleStageAt=time.time())
            decision=decide(self,t,bees);executed=None
            # Public observations must not wait for potentially slow flash writes.
            with LOCK:STATE['market']=dict(t)
            STATE.update(cycleStage='MEMORY_EVALUATION',cycleStageAt=time.time())
            self.collective_memory.observe(decision,t)
            STATE.update(cycleStage='PAPER_EXECUTION',cycleStageAt=time.time())
            for directive in decision['directives']:
                if directive['decision']=='APPROVE' and STATE['mode']=='PAPER':
                    executed=self.paper_account.execute(directive)
                    directive['executionStatus']='PAPER_EXECUTED' if executed else 'OBSERVED'
            saved=self.paper_account.state();self.cash=saved['cash'];self.position=saved['quantity'];self.entry=saved['entry_cost']/self.position if self.position else 0
            action=executed['side'] if executed else 'HOLD' if self.position>0 else 'OBSERVE';conf=max((b.confidence for b in bees),default=0)
            STATE.update(cycleStage='MEMORY_COMMIT',cycleStageAt=time.time())
            self.local.add_decision(time.time(),CFG['instrument'],STATE['mode'],p,action,conf,json.dumps({'bees':[asdict(b) for b in bees],'collective':decision,'masterReadOnly':True,'decisionOwner':'SEVENBEE'}))
            with LOCK:STATE.update({'market':t,'bees':[asdict(b) for b in bees],'consensus':{'action':action,'confidence':conf,'score':0,'risk':'SEVENBEE_LOCAL_PAPER_RISK'},'collective':decision,'paperAccount':saved,'last_action':executed,'memory':{**STATE.get('memory',{}),'local':self.local.summary()},'cryptoPublic':{'state':'ON','connected':True,'lastOk':time.time()},'error':None})
        except Exception as e:
            with LOCK:
                STATE['error']=str(e)
                if 'Crypto.com' in str(e) or 'HTTP Error' in str(e): STATE['cryptoPublic']={'state':'OFF','connected':False,'error':str(e)}
        finally:
            with LOCK:STATE.update(cycleBusy=False,lastCycleStage=STATE.get('cycleStage'),lastCycleDurationSeconds=round(time.monotonic()-started,3),cycleStage='IDLE',cycleStageAt=time.time())
    def paper(self,a,p,c):
        result=self.paper_account.trade(a,p,c)
        saved=self.paper_account.state();self.cash=saved['cash'];self.position=saved['quantity'];self.entry=saved['entry_cost']/self.position if self.position else 0.0
        with LOCK:STATE['paperAccount']=saved
        return result
    def live(self,a,p,c):
        raise RuntimeError('LIVE disabled: broker execution and reconciliation not validated')
    def loop(self):
        while not self.stop:
            if STATE['running']: self.cycle()
            time.sleep(max(2,int(CFG['decision_interval_seconds'])))

ENGINE=Engine(); PAPER_LEDGER_VIEW=CachedPaperLedgerView(ENGINE.local.path,CFG['instrument']); threading.Thread(target=ENGINE.loop,daemon=True).start()

class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path): return str(ROOT/'static'/Path(urlparse(path).path.lstrip('/')))
    def do_GET(self):
        if self.path=='/api/paper-ledger':
            try:return self.json(PAPER_LEDGER_VIEW.read())
            except Exception as error:return self.json({'available':False,'access':'READ_ONLY','operations':[],'error':str(error)})
        if self.path=='/api/state': return self.json(STATE)
        if self.path=='/api/config': return self.json({k:v for k,v in CFG.items() if 'secret' not in k.lower()})
        if self.path=='/' or self.path.startswith('/?'): self.path='/index.html'
        return super().do_GET()
    def do_POST(self):
        n=int(self.headers.get('Content-Length','0')); data=json.loads(self.rfile.read(n) or b'{}')
        if self.path=='/api/run': STATE['running']=bool(data.get('running')); return self.json({'ok':True,'running':STATE['running']})
        if self.path=='/api/mode':
            m=str(data.get('mode','')).upper()
            if m not in ('OBSERVE','PAPER','LIVE'): return self.json({'ok':False,'error':'bad mode'},400)
            if m=='LIVE':
                return self.json({'ok':False,'error':'LIVE disabled in V1.7: Agent Key execution/reconciliation not enabled yet'},403)
            STATE['mode']=m; return self.json({'ok':True,'mode':m})
        if self.path=='/api/vfb/test':
            r=ENGINE.vfb.refresh(force=True); STATE['vfb']=r; return self.json({'ok':bool(r.get('connected')),'vfb':r},200 if r.get('connected') else 503)
        if self.path=='/api/crypto/test':
            r=ENGINE.api.test_private_connection(); STATE['crypto']=r; return self.json({'ok':bool(r.get('connected')),'crypto':r},200 if r.get('connected') else 403)
        if self.path=='/api/cycle':
            if STATE.get('cycleBusy'): return self.json({'ok':False,'error':'cycle already running'},409)
            threading.Thread(target=ENGINE.cycle,daemon=True).start(); return self.json({'ok':True,'started':True})
        return self.json({'ok':False},404)
    def json(self,obj,status=200):
        b=json.dumps(obj,ensure_ascii=False).encode(); self.send_response(status); self.send_header('Content-Type','application/json; charset=utf-8'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def log_message(self,*a): pass

def main():
    port=8787; url=f'http://127.0.0.1:{port}/'; print('7BEE CRYPTO V1.6',url); print('MASTER:',CFG['master_memory']); print('MASTER READ-ONLY:',STATE['memory']); ThreadingHTTPServer(('127.0.0.1',port),Handler).serve_forever()
if __name__=='__main__': main()
