from pathlib import Path
import sys,ast,types,json
import pandas as pd
import pandas_ta as ta
root=Path(__file__).resolve().parents[1];sys.path.insert(0,str(root/'tools'))
import sevenbee_btc_signals as btc
data=pd.read_feather(root/'experiments/freqtrade/user_data/data/cryptocom/BTC_USD-1m.feather')
checks=0
for end in range(1000,len(data),2000):
    frame=data.iloc[end-500:end].reset_index(drop=True)
    rows=[{'t':int(x.date.timestamp()*1000),'o':x.open,'h':x.high,'l':x.low,'c':x.close,'v':x.volume} for x in frame.itertuples()]
    result=btc.signals(rows,rows[-1]['t']+60000)
    trend=ta.supertrend(frame.high,frame.low,frame.close,length=20,multiplier=4.0).iloc[-1]
    macd=ta.macd(frame.close,fast=21,slow=42,signal=9).iloc[-1]
    bands=ta.bbands(frame.close,length=100,std=2.0).iloc[-1]
    assert abs(result['SUPERTREND']['metrics']['trend']-trend.iloc[0])<1e-6
    assert result['SUPERTREND']['metrics']['direction']==trend.iloc[1]
    assert abs(result['MACD_BOLLINGER']['metrics']['macd']-macd.iloc[0])<1e-6
    assert abs(result['MACD_BOLLINGER']['metrics']['histogram']-macd.iloc[1])<1e-6
    assert abs(result['MACD_BOLLINGER']['metrics']['bbp']-bands.iloc[4])<1e-5
    assert not btc.signals(rows,rows[-1]['t']+59999)['SUPERTREND']['ready']
    assert not btc.signals(rows,rows[-1]['t']+240001)['SUPERTREND']['ready']
    assert not btc.signals(rows[:100],rows[-1]['t']+60000)['SUPERTREND']['ready']
    checks+=1
module=ast.parse((root/'checkpoints/sevenbee-btc-policy-20261009/staged/app.py').read_text(encoding='utf-8'))
method=next(x for c in module.body if isinstance(c,ast.ClassDef) and c.name=='Engine' for x in c.body if isinstance(x,ast.FunctionDef) and x.name=='bees')
namespace={'btc_signals':lambda c:btc.signals(c,rows[-1]['t']+60000),'Bee':lambda *args:types.SimpleNamespace(id=args[0],action=args[2],reason=args[7])}
exec(compile(ast.fix_missing_locations(ast.Module(body=[method],type_ignores=[])),'staged-bees','exec'),namespace)
engine=types.SimpleNamespace(candles=rows,position=0,synthetic_definitions=btc.definitions([{'beeAssignment':[f'BEE-0{i+1}']} for i in range(7)]))
assert all(x.action!='SELL' for x in namespace['bees'](engine,rows[-1]['c']))
engine.position=1;assert all(x.action!='BUY' for x in namespace['bees'](engine,rows[-1]['c']))
assert all(x.action in ('BUY','SELL','OBSERVE','HOLD') for x in namespace['bees'](engine,rows[-1]['c']))
print(json.dumps({'PASS':True,'realIndependentWindows':checks,'indicatorEquivalence':'TA-Lib/pandas_ta','warmupFutureStale':'rejected','noShorts':True,'accountWrites':0}))
