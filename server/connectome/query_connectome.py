#!/usr/bin/env python3
"""Read-only paginated access to the local FlyWire v783 aggregate index."""
import argparse, json, sqlite3, sys
from pathlib import Path

def main():
    p=argparse.ArgumentParser()
    p.add_argument("database", type=Path); p.add_argument("command", choices=["status","connections"])
    p.add_argument("--pre", default=""); p.add_argument("--post", default="")
    p.add_argument("--neuropil", default=""); p.add_argument("--limit", type=int, default=100); p.add_argument("--offset", type=int, default=0)
    a=p.parse_args()
    if not a.database.exists(): raise SystemExit(f"database not found: {a.database}")
    db=sqlite3.connect(f"file:{a.database}?mode=ro", uri=True); db.row_factory=sqlite3.Row
    if a.command=="status":
        meta=dict(db.execute("SELECT key,value FROM metadata"))
        counts={"connections":int(meta.get("connection_rows",0)),"synapses":int(meta.get("synapses",0))}
        if not all(counts.values()): counts=dict(db.execute("SELECT 'connections',COUNT(*) FROM connections UNION ALL SELECT 'synapses',SUM(synapses) FROM connections"))
        print(json.dumps({"available":True,"release":meta.get("release"),"doi":meta.get("doi"),"license":meta.get("license"),**counts})); return
    clauses=[]; values=[]
    if a.pre: clauses.append("pre_id=?"); values.append(int(a.pre))
    if a.post: clauses.append("post_id=?"); values.append(int(a.post))
    if a.neuropil: clauses.append("neuropil=?"); values.append(a.neuropil)
    if not clauses: raise SystemExit("a filter is required")
    limit=max(1,min(500,a.limit)); offset=max(0,min(10_000_000,a.offset)); values.extend([limit,offset])
    sql=f"SELECT pre_id,post_id,neuropil,synapses,gaba,ach,glut,oct,ser,da FROM connections WHERE {' AND '.join(clauses)} ORDER BY synapses DESC LIMIT ? OFFSET ?"
    rows=[]
    for record in db.execute(sql,values):
        row=dict(record)
        # FlyWire root IDs exceed JavaScript's exact integer range.
        row["pre_id"],row["post_id"]=str(row["pre_id"]),str(row["post_id"])
        rows.append(row)
    print(json.dumps({"count":len(rows),"limit":limit,"offset":offset,"nextOffset":offset+len(rows) if len(rows)==limit else None,"connections":rows}))

if __name__=="__main__":
    try: main()
    except Exception as e: print(str(e),file=sys.stderr); raise SystemExit(1)
