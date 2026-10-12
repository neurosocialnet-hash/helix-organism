"""Start the installed Helix, validate its existing memories and keep a readable report."""
import pathlib,os,sys,json,socket,time,subprocess,urllib.request,shutil,webbrowser,traceback
from sevenbee_startup import ensure_paper_running
from startup_validation import validate_module, startup_verdict
cfg=pathlib.Path(os.environ['LOCALAPPDATA'])/'DNA-Market-Helix/state/memory_topology.json'
top=json.loads(cfg.read_text(encoding='utf-8-sig'));root=pathlib.Path(top['project']);verify='--verify' in sys.argv
report=root/'MEMORY_STARTUP_VALIDATION.json'
results={'mode':'MIGRATION_VERIFY' if verify else 'NORMAL','status':'STARTING','paths':top['paths'],'children':{},'modules':{},'startedAt':time.time()}
def write_report():
 report.write_text(json.dumps(results,indent=2),encoding='utf-8')
def get(port,route,timeout=20):
 with urllib.request.urlopen('http://127.0.0.1:'+str(port)+route,timeout=timeout) as r:return json.load(r)
def listening(port):
 with socket.socket() as s:s.settimeout(1);return s.connect_ex(('127.0.0.1',port))==0
def check(name,port,route,required=True):
 last=None
 started=time.monotonic()
 for attempt in range(3):
  try:
   value=get(port,route)
   validate_module(name,value)
   results['modules'][name]={'status':'PASS','path':value.get('memoryPath') or value.get('path'),'enabled':value.get('config',{}).get('enabled',value.get('config',{}).get('gameDevsEnabled')),'elapsedMs':round((time.monotonic()-started)*1000)}
   write_report();print(name+': OK',flush=True);return value
  except Exception as exc:last=exc;time.sleep(1)
 results['modules'][name]={'status':'FAILED','error':str(last),'elapsedMs':round((time.monotonic()-started)*1000)}
 write_report();print(name+': ERROR / '+str(last),flush=True)
 if required:raise RuntimeError(name+': '+str(last))
 return None
try:
 for role,p in top['paths'].items():
  if not pathlib.Path(p).is_file():raise RuntimeError('MEMORY_OFFLINE: '+role+' / '+p)
 node=shutil.which('node')
 if not node:raise RuntimeError('Node.js no encontrado')
 env={k.upper():v for k,v in os.environ.items()};env.update({'PYTHON':sys.executable,'HELIX_MEMORY_TOPOLOGY':str(cfg),'HELIX_MIGRATION_VERIFY':'1' if verify else '0'})
 def start(label,args,cwd,port):
  if listening(port):return
  with open(root/('topology_'+label+'.log'),'ab') as out,open(root/('topology_'+label+'.err.log'),'ab') as err:
   p=subprocess.Popen(args,cwd=cwd,env=env,stdin=subprocess.DEVNULL,stdout=out,stderr=err,creationflags=subprocess.CREATE_NO_WINDOW|subprocess.DETACHED_PROCESS);results['children'][label]=p.pid
  for _ in range(60):
   if listening(port):return
   if p.poll() is not None:raise RuntimeError(label+' termino; consultar topology_'+label+'.err.log')
   time.sleep(1)
  raise RuntimeError(label+' no responde')
 start('backend',[node,'server/server.js'],root,3001)
 check('Backend',3001,'/admin/status')
 server=get(3001,'/memory/topology')
 if server['paths']!=top['paths']:raise RuntimeError('El servidor usa otra topologia de memoria')
 if server.get('startupMode')!=results['mode']:raise RuntimeError('El servidor necesita reiniciarse para aplicar el modo '+results['mode'])
 start('eagleeye-memory',[node,'plugins/eagle-eye/memory-server.js'],root,8790)
 start('eagleeye',[node,'plugins/eagle-eye/server.js'],root,8789)
 check('Ojo de Aguila',8789,'/api/health',required=False)
 start('sevenbee',[sys.executable,'-u','app.py'],top['sevenbeeProject'],8787)
 seven=get(8787,'/api/state')
 if seven['mode']!='PAPER' or not seven['memory']['readOnly']:raise RuntimeError('7BEE no cumple el contrato de memoria PAPER')
 if pathlib.Path(seven['memory']['path'])!=pathlib.Path(top['paths']['organism']) or pathlib.Path(seven['localMemory']['path'])!=pathlib.Path(top['paths']['sevenbee']):raise RuntimeError('7BEE usa otra memoria')
 def set_seven_running(value):
  request=urllib.request.Request('http://127.0.0.1:8787/api/run',data=json.dumps({'running':value}).encode(),headers={'Content-Type':'application/json'},method='POST')
  with urllib.request.urlopen(request,timeout=20) as response:return json.load(response)
 try:
  seven=ensure_paper_running(lambda:get(8787,'/api/state'),set_seven_running)
  results['modules']['7BEE']={'status':'PASS','readOnlyOrganism':True,'path':seven['localMemory']['path']}
 except Exception as exc:
  results['modules']['7BEE']={'status':'FAILED','error':str(exc)}
  write_report();print('7BEE: ERROR / '+str(exc),flush=True)
 start('frontend',[node,'node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort'],root,5173)
 with urllib.request.urlopen('http://127.0.0.1:5173/',timeout=20) as r:
  if r.status!=200:raise RuntimeError('La interfaz no responde')
 for name,route in [('Game-Devs','/plugins/game-devs/state'),('Economy','/plugins/economy/state'),('Aerospace','/plugins/aerospace/state'),('Finance','/finance/state'),('SuperInstance AI','/ai/status'),('Organism Memory','/learning/status')]:check(name,3001,route,required=False)
 results['modules']['Frontend']={'status':'PASS'}
 results['status'],results['failedModules']=startup_verdict(results['modules'])
 results['elapsedSeconds']=round(time.time()-results['startedAt'],2)
 write_report();print('HELIX '+results['status']+': http://127.0.0.1:5173/',flush=True)
 if '--open' in sys.argv:
  webbrowser.open('http://127.0.0.1:5173/')
  webbrowser.open_new_tab('http://127.0.0.1:8787/')
  print('7BEE abierto: http://127.0.0.1:8787/',flush=True)
 if results['status']!='PASS':sys.exit(2 if results['status']=='DEGRADED' else 1)
except Exception as exc:
 results.update(status='FAILED',error=str(exc));write_report()
 print('ERROR DE ARRANQUE: '+str(exc),flush=True)
 print('Informe: '+str(report),flush=True);sys.exit(1)
