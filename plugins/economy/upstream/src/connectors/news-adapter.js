export class NewsAdapter {
  constructor(provider){this.provider=provider;}
  async collect(){ return this.provider?.collectNews ? await this.provider.collectNews() : []; }
}
