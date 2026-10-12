import sys,json,sqlite3,threading,pathlib,unittest
root=pathlib.Path(__file__).resolve().parents[2]/'Nueva carpeta (14)'/'DNA-MARKET-HELIX-7BEE-CRYPTO-V1.8-RCT-VFB-ORDER-FIX'
sys.path.insert(0,str(root))
from closed_paper_learning import closed_traces
from collective_adapter import CollectiveMemory
from types import SimpleNamespace

def trade(id,side,quantity,price,fee,pnl=0,confidence=.75,bee='ENTRY',mode='PAPER'):
 detail={'accountingVersion':3,'quantity':quantity,'effectiveConfidence':confidence,'supporting_bees':[bee],'proposals':[{'beeId':bee,'strategyId':'ENTRY_RULE'}]}
 return {'id':id,'ts':id,'instrument':'BTC_USD','side':side,'price':price,'notional':quantity*price,'fee':fee,'pnl':pnl,'status':'FILLED','external_id':str(id),'detail_json':json.dumps(detail),'mode':mode}
class Closed(unittest.TestCase):
 def test_open_and_partial_not_closed(self):
  buy=trade(1,'BUY',1,100,1);self.assertEqual(closed_traces([buy]),[])
  partial=trade(2,'SELL',.5,110,.5,4,bee='EXIT');self.assertEqual(closed_traces([buy,partial]),[])
 def test_confidence_and_net_accounting(self):
  rows=[trade(1,'BUY',1,100,1),trade(2,'SELL',.5,110,.5,4,confidence=.1,bee='EXIT'),trade(3,'SELL',.5,120,.5,9,confidence=.2,bee='EXIT')];e=closed_traces(rows)[0];self.assertEqual(e['confidence'],.75);self.assertEqual(e['monetaryPnl'],13);self.assertAlmostEqual(e['reward'],13/101);self.assertEqual(e['beeIds'],['ENTRY']);self.assertEqual(e['costBasis'],101)
 def test_unknown_and_invalid(self):
  rows=[trade(1,'BUY',1,100,1,confidence=None),trade(2,'SELL',1,110,1,8,bee='EXIT')];self.assertIsNone(closed_traces(rows)[0]['confidence'])
  rows[-1]['pnl']=999;self.assertEqual(closed_traces(rows),[])
  self.assertEqual(closed_traces([trade(1,'BUY',1,100,1,mode='LIVE')]),[])
 def test_persist_and_deduplicate(self):
  db=sqlite3.connect(':memory:');db.execute('CREATE TABLE trades(id INTEGER,ts REAL,instrument TEXT,side TEXT,price REAL,notional REAL,fee REAL,pnl REAL,status TEXT,external_id TEXT,detail_json TEXT,mode TEXT)')
  rows=[trade(1,'BUY',1,100,1),trade(2,'SELL',1,110,1,8,confidence=.1,bee='EXIT')]
  names=['id','ts','instrument','side','price','notional','fee','pnl','status','external_id','detail_json','mode']
  db.executemany('INSERT INTO trades VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',[tuple(row[n] for n in names) for row in rows]);db.commit()
  memory=CollectiveMemory(SimpleNamespace(db=db,lock=threading.RLock()))
  with db:memory.record_closed(db);memory.record_closed(db)
  self.assertEqual(db.execute('SELECT COUNT(*) FROM normalized_experience_sources').fetchone()[0],1)
  self.assertEqual(db.execute('SELECT monetary_pnl FROM strategic_learning').fetchone()[0],8)
  trace=json.loads(db.execute('SELECT evidence_json FROM normalized_experience_sources').fetchone()[0]);self.assertEqual(trace['confidence'],.75)
  self.assertEqual(db.execute('SELECT bee_id FROM bee_learning_attribution WHERE reward IS NOT NULL').fetchone()[0],'ENTRY')
  self.assertEqual(db.execute('SELECT COUNT(*) FROM trades').fetchone()[0],2);db.close()
if __name__=='__main__':unittest.main()
