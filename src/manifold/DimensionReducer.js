const dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s};
const normalize=v=>{const n=Math.sqrt(dot(v,v))||1;for(let i=0;i<v.length;i++)v[i]/=n;return v};

// Streaming principal components using Oja's rule. It avoids covariance
// rebuilds and is stable enough for a continuously moving realtime manifold.
export class DimensionReducer {
  constructor(size,{components=3,learningRate=.025}={}){this.size=size;this.components=components;this.rate=learningRate;this.count=0;this.basis=Array.from({length:components},(_,k)=>normalize(Float64Array.from({length:size},(_,i)=>Math.sin((i+1)*(k+1)*1.618)+Math.cos((i+3)*(k+2)))))}
  project(vector,out=new Float32Array(this.components)){this.count++;const rate=this.rate/Math.sqrt(1+this.count*.002);for(let k=0;k<this.components;k++){const w=this.basis[k],y=dot(w,vector);out[k]=y;for(let i=0;i<this.size;i++)w[i]+=rate*y*(vector[i]-y*w[i]);for(let j=0;j<k;j++){const prior=this.basis[j],overlap=dot(w,prior);for(let i=0;i<this.size;i++)w[i]-=overlap*prior[i]}normalize(w)}return out}
}
