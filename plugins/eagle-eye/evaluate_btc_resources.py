import json,sys,pathlib,importlib.util,os
sys.dont_write_bytecode=True
cfg=pathlib.Path(os.environ['LOCALAPPDATA'])/'DNA-Market-Helix/state/memory_topology.json'
top=json.loads(cfg.read_text(encoding='utf-8-sig'));root=pathlib.Path(top['sevenbeeProject']);module=root/'synthetic_signals.py'
r=json.load(sys.stdin)
if r.get('symbol')!='BTC-USD':print(json.dumps({'applicable':False,'sourceWrites':0}));raise SystemExit(0)
spec=importlib.util.spec_from_file_location('ojo_btc_readonly_rules',module);rules=importlib.util.module_from_spec(spec);spec.loader.exec_module(rules)
rows=r.get('rows',[]);candles=[]
for x in rows:
 values=[x.get('open'),x.get('high'),x.get('low'),x.get('close')]
 if not all(isinstance(v,(int,float)) and v>0 for v in values):raise ValueError('BTC experiment needs real OHLC; no synthetic candle fallback')
 if values[1]<max(values[0],values[3]) or values[2]>min(values[0],values[3]):raise ValueError('Invalid OHLC')
 candles.append({'o':values[0],'h':values[1],'l':values[2],'c':values[3]})
results=[]
for definition,entry,exit,reason in rules.signals(candles,float(r.get('entryPrice') or 0)):
 results.append({'id':definition['id'],'entry':entry,'exit':exit,'reason':reason,'ready':reason!='OHLC_WARMUP'})
print(json.dumps({'applicable':True,'source':'7BEE_EXISTING_BTC_RULES','path':str(module),'interval':'1d','experimental':True,'rows':len(candles),'strategies':results,'sourceWrites':0},ensure_ascii=True))