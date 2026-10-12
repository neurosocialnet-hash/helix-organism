import hashlib
import json
import math
from datetime import datetime, timezone


def fingerprint(payload):
    fields=('paper_or_live','asset','side','quantity','price','fees','spread_cost','slippage_cost','other_cost','bee_ids','strategy_id')
    data={k:payload.get(k) for k in fields}
    if payload.get('bee_weights') is not None:data['bee_weights']=payload['bee_weights']
    return hashlib.sha256(json.dumps(data,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()


def replay(db,account):
    initial=db.execute('SELECT initial_capital FROM finance_state WHERE account=?',(account,)).fetchone()
    if not initial: raise ValueError('Account has no recorded opening balance')
    cash=float(initial[0]);positions={};realized=0.0;costs=0.0;errors=[]
    for row in db.execute('SELECT * FROM finance_ledger WHERE paper_or_live=? ORDER BY id',(account,)):
        q=float(row['quantity']);side=row['event_type'];asset=row['asset']
        cost=sum(float(row[k]) for k in ('fees','spread_cost','slippage_cost','other_cost'))
        if abs(cash-row['cash_before'])>1e-6:errors.append(f"cash chain before ledger {row['id']}")
        pos=positions.setdefault(asset,{'quantity':0.0,'average_entry':0.0,'entry_costs':0.0,'mark_price':0.0})
        if side=='BUY':
            price=float(row['entry_price']);total=pos['quantity']+q
            pos['average_entry']=(pos['quantity']*pos['average_entry']+q*price)/total
            pos['quantity']=total;pos['entry_costs']+=cost;pos['mark_price']=price
            cash-=q*price+cost
        elif side=='SELL':
            price=float(row['exit_price'])
            if q>pos['quantity']+1e-9:errors.append(f"oversell ledger {row['id']}")
            entry_cost=pos['entry_costs']*min(1,q/pos['quantity']) if pos['quantity'] else 0
            realized+=(price-pos['average_entry'])*q-cost-entry_cost
            pos['entry_costs']=max(0,pos['entry_costs']-entry_cost);pos['quantity']=max(0,pos['quantity']-q);pos['mark_price']=price
            if pos['quantity']<=1e-12:pos['average_entry']=0
            cash+=q*price-cost
        elif side=='PAYMENT':
            cash+=row['net_amount']
        else:errors.append(f"unsupported ledger event {row['id']}: {side}")
        costs+=cost
        if abs(cash-row['cash_after'])>1e-6:errors.append(f"cash chain after ledger {row['id']}")
    return {'cash':cash,'positions':positions,'realized':realized,'costs':costs,'errors':errors}


def migrate(db):
    db.executescript('''
      CREATE TABLE IF NOT EXISTS finance_execution_payloads(event_key TEXT PRIMARY KEY,payload_json TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS finance_event_hashes(event_key TEXT PRIMARY KEY,request_hash TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS finance_migrations(version INTEGER PRIMARY KEY,timestamp TEXT NOT NULL,detail_json TEXT NOT NULL);
      CREATE TRIGGER IF NOT EXISTS finance_ledger_immutable_update BEFORE UPDATE ON finance_ledger BEGIN SELECT RAISE(ABORT,'finance ledger is immutable'); END;
      CREATE TRIGGER IF NOT EXISTS finance_ledger_immutable_delete BEFORE DELETE ON finance_ledger BEGIN SELECT RAISE(ABORT,'finance ledger is immutable'); END;
    ''')
    db.execute('BEGIN IMMEDIATE')
    try:
        if db.execute('SELECT 1 FROM finance_migrations WHERE version=2').fetchone():db.commit();return
        columns={r[1] for r in db.execute('PRAGMA table_info(finance_positions)')}
        for name in ('entry_costs','mark_price'):
            if name not in columns:db.execute(f'ALTER TABLE finance_positions ADD COLUMN {name} REAL NOT NULL DEFAULT 0')
        changes=[]
        for current in db.execute('SELECT * FROM finance_state').fetchall():
            result=replay(db,current['account'])
            if result['errors'] or abs(result['cash']-current['cash'])>1e-6:
                raise ValueError('Migration stopped: legacy cash does not reconcile; balance preserved')
            for asset,pos in result['positions'].items():
                db.execute('UPDATE finance_positions SET entry_costs=?,mark_price=? WHERE account=? AND asset=?',(pos['entry_costs'],pos['mark_price'],current['account'],asset))
            invested=sum(p['quantity']*p['average_entry'] for p in result['positions'].values())
            market=sum(p['quantity']*p['mark_price'] for p in result['positions'].values())
            entry_costs=sum(p['entry_costs'] for p in result['positions'].values())
            unrealized=market-invested-entry_costs
            changes.append({'account':current['account'],'cashPreserved':current['cash'],'oldRealized':current['realized_pnl'],'newRealized':result['realized'],'oldUnrealized':current['unrealized_pnl'],'newUnrealized':unrealized})
            db.execute('UPDATE finance_state SET realized_pnl=?,historical_profit=?,current_profit=?,unrealized_pnl=?,invested_capital=?,portfolio_value=?,net_hive_value=? WHERE account=?',(result['realized'],result['realized'],result['realized'],unrealized,invested,current['cash']+market,current['cash']+market-current['liabilities'],current['account']))
        db.execute('INSERT INTO finance_migrations VALUES(?,?,?)',(2,datetime.now(timezone.utc).isoformat(),json.dumps({'reason':'Entry costs and mark valuation; no cash reset or ledger changes','changes':changes})))
        db.commit()
    except BaseException:db.rollback();raise


def reconcile_ledger(db,account='PAPER',tolerance=1e-6):
    row=db.execute('SELECT * FROM finance_state WHERE account=?',(account,)).fetchone()
    if not row:return {'ok':False,'error':'No verified opening balance','account':account}
    replayed=replay(db,account);errors=list(replayed['errors'])
    difference=float(row['cash'])-replayed['cash']
    if abs(difference)>tolerance:errors.append('cash mismatch')
    if abs(row['realized_pnl']-replayed['realized'])>tolerance:errors.append('realized P&L mismatch')
    actual={r['asset']:dict(r) for r in db.execute('SELECT * FROM finance_positions WHERE account=?',(account,))}
    for asset in set(actual)|set(replayed['positions']):
        for field in ('quantity','average_entry','entry_costs'):
            if abs(actual.get(asset,{}).get(field,0)-replayed['positions'].get(asset,{}).get(field,0))>tolerance:errors.append(f'{asset} {field} mismatch')
    invested=sum(p['quantity']*p['average_entry'] for p in actual.values())
    market=sum(p['quantity']*(p['mark_price'] or p['average_entry']) for p in actual.values())
    unrealized=market-invested-sum(p['entry_costs'] for p in actual.values())
    for field,expected in [('invested_capital',invested),('unrealized_pnl',unrealized),('portfolio_value',row['cash']+market),('net_hive_value',row['cash']+market-row['liabilities'])]:
        if abs(row[field]-expected)>tolerance:errors.append(field+' mismatch')
    for column,ledger_column,category in [('total_fees','fees','BROKER_FEES'),('total_spread_cost','spread_cost','SPREAD_COST'),('total_slippage_cost','slippage_cost','SLIPPAGE_COST')]:
        total=db.execute(f"SELECT COALESCE(SUM({ledger_column}),0)+COALESCE(SUM(CASE WHEN event_type='PAYMENT' AND category=? THEN -net_amount ELSE 0 END),0) FROM finance_ledger WHERE paper_or_live=?",(category,account)).fetchone()[0]
        if abs(row[column]-total)>tolerance:errors.append(column+' mismatch')
    bee_sum=db.execute('SELECT COALESCE(SUM(realized_pnl),0) FROM finance_bee_accounting WHERE account=?',(account,)).fetchone()[0]
    if abs(bee_sum-row['realized_pnl'])>tolerance:errors.append('bee realized P&L mismatch')
    result={'ok':not errors,'openingCash':row['initial_capital'],'expectedCash':replayed['cash'],'storedCash':row['cash'],'difference':difference,'investedAtCost':invested,'errors':errors}
    if errors and not db.execute('PRAGMA query_only').fetchone()[0]:
        db.execute('INSERT INTO finance_errors(timestamp,account,error_type,detail_json) VALUES(?,?,?,?)',(datetime.now(timezone.utc).isoformat(),account,'FINANCE RECONCILIATION ERROR',json.dumps(result)))
        db.commit()
    return result
