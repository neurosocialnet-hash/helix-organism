"""Isolated PAPER scenarios: no network, external DB, or fabricated live evidence."""
import ast,hashlib,importlib.util,json,sqlite3,sys,tempfile,threading,time,unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
STAGE=ROOT/'checkpoints/sevenbee-autonomy-20261011/staged'
TARGET=Path('C:/Users/NETBOX/Desktop/Nueva carpeta (14)/DNA-MARKET-HELIX-7BEE-CRYPTO-V1.8-RCT-VFB-ORDER-FIX')
sys.path[:0]=[str(STAGE),str(TARGET)]
from autonomous_decision import decide
from btc_robots import definitions,signals,FAMILIES
from paper_account import PaperAccount

class Autonomy(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.db=sqlite3.connect(Path(self.temp.name)/'sevenbee.sqlite')
        self.db.execute('CREATE TABLE trades(id INTEGER PRIMARY KEY,ts REAL,mode TEXT,instrument TEXT,side TEXT,price REAL,notional REAL,fee REAL,pnl REAL,status TEXT,external_id TEXT,detail_json TEXT)')
        self.memory=SimpleNamespace(db=self.db,lock=threading.RLock())
        self.cfg={'instrument':'BTC_USD','paper_capital_usd':100,'paper_order_usd':5,'fee_rate':.001,'slippage_bps':5,'master_memory':str(Path(self.temp.name)/'ABSENT.sqlite')}
        self.account=PaperAccount(self.memory,self.cfg);self.now=1800000000000
        self.defs=definitions(json.loads((STAGE/'synthetic_strategies.json').read_text())['strategies'])
        self.engine=SimpleNamespace(local=self.memory,paper_account=self.account,synthetic_definitions=self.defs,
             candles=[{'c':100} for _ in range(150)],btc_signals={f:{'ready':True,'entry':False,'exit':False,'candleTime':self.now-60000,'signalExpiresAt':self.now+120000} for f in FAMILIES})
        self.ticker={'price':100,'raw':{'b':99.99,'k':100.01,'t':self.now},'liquidityNotional':100000,'exitFeasible':True}
    def tearDown(self):self.db.close();self.temp.cleanup()
    def decision(self):
        state=self.account.state();bees=[]
        for d in self.defs:
            s=self.engine.btc_signals[d['family']]
            action='SELL' if state['quantity']>0 and s['exit'] else 'BUY' if not state['quantity'] and s['entry'] else 'HOLD'
            bees.append(SimpleNamespace(id=d['beeAssignment'][0],action=action,reason='SYNTHETIC_TEST_SIGNAL'))
        with patch('urllib.request.urlopen',side_effect=AssertionError('Network forbidden')):
            return decide(self.engine,self.ticker,bees,self.now)
    def test_each_robot_can_enter_without_helix(self):
        for family in FAMILIES:
            with self.subTest(family=family):
                for f in FAMILIES:self.engine.btc_signals[f]['entry']=f==family
                result=self.decision();d=result['directives'][0]
                self.assertFalse(result['helixRequired']);self.assertEqual(d['decision'],'APPROVE')
                self.assertEqual(d['strategy_families'],[family]);self.assertAlmostEqual(d['quantity']*d['price'],5)
    def test_no_votes_one_order_and_durable_idempotence(self):
        for s in self.engine.btc_signals.values():s['entry']=True
        d=self.decision()['directives'][0];self.assertEqual(len(self.decision()['directives']),1)
        first=self.account.execute(d);self.assertIsNotNone(first)
        self.assertIsNone(self.account.execute(d));self.assertEqual(self.db.execute('SELECT COUNT(*) FROM trades').fetchone()[0],1)
        self.assertEqual(self.decision()['directives'][0]['side'],'HOLD')
    def test_owner_exit_not_vetoed_by_other_robots_or_loss_limit(self):
        self.engine.btc_signals['GITHUB_SMA_CROSS']['entry']=True
        self.account.execute(self.decision()['directives'][0])
        self.engine.btc_signals['SUPERTREND']['exit']=True
        self.assertEqual(self.decision()['directives'][0]['side'],'HOLD')
        self.engine.btc_signals['GITHUB_SMA_CROSS']['exit']=True
        self.db.execute('UPDATE paper_account_state SET realized_pnl=-20');self.db.commit()
        d=self.decision()['directives'][0];self.assertEqual(d['side'],'SELL');self.assertEqual(d['decision'],'APPROVE')
        quantity=self.account.state()['quantity'];self.assertEqual(d['quantity'],quantity)
        self.account.execute(d);self.assertEqual(self.account.state()['quantity'],0)
        self.assertIsNone(self.account.execute(d))
    def test_missing_stale_and_unsafe_market_data(self):
        self.engine.btc_signals['SUPERTREND']['entry']=True
        for field,value in [('liquidityNotional',None),('exitFeasible',False),('price',float('nan'))]:
            old=self.ticker[field];self.ticker[field]=value
            self.assertEqual(self.decision()['directives'][0]['decision'],'WAIT');self.ticker[field]=old
        self.ticker['raw']['t']=self.now-120001;self.assertEqual(self.decision()['directives'][0]['decision'],'WAIT')
        self.ticker['raw']['t']=self.now;self.ticker['raw']['k']=110;self.assertEqual(self.decision()['directives'][0]['decision'],'WAIT')
    def test_signals_must_be_closed_and_unexpired(self):
        s=self.engine.btc_signals['SUPERTREND'];s['entry']=True;s['signalExpiresAt']=self.now-1
        self.assertEqual(self.decision()['directives'][0]['side'],'HOLD')
        s['signalExpiresAt']=self.now+120000;s['candleTime']=self.now
        self.assertEqual(self.decision()['directives'][0]['side'],'HOLD')
    def test_legacy_position_retains_account_and_can_exit(self):
        self.db.execute('UPDATE paper_account_state SET cash=95,quantity=.05,entry_cost=5');self.db.commit()
        self.engine.btc_signals['MACD_BOLLINGER']['exit']=True
        before=self.account.state();d=self.decision()['directives'][0]
        self.assertEqual(self.account.state(),before);self.assertEqual(d['decision'],'APPROVE')
        self.assertEqual(d['reason'],'BTC_LEGACY_POSITION_ROBOT_EXIT')
    def test_seven_identities_three_robot_families(self):
        self.assertEqual(len(self.defs),7);self.assertEqual(set(d['family'] for d in self.defs),set(FAMILIES))
        self.assertEqual(len(set(d['beeAssignment'][0] for d in self.defs)),7)
    def test_sma_connected_and_invalid_ohlcv_blocked(self):
        prices=[100]*10+[90]*10+[220]
        rows=[{'t':self.now-(len(prices)-i)*60000,'o':p,'h':p+1,'l':p-1,'c':p,'v':1} for i,p in enumerate(prices)]
        result=signals(rows,self.now);self.assertTrue(result['GITHUB_SMA_CROSS']['entry'])
        rows[-1]['v']=0;self.assertFalse(signals(rows,self.now)['GITHUB_SMA_CROSS']['ready'])
        rows[-1]['h']=1;self.assertFalse(signals(rows,self.now)['GITHUB_SMA_CROSS']['ready'])
    def test_startup_no_master_database_required(self):
        import memory_paths
        cfg=Path(self.temp.name)/'topology.json'
        self.db.execute('CREATE TABLE decisions(id INTEGER PRIMARY KEY)');self.db.commit()
        cfg.write_text(json.dumps({'paths':{'organism':self.cfg['master_memory'],'sevenbee':str(Path(self.temp.name)/'sevenbee.sqlite')}}))
        with patch.dict('os.environ',{'HELIX_MEMORY_TOPOLOGY':str(cfg)}):
            paths=memory_paths.resolve_paths();self.assertEqual(paths['local_memory'],str(Path(self.temp.name)/'sevenbee.sqlite'))
        self.assertFalse(Path(self.cfg['master_memory']).exists())
    def test_own_closed_learning_without_helix_helpers(self):
        from collective_adapter import CollectiveMemory
        from circular_memory import configure
        configure(self.db)
        memory=CollectiveMemory(self.memory)
        self.engine.btc_signals['SUPERTREND']['entry']=True
        entry=self.decision();memory.observe(entry,self.ticker);self.account.execute(entry['directives'][0])
        self.engine.btc_signals['SUPERTREND']['exit']=True
        exit=self.decision();self.account.execute(exit['directives'][0])
        with self.db:memory.record_closed(self.db)
        self.assertEqual(self.db.execute('SELECT count(*) FROM trades').fetchone()[0],2)
        self.assertGreater(self.db.execute('SELECT count(*) FROM strategic_learning').fetchone()[0],0)
        self.assertFalse(Path(self.cfg['master_memory']).exists())

if __name__=='__main__':unittest.main(verbosity=2)
