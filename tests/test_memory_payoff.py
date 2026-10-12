import importlib.util,pathlib,unittest,tempfile,sqlite3,json
spec=importlib.util.spec_from_file_location('confidence_memory',pathlib.Path(__file__).resolve().parents[1]/'server/learning/confidence_memory.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class Payoff(unittest.TestCase):
 def test_empirical_payoff(self):
  values=[{'reward':.02}]*24+[{'reward':-.03}]*15;before=repr(values);e=module.payoff_evidence(values);self.assertAlmostEqual(e['rewardRisk'],2/3);self.assertEqual(e['minimumRewardRisk'],15/24);self.assertEqual(e['samples'],39);self.assertGreater(e['meanNetReward'],0);self.assertFalse(e['confidenceValidated']);self.assertEqual(e['scope'],'PAPER_ONLY');self.assertEqual(repr(values),before)
 def test_unknown_and_insufficient(self):
  for values in [[{'reward':.01}]*40,[{'reward':-.01}]*40,[{'reward':.01}]*15+[{'reward':-.01}]*14,[{'reward':True}]*40]:self.assertIsNone(module.payoff_evidence(values))
class CalibrationClosure(unittest.TestCase):
 def test_only_actual_closed_results(self):
  with tempfile.TemporaryDirectory(prefix='helix-close-test-') as tmp:
   path=pathlib.Path(tmp)/'fixture.sqlite'
   if path.drive.upper()!='C:':self.skipTest('Consolidated memory reader is explicitly scoped to C:')
   db=sqlite3.connect(path);db.execute('CREATE TABLE source_records(domain TEXT,payload TEXT)')
   items=[{'orderId':'OPEN','action':'BUY','confidence':.75,'reward':.1,'monetaryPnl':None}, {'orderId':'MARK','action':'SELL','confidence':.75,'reward':.1,'monetaryPnl':.1,'financialTrade':True,'evidence':{'kind':'UNREALIZED_PAPER_MARK'}}, {'orderId':'CLOSED','action':'SELL','confidence':.75,'reward':-.01,'monetaryPnl':-.01,'financialTrade':True,'evidence':{'kind':'CLOSED_PAPER_RESULT'}}]
   for item in items:db.execute('INSERT INTO source_records VALUES(?,?)',('SEVENBEE',json.dumps({'knowledge':{'provenance':{'sourceTable':'normalized_experience_sources','financialExecution':True},'record':{'evidence_json':json.dumps(item)}}})))
   db.commit();db.close();result=module.collect(path);self.assertEqual(len(result['samples']),1);self.assertEqual(result['samples'][0]['id'],'CLOSED');self.assertEqual(result['counts']['excludedUnclosed'],2)
if __name__=='__main__':unittest.main()
