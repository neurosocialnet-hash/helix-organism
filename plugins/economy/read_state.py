import json
def read_state(db,path):
 row=db.execute('SELECT payload FROM config WHERE id=1').fetchone();last=db.execute('SELECT payload FROM runs ORDER BY rowid DESC LIMIT 1').fetchone()
 return {'config':json.loads(row[0]) if row else {'enabled':False,'intervalSeconds':900},'observations':[json.loads(x[0]) for x in db.execute('SELECT payload FROM observations ORDER BY rowid DESC LIMIT 10000')][::-1],'lastRun':json.loads(last[0]) if last else None,'counts':{'observations':db.execute('SELECT count(*) FROM observations').fetchone()[0],'runs':db.execute('SELECT count(*) FROM runs').fetchone()[0],'worldStates':db.execute('SELECT count(*) FROM world_states').fetchone()[0]},'memoryPath':str(path)}
