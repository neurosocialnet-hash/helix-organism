import os,tempfile
"""Independent ECONOMY SQLite, no access to V8, GAME-DEVS or Finance databases."""
import json,sqlite3,pathlib,sys,hashlib
p=pathlib.Path(sys.argv[1])
if not p.is_file() and not (os.environ.get('HELIX_ALLOW_TEST_MEMORY_CREATE')=='1' and p.resolve().is_relative_to(pathlib.Path(tempfile.gettempdir()).resolve())):raise RuntimeError('MEMORY_OFFLINE: no empty ECONOMY fallback')
if not p.exists():p.parent.mkdir(parents=True,exist_ok=True)
r=json.load(sys.stdin);read_only=r['command']=='read' and p.is_file();c=sqlite3.connect(p.resolve().as_uri()+'?mode=ro',uri=True,timeout=20) if read_only else sqlite3.connect(p,timeout=20)
if read_only:c.execute('PRAGMA query_only=ON')
else:c.execute('PRAGMA journal_mode=WAL')
if not read_only:c.executescript('CREATE TABLE IF NOT EXISTS config(id INTEGER PRIMARY KEY CHECK(id=1),payload TEXT NOT NULL);CREATE TABLE IF NOT EXISTS observations(id TEXT PRIMARY KEY,source TEXT NOT NULL,category TEXT NOT NULL,period TEXT NOT NULL,payload TEXT NOT NULL);CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,payload TEXT NOT NULL);CREATE TABLE IF NOT EXISTS world_states(id TEXT PRIMARY KEY,payload TEXT NOT NULL);')
with c:
 if r['command']=='config':c.execute('INSERT INTO config VALUES(1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload',(json.dumps(r['config']),))
 if r['command']=='collect':
  for o in r['observations']:
   key=json.dumps([o['source'],o['category'],o['region'],o['metric'],o['referencePeriod'],o['value'],o['metadata'].get('url')],sort_keys=True);id=hashlib.sha256(key.encode()).hexdigest()
   c.execute('INSERT OR IGNORE INTO observations VALUES(?,?,?,?,?)',(id,o['source'],o['category'],o['referencePeriod'],json.dumps(o)))
  c.execute('INSERT INTO runs VALUES(?,?)',(r['run']['id'],json.dumps(r['run'])))
  c.execute('INSERT INTO world_states VALUES(?,?)',(r['run']['id'],json.dumps(r['world'])))
 if r['command']=='snapshot':c.execute('INSERT OR IGNORE INTO world_states VALUES(?,?)',(r['id'],json.dumps(r['world'])))
from read_state import read_state
print(json.dumps(read_state(c,p)))
c.close()
