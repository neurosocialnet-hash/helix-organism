"""Hummingbot BTC spot signal adaptation; no orders or memory writes.
Modified from Hummingbot Apache-2.0 rules, pinned in the research manifest.
Uses the same ATR/MACD seeds as TA-Lib for comparison with Freqtrade.
"""
import math,statistics,time

SOURCE={'repo':'hummingbot/hummingbot','commit':'9af100d6822da7d2d0291a906c730ef172284ee2','license':'Apache-2.0','adaptation':'BTC_USD_SPOT_LONG_ONLY_1M_PAPER','confidenceValidated':False}
def definitions(previous):
    result=[]
    for i,d in enumerate(previous):
        family='SUPERTREND' if i<4 else 'MACD_BOLLINGER'
        result.append({**d,'id':f'HB_BTC_{family}_{d["beeAssignment"][0]}','name':f'BTC {family} · {d["beeAssignment"][0]}','family':family,'source':SOURCE,'indicators':[{'type':'SUPERTREND','length':20,'multiplier':4.0,'distance':0.01}] if i<4 else [{'type':'BOLLINGER','length':100,'std':2.0},{'type':'MACD','fast':21,'slow':42,'signal':9}], 'scope':'PAPER_ONLY'})
    return result

def signals(candles,now=None):
    now=time.time()*1000 if now is None else now
    def invalid(reason):return {f:{'ready':False,'entry':False,'exit':False,'reason':reason} for f in ['SUPERTREND','MACD_BOLLINGER']}
    if not isinstance(candles,list) or len(candles)<150:return invalid('BTC_CANDLE_WARMUP')
    rows=[]
    try:
        for row in candles:
            t=float(row['t']);o,h,l,c,v=(float(row[k]) for k in ['o','h','l','c','v'])
            if not all(math.isfinite(x) for x in [t,o,h,l,c,v]) or min(o,h,l,c)<=0 or v<0 or h<max(o,c,l) or l>min(o,c):return invalid('BTC_INVALID_OHLCV')
            if rows and t!=rows[-1][0]+60000:return invalid('BTC_CANDLE_GAP')
            if t+60000>now:return invalid('BTC_UNCLOSED_CANDLE')
            rows.append((t,o,h,l,c,v))
    except (KeyError,TypeError,ValueError):return invalid('BTC_INVALID_OHLCV')
    if now-rows[-1][0]-60000>120000:return invalid('BTC_STALE_CANDLE')
    closes=[r[4] for r in rows];n=len(rows)
    # TA-Lib ATR: first true range at index 1, SMA seed at index length.
    tr=[0]+[max(r[2]-r[3],abs(r[2]-rows[i-1][4]),abs(r[3]-rows[i-1][4])) for i,r in enumerate(rows) if i]
    atr=sum(tr[1:21])/20;direction=1;upper=lower=float('nan');trend=float('nan')
    for i in range(20,n):
        if i>20:atr=(atr*19+tr[i])/20
        mid=(rows[i][2]+rows[i][3])/2;up,lo=mid+4*atr,mid-4*atr
        if closes[i]>upper:direction=1
        elif closes[i]<lower:direction=-1
        else:
            if direction>0 and lo<lower:lo=lower
            if direction<0 and up>upper:up=upper
        upper,lower=up,lo;trend=lo if direction>0 else up
    distance=abs(closes[-1]-trend)/closes[-1]
    # TA-Lib MACD seeds fast and slow EMA at the shared slow start.
    slow=sum(closes[:42])/42;fast=sum(closes[21:42])/21;values=[fast-slow]
    for c in closes[42:]:
        fast+=(c-fast)*2/22;slow+=(c-slow)*2/43;values.append(fast-slow)
    signal=sum(values[:9])/9
    for value in values[9:]:signal+=(value-signal)*2/10
    macd=values[-1];hist=macd-signal
    mean=statistics.fmean(closes[-100:]);std=statistics.pstdev(closes[-100:]);bbp=(closes[-1]-(mean-2*std))/(4*std) if std>0 else 0.5
    common={'ready':True,'candleTime':rows[-1][0],'signalExpiresAt':rows[-1][0]+180000,'confidenceValidated':False}
    liquid=rows[-1][5]>0
    return {
        'SUPERTREND':{**common,'entry':liquid and direction==1 and distance<0.01,'exit':liquid and direction==-1 and distance<0.01,'reason':'BTC_SUPERTREND_SIGNAL','metrics':{'direction':direction,'distance':distance,'trend':trend}},
        'MACD_BOLLINGER':{**common,'entry':liquid and bbp<0 and hist>0 and macd<0,'exit':liquid and bbp>1 and hist<0 and macd>0,'reason':'BTC_MACD_BOLLINGER_SIGNAL','metrics':{'bbp':bbp,'macd':macd,'histogram':hist}}
    }
