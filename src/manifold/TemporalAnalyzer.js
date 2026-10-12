export class TemporalAnalyzer {
  constructor(windowSize=24){this.windowSize=windowSize;this.features=[];this.lastPosition=null}
  analyze(feature,position){let velocity=0,novelty=0;if(this.lastPosition)velocity=Math.hypot(position[0]-this.lastPosition[0],position[1]-this.lastPosition[1],position[2]-this.lastPosition[2]);const recent=this.features.slice(-this.windowSize);if(recent.length){for(const old of recent){let d=0;for(let i=0;i<feature.length;i++){const x=feature[i]-old[i];d+=x*x}novelty+=Math.sqrt(d/feature.length)}novelty/=recent.length}this.features.push(Float32Array.from(feature));if(this.features.length>this.windowSize*2)this.features.shift();this.lastPosition=Float32Array.from(position);return{velocity,novelty}}
}
