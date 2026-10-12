"""Lossless, bounded-memory gzip chunks; byte-exact verification before relocation."""
import pathlib,gzip,hashlib,uuid,json,os,shutil,datetime,time
CHUNK_BYTES=256*1024*1024
BLOCK_BYTES=4*1024*1024
RESERVE_BYTES=1_000_000_000
def digest(p):
 h=hashlib.sha256()
 with pathlib.Path(p).open('rb') as f:
  for block in iter(lambda:f.read(BLOCK_BYTES),b''):h.update(block)
 return h.hexdigest()
def atomic_json(p,data):
 p=pathlib.Path(p);p.parent.mkdir(parents=True,exist_ok=True)
 tmp=p.with_name(p.name+'.tmp-'+uuid.uuid4().hex)
 with tmp.open('w',encoding='utf-8') as f:json.dump(data,f,indent=2,ensure_ascii=True);f.flush();os.fsync(f.fileno())
 for attempt in range(100):
  try:os.replace(tmp,p);break
  except PermissionError:
   if attempt==99:raise
   time.sleep(.05)
def archive_file(source,destination,*,progress=None,chunk_bytes=CHUNK_BYTES,reserve_bytes=RESERVE_BYTES):
 source=pathlib.Path(source);destination=pathlib.Path(destination)
 before=source.stat();destination.mkdir(parents=True,exist_ok=True)
 checkpoint=destination/('resume-'+hashlib.sha256(str(source).encode()).hexdigest()+'.json')
 parts=[];whole=hashlib.sha256();processed=0;written=0
 if checkpoint.exists():
  prior=json.loads(checkpoint.read_text())
  assert prior['source']==str(source) and prior['sourceBytes']==before.st_size and prior['sourceMtimeNs']==before.st_mtime_ns,'SOURCE_CHANGED_SINCE_CHECKPOINT'
  for part in prior['parts']:
   p=pathlib.Path(part['path']);assert digest(p)==part['compressedSha256'],'RESUME_COMPRESSED_HASH_MISMATCH'
   h=hashlib.sha256();count=0
   with gzip.open(p,'rb') as compressed:
    for block in iter(lambda:compressed.read(BLOCK_BYTES),b''):
     whole.update(block);h.update(block);count+=len(block);processed+=len(block)
     if progress:progress(processed,before.st_size,written)
   assert h.hexdigest()==part['rawSha256'] and count==part['rawBytes'],'RESUME_CHUNK_MISMATCH'
   parts.append(part);written+=part['compressedBytes']
 with source.open('rb') as src:
  src.seek(processed);remaining_total=before.st_size-processed
  while remaining_total:
   amount=min(chunk_bytes,remaining_total)
   if shutil.disk_usage(destination).free<reserve_bytes+amount+1024*1024:raise RuntimeError('FLASH_SPACE_RESERVE: '+str(destination))
   temp=destination/('partial-'+uuid.uuid4().hex+'.gz');part=hashlib.sha256();part_bytes=0
   with temp.open('xb') as raw:
    with gzip.GzipFile(filename='',mode='wb',compresslevel=6,fileobj=raw,mtime=0) as compressed:
     while part_bytes<amount:
      block=src.read(min(BLOCK_BYTES,amount-part_bytes))
      if not block:raise RuntimeError('SOURCE_TRUNCATED')
      whole.update(block);part.update(block);compressed.write(block);part_bytes+=len(block);processed+=len(block)
      if progress:progress(processed,before.st_size,written+raw.tell())
    raw.flush();os.fsync(raw.fileno())
   name=part.hexdigest()+'.gz';target=destination/name
   if target.exists():
    existing=hashlib.sha256()
    with gzip.open(target,'rb') as f:
     for block in iter(lambda:f.read(BLOCK_BYTES),b''):existing.update(block)
    if existing.hexdigest()!=part.hexdigest():raise RuntimeError('EXISTING_CHUNK_HASH_MISMATCH: '+str(target))
    assert temp.resolve().is_relative_to(destination.resolve());temp.unlink()
   else:temp.rename(target)
   size=target.stat().st_size;written+=size
   parts.append({'path':str(target),'rawBytes':part_bytes,'rawSha256':part.hexdigest(),'compressedBytes':size,'compressedSha256':digest(target)})
   remaining_total-=part_bytes
   atomic_json(checkpoint,{'source':str(source),'sourceBytes':before.st_size,'sourceMtimeNs':before.st_mtime_ns,'parts':parts})
  if src.read(1):raise RuntimeError('SOURCE_GREW')
 after=source.stat()
 if (before.st_size,before.st_mtime_ns)!=(after.st_size,after.st_mtime_ns):raise RuntimeError('SOURCE_CHANGED')
 item={'source':str(source),'sourceBytes':before.st_size,'sourceMtimeNs':before.st_mtime_ns,'sourceSha256':whole.hexdigest(),'parts':parts,'compressedBytes':written,'verified':False,'sourceRemoved':False}
 verify(item);item['verified']=True
 return item
def verify(item):
 whole=hashlib.sha256();total=0
 for part in item['parts']:
  p=pathlib.Path(part['path']);assert digest(p)==part['compressedSha256'],'COMPRESSED_HASH_MISMATCH'
  h=hashlib.sha256();size=0
  with gzip.open(p,'rb') as f:
   for block in iter(lambda:f.read(BLOCK_BYTES),b''):h.update(block);whole.update(block);size+=len(block)
  assert h.hexdigest()==part['rawSha256'] and size==part['rawBytes'],'CHUNK_RESTORE_MISMATCH'
  total+=size
 assert total==item['sourceBytes'] and whole.hexdigest()==item['sourceSha256'],'FILE_RESTORE_MISMATCH'
 return True
def restore(item,target):
 target=pathlib.Path(target);target.parent.mkdir(parents=True,exist_ok=True)
 if target.exists():
  if target.stat().st_size==item['sourceBytes'] and digest(target)==item['sourceSha256']:return target
  raise RuntimeError('RESTORE_TARGET_ALREADY_EXISTS')
 if shutil.disk_usage(target.parent).free<item['sourceBytes']+RESERVE_BYTES:raise RuntimeError('RESTORE_SPACE_RESERVE')
 tmp=target.with_name(target.name+'.restoring')
 if tmp.exists():raise RuntimeError('PARTIAL_RESTORE_EXISTS: '+str(tmp))
 whole=hashlib.sha256();size=0
 with tmp.open('xb') as output:
  for part in item['parts']:
   p=pathlib.Path(part['path']);assert digest(p)==part['compressedSha256']
   h=hashlib.sha256();n=0
   with gzip.open(p,'rb') as compressed:
    for block in iter(lambda:compressed.read(BLOCK_BYTES),b''):
     output.write(block);whole.update(block);h.update(block);size+=len(block);n+=len(block)
   assert h.hexdigest()==part['rawSha256'] and n==part['rawBytes']
  output.flush();os.fsync(output.fileno())
 assert whole.hexdigest()==item['sourceSha256'] and size==item['sourceBytes']
 tmp.rename(target);return target
