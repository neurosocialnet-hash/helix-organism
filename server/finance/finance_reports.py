import json
from datetime import datetime, timezone, timedelta


def report(db,account='PAPER'):
    now=datetime.now(timezone.utc);day=now.replace(hour=0,minute=0,second=0,microsecond=0)
    periods={'DAILY':day,'WEEKLY':day-timedelta(days=day.weekday()),'MONTHLY':day.replace(day=1),'ALL TIME':None}
    session=db.execute('SELECT session_started FROM finance_sessions WHERE account=?',(account,)).fetchone()
    periods={'CURRENT':datetime.fromisoformat(session[0]) if session else now,**periods}
    categories={}
    for r in db.execute('SELECT * FROM finance_ledger WHERE paper_or_live=? ORDER BY id',(account,)):
        at=datetime.fromisoformat(r['timestamp'].replace('Z','+00:00'))
        if at.tzinfo is None:at=at.replace(tzinfo=timezone.utc)
        values={}
        if r['event_type']=='PAYMENT':values[r['category']]=r['net_amount']
        else:
            if r['event_type']=='SELL':values['TRADE_PROFIT' if r['gross_amount']>0 else 'TRADE_LOSS']=r['gross_amount']
            values.update({'BROKER_FEES':-r['fees'],'SPREAD_COST':-r['spread_cost'],'SLIPPAGE_COST':-r['slippage_cost'],'OTHER_EXPENSE':-r['other_cost']})
        for category,value in values.items():
            target=categories.setdefault(category,{p:0.0 for p in periods})
            for period,start in periods.items():
                if start is None or at>=start:target[period]+=value
    history=[dict(row) for row in db.execute('SELECT * FROM finance_snapshots WHERE account=? ORDER BY id DESC LIMIT 240',(account,))][::-1]
    bees=[dict(row) for row in db.execute('SELECT * FROM finance_bee_accounting WHERE account=?',(account,))]
    for bee in bees:
        closed=bee['winning_trades']+bee['losing_trades']
        bee['win_rate']=bee['winning_trades']/closed if closed else 0
        bee['average_profit']=bee['profit_sum']/bee['winning_trades'] if bee['winning_trades'] else 0
        bee['average_loss']=bee['loss_sum']/bee['losing_trades'] if bee['losing_trades'] else 0
        bee['profit_factor']=bee['profit_sum']/abs(bee['loss_sum']) if bee['loss_sum'] else None
    daily_net=sum(values['DAILY'] for category,values in categories.items() if category not in ('CAPITAL_DEPOSIT','CAPITAL_WITHDRAWAL','CAPITAL_ALLOCATION'))
    unrealized=db.execute('SELECT unrealized_pnl FROM finance_state WHERE account=?',(account,)).fetchone()
    return {'account':account,'categories':categories,'history':history,'bees':bees,'risk':{'periodLoss':max(0,-daily_net)+max(0,-float(unrealized[0] if unrealized else 0)),'basis':'UTC_DAY_REALIZED_PLUS_NEGATIVE_UNREALIZED'}}


def mark(db,payload):
    from finance_store import finite,state,now_iso
    account='PAPER';quotes=payload.get('quotes')
    if not isinstance(quotes,dict):raise ValueError('quotes object required')
    now=datetime.now(timezone.utc).timestamp();validated={}
    for asset,quote in quotes.items():
        price=finite(quote.get('price'));at=finite(quote.get('timestamp'))
        if at>1e12:at/=1000
        if price<=0 or now-at>900 or at-now>60:raise ValueError('stale or invalid valuation quote')
        validated[asset]=price
    with db:
        for asset,price in validated.items():db.execute('UPDATE finance_positions SET mark_price=? WHERE account=? AND asset=?',(price,account,asset))
        row=db.execute('SELECT * FROM finance_state WHERE account=?',(account,)).fetchone()
        if not row:raise ValueError('Account not initialized')
        market,cost,fees=db.execute('SELECT COALESCE(SUM(quantity*mark_price),0),COALESCE(SUM(quantity*average_entry),0),COALESCE(SUM(entry_costs),0) FROM finance_positions WHERE account=?',(account,)).fetchone()
        db.execute('UPDATE finance_state SET unrealized_pnl=?,portfolio_value=?,net_hive_value=?,invested_capital=?,updated_at=? WHERE account=?',(market-cost-fees,row['cash']+market,row['cash']+market-row['liabilities'],cost,now_iso(),account))
    return state(db,account)


def payment(db,payload):
    from finance_store import finite,ensure_state,state,now_iso,CATEGORIES
    category=payload.get('category');amount=finite(payload.get('amount'));key=str(payload.get('event_key') or '').strip()
    if not key or category not in CATEGORIES or category in ('TRADE_PROFIT','TRADE_LOSS'):raise ValueError('Valid non-trade category and event_key required')
    if payload.get('paper_or_live','PAPER')!='PAPER':raise ValueError('LIVE finance requires broker-confirmed events')
    positive=category in ('CAPITAL_DEPOSIT','OTHER_INCOME')
    if amount==0 or (amount>0)!=positive:raise ValueError('Income must be positive; expenses and withdrawals negative')
    db.execute('BEGIN IMMEDIATE')
    try:
        existing=db.execute('SELECT category,net_amount FROM finance_ledger WHERE event_key=?',(key,)).fetchone()
        if existing:
            if existing['category']!=category or existing['net_amount']!=amount:raise ValueError('idempotency conflict')
            db.commit();return {'stored':True,'duplicate':True,'state':state(db)}
        current=ensure_state(db);cash=current['cash']+amount
        if cash<0:raise ValueError('insufficient cash')
        cost=-amount if amount<0 and category!='CAPITAL_WITHDRAWAL' else 0
        column={'BROKER_FEES':'total_fees','SPREAD_COST':'total_spread_cost','SLIPPAGE_COST':'total_slippage_cost'}.get(category,'total_operating_costs')
        portfolio=current['portfolio_value']+amount;timestamp=now_iso()
        db.execute(f'UPDATE finance_state SET cash=?,portfolio_value=?,net_hive_value=?,{column}={column}+?,updated_at=? WHERE account=?',(cash,portfolio,portfolio-current['liabilities'],cost,timestamp,'PAPER'))
        cursor=db.execute('''INSERT INTO finance_ledger(event_key,timestamp,event_type,category,description,net_amount,cash_before,cash_after,portfolio_value,source,paper_or_live)
          VALUES(?,?,?,?,?,?,?,?,?,?,?)''',(key,timestamp,'PAYMENT',category,str(payload.get('description') or ''),amount,current['cash'],cash,portfolio,str(payload.get('source') or 'EXPLICIT_PAYMENT'),'PAPER'))
        db.commit();return {'stored':True,'duplicate':False,'ledgerId':cursor.lastrowid,'state':state(db)}
    except BaseException:db.rollback();raise
