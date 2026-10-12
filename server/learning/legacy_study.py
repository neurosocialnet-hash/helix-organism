"""Restore one verified legacy snapshot at a time; read bounded historical projections."""
import pathlib,json,sqlite3,os,shutil,tempfile,datetime,hashlib
from legacy_archive import restore,atomic_json
ALLOWED_TABLES=('learning_experiences','strategic_learning','universal_memory','counterfactual_learning','learning_reports','observations','decisions','trades','bee_learning_attribution','memory_recycle_batches','consolidation','finance_ledger','finance_snapshots')
MAX_FIELD_BYTES=65536
class LegacyStudy:
 def __init__(self,top):
  self.top=top;self.study=pathlib.Path(top['study']);self.status_path=self.study/'legacy_processing_status.json';self.current=None
  self.state=json.loads(self.status_path.read_text()) if self.status_path.exists() else {'phase':'WAITING','completed':[],'failed':{},'source':None}
  self.state.setdefault('completed',[]);self.state.setdefault('failed',{})
 def save(self,**fields):
  self.state.update(fields,time=datetime.datetime.now().isoformat());atomic_json(self.status_path,self.state)
 def prepare(self):
  if not self.top.get('legacyArchivesEnabled'):return None
  registry=pathlib.Path(self.top['legacyArchiveRegistry'])
  if not registry.is_file():self.save(phase='WAITING',source=None);return None
  data=json.loads(registry.read_text())
  scratch=pathlib.Path(self.top['legacyArchiveScratch'])
  allowed=pathlib.Path(os.environ['LOCALAPPDATA'])/'DNA-Market-Helix/archive-scratch'
  test_allowed=os.environ.get('HELIX_ALLOW_TEST_MEMORY_CREATE')=='1' and scratch.resolve().is_relative_to(pathlib.Path(tempfile.gettempdir()).resolve())
  if scratch.resolve()!=allowed.resolve() and not test_allowed:raise RuntimeError('UNAUTHORIZED_LEGACY_SCRATCH_PATH')
  scratch.mkdir(parents=True,exist_ok=True)
  candidates=[e for e in data['entries'] if e.get('kind')=='database' and e.get('status')=='QUEUED' and e['id'] not in self.state['completed'] and e['id'] not in self.state['failed']]
  current_id=self.state.get('currentId');candidates.sort(key=lambda e:(e['id']!=current_id,sum(f['sourceBytes'] for f in e['files'])))
  if not candidates:self.save(phase='PARTIAL' if self.state['failed'] else 'COMPLETE' if data['entries'] else 'WAITING',source=None,currentId=None);return None
  # Reuse a fully archived, unchanged source in immutable mode when its WAL is empty.
  # This avoids reconstructing a second 13GB copy; original files are never removed here.
  for candidate in candidates:
   original=self.prepare_original(candidate)
   if original:return original
  free=shutil.disk_usage(scratch).free;entry=None
  for e in candidates:
   folder=scratch/e['id']
   needed=sum(f['sourceBytes'] for f in e['files'] if not (folder/pathlib.Path(f['source']).name).is_file())
   if needed+1_000_000_000<=free:entry=e;break
  if entry is None:self.save(phase='WAITING_SPACE',source=candidates[0]['sourceMain'],error='C: requiere espacio temporal para reconstruir una copia; los originales siguen archivados.');return None
  folder=scratch/entry['id'];folder.mkdir(exist_ok=True)
  assert folder.resolve().is_relative_to(scratch.resolve())
  marker=folder/'.archive_identity';marker.write_text(entry['id'])
  try:
   self.save(phase='RESTORING',source=entry['sourceMain'],currentId=entry['id'],error=None)
   for f in entry['files']:restore(f,folder/pathlib.Path(f['source']).name)
   main=folder/pathlib.Path(entry['sourceMain']).name
   c=sqlite3.connect(main.as_uri()+'?mode=ro',uri=True,timeout=20);c.execute('pragma query_only=ON')
   tables={row[0] for row in c.execute("select name from sqlite_master where type='table'")}
   selected=[name for name in ALLOWED_TABLES if name in tables];c.close()
   if not selected:raise RuntimeError('NO_SUPPORTED_LEGACY_TABLES')
   self.current={'entry':entry,'folder':folder,'path':main,'tables':selected,'role':'legacy:'+entry['id']}
   self.save(phase='READING',source=entry['sourceMain'],currentId=entry['id'],tables=selected)
   return self.current
  except Exception as exc:
   self.state['failed'][entry['id']]=str(exc);self.save(phase='ERROR',source=entry['sourceMain'],error=str(exc));return None
 def prepare_original(self,entry):
  main_file=next((f for f in entry['files'] if f['source']==entry['sourceMain']),None)
  if not main_file or not main_file.get('verified'):return None
  main=pathlib.Path(entry['sourceMain']).resolve()
  home=pathlib.Path(os.environ.get('USERPROFILE','C:/Users/NETBOX')).resolve()
  test_allowed=os.environ.get('HELIX_ALLOW_TEST_MEMORY_CREATE')=='1' and main.is_relative_to(pathlib.Path(tempfile.gettempdir()).resolve())
  if not main.is_relative_to(home) and not test_allowed:return None
  if str(main).casefold() in {str(pathlib.Path(p).resolve()).casefold() for p in self.top['paths'].values()}:return None
  # Immutable SQLite cannot replay a non-empty WAL: use the restored snapshot in that case.
  wal=pathlib.Path(str(main)+'-wal')
  if any(f['source'].endswith('-wal') and f['sourceBytes'] for f in entry['files']) or (wal.exists() and wal.stat().st_size):return None
  for f in entry['files']:
   path=pathlib.Path(f['source'])
   if not path.is_file() or path.is_symlink():return None
   st=path.stat()
   if (st.st_size,st.st_mtime_ns)!=(f['sourceBytes'],f['sourceMtimeNs']):return None
  cached=self.state.setdefault('verifiedOriginals',{}).get(entry['id'])
  stamp={'sha256':main_file['sourceSha256'],'size':main_file['sourceBytes'],'mtimeNs':main_file['sourceMtimeNs']}
  if cached!=stamp:
   self.save(phase='VERIFYING_ORIGINAL_READ_ONLY',source=str(main),currentId=entry['id'])
   h=hashlib.sha256()
   with main.open('rb') as original:
    for block in iter(lambda:original.read(4*1024*1024),b''):h.update(block)
   st=main.stat()
   if h.hexdigest()!=stamp['sha256'] or st.st_size!=stamp['size'] or st.st_mtime_ns!=stamp['mtimeNs']:return None
   self.state['verifiedOriginals'][entry['id']]=stamp
  c=sqlite3.connect(main.as_uri()+'?mode=ro&immutable=1',uri=True,timeout=20)
  try:
   tables={row[0] for row in c.execute("select name from sqlite_master where type='table'")}
   selected=[name for name in ALLOWED_TABLES if name in tables]
  finally:c.close()
  if not selected:return None
  self.current={'entry':entry,'folder':None,'path':main,'tables':selected,'role':'legacy:'+entry['id'],'immutable':True,'sourceMode':'VERIFIED_ORIGINAL_READ_ONLY'}
  self.save(phase='READING',source=str(main),currentId=entry['id'],tables=selected,sourceMode='VERIFIED_ORIGINAL_READ_ONLY',error=None)
  return self.current
 def rows(self,source,table,cursor,batch):
  columns=[row[1] for row in source.execute('pragma table_info("'+table.replace('"','""')+'")')]
  projections=['rowid AS _study_rowid']
  for name in columns:
   q='"'+name.replace('"','""')+'"';alias='"_archive_bytes_'+name.replace('"','""')+'"'
   projections.extend(['CASE WHEN length(CAST('+q+' AS BLOB))>'+str(MAX_FIELD_BYTES)+' THEN NULL ELSE '+q+' END AS '+q,'length(CAST('+q+' AS BLOB)) AS '+alias])
  rows=source.execute('SELECT '+','.join(projections)+' FROM "'+table.replace('"','""')+'" WHERE rowid>? ORDER BY rowid LIMIT ?',(cursor,min(batch,int(self.top.get('legacyStudyBatch',8))))).fetchall()
  return rows
 def normalize(self,payload):
  lengths={k[len('_archive_bytes_'):]:payload.pop(k) for k in list(payload) if k.startswith('_archive_bytes_')}
  for key,size in lengths.items():
   if size and size>MAX_FIELD_BYTES:payload[key]={'archivedField':True,'bytes':size,'retrieval':'VERIFIED_LEGACY_ARCHIVE'}
  return payload
 def provenance(self):
  entry=self.current['entry'];main=next(f for f in entry['files'] if f['source']==entry['sourceMain'])
  return {'legacyArchiveId':entry['id'],'archiveRegistry':self.top['legacyArchiveRegistry'],'originalSourcePath':entry['sourceMain'],'archiveFileSha256':main['sourceSha256'],'historicalEvidence':True,'financialExecution':False,'transformation':'LEGACY_ARCHIVE_BOUNDED_PROJECTION'}
 def finish_if_empty(self,scanned):
  if not self.current or scanned:return
  entry=self.current['entry'];folder=self.current['folder']
  self.state['completed'].append(entry['id']);self.save(phase='WAITING',source=None,currentId=None)
  if folder is None:
   self.current=None
   return
  scratch=pathlib.Path(self.top['legacyArchiveScratch'])
  assert folder.resolve().is_relative_to(scratch.resolve()) and (folder/'.archive_identity').read_text()==entry['id']
  targets={folder/pathlib.Path(f['source']).name for f in entry['files']}
  main=folder/pathlib.Path(entry['sourceMain']).name
  targets.update(pathlib.Path(str(main)+suffix) for suffix in ('-wal','-shm','-journal'))
  for p in targets:
   assert p.resolve().is_relative_to(folder.resolve())
   if p.is_file():p.unlink()
  (folder/'.archive_identity').unlink()
  try:folder.rmdir()
  except OSError:pass
  self.current=None
