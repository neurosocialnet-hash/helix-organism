import os,tempfile
"""GAME-DEVS memory only. Host JSON subprocess transport; transactional CAS writes."""
import json, pathlib, sqlite3, sys
path=pathlib.Path(sys.argv[1]);path.parent.mkdir(parents=True,exist_ok=True)
if not path.is_file() and not (os.environ.get('HELIX_ALLOW_TEST_MEMORY_CREATE')=='1' and path.resolve().is_relative_to(pathlib.Path(tempfile.gettempdir()).resolve())):raise RuntimeError('MEMORY_OFFLINE: no empty GAME-DEVS fallback')
r=json.load(sys.stdin);read_only=r['command'] in ('read','assets') and path.is_file();db=sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True,timeout=20) if read_only else sqlite3.connect(path,timeout=20)
if read_only:
 db.execute("PRAGMA query_only=ON")
else:
 db.execute('PRAGMA journal_mode=WAL')
 db.execute('CREATE TABLE IF NOT EXISTS config (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)')
 db.execute('CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, bee_id TEXT NOT NULL, revision INTEGER NOT NULL, payload TEXT NOT NULL)')
 db.execute('CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, project_id TEXT, source TEXT NOT NULL, payload TEXT NOT NULL)')
 db.execute('CREATE TABLE IF NOT EXISTS learning_reports (id TEXT PRIMARY KEY, bee_id TEXT NOT NULL, source TEXT NOT NULL, result_source TEXT NOT NULL, payload TEXT NOT NULL)')
 db.commit()
with db:
 if r['command'] in ('config','assets-config'): db.execute('INSERT INTO config VALUES(1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload',(json.dumps(r['config']),))
 if r['command']=='save':
  p=r['project'];db.execute('BEGIN IMMEDIATE');prior=db.execute('SELECT revision FROM projects WHERE id=?',(p['projectId'],)).fetchone()
  if (prior[0] if prior else -1)!=r['expectedRevision']: raise ValueError('Project revision conflict')
  db.execute('INSERT INTO projects VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,payload=excluded.payload',(p['projectId'],p['beeId'],p['revision'],json.dumps(p)))
  e={'id':p['projectId']+':'+str(p['revision']),'projectId':p['projectId'],'beeId':p['beeId'],'stage':p['stage'],'source':'gamedevs','provenance':p['provenance'],'time':p['updatedAt']}
  db.execute('INSERT INTO events VALUES(?,?,?,?)',(e['id'],p['projectId'],'gamedevs',json.dumps(e)))
  if 'learningReport' in p:
   a=p['learningReport'];db.execute('INSERT INTO learning_reports VALUES(?,?,?,?,?)',(a['id'],a['beeId'],'gamedevs',a['provenance']['result'],json.dumps(a)))
from read_state import read_state
print(json.dumps(read_state(db,path,r['command'])))
db.close()
