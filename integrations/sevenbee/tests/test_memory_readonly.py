import hashlib,sqlite3,tempfile
from pathlib import Path

def h(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
with tempfile.TemporaryDirectory() as d:
 p=Path(d)/'master.sqlite'; db=sqlite3.connect(p); db.execute('create table strategic_learning(x)'); db.execute('insert into strategic_learning values(1)'); db.commit(); db.close(); before=h(p)
 ro=sqlite3.connect(f'file:{p.as_posix()}?mode=ro',uri=True); assert ro.execute('select count(*) from strategic_learning').fetchone()[0]==1
 try: ro.execute('insert into strategic_learning values(2)'); raise AssertionError('write unexpectedly allowed')
 except sqlite3.OperationalError as e: assert 'readonly' in str(e).lower()
 ro.close(); assert h(p)==before
print('PASS: MASTER read-only and byte-identical')
