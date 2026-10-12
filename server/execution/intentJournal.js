import fs from 'node:fs';
import path from 'node:path';

export class IntentJournal{
  constructor(filename=null){
    this.filename=filename;this.records=new Map();
    if(filename&&fs.existsSync(filename)){
      for(const line of fs.readFileSync(filename,'utf8').split('\n').filter(Boolean)){
        const item=JSON.parse(line);if(!item.key||!item.status)throw new Error('Invalid execution journal: reconciliation required');
        this.records.set(item.key,item);
      }
    }
  }
  write(key,record){
    const item={key,status:record.status,id:record.id,ticker:record.ticker,side:record.side,quantity:record.quantity,brokerOrderId:record.brokerResponse?.id??null,reason:record.reason,at:new Date().toISOString()};
    if(this.filename){fs.mkdirSync(path.dirname(this.filename),{recursive:true});const fd=fs.openSync(this.filename,'a');try{fs.writeSync(fd,JSON.stringify(item)+'\n');fs.fsyncSync(fd)}finally{fs.closeSync(fd)}}
    this.records.set(key,item);
  }
}
