export class EconomyBridge {
  constructor(){this.listeners=new Set();this.state=null;}
  publish(state){this.state=state;for(const fn of this.listeners)fn(state);}
  subscribe(fn){this.listeners.add(fn);if(this.state)fn(this.state);return()=>this.listeners.delete(fn);}
}
export const economyBridge=new EconomyBridge();
