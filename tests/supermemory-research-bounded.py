import sys,sqlite3,tempfile,pathlib,json,hashlib,unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'server'/'learning'))
from supermemory_research import read

class Research(unittest.TestCase):
 def test_limit_and_read_only(self):
  for count in (0,5000,5001):
   with tempfile.TemporaryDirectory() as home:
    path=pathlib.Path(home)/'memory.sqlite'
    db=sqlite3.connect(path);db.execute('CREATE TABLE source_records(id TEXT,domain TEXT,payload TEXT)')
    closed=json.dumps({'knowledge':{'record':{'financialTrade':True,'evidence':{'kind':'CLOSED_PAPER_RESULT'},'monetaryPnl':-.1,'asset':'BTC'}}})
    db.executemany('INSERT INTO source_records VALUES(?,?,?)',((str(i),'PAPER',closed) for i in range(count)))
    db.execute('INSERT INTO source_records VALUES(?,?,?)',('legacy','STUDY_LEGACY:x',closed));db.commit();db.close()
    before=hashlib.sha256(path.read_bytes()).hexdigest();result=read(path)
    self.assertEqual(result['sourceRecords'],count+1);self.assertEqual(result['scanned'],min(count,5000))
    self.assertEqual(result['scanComplete'],count<=5000);self.assertEqual(result['confirmedClosuresInScan'],min(count,5000))
    self.assertTrue(all(r['domain']=='PAPER' and r['monetaryPnl']==-.1 for r in result['closedOperations']))
    self.assertEqual(result['sourceWrites'],0);self.assertEqual(before,hashlib.sha256(path.read_bytes()).hexdigest())

unittest.main()
