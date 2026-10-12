"""Read existing recycled summaries and a bounded Supermemory window. No writes."""
import json,pathlib,sqlite3,sys,time,re
from learning_exclusions import excluded

def connect(name):
    path=pathlib.Path(name)
    if not path.is_file():raise RuntimeError('MEMORY_OFFLINE: no fallback')
    db=sqlite3.connect(path.as_uri()+'?mode=ro',uri=True,timeout=3)
    db.row_factory=sqlite3.Row;db.execute('PRAGMA query_only=ON');return db

def read(organism,aerospace,question):
    terms=set(re.findall(r'[\w-]{3,}',question.casefold()))
    candidates=[]
    with connect(aerospace) as db:
        for row in db.execute('SELECT id,created_at,topic,synthesis FROM fused_knowledge ORDER BY rowid DESC LIMIT 64'):
            raw=row['synthesis']
            if excluded(raw):continue
            try:
                envelope=json.loads(raw);knowledge=envelope.get('knowledge',envelope)
                record=knowledge.get('record',{})
                if record.get('evidence_json'):record=json.loads(record['evidence_json'])
            except (ValueError,TypeError):continue
            item={'memoryId':row['id'],'source':'C_SUPERMEMORY','sourceTable':knowledge.get('provenance',{}).get('sourceTable'),'processedAt':row['created_at']}
            aliases={'asset':['ticker','asset'],'orderId':['order_id','orderId'],'action':['action'],'strategy':['strategy_id','strategyId'],'reward':['learning_reward','reward'],'monetaryPnl':['monetary_pnl','monetaryPnl'],'eventTime':['recorded_at'],'timing':['timing']}
            for name,keys in aliases.items():
                for key in keys:
                    if record.get(key) is not None:
                        value=record[key];item[name]=value[:180] if isinstance(value,str) else value;break
            if len(item)>4:
                score=sum(term in json.dumps(item,ensure_ascii=False).casefold() for term in terms)
                candidates.append((score,row['created_at'],item))
    candidates.sort(key=lambda value:(value[0],value[1]),reverse=True)
    summaries=[]
    with connect(organism) as db:
        exists=db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='memory_recycle_batches'").fetchone()
        if exists:
            for row in db.execute("SELECT batch_key,source_table,row_count,summary_json FROM memory_recycle_batches WHERE pruned=1 ORDER BY rowid DESC LIMIT 2"):
                data=json.loads(row['summary_json']);count=row['row_count']
                summaries.append({'batchKey':row['batch_key'],'sourceTable':row['source_table'],'observations':count,'averages':{key:value/count for key,value in data.get('sums',{}).items() if count>0},'financialEvidence':False})
    return {'available':True,'source':'EXISTING_RECYCLED_MEMORY_AND_SUPERMEMORY','access':'READ_ONLY','sourceWrites':0,'checkedAt':time.time()*1000,'retrievalWindow':64,'archiveFullySearched':False,'records':[value[2] for value in candidates[:3]],'recycledSummaries':summaries,'note':'Recycled observation averages are not trades, financial outcomes or calibrated confidence.'}

if __name__=='__main__':
    request=json.load(sys.stdin)
    print(json.dumps(read(sys.argv[1],sys.argv[2],str(request.get('message',''))),allow_nan=False))
