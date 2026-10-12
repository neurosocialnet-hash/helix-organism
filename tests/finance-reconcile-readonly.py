import os,sys,pathlib,tempfile,subprocess,json,unittest
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'server'/'finance'))
from finance_store import connect,ensure_state
class ReadOnly(unittest.TestCase):
 def test_reader_does_not_wait_for_writer(self):
  with tempfile.TemporaryDirectory() as home:
   os.environ['HELIX_ALLOW_TEST_MEMORY_CREATE']='1'
   path=pathlib.Path(home)/'finance.sqlite';writer=connect(path);ensure_state(writer);writer.commit()
   writer.execute('BEGIN IMMEDIATE');writer.execute("UPDATE finance_state SET cash=99 WHERE account='PAPER'")
   script=pathlib.Path(__file__).resolve().parents[1]/'server'/'finance'/'finance_store.py'
   try:
    result=subprocess.run([sys.executable,str(script),str(path),'reconcile'],capture_output=True,text=True,timeout=5,check=True)
    self.assertTrue(json.loads(result.stdout)['ok'])
   finally:writer.rollback()
   writer.execute("UPDATE finance_state SET cash=99 WHERE account='PAPER'");writer.commit()
   result=subprocess.run([sys.executable,str(script),str(path),'reconcile'],capture_output=True,text=True,timeout=5,check=True)
   self.assertFalse(json.loads(result.stdout)['ok'])
   self.assertEqual(writer.execute('SELECT count(*) FROM finance_errors').fetchone()[0],0)
   self.assertEqual(writer.execute('SELECT cash FROM finance_state').fetchone()[0],99)
   writer.close()
unittest.main()
