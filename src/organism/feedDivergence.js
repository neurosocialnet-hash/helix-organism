const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, Number(v) || 0));

const POSITIVE = /\b(gain|growth|rise|rally|surge|beat|strong|optimis|record|upgrade|recovery)\b/i;
const NEGATIVE = /\b(loss|fall|drop|crash|risk|war|weak|recession|downgrade|inflation|default|crisis)\b/i;
const URGENT = /\b(breaking|urgent|shock|attack|war|crash|default|emergency|ban|sanction|explosion)\b/i;
const ASSET_RULES = {
  SPY: /\b(s&p|wall street|us stocks?|federal reserve|fed)\b/i,
  QQQ: /\b(nasdaq|technology|ai|semiconductor|chip)\b/i,
  VIX: /\b(volatility|fear|uncertainty|crisis|war)\b/i,
  GLD: /\b(gold|bullion|safe haven|central bank)\b/i,
  TLT: /\b(treasur|bond|yield|interest rate|inflation)\b/i,
  BTC: /\b(bitcoin|crypto|blockchain|digital asset)\b/i,
  IBEX: /\b(ibex|bolsa de madrid|spanish stocks?|banco de españa)\b/i,
  FTSE: /\b(ftse|london stock exchange|uk stocks?|bank of england)\b/i,
  DAX: /\b(dax|frankfurt|german stocks?|bundesbank)\b/i,
  CAC: /\b(cac 40|paris bourse|french stocks?|banque de france)\b/i,
  EUROSTOXX: /\b(euro stoxx|eurozone stocks?|european stocks?|ecb)\b/i
};

export class FeedDivergenceEngine {
  constructor(limit = 1000) {
    this.limit = limit;
    this.snapshot = { received: 0, processed: 0, divergence: 0, consensus: 0.5, shock: 0, novelty: 0, urgency: 0, sourceDiversity: 0, pathways: {}, assets: {}, clusters: {} };
  }

  ingest(items = []) {
    const batch = items.slice(0, this.limit);
    this.items = [];
    const clusters = {};
    const scores = [];
    const sources = new Set();
    const titles = new Set();
    const assets = {};
    let urgent = 0;
    for (const item of batch) {
      const text = `${item.title || ""} ${item.description || item.summary || ""}`;
      const positive = (text.match(new RegExp(POSITIVE.source, "gi")) || []).length;
      const negative = (text.match(new RegExp(NEGATIVE.source, "gi")) || []).length;
      const score = clamp((positive - negative) / 4, -1, 1);
      this.items.push({ title: String(item.title || ''), source: String(item.source || 'unknown'), score,
        urgent: URGENT.test(text), assets: Object.entries(ASSET_RULES).filter(([, rule]) => rule.test(text)).map(([asset]) => asset) });
      scores.push(score);
      sources.add(String(item.source || "unknown").toLowerCase());
      titles.add(String(item.title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 120));
      if (URGENT.test(text)) urgent += 1;
      for (const [asset, rule] of Object.entries(ASSET_RULES)) if (rule.test(text)) assets[asset] = (assets[asset] || 0) + 1;
      const key = String(item.category || item.region || item.source || "general").toLowerCase().slice(0, 24);
      clusters[key] = (clusters[key] || 0) + 1;
    }
    const mean = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    const variance = scores.length ? scores.reduce((a, b) => a + (b - mean) ** 2, 0) / scores.length : 0;
    const divergence = clamp(Math.sqrt(variance));
    const shock = clamp(scores.filter((score) => Math.abs(score) > 0.65).length / Math.max(1, scores.length) * 4);
    this.snapshot = {
      received: items.length,
      processed: batch.length,
      divergence,
      consensus: clamp((mean + 1) / 2),
      shock,
      novelty: clamp(titles.size / Math.max(1, batch.length)),
      urgency: clamp(urgent / Math.max(1, batch.length) * 5),
      sourceDiversity: clamp(sources.size / Math.max(1, batch.length)),
      pathways: {
        OL: clamp(batch.length / Math.max(1, this.limit)),
        AL: clamp(Object.keys(clusters).length / 24),
        LH: clamp(shock * 0.6 + urgent / Math.max(1, batch.length) * 2),
        CRE: divergence,
        MB: clamp(1 - titles.size / Math.max(1, batch.length) * 0.35),
        SMP: clamp(sources.size / 80)
      },
      assets,
      clusters
    };
    return this.snapshot;
  }
}
