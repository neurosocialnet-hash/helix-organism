export const marketState = {

  // Métricas agregadas que alimentan
  // directamente la hélice y el radar.
  trend: 0.72,

  institutionalFlow: 0.84,

  sentiment: 0.61,

  volatility: 0.28,

  volume: 0.67,

  correlation: 0.79,

  risk: 0.34,


  // Activos individuales para la
  // interpretación avanzada.
  assets: {

    spy: {
      price: 0,
      change: 0
    },

    qqq: {
      price: 0,
      change: 0
    },

    vix: {
      price: 0,
      change: 0
    },

    gld: {
      price: 0,
      change: 0
    },

    tlt: {
      price: 0,
      change: 0
    },

    btc: {
      price: 0,
      change: 0
    },

    ibex: {
      price: 0,
      change: 0,
      marketState: "UNKNOWN",
      quoteTime: null
    },

    ftse: { price: 0, change: 0, marketState: "UNKNOWN", quoteTime: null },
    dax: { price: 0, change: 0, marketState: "UNKNOWN", quoteTime: null },
    cac: { price: 0, change: 0, marketState: "UNKNOWN", quoteTime: null },
    eurostoxx: { price: 0, change: 0, marketState: "UNKNOWN", quoteTime: null }

  }

};


export function updateMarketState(
  state,
  patch
) {

  Object.assign(
    state,
    patch
  );

}
