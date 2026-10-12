import os,tempfile
import json
import math
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

CATEGORIES = {
    "TRADE_PROFIT", "TRADE_LOSS", "BROKER_FEES", "SPREAD_COST",
    "SLIPPAGE_COST", "DATA_COST", "BEE_RUNNING_COST", "RESEARCH_LEARNING",
    "SYSTEM_COST", "FINANCING_INTEREST", "CAPITAL_DEPOSIT",
    "CAPITAL_WITHDRAWAL", "OTHER_INCOME", "OTHER_EXPENSE"
}


def finite(value, default=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        raise ValueError('invalid financial number')
    if not math.isfinite(number): raise ValueError('non-finite financial number')
    return number


def connect(filename, read_only=False):
    path = Path(filename)
    if not path.is_file() and not (os.environ.get('HELIX_ALLOW_TEST_MEMORY_CREATE')=='1' and path.resolve().is_relative_to(Path(tempfile.gettempdir()).resolve())):raise RuntimeError('FINANCE_OFFLINE: no empty fallback')
    if read_only:
        db = sqlite3.connect(path.resolve().as_uri()+"?mode=ro", uri=True, timeout=15)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA query_only=ON")
        return db
    db = sqlite3.connect(path, timeout=15)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("PRAGMA synchronous=FULL")
    db.executescript("""
      CREATE TABLE IF NOT EXISTS finance_state (
        account TEXT PRIMARY KEY,
        initial_capital REAL NOT NULL, cash REAL NOT NULL,
        invested_capital REAL NOT NULL DEFAULT 0,
        realized_pnl REAL NOT NULL DEFAULT 0, unrealized_pnl REAL NOT NULL DEFAULT 0,
        gross_profit REAL NOT NULL DEFAULT 0, gross_loss REAL NOT NULL DEFAULT 0,
        total_fees REAL NOT NULL DEFAULT 0, total_spread_cost REAL NOT NULL DEFAULT 0,
        total_slippage_cost REAL NOT NULL DEFAULT 0, total_operating_costs REAL NOT NULL DEFAULT 0,
        current_profit REAL NOT NULL DEFAULT 0, historical_profit REAL NOT NULL DEFAULT 0,
        portfolio_value REAL NOT NULL, net_hive_value REAL NOT NULL,
        liabilities REAL NOT NULL DEFAULT 0, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS finance_ledger (
        id INTEGER PRIMARY KEY AUTOINCREMENT, event_key TEXT NOT NULL UNIQUE,
        timestamp TEXT NOT NULL, cycle_id TEXT, bee_id TEXT, bee_ids_json TEXT,
        strategy_id TEXT, asset TEXT, event_type TEXT NOT NULL, category TEXT NOT NULL,
        description TEXT, quantity REAL NOT NULL DEFAULT 0,
        entry_price REAL NOT NULL DEFAULT 0, exit_price REAL NOT NULL DEFAULT 0,
        gross_amount REAL NOT NULL DEFAULT 0, fees REAL NOT NULL DEFAULT 0,
        spread_cost REAL NOT NULL DEFAULT 0, slippage_cost REAL NOT NULL DEFAULT 0,
        other_cost REAL NOT NULL DEFAULT 0, net_amount REAL NOT NULL DEFAULT 0,
        cash_before REAL NOT NULL, cash_after REAL NOT NULL,
        portfolio_value REAL NOT NULL, realized_pnl REAL NOT NULL DEFAULT 0,
        unrealized_pnl REAL NOT NULL DEFAULT 0, source TEXT NOT NULL,
        paper_or_live TEXT NOT NULL CHECK(paper_or_live IN ('PAPER','LIVE'))
      );
      CREATE INDEX IF NOT EXISTS idx_finance_ledger_time ON finance_ledger(timestamp);
      CREATE INDEX IF NOT EXISTS idx_finance_ledger_bee ON finance_ledger(bee_id,timestamp);
      CREATE TABLE IF NOT EXISTS finance_positions (
        account TEXT NOT NULL, asset TEXT NOT NULL, quantity REAL NOT NULL,
        average_entry REAL NOT NULL, updated_at TEXT NOT NULL,
        PRIMARY KEY(account,asset)
      );
      CREATE TABLE IF NOT EXISTS finance_bee_accounting (
        account TEXT NOT NULL, bee_id TEXT NOT NULL,
        allocated_capital REAL NOT NULL DEFAULT 0, available_capital REAL NOT NULL DEFAULT 0,
        invested_capital REAL NOT NULL DEFAULT 0, gross_profit REAL NOT NULL DEFAULT 0,
        gross_loss REAL NOT NULL DEFAULT 0, fees REAL NOT NULL DEFAULT 0,
        spread_cost REAL NOT NULL DEFAULT 0, slippage_cost REAL NOT NULL DEFAULT 0,
        net_profit REAL NOT NULL DEFAULT 0, realized_pnl REAL NOT NULL DEFAULT 0,
        unrealized_pnl REAL NOT NULL DEFAULT 0, number_of_trades INTEGER NOT NULL DEFAULT 0,
        winning_trades INTEGER NOT NULL DEFAULT 0, losing_trades INTEGER NOT NULL DEFAULT 0,
        profit_sum REAL NOT NULL DEFAULT 0, loss_sum REAL NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL, PRIMARY KEY(account,bee_id)
      );
      CREATE TABLE IF NOT EXISTS finance_snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT, timestamp TEXT NOT NULL, account TEXT NOT NULL,
        cash REAL NOT NULL, realized_pnl REAL NOT NULL, unrealized_pnl REAL NOT NULL,
        portfolio_value REAL NOT NULL, net_hive_value REAL NOT NULL,
        fees REAL NOT NULL, costs REAL NOT NULL
      );
      CREATE TABLE IF NOT EXISTS finance_errors (
        id INTEGER PRIMARY KEY AUTOINCREMENT, timestamp TEXT NOT NULL,
        account TEXT NOT NULL, error_type TEXT NOT NULL, detail_json TEXT NOT NULL
      );
    """)
    db.commit()
    from finance_audit import migrate
    migrate(db)
    db.execute('CREATE TABLE IF NOT EXISTS finance_sessions(account TEXT PRIMARY KEY,session_started TEXT NOT NULL)')
    db.execute('INSERT OR IGNORE INTO finance_sessions VALUES(?,?)',('PAPER',now_iso()))
    db.commit()
    return db


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def ensure_state(db, account="PAPER", initial=100.0):
    existing = db.execute("SELECT * FROM finance_state WHERE account=?", (account,)).fetchone()
    if existing is not None:
        return existing
    initial = finite(initial, 100.0)
    if initial <= 0:
        raise ValueError("initial capital must be positive")
    now = now_iso()
    db.execute("""INSERT OR IGNORE INTO finance_state
      (account,initial_capital,cash,portfolio_value,net_hive_value,updated_at)
      VALUES (?,?,?,?,?,?)""", (account, initial, initial, initial, initial, now))
    return db.execute("SELECT * FROM finance_state WHERE account=?", (account,)).fetchone()


def positions_value(db, account, prices=None):
    prices = prices or {}
    rows = db.execute("SELECT asset,quantity,average_entry,mark_price FROM finance_positions WHERE account=?", (account,)).fetchall()
    return sum(float(r["quantity"]) * finite(prices.get(r["asset"], r['mark_price'] or r['average_entry'])) for r in rows)


def record_trade(db, payload):
    account = str(payload.get("paper_or_live") or "PAPER").upper()
    if account != "PAPER":
        raise ValueError("LIVE finance is locked")
    event_key = str(payload.get("event_key") or "").strip()
    if not event_key:
        raise ValueError("event_key is required")
    side = str(payload.get("side") or "").upper()
    if side not in ("BUY", "SELL"):
        raise ValueError("side must be BUY or SELL")
    asset = str(payload.get("asset") or "").upper().strip()
    quantity, price = finite(payload.get("quantity")), finite(payload.get("price"))
    if not asset or quantity <= 0 or price <= 0:
        raise ValueError("asset, quantity and price must be positive")
    fees = finite(payload.get("fees",0))
    spread = finite(payload.get("spread_cost",0))
    slippage = finite(payload.get("slippage_cost",0))
    other = finite(payload.get("other_cost",0))
    if min(fees,spread,slippage,other)<0: raise ValueError('costs cannot be negative')
    costs = fees + spread + slippage + other
    if not isinstance(payload.get('bee_ids',[]),list): raise ValueError('bee_ids must be a list')
    bee_ids = list(dict.fromkeys(str(x) for x in (payload.get("bee_ids") or []) if str(x))) or ['UNALLOCATED']
    weights=payload.get('bee_weights')
    if weights is not None:
        if not isinstance(weights,dict) or set(weights)!=set(bee_ids):raise ValueError('Attribution weights must match participants')
        weights={k:finite(v) for k,v in weights.items()}
        if any(v<0 for v in weights.values()) or abs(sum(weights.values())-1)>1e-8:raise ValueError('Invalid attribution weights')
    timestamp = str(payload.get("timestamp") or now_iso())
    db.execute("BEGIN IMMEDIATE")
    from finance_audit import fingerprint
    digest=fingerprint(payload)
    existing=db.execute('SELECT l.*,h.request_hash FROM finance_ledger l LEFT JOIN finance_event_hashes h ON h.event_key=l.event_key WHERE l.event_key=?',(event_key,)).fetchone()
    if existing:
        if not existing['request_hash']:
            old_price=existing['entry_price'] if existing['event_type']=='BUY' else existing['exit_price']
            same=existing['event_type']==side and existing['asset']==asset and existing['paper_or_live']==account and abs(existing['quantity']-quantity)<1e-12 and abs(old_price-price)<1e-9 and abs(existing['fees']-fees)<1e-12 and abs(existing['spread_cost']-spread)<1e-12 and abs(existing['slippage_cost']-slippage)<1e-12 and abs(existing['other_cost']-other)<1e-12
            if not same:db.rollback();raise ValueError('idempotency conflict with legacy ledger')
        if existing['request_hash'] and existing['request_hash']!=digest:
            db.rollback(); raise ValueError('idempotency conflict: same event_key with different trade')
        db.commit()
        return {'stored':True,'duplicate':True,'ledgerId':existing['id'],'state':state(db,account)}
    if payload.get('executionOwner')=='HELIX' and (asset=='BTC' or asset.startswith(('BTC-','BTC_','BTC/'))):
        db.rollback(); raise ValueError('BTC_EXCLUSIVE_SEVENBEE: host account cannot create BTC executions')
    current = ensure_state(db, account, payload.get("initial_capital", 100))
    cash_before = float(current["cash"])
    if not math.isfinite(quantity*price+costs):
        db.rollback(); raise ValueError("financial value overflow")
    position = db.execute("SELECT quantity,average_entry,entry_costs FROM finance_positions WHERE account=? AND asset=?", (account, asset)).fetchone()
    held = float(position["quantity"]) if position else 0.0
    average = float(position["average_entry"]) if position else 0.0
    entry_costs = float(position['entry_costs']) if position else 0.0
    allocated_costs = entry_costs*min(1,quantity/held) if side=='SELL' and held>0 else 0.0
    if side == "SELL" and quantity > held + 1e-9:
        db.rollback()
        raise ValueError("sell quantity exceeds persistent position")
    gross = 0.0
    if side == "BUY":
        cash_after = cash_before - quantity * price - costs
        if cash_after < -1e-7:
            db.rollback()
            raise ValueError("insufficient persistent paper cash")
        new_quantity = held + quantity
        new_average = ((held * average) + (quantity * price)) / new_quantity
    else:
        gross = (price - average) * quantity
        cash_after = cash_before + quantity * price - costs
        new_quantity = max(0.0, held - quantity)
        new_average = average if new_quantity > 1e-12 else 0.0
    net_result = gross - costs - allocated_costs if side == "SELL" else -costs
    category = "TRADE_PROFIT" if side=='SELL' and net_result > 0 else ("TRADE_LOSS" if side=='SELL' else "CAPITAL_ALLOCATION")
    db.execute("""INSERT INTO finance_positions(account,asset,quantity,average_entry,updated_at)
      VALUES (?,?,?,?,?) ON CONFLICT(account,asset) DO UPDATE SET
      quantity=excluded.quantity,average_entry=excluded.average_entry,updated_at=excluded.updated_at""",
      (account, asset, new_quantity, new_average, timestamp))
    db.execute('UPDATE finance_positions SET entry_costs=?,mark_price=? WHERE account=? AND asset=?',
      (entry_costs+costs if side=='BUY' else max(0,entry_costs-allocated_costs),price,account,asset))
    portfolio = cash_after + positions_value(db, account, {asset: price})
    invested=db.execute('SELECT COALESCE(SUM(quantity*average_entry),0) FROM finance_positions WHERE account=?',(account,)).fetchone()[0]
    remaining_costs=db.execute('SELECT COALESCE(SUM(entry_costs),0) FROM finance_positions WHERE account=?',(account,)).fetchone()[0]
    unrealized=portfolio-cash_after-invested-remaining_costs
    realized_delta = net_result if side == "SELL" else 0.0
    db.execute("""UPDATE finance_state SET cash=?,invested_capital=?,realized_pnl=realized_pnl+?,
      gross_profit=gross_profit+?,gross_loss=gross_loss+?,total_fees=total_fees+?,
      total_spread_cost=total_spread_cost+?,total_slippage_cost=total_slippage_cost+?,
      total_operating_costs=total_operating_costs+?,current_profit=current_profit+?,
      historical_profit=historical_profit+?,portfolio_value=?,net_hive_value=?,updated_at=?,unrealized_pnl=? WHERE account=?""",
      (cash_after, invested, realized_delta, max(0.0, gross), min(0.0, gross),
       fees, spread, slippage, other, realized_delta, realized_delta, portfolio, portfolio-float(current['liabilities']), timestamp, unrealized, account))
    cursor = db.execute("""INSERT INTO finance_ledger
      (event_key,timestamp,cycle_id,bee_id,bee_ids_json,strategy_id,asset,event_type,category,description,
       quantity,entry_price,exit_price,gross_amount,fees,spread_cost,slippage_cost,other_cost,net_amount,
       cash_before,cash_after,portfolio_value,realized_pnl,unrealized_pnl,source,paper_or_live)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
      (event_key,timestamp,str(payload.get("cycle_id") or ""),bee_ids[0] if bee_ids else None,json.dumps(bee_ids),
       str(payload.get("strategy_id") or ""),asset,side,category,str(payload.get("description") or "PAPER TRADE"),
       quantity,average if side == "SELL" else price,price if side == "SELL" else 0.0,gross,fees,spread,slippage,
       other,net_result,cash_before,cash_after,portfolio,realized_delta,unrealized,str(payload.get("source") or "EMERGENT_LAB"),account))
    db.execute('INSERT INTO finance_event_hashes(event_key,request_hash) VALUES(?,?)',(event_key,digest))
    if isinstance(payload.get('execution'),dict):db.execute('INSERT INTO finance_execution_payloads VALUES(?,?)',(event_key,json.dumps(payload['execution'],allow_nan=False)))
    share = 1.0 / max(1, len(bee_ids))
    for bee_id in bee_ids:
        share=weights[bee_id] if weights is not None else 1/len(bee_ids)
        win = 1 if side == "SELL" and net_result > 0 else 0
        loss = 1 if side == "SELL" and net_result < 0 else 0
        db.execute("""INSERT INTO finance_bee_accounting
          (account,bee_id,fees,spread_cost,slippage_cost,net_profit,realized_pnl,number_of_trades,
           winning_trades,losing_trades,profit_sum,loss_sum,updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(account,bee_id) DO UPDATE SET
          fees=fees+excluded.fees,spread_cost=spread_cost+excluded.spread_cost,
          slippage_cost=slippage_cost+excluded.slippage_cost,net_profit=net_profit+excluded.net_profit,
          realized_pnl=realized_pnl+excluded.realized_pnl,number_of_trades=number_of_trades+1,
          winning_trades=winning_trades+excluded.winning_trades,losing_trades=losing_trades+excluded.losing_trades,
          profit_sum=profit_sum+excluded.profit_sum,loss_sum=loss_sum+excluded.loss_sum,updated_at=excluded.updated_at""",
          (account,bee_id,fees*share,spread*share,slippage*share,realized_delta*share,realized_delta*share,1,
           win,loss,max(0,realized_delta)*share,min(0,realized_delta)*share,timestamp))
        db.execute('UPDATE finance_bee_accounting SET gross_profit=gross_profit+?,gross_loss=gross_loss+? WHERE account=? AND bee_id=?',(max(0,gross)*share,min(0,gross)*share,account,bee_id))
    current = db.execute("SELECT * FROM finance_state WHERE account=?", (account,)).fetchone()
    total_costs = float(current["total_fees"])+float(current["total_spread_cost"])+float(current["total_slippage_cost"])+float(current["total_operating_costs"])
    db.execute("""INSERT INTO finance_snapshots(timestamp,account,cash,realized_pnl,unrealized_pnl,
      portfolio_value,net_hive_value,fees,costs) VALUES (?,?,?,?,?,?,?,?,?)""",
      (timestamp,account,current["cash"],current["realized_pnl"],current["unrealized_pnl"],current["portfolio_value"],current["net_hive_value"],current["total_fees"],total_costs))
    db.commit()
    return {"stored": True, "duplicate": False, "ledgerId": cursor.lastrowid, "state": state(db, account)}


def state(db, account="PAPER"):
    if account not in ('PAPER','LIVE'): raise ValueError('invalid account')
    if account=='LIVE' and not db.execute('SELECT 1 FROM finance_state WHERE account=?',(account,)).fetchone():
        return {'account':'LIVE','available':False,'reason':'No verified broker opening balance; no synthetic capital created'}
    caller_transaction = db.in_transaction
    row = ensure_state(db, account)
    if not caller_transaction:
        db.commit()
    out = {k: row[k] for k in row.keys()}
    out['executions']=[{**json.loads(r[1]),'financeEventKey':r[0],'financeRecorded':True,'monetaryPnl':r[2] if r[3]=='SELL' else None,'closedNetProceeds':r[4]*r[5]-r[6]-r[7]-r[8]-r[9] if r[3]=='SELL' else None,'closureTimestamp':r[10] if r[3]=='SELL' else None} for r in db.execute('SELECT p.event_key,p.payload_json,l.realized_pnl,l.event_type,l.quantity,l.exit_price,l.fees,l.spread_cost,l.slippage_cost,l.other_cost,l.timestamp FROM finance_execution_payloads p JOIN finance_ledger l ON l.event_key=p.event_key WHERE l.paper_or_live=? ORDER BY l.id DESC LIMIT 128',(account,))]
    out['ledgerTrades']=[dict(r) for r in db.execute("SELECT * FROM finance_ledger WHERE paper_or_live=? AND event_type IN ('BUY','SELL') AND quantity>0 ORDER BY id DESC LIMIT 512",(account,))]
    out['tradeCounts']={'filled':db.execute("SELECT count(*) FROM finance_ledger WHERE paper_or_live=? AND event_type IN ('BUY','SELL') AND quantity>0",(account,)).fetchone()[0],'closed':db.execute("SELECT count(*) FROM finance_ledger WHERE paper_or_live=? AND event_type='SELL' AND quantity>0",(account,)).fetchone()[0]}
    nontrade=db.execute("SELECT COALESCE(SUM(net_amount),0) FROM finance_ledger WHERE paper_or_live=? AND event_type='PAYMENT' AND category NOT IN ('CAPITAL_DEPOSIT','CAPITAL_WITHDRAWAL')",(account,)).fetchone()[0]
    out['net_profit']=out['realized_pnl']+out['unrealized_pnl']+nontrade
    out["total_costs"] = out["total_fees"] + out["total_spread_cost"] + out["total_slippage_cost"] + out["total_operating_costs"]
    stats = db.execute("SELECT SUM(event_type IN ('BUY','SELL')),SUM(event_type='SELL'),SUM(event_type='SELL' AND net_amount>0) FROM finance_ledger WHERE paper_or_live=?", (account,)).fetchone()
    out["trades"], closed, wins = stats[0] or 0, stats[1] or 0, stats[2] or 0
    out["win_rate"] = wins / closed if closed else 0.0
    out["integrity"] = db.execute("PRAGMA quick_check").fetchone()[0]
    out['positions']=[dict(r) for r in db.execute('SELECT * FROM finance_positions WHERE account=?',(account,))]
    out['bee_accounting']=[dict(r) for r in db.execute('SELECT * FROM finance_bee_accounting WHERE account=?',(account,))]
    out['currency']='GBP'
    out['valuationBasis']='PAPER_MODEL_NOT_VERIFIED_FX'
    return out


def reconcile(db, account="PAPER", tolerance=1e-6):
    from finance_audit import reconcile_ledger
    return reconcile_ledger(db,account,tolerance)


def main():
    if len(sys.argv) < 3:
        raise SystemExit("usage: finance_store.py DATABASE command")
    command = sys.argv[2]
    read_only = command in ("report", "state", "reconcile", "bundle") and Path(sys.argv[1]).is_file()
    db = connect(sys.argv[1], read_only=read_only)
    payload = json.load(sys.stdin) if command in ("trade","payment","mark") else {}
    from finance_reports import report,payment,mark
    if command == "trade": result = record_trade(db, payload)
    elif command == "payment": result = payment(db,payload)
    elif command == "bundle":
        account=sys.argv[3] if len(sys.argv)>3 else "PAPER"
        db.execute("BEGIN")
        result={"state":state(db,account),"report":report(db,account),"reconcile":reconcile(db,account),"checkedAt":now_iso()}
        db.rollback()
    elif command == "report": result = report(db)
    elif command == "mark": result = mark(db,payload)
    elif command == "state": result = state(db, sys.argv[3] if len(sys.argv)>3 else "PAPER")
    elif command == "reconcile": result = reconcile(db, sys.argv[3] if len(sys.argv)>3 else "PAPER")
    else: raise SystemExit("unknown command")
    print(json.dumps(result, separators=(",", ":")))


if __name__ == "__main__":
    main()
