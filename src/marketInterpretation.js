export function interpretMarketState(state) {

  const institutional =
    clamp(state.institutionalFlow);

  const sentiment =
    clamp(state.sentiment);

  const volatility =
    clamp(state.volatility);

  const volume =
    clamp(state.volume);

  const correlation =
    clamp(state.correlation);

  const risk =
    clamp(state.risk);

const assets =
  state.assets || {};

const spy =
  assets.spy?.change || 0;

const qqq =
  assets.qqq?.change || 0;

const vix =
  assets.vix?.change || 0;

const gld =
  assets.gld?.change || 0;

const tlt =
  assets.tlt?.change || 0;

const btc =
  assets.btc?.change || 0;

  /*
   * ---------------------------------------------------------
   * 1. ESTADO GENERAL
   * ---------------------------------------------------------
   */

  const bullishScore =
    institutional * 0.30 +
    sentiment * 0.30 +
    volume * 0.15 +
    (1 - volatility) * 0.10 +
    (1 - risk) * 0.15;

  let marketState;

  if (bullishScore >= 0.67) {

    marketState = "RISK ON";

  } else if (bullishScore <= 0.38) {

    marketState = "RISK OFF";

  } else {

    marketState = "NEUTRAL";

  }

  /*
   * ---------------------------------------------------------
   * 2. CONVICCIÓN
   * ---------------------------------------------------------
   */

  const convictionStrength =
    Math.abs(
      bullishScore - 0.5
    ) * 2;

  let conviction;

  if (convictionStrength >= 0.65) {

    conviction = "HIGH";

  } else if (convictionStrength >= 0.30) {

    conviction = "MODERATE";

  } else {

    conviction = "LOW";

  }

  /*
   * ---------------------------------------------------------
   * 3. ESTRUCTURA DEL MERCADO
   * ---------------------------------------------------------
   */

  let structure;

  if (correlation >= 0.70) {

    structure = "ALIGNED";

  } else if (correlation <= 0.30) {

    structure = "DIVERGENT";

  } else {

    structure = "MIXED";

  }

  /*
   * ---------------------------------------------------------
   * 4. NIVEL DE RIESGO
   * ---------------------------------------------------------
   */

  let riskLevel;

  if (risk >= 0.70) {

    riskLevel = "HIGH";

  } else if (risk >= 0.40) {

    riskLevel = "MODERATE";

  } else {

    riskLevel = "LOW";

  }

  /*
   * ---------------------------------------------------------
   * 5. INTERPRETACIÓN
   * ---------------------------------------------------------
   */

  const interpretation = [];

/*
 * ---------------------------------------------------------
 * 5A. MARKET ASSETS
 * ---------------------------------------------------------
 */

if (spy > 0.50) {

  interpretation.push(
    "SPY is showing strong positive momentum."
  );

} else if (spy < -0.50) {

  interpretation.push(
    "SPY is showing negative momentum."
  );
}


if (qqq > 0.50) {

  interpretation.push(
    "QQQ confirms strength in growth and technology assets."
  );

} else if (qqq < -0.50) {

  interpretation.push(
    "QQQ is showing weakness in growth and technology assets."
  );
}


if (vix < -3.00) {

  interpretation.push(
    "VIX is declining, indicating reduced volatility pressure."
  );

} else if (vix > 3.00) {

  interpretation.push(
    "VIX is rising, indicating increasing volatility pressure."
  );
}


if (gld > 1.00) {

  interpretation.push(
    "Gold is strengthening, suggesting defensive or hedging demand."
  );

}


if (tlt > 0.50) {

  interpretation.push(
    "Treasury bonds are strengthening, indicating defensive positioning."
  );

} else if (tlt < -0.50) {

  interpretation.push(
    "Treasury bonds are weakening, reducing defensive demand."
  );
}


if (btc > 1.00) {

  interpretation.push(
    "Bitcoin is confirming broader risk appetite."
  );

} else if (btc < -1.00) {

  interpretation.push(
    "Bitcoin is showing weakness despite the broader market regime."
  );
}


  if (institutional >= 0.65) {

    interpretation.push(
      "Institutional participation is supportive."
    );

  } else if (institutional <= 0.35) {

    interpretation.push(
      "Institutional participation is weak."
    );

  } else {

    interpretation.push(
      "Institutional participation is balanced."
    );
  }


  if (sentiment >= 0.65) {

    interpretation.push(
      "Market sentiment remains constructive."
    );

  } else if (sentiment <= 0.35) {

    interpretation.push(
      "Market sentiment is defensive."
    );

  } else {

    interpretation.push(
      "Market sentiment is mixed."
    );
  }


  if (volatility >= 0.70) {

    interpretation.push(
      "Volatility is elevated and increases market stress."
    );

  } else if (volatility <= 0.30) {

    interpretation.push(
      "Volatility remains contained."
    );

  } else {

    interpretation.push(
      "Volatility is at an intermediate level."
    );
  }


  if (correlation <= 0.30) {

    interpretation.push(
      "Low correlation indicates divergence between market components."
    );

  } else if (correlation >= 0.70) {

    interpretation.push(
      "High correlation indicates strong synchronization across components."
    );

  } else {

    interpretation.push(
      "Cross-market correlation remains mixed."
    );
  }


  /*
   * ---------------------------------------------------------
   * 6. FACTOR A VIGILAR
   * ---------------------------------------------------------
   */

  let watch;

  if (risk >= 0.70) {

    watch =
      "Elevated systemic risk";

  } else if (volatility >= 0.70) {

    watch =
      "Volatility expansion";

  } else if (correlation <= 0.30) {

    watch =
      "Correlation breakdown";

  } else if (institutional <= 0.30) {

    watch =
      "Weak institutional participation";

  } else if (sentiment <= 0.30) {

    watch =
      "Deteriorating sentiment";

  } else {

    watch =
      "Market confirmation";

  }


  /*
   * ---------------------------------------------------------
   * 7. OUTPUT FINAL
   * ---------------------------------------------------------
   */

  return {

    marketState,

    conviction,

    structure,

    riskLevel,

    bullishScore,

    interpretation,

    watch

  };
}


function clamp(value) {

  return Math.max(
    0,
    Math.min(
      1,
      Number(value) || 0
    )
  );

}