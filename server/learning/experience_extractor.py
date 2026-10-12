"""Normalize recorded causal evidence, including EmergentLab fallback executions."""
import hashlib
import json
import math
import importlib.util,pathlib
_exclusion_spec=importlib.util.spec_from_file_location('helix_learning_exclusions',pathlib.Path(__file__).with_name('learning_exclusions.py'))
_exclusions=importlib.util.module_from_spec(_exclusion_spec)
_exclusion_spec.loader.exec_module(_exclusions)
excluded=_exclusions.excluded


def number(value):
    if value is None:return None
    result=float(value)
    if not math.isfinite(result):raise ValueError('Non-finite learning evidence')
    return result


def extract(bee,lab):
    result={}
    for trace in bee.get('learningTrace') or []:
        if excluded(trace):continue
        if not isinstance(trace,dict) or trace.get('memorySaved') is not True:continue
        if not trace.get('orderId') or not trace.get('ticker') or number(trace.get('reward')) is None:continue
        identity=str(trace["evidenceId"]) if trace.get("evidenceId") else f"{trace.get('cycle')}|{trace.get('orderId')}|{trace.get('ticker')}|{trace.get('strategyId')}"
        key=hashlib.sha256(identity.encode()).hexdigest()
        result[key]={**trace,'origin':'BEE_TRACE','experience_key':key}
    candidates=list(lab.get('actions') or [])+[lab.get('evaluatedAction'),lab.get('lastEvaluatedAction'),lab.get('lastCausalResult')]
    for action in candidates:
        if excluded(action):continue
        if not isinstance(action,dict) or action.get('status')!='EVALUATED':continue
        if action.get('action') not in ('BUY','SELL') or (number(action.get('quantity')) or 0)<=0:continue
        if not action.get('asset') or action.get('id') is None or number(action.get('reward')) is None:continue
        start,end=number(action.get('quoteTime')),number(action.get('evaluatedQuoteTime'))
        if start is None or end is None or end<=start:continue
        # An existing Bee trace for the same order is authoritative; avoid double learning.
        if action.get('beeOrderId') and any(t.get('orderId')==action['beeOrderId'] for t in result.values()):continue
        key=hashlib.sha256(json.dumps(['LAB',action['id'],action['asset'],action['action'],start,end],separators=(',',':')).encode()).hexdigest()
        result[key]={'experience_key':key,'origin':'LAB_CAUSAL','cycle':None,'orderId':action.get('beeOrderId') or f"LAB:{action['id']}:{int(start)}",'ticker':action['asset'],'action':action['action'],
          'confidence':action.get('confidence'),'predicted':action.get('predicted'),'observed':action.get('marketReward'),'reward':action['reward'],
          'predictionError':action.get('predictionError'),'dopamineDelta':None,'synapsesUpdated':None,'weightDelta':None,
          'timing':'CAUSAL_MARKET_EVALUATION','strategyId':action.get('catalogStrategyId') or action.get('strategyId'),
          'beeIds':action.get('beeIds') or [],'memorySaved':True,'evidence':action}
    return list(result.values())


def prepare(db):
    db.execute('''CREATE TABLE IF NOT EXISTS counterfactual_learning(
      proposal_id TEXT PRIMARY KEY, recorded_at TEXT NOT NULL, asset TEXT NOT NULL,
      outcome TEXT NOT NULL, hypothetical_return REAL NOT NULL,
      financial_trade INTEGER NOT NULL CHECK(financial_trade=0), evidence_json TEXT NOT NULL)''')
    db.execute('''CREATE TABLE IF NOT EXISTS normalized_experience_sources(
      experience_key TEXT PRIMARY KEY, normalized_cycle INTEGER NOT NULL UNIQUE,
      source_cycle INTEGER, origin TEXT NOT NULL, source_snapshot_hash TEXT NOT NULL,
      evidence_json TEXT NOT NULL)''')
    db.execute('''CREATE TABLE IF NOT EXISTS learning_extraction_audit(
      snapshot_id INTEGER PRIMARY KEY, snapshot_hash TEXT NOT NULL,
      candidates INTEGER NOT NULL, inserted INTEGER NOT NULL, verified INTEGER NOT NULL)''')


