export class OrbitalRenderer {
  constructor(container){this.container=container;this.container.classList.add("helix-economy-orbits");}
  render(state={}){
    const regions=Object.entries(state.regions||{}).slice(0,24);
    this.container.innerHTML=`<div class="economy-globe">
      <div class="economy-core">GLOBAL<br><strong>${escapeHtml(state.regime||"UNKNOWN")}</strong>
      <small>TEMP ${state.temperature==null?'SIN DATOS':Number(state.temperature).toFixed(3)}</small></div>
      ${regions.map(([name,items],i)=>{
        const a=(i/Math.max(1,regions.length))*Math.PI*2;
        const x=50+43*Math.cos(a), y=50+43*Math.sin(a);
        return `<button class="economy-orbit-node" style="left:${x}%;top:${y}%"
          title="${escapeHtml(name)} · ${items.length} observations">${escapeHtml(name)}</button>`;
      }).join("")}</div>`;
  }
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
