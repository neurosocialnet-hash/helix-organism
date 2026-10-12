import ast,json,os,re
from pathlib import Path
result={'botToken':os.environ.get('EAGLEEYE_TELEGRAM_TOKEN',''),'chatId':os.environ.get('EAGLEEYE_TELEGRAM_CHAT_ID','')}
paths=[Path(r'G:\ROBOTS\bot de trading  ojo aguila\codigo funcionando.txt'),Path(r'G:\ROBOTS\OJO_DE_AGUILA_X_PATCHED.py')]
for path in paths:
 if not path.is_file():continue
 try:tree=ast.parse(path.read_text(encoding='utf-8-sig'))
 except Exception:continue
 for n in tree.body:
  if not isinstance(n,ast.Assign):continue
  try:value=str(ast.literal_eval(n.value))
  except Exception:continue
  names=[t.id.upper() for t in n.targets if isinstance(t,ast.Name)]
  for name in names:
   if ('TOKEN' in name or name in ('BOT_KEY','TELEGRAM_KEY')) and re.fullmatch(r'\d+:[A-Za-z0-9_-]{20,}',value) and not result['botToken']:result['botToken']=value
   if ('CHAT' in name and 'ID' in name) and re.fullmatch(r'(-?\d+|@[A-Za-z0-9_]{5,})',value) and not result['chatId']:result['chatId']=value
# stdout is consumed privately by the plugin process; never log credentials.
print(json.dumps(result))
