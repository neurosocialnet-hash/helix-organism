import sqlite3,json,sys,time,math
from pathlib import Path
import importlib.util
_exclusion_spec=importlib.util.spec_from_file_location('helix_learning_exclusions',Path(__file__).with_name('learning_exclusions.py'))
_exclusions=importlib.util.module_from_spec(_exclusion_spec)
_exclusion_spec.loader.exec_module(_exclusions)
excluded=_exclusions.excluded

def payoff_evidence(trades):
 rewards=[t['reward'] for t in trades if isinstance(t.get('reward'),(int,float)) and not isinstance(t['reward'],bool) and math.isfinite(t['reward'])]
 wins=[r for r in rewards if r>0];losses=[-r for r in rewards if r<0]
 if len(rewards)<30 or not wins or not losses:return None
 mean_win=sum(wins)/len(wins);mean_loss=sum(losses)/len(losses)
 return {'samples':len(rewards),'wins':len(wins),'losses':len(losses),'flat':len(rewards)-len(wins)-len(losses),'meanWin':mean_win,'meanLoss':mean_loss,'rewardRisk':mean_win/mean_loss,'minimumRewardRisk':len(losses)/len(wins),'meanNetReward':sum(rewards)/len(rewards),'method':'EMPIRICAL_NET_PAYOFF_AND_BREAK_EVEN_EXPERIMENTAL','scope':'PAPER_ONLY','confidenceValidated':False}

def collect(path):
 p=Path(path).resolve()
 if p.drive.upper()!='C:' or not p.is_file():raise ValueError('Consolidated C memory unavailable')
 c=sqlite3.connect(p.as_uri()+'?mode=ro',uri=True,timeout=5);c.execute('PRAGMA query_only=ON')
 samples={};experimental={};counts={'records':c.execute('SELECT count(*) FROM source_records').fetchone()[0],'outcomes':0,'missingConfidence':0,'excludedCounterfactuals':0,'duplicates':0,'excludedUnclosed':0}
 for domain,payload in c.execute("SELECT domain,payload FROM source_records WHERE domain NOT LIKE 'STUDY_LEGACY:%'"):
  try:d=json.loads(payload)
  except (ValueError,TypeError):continue
  if excluded(d):continue
  k=d.get('knowledge',{});provenance=k.get('provenance',{});row=k.get('record',{});table=provenance.get('sourceTable')
  if domain=='DEV_IMPORT_GRAFT_PAPER_EXPERIMENTAL' and row.get('decision',{}).get('status')=='PAPER_EXPERIMENTAL' and row.get('scope')=='PAPER_ONLY' and row.get('financialTrade') is False:
   for comparison in row.get('comparisons',[]):
    for origin in ('github','supermemory'):
     strategy=comparison.get(origin,{})
     # The native baseline only supports BTC; cross-asset ports are not operational evidence.
     if origin=='supermemory' and comparison.get('symbol')!='BTC-USD':continue
     trades={str(t.get('id')):t for t in strategy.get('training',[]) if t.get('kind')=='BACKTEST_SIMULATION' and t.get('financialTrade') is False and isinstance(t.get('confidence'),(int,float)) and not isinstance(t.get('confidence'),bool) and math.isfinite(t['confidence']) and 0<=t['confidence']<=1 and isinstance(t.get('reward'),(int,float)) and math.isfinite(t['reward'])}
     if len(trades)<30:continue
     scores=sorted(t['confidence'] for t in trades.values());n=len(scores);threshold=(scores[(n-1)//2]+scores[n//2])/2
     key=(comparison['symbol'],strategy['id'])
     experimental[key]={'asset':key[0],'strategyId':key[1],'minimumConfidence':threshold,'samples':n,'meanNetReward':sum(t['reward'] for t in trades.values())/n,'memoryId':row['id'],'confidenceValidated':False,'scope':'PAPER_ONLY','method':'TRAINING_SIGNAL_STRENGTH_MEDIAN_EXPERIMENTAL','rewardRiskEvidence':payoff_evidence(list(trades.values()))}
   continue
  if table in ('counterfactual_learning','bee_learning_attribution'):counts['excludedCounterfactuals']+=1;continue
  if table not in ('learning_experiences','strategic_learning','normalized_experience_sources'):continue
  if provenance.get('inferredExecution') is True or provenance.get('financialExecution') is False:continue
  if table=='normalized_experience_sources':
   try:row=json.loads(row['evidence_json'])
   except (KeyError,ValueError,TypeError):continue
  pnl=row.get('monetaryPnl',row.get('monetary_pnl'))
  if row.get('action')!='SELL' or not isinstance(pnl,(int,float)) or isinstance(pnl,bool) or not math.isfinite(pnl):counts['excludedUnclosed']+=1;continue
  if table=='normalized_experience_sources' and (row.get('financialTrade') is not True or row.get('evidence',{}).get('kind')!='CLOSED_PAPER_RESULT'):counts['excludedUnclosed']+=1;continue
  outcome=row.get('reward',row.get('learning_reward'));key=row.get('order_id',row.get('orderId'))
  if not key or not isinstance(outcome,(int,float)) or isinstance(outcome,bool) or not math.isfinite(outcome):continue
  counts['outcomes']+=1
  confidence=row.get('confidence',row.get('entry_confidence'))
  # Prediction of returns, synthesis confidence and bee attribution are not entry confidence.
  if not isinstance(confidence,(int,float)) or isinstance(confidence,bool) or not math.isfinite(confidence) or not 0<=confidence<=1:counts['missingConfidence']+=1;continue
  identity=(str(row.get('ticker',row.get('asset','UNKNOWN'))),str(key))
  if identity in samples:
   counts['duplicates']+=1
   if samples[identity]['confidence']!=confidence or samples[identity]['reward']!=outcome:samples[identity]['conflicting']=True
   continue
  samples[identity]={'confidence':confidence,'reward':outcome,'id':key,'asset':identity[0],'originSource':provenance.get('source')}
 c.close()
 return {'available':True,'access':'READ_ONLY','path':str(p),'checkedAt':time.time()*1000,'sourceWrites':0,'samples':[s for s in samples.values() if not s.get('conflicting')],'counts':counts,'experimentalPaper':{'enabled':bool(experimental),'resources':list(experimental.values()),'scope':'PAPER_ONLY','confidenceValidated':False}}
if __name__=='__main__':print(json.dumps(collect(sys.argv[1]),allow_nan=False))
