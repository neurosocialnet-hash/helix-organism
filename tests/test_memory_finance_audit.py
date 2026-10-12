import json
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'server/learning'))
sys.path.insert(0,str(ROOT/'server/finance'))
import memory_store as memory
import finance_store as finance
from circular_memory import configure,recycle,guard
from experience_extractor import backfill


class Audit(unittest.TestCase):
    def setUp(self):self.tmp=tempfile.TemporaryDirectory();self.dbs=[]
    def tearDown(self):
        for db in self.dbs:db.close()
        self.tmp.cleanup()
    def db(self,name,connect):
        db=connect(str(Path(self.tmp.name)/name));self.dbs.append(db);return db
    def trade(self,db,key,side,quantity=1,price=10,fees=.1,bees=None):
        return finance.record_trade(db,{'event_key':key,'side':side,'quantity':quantity,'price':price,'fees':fees,'asset':'TEST','bee_ids':bees or ['B1']})
    def test_entry_and_exit_costs_partial_sell(self):
        db=self.db('finance',finance.connect)
        self.trade(db,'buy','BUY',2,10,.2)
        s=self.trade(db,'sell1','SELL',1,10,.1)['state']
        self.assertAlmostEqual(s['realized_pnl'],-.2)
        self.assertAlmostEqual(s['unrealized_pnl'],-.1)
        self.assertTrue(finance.reconcile(db)['ok'])
        s=self.trade(db,'sell2','SELL',1,10,.1)['state']
        self.assertAlmostEqual(s['cash'],99.6)
        self.assertAlmostEqual(s['realized_pnl'],-.4)
        self.assertAlmostEqual(s['unrealized_pnl'],0)
    def test_duplicate_and_conflict(self):
        db=self.db('finance',finance.connect)
        self.trade(db,'one','BUY');self.assertTrue(self.trade(db,'one','BUY')['duplicate'])
        with self.assertRaisesRegex(ValueError,'idempotency'):self.trade(db,'one','BUY',price=11)
        self.assertEqual(db.execute('SELECT COUNT(*) FROM finance_ledger').fetchone()[0],1)
    def test_invalid_numbers_and_no_silent_reconciliation(self):
        db=self.db('finance',finance.connect)
        for fee in [-1,float('nan'),float('inf')]:
            with self.assertRaises(ValueError):self.trade(db,'bad','BUY',fees=fee)
        self.trade(db,'buy','BUY',bees=['B1','B1','B2'])
        self.assertEqual(db.execute('SELECT COUNT(*) FROM finance_bee_accounting').fetchone()[0],2)
        with self.assertRaises(sqlite3.IntegrityError):db.execute('DELETE FROM finance_ledger')
        db.rollback()
        db.execute("UPDATE finance_state SET cash=cash+1 WHERE account='PAPER'");db.commit()
        before=finance.state(db)['cash'];self.assertFalse(finance.reconcile(db)['ok'])
        self.assertEqual(finance.state(db)['cash'],before)
    def test_lab_extraction_and_throttling(self):
        db=self.db('memory',memory.connect)
        action={'id':1,'asset':'BTC','action':'BUY','quantity':.01,'price':100,'quoteTime':1000,'evaluatedQuoteTime':301000,'reward':-.01,'marketReward':.01,'status':'EVALUATED'}
        payload={'bee':{'learningTrace':[]},'lab':{'actions':[action]}}
        r=memory.record(db,payload);self.assertEqual(r['experiencesInserted'],1)
        action2={**action,'id':2,'quoteTime':301000,'evaluatedQuoteTime':601000}
        payload['lab']['actions'].append(action2)
        r=memory.record(db,payload);self.assertTrue(r['throttled']);self.assertEqual(r['experiencesInserted'],1)
        self.assertEqual(db.execute('SELECT COUNT(*) FROM learning_experiences').fetchone()[0],2)
        self.assertEqual(memory.record(db,payload)['experiencesInserted'],0)
    def test_backfill_and_no_fabricated_trades(self):
        db=self.db('memory',memory.connect)
        a={'id':1,'asset':'BTC','action':'BUY','quantity':1,'quoteTime':1000,'evaluatedQuoteTime':301000,'reward':.1,'status':'EVALUATED'}
        for i in range(2):db.execute("INSERT INTO observations(tick,operating_mode,recorded_at,bee_json,lab_json) VALUES(0,'PAPER TRADING',?,?,?)",('2026-09-25T00:00:00+00:00','{}',json.dumps({'actions':[a,{**a,'id':2,'quantity':0,'status':'NO_EXECUTION'}]})))
        db.commit()
        with self.assertRaisesRegex(RuntimeError,'await verified'):memory.record(db,{'bee':{}})
        r=backfill(db);self.assertEqual(r['insertedUniqueExperiences'],1)
        self.assertEqual(backfill(db)['insertedUniqueExperiences'],0)
        self.assertEqual(db.execute('SELECT COUNT(*) FROM observations').fetchone()[0],2)
    def test_recycle_crash_recovery_and_financial_preservation(self):
        db=self.db('ring',sqlite3.connect)
        db.execute('CREATE TABLE decisions(id INTEGER PRIMARY KEY,price REAL,confidence REAL,instrument TEXT,mode TEXT,action TEXT)')
        db.execute('CREATE TABLE trades(id INTEGER PRIMARY KEY,pnl REAL)');db.execute('INSERT INTO trades VALUES(1,12)')
        db.executemany('INSERT INTO decisions VALUES(?,?,?,?,?,?)',[(i,100,.8,'BTC','PAPER','WAIT') for i in range(10)])
        db.commit();configure(db)
        def crash():raise RuntimeError('power interruption')
        with self.assertRaisesRegex(RuntimeError,'power'):recycle(db,'decisions',3,4,after_commit=crash)
        self.assertEqual(db.execute('SELECT COUNT(*) FROM decisions').fetchone()[0],10)
        self.assertEqual(recycle(db,'decisions',3,4),4)
        self.assertEqual(recycle(db,'decisions',3,4),3)
        self.assertEqual(db.execute('SELECT COUNT(*) FROM decisions').fetchone()[0],3)
        self.assertEqual(db.execute('SELECT pnl FROM trades').fetchone()[0],12)
        with self.assertRaises(ValueError):recycle(db,'trades',1)
        with self.assertRaisesRegex(RuntimeError,'CAPACITY'):guard(db,limit=1024)


if __name__=='__main__':unittest.main(verbosity=2)
