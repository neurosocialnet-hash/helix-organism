export class ClusterAnalyzer {
  constructor(maxClusters=8,threshold=1.15){this.maxClusters=maxClusters;this.threshold=threshold;this.centroids=[];this.counts=[]}
  assign(point){let best=-1,distance=Infinity;this.centroids.forEach((c,i)=>{const d=Math.hypot(point[0]-c[0],point[1]-c[1],point[2]-c[2]);if(d<distance){distance=d;best=i}});if(best<0||(distance>this.threshold&&this.centroids.length<this.maxClusters)){best=this.centroids.length;this.centroids.push(Float32Array.from(point));this.counts.push(1)}else{const n=++this.counts[best],c=this.centroids[best];for(let i=0;i<3;i++)c[i]+=(point[i]-c[i])/n}return best}
}
