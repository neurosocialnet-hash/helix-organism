import json,sqlite3,pathlib,sys,os,time
cfg=pathlib.Path(os.environ['LOCALAPPDATA'])/'DNA-Market-Helix/state/memory_topology.json'
top=json.loads(cfg.read_text(encoding='utf-8-sig'));p=pathlib.Path(top['paths']['aerospace']).resolve()
if p.drive.upper()!='C:' or not p.is_file():raise RuntimeError('La memoria consolidada de C: no está disponible')
c=sqlite3.connect(p.as_uri()+'?mode=ro',uri=True,timeout=5);c.execute('PRAGMA query_only=ON')
counts={name:c.execute('SELECT count(*) FROM '+name).fetchone()[0] for name in ['source_records','fused_knowledge']}
records=[]
for id,source,domain,observed,confidence,payload in c.execute('SELECT id,source,domain,observed_at,confidence,substr(payload,1,65536) FROM source_records ORDER BY rowid DESC LIMIT 16'):
 try:d=json.loads(payload)
 except Exception:d={}
 fields={k:d[k] for k in ['asset','ticker','action','reward','outcome','source','metric','value','strategyId'] if k in d and isinstance(d[k],(str,int,float,bool))}
 preview=next((str(d[k])[:240] for k in ['summary','lesson','topic','title'] if isinstance(d.get(k),str)),None)
 records.append({'id':id,'source':source,'domain':domain,'observedAt':observed,'confidence':confidence,'fields':fields,'summary':preview})
c.close();print(json.dumps({'available':True,'access':'READ_ONLY','path':str(p),'counts':counts,'records':records,'sourceWrites':0,'checkedAt':time.time()*1000},ensure_ascii=True))