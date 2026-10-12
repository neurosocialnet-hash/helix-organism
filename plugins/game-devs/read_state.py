import json
def read_state(db,path,command='read'):
 c=db.execute('SELECT payload FROM config WHERE id=1').fetchone()
 result={'config':json.loads(c[0]) if c else None,'memoryPath':str(path)}
 if command in ('assets','assets-config'):return result
 return {**result,'projects':[json.loads(x[0]) for x in db.execute('SELECT payload FROM projects ORDER BY rowid')],'learningCycles':db.execute('SELECT count(*) FROM learning_reports').fetchone()[0]}
