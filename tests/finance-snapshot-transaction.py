import os,sys,tempfile,unittest
from pathlib import Path
root=Path(__file__).resolve().parents[1];sys.path.insert(0,str(root/'server/finance'))
import finance_store as finance
class SnapshotTest(unittest.TestCase):
 def test_partial_exit_costs_and_weighted_assignment(self):
  with tempfile.TemporaryDirectory(prefix='helix-finance-calculation-') as folder:
   previous=os.environ.get('HELIX_ALLOW_TEST_MEMORY_CREATE');os.environ['HELIX_ALLOW_TEST_MEMORY_CREATE']='1';db=None
   try:
    db=finance.connect(str(Path(folder)/'fixture.sqlite'))
    common={'asset':'AAPL','bee_ids':['B1','B2'],'bee_weights':{'B1':.75,'B2':.25}}
    finance.record_trade(db,{**common,'event_key':'buy','side':'BUY','quantity':2,'price':10,'fees':.2})
    result=finance.record_trade(db,{**common,'event_key':'partial','side':'SELL','quantity':1,'price':11,'fees':.1})['state']
    self.assertAlmostEqual(result['cash'],90.7);self.assertAlmostEqual(result['realized_pnl'],.8)
    self.assertAlmostEqual(result['unrealized_pnl'],.9)
    assigned={b['bee_id']:b['realized_pnl'] for b in result['bee_accounting']}
    self.assertAlmostEqual(assigned['B1'],.6);self.assertAlmostEqual(assigned['B2'],.2)
    self.assertTrue(finance.reconcile(db)['ok'])
    with self.assertRaisesRegex(ValueError,'weights'):
     finance.record_trade(db,{**common,'event_key':'invalid','side':'BUY','quantity':1,'price':1,'bee_weights':{'B1':.8,'B2':.8}})
    self.assertEqual(finance.state(db)['cash'],result['cash'])
   finally:
    if db:db.close()
    if previous is None:os.environ.pop('HELIX_ALLOW_TEST_MEMORY_CREATE',None)
    else:os.environ['HELIX_ALLOW_TEST_MEMORY_CREATE']=previous
 def test_existing_read_transaction_is_preserved(self):
  with tempfile.TemporaryDirectory(prefix='helix-finance-calculation-') as folder:
   previous=os.environ.get('HELIX_ALLOW_TEST_MEMORY_CREATE');os.environ['HELIX_ALLOW_TEST_MEMORY_CREATE']='1'
   writer=reader=None
   try:
    source=str(Path(folder)/'fixture.sqlite');writer=finance.connect(source)
    finance.record_trade(writer,{'event_key':'first','asset':'AAPL','side':'BUY','quantity':1,'price':10,'bee_ids':['B1']})
    reader=finance.connect(source,read_only=True);reader.execute('BEGIN')
    self.assertEqual(finance.state(reader)['cash'],90)
    self.assertTrue(reader.in_transaction,'state() must not commit the caller snapshot')
    finance.record_trade(writer,{'event_key':'second','asset':'AAPL','side':'BUY','quantity':1,'price':10,'bee_ids':['B1']})
    self.assertEqual(finance.state(reader)['cash'],90,'all bundle components must see the same snapshot')
    reader.rollback();self.assertEqual(finance.state(reader)['cash'],80)
   finally:
    if reader:reader.close()
    if writer:writer.close()
    if previous is None:os.environ.pop('HELIX_ALLOW_TEST_MEMORY_CREATE',None)
    else:os.environ['HELIX_ALLOW_TEST_MEMORY_CREATE']=previous
if __name__=='__main__':unittest.main(verbosity=2)
