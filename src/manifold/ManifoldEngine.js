import {FeatureNormalizer} from "./FeatureNormalizer.js";
import {DimensionReducer} from "./DimensionReducer.js";
import {TemporalAnalyzer} from "./TemporalAnalyzer.js";
import {ClusterAnalyzer} from "./ClusterAnalyzer.js";
import {ManifoldStore} from "../state/ManifoldStore.js";

export class ManifoldEngine {
  constructor({featureSize=141,capacity=4096}={}){this.featureSize=featureSize;this.normalizer=new FeatureNormalizer(featureSize);this.reducer=new DimensionReducer(featureSize);this.temporal=new TemporalAnalyzer();this.clusters=new ClusterAnalyzer();this.store=new ManifoldStore(capacity);this.scale=1.7}
  ingest(sample){if(!sample?.featureVector||sample.featureVector.length!==this.featureSize)return null;const normalized=this.normalizer.updateAndTransform(sample.featureVector),raw=this.reducer.project(normalized);const position=Float32Array.from(raw,x=>Math.tanh(x*.22)*this.scale);const temporal=this.temporal.analyze(normalized,position),cluster=this.clusters.assign(position);return this.store.push({...sample,position,velocity:temporal.velocity,novelty:temporal.novelty,cluster,frameIndex:this.store.length})}
  reset(){this.normalizer=new FeatureNormalizer(this.featureSize);this.reducer=new DimensionReducer(this.featureSize);this.temporal=new TemporalAnalyzer();this.clusters=new ClusterAnalyzer();this.store.clear()}
}
