export class ReadCache {
 constructor(ttlMs=15000){this.ttlMs=ttlMs;this.version=0;this.entry=null;}
 invalidate(){this.version++;this.entry=null;}
 read(run){
  const e=this.entry;
  if(e?.promise)return e.promise;
  if(e&&Date.now()-e.at<this.ttlMs)return Promise.resolve(e.value);
  const version=this.version;
  const promise=Promise.resolve().then(run).then(value=>{if(this.version===version)this.entry={value,at:Date.now()};return value;},error=>{if(this.version===version)this.entry=null;throw error;});
  this.entry={promise};return promise;
 }
}
