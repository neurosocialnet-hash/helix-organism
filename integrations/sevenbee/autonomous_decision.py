"""Local BTC PAPER decision. No HELIX requests, calibration, RCT, VFB or votes."""
import hashlib,json,math,time,statistics

POLICY={'maxExposureFraction':.1,'maxSpreadBps':30,'maxSlippageBps':20,
        'maxDrawdown':.1,'maxPeriodLossFraction':.03,'liquidityFraction':.001,
        'maxQuoteAgeMs':120000,'maxVolatility':.1}

def number(value):
    if isinstance(value,bool):return None
    try: result=float(value)
    except (TypeError,ValueError,OverflowError):return None
    return result if math.isfinite(result) else None

def decide(engine,ticker,bees,now=None):
    now=time.time()*1000 if now is None else now
    config=engine.paper_account.config;state=engine.paper_account.state()
    if config.get('instrument')!='BTC_USD':raise ValueError('Autonomous robots require BTC_USD')
    price=number(ticker.get('price'));raw=ticker.get('raw') or {}
    bid=number(raw.get('b'));ask=number(raw.get('k'));quote_time=number(raw.get('t'))
    if quote_time is not None and quote_time<1e12:quote_time*=1000
    liquidity=number(ticker.get('liquidityNotional'));fee=number(config.get('fee_rate'));slip=number(config.get('slippage_bps'))
    spread=(ask-bid)/price*10000 if price and price>0 and bid and bid>0 and ask and ask>=bid else None
    definitions={d['beeAssignment'][0]:d for d in engine.synthetic_definitions}
    proposals=[]
    for bee in bees:
        definition=definitions[bee.id];signal=engine.btc_signals[definition['family']]
        proposals.append({'beeId':bee.id,'strategyId':definition['id'],'strategyFamily':definition['family'],
                          'intent':'EXIT_PROPOSAL' if bee.action=='SELL' else 'ENTRY_PROPOSAL' if bee.action=='BUY' else 'WAIT',
                          'signalReason':bee.reason,'source':'SEVENBEE_LOCAL_BTC_ROBOT','scope':'PAPER_ONLY',
                          'confidenceValidated':False,'independenceVerified':False,
                          'candleTime':signal.get('candleTime'),'signalExpiresAt':signal.get('signalExpiresAt')})
    with engine.local.lock:
        last=engine.local.db.execute("SELECT detail_json FROM trades WHERE mode='PAPER' AND instrument=? AND status='FILLED' AND side='BUY' ORDER BY id DESC LIMIT 1",(config['instrument'],)).fetchone()
        loss=engine.local.db.execute("SELECT COALESCE(SUM(pnl),0) FROM trades WHERE mode='PAPER' AND instrument=? AND ts>=?",(config['instrument'],now/1000-now/1000%86400)).fetchone()[0]
    detail=json.loads(last[0] or '{}') if last else {}
    recorded_owners=detail.get('strategy_families') or []
    owners=[family for family in recorded_owners if family in engine.btc_signals]
    family=None;side='HOLD';reason='BTC_NO_ROBOT_SIGNAL'
    for definition in engine.synthetic_definitions:
        candidate=definition['family'];signal=engine.btc_signals[candidate]
        stamp=number(signal.get('candleTime'));expiry=number(signal.get('signalExpiresAt'))
        valid=signal.get('ready') is True and stamp is not None and stamp+60000<=now and expiry is not None and expiry>=now
        if not valid:continue
        if state['quantity']>0 and signal.get('exit') and (not owners or candidate in owners):
            family=candidate;side='SELL';reason='BTC_OWNER_ROBOT_EXIT' if owners else 'BTC_LEGACY_POSITION_ROBOT_EXIT';break
        if state['quantity']<=0 and signal.get('entry'):
            family=candidate;side='BUY';reason='BTC_ROBOT_ENTRY';break
    errors=[]
    if price is None or price<=0 or quote_time is None or quote_time>now+60000 or now-quote_time>POLICY['maxQuoteAgeMs']:errors.append('INVALID_OR_STALE_QUOTE')
    if spread is None:errors.append('INVALID_OR_MISSING_SPREAD')
    elif spread>POLICY['maxSpreadBps']:errors.append('SPREAD_LIMIT')
    if liquidity is None or liquidity<=0:errors.append('MISSING_EXECUTABLE_LIQUIDITY')
    if ticker.get('exitFeasible') is not True:errors.append('EXIT_NOT_FEASIBLE')
    if fee is None or not 0<=fee<1 or slip is None or not 0<=slip<=POLICY['maxSlippageBps']:errors.append('INVALID_EXECUTION_COSTS')
    closes=[number(row.get('c')) for row in engine.candles]
    if len(closes)<5 or any(p is None or p<=0 for p in closes):errors.append('INSUFFICIENT_VOLATILITY_DATA')
    else:
        window=closes[-61:]
        if statistics.pstdev([b/a-1 for a,b in zip(window,window[1:])])>POLICY['maxVolatility']:errors.append('VOLATILITY_LIMIT')
    equity=state['cash']+state['quantity']*(price or 0)
    if side=='BUY':
        drawdown=max(0,1-equity/max(state['initial_capital'],equity))
        if drawdown>=POLICY['maxDrawdown']:errors.append('DRAWDOWN_LIMIT')
        if max(0,-loss)+max(0,state['entry_cost']-state['quantity']*(price or 0))>=equity*POLICY['maxPeriodLossFraction']:errors.append('PERIOD_LOSS_LIMIT')
    quantity=0.0
    if side!='HOLD' and not errors:
        rate=fee+(spread+slip)/10000
        if side=='SELL':quantity=state['quantity']
        else:
            budget=number(config.get('paper_order_usd'))
            if budget is None or budget<=0:errors.append('INVALID_ORDER_BUDGET')
            else:quantity=min(budget,equity*POLICY['maxExposureFraction'],liquidity*POLICY['liquidityFraction'],state['cash']/(1+rate))/(price or 1)
    chosen=[p for p in proposals if p['strategyFamily']==family]
    candle=engine.btc_signals[family].get('candleTime') if family else None
    key=hashlib.sha256(json.dumps(['SEVENBEE_AUTONOMOUS_V1',config['instrument'],side,candle],separators=(',',':')).encode()).hexdigest()
    d={'id':key,'asset':config['instrument'].split('_')[0],'side':side,'decision':'APPROVE' if side!='HOLD' and not errors and quantity>0 else 'WAIT',
       'reason':reason,'reasons':errors,'price':price,'quoteTime':quote_time,'quantity':quantity,
       'estimatedFeeRate':fee,'estimatedSpreadBps':spread,'estimatedSlippageBps':slip,
       'supporting_bees':[p['beeId'] for p in chosen],'opposing_bees':[],'abstaining_bees':[p['beeId'] for p in proposals if p not in chosen],
       'strategy_families':[family] if family else [],'supporting_strategies':[p['strategyId'] for p in chosen],
       'attribution_weights':{p['beeId']:1/len(chosen) for p in chosen},'proposals':proposals,
       'scope':'PAPER_ONLY','decisionOwner':'SEVENBEE','confidenceValidated':False,
       'positionEntryFamilies':recorded_owners,'legacyOwnerUnknown':bool(state['quantity']>0 and not owners)}
    ticker['preTrade']={'source':'CRYPTOCOM_EXCHANGE_PUBLIC','instrument':config['instrument'],'price':price,'quoteTime':quote_time,
                        'liquidityNotional':liquidity,'spreadBps':spread,'slippageBps':slip,'exitFeasible':ticker.get('exitFeasible'),
                        'financialAccountShared':False,'decisionOwner':'SEVENBEE'}
    return {'architecture':'SEVENBEE_AUTONOMOUS_V1','execution':False,'directives':[d],
            'decisionOwner':'SEVENBEE','helixRequired':False,'policy':POLICY.copy(),
            'robots':{family:dict(signal) for family,signal in engine.btc_signals.items()}}
