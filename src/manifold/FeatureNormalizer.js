export class FeatureNormalizer {
  constructor(size){this.size=size;this.count=0;this.mean=new Float64Array(size);this.m2=new Float64Array(size)}
  push(vector){this.count++;for(let i=0;i<this.size;i++){const x=Number(vector[i])||0,d=x-this.mean[i];this.mean[i]+=d/this.count;this.m2[i]+=d*(x-this.mean[i])}}
  transform(vector,out=new Float32Array(this.size)){for(let i=0;i<this.size;i++){const variance=this.count>1?this.m2[i]/(this.count-1):1;out[i]=((Number(vector[i])||0)-this.mean[i])/Math.max(1e-6,Math.sqrt(variance))}return out}
  updateAndTransform(vector,out){this.push(vector);return this.transform(vector,out)}
}
