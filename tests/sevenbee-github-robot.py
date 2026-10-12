import ast,importlib.util,pathlib,time,types,statistics,math
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('robot',ROOT/'tools/sevenbee_github_robot.py');robot=importlib.util.module_from_spec(spec);spec.loader.exec_module(robot)
now=1800000000000
def candles(prices):return [{'t':now-(len(prices)-i)*60000,'c':p} for i,p in enumerate(prices)]
# Strict crossings in both directions, no shorts, stale/future/missing bars rejected.
up=[100]*10+[90]*10+[220];down=[100]*10+[110]*10+[1]
assert robot.signals(candles(up),now)[:2]==(True,False)
assert robot.signals(candles(down),now)[:2]==(False,True)
assert robot.signals(candles([100]*21),now)[:2]==(False,False)
assert robot.signals(candles(up),now+180001)[2]=='GITHUB_OHLC_STALE'
assert robot.signals(candles(up),now-1)[2]=='GITHUB_OHLC_NOT_CLOSED'
broken=candles(up);broken[-2]['t']-=1;assert robot.signals(broken,now)[2]=='GITHUB_OHLC_GAPS'
assert not robot.signals(candles([100]*20),now)[0]
# Compile only the staged method; importing app.py would start services/write databases.
stage=ROOT/'checkpoints/sevenbee-github-20261009/staged/app.py';tree=ast.parse(stage.read_text(encoding='utf-8'))
engine=next(n for n in tree.body if isinstance(n,ast.ClassDef) and n.name=='Engine');method=next(n for n in engine.body if isinstance(n,ast.FunctionDef) and n.name=='bees')
from dataclasses import make_dataclass
Bee=make_dataclass('Bee',[(name,object) for name in ['id','strategy','action','confidence','score','memory_weight','reason','strategy_score','rct_state','rct_score','vfb_score','memory_samples']])
namespace={'github_signals':lambda rows:robot.signals(rows,now),'Bee':Bee}
exec(compile(ast.fix_missing_locations(ast.Module(body=[method],type_ignores=[])),'staged','exec'),namespace)
def forbidden(*args):raise AssertionError('Legacy dependency invoked')
policy=types.SimpleNamespace(candles=candles(up),position=0,synthetic_definitions=[{'beeAssignment':['BEE-01'],'name':'GITHUB SMA'}],rct=forbidden,vfb=types.SimpleNamespace(refresh=forbidden,modulate=forbidden))
assert namespace['bees'](policy,100)[0].action=='BUY'
policy.position=1;assert namespace['bees'](policy,100)[0].action=='WAIT'
policy.candles=candles(down);assert namespace['bees'](policy,100)[0].action=='SELL'
policy.position=0;assert namespace['bees'](policy,100)[0].action=='WAIT'
print('PASS GitHub strict SMA crosses, missing/stale/future/gap gates, long-only management, no RCT/VFB calls')
