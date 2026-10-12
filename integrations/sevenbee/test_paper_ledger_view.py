import hashlib,json,sqlite3,tempfile,unittest,threading,time
from pathlib import Path
from paper_ledger_view import read_paper_ledger,CachedPaperLedgerView

class LedgerViewTest(unittest.TestCase):
    def test_single_flash_reader(self):
        released=threading.Event();started=threading.Event();calls=[]
        def reader(*args):calls.append(args);started.set();released.wait(2);return {'available':True,'operations':[{'id':1}]}
        view=CachedPaperLedgerView('fixture','BTC_USD',reader)
        self.assertTrue(view.read()['reading']);self.assertTrue(started.wait(1))
        for _ in range(20):self.assertTrue(view.read()['reading'])
        self.assertEqual(len(calls),1);released.set()
        for _ in range(100):
            if not view.pending:break
            time.sleep(.01)
        self.assertEqual(view.read()['operations'],[{'id':1}]);self.assertEqual(len(calls),1)
    def test_readonly_account_and_filled_rows(self):
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/'test.sqlite';db=sqlite3.connect(path)
            db.executescript('CREATE TABLE paper_account_state(instrument TEXT,cash REAL); CREATE TABLE trades(id INTEGER,ts REAL,mode TEXT,instrument TEXT,side TEXT,price REAL,notional REAL,fee REAL,pnl REAL,status TEXT,external_id TEXT,detail_json TEXT);')
            db.execute('INSERT INTO paper_account_state VALUES(?,?)',('BTC_USD',100))
            for identifier,side,status in [(1,'BUY','FILLED'),(2,'SELL','FILLED'),(3,'BUY','REJECTED')]:
                db.execute('INSERT INTO trades VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',(identifier,1000+identifier,'PAPER','BTC_USD',side,100,1,.001,-.02,status,'order'+str(identifier),json.dumps({'quantity':.01,'supporting_bees':['BEE-03']})))
            db.commit();db.close();before=hashlib.sha256(path.read_bytes()).hexdigest()
            result=read_paper_ledger(path,'BTC_USD')
            self.assertEqual(result['total'],2);self.assertEqual(result['sourceWrites'],0)
            self.assertEqual(result['operations'][0]['beeIds'],['BEE-03'])
            self.assertEqual(result['operations'][0]['monetaryPnl'],-.02)
            self.assertIsNone(result['operations'][1]['monetaryPnl'])
            self.assertEqual(result['account']['cash'],100)
            self.assertEqual(before,hashlib.sha256(path.read_bytes()).hexdigest())
            self.assertEqual(len(read_paper_ledger(path,'BTC_USD',1)['operations']),1)

if __name__=='__main__':unittest.main()
