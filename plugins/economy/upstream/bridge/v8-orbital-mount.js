import { OrbitalRenderer } from "../visual/orbital-renderer.js";
export function mountEconomyOrbits(container, bridge){
  const renderer=new OrbitalRenderer(container);
  return bridge.subscribe(state=>renderer.render(state));
}
