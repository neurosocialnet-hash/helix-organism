import { linearGradient } from "./canvasSafety.js";
const TAU=Math.PI*2;
const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
const STAGES=[
  {id:"OL",name:"SENSE",neuropil:"ME · LO · LOP",color:"#00e5ff"},
  {id:"INP",name:"INTEGRATE",neuropil:"CRE · SCL · ICL",color:"#61b9ff"},
  {id:"MB",name:"REMEMBER",neuropil:"CA · PED · ML",color:"#aa7cff"},
  {id:"CX",name:"ORIENT",neuropil:"PB · FB · EB · NO",color:"#efffff"},
  {id:"FB",name:"HOMEOSTASIS",neuropil:"FB",color:"#65ffc0"},
  {id:"DN",name:"ACT",neuropil:"GNG",color:"#ff9d2e"},
  {id:"ANEU",name:"FEEDBACK",neuropil:"GNG → BRAIN",color:"#ff4f68"}
];
export class ConnectomeLifeCycle{
  constructor(canvas,organism){this.canvas=canvas;this.organism=organism;this.phase=0;this.animate();}
  animate(t=0){requestAnimationFrame(n=>this.animate(n));if(!this.canvas?.isConnected||this.canvas.offsetParent===null)return;const r=this.canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.7),w=Math.floor(r.width*d),h=Math.floor(r.height*d);if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}const c=this.canvas.getContext("2d");c.setTransform(d,0,0,d,0,0);this.draw(c,r.width,r.height,t);}
  draw(c,w,h,t){const s=this.organism.snapshot(),cx=w*.5,cy=h*.48,rx=Math.min(w*.4,410),ry=Math.min(h*.31,92),points=STAGES.map((stage,i)=>({stage,x:cx+Math.cos(-Math.PI/2+i/STAGES.length*TAU)*rx,y:cy+Math.sin(-Math.PI/2+i/STAGES.length*TAU)*ry,value:clamp(s.brain?.[stage.id]),gain:clamp(s.connectome?.gains?.[stage.id]??.5)}));c.clearRect(0,0,w,h);c.fillStyle="rgba(1,7,11,.76)";c.fillRect(0,0,w,h);
    c.lineWidth=1;c.setLineDash([4,7]);c.strokeStyle="rgba(86,221,238,.18)";c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.stroke();c.setLineDash([]);
    points.forEach((p,i)=>{const n=points[(i+1)%points.length],g=linearGradient(c,p.x,p.y,n.x,n.y);g.addColorStop(0,p.stage.color);g.addColorStop(1,n.stage.color);c.strokeStyle=g;c.globalAlpha=.13+.35*p.value;c.lineWidth=1+p.gain*2.5;c.beginPath();c.moveTo(p.x,p.y);c.quadraticCurveTo(cx,cy,n.x,n.y);c.stroke();});c.globalAlpha=1;
    for(let k=0;k<4;k++){const q=(t*.00018+k*.25)%1,scaled=q*points.length,i=Math.floor(scaled)%points.length,u=scaled-i,a=points[i],b=points[(i+1)%points.length],control={x:cx,y:cy},x=(1-u)*(1-u)*a.x+2*(1-u)*u*control.x+u*u*b.x,y=(1-u)*(1-u)*a.y+2*(1-u)*u*control.y+u*u*b.y;c.shadowColor=a.stage.color;c.shadowBlur=14;c.fillStyle="#ffffff";c.beginPath();c.arc(x,y,2.8+k*.35,0,TAU);c.fill();c.shadowBlur=0;}
    points.forEach(p=>{const radius=19+p.gain*8;c.fillStyle="rgba(2,10,15,.94)";c.strokeStyle=p.stage.color;c.lineWidth=1.2+p.value*2;c.shadowColor=p.stage.color;c.shadowBlur=5+p.value*12;c.beginPath();c.arc(p.x,p.y,radius,0,TAU);c.fill();c.stroke();c.shadowBlur=0;c.fillStyle="#eaffff";c.textAlign="center";c.font="700 8px ui-monospace,monospace";c.fillText(p.stage.id,p.x,p.y+3);c.fillStyle=p.stage.color;c.font="700 7px ui-monospace,monospace";c.fillText(p.stage.name,p.x,p.y-radius-8);c.fillStyle="rgba(151,190,199,.72)";c.font="6px ui-monospace,monospace";c.fillText(p.stage.neuropil,p.x,p.y+radius+11);});
    c.fillStyle="#dfffff";c.textAlign="center";c.font="700 10px ui-monospace,monospace";c.fillText(s.state?.regime||"OBSERVING",cx,cy-4);c.fillStyle="#68a3af";c.font="7px ui-monospace,monospace";c.fillText(`CYCLE ${s.tick||0} · ${s.connectome?.loaded?"FLYWIRE STRUCTURE LOADED":"REGIONAL FALLBACK"}`,cx,cy+11);c.fillText("SENSING → SYNAPTIC INTEGRATION → MEMORY → ORIENTATION → HOMEOSTASIS → ACTION → ASCENDING FEEDBACK",cx,h-12);}
}
