import {SpectralFeatureExtractor} from "../audio/SpectralFeatureExtractor.js";
let extractor=null;
self.onmessage=event=>{const{time,frequency,sampleRate,meta}=event.data;if(!extractor)extractor=new SpectralFeatureExtractor({sampleRate,fftSize:time.length});const frame=extractor.extract(new Float32Array(time),new Float32Array(frequency),meta);self.postMessage(frame,[frame.featureVector.buffer])};
