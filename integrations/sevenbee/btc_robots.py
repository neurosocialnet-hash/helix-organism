"""Three installed BTC signal robots, seven existing identities, one executor."""
import math, time
from btc_signals import signals as hummingbot_signals, SOURCE as HUMMINGBOT_SOURCE
from github_robot import signals as sma_signals, SOURCE as SMA_SOURCE

FAMILIES = ('SUPERTREND', 'MACD_BOLLINGER', 'GITHUB_SMA_CROSS')

def definitions(previous):
    result=[]
    for index, original in enumerate(previous):
        family=FAMILIES[0 if index<2 else 1 if index<4 else 2]
        bee=original['beeAssignment'][0]
        indicators=([{'type':'SUPERTREND','length':20,'multiplier':4.0,'distance':0.01}] if family==FAMILIES[0] else
                    [{'type':'BOLLINGER','length':100,'std':2.0},{'type':'MACD','fast':21,'slow':42,'signal':9}] if family==FAMILIES[1] else
                    [{'type':'SMA','period':10},{'type':'SMA','period':20}])
        result.append({**original,'id':'BTC_ROBOT_'+family+'_'+bee,'name':'BTC '+family+' · '+bee,
                       'family':family,'indicators':indicators,'source':SMA_SOURCE if family==FAMILIES[2] else HUMMINGBOT_SOURCE,
                       'synthetic':False,'scope':'PAPER_ONLY','confidenceValidated':False})
    return result

def signals(candles,now=None):
    now=time.time()*1000 if now is None else now
    result=hummingbot_signals(candles,now)
    def blocked(reason):
        return {'ready':False,'entry':False,'exit':False,'reason':reason,'confidenceValidated':False}
    try:
        if not isinstance(candles,list) or not candles:raise ValueError('BTC_OHLCV_MISSING')
        for row in candles:
            o,h,l,c,v=(float(row[k]) for k in ('o','h','l','c','v'))
            if not all(math.isfinite(x) for x in (o,h,l,c,v)) or min(o,h,l,c)<=0 or v<0 or h<max(o,l,c) or l>min(o,h,c):raise ValueError('BTC_INVALID_OHLCV')
        entry,exit,reason=sma_signals(candles,now)
        ready=reason in ('GITHUB_SMA_ENTRY','GITHUB_SMA_EXIT','GITHUB_SMA_NO_CROSS')
        if not ready: result[FAMILIES[2]]=blocked(reason)
        elif float(candles[-1]['v'])<=0:result[FAMILIES[2]]=blocked('BTC_NO_VOLUME')
        else: result[FAMILIES[2]]={'ready':True,'entry':entry,'exit':exit,'reason':reason,
                                  'candleTime':float(candles[-1]['t']),'signalExpiresAt':float(candles[-1]['t'])+180000,
                                  'confidenceValidated':False,'metrics':{'fast':10,'slow':20}}
    except (KeyError,TypeError,ValueError,OverflowError) as exc:result[FAMILIES[2]]=blocked(str(exc))
    return result