def persist(db,traces,recorded_at,snapshot_hash):
    prepare(db);inserted=0
    for t in traces:
        key=t['experience_key']
        if db.execute('SELECT 1 FROM normalized_experience_sources WHERE experience_key=?',(key,)).fetchone():continue
        existing=db.execute('SELECT cycle FROM strategic_learning WHERE experience_key=?',(key,)).fetchone()
        cycle=int(t.get('cycle') or 0)
        if existing:cycle=existing[0]
        elif cycle<=0 or db.execute('SELECT 1 FROM learning_experiences WHERE cycle=?',(cycle,)).fetchone():
            cycle=db.execute('SELECT COALESCE(MAX(cycle),0)+1 FROM learning_experiences').fetchone()[0]
        values=[number(t.get(k)) for k in ('predicted','observed','reward','predictionError','dopamineDelta','synapsesUpdated','weightDelta')]
        db.execute('''INSERT OR IGNORE INTO learning_experiences
          (cycle,recorded_at,order_id,ticker,action,predicted,observed,reward,prediction_error,dopamine_delta,synapses_updated,weight_delta,timing,strategy_id,bee_ids_json,memory_saved)
          VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)''',(cycle,recorded_at,t.get('orderId'),t.get('ticker'),t.get('action'),*values,t.get('timing'),t.get('strategyId'),json.dumps(t.get('beeIds') or [])))
        db.execute('''INSERT OR IGNORE INTO strategic_learning
          (experience_key,recorded_at,cycle,order_id,ticker,action,strategy_id,learning_reward,monetary_pnl,prediction_error,timing,bee_ids_json,source_snapshot_hash)
          VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)''',(key,recorded_at,cycle,t.get('orderId'),t.get('ticker'),t.get('action'),t.get('strategyId'),number(t.get('reward')),number(t.get('monetaryPnl')),number(t.get('predictionError')),t.get('timing'),json.dumps(t.get('beeIds') or []),snapshot_hash))
        if not db.execute('SELECT 1 FROM strategic_learning s JOIN learning_experiences l ON s.cycle=l.cycle WHERE s.experience_key=? AND l.order_id=?',(key,t.get('orderId'))).fetchone():
            raise RuntimeError('NORMALIZED_EXPERIENCE_VERIFY_FAILED')
        db.execute('INSERT INTO normalized_experience_sources VALUES(?,?,?,?,?,?)',(key,cycle,t.get('cycle'),t['origin'],snapshot_hash,json.dumps(t,ensure_ascii=False,allow_nan=False)))
        inserted+=0 if existing else 1
    return inserted


def persist_counterfactuals(db,lab,recorded_at):
    prepare(db)
    for item in (lab.get('hiveLifecycle') or {}).get('results') or []:
        if item.get('status')!='COUNTERFACTUAL_EVALUATED' or item.get('financialTrade') is not False:continue
        reward=number(item.get('hypotheticalReturn'))
        if not item.get('id') or not item.get('asset') or reward is None:continue
        db.execute('INSERT OR IGNORE INTO counterfactual_learning VALUES(?,?,?,?,?,0,?)',
          (item['id'],recorded_at,item['asset'],item.get('outcome') or 'OBSERVED',reward,json.dumps(item,allow_nan=False)))


def backfill(db):
    prepare(db);db.commit();scanned=inserted=candidates=0
    for oid,at,bee_json,lab_json in db.execute('SELECT o.id,o.recorded_at,o.bee_json,o.lab_json FROM observations o LEFT JOIN learning_extraction_audit a ON a.snapshot_id=o.id WHERE a.verified IS NULL OR a.verified!=1 ORDER BY o.id'):
        if db.execute('SELECT 1 FROM learning_extraction_audit WHERE snapshot_id=? AND verified=1',(oid,)).fetchone():continue
        bee=json.loads(bee_json or '{}');lab=json.loads(lab_json or '{}')
        digest=hashlib.sha256((bee_json or '{}').encode()).hexdigest();traces=extract(bee,lab)
        with db:
            count=persist(db,traces,at,digest)
            db.execute('INSERT OR REPLACE INTO learning_extraction_audit VALUES(?,?,?,?,1)',(oid,digest,len(traces),count))
        scanned+=1;inserted+=count;candidates+=len(traces)
    return {'scannedSnapshots':scanned,'candidatesIncludingRepeatedSnapshots':candidates,'insertedUniqueExperiences':inserted,'verified':True}


def require_extracted(db):
    prepare(db)
    missing=db.execute('SELECT COUNT(*) FROM observations o LEFT JOIN learning_extraction_audit a ON a.snapshot_id=o.id WHERE a.verified IS NULL OR a.verified!=1').fetchone()[0]
    db.commit()
    if missing:raise RuntimeError(f'MEMORY_RECYCLING_PAUSED: {missing} snapshots await verified experience extraction')
