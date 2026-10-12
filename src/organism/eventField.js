const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number(v)||0));

// A tempo change preserves beat phase. BPM never changes model execution.
export class BeatClock {
  constructor(bpm=180){this.bpm=bpm;this.beat=0;this.last=null;}
  advance(now,paused=false){
    if(this.last!==null&&!paused)this.beat+=Math.max(0,now-this.last)*this.bpm/60000;
    this.last=now;return this.beat;
  }
  setBpm(value){this.bpm=clamp(value,40,360);}
}

// Read-only observation journal shared by the canvas and event console.
// Entries mean observed snapshot changes, not uninstrumented CPU instructions.
export class EventField {
  constructor(){this.previous=new Map();this.active=new Map();this.journal=[];this.sequence=0;this.tick=null;this.dropped=0;}
  ingest(graph,tick,beat){
    if(tick===this.tick)return [];
    const first=this.tick===null;this.tick=tick;const created=[];
    for(const node of graph.nodes){
      const previous=this.previous.get(node.id);
      if(!previous||node.detail!==previous.detail||Math.abs(node.value-previous.value)>.000001){
        const delta=previous?node.value-previous.value:0;
        const weight=clamp(Math.abs(delta)*5+node.volume*.55+.08,.06,1);
        // Long visual cycle: irregular flash, stable hold, second flash, then fade.
        const lifetime=first?52:32+weight*18;
        const event={...node,eventId:++this.sequence,tick,delta,weight,born:beat,startOpacity:1,expires:beat+lifetime,type:first?'SNAPSHOT':previous?'CHANGE':'APPEAR'};
        this.active.set(node.id,event);this.journal.push(event);created.push(event);
      }
    }
    this.previous=new Map(graph.nodes.map(n=>[n.id,{...n}]));
    while(this.active.size>96){this.active.delete(this.active.keys().next().value);this.dropped++;}
    this.journal=this.journal.slice(-240);return created;
  }
  visible(beat){for(const [id,event] of this.active)if(beat>=event.expires)this.active.delete(id);return [...this.active.values()].filter(event=>beat<event.expires);}
  opacity(event,beat){const age=Math.max(0,beat-event.born),remaining=Math.max(0,event.expires-beat),seed=(event.eventId*17+event.tick*7)%31,flash=(phase)=>{const rapid=Math.sin((phase*(10+seed%5)+seed*.37)*Math.PI);const irregular=Math.sin((phase*(17+seed%7)+seed)*Math.PI);return clamp(.42+(rapid>.05?.42:.05)+(irregular>.62?.16:0),.34,1)};if(age<.35)return clamp(age/.35)*flash(age);if(age<3.4)return flash(age);if(remaining>6.4)return 1;if(remaining>3.1)return flash(6.4-remaining);return clamp(remaining/3.1)*flash(3.1-remaining);}
}
