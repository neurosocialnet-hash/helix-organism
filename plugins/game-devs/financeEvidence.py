"""Read-only adapter: attest GAME-DEVS assignments against the PAPER finance ledger."""
import json,pathlib,sqlite3,sys,datetime
wanted=set(json.load(sys.stdin)['projectIds']);p=pathlib.Path(sys.argv[1]);db=sqlite3.connect(p.as_uri()+'?mode=ro',uri=True);db.row_factory=sqlite3.Row
out=[]
if wanted:
 sql="""SELECT l.*,p.payload_json FROM finance_execution_payloads p JOIN finance_ledger l ON l.event_key=p.event_key WHERE l.paper_or_live='PAPER' AND l.event_type IN ('BUY','SELL') AND EXISTS (SELECT 1 FROM json_each(p.payload_json,'$.projectAssignments') j WHERE j.value IN ("""+','.join('?' for _ in wanted)+')) ORDER BY l.id'
 for row in db.execute(sql,list(wanted)):
  e=json.loads(row['payload_json']);bees=json.loads(row['bee_ids_json'] or '[]');price=row['exit_price'] if row['event_type']=='SELL' else row['entry_price']
  if e.get('source')!='paper' or e.get('status')!='PAPER_EXECUTED' or e.get('asset')!=row['asset'] or e.get('action')!=row['event_type'] or e.get('quantity')!=row['quantity'] or e.get('price')!=price:continue
  assignments={bee:project for bee,project in e.get('projectAssignments',{}).items() if bee in bees and project in wanted}
  if not assignments:continue
  out.append({**e,'projectAssignments':assignments,'beeIds':bees,'financeRecorded':True,'financeEventKey':row['event_key'],'executedAt':datetime.datetime.fromisoformat(row['timestamp'].replace('Z','+00:00')).timestamp()*1000,'financeRealizedPnl':row['realized_pnl'],'fee':row['fees'],'spreadCost':row['spread_cost'],'slippageCost':row['slippage_cost'],'otherCost':row['other_cost']})
db.close();print(json.dumps(out,allow_nan=False))
