const finite=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
const unit=v=>Math.max(0,Math.min(1,finite(v)));

export const readHomeostasisIndex=st=>unit((unit(st.energy)+unit(st.reserves)+unit(st.health)+(1-unit(st.stress)))/4);

export class MarketRadar {
  constructor() {
    this.canvas=document.createElement("canvas");
    this.canvas.width=390; this.canvas.height=390;
    this.canvas.className="hud-cognitive-radar";
    this.canvas.style.position="absolute"; this.canvas.style.top="68px"; this.canvas.style.right="22px";
    this.canvas.style.pointerEvents="none"; this.canvas.style.zIndex="100";
    this.canvas.setAttribute("aria-label","Market and organism cognitive radar");
    document.body.appendChild(this.canvas);
    this.ctx=this.canvas.getContext("2d");
  }
  update(state={}, organism={}) {
    const ctx=this.ctx,w=this.canvas.width,h=this.canvas.height,cx=w/2,cy=h/2+8,radius=122;
    ctx.clearRect(0,0,w,h);
    const brain=organism.brain||{}, cog=organism.cognitive?.metrics||{}, st=organism.state||{}, lab=organism.lab||{}, feed=organism.feeds||{};
    const brainVals=Object.values(brain).map(unit); const neural=brainVals.length?brainVals.reduce((a,b)=>a+b,0)/brainVals.length:0;
    const reward=unit(.5+finite(lab.lastCausalResult?.netReward ?? lab.lastMarketReward ?? lab.marketReward,0)*50);
    const memory=unit((finite(st.learningCycles)+finite(cog.consolidation)*20)/40);
    const plasticity=unit(st.plasticity ?? cog.metaplasticity);
    const perception=unit((unit(state.institutionalFlow)+unit(state.sentiment)+unit(state.volume)+(1-unit(feed.divergence)))/4);
    const confidence=unit((organism.opportunities||[]).slice(0,3).reduce((s,o)=>s+unit(o.confidence),0)/Math.max(1,Math.min(3,(organism.opportunities||[]).length)));
    const homeostasis=readHomeostasisIndex(st);
    const risk=unit(state.risk ?? st.stress);
    const axes=[
      ["PERCEPTION",perception,"#35f2ff"],["NEURAL",neural,"#ffffff"],["MEMORY",memory,"#b782ff"],["REWARD",reward,"#5cff98"],
      ["PLASTICITY",plasticity,"#ff5fd7"],["CONFIDENCE",confidence,"#ffd166"],["HOMEOSTASIS",homeostasis,"#8dffbf"],["RISK",risk,"#ff626f"]
    ];
    ctx.save();
    ctx.fillStyle="rgba(2,6,10,.78)"; ctx.strokeStyle="rgba(255,255,255,.16)"; ctx.lineWidth=1;
    ctx.beginPath(); ctx.roundRect?.(10,4,w-20,h-12,14); ctx.fill(); ctx.stroke();
    ctx.font="600 12px Helvetica,Arial,sans-serif"; ctx.textAlign="left"; ctx.fillStyle="rgba(235,247,255,.92)"; ctx.fillText("COGNITIVE / MARKET RADAR",24,28);
    ctx.font="10px Helvetica,Arial,sans-serif"; ctx.fillStyle="rgba(160,180,192,.8)"; ctx.fillText("LIVE · DATA-DRIVEN · 8 AXES",24,45);
    const N=axes.length;
    for(let level=1;level<=4;level++){
      ctx.beginPath();
      for(let i=0;i<N;i++){const a=Math.PI*2/N*i-Math.PI/2,r=radius*level/4,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}
      ctx.closePath();ctx.strokeStyle=`rgba(210,240,245,${.055+level*.025})`;ctx.stroke();
    }
    for(let i=0;i<N;i++){
      const a=Math.PI*2/N*i-Math.PI/2,x=cx+Math.cos(a)*radius,y=cy+Math.sin(a)*radius;
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x,y);ctx.strokeStyle="rgba(220,245,248,.12)";ctx.stroke();
      const tx=cx+Math.cos(a)*(radius+36),ty=cy+Math.sin(a)*(radius+36);
      ctx.fillStyle=axes[i][2];ctx.font="600 10px Helvetica,Arial,sans-serif";ctx.textAlign="center";ctx.fillText(axes[i][0],tx,ty-2);
      ctx.fillStyle="rgba(235,245,248,.82)";ctx.font="10px ui-monospace,Consolas,monospace";ctx.fillText(axes[i][1].toFixed(2),tx,ty+11);
    }
    ctx.beginPath();
    axes.forEach((d,i)=>{const a=Math.PI*2/N*i-Math.PI/2,r=radius*unit(d[1]),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();
    ctx.fillStyle="rgba(100,240,225,.10)";ctx.fill();ctx.strokeStyle="rgba(220,255,250,.92)";ctx.lineWidth=1.5;ctx.shadowColor="rgba(90,255,235,.75)";ctx.shadowBlur=8;ctx.stroke();ctx.shadowBlur=0;
    axes.forEach((d,i)=>{const a=Math.PI*2/N*i-Math.PI/2,r=radius*unit(d[1]),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;ctx.beginPath();ctx.arc(x,y,2.6,0,Math.PI*2);ctx.fillStyle=d[2];ctx.fill()});
    ctx.restore();
  }
}
