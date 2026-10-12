"""Fail-closed routing: 7BEE writes only its own memory, reads Organism using mode=ro."""
import os,json,sqlite3
from pathlib import Path

def resolve_paths(volume=None):
 cfg=Path(os.environ.get('HELIX_MEMORY_TOPOLOGY',str(Path(os.environ['LOCALAPPDATA'])/'DNA-Market-Helix/state/memory_topology.json')))
 if cfg.is_file():
  data=json.loads(cfg.read_text(encoding='utf-8-sig'));master=Path(data['paths']['organism']);local=Path(data['paths']['sevenbee'])
 else:
  data=json.loads(Path(__file__).with_name('config.json').read_text(encoding='utf-8-sig'));master=Path(data['master_memory']);local=Path(data['local_memory'])
 if master.resolve()==local.resolve():raise RuntimeError('MEMORY_OWNER_CONFLICT')
 for p,required in [(local,{'decisions','trades','paper_account_state'})]:
  if not p.is_file():raise RuntimeError('MEMORY_OFFLINE: '+str(p))
  c=sqlite3.connect(p.as_uri()+'?mode=ro',uri=True);tables={r[0] for r in c.execute("select name from sqlite_master where type='table'")};c.close()
  if not required.issubset(tables):raise RuntimeError('WRONG_MEMORY_SCHEMA: '+str(p))
 return {'master_memory':str(master),'local_memory':str(local)}
