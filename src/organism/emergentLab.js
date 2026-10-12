const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, Number(value) || 0));
const INITIAL_CAPITAL = 100;
const ACCOUNT_CURRENCY = "GBP";
const CREDIT_ASSIGNMENT_VERSION = 3;
const MIN_EVALUATION_MS = 5 * 60 * 1000;
const MAX_QUOTE_AGE_MS = 15 * 60 * 1000;
const PAPER_FEE_RATE = 0.0005;

export class EmergentLab {
  constructor(seed = 212783) {
    this.initialCapital = INITIAL_CAPITAL;
    this.seed = seed >>> 0;
    this.cash = INITIAL_CAPITAL;
    this.positions = {};
    this.lastPrices = {};
    this.equity = INITIAL_CAPITAL;
    this.previousEquity = INITIAL_CAPITAL;
    this.peak = INITIAL_CAPITAL;
    this.bias = {};
    this.costAversion = {};
    this.lastDecisionQuoteTime = {};
    this.actions = [];
    this.pendingAction = null;
    this.actionSequence = 0;
    this.lastEvaluatedAction = null;
    this.lastCausalResult = null;
    this.learningReset = false;
    this.benchmarks = { cash: INITIAL_CAPITAL, buyHold: INITIAL_CAPITAL, random: INITIAL_CAPITAL };
    this.spyBase = 0;
    this.assetHistory = {};
  }

