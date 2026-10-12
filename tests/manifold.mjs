import assert from "node:assert/strict";
if(!globalThis.CustomEvent)globalThis.CustomEvent=class CustomEvent extends Event{constructor(type,init={}){super(type);this.detail=init.detail}};
const {SpectralFeatureExtractor}=await import("../src/audio/SpectralFeatureExtractor.js");
const {ManifoldEngine}=await import("../src/manifold/ManifoldEngine.js");
const extractor=new SpectralFeatureExtractor({sampleRate:48000,fftSize:2048}),time=new Float32Array(2048),frequency=new Float32Array(1024);
for(let i=0;i<time.length;i++)time[i]=Math.sin(2*Math.PI*440*i/48000)*.25;
frequency.fill(-100);frequency[Math.round(440/24000*1024)]=-6;
const feature=extractor.extract(time,frequency,{source:"test",sourceTime:1});
assert.equal(feature.featureVector.length,141);
assert.ok(feature.amplitude>.1);
assert.ok(feature.pitch>400&&feature.pitch<480);
const engine=new ManifoldEngine();
for(let i=0;i<80;i++){const v=feature.featureVector.slice();v[i%v.length]+=i*.01;engine.ingest({...feature,featureVector:v,timestamp:i})}
assert.equal(engine.store.length,80);
const frames=engine.store.ordered();
assert.ok(frames.every(x=>x.position.length===3&&x.position.every(Number.isFinite)));
assert.ok(frames.at(-1).novelty>=0);
assert.ok(engine.clusters.centroids.length>=1);
console.log("PASS manifold feature extraction, streaming PCA, temporal analysis and clustering");
