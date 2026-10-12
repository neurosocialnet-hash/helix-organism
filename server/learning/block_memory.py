"""Blocked proposals are operational context, never financial outcomes or confidence samples."""
import hashlib,json

def persist_blocks(db,collective,remember,now,snapshot_hash="",source="HELIX"):
    count=0
    calibration=collective.get("confidenceCalibration") or {}
    for directive in collective.get("directives") or []:
        if directive.get("decision") not in ("WAIT","REJECT"):continue
        reasons=sorted(set(str(x) for x in directive.get("reasons") or []))
        if not reasons or not directive.get("asset"):continue
        identity=json.dumps([source,directive["asset"],directive.get("side"),reasons],sort_keys=True)
        key="BLOCK_DIAGNOSTIC:"+hashlib.sha256(identity.encode()).hexdigest()
        item={"kind":"BLOCK_DIAGNOSTIC","source":source,"observedAt":now,"asset":directive["asset"],"side":directive.get("side"),"decision":directive["decision"],"reasons":reasons,"financialTrade":False,"confidenceValidated":False,"role":"OPERATIONAL_CONTEXT","memorySource":calibration.get("source"),"memoryStatus":calibration.get("status"),"calibratableSamples":calibration.get("samples",0),"memoryApplications":directive.get("memoryApplications") or [],"requiresNewEvidence":True}
        if remember(db,key,"BLOCK_DIAGNOSTIC",.5,item,now,snapshot_hash):count+=1
    return count