  random() {
    this.seed = (1664525 * this.seed + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  restore(saved = {}) {
    if (!saved || !Number.isFinite(Number(saved.equity))) return false;
    for (const key of ["cash", "equity", "seed", "peak", "spyBase", "actionSequence"]) {
      if (Number.isFinite(Number(saved[key]))) this[key] = Number(saved[key]);
    }
    this.previousEquity = this.equity;
    // Fixed paper account contract: £100 GBP. Restore balances, never redefine the base.
    this.initialCapital = INITIAL_CAPITAL;
    this.peak = Math.max(this.peak, this.equity);
    if (saved.positions && typeof saved.positions === "object") this.positions = { ...saved.positions };
    if (saved.benchmarks && typeof saved.benchmarks === "object") this.benchmarks = { ...saved.benchmarks };
    if (saved.lastPrices && typeof saved.lastPrices === "object") this.lastPrices = { ...saved.lastPrices };
    if (saved.assetHistory && typeof saved.assetHistory === "object") this.assetHistory = Object.fromEntries(Object.entries(saved.assetHistory).map(([asset,points]) => [asset, Array.isArray(points) ? points.slice(-240) : []]));

    if (Number(saved.creditAssignmentVersion) === CREDIT_ASSIGNMENT_VERSION) {
      if (saved.bias && typeof saved.bias === "object") this.bias = { ...saved.bias };
      if (saved.costAversion && typeof saved.costAversion === "object") this.costAversion = { ...saved.costAversion };
      if (saved.lastDecisionQuoteTime && typeof saved.lastDecisionQuoteTime === "object") this.lastDecisionQuoteTime = { ...saved.lastDecisionQuoteTime };
      if (saved.pendingAction && typeof saved.pendingAction === "object") this.pendingAction = { ...saved.pendingAction };
      if (Array.isArray(saved.actions)) this.actions = saved.actions.slice(-500);
      this.lastEvaluatedAction = saved.lastEvaluatedAction || this.actions.at(-1) || null;
      this.lastCausalResult = saved.lastCausalResult || this.lastEvaluatedAction || null;
    } else {
      // Preserve the paper portfolio, but discard preferences learned using
      // the former non-causal reward order.
      this.bias = {};
      this.costAversion = {};
      this.lastDecisionQuoteTime = {};
      this.pendingAction = null;
      this.actions = [];
      this.learningReset = true;
    }
    return true;
  }

  pick(scores) {
    const temperature = 0.18;
    const weights = scores.map((value) => Math.exp(value / temperature));
    const total = weights.reduce((sum, value) => sum + value, 0);
    let cursor = this.random() * total;
    for (let index = 0; index < weights.length; index += 1) {
      cursor -= weights[index];
      if (cursor <= 0) return index;
    }
    return weights.length - 1;
  }

  portfolioEquity(prices) {
    return this.cash + Object.entries(this.positions).reduce(
      (sum, [asset, quantity]) => sum + quantity * (prices[asset] || this.lastPrices[asset] || 0),
      0
    );
  }

  settlePendingAction(prices, quoteTimes, marketStates) {
    const pending = this.pendingAction;
    if (!pending) return { reward: 0, evaluated: null, deferred: false };
    const quoteTime = Number(quoteTimes[pending.asset]) || 0;
    const elapsed = quoteTime - Number(pending.quoteTime || 0);
    const marketOpen = marketStates[pending.asset] === "REGULAR" || pending.asset === "BTC";
    const fresh = quoteTime > 0 && Date.now() - quoteTime <= MAX_QUOTE_AGE_MS && quoteTime <= Date.now()+60000;
    if (prices[pending.asset] > 0 && quoteTime > 0) {
      pending.pricePath = Array.isArray(pending.pricePath) ? pending.pricePath : [];
      if (Number(pending.pricePath.at(-1)?.time) !== quoteTime) pending.pricePath.push({ time: quoteTime, price: prices[pending.asset] });
      pending.pricePath = pending.pricePath.slice(-240);
    }
    if (!prices[pending.asset] || !marketOpen || !fresh || elapsed < MIN_EVALUATION_MS) {
      return { reward: 0, marketReward: 0, costPenalty: 0, evaluated: null, deferred: true };
    }

    const currentPrice = prices[pending.asset];
    const priceReturn = (currentPrice - pending.price) / Math.max(pending.price, Number.EPSILON);
    const executed = pending.quantity > 0 && (pending.action === "BUY" || pending.action === "SELL");
    const direction = pending.action === "BUY" ? 1 : pending.action === "SELL" ? -1 : 0;
    const exposure = pending.notional / Math.max(1, pending.baselineEquity);
    const cost = (Number(pending.fee||0)+Number(pending.spreadCost||0)+Number(pending.slippageCost||0)+Number(pending.otherCost||0)) / Math.max(1, pending.baselineEquity);
    const marketReward = executed ? direction * priceReturn * exposure : 0;
    const costPenalty = executed ? cost : 0;
    const reward = marketReward - costPenalty;

    if (executed) {
      this.bias[pending.asset] = clamp(
        (this.bias[pending.asset] || 0) + marketReward * direction * 0.8,
        -0.15,
        0.15
      );
    }
    if (executed) this.costAversion[pending.asset] = clamp((this.costAversion[pending.asset] || 0) + costPenalty, 0, 0.05);

    const evaluated = {
      ...pending,
      evaluatedPrice: currentPrice,
      priceReturn,
      marketReward,
      costPenalty,
      evaluatedQuoteTime: quoteTime,
      reward,
      status: executed ? "EVALUATED" : "NO_EXECUTION"
    };
    this.actions.push(evaluated);
    if (this.actions.length > 500) this.actions.shift();
    this.lastEvaluatedAction = evaluated;
    this.lastCausalResult = { ...evaluated, completed: true };
    this.pendingAction = null;
    return { reward, marketReward, costPenalty, evaluated, deferred: false };
  }

  step(market, opportunities, state, hiveDirective = null) {
    const prices = {}, quoteTimes = {}, marketStates = {};
    for (const [key, item] of Object.entries(market?.assets || {})) {
      const price = Number(item?.price);
      if (price > 0) prices[key.toUpperCase()] = price;
      quoteTimes[key.toUpperCase()] = Date.parse(item?.quoteTime || market?.quoteTime || "") || Number(item?.quoteTimestamp || market?.quoteTimestamp) || 0;
      marketStates[key.toUpperCase()] = String(item?.marketState || market?.marketState || "UNKNOWN").toUpperCase();
    }
    for (const [asset, price] of Object.entries(prices)) {
      const time = Number(quoteTimes[asset]) || Date.now();
      const history = this.assetHistory[asset] || (this.assetHistory[asset] = []);
      if (Number(history.at(-1)?.time) !== time) history.push({ time, price });
      if (history.length > 240) history.splice(0, history.length - 240);
    }

    this.previousEquity = this.equity;
    this.equity = this.portfolioEquity(prices);

    // Evaluate the preceding action before selecting or executing a new one.
    const settlement = this.settlePendingAction(prices, quoteTimes, marketStates);
    const reward = settlement.reward;
    const candidates = opportunities.filter((item) => {
      const quoteTime = quoteTimes[item.asset] || 0;
      const open = marketStates[item.asset] === "REGULAR" || item.asset === "BTC";
      const fresh = quoteTime > 0 && Date.now() - quoteTime <= MAX_QUOTE_AGE_MS && quoteTime <= Date.now()+60000;
      return state.paperTradingEnabled !== false && prices[item.asset] > 0 && open && fresh && quoteTime > Number(this.lastDecisionQuoteTime[item.asset] || 0);
    });
    let chosen = settlement.deferred
      ? { ...this.pendingAction, reason: "awaiting-evaluation-price", status: "PENDING_EVALUATION" }
      : { asset: "NONE", action: "HOLD", reason: "no-priced-asset", exploratory: false };

    if (candidates.length && !settlement.deferred) {
      const directedAsset=String(hiveDirective?.ticker||'').toUpperCase(),directedTarget=candidates.find(item=>item.asset===directedAsset);
      const target = directedTarget||candidates[Math.floor(this.random() * Math.min(candidates.length, 3))];
      const bias = this.bias[target.asset] || 0;
      const explore = this.random() < clamp(
        0.08 + state.hunger * 0.18 + state.plasticity * 0.12 - state.stress * 0.10,
        0.04,
        0.32
      );
      const buy = target.shortScore + bias;
      const sell = 1 - target.shortScore - bias;
      const hold = 0.52 + (1 - target.confidence) * 0.22 + (this.costAversion[target.asset] || 0) * 20;
      const directedAction=hiveDirective?.action==='ABANDON'?'SELL':hiveDirective?.action;
      const action = directedTarget&&['BUY','SELL','HOLD'].includes(directedAction)?directedAction:["SELL", "HOLD", "BUY"][explore ? Math.floor(this.random() * 3) : this.pick([sell, hold, buy])];
      const price = prices[target.asset];
      const baselineEquity = this.equity;
      const maxValue = baselineEquity * 0.10;
      const currentValue = (this.positions[target.asset] || 0) * price;
      const unit = Math.max(0.25, baselineEquity * 0.005);
      let quantity = 0;
      let fee = 0;

      if (action === "BUY" && currentValue < maxValue && this.cash > unit) {
        quantity = Math.min(unit, maxValue - currentValue, this.cash * 0.98) / price;
        fee = quantity * price * PAPER_FEE_RATE;
        this.positions[target.asset] = (this.positions[target.asset] || 0) + quantity;
        this.cash -= quantity * price + fee;
      }
      if (action === "SELL" && (this.positions[target.asset] || 0) > 0) {
        quantity = Math.min(this.positions[target.asset], unit / price);
        fee = quantity * price * PAPER_FEE_RATE;
        this.positions[target.asset] -= quantity;
        this.cash += quantity * price - fee;
      }

      chosen = {
        id: ++this.actionSequence,
        asset: target.asset,
        action,
        quantity,
        price,
        notional: quantity * price,
        fee,
        baselineEquity,
        quoteTime: quoteTimes[target.asset],
        marketState: marketStates[target.asset],
        exploratory: directedTarget?false:explore,
        confidence: Number(hiveDirective?.confidence??target.confidence),
        risk: Number(hiveDirective?.risk??target.risk),
        beeOrderId:hiveDirective?.id||null,
        beeIds:Array.isArray(hiveDirective?.beeIds)?[...hiveDirective.beeIds]:[],
        strategyId:hiveDirective?.strategyId||null,
        catalogStrategyId:hiveDirective?.catalogStrategyId||null,
        scenario:hiveDirective?.scenario||null,
        chord:hiveDirective?.chord||null,
        technicalReason:hiveDirective?.technicalReason||null,
        decisionSource:directedTarget?'HIVE_MARKET_RHYTHM':'EMERGENT_FALLBACK',
        status: quantity > 0 ? "PENDING_EVALUATION" : action === "HOLD" ? "PENDING_HOLD" : "NOT_EXECUTED",
        pricePath: [...(this.assetHistory[target.asset] || []).slice(-24), { time: quoteTimes[target.asset], price }].filter((point,index,array)=>index===0||Number(point.time)!==Number(array[index-1].time))
      };
      this.pendingAction = { ...chosen };
      this.lastDecisionQuoteTime[target.asset] = quoteTimes[target.asset];
    }

    this.equity = this.portfolioEquity(prices);
    this.peak = Math.max(this.peak, this.equity);
    const drawdown = 1 - this.equity / Math.max(this.peak, Number.EPSILON);

    if (prices.SPY) {
      if (!this.spyBase) this.spyBase = prices.SPY;
      this.benchmarks.buyHold = INITIAL_CAPITAL * prices.SPY / this.spyBase;
    }
    const keys = Object.keys(prices);
    if (keys.length) {
      const key = keys[Math.floor(this.random() * keys.length)];
      const previousPrice = this.lastPrices[key];
      if (previousPrice) {
        this.benchmarks.random *= 1 + (prices[key] / previousPrice - 1) * (this.random() < 0.5 ? 1 : -1) * 0.25;
      }
    }
    this.lastPrices = { ...this.lastPrices, ...prices };

    return {
      initialCapital: this.initialCapital,
      currency: ACCOUNT_CURRENCY,
      creditAssignmentVersion: CREDIT_ASSIGNMENT_VERSION,
      chosen,
      pendingAction: this.pendingAction ? { ...this.pendingAction } : null,
      evaluatedAction: settlement.evaluated,
      lastEvaluatedAction: this.lastEvaluatedAction ? { ...this.lastEvaluatedAction } : null,
      lastCausalResult: this.lastCausalResult ? { ...this.lastCausalResult } : null,
      reward,
      marketReward: settlement.marketReward || 0,
      costPenalty: settlement.costPenalty || 0,
      lastMarketReward: Number(this.lastCausalResult?.marketReward || 0),
      lastCostPenalty: Number(this.lastCausalResult?.costPenalty || 0),
      lastNetReward: Number(this.lastCausalResult?.reward || 0),
      drawdown,
      equity: this.equity,
      cash: this.cash,
      investedCapital: Math.max(0, this.equity - this.cash),
      totalPnl: this.equity - this.initialCapital,
      positions: { ...this.positions },
      bias: { ...this.bias },
      costAversion: { ...this.costAversion },
      lastDecisionQuoteTime: { ...this.lastDecisionQuoteTime },
      benchmarks: { ...this.benchmarks },
      seed: this.seed,
      peak: this.peak,
      spyBase: this.spyBase,
      actionSequence: this.actionSequence,
      actions: this.actions.slice(-500),
      lastEvaluatedAction: this.lastEvaluatedAction ? { ...this.lastEvaluatedAction } : null,
      lastCausalResult: this.lastCausalResult ? { ...this.lastCausalResult } : null,
      lastPrices: { ...this.lastPrices },
      assetHistory: Object.fromEntries(Object.entries(this.assetHistory).map(([asset,points])=>[asset,points.slice(-240)])),
      learningReset: this.learningReset
      ,marketOpen: Object.entries(marketStates).some(([asset,value]) => value === "REGULAR" && quoteTimes[asset] > 0 && Date.now() - quoteTimes[asset] <= MAX_QUOTE_AGE_MS)
      ,quoteTime: Math.max(0, ...Object.values(quoteTimes))
      ,quoteAgeMs: Math.max(0, ...Object.values(quoteTimes)) ? Math.max(0, Date.now() - Math.max(0, ...Object.values(quoteTimes))) : null
      ,waitReason: state.paperTradingEnabled === false ? "AUTO PAPER PAUSED" : settlement.deferred ? "WAITING FOR NEW QUOTE" : candidates.length ? "NEW QUOTE PROCESSED" : "MARKET CLOSED / STALE QUOTE"
    };
  }
}
