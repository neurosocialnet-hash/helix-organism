"""Durable 7BEE paper accounting. Never submits broker orders."""
import json
import math
import time


class PaperAccount:
    def __init__(self, memory, config):
        self.memory,self.config=memory,config
        db=memory.db
        db.execute('''CREATE TABLE IF NOT EXISTS paper_account_state(
          instrument TEXT PRIMARY KEY,initial_capital REAL NOT NULL,cash REAL NOT NULL,
          quantity REAL NOT NULL,entry_cost REAL NOT NULL,realized_pnl REAL NOT NULL,
          fees REAL NOT NULL,updated REAL NOT NULL)''')
        if not db.execute('SELECT 1 FROM paper_account_state WHERE instrument=?',(config['instrument'],)).fetchone():
            cash=float(config['paper_capital_usd']);quantity=cost=realized=fees=0.0
            # Recover the original cash flows. Keep legacy trades unmodified.
            for side,price,notional,fee,detail_json in db.execute("SELECT side,price,notional,fee,detail_json FROM trades WHERE mode='PAPER' AND instrument=? AND status='FILLED' ORDER BY id",(config['instrument'],)):
                detail=json.loads(detail_json or '{}');version=detail.get('accountingVersion',1)
                if side=='BUY':
                    if version>=3:
                        costs=fee+detail.get('spreadCost',0)+detail.get('slippageCost',0);quantity+=detail['quantity'];cost+=notional+costs;cash-=notional+costs
                    else:quantity+=(notional-fee)/price;cost+=notional;cash-=notional
                elif side=='SELL':
                    sold=notional/price
                    if sold>quantity+1e-9:raise ValueError('7BEE legacy oversell; reconciliation required')
                    basis=cost*min(1,sold/quantity) if quantity else 0
                    costs=fee+(detail.get('spreadCost',0)+detail.get('slippageCost',0) if version>=3 else 0)
                    cash+=notional-costs;quantity=max(0,quantity-sold);cost=max(0,cost-basis);realized+=notional-costs-basis
                else:raise ValueError('Unknown legacy trade side')
                fees+=fee
            if cash < -1e-6:raise ValueError('7BEE legacy negative cash; reconciliation required')
            db.execute('INSERT INTO paper_account_state VALUES(?,?,?,?,?,?,?,?)',(config['instrument'],float(config['paper_capital_usd']),cash,quantity,cost,realized,fees,time.time()))
        db.executescript("CREATE TRIGGER IF NOT EXISTS trades_immutable_update BEFORE UPDATE ON trades BEGIN SELECT RAISE(ABORT,'trade ledger immutable'); END; CREATE TRIGGER IF NOT EXISTS trades_immutable_delete BEFORE DELETE ON trades BEGIN SELECT RAISE(ABORT,'trade ledger immutable'); END;")
        db.commit()

    def state(self):
        row=self.memory.db.execute('SELECT * FROM paper_account_state WHERE instrument=?',(self.config['instrument'],)).fetchone()
        return dict(zip(('instrument','initial_capital','cash','quantity','entry_cost','realized_pnl','fees','updated'),row))

    def execute(self,directive):
        if directive.get('decision')!='APPROVE':return None
        if directive.get('asset')!=self.config['instrument'].split('_')[0]:raise ValueError('Collective asset mismatch')
        side=directive['side'];quantity=float(directive['quantity']);price=float(directive['price'])
        fee_rate=float(directive['estimatedFeeRate']);spread=float(directive['estimatedSpreadBps'])/10000;slip=float(directive['estimatedSlippageBps'])/10000
        if side not in ('BUY','SELL') or not all(math.isfinite(v) and v>=0 for v in (quantity,price,fee_rate,spread,slip)) or quantity<=0 or price<=0:raise ValueError('Invalid collective execution')
        key=directive['id'];notional=quantity*price;fee=notional*fee_rate;costs=fee+notional*(spread+slip)
        with self.memory.lock:
            from circular_memory import guard
            guard(self.memory.db,len(json.dumps(directive).encode())+4096)
            db=self.memory.db;db.execute('BEGIN IMMEDIATE')
            try:
                if db.execute("SELECT 1 FROM trades WHERE external_id=? AND mode='PAPER'",(key,)).fetchone():db.rollback();return None
                state=self.state();cash=state['cash'];held=state['quantity'];basis=state['entry_cost'];pnl=0.0
                if side=='BUY':
                    if notional+costs>cash+1e-9:raise ValueError('Collective allocation exceeds cash')
                    cash-=notional+costs;held+=quantity;basis+=notional+costs
                else:
                    if quantity>held+1e-9:raise ValueError('Collective allocation exceeds position')
                    consumed=basis*min(1,quantity/held);cash+=notional-costs;held=max(0,held-quantity);basis=max(0,basis-consumed);pnl=notional-costs-consumed
                timestamp=time.time();detail={**directive,'quantity':quantity,'accountingVersion':3,'spreadCost':notional*spread,'slippageCost':notional*slip}
                db.execute('INSERT INTO trades(ts,mode,instrument,side,price,notional,fee,pnl,status,external_id,detail_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)',(timestamp,'PAPER',self.config['instrument'],side,price,notional,fee,pnl,'FILLED',key,json.dumps(detail)))
                db.execute('UPDATE paper_account_state SET cash=?,quantity=?,entry_cost=?,realized_pnl=realized_pnl+?,fees=fees+?,updated=? WHERE instrument=?',(cash,held,basis,pnl,fee,timestamp,self.config['instrument']))
                db.commit();return {'mode':'PAPER','status':'PAPER_EXECUTED','side':side,'price':price,'quantity':quantity,'notional':notional,'fee':fee,'pnl':pnl,'proposalId':key}
            except BaseException:db.rollback();raise

    def trade(self,side,price,confidence):
        if side not in ('BUY','SELL'):return None
        if not math.isfinite(price) or price<=0:raise ValueError('Invalid paper quote')
        cfg=self.config;fee_rate=float(cfg['fee_rate']);slip=float(cfg['slippage_bps'])/10000;budget=float(cfg['paper_order_usd'])
        if not all(math.isfinite(x) for x in (fee_rate,slip,budget)) or not 0<=fee_rate<1 or not 0<=slip<1 or budget<=0:raise ValueError('Invalid paper costs or budget')
        with self.memory.lock:
            from circular_memory import guard
            guard(self.memory.db,4096)
            db=self.memory.db;db.execute('BEGIN IMMEDIATE')
            try:
                s=self.state();q=s['quantity'];cash=s['cash'];basis=s['entry_cost'];pnl=0.0
                if side=='BUY':
                    if q>1e-12 or cash<budget:db.rollback();return None
                    fill=price*(1+slip);fee=budget*fee_rate;quantity=(budget-fee)/fill
                    cash-=budget;q=quantity;basis=budget;notional=budget
                else:
                    if q<=1e-12:db.rollback();return None
                    fill=price*(1-slip);quantity=q;notional=q*fill;fee=notional*fee_rate
                    pnl=notional-fee-basis;cash+=notional-fee;q=0.0;basis=0.0
                timestamp=time.time()
                detail=json.dumps({'confidence':confidence,'quantity':quantity,'quotePrice':price,'spreadCost':0,'slippageCost':abs(fill-price)*quantity,'accountingVersion':2})
                db.execute('INSERT INTO trades(ts,mode,instrument,side,price,notional,fee,pnl,status,external_id,detail_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)',(timestamp,'PAPER',cfg['instrument'],side,fill,notional,fee,pnl,'FILLED','',detail))
                db.execute('UPDATE paper_account_state SET cash=?,quantity=?,entry_cost=?,realized_pnl=realized_pnl+?,fees=fees+?,updated=? WHERE instrument=?',(cash,q,basis,pnl,fee,timestamp,cfg['instrument']))
                db.commit()
                return {'mode':'PAPER','side':side,'price':fill,'quantity':quantity,'notional':notional,'fee':fee,'pnl':pnl}
            except BaseException:db.rollback();raise
