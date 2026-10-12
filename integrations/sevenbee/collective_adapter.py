"""7BEE local decisions and own closed-result learning."""
import json,math,statistics,time,hashlib,importlib.util
from pathlib import Path
from datetime import datetime,timezone
from closed_paper_learning import closed_traces

_core_path=Path(__file__).resolve().with_name('experience_extractor.py')
_spec=importlib.util.spec_from_file_location('helix_normalized_learning',_core_path)
learning_core=importlib.util.module_from_spec(_spec);_spec.loader.exec_module(learning_core)

from autonomous_decision import decide

class CollectiveMemory:
    def __init__(self,memory):
        self.memory=memory
        with memory.lock,memory.db:
            memory.db.executescript('''CREATE TABLE IF NOT EXISTS collective_proposals(id TEXT PRIMARY KEY,quote_time REAL,asset TEXT,decision TEXT,payload_json TEXT,evaluated INTEGER DEFAULT 0);
            CREATE TABLE IF NOT EXISTS learning_experiences(cycle INTEGER PRIMARY KEY,recorded_at TEXT NOT NULL,order_id TEXT,ticker TEXT,action TEXT,predicted REAL,observed REAL,reward REAL,prediction_error REAL,dopamine_delta REAL,synapses_updated INTEGER,weight_delta REAL,timing TEXT,strategy_id TEXT,bee_ids_json TEXT,memory_saved INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS strategic_learning(experience_key TEXT PRIMARY KEY,recorded_at TEXT NOT NULL,cycle INTEGER,order_id TEXT,ticker TEXT,action TEXT,strategy_id TEXT,learning_reward REAL,monetary_pnl REAL,prediction_error REAL,timing TEXT,bee_ids_json TEXT,source_snapshot_hash TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS bee_learning_attribution(experience_key TEXT,bee_id TEXT,strategy_id TEXT,role TEXT,reward REAL,payload_json TEXT,PRIMARY KEY(experience_key,bee_id));''')
            learning_core.prepare(memory.db)
    def last_executions(self):
        with self.memory.lock:
            rows=self.memory.db.execute("SELECT instrument,MAX(ts) FROM trades WHERE mode='PAPER' AND status='FILLED' GROUP BY instrument").fetchall()
        return {instrument.split('_')[0]:at*1000 for instrument,at in rows}
    def record_closed(self,db):
        latest=db.execute("SELECT id,instrument,external_id FROM trades WHERE mode='PAPER' AND status='FILLED' AND side='SELL' ORDER BY id DESC LIMIT 1").fetchone()
        if not latest:return
        key=hashlib.sha256(('CLOSED:'+latest[1]+':'+str(latest[2] or latest[0])).encode()).hexdigest()
        if db.execute('SELECT 1 FROM normalized_experience_sources WHERE experience_key=?',(key,)).fetchone():return
        names=('id','ts','instrument','side','price','notional','fee','pnl','status','external_id','detail_json')
        rows=[dict(zip(names,row),mode='PAPER') for row in db.execute("SELECT id,ts,instrument,side,price,notional,fee,pnl,status,external_id,detail_json FROM trades WHERE mode='PAPER' AND status='FILLED' ORDER BY id")]
        at=datetime.now(timezone.utc).isoformat()
        for trace in closed_traces(rows):
            digest=hashlib.sha256(json.dumps(trace,sort_keys=True).encode()).hexdigest()
            learning_core.persist(db,[trace],at,digest)
            entries=trace['evidence']['entries'];total=trace['costBasis']
            shares={}
            for entry in entries:
                for bee_id in entry['beeIds']:shares[bee_id]=shares.get(bee_id,0)+entry['costBasis']/total/max(1,len(entry['beeIds']))
            for bee_id,share in shares.items():db.execute('INSERT OR IGNORE INTO bee_learning_attribution VALUES(?,?,?,?,?,?)',(trace['experience_key'],bee_id,trace['strategyId'],'SUPPORT',trace['reward']*share,json.dumps(trace)))

    def observe(self,decision,quote):
        from circular_memory import guard
        with self.memory.lock:
            db=self.memory.db;guard(db,len(json.dumps(decision).encode()))
            with db:
                self.record_closed(db)
                for d in decision['directives']:
                    if d['side']=='HOLD' or not d.get('price') or not d.get('quoteTime'):continue
                    db.execute('INSERT OR IGNORE INTO collective_proposals(id,quote_time,asset,decision,payload_json) VALUES(?,?,?,?,?)',(d['id'],d['quoteTime'],d['asset'],d['decision'],json.dumps(d)))
                now=float(quote['raw'].get('t') or 0)
                if now<1e12:now*=1000
                if time.time()*1000-now>900000 or now>time.time()*1000+60000:return
                for key,start,asset,d_json in db.execute('SELECT id,quote_time,asset,payload_json FROM collective_proposals WHERE evaluated=0 AND quote_time<=?',(now-300000,)).fetchall():
                    d=json.loads(d_json);trade=db.execute("SELECT detail_json FROM trades WHERE external_id=? AND mode='PAPER' AND status='FILLED'",(key,)).fetchone()
                    direction=1 if d['side']=='BUY' else -1
                    cost=d['estimatedFeeRate']+((d.get('estimatedSpreadBps') or 0)+(d.get('estimatedSlippageBps') or 0))/10000
                    observed=direction*(quote['price']/d['price']-1);reward=observed-cost
                    kind='UNREALIZED_PAPER_MARK' if trade else 'COUNTERFACTUAL';result={'proposalId':key,'asset':asset,'kind':kind,'financialTrade':bool(trade),'observedReturn':observed,'reward':reward,'outcome':'UNREALIZED_OBSERVATION' if trade else 'OPPORTUNITY_MISSED' if reward>0 else 'LOSS_AVOIDED','attributionWeights':d['attribution_weights']}
                    at=datetime.now(timezone.utc).isoformat();digest=hashlib.sha256(d_json.encode()).hexdigest()
                    if trade:
                        pass  # Open price marks never become closed-result learning.
                    else:
                        counterfactual={**result,'id':key,'status':'COUNTERFACTUAL_EVALUATED','hypotheticalReturn':reward}
                        learning_core.persist_counterfactuals(db,{'hiveLifecycle':{'results':[counterfactual]}},at)
                    for p in d['proposals']:
                        role='SUPPORT' if p['beeId'] in d['supporting_bees'] else 'OPPOSE' if p['beeId'] in d['opposing_bees'] else 'ABSTAIN'
                        attribution=None  # Confirmed closure attribution is recorded by record_closed().
                        db.execute('INSERT OR IGNORE INTO bee_learning_attribution VALUES(?,?,?,?,?,?)',(key,p['beeId'],p['strategyId'],role,attribution,json.dumps(result)))
                    db.execute('UPDATE collective_proposals SET evaluated=1 WHERE id=?',(key,))
