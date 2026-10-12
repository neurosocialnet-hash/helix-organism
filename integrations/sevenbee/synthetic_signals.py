"""Evaluate the imported rule definitions using OHLC candles; no orders or rewards."""
import json
from pathlib import Path

DEFINITIONS=json.loads(Path(__file__).with_name('synthetic_strategies.json').read_text(encoding='utf-8'))['strategies']

def ema(values,period):
    result=[];value=values[0]
    for price in values:
        value+=2/(period+1)*(price-value);result.append(value)
    return result

def rsi(values,period):
    if len(values)<=period:return None
    changes=[b-a for a,b in zip(values,values[1:])]
    gain=sum(max(0,x) for x in changes[:period])/period;loss=sum(max(0,-x) for x in changes[:period])/period
    for change in changes[period:]:gain=(gain*(period-1)+max(0,change))/period;loss=(loss*(period-1)+max(0,-change))/period
    return 100-100/(1+gain/loss) if loss else (100 if gain else 50)

def signals(candles,entry_price=0):
    closes=[float(c['c']) for c in candles];out=[]
    if len(closes)<201:return [(d,False,False,'OHLC_WARMUP') for d in DEFINITIONS]
    price=closes[-1];prior=candles[-21:-1];sma200=sum(closes[-200:])/200;sma5=sum(closes[-5:])/5
    upper=max(c['h'] for c in prior);lower=min(c['l'] for c in prior)
    tr=[max(candles[i]['h']-candles[i]['l'],abs(candles[i]['h']-closes[i-1]),abs(candles[i]['l']-closes[i-1])) for i in range(1,len(candles))]
    atr=sum(tr[-20:])/20
    for definition in DEFINITIONS:
        sid=definition['id'];entry=exit=False
        if sid=='SYN_BTC_RSI2_TREND':entry=price>sma200 and rsi(closes,2)<=10;exit=price>sma5
        elif sid=='SYN_BTC_RSI_CROSS':
            previous=rsi(closes[:-1],5);current=rsi(closes,5)
            entry=previous<=35<current;exit=previous>=75>current or current<10 or bool(entry_price and (price<=entry_price*.95 or price>=entry_price*1.10))
        elif sid=='SYN_BTC_MACD_EMA':
            macd=[a-b for a,b in zip(ema(closes,12),ema(closes,26))];signal=ema(macd,9)[-1];trend=ema(closes,100)[-1]
            entry=price>trend and macd[-1]>signal;exit=price<trend and macd[-1]<signal
        elif sid=='SYN_BTC_DONCHIAN_200':entry=price>upper and price>sma200;exit=price<lower
        elif sid=='SYN_BTC_TURTLE':entry=price>upper;exit=price<min(c['l'] for c in candles[-11:-1]) or bool(entry_price and price<entry_price-2*atr)
        elif sid=='SYN_BTC_DUAL_THRUST':
            sample=candles[-22:-1];span=max(max(c['h'] for c in sample)-min(c['c'] for c in sample),max(c['c'] for c in sample)-min(c['l'] for c in sample));anchor=candles[-1]['o']
            entry=price>anchor+.71*span;exit=price<anchor-.67*span or bool(entry_price and price<entry_price-2*atr)
        elif sid=='SYN_BTC_7BEE_ENSEMBLE':
            votes=[rsi(closes,14)<30,ema(closes,8)[-1]>ema(closes,21)[-1],price>upper]
            entry=sum(votes)>=2;exit=sum(votes)<2 or price<lower
        out.append((definition,bool(entry),bool(exit),'SYNTHETIC_PAPER_VALIDATION'))
    return out
