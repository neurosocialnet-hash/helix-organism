"""Incremental circular study. Sources are opened read-only; existing Universal and Aerospace only."""
import json,pathlib,sqlite3,sys,hashlib,datetime,time,os
from learning_exclusions import excluded
from study_sources import SourceReadError, read_source_batches
config=pathlib.Path(sys.argv[1]);top=json.loads(config.read_text(encoding='utf-8-sig'));paths=top['paths'];study=pathlib.Path(top['study']);checkpoint=study/'study_cursor.json';lock=study/'study.lock'
pause=pathlib.Path(top.get('project',str(config.parent)))/'checkpoints/fresh-memory-20261011/consolidation-paused.json'
if pause.exists():
 print(json.dumps({'status':'SKIPPED','reason':'USER_REQUEST_FRESH_MEMORY_SESSION','pauseFile':str(pause),'databaseWrites':0}));sys.exit(0)
def db(role,write=False):
 p=pathlib.Path(paths[role])
 if not p.is_file():raise RuntimeError('MEMORY_OFFLINE: '+role)
 immutable=not write and role.startswith('legacy:') and globals().get('legacy_source',{}).get('immutable',False)
 c=sqlite3.connect(p.as_uri()+('?mode=rw' if write else '?mode=ro&immutable=1' if immutable else '?mode=ro'),uri=True,timeout=15);c.row_factory=sqlite3.Row
 if not write:c.execute('pragma query_only=ON')
 return c
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,default=str)
def sha(x):return hashlib.sha256(x.encode()).hexdigest()
# File lock is OS-released on interruption; no stale lock blocks a restart.
lockfile=open(lock,'a+b');lockfile.seek(0,2)
if lockfile.tell()==0:lockfile.write(b'0');lockfile.flush()
lockfile.seek(0)
if os.name=='nt':
 import msvcrt
 try:msvcrt.locking(lockfile.fileno(),msvcrt.LK_NBLCK,1)
 except OSError:
  print(json.dumps({'status':'SKIPPED','reason':'CONSOLIDATION_ALREADY_RUNNING'}));lockfile.close();sys.exit(0)
cursors=json.loads(checkpoint.read_text()) if checkpoint.exists() else {};next_cursors=dict(cursors);now=datetime.datetime.now(datetime.timezone.utc).isoformat();batch=int(top.get('studyBatch',64));inserted=0;scanned=0
sources={'organism':['normalized_experience_sources','learning_experiences','strategic_learning','universal_memory','counterfactual_learning'],'gamedevs':['learning_reports'],'economy':['observations'],'sevenbee':['normalized_experience_sources','universal_memory','bee_learning_attribution','counterfactual_learning']}
if '--legacy-only' in sys.argv:sources={};batch=32;top['legacyStudyBatch']=32
from legacy_study import LegacyStudy
legacy=LegacyStudy(top);legacy_source=legacy.prepare();legacy_scanned=0
if legacy_source:
 paths[legacy_source['role']]=str(legacy_source['path']);sources[legacy_source['role']]=legacy_source['tables']
