// Owned immutable snapshots permit one serialization per dataset, not per bee.
const snapshots=new WeakMap();
let snapshotSequence=0;
const serialize=value=>JSON.stringify(value,(_,v)=>{
 if(typeof v==='function'||typeof v==='symbol'||typeof v==='bigint'||typeof v==='number'&&!Number.isFinite(v))throw new Error('INVALID_EVALUATION_INPUT');
 if(v&&typeof v==='object'&&!Array.isArray(v)&&![Object.prototype,null].includes(Object.getPrototypeOf(v)))throw new Error('INVALID_EVALUATION_INPUT');
 return v;
});
export function snapshotEvaluationData(value){
 if(value===undefined||value===null)return value;
 const snapshot=structuredClone(value);serialize(snapshot);
 const freeze=object=>{if(object&&typeof object==='object'){if(!Array.isArray(object)&&![Object.prototype,null].includes(Object.getPrototypeOf(object)))throw new Error('INVALID_EVALUATION_INPUT');for(const child of Object.values(object))freeze(child);Object.freeze(object);}};
 freeze(snapshot);snapshots.set(snapshot,++snapshotSequence);return snapshot;
}
export class StrategyEvaluationCache{
 constructor(){this.entries=new Map();}
 key(project,input){
  const values=Object.keys(input).sort().map(key=>{
   const value=input[key],type=typeof value;
   return value&&type==='object'&&snapshots.has(value)?[key,type,'OWNED_SNAPSHOT',snapshots.get(value)]:[key,type,'DATA',serialize(value)];
  });
  return project+':'+JSON.stringify(values);
 }
 get(key){return this.entries.get(key)||null;}
 set(key,input,result){if(this.entries.size>=32&&!this.entries.has(key))this.entries.delete(this.entries.keys().next().value);this.entries.set(key,result);}
}
