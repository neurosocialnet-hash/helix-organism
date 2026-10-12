"""Read-only projection of fully closed PAPER position episodes."""
import hashlib,json,math

def finite(v):return isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v)

def closed_traces(rows):
 books={};traces=[]
 for row in rows:
  if row.get('mode')!='PAPER' or row.get('status')!='FILLED':continue
  instrument=row.get('instrument');side=row.get('side');price=row.get('price');notional=row.get('notional');fee=row.get('fee')
  if not instrument or side not in ('BUY','SELL') or not all(finite(v) and v>=0 for v in (price,notional,fee)) or price<=0:continue
  try:detail=json.loads(row.get('detail_json') or '{}')
  except (ValueError,TypeError):continue
  modern=detail.get('accountingVersion',1)>=3
  quantity=detail.get('quantity') if modern else (notional-fee)/price if side=='BUY' else notional/price
  if not finite(quantity) or quantity<=0:continue
  costs=fee+(detail.get('spreadCost',0)+detail.get('slippageCost',0) if modern else 0)
  if not finite(costs) or costs<0:continue
  book=books.setdefault(instrument,{'held':0.,'basis':0.,'entries':[],'exits':[],'pnl':0.,'valid':True})
  key=str(row.get('external_id') or row.get('id'))
  if side=='BUY':
   cost=notional+costs if modern else notional
   confidence=detail.get('effectiveConfidence',detail.get('mean_confidence'))
   confidence=confidence if finite(confidence) and 0<=confidence<=1 else None
   book['held']+=quantity;book['basis']+=cost
   book['entries'].append({'orderId':key,'costBasis':cost,'confidence':confidence,'beeIds':detail.get('supporting_bees') or [],'strategies':[p.get('strategyId') for p in detail.get('proposals',[]) if p.get('beeId') in (detail.get('supporting_bees') or [])],'at':row.get('ts')})
   continue
  held=book['held']
  if held<=0 or quantity>held+1e-9:book['valid']=False;continue
  consumed=book['basis']*min(1,quantity/held);expected=notional-costs-consumed;pnl=row.get('pnl')
  if not finite(pnl) or not math.isclose(expected,pnl,rel_tol=1e-7,abs_tol=1e-8):book['valid']=False
  book['pnl']+=pnl if finite(pnl) else 0
  book['held']=max(0,held-quantity);book['basis']=max(0,book['basis']-consumed)
  book['exits'].append({'orderId':key,'pnl':pnl,'beeIds':detail.get('supporting_bees') or [],'at':row.get('ts')})
  if book['held']>1e-12:continue
  entries=book['entries'];cost_basis=sum(e['costBasis'] for e in entries)
  if book['valid'] and entries and cost_basis>0:
   evidence_id='CLOSED:'+instrument+':'+key
   known=all(e['confidence'] is not None for e in entries)
   confidence=sum(e['confidence']*e['costBasis'] for e in entries)/cost_basis if known else None
   bees=sorted({b for e in entries for b in e['beeIds']});strategies=sorted({s for e in entries for s in e['strategies'] if s})
   traces.append({'experience_key':hashlib.sha256(evidence_id.encode()).hexdigest(),'origin':'SEVENBEE_CLOSED_PAPER','cycle':None,'orderId':evidence_id,'ticker':instrument.split('_')[0],'action':'SELL','confidence':confidence,'confidenceOrigin':'EXECUTED_ENTRY_COST_BASIS_WEIGHTED' if known else 'ENTRY_CONFIDENCE_UNAVAILABLE','monetaryPnl':book['pnl'],'reward':book['pnl']/cost_basis,'observed':book['pnl']/cost_basis,'costBasis':cost_basis,'timing':'LEDGER_CONFIRMED_POSITION_CLOSURE','strategyId':'+'.join(strategies) or None,'beeIds':bees,'memorySaved':True,'financialTrade':True,'evidence':{'kind':'CLOSED_PAPER_RESULT','entries':entries,'exits':book['exits'],'positionClosed':True,'closedTradeId':row.get('id')},'entryOrderIds':[e['orderId'] for e in entries]})
  books[instrument]={'held':0.,'basis':0.,'entries':[],'exits':[],'pnl':0.,'valid':True}
 return traces
