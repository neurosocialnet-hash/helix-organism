"""Read-only projection of the durable 7BEE PAPER ledger."""
import json,sqlite3,threading,time
from pathlib import Path

def read_paper_ledger(path,instrument,limit=100):
    connection=sqlite3.connect(Path(path).resolve().as_uri()+'?mode=ro',uri=True,timeout=5)
    connection.row_factory=sqlite3.Row
    try:
        connection.execute('PRAGMA query_only=ON')
        connection.execute('BEGIN')
        account=connection.execute('SELECT * FROM paper_account_state WHERE instrument=?',(instrument,)).fetchone()
        total=connection.execute("SELECT COUNT(*) FROM trades WHERE mode='PAPER' AND instrument=? AND status='FILLED'",(instrument,)).fetchone()[0]
        rows=[]
        for trade in connection.execute("SELECT id,ts,instrument,side,price,notional,fee,pnl,status,external_id,detail_json FROM trades WHERE mode='PAPER' AND instrument=? AND status='FILLED' ORDER BY id DESC LIMIT ?",(instrument,max(1,min(500,int(limit))))):
            row=dict(trade)
            try:detail=json.loads(row.pop('detail_json') or '{}')
            except (TypeError,ValueError):detail={}
            rows.append({**row,'account':'7BEE_PAPER','quantity':detail.get('quantity'),
                         'beeIds':detail.get('supporting_bees',detail.get('beeIds',[])),
                         'spreadCost':detail.get('spreadCost'),'slippageCost':detail.get('slippageCost'),
                         'monetaryPnl':row['pnl'] if row['side']=='SELL' else None})
        return {'available':True,'source':'7BEE_DURABLE_PAPER_LEDGER','access':'READ_ONLY','sourceWrites':0,'account':dict(account) if account else None,'total':total,'operations':rows}
    finally:connection.close()

class CachedPaperLedgerView:
    """One flash read at a time; HTTP polls never start overlapping SQLite scans."""
    def __init__(self,path,instrument,reader=read_paper_ledger):
        self.path,self.instrument,self.reader=path,instrument,reader
        self.lock=threading.Lock();self.cached=None;self.pending=False;self.updated=0;self.error=None
    def read(self):
        with self.lock:
            if not self.pending and time.monotonic()-self.updated>=30:
                self.pending=True;threading.Thread(target=self._refresh,daemon=True).start()
            if self.cached:return {**self.cached,'refreshPending':self.pending,'refreshError':self.error}
            return {'available':False,'access':'READ_ONLY','operations':[],'reading':self.pending,'error':self.error or 'Leyendo el historial guardado en flash…'}
    def _refresh(self):
        try:
            result=self.reader(self.path,self.instrument)
            with self.lock:self.cached={**result,'checkedAt':time.time()};self.error=None
        except Exception as error:
            with self.lock:self.error=str(error)
        finally:
            with self.lock:self.pending=False;self.updated=time.monotonic()
