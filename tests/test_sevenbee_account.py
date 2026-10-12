import sqlite3
import sys
import tempfile
import threading
import unittest
from pathlib import Path
from types import SimpleNamespace

MODULE=Path(r'C:\Users\NETBOX\Desktop\Nueva carpeta (14)\DNA-MARKET-HELIX-7BEE-CRYPTO-V1.8-RCT-VFB-ORDER-FIX')
sys.path.insert(0,str(MODULE))
from paper_account import PaperAccount
from memory_paths import resolve_paths


class PaperAudit(unittest.TestCase):
    def test_persisted_round_trip_and_costs(self):
        with tempfile.TemporaryDirectory() as directory:
            p=Path(directory);db=sqlite3.connect(p/'sevenbee_memory.sqlite')
            db.execute('CREATE TABLE trades(id INTEGER PRIMARY KEY,ts REAL,mode TEXT,instrument TEXT,side TEXT,price REAL,notional REAL,fee REAL,pnl REAL,status TEXT,external_id TEXT,detail_json TEXT)')
            cfg={'instrument':'BTC_USD','paper_capital_usd':100,'paper_order_usd':5,'fee_rate':.001,'slippage_bps':5,'master_memory':str(p/'organism_memory.sqlite')}
            m=SimpleNamespace(db=db,lock=threading.RLock());a=PaperAccount(m,cfg)
            try:
                bought=a.trade('BUY',100,.8);s=a.state();self.assertEqual(s['cash'],95)
                restored=PaperAccount(m,cfg);self.assertEqual(restored.state(),s)
                sold=restored.trade('SELL',100,.8);s=restored.state()
                self.assertLess(sold['pnl'],0);self.assertAlmostEqual(s['cash']-100,s['realized_pnl'])
                self.assertAlmostEqual(s['fees'],bought['fee']+sold['fee'])
                self.assertIsNone(restored.trade('SELL',100,.8))
                self.assertEqual(db.execute('SELECT COUNT(*) FROM trades').fetchone()[0],2)
                with self.assertRaises(ValueError):restored.trade('BUY',float('nan'),.8)
                with self.assertRaisesRegex(RuntimeError,'missing'):resolve_paths(p)
                (p/'organism_memory.sqlite').touch()
                paths=resolve_paths(p);self.assertNotEqual(paths['master_memory'],paths['local_memory'])
            finally:db.close()


if __name__=='__main__':unittest.main(verbosity=2)