source_errors=[]
u=db('universal',True)
try:
 u.execute('BEGIN IMMEDIATE')
 for role,tables in sources.items():
  source=None
  try:
   source=db(role)
   prepared=read_source_batches(role,source,tables,cursors,batch,legacy.rows if legacy_source and role==legacy_source['role'] else None)
  except (SourceReadError,sqlite3.Error) as error:
   source_errors.append({'source':role,'sourcePath':paths[role],'error':str(error),'action':'SOURCE_BATCH_SKIPPED_NO_CURSOR_ADVANCE','repaired':False})
   if source is not None:source.close()
   continue
  try:
   for table,key,cursor,rows in prepared:
    if not rows:next_cursors[key]=cursor if legacy_source and role==legacy_source['role'] else 0;continue
    if legacy_source and role==legacy_source['role']:legacy_scanned+=len(rows)
    for row in rows:
     payload=dict(row);rid=payload.pop('_study_rowid');payload=legacy.normalize(payload) if legacy_source and role==legacy_source['role'] else payload;h=sha(canonical(payload));memory_key='STUDY:'+role+':'+table+':'+str(rid)+':'+h
     provenance={'source':role,'sourcePath':paths[role],'sourceTable':table,'sourceRowid':rid,'sourceHash':h,'consolidatedAt':now,'transformation':'PROVENANCE_PRESERVING_NORMALIZED_EVIDENCE','inferredExecution':False}
     if legacy_source and role==legacy_source['role']:provenance.update(legacy.provenance())
     entry=canonical({'provenance':provenance,'record':payload});scanned+=1
     if excluded(payload):continue
     changed=u.execute('INSERT OR IGNORE INTO universal_memory(memory_key,category,quality,uses,created_at,updated_at,payload_json,source_snapshot_hash) VALUES(?,?,?,1,?,?,?,?)',(memory_key,'STUDY_'+role.upper(),0.5,now,now,entry,h)).rowcount;inserted+=changed
    next_cursors[key]=rows[-1]['_study_rowid']
  finally:source.close()
 # FAT32 limit guard. No deletion or empty database fallback.
 if pathlib.Path(paths['universal']).stat().st_size>3_800_000_000:raise RuntimeError('UNIVERSAL_CAPACITY_GUARD')
 u.commit()
except: u.rollback();raise
finally:u.close()
# Universal -> Aerospace, never direct operational ingestion.
u=db('universal');a=db('aerospace',True);imported=0
from study_priority import select_aerospace_rows
try:
 rows,aerospace_cursor,priority_closed=select_aerospace_rows(u,a,cursors.get('universal:aerospace',0),batch)
 a.execute('BEGIN IMMEDIATE')
 for row in rows:
  if excluded(row['payload_json']):continue
  r=dict(row);rid=r.pop('_study_rowid');h=sha(r['payload_json']);identity='UNIVERSAL:'+r['memory_key']+':'+h;payload=canonical({'universalKey':r['memory_key'],'category':r['category'],'knowledge':json.loads(r['payload_json']),'sourceSnapshotHash':r['source_snapshot_hash']});evidence=canonical({'source':'UNIVERSAL MEMORY','path':paths['universal'],'key':r['memory_key'],'payloadHash':h});stamp=int(time.time()*1000)
  imported+=a.execute('INSERT OR IGNORE INTO source_records(id,source,domain,observed_at,payload,payload_hash,confidence,evidence) VALUES(?,?,?,?,?,?,?,?)',(identity,'UNIVERSAL MEMORY',r['category'],stamp,payload,sha(payload),r['quality'],evidence)).rowcount
  a.execute('INSERT OR IGNORE INTO fused_knowledge(id,created_at,topic,synthesis,sources,confidence,contradictions,ai_status) VALUES(?,?,?,?,?,?,?,?)',(identity,stamp,r['category'],payload,canonical(['UNIVERSAL MEMORY']),r['quality'],'[]','EVIDENCE_IMPORTED_NOT_AI_GENERATED'))
 next_cursors['universal:aerospace']=aerospace_cursor;a.commit()
except:a.rollback();raise
finally:u.close();a.close()
tmp=checkpoint.with_suffix('.tmp');tmp.write_text(json.dumps(next_cursors,indent=2),encoding='utf-8');os.replace(tmp,checkpoint)
if not legacy_source or not any(e['source']==legacy_source['role'] for e in source_errors):legacy.finish_if_empty(legacy_scanned)
result={'legacyArchives':{'enabled':bool(top.get('legacyArchivesEnabled')),'phase':legacy.state['phase'],'currentSource':legacy.state.get('source'),'completed':len(legacy.state['completed']),'failed':len(legacy.state['failed'])},'status':'DEGRADED' if source_errors else 'PASS','sourceErrors':source_errors,'time':now,'scanned':scanned,'universalInserted':inserted,'aerospaceInserted':imported,'sourceWrites':0,'pipeline':'D OPERATIVE -> E UNIVERSAL -> C AEROSPACE','incremental':True,'circular':True};(study/'study_status.json').write_text(json.dumps(result,indent=2),encoding='utf-8');print(json.dumps(result));lockfile.close()
