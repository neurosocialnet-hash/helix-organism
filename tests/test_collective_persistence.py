import json,sqlite3,sys,tempfile,threading,time,unittest
from pathlib import Path
from types import SimpleNamespace

ROOT=Path(__file__).resolve().parents[1]
MODULE=ROOT.parent/'Nueva carpeta (14)'/'DNA-MARKET-HELIX-7BEE-CRYPTO-V1.8-RCT-VFB-ORDER-FIX'
sys.path.insert(0,str(MODULE))
from paper_account import PaperAccount
from collective_adapter import CollectiveMemory
from synthetic_signals import DEFINITIONS,signals
sys.path.insert(0,str(ROOT/'server/learning'))
import memory_store
from experience_extractor import persist_counterfactuals
sys.path.insert(0,str(ROOT/'server/finance'))
import finance_store

class CollectivePersistence(unittest.TestCase):
    def test_sevenbee_actual_and_counterfactual(self):
        with tempfile.TemporaryDirectory() as folder:
            db=sqlite3.connect(Path(folder)/'seven.sqlite')
            try:
                db.execute('CREATE TABLE trades(id INTEGER PRIMARY KEY,ts REAL,mode TEXT,instrument TEXT,side TEXT,price REAL,notional REAL,fee REAL,pnl REAL,status TEXT,external_id TEXT,detail_json TEXT)')
                memory=SimpleNamespace(db=db,lock=threading.RLock());cfg={'instrument':'BTC_USD','paper_capital_usd':100,'master_memory':str(Path(folder)/'master.sqlite')}
                account=PaperAccount(memory,cfg);learning=CollectiveMemory(memory)
                # Existing canonical tables must remain compatible on restart.
                learning=CollectiveMemory(memory)
                now=time.time()*1000
                d={'id':'TEST-EXECUTION','asset':'BTC','decision':'APPROVE','side':'BUY','quantity':.005,'price':100,'quoteTime':now-300001,'estimatedFeeRate':.001,'estimatedSpreadBps':2,'estimatedSlippageBps':5,
                  'supporting_bees':['B1'],'opposing_bees':['B2'],'abstaining_bees':['B3'],'attribution_weights':{'B1':1},'proposals':[{'beeId':f'B{i}','strategyId':f'S{i}'} for i in (1,2,3)]}
                self.assertIsNotNone(account.execute(d));self.assertIsNone(account.execute(d));self.assertAlmostEqual(account.state()['cash'],99.49915)
                learning.observe({'directives':[d,{**d,'id':'TEST-REJECTED','decision':'REJECT'}]},{'price':110,'raw':{'t':now}})
                self.assertEqual(db.execute('SELECT COUNT(*) FROM learning_experiences').fetchone()[0],1)
                self.assertEqual(db.execute('SELECT COUNT(*) FROM counterfactual_learning').fetchone()[0],1)
                self.assertEqual(db.execute('SELECT COUNT(*) FROM strategic_learning').fetchone()[0],1)
                self.assertEqual(db.execute('SELECT COUNT(*) FROM bee_learning_attribution WHERE reward IS NOT NULL').fetchone()[0],1)
                self.assertEqual(db.execute('SELECT COUNT(*) FROM trades').fetchone()[0],1)
                saved=account.state();db.execute('DELETE FROM paper_account_state');db.commit();rebuilt=PaperAccount(memory,cfg).state()
                for key in ('cash','quantity','entry_cost','fees','realized_pnl'):self.assertAlmostEqual(saved[key],rebuilt[key])
                self.assertIsNotNone(account.execute({**d,'id':'TEST-EXIT','side':'SELL'}));self.assertLess(account.state()['realized_pnl'],0)
                with self.assertRaises(sqlite3.DatabaseError):db.execute('DELETE FROM trades')
            finally:db.close()
    def test_seed_has_rules_without_fake_history(self):
        self.assertEqual(len(DEFINITIONS),7);self.assertTrue(all(d['synthetic'] for d in DEFINITIONS))
        self.assertTrue(all(not entry and not exit for _,entry,exit,_ in signals([])))
        candles=[{'o':100+i/10,'h':101+i/10,'l':99+i/10,'c':100+i/10} for i in range(220)]
        self.assertEqual(len(signals(candles)),7)
    def test_helix_counterfactual_is_not_financial_learning(self):
        with tempfile.TemporaryDirectory() as folder:
            db=memory_store.connect(str(Path(folder)/'memory.sqlite'))
            try:
                record={'id':'WAIT-1','asset':'BTC','status':'COUNTERFACTUAL_EVALUATED','financialTrade':False,'hypotheticalReturn':.02,'outcome':'OPPORTUNITY_MISSED'}
                with db:
                    for _ in range(2):persist_counterfactuals(db,{'hiveLifecycle':{'results':[record]}},'2026-09-27')
                self.assertEqual(db.execute('SELECT COUNT(*) FROM counterfactual_learning').fetchone()[0],1)
                self.assertEqual(db.execute('SELECT COUNT(*) FROM learning_experiences').fetchone()[0],0)
            finally:db.close()
    def test_finance_weights_and_execution_recovery(self):
        with tempfile.TemporaryDirectory() as folder:
            db=finance_store.connect(str(Path(folder)/'finance.sqlite'))
            try:
                event={'event_key':'WEIGHTS','asset':'TEST','side':'BUY','quantity':1,'price':1,'fees':.01,'bee_ids':['B1','B2'],'bee_weights':{'B1':.9,'B2':.1},'execution':{'executionId':'HIVE:TEST:1:BUY','quantity':1}}
                finance_store.record_trade(db,event)
                self.assertAlmostEqual(db.execute("SELECT fees FROM finance_bee_accounting WHERE bee_id='B1'").fetchone()[0],.009)
                self.assertEqual(len(finance_store.state(db)['executions']),1)
                with self.assertRaisesRegex(ValueError,'idempotency'):finance_store.record_trade(db,{**event,'bee_weights':{'B1':.5,'B2':.5}})
                self.assertTrue(finance_store.reconcile(db)['ok'])
            finally:db.close()

if __name__=='__main__':unittest.main(verbosity=2)
