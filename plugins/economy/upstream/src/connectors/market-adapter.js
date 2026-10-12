export class MarketAdapter {
  constructor(provider){this.provider=provider;}
  async collect(){ return this.provider?.collectMarkets ? await this.provider.collectMarkets() : []; }
}
