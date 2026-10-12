const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, Number(value) || 0));

// Financial embodiment: converts external measurements into bounded sensory
// channels. It deliberately contains no BUY/SELL strategy.
export class FinancialEnvironment {
  constructor() {
    this.tick = 0;
    this.last = this.empty();
    this.history = [];
  }

  empty() {
    return {
      vision: 0, mechanosense: 0, temperature: 0, smell: 0,
      taste: 0, proprioception: 1, circadian: 0, dataQuality: 0
    };
  }

  observe(market = {}, feed = {}) {
    this.tick += 1;
    const assets = Object.values(market.assets || {});
    const changes = assets.map((item) => Number(item?.change || 0)).filter(Number.isFinite);
    const breadth = changes.length ? changes.reduce((sum, value) => sum + value, 0) / changes.length : 0;
    const hour = new Date().getUTCHours();
    this.last = {
      vision: clamp(Math.abs(breadth) / 5),
      mechanosense: clamp((Number(market.volume) + Number(market.volatility)) / 2),
      temperature: clamp((Number(market.risk) + Number(market.volatility)) / 2),
      smell: clamp((Number(feed.shock) + Number(feed.divergence)) / 2),
      taste: clamp(1 - Number(market.volatility) * 0.6),
      proprioception: clamp(1 - Number(market.risk) * 0.5),
      circadian: (hour >= 7 && hour <= 21) ? 1 : 0.25,
      dataQuality: assets.length ? clamp(assets.filter(Boolean).length / 11) : 0
    };
    this.history.push({ tick: this.tick, ...this.last });
    if (this.history.length > 512) this.history.shift();
    return this.last;
  }
}
