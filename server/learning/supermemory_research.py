"""Read-only research projection; no memory creation, writes or simulated trade promotion."""
import json,sqlite3,sys,time,hashlib,math
from pathlib import Path
import importlib.util
_exclusion_spec=importlib.util.spec_from_file_location('helix_learning_exclusions',Path(__file__).with_name('learning_exclusions.py'))
_exclusions=importlib.util.module_from_spec(_exclusion_spec)
_exclusion_spec.loader.exec_module(_exclusions)
excluded=_exclusions.excluded

def project(record_id,domain,payload):
 try:
  d=json.loads(payload)
  if not isinstance(d,dict):return None
  k=d.get("knowledge",{})
  if not isinstance(k,dict):return None
  provenance=k.get("provenance",{})
  if not isinstance(provenance,dict):provenance={}
  row=k.get("record",k)
 except (ValueError,TypeError):return None
 if not isinstance(row,dict):return None
 if "evidence_json" in row:
  try:row=json.loads(row["evidence_json"])
  except (ValueError,TypeError):return None
 if not isinstance(row,dict):return None
 evidence=row.get("evidence") or {};own_provenance=row.get("provenance") or {}
 if not isinstance(evidence,dict):evidence={}
 if not isinstance(own_provenance,dict):own_provenance={}
 closed=row.get("financialTrade") is True and (evidence.get("kind")=="CLOSED_PAPER_RESULT" or own_provenance.get("result")=="closed_position") and isinstance(row.get("monetaryPnl"),(int,float)) and math.isfinite(row["monetaryPnl"])
 kind="CONFIRMED_CLOSED_OPERATION" if closed else "BLOCK_CONTEXT" if row.get("kind")=="BLOCK_DIAGNOSTIC" else "SIMULATION" if "EXPERIMENTAL" in domain or (row.get("result") if isinstance(row.get("result"),dict) else {}).get("source")=="synthetic" else "RESEARCH_CONTEXT"
 return {"memoryId":record_id,"domain":domain,"kind":kind,"asset":row.get("ticker",row.get("asset")),"strategyId":row.get("strategyId",row.get("strategy_id")),"financialTrade":closed,"monetaryPnl":row.get("monetaryPnl") if closed else None,"reward":row.get("reward",row.get("learning_reward")),"sourceTable":provenance.get("sourceTable"),"sourceRowid":provenance.get("sourceRowid"),"reasons":row.get("reasons",[]),"confidenceValidated":False}

def read(path):
 p=Path(path).resolve()
 if not p.is_file():raise RuntimeError("SUPERMEMORY_OFFLINE: no empty fallback")
 db=sqlite3.connect(p.as_uri()+"?mode=ro",uri=True,timeout=5);db.execute("PRAGMA query_only=ON")
 total=db.execute("SELECT count(*) FROM source_records").fetchone()[0]
 scan_complete=True
 records=[];closed=[];scanned=0;seen=set()
 for rid,domain,payload in db.execute("SELECT id,domain,payload FROM source_records WHERE domain NOT LIKE 'STUDY_LEGACY:%' ORDER BY rowid DESC LIMIT 5001"):
  if scanned==5000:
   scan_complete=False
   break
  scanned+=1
  if excluded(payload):continue
  record=project(rid,domain,payload)
  if record is None:continue
  asset=str(record.get('asset') or '').upper()
  if asset=='BTC' or asset.startswith(('BTC-','BTC_','BTC/')):continue
  if record['kind']=='CONFIRMED_CLOSED_OPERATION':
   identity=(record['asset'],record['memoryId'])
   if identity not in seen:seen.add(identity);closed.append(record)
  if len(records)<32:records.append(record)
 db.close();stamp=time.time()*1000
 snapshot=hashlib.sha256(json.dumps([total,[r['memoryId'] for r in records]],sort_keys=True).encode()).hexdigest()
 return {"available":True,"source":"C_SUPERMEMORY","access":"READ_ONLY","sourceWrites":0,"checkedAt":stamp,"snapshotId":snapshot,"sourceRecords":total,"scanned":scanned,"scanComplete":scan_complete,"records":records,"closedOperations":closed[:32],"confirmedClosuresInScan":len(closed),"purpose":"DEV_RESEARCH_ONLY","confidenceValidated":False,"memoryPartition":"HELIX_NON_BTC"}
if __name__=='__main__':print(json.dumps(read(sys.argv[1]),allow_nan=False))
