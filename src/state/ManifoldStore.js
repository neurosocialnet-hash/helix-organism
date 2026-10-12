export class ManifoldStore extends EventTarget {
  constructor(capacity=4096){super();this.capacity=capacity;this.frames=new Array(capacity);this.cursor=0;this.length=0}
  push(frame){const index=this.cursor;this.frames[index]=frame;this.cursor=(index+1)%this.capacity;this.length=Math.min(this.capacity,this.length+1);this.dispatchEvent(new CustomEvent("frame",{detail:frame}));return frame}
  ordered(){const out=[];for(let i=0;i<this.length;i++)out.push(this.frames[(this.cursor-this.length+i+this.capacity)%this.capacity]);return out}
  clear(){this.frames.fill(undefined);this.cursor=0;this.length=0;this.dispatchEvent(new Event("clear"))}
}
