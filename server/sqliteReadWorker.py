"""One bounded, read-only connection per owner; no migrations or writes."""
import importlib.util,json,os,sqlite3,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];kind=sys.argv[1];path=Path(os.path.abspath(sys.argv[2]));db=None;identity=None
def module(name,file):
 sys.path.insert(0,str(file.parent));spec=importlib.util.spec_from_file_location(name,file);loaded=importlib.util.module_from_spec(spec);sys.modules[name]=loaded;spec.loader.exec_module(loaded);return loaded
if kind=='memory':storage=module('master_reader',root/'server/learning/memory_store.py')
elif kind=='finance':
 storage=module('finance_reader',root/'server/finance/finance_store.py');reports=module('finance_read_reports',root/'server/finance/finance_reports.py')
elif kind=='devs':storage=module('dev_read_state',root/'plugins/game-devs/read_state.py')
elif kind=='economy':storage=module('economy_read_state',root/'plugins/economy/read_state.py')
else:raise RuntimeError('Unsupported read owner')
allowed={'memory':{'status-fast','recent','reports','integrity'},'finance':{'state','report','reconcile','bundle'},'devs':{'read','assets'},'economy':{'read'}}[kind]
def connection():
 global db,identity
 stat=os.stat(path);current=(stat.st_dev,stat.st_ino)
 if stat.st_size<=0:
  if db is not None:db.close();db=None
  raise RuntimeError('MEMORY_OFFLINE: empty source')
 if db is not None and current!=identity:db.close();db=None
 if db is None:
  db=sqlite3.connect(path.as_uri()+'?mode=ro',uri=True,timeout=15)
  if kind=='finance':db.row_factory=sqlite3.Row
  db.execute('PRAGMA query_only=ON');db.execute('PRAGMA cache_size=-2048');identity=current
 return db
def read(request):
 command=request['command']
 if command not in allowed:raise RuntimeError('READ_ONLY_COMMAND_REJECTED')
 conn=connection();conn.execute('BEGIN')
 try:
  if kind=='devs':return storage.read_state(conn,path,command)
  if kind=='economy':return storage.read_state(conn,path)
  if kind=='memory':
   if command=='status-fast':return storage.status(conn,check_integrity=False)
   if command=='integrity':return {'integrity':conn.execute('PRAGMA quick_check').fetchone()[0],'integrityCheckedAt':storage.datetime.now(storage.timezone.utc).isoformat()}
   return getattr(storage,command)(conn)
  account=request.get('account','PAPER')
  if account not in ('PAPER','LIVE'):raise RuntimeError('Invalid account')
  if command=='bundle':return {'state':storage.state(conn,account),'report':reports.report(conn,account),'reconcile':storage.reconcile(conn,account),'checkedAt':storage.now_iso()}
  if command=='report':return reports.report(conn)
  return getattr(storage,command)(conn,account)
 finally:conn.rollback()
for line in sys.stdin:
 request=None
 try:
  request=json.loads(line);result=read(request);response={'id':request['id'],'value':result}
 except Exception as error:
  if db is not None:
   try:db.rollback()
   except Exception:db.close();db=None
   if db is not None and isinstance(error,(sqlite3.Error,OSError)):db.close();db=None
  response={'id':request.get('id') if isinstance(request,dict) else None,'error':str(error)}
 print(json.dumps(response,separators=(',',':')),flush=True)
if db is not None:db.close()
