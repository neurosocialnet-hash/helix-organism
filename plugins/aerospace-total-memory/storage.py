import sqlite3, json, sys, os, time, hashlib, pathlib
from integrity_cache import verified_integrity, cached_integrity, launch_audit
DB=sys.argv[1]
if not os.path.isfile(DB):raise RuntimeError('MEMORY_OFFLINE: no empty Aerospace fallback')
req=json.load(sys.stdin) if not sys.stdin.isatty() else {'command':'state'}
cmd=req.get('command','state'); now=int(time.time()*1000)
read_only=cmd not in ('ingest','fuse','ai-session')
con=sqlite3.connect(pathlib.Path(DB).resolve().as_uri()+'?mode=ro',uri=True) if read_only else sqlite3.connect(DB)
con.row_factory=sqlite3.Row
if read_only:con.execute('PRAGMA query_only=ON')
else:con.executescript("""
PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
CREATE TABLE IF NOT EXISTS source_records(id TEXT PRIMARY KEY, source TEXT NOT NULL, domain TEXT NOT NULL, observed_at INTEGER NOT NULL, payload TEXT NOT NULL, payload_hash TEXT NOT NULL, confidence REAL NOT NULL DEFAULT 0, evidence TEXT NOT NULL DEFAULT '{}');
CREATE TABLE IF NOT EXISTS fused_knowledge(id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, topic TEXT NOT NULL, synthesis TEXT NOT NULL, sources TEXT NOT NULL, confidence REAL NOT NULL DEFAULT 0, contradictions TEXT NOT NULL DEFAULT '[]', ai_status TEXT NOT NULL DEFAULT 'PENDING');
CREATE TABLE IF NOT EXISTS ai_sessions(id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, purpose TEXT NOT NULL, context TEXT NOT NULL, response TEXT NOT NULL, provider TEXT NOT NULL, model TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS recycle_batches(id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, verified INTEGER NOT NULL DEFAULT 0, summary TEXT NOT NULL, pruned_count INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);
""")
def state():
 cache_dir=pathlib.Path(__file__).resolve().parents[2]/'checkpoints/memory-recovery-20261011/integrity-cache'
 result=verified_integrity(con,DB,cache_dir,force=True) if cmd=='audit' else cached_integrity(DB,cache_dir)
 if result is None:
  launch_audit(DB,cache_dir)
  integrity,verification='PENDING_FULL_CHECK',{'cached':False,'checkedAt':None,'method':'FULL_INTEGRITY_CHECK_QUEUED','status':'PENDING'}
 else:integrity,verification=result
 return {'available':integrity in ('ok','PENDING_FULL_CHECK'),'integrityVerified':integrity=='ok','path':DB,'sourceRecords':con.execute('select count(*) from source_records').fetchone()[0],'fusedKnowledge':con.execute('select count(*) from fused_knowledge').fetchone()[0],'aiSessions':con.execute('select count(*) from ai_sessions').fetchone()[0],'recycleBatches':con.execute('select count(*) from recycle_batches').fetchone()[0],'integrity':integrity,'integrityVerification':verification,'access':'READ_ONLY' if read_only else 'READ_WRITE'}
if cmd=='ingest':
 r=req['record']; payload=json.dumps(r.get('payload'),sort_keys=True,separators=(',',':')); h=hashlib.sha256(payload.encode()).hexdigest(); rid=r.get('id') or h
 con.execute('insert or ignore into source_records values(?,?,?,?,?,?,?,?)',(rid,r['source'],r.get('domain','unknown'),int(r.get('observedAt',now)),payload,h,float(r.get('confidence',0)),json.dumps(r.get('evidence',{}),sort_keys=True))); con.commit(); out={'ok':True,'id':rid,**state()}
elif cmd=='fuse':
 f=req['knowledge']; src=sorted(set(f.get('sources',[]))); canonical=json.dumps({'topic':f['topic'],'synthesis':f['synthesis'],'sources':src},sort_keys=True); fid=f.get('id') or hashlib.sha256(canonical.encode()).hexdigest()
 con.execute('insert or replace into fused_knowledge values(?,?,?,?,?,?,?,?)',(fid,now,f['topic'],f['synthesis'],json.dumps(src),float(f.get('confidence',0)),json.dumps(f.get('contradictions',[])),f.get('aiStatus','PENDING'))); con.commit(); out={'ok':True,'id':fid,**state()}
elif cmd=='ai-session':
 a=req['session']; sid=a.get('id') or hashlib.sha256((str(now)+a.get('purpose','')).encode()).hexdigest()
 con.execute('insert into ai_sessions values(?,?,?,?,?,?,?)',(sid,now,a.get('purpose','analysis'),json.dumps(a.get('context',{})),a.get('response',''),a.get('provider','local-context'),a.get('model','unconfigured'))); con.commit(); out={'ok':True,'id':sid,**state()}
elif cmd=='knowledge':
 lim=max(1,min(500,int(req.get('limit',100)))); rows=[dict(x) for x in con.execute('select * from fused_knowledge order by created_at desc limit ?',(lim,))]; out={'knowledge':rows,**state()}
else: out=state()
print(json.dumps(out,separators=(',',':')))
con.close()
