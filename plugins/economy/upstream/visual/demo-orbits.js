import { EconomyCore } from "../src/economy-core.js";
import { applyRegime } from "../src/regime-engine.js";
import { OrbitalRenderer } from "./orbital-renderer.js";
const core=new EconomyCore();
const demo=[
 {source:"DEMO",timestamp:new Date().toISOString(),category:"macro",region:"US",metric:"GDP",value:1,heat:.2},
 {source:"DEMO",timestamp:new Date().toISOString(),category:"macro",region:"EU",metric:"CPI",value:1,heat:.35},
 {source:"DEMO",timestamp:new Date().toISOString(),category:"market",region:"ASIA",metric:"INDEX",value:1,heat:.1}
];
const renderer=new OrbitalRenderer(document.querySelector("#economy-orbits"));
renderer.render(applyRegime(core.ingest(demo)));
