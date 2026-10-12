import {assetIconMarkup,assetIdentityMarkup} from './organism/assetIdentity.js';
import '../plugins/eagle-eye/ui/assetIdentity.css';
import {newsMarketMarkup} from './organism/newsMarketData.js';
import {mountVideoLiveBadges} from './organism/videoLiveBadge.js';
import {installMenuKeyboardNavigation} from './menuKeyboardNavigation.js';
import {positionFloatingNews} from './organism/floatingNews.js';
import {readableNewsText} from './organism/economyNews.js';
import {installImmersiveUI} from './immersiveUI.js';
import {mountEconomyGlobe} from './organism/economyGlobe.js';
import {mountEconomyInterpretation} from './organism/economyInterpretation.js';
import {mountConnectionConsole} from './systemStatus.js';
import { interpretMarketState } from "./marketInterpretation.js";
import * as THREE from "three";
import { MarketHelix } from "./helix.js";
import { MarketOrganism } from "./organism/marketOrganism.js";
import { OrganismDashboard } from "./organism/organismUI.js";
import {
  marketState,
  updateMarketState
} from "./marketData.js";
import { MarketRadar } from "./radar.js";
import { WORLD_LAND_POINTS, WORLD_COAST_POINTS, WORLD_COUNTRY_CENTERS } from "./worldMapData.js";
import "./style.css";
import {mountStrategyOperationMode} from './organism/strategyOperationMode.js';
import {mountStrategyLab} from './organism/strategyLab.js';
import { mountControlDeck, DECK_MODULES } from "./controlDeck.js";


const app =
  document.querySelector("#app");

window.__DNA_BOOT_STAGE = "MODULE_LOADED";

// Initialize tab state before components read it during mounting.
let activeMainTab = "organism";

const organism = new MarketOrganism();
mountConnectionConsole();
const immersiveUI=installImmersiveUI({requestOnInteraction:false});


// ======================================================
// MARKET INTERPRETATION PANEL
// ======================================================

const interpretationPanel =
  document.createElement("div");

interpretationPanel.className =
  "market-interpretation";

interpretationPanel.innerHTML = `
  <div class="interpretation-title">
    MARKET INTERPRETATION
  </div>

  <div class="interpretation-state">
    WAITING FOR MARKET DATA
  </div>

  <div class="interpretation-grid">

    <div>
      <span>CONVICTION</span>
      <strong id="interpretationConviction">
        —
      </strong>
    </div>

    <div>
      <span>STRUCTURE</span>
      <strong id="interpretationStructure">
        —
      </strong>
    </div>

    <div>
      <span>RISK</span>
      <strong id="interpretationRisk">
        —
      </strong>
    </div>

  </div>

  <div class="interpretation-reading">

    <span>MARKET READING</span>

    <p id="interpretationText">
      Waiting for market data...
    </p>

  </div>

  <div class="interpretation-watch">

    <span>WATCH</span>

    <strong id="interpretationWatch">
      —
    </strong>

  </div>
`;


document.body.appendChild(
  interpretationPanel
);


interpretationPanel.style.position =
  "fixed";


interpretationPanel.style.top =
  "20px";


interpretationPanel.style.left =
  "20px";


interpretationPanel.style.width =
  "320px";


interpretationPanel.style.padding =
  "20px";


interpretationPanel.style.background =
  "rgba(0, 10, 20, 0.92)";


interpretationPanel.style.color =
  "#00e5ff";


interpretationPanel.style.zIndex =
  "9999";


interpretationPanel.style.fontFamily =
  "Arial, sans-serif";


// ======================================================
// MARKET TICKER
// ======================================================

const marketTicker =
  document.createElement("div");


marketTicker.className =
  "market-ticker";


marketTicker.innerHTML = `
  <div class="ticker-track">

    <div class="ticker-content">

      <span class="ticker-item">
        <b>SPY</b>
        <strong data-ticker="spy">—</strong>
        <em data-change="spy">—</em>
      </span>

      <span class="ticker-separator">◆</span>

      <span class="ticker-item">
        <b>QQQ</b>
        <strong data-ticker="qqq">—</strong>
        <em data-change="qqq">—</em>
      </span>

      <span class="ticker-separator">◆</span>

      <span class="ticker-item">
        <b>VIX</b>
        <strong data-ticker="vix">—</strong>
        <em data-change="vix">—</em>
      </span>

      <span class="ticker-separator">◆</span>

      <span class="ticker-item">
        <b>GLD</b>
        <strong data-ticker="gld">—</strong>
        <em data-change="gld">—</em>
      </span>

      <span class="ticker-separator">◆</span>

      <span class="ticker-item">
        <b>TLT</b>
        <strong data-ticker="tlt">—</strong>
        <em data-change="tlt">—</em>
      </span>

      <span class="ticker-separator">◆</span>

      <span class="ticker-item">
        <b>BTC</b>
        <strong data-ticker="btc">—</strong>
        <em data-change="btc">—</em>
      </span>

      <span class="ticker-separator">◆</span>

      <span class="ticker-item">
        <b>IBEX</b>
        <strong data-ticker="ibex">—</strong>
        <em data-change="ibex">—</em>
      </span>

      <span class="ticker-separator">◆</span>
      <span class="ticker-item"><b>FTSE</b><strong data-ticker="ftse">—</strong><em data-change="ftse">—</em></span>
      <span class="ticker-separator">◆</span>
      <span class="ticker-item"><b>DAX</b><strong data-ticker="dax">—</strong><em data-change="dax">—</em></span>
      <span class="ticker-separator">◆</span>
      <span class="ticker-item"><b>CAC</b><strong data-ticker="cac">—</strong><em data-change="cac">—</em></span>
      <span class="ticker-separator">◆</span>
      <span class="ticker-item"><b>EURO STOXX</b><strong data-ticker="eurostoxx">—</strong><em data-change="eurostoxx">—</em></span>

    </div>


    <div class="ticker-content ticker-copy">

      <span class="ticker-item">
        <b>SPY</b>
        <strong data-ticker-copy="spy">—</strong>
        <em data-change-copy="spy">—</em>
      </span>

      <span class="ticker-separator">◆</span>

      <span class="ticker-item">
        <b>QQQ</b>
        <strong data-ticker-copy="qqq">—</strong>
        <em data-change-copy="qqq">—</em>
      </span>

      <span class="ticker-separator">◆</span>

      <span class="ticker-item">
        <b>VIX</b>
        <strong data-ticker-copy="vix">—</strong>
        <em data-change-copy="vix">—</em>
      </span>

      <span class="ticker-separator">◆</span>

      <span class="ticker-item">
        <b>GLD</b>
        <strong data-ticker-copy="gld">—</strong>
        <em data-change-copy="gld">—</em>
      </span>

      <span class="ticker-separator">◆</span>

      <span class="ticker-item">
        <b>TLT</b>
        <strong data-ticker-copy="tlt">—</strong>
        <em data-change-copy="tlt">—</em>
      </span>

      <span class="ticker-separator">◆</span>

      <span class="ticker-item">
        <b>BTC</b>
        <strong data-ticker-copy="btc">—</strong>
        <em data-change-copy="btc">—</em>
      </span>

      <span class="ticker-separator">◆</span>

      <span class="ticker-item">
        <b>IBEX</b>
        <strong data-ticker-copy="ibex">—</strong>
        <em data-change-copy="ibex">—</em>
      </span>

      <span class="ticker-separator">◆</span>
      <span class="ticker-item"><b>FTSE</b><strong data-ticker-copy="ftse">—</strong><em data-change-copy="ftse">—</em></span>
      <span class="ticker-separator">◆</span>
      <span class="ticker-item"><b>DAX</b><strong data-ticker-copy="dax">—</strong><em data-change-copy="dax">—</em></span>
      <span class="ticker-separator">◆</span>
      <span class="ticker-item"><b>CAC</b><strong data-ticker-copy="cac">—</strong><em data-change-copy="cac">—</em></span>
      <span class="ticker-separator">◆</span>
      <span class="ticker-item"><b>EURO STOXX</b><strong data-ticker-copy="eurostoxx">—</strong><em data-change-copy="eurostoxx">—</em></span>

    </div>

  </div>
`;


document.body.appendChild(
  marketTicker
);


// ======================================================
// TICKER STYLE
// ======================================================

const tickerStyle =
  document.createElement("style");


tickerStyle.textContent = `

.market-ticker {

  position: fixed;

  left: 0;

  right: 0;

  bottom: 0;

  height: 42px;

  overflow: hidden;

  background:
    rgba(
      0,
      8,
      16,
      0.94
    );

  border-top:
    1px solid
    rgba(
      0,
      229,
      255,
      0.22
    );

  border-bottom:
    1px solid
    rgba(
      0,
      229,
      255,
      0.08
    );

  z-index:
    9998;

  font-family:
    Arial,
    sans-serif;

  color:
    #00e5ff;

  white-space:
    nowrap;

}


.ticker-track {

  display:
    flex;

  max-width:
    calc(100vw - 24px);

  overflow-x:
    auto;

  width:
    max-content;

  height:
    100%;

  animation:
    marketTickerMove
    32s linear infinite;

}


.ticker-content {

  display:
    flex;

  align-items:
    center;

  height:
    100%;

  flex-shrink:
    0;

}


.ticker-item {

  display:
    inline-flex;

  align-items:
    center;

  gap:
    10px;

  padding:
    0 28px;

  font-size:
    13px;

  letter-spacing:
    1px;

}


.ticker-item b {

  color:
    #00e5ff;

  font-weight:
    700;

}


.ticker-item strong {

  color:
    #d8faff;

  font-weight:
    600;

}


.ticker-item em {

  font-style:
    normal;

  font-weight:
    700;

}


.ticker-separator {

  color:
    rgba(
      0,
      229,
      255,
      0.35
    );

  font-size:
    8px;

}


@keyframes marketTickerMove {

  from {

    transform:
      translateX(0);

  }


  to {

    transform:
      translateX(-50%);

  }

}

`;


document.head.appendChild(
  tickerStyle
);
for(const node of marketTicker.querySelectorAll('[data-ticker],[data-ticker-copy]')){const symbol=node.dataset.ticker||node.dataset.tickerCopy;node.closest('.ticker-item')?.insertAdjacentHTML('afterbegin',assetIconMarkup(symbol));}



// ======================================================
// INTERPRETATION
// ======================================================

function updateInterpretation() {

  const result =
    interpretMarketState(
      marketState
    );


  interpretationPanel.querySelector(
    ".interpretation-state"
  ).textContent =
    result.marketState;


  document.querySelector(
    "#interpretationConviction"
  ).textContent =
    result.conviction;


  document.querySelector(
    "#interpretationStructure"
  ).textContent =
    result.structure;


  document.querySelector(
    "#interpretationRisk"
  ).textContent =
    result.riskLevel;


  document.querySelector(
    "#interpretationText"
  ).textContent =
    result.interpretation.join(
      " "
    );


  document.querySelector(
    "#interpretationWatch"
  ).textContent =
    result.watch;

}


// ======================================================
// HUD
// ======================================================

app.innerHTML = `

  <div class="hud">

    <div class="title">

      DNA MARKET HELIX · V8.26 BETA CONSOLIDATED

      <div class="subtitle">
        BEE NEUROCONDUCTUAL RUNTIME — V8.26
      </div>

    </div>

  </div>

`;


// ======================================================
// THREE.JS
// ======================================================

const scene =
  new THREE.Scene();


const camera =
  new THREE.PerspectiveCamera(
    45,
    window.innerWidth /
      window.innerHeight,
    0.1,
    1000
  );


camera.position.set(
  0,
  1,
  25
);


const renderer =
  new THREE.WebGLRenderer({

    antialias:
      true,

    powerPreference:
      "high-performance"

  });


renderer.setPixelRatio(
  Math.min(
    window.devicePixelRatio,
    2
  )
);


renderer.setSize(
  window.innerWidth,
  window.innerHeight
);


app.appendChild(
  renderer.domElement
);


const helix =
  new MarketHelix(
    scene
  );


const radar =
  new MarketRadar();


// ======================================================
// AXIS
// ======================================================

const axisGeometry =
  new THREE.BufferGeometry()
    .setFromPoints([

      new THREE.Vector3(
        0,
        -10,
        0
      ),

      new THREE.Vector3(
        0,
        10,
        0
      )

    ]);


const axisMaterial =
  new THREE.LineBasicMaterial({

    color:
      0x193248,

    transparent:
      true,

    opacity:
      0.5

  });


scene.add(
  new THREE.Line(
    axisGeometry,
    axisMaterial
  )
);


// ======================================================
// REFERENCE GRID
// ======================================================

const grid =
  new THREE.GridHelper(
    45,
    45,
    0x10263a,
    0x07131f
  );


grid.rotation.x =
  Math.PI / 2;


grid.position.z =
  -7;


grid.material.transparent =
  true;


grid.material.opacity =
  0.22;


scene.add(
  grid
);


// ======================================================
// FLOATING HELIX LABELS
// ======================================================

const helixLabels =
  document.createElement("div");


helixLabels.className =
  "helix-labels";


document.body.appendChild(
  helixLabels
);


// ======================================================
// ASSET LABEL MAP
// ======================================================

const helixLabelData = [

  {
    index: 6,
    side: "left",
    title: "SPY",
    key: "spy"
  },

  {
    index: 19,
    side: "right",
    title: "QQQ",
    key: "qqq"
  },

  {
    index: 32,
    side: "left",
    title: "VIX",
    key: "vix"
  },

  {
    index: 45,
    side: "right",
    title: "GLD",
    key: "gld"
  },

  {
    index: 58,
    side: "left",
    title: "TLT",
    key: "tlt"
  },

  {
    index: 72,
    side: "right",
    title: "BTC",
    key: "btc"
  }

];


const helixLabelElements =
  helixLabelData.map(
    (
      item
    ) => {

      const element =
        document.createElement(
          "div"
        );


      element.className =
        `helix-label ${item.side}`;


      element.innerHTML = `

        <div class="helix-label-line"></div>

        <div class="helix-label-box">

          <span>
            ${item.title}
          </span>

          <strong>
            —
          </strong>

          <em>
            —
          </em>

        </div>

      `;


      helixLabels.appendChild(
        element
      );


      return {

        ...item,

        element

      };

    }
  );


// ======================================================
// HELIX LABEL STYLE
// ======================================================

const helixLabelStyle =
  document.createElement("style");


helixLabelStyle.textContent = `

.helix-labels {

  position:
    fixed;

  inset:
    0;

  pointer-events:
    none;

  z-index:
    9000;

}


.helix-label {

  position:
    absolute;

  display:
    flex;

  align-items:
    center;

  width:
    290px;

  height:
    30px;

  opacity:
    0;

  transition:
    opacity 0.2s ease;

}


.helix-label.left {

  flex-direction:
    row-reverse;

  transform:
    translate(
      calc(-100% - 12px),
      -50%
    );

}


.helix-label.right {

  flex-direction:
    row;

  transform:
    translate(
      12px,
      -50%
    );

}


.helix-label-box {

  min-width:
    135px;

  padding:
    8px 12px;

  background:
    rgba(
      0,
      10,
      20,
      0.88
    );

  border:
    1px solid
    rgba(
      0,
      229,
      255,
      0.42
    );

  box-shadow:
    0 0 14px
    rgba(
      0,
      229,
      255,
      0.10
    );

  backdrop-filter:
    blur(4px);

}


.helix-label-box span {

  display:
    block;

  font-size:
    9px;

  letter-spacing:
    1.5px;

  color:
    rgba(
      0,
      229,
      255,
      0.72
    );

}


.helix-label-box strong {

  display:
    block;

  margin-top:
    4px;

  font-size:
    16px;

  letter-spacing:
    1px;

  color:
    #d8faff;

}


.helix-label-box em {

  display:
    block;

  margin-top:
    2px;

  font-size:
    10px;

  font-style:
    normal;

  letter-spacing:
    1px;

}


.helix-label-line {

  flex:
    0 0 140px;

  width:
    140px;

  height:
    1px;

  background:
    #00e5ff;

  opacity:
    0.8;

  position:
    relative;

}


.helix-label-line::after {

  content:
    "";

  position:
    absolute;

  width:
    7px;

  height:
    7px;

  border-radius:
    50%;

  background:
    #00e5ff;

  top:
    -3px;

  box-shadow:
    0 0 8px
    rgba(
      0,
      229,
      255,
      0.8
    );

}


.helix-label.left
.helix-label-line::after {

  right:
    -3px;

}


.helix-label.right
.helix-label-line::after {

  left:
    -3px;

}

`;


document.head.appendChild(
  helixLabelStyle
);


// ======================================================
// NEWS RSS BANNER
// ======================================================

const newsTicker =
  document.createElement("div");


newsTicker.className =
  "news-ticker";


newsTicker.innerHTML = `

  <div class="news-track">

    <div class="news-content">

      <span class="news-loading">
        LOADING NEWS...
      </span>

    </div>

    <div class="news-content">

      <span class="news-loading">
        LOADING NEWS...
      </span>

    </div>

  </div>

`;


document.body.appendChild(
  newsTicker
);


// ======================================================
// NEWS STYLE
// ======================================================

const newsStyle =
  document.createElement("style");


newsStyle.textContent = `

.news-ticker {

  position:
    fixed;

  left:
    0;

  right:
    0;

  bottom:
    42px;

  height:
    38px;

  overflow:
    hidden;

  background:
    rgba(
      3,
      12,
      19,
      0.96
    );

  border-top:
    1px solid
    rgba(
      0,
      229,
      255,
      0.14
    );

  border-bottom:
    1px solid
    rgba(
      0,
      229,
      255,
      0.10
    );

  z-index:
    9997;

  font-family:
    Arial,
    sans-serif;

  color:
    #d8faff;

  white-space:
    nowrap;

}


.news-track {

  display:
    flex;

  width:
    max-content;

  height:
    100%;

  animation:
    newsTickerMove
    800s linear infinite;

}


.news-content {

  display:
    flex;

  align-items:
    center;

  height:
    100%;

  flex-shrink:
    0;

}


.news-item {

  display:
    inline-flex;

  align-items:
    center;

  gap:
    10px;

  padding:
    0 24px;

  font-size:
    11px;

  letter-spacing:
    0.6px;

}


.news-source {

  color:
    #00e5ff;

  font-weight:
    700;

  letter-spacing:
    1.3px;

}


.news-title {

  color:
    #d8faff;

}


.news-separator {

  color:
    rgba(
      0,
      229,
      255,
      0.30
    );

  padding:
    0 8px;

}


.news-loading {

  padding:
    0 30px;

  color:
    rgba(
      216,
      250,
      255,
      0.45
    );

}


@keyframes newsTickerMove {

  from {

    transform:
      translateX(0);

  }

  to {

    transform:
      translateX(-50%);

  }

}

`;


document.head.appendChild(
  newsStyle
);


// ======================================================
// DISPLAY LAYERS PANEL
// ======================================================

const layersPanel =
  document.createElement("div");


layersPanel.className =
  "layers-panel";


layersPanel.innerHTML = `

  <div class="layers-title">
    DISPLAY LAYERS
  </div>


  <label class="layer-row">

    <input
      type="checkbox"
      data-layer="market-interpretation"
      checked
    >

    <span>
      INTERPRETATION
    </span>

  </label>


  <label class="layer-row">

    <input
      type="checkbox"
      data-layer="market-ticker"
      checked
    >

    <span>
      MARKET TICKER
    </span>

  </label>


  <label class="layer-row">

    <input
      type="checkbox"
      data-layer="news-ticker"
      checked
    >

    <span>
      NEWS
    </span>

  </label>


  <label class="layer-row">

    <input
      type="checkbox"
      data-layer="helix-labels"
      checked
    >

    <span>
      HELIX LABELS
    </span>

  </label>


  <label class="layer-row">

    <input
      type="checkbox"
      data-layer="market-radar"
      checked
    >

    <span>
      RADAR
    </span>

  </label>


  <div class="layers-divider"></div>


  <button
    id="cleanHelixButton"
    type="button"
  >
    CLEAN HELIX
  </button>

`;


document.body.appendChild(
  layersPanel
);


// ======================================================
// DISPLAY LAYERS STYLE
// ======================================================

const layersStyle =
  document.createElement("style");


layersStyle.textContent = `

.layers-panel {

  position:
    fixed;

  left:
    20px;

  top:
    360px;

  width:
    190px;

  padding:
    12px 14px;

  background:
    rgba(
      3,
      12,
      19,
      0.94
    );

  border:
    1px solid
    rgba(
      0,
      229,
      255,
      0.24
    );

  box-shadow:
    0 0 18px
    rgba(
      0,
      229,
      255,
      0.08
    );

  color:
    #d8faff;

  font-family:
    Arial,
    sans-serif;

  z-index:
    10001;

  display:
    block;

  visibility:
    visible;

  opacity:
    1;

  backdrop-filter:
    blur(5px);

}


.layers-title {

  margin-bottom:
    10px;

  font-size:
    9px;

  font-weight:
    700;

  letter-spacing:
    1.6px;

  color:
    #00e5ff;

}


.layer-row {

  display:
    flex;

  align-items:
    center;

  gap:
    8px;

  margin:
    7px 0;

  cursor:
    pointer;

  font-size:
    9px;

  letter-spacing:
    1px;

}


.layer-row input {

  accent-color:
    #00e5ff;

  cursor:
    pointer;

}


.layers-divider {

  height:
    1px;

  margin:
    11px 0;

  background:
    rgba(
      0,
      229,
      255,
      0.14
    );

}


#cleanHelixButton {

  width:
    100%;

  padding:
    7px 8px;

  border:
    1px solid
    rgba(
      0,
      229,
      255,
      0.35
    );

  background:
    rgba(
      0,
      229,
      255,
      0.05
    );

  color:
    #00e5ff;

  font-size:
    9px;

  letter-spacing:
    1.4px;

  cursor:
    pointer;

}


#cleanHelixButton:hover {

  background:
    rgba(
      0,
      229,
      255,
      0.12
    );

}

`;

document.head.appendChild(
  layersStyle
);


// ======================================================
// LAYER RESOLVER
// ======================================================

function getLayerElement(
  layer
) {

  if (
    layer ===
    "market-interpretation"
  ) {

    return interpretationPanel;

  }


  if (
    layer ===
    "market-ticker"
  ) {

    return marketTicker;

  }


  if (
    layer ===
    "news-ticker"
  ) {

    return newsTicker;

  }


  if (
    layer ===
    "helix-labels"
  ) {

    return helixLabels;

  }


  if (
    layer ===
    "market-radar"
  ) {

    return radar?.canvas ??
      null;

  }


  return null;

}


// ======================================================
// LAYER CHECKBOXES
// ======================================================

document
  .querySelectorAll(
    ".layer-row input"
  )
  .forEach(
    (
      checkbox
    ) => {

      checkbox.addEventListener(
        "change",
        () => {

          const element =
            getLayerElement(
              checkbox.dataset.layer
            );


          if (
            !element
          ) {

            console.warn(
              "Layer not found:",
              checkbox.dataset.layer
            );

            return;

          }


          element.style.display =
            checkbox.checked
              ? ""
              : "none";

        }
      );

    }
  );


// ======================================================
// CLEAN HELIX
// ======================================================

document
  .querySelector(
    "#cleanHelixButton"
  )
  ?.addEventListener(
    "click",
    () => {

      document
        .querySelectorAll(
          ".layer-row input"
        )
        .forEach(
          (
            checkbox
          ) => {

            checkbox.checked =
              false;


            const element =
              getLayerElement(
                checkbox.dataset.layer
              );


            if (
              element
            ) {

              element.style.display =
                "none";

            }

          }
        );

    }
  );

// ======================================================
// MAIN NAVIGATION TABS
// ======================================================

const mainTabs =
  document.createElement("div");


mainTabs.className =
  "main-tabs";


mainTabs.innerHTML = `

  <button
    type="button"
    class="main-tab active"
    data-tab="helix"
  >
    HELIX
  </button>



  <button
    type="button"
    class="main-tab"
    data-tab="temperature"
  >
    TEMPERATURE
  </button>

  <button
    type="button"
    class="main-tab"
    data-tab="global"
  >
    GLOBAL
  </button>

  <button type="button" class="main-tab" data-tab="eagle-eye">OJO DE ÁGUILA</button>
  <button type="button" class="main-tab" data-tab="multidimensional">MULTIDIMENSIONAL</button>
  <button type="button" class="main-tab" data-tab="portfolio">CUENTAS / POSICIONES</button>
  <button type="button" class="main-tab" data-tab="autotrade">PAPER TRADING</button>
  <button type="button" class="main-tab" data-tab="dev-assets">ACTIVOS DEV · TEMPORAL</button>
  <button type="button" class="main-tab bee-main-tab" data-tab="hive">LA COLMENA</button>
  <button type="button" class="main-tab" data-tab="superinstance">SUPERINSTANCE</button>

`;


document.body.appendChild(
  mainTabs
);
window.__DNA_BOOT_STAGE = "NAVIGATION_READY";

const organismDashboard = new OrganismDashboard(organism);
// Read-only operation diagnostics; no order submission or account mutation.
Object.defineProperty(window,'__helixPaperDiagnostics',{get:()=>JSON.parse(JSON.stringify({
 tick:organism.tick,state:{paperTradingEnabled:organism.state.paperTradingEnabled,strategyOperationMode:organism.state.strategyOperationMode||'ADAPTIVE'},
 pipeline:organism.telemetry.pipeline||null,
 strategyContext:{economy:organism.snapshot().economy,devReferences:organism.bee.gameDevsReferences||[],githubAssigned:organism.bee.bees.filter(b=>b.strategyProfile?.assignmentSource==='GITHUB_PAPER_COHORT').length,candleAssigned:organism.bee.bees.filter(b=>b.strategyProfile?.assignmentSource==='GITHUB_CANDLE_COHORT').length,candleMarket:organism.candleMarket?.status||{},candleProposals:(organism.bee.proposals||[]).filter(p=>p.memoryDirective==='CANDLE_PAPER_CONTEXT_ONLY_V1').map(p=>({beeId:p.beeId,asset:p.asset,strategyId:p.strategyId,intent:p.intent,reason:p.reason,technicalReason:p.technicalReason,candleTime:p.candleTime,memoryDirective:p.memoryDirective}))},
 eagleAction:{assigned:organism.bee.bees.filter(b=>b.strategyProfile?.assignmentSource==='OJO_ACTION_COHORT').length,memory:organism.candleMarket?.memoryStatus||null,proposals:(organism.bee.proposals||[]).filter(p=>p.strategyId==='OJO_ACTION_DAILY')},
 geopositioning:organism.superInstanceGeopositioning||null,
 finance:{hydrated:organism.financeHydrated,error:organism.finance?.error,queued:organism.financeOutbox?.queue.length,cash:organism.lab.cash,positions:organism.lab.positions,riskReadAt:organism.finance?.riskReadAt},
 calibration:organism.confidenceCalibration,
 proposalCounts:(organism.bee.proposals||[]).reduce((a,p)=>(a[p.reason]=(a[p.reason]||0)+1,a),{}),
 proposals:(organism.bee.proposals||[]).filter(p=>p.intent.endsWith('_PROPOSAL')).slice(0,20),
 directives:(organism.collectiveDecision?.directives||[]).map(({proposals,allProposals,...d})=>d),
 markets:organism.lastMarket?.assets,history:Object.fromEntries(Object.entries(organism.bee.technical.history).map(([asset,points])=>[asset,points.length]))
}))});
window.__DNA_BOOT_STAGE = "DASHBOARD_READY";


// ======================================================
// TEMPERATURE VIEW
// ======================================================

const temperaturePanel =
  document.createElement("div");


temperaturePanel.className =
  "temperature-panel";


temperaturePanel.innerHTML = `

  <div class="temperature-frame">

    <div class="temperature-title">
      TEMPERATURE / DIVERGENCE
    </div>


    <div
      class="temperature-status"
      id="temperatureStatus"
    >
      MARKET TEMPERATURE · CALM
    </div>


    <div class="temperature-stage">

      <div class="temperature-globe">

        <svg
          id="temperatureSurface"
          class="temperature-surface"
          viewBox="0 0 1000 1000"
          preserveAspectRatio="xMidYMid meet"
        >

          <g
            id="temperatureParticles"
          ></g>


          <g
            id="temperaturePeaks"
          ></g>

        </svg>

      </div>


      <svg
        id="temperatureLeaders"
        class="temperature-leaders"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
      ></svg>


      <div
        id="temperatureLabels"
        class="temperature-labels"
      ></div>


      <div
        class="temperature-center"
      >

        <strong
          id="temperatureNumber"
        >
          0.0
        </strong>

        <span>
          TEMP
        </span>

      </div>

    </div>


    <div
      class="temperature-metrics"
    >

      <div>

        <span>
          EVENTS
        </span>

        <strong
          id="temperatureEvents"
        >
          0
        </strong>

      </div>


      <div>

        <span>
          DIVERGENCE
        </span>

        <strong
          id="temperatureDivergence"
        >
          0.0
        </strong>

      </div>


      <div>

        <span>
          RSS
        </span>

        <strong
          id="temperatureRSS"
        >
          0
        </strong>

      </div>


      <div>

        <span>
          MARKET
        </span>

        <strong
          id="temperatureMarket"
        >
          0.00
        </strong>

      </div>

    </div>


    <div
      class="temperature-reading"
    >

      <span>
        DIVERGENCE READING
      </span>

      <strong
        id="temperatureReading"
      >
        NO SIGNIFICANT DIVERGENCE EVENT
      </strong>

    </div>

  </div>

`;


document.body.appendChild(
  temperaturePanel
);


// ======================================================
// TEMPERATURE ENGINE
// ======================================================

const temperatureSurface =
  document.querySelector(
    "#temperatureSurface"
  );


const temperatureParticles =
  document.querySelector(
    "#temperatureParticles"
  );


const temperaturePeaks =
  document.querySelector(
    "#temperaturePeaks"
  );


const temperatureLeaders =
  document.querySelector(
    "#temperatureLeaders"
  );


const temperatureLabels =
  document.querySelector(
    "#temperatureLabels"
  );


let temperatureEnhancementsReady = false;

const temperatureEngine = {

  particleCount:
    2600,

  maxEvents:
    36,

  baseRadius:
    360,

  peakRadius:
    180,

  temperature:
    0,

  marketSignal:
    0,

  fedSSR:
    0,

  news:
    [],

  events:
    [],

  particles:
    [],

  zoom:
    1

};


// ======================================================
// TEMPERATURE UTILITIES
// ======================================================

function temperatureClamp(
  value,
  min = 0,
  max = 1
) {

  const n =
    Number(
      value
    );


  if (
    !Number.isFinite(
      n
    )
  ) {

    return min;

  }


  return Math.min(
    Math.max(
      n,
      min
    ),
    max
  );

}


// ======================================================
// NEWS CATEGORY
// ======================================================

function temperatureClassify(
  title = ""
) {

  const text =
    String(
      title
    ).toLowerCase();


  const groups = {

    monetary: [

      "fed",
      "federal reserve",
      "powell",
      "fomc",
      "interest rate",
      "rate hike",
      "rate cut",
      "inflation",
      "treasury"

    ],


    geopolitical: [

      "war",
      "conflict",
      "attack",
      "missile",
      "military",
      "sanction",
      "iran",
      "israel",
      "russia",
      "ukraine",
      "china",
      "taiwan"

    ],


    macro: [

      "cpi",
      "ppi",
      "gdp",
      "jobs",
      "employment",
      "unemployment",
      "recession",
      "manufacturing",
      "retail sales"

    ],


    energy: [

      "oil",
      "crude",
      "opec",
      "gas",
      "energy",
      "pipeline"

    ],


    credit: [

      "bank",
      "credit",
      "bond",
      "yield",
      "debt",
      "default",
      "liquidity"

    ],


    technology: [

      "ai",
      "artificial intelligence",
      "chip",
      "semiconductor",
      "nvidia",
      "apple",
      "nasdaq"

    ]

  };


  let best =
    "general";


  let bestScore =
    0;


  for (
    const category
    of Object.keys(
      groups
    )
  ) {

    let score =
      0;


    for (
      const keyword
      of groups[
        category
      ]
    ) {

      if (
        text.includes(
          keyword
        )
      ) {

        score++;

      }

    }


    if (
      score >
      bestScore
    ) {

      bestScore =
        score;

      best =
        category;

    }

  }


  return {

    category:
      best,

    score:
      bestScore

  };

}


// ======================================================
// NEWS POLARITY
// ======================================================

function temperaturePolarity(
  title = ""
) {

  const text =
    String(
      title
    ).toLowerCase();


  const positive = [

    "growth",
    "surge",
    "rally",
    "recovery",
    "beat",
    "strong",
    "cooling",
    "eases",
    "deal",
    "agreement"

  ];


  const negative = [

    "war",
    "conflict",
    "attack",
    "crisis",
    "risk",
    "weak",
    "recession",
    "inflation",
    "default",
    "sanction",
    "collapse",
    "crash",
    "threat",
    "hike"

  ];


  let score =
    0;


  for (
    const word
    of positive
  ) {

    if (
      text.includes(
        word
      )
    ) {

      score++;

    }

  }


  for (
    const word
    of negative
  ) {

    if (
      text.includes(
        word
      )
    ) {

      score--;

    }

  }


  return temperatureClamp(
    score /
    3,
    -1,
    1
  );

}


// ======================================================
// GEOGRAPHIC MAPPING
// ======================================================

function temperatureGeography(
  title = "",
  category = "general"
) {

  const text =
    String(
      title
    ).toLowerCase();


  const known = [

    [
      "washington",
      "WASHINGTON D.C.",
      38.9072,
      -77.0369
    ],

    [
      "new york",
      "NEW YORK",
      40.7128,
      -74.0060
    ],

    [
      "london",
      "LONDON",
      51.5074,
      -0.1278
    ],

    [
      "frankfurt",
      "FRANKFURT",
      50.1109,
      8.6821
    ],

    [
      "berlin",
      "BERLIN",
      52.5200,
      13.4050
    ],

    [
      "moscow",
      "MOSCOW",
      55.7558,
      37.6173
    ],

    [
      "kyiv",
      "KYIV",
      50.4501,
      30.5234
    ],

    [
      "iran",
      "IRAN",
      32.4279,
      53.6880
    ],

    [
      "israel",
      "ISRAEL",
      31.0461,
      34.8516
    ],

    [
      "gaza",
      "GAZA",
      31.3547,
      34.3088
    ],

    [
      "beijing",
      "BEIJING",
      39.9042,
      116.4074
    ],

    [
      "shanghai",
      "SHANGHAI",
      31.2304,
      121.4737
    ],

    [
      "tokyo",
      "TOKYO",
      35.6762,
      139.6503
    ],

    [
      "seoul",
      "SEOUL",
      37.5665,
      126.9780
    ],

    [
      "taiwan",
      "TAIWAN",
      23.6978,
      120.9605
    ],

    [
      "ukraine",
      "UKRAINE",
      48.3794,
      31.1656
    ],

    [
      "russia",
      "RUSSIA",
      55.7558,
      37.6173
    ],

    [
      "china",
      "CHINA",
      39.9042,
      116.4074
    ],

    [
      "united states",
      "UNITED STATES",
      38.9072,
      -77.0369
    ],

    [
      "u.s.",
      "UNITED STATES",
      38.9072,
      -77.0369
    ],

    [
      "germany",
      "GERMANY",
      52.5200,
      13.4050
    ],

    [
      "france",
      "FRANCE",
      48.8566,
      2.3522
    ],

    [
      "paris",
      "PARIS",
      48.8566,
      2.3522
    ],

    [
      "spain",
      "SPAIN",
      40.4168,
      -3.7038
    ],

    [
      "madrid",
      "MADRID",
      40.4168,
      -3.7038
    ],

    [
      "italy",
      "ITALY",
      41.9028,
      12.4964
    ],

    [
      "saudi arabia",
      "SAUDI ARABIA",
      24.7136,
      46.6753
    ],

    [
      "india",
      "INDIA",
      28.6139,
      77.2090
    ],

    [
      "south korea",
      "SOUTH KOREA",
      37.5665,
      126.9780
    ],

    [
      "japan",
      "JAPAN",
      35.6762,
      139.6503
    ],

    [
      "brazil",
      "BRAZIL",
      -15.7939,
      -47.8828
    ],

    [
      "mexico",
      "MEXICO",
      19.4326,
      -99.1332
    ],

    [
      "canada",
      "CANADA",
      45.4215,
      -75.6972
    ]

  ];


  for (
    const location
    of known
  ) {

    if (
      text.includes(
        location[0]
      )
    ) {

      return {

        name:
          location[1],

        lat:
          location[2],

        lon:
          location[3],

        confidence:
          1

      };

    }

  }


  // Natural Earth fallback: every country in the embedded world map
  // can geolocate a headline even when it is not in the hand-tuned city list.
  for (const country of WORLD_COUNTRY_CENTERS) {
    const countryName = String(country.name || "").toLowerCase();
    if (countryName && text.includes(countryName)) {
      return {
        name: String(country.name || "GLOBAL").toUpperCase(),
        lat: Number(country.lat || 0),
        lon: Number(country.lon || 0),
        confidence: 0.92
      };
    }
  }

  const defaults = {

    monetary: [

      "WASHINGTON D.C.",
      38.9072,
      -77.0369

    ],


    geopolitical: [

      "GLOBAL",
      20,
      0

    ],


    macro: [

      "GLOBAL",
      20,
      0

    ],


    energy: [

      "GLOBAL ENERGY",
      15,
      20

    ],


    credit: [

      "GLOBAL FINANCE",
      35,
      0

    ],


    technology: [

      "ASIA / NORTH AMERICA",
      35,
      120

    ],


    general: [

      "GLOBAL",
      20,
      0

    ]

  };


  const value =
    defaults[
      category
    ] ||
    defaults.general;


  return {

    name:
      value[0],

    lat:
      value[1],

    lon:
      value[2],

    confidence:
      0.35

  };

}


// ======================================================
// GEOGRAPHY TO CIRCULAR POSITION
// ======================================================

function temperatureGeoAngle(
  lat,
  lon
) {

  const longitude =
    Number(
      lon
    );


  const latitude =
    Number(
      lat
    );


  const horizontal =
    (
      longitude +
      180
    ) /
    360;


  const vertical =
    (
      90 -
      latitude
    ) /
    180;


  return (
    horizontal *
    Math.PI *
    2
  ) + (
    vertical *
    0.20
  );

}


// ======================================================
// MARKET SIGNAL
// ======================================================

function temperatureMarketSignal() {

  const assets =
    marketState.assets ||
    {};


  const spy =
    Number(
      assets.spy?.change ||
      0
    );


  const qqq =
    Number(
      assets.qqq?.change ||
      0
    );


  const vix =
    Number(
      assets.vix?.change ||
      0
    );


  const gld =
    Number(
      assets.gld?.change ||
      0
    );


  const tlt =
    Number(
      assets.tlt?.change ||
      0
    );


  const btc =
    Number(
      assets.btc?.change ||
      0
    );


  return temperatureClamp(

      (
        spy +
        qqq
      ) /
      4 *

      0.45

    +

      (
        -vix
      ) /
      3 *

      0.25

    +

      (
        gld +
        tlt
      ) /
      4 *

      0.15

    +

      btc /
      4 *

      0.15,

    -1,
    1

  );

}


// ======================================================
// FED / SSR
// ======================================================

function temperatureFedSSR() {

  const candidates = [

    marketState.fedSSR,

    marketState.ssr,

    marketState.fed?.ssr,

    marketState.fed?.SSR

  ];


  for (
    const candidate
    of candidates
  ) {

    const value =
      Number(
        candidate
      );


    if (
      Number.isFinite(
        value
      )
    ) {

      return temperatureClamp(

        value > 1
          ? value / 100
          : value,

        -1,
        1

      );

    }

  }


  return 0;

}


// ======================================================
// BUILD EVENTS
// ======================================================


// ======================================================
// TEMPERATURE SOURCE WEIGHTING / EVENT MEMORY
// ======================================================

const temperatureEventMemory = new Map();

function temperatureSourceWeight(item) {
  const explicit = Number(item?.sourceWeight);
  if (Number.isFinite(explicit)) {
    return temperatureClamp(explicit, 0.20, 1.00);
  }

  const source = String(item?.source || "").toUpperCase();
  const tier1 = ["BLOOMBERG", "REUTERS", "FINANCIAL TIMES", "WSJ", "WALL STREET JOURNAL", "ASSOCIATED PRESS", "AP NEWS"];
  const tier2 = ["BBC", "DW", "RTVE", "FRANCE 24", "EURONEWS", "AL JAZEERA", "NPR", "CBC", "ABC AUSTRALIA"];
  const tier3 = ["CNN", "FOX NEWS", "SKY NEWS", "THE GUARDIAN", "EL PAIS", "LE MONDE", "DER SPIEGEL", "NHK"];

  if (tier1.some((name) => source.includes(name))) return 1.00;
  if (tier2.some((name) => source.includes(name))) return 0.88;
  if (tier3.some((name) => source.includes(name))) return 0.78;
  return 0.52;
}

function temperatureEventSignature(title, category, geography) {
  const stop = new Set([
    "the","a","an","and","or","of","to","in","on","for","with","from","by","as","at","is","are","was","were",
    "el","la","los","las","un","una","y","o","de","del","en","por","para","con","desde","que","se",
    "le","les","des","du","de","et","en","un","une","der","die","das","und","von","mit"
  ]);

  const tokens = String(title || "")
    .toLowerCase()
    .replace(/\s+-\s+[^-]{2,45}$/g, " ")
    .replace(/[^a-z0-9áéíóúüñàèìòùâêîôûçäöß\s]/gi, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2 && !stop.has(token))
    .slice(0, 10)
    .sort();

  return [category, geography?.name || "GLOBAL", tokens.join("_")].join("|");
}

function temperatureUpdateEventMemory(event) {
  const now = Date.now();
  const key = event.signature || temperatureEventSignature(event.title, event.category, event.geography);
  const previous = temperatureEventMemory.get(key) || {
    firstSeen: now,
    lastSeen: 0,
    observations: 0,
    peakDivergence: 0
  };

  // Count at most once per 45 s so redraws do not fake persistence.
  if (now - previous.lastSeen > 45_000) previous.observations += 1;
  previous.lastSeen = now;
  previous.peakDivergence = Math.max(previous.peakDivergence, Number(event.divergence || 0));
  temperatureEventMemory.set(key, previous);

  event.firstSeen = previous.firstSeen;
  event.observations = previous.observations;
  event.peakDivergence = previous.peakDivergence;
  event.ageMinutes = Math.max(0, (now - previous.firstSeen) / 60000);

  // Needles appear first. Full cards are promoted by weighted confirmation,
  // persistence, or exceptional divergence.
  event.promoted =
    event.weightedSourceScore >= 0.22 ||
    event.observations >= 1 ||
    event.divergence >= 4.0;

  return event;
}

function buildTemperatureEvents(
  news
) {

  const input =
    Array.isArray(
      news
    )

      ? news.slice(
          0,
          temperatureEngine.maxEvents * 30
        )

      : [];


  const grouped =
    new Map();


  for (
    const item
    of input
  ) {

    const title =
      String(
        item?.title ||
        ""
      ).trim();


    if (
      !title
    ) {

      continue;

    }


    const classification =
      temperatureClassify(
        title
      );


    const geography =
      temperatureGeography(
        title,
        classification.category
      );


    /*
     * Agrupación de noticias
     * relacionadas.
     */

    const key =
      temperatureEventSignature(
        title,
        classification.category,
        geography
      );


    if (
      !grouped.has(
        key
      )
    ) {

      grouped.set(
        key,
        {

          title,

          category:
            classification.category,

          geography,

          polarity:
            temperaturePolarity(
              title
            ),

          sourceCount:
            0,

          weightedSourceSum:
            0,

          sourceNames:
            [],

          signature:
            key,

          source:
            item?.source ||
            "RSS",

          link:
            item?.link ||
            item?.url ||
            "",

          sourceUrl:
            item?.sourceUrl ||
            "",

          date:
            item?.pubDate ||
            item?.date ||
            null

        }
      );

    }


    const event =
      grouped.get(
        key
      );


    event.sourceCount++;

    const itemSourceName =
      String(item?.source || "RSS");

    if (!event.sourceNames.includes(itemSourceName)) {
      event.sourceNames.push(itemSourceName);
      event.weightedSourceSum += temperatureSourceWeight(item);
    }

    /*
     * Si una noticia posterior
     * tiene una polaridad más marcada,
     * conservamos la señal más fuerte.
     */

    const currentPolarity =
      temperaturePolarity(
        title
      );


    if (
      Math.abs(
        currentPolarity
      ) >
      Math.abs(
        event.polarity
      )
    ) {

      event.polarity =
        currentPolarity;

    }

  }


  const market =
    temperatureMarketSignal();


  return [
    ...grouped.values()
  ]

    .map(
      (
        event
      ) => {

        /*
         * Diferencia entre la señal
         * informativa y la respuesta
         * observada del mercado.
         */

        const information =
          event.polarity;


        const marketGap =
          Math.abs(
            information -
            market
          );


        const economic =
          {

            monetary:
              0.98,

            geopolitical:
              0.96,

            credit:
              0.94,

            macro:
              0.88,

            energy:
              0.76,

            technology:
              0.66,

            general:
              0.20

          }[
            event.category
          ] ??
          0.20;


        /*
         * Confirmación por número
         * de fuentes.
         */

        const weightedSources =
          1 - Math.exp(
            -Math.max(0, event.weightedSourceSum || 0) / 2.75
          );

        const diversity =
          temperatureClamp(
            (event.sourceNames?.length || event.sourceCount || 0) / 7
          );

        /*
         * New divergence model for the 1000-feed registry:
         * market dislocation   42%
         * economic relevance   24%
         * weighted sources     24%
         * source diversity     10%
         */
        const divergence =
          temperatureClamp(
              marketGap * 0.42
            + economic * 0.24
            + weightedSources * 0.24
            + diversity * 0.10
          ) * 10;

        return temperatureUpdateEventMemory({

          ...event,

          market,

          divergence,

          weightedSourceScore:
            weightedSources,

          sourceDiversity:
            diversity,

          economicWeight:
            economic *
            10,

          angle:
            temperatureGeoAngle(
              event.geography.lat,
              event.geography.lon
            )

        });

      }
    )

    .sort(
      (
        a,
        b
      ) =>
        b.divergence -
        a.divergence
    )

    .slice(
      0,
      temperatureEngine.maxEvents
    );

}


// ======================================================
// BUILD PARTICLES
// ======================================================

function buildTemperatureParticles() {

  const particles =
    [];


  const count =
    temperatureEngine.particleCount;


  /*
   * Distribución uniforme alrededor
   * de la superficie.
   *
   * Cada partícula representa una
   * posición geográfica abstracta.
   */

  for (
    let i = 0;
    i < count;
    i++
  ) {

    const longitude =
      (
        i /
        count
      ) *
      360 -
      180;


    /*
     * Distribución esférica.
     */

    const latitude =
      Math.asin(

        2 *

        (
          (
            i +
            0.5
          ) /

          count

        ) -

        1

      ) *

      (
        180 /
        Math.PI
      );


    particles.push({

      index:
        i,

      latitude,

      longitude

    });

  }


  return particles;

}


temperatureEngine.particles =
  buildTemperatureParticles();


// ======================================================
// PARTICLE INFLUENCE
// ======================================================

function temperaturePeakInfluence(
  point,
  event
) {

  if (
    !event ||
    !event.geography
  ) {

    return 0;

  }


  let dLon =
    Math.abs(

      point.longitude -

      event.geography.lon

    );


  /*
   * Continuidad del globo:
   * 180° y -180° son adyacentes.
   */

  if (
    dLon >
    180
  ) {

    dLon =
      360 -
      dLon;

  }


  const dLat =
    Math.abs(

      point.latitude -

      event.geography.lat

    );


  /*
   * Radio geográfico de influencia.
   */

  const lonFactor =
    temperatureClamp(

      1 -
      dLon /
      90

    );


  const latFactor =
    temperatureClamp(

      1 -
      dLat /
      72

    );


  /*
   * La combinación cuadrática
   * concentra el acontecimiento.
   */

  return (

    lonFactor *
    latFactor

  ) ** 2;

}


// ======================================================
// PARTICLE RADIUS
// ======================================================

function temperatureParticleRadius(
  point
) {

  let radius =
    temperatureEngine.baseRadius;


  /*
   * Microrelieve global.
   *
   * Nunca puede hundir la superficie.
   */

  radius +=

    Math.sin(
      point.longitude *
      0.071
    ) *

    1.7;


  radius +=

    Math.cos(
      point.latitude *
      0.113
    ) *

    1.5;


  /*
   * ====================================================
   * DIVERGENCIA
   * ====================================================
   *
   * Las divergencias solamente
   * añaden radio.
   *
   * Por tanto:
   *
   * SUPERFICIE
   *      ↓
   *      ↓
   *      ↑
   *     PICO
   */

  for (
    const event
    of temperatureEngine.events
  ) {

    const influence =
      temperaturePeakInfluence(
        point,
        event
      );


    const strength =
      temperatureClamp(

        Number(
          event.divergence
        ) /
        10

      );


    radius +=

      influence *

      strength *

      temperatureEngine.peakRadius;

  }


  return radius;

}


// ======================================================
// PARTICLE COLOR
// ======================================================

function temperatureParticleColor() {

  const value =
    temperatureClamp(

      temperatureEngine.temperature /
      10

    );


  /*
   * Estado frío.
   */

  if (
    value <
    0.25
  ) {

    return {

      r:
        50,

      g:
        165,

      b:
        255

    };

  }


  /*
   * Estado intermedio.
   */

  if (
    value <
    0.50
  ) {

    return {

      r:
        70,

      g:
        210,

      b:
        220

    };

  }


  /*
   * Estado caliente.
   */

  if (
    value <
    0.75
  ) {

    return {

      r:
        245,

      g:
        210,

      b:
        70

    };

  }


  /*
   * Estado extremo.
   */

  return {

    r:
      255,

    g:
      80,

    b:
      55

  };

}


// ======================================================
// DRAW PARTICLES
// ======================================================

function drawTemperatureParticles() {

  if (
    !temperatureParticles
  ) {

    return;

  }


  temperatureParticles.innerHTML =
    "";


  const color =
    temperatureParticleColor();


  for (
    const point
    of temperatureEngine.particles
  ) {

    const angle =
      temperatureGeoAngle(
        point.latitude,
        point.longitude
      );


    /*
     * Radio base + relieve +
     * deformación provocada por
     * acontecimientos.
     */

    const radius =
      temperatureParticleRadius(
        point
      );


    const x =
      500 +
      Math.cos(
        angle
      ) *
      radius;


    const y =
      500 +
      Math.sin(
        angle
      ) *
      radius;


    const dot =
      document.createElementNS(
        "http://www.w3.org/2000/svg",
        "circle"
      );


    /*
     * La densidad de partículas
     * varía ligeramente.
     */

    const opacity =
      0.22 +

      (
        (
          point.index %
          11
        ) /

        11
      ) *

      0.46;


    const size =
      0.55 +

      (
        point.index %
        5
      ) *

      0.12;


    dot.setAttribute(
      "cx",
      x.toFixed(
        2
      )
    );


    dot.setAttribute(
      "cy",
      y.toFixed(
        2
      )
    );


    dot.setAttribute(
      "r",
      size.toFixed(
        2
      )
    );


    dot.setAttribute(
      "fill",
      color
    );


    dot.setAttribute(
      "opacity",
      opacity.toFixed(
        2
      )
    );


    dot.setAttribute(
      "class",
      "temperature-data-point"
    );


    temperatureParticles.appendChild(
      dot
    );

  }

}


// ======================================================
// DRAW PEAKS
// ======================================================

function drawTemperaturePeaks() {

  if (
    !temperaturePeaks
  ) {

    return;

  }


  temperaturePeaks.innerHTML =
    "";


  if (
    temperatureLeaders
  ) {

    temperatureLeaders.innerHTML =
      "";

  }


  /*
   * Cada acontecimiento puede
   * producir una montaña exterior.
   */

  for (
    const event
    of temperatureEngine.events
  ) {

    const strength =
      temperatureClamp(
        Number(
          event.divergence
        ) /
        10
      );


    const baseRadius =
      temperatureEngine.baseRadius;


    /*
     * El punto álgido siempre
     * queda fuera de la superficie.
     */

    const peakRadius =
      baseRadius +

      strength *

      temperatureEngine.peakRadius;


    const x =
      500 +

      Math.cos(
        event.angle
      ) *

      peakRadius;


    const y =
      500 +

      Math.sin(
        event.angle
      ) *

      peakRadius;


    /*
     * PUNTO ÁLGIDO
     */

    const peak =
      document.createElementNS(
        "http://www.w3.org/2000/svg",
        "circle"
      );


    peak.setAttribute(
      "cx",
      x.toFixed(
        2
      )
    );


    peak.setAttribute(
      "cy",
      y.toFixed(
        2
      )
    );


    peak.setAttribute(
      "r",
      (
        2.0 +
        strength *
        5.5
      ).toFixed(
        2
      )
    );


    peak.setAttribute(
      "fill",
      "#111111"
    );


    peak.setAttribute(
      "class",
      "temperature-peak-point"
    );


    temperaturePeaks.appendChild(
      peak
    );


    /*
     * Pequeño halo alrededor del
     * punto máximo.
     */

    const halo =
      document.createElementNS(
        "http://www.w3.org/2000/svg",
        "circle"
      );


    halo.setAttribute(
      "cx",
      x.toFixed(
        2
      )
    );


    halo.setAttribute(
      "cy",
      y.toFixed(
        2
      )
    );


    halo.setAttribute(
      "r",
      (
        5 +
        strength *
        8
      ).toFixed(
        2
      )
    );


    halo.setAttribute(
      "fill",
      "none"
    );


    halo.setAttribute(
      "stroke",
      "rgba(20,20,20,0.20)"
    );


    halo.setAttribute(
      "stroke-width",
      "0.8"
    );


    temperaturePeaks.appendChild(
      halo
    );


    /*
     * La línea sale del pico hacia
     * su etiqueta.
     *
     * Nunca conecta partículas
     * entre sí.
     */

    if (
      temperatureLeaders
    ) {

      const labelRadius =
        peakRadius +

        90 +

        strength *
        70;


      const labelX =
        500 +

        Math.cos(
          event.angle
        ) *

        labelRadius;


      const labelY =
        500 +

        Math.sin(
          event.angle
        ) *

        labelRadius;


      const line =
        document.createElementNS(
          "http://www.w3.org/2000/svg",
          "line"
        );


      line.setAttribute(
        "x1",
        x.toFixed(
          2
        )
      );


      line.setAttribute(
        "y1",
        y.toFixed(
          2
        )
      );


      line.setAttribute(
        "x2",
        labelX.toFixed(
          2
        )
      );


      line.setAttribute(
        "y2",
        labelY.toFixed(
          2
        )
      );


      line.setAttribute(
        "class",
        "temperature-event-leader"
      );


      temperatureLeaders.appendChild(
        line
      );

    }

  }

}


// ======================================================
// NEWS LINK OPENING — DIRECT / GOOGLE RSS RESOLVER
// ======================================================

function isGoogleNewsLink(url = "") {
  try {
    return new URL(url).hostname.toLowerCase() === "news.google.com";
  } catch {
    return false;
  }
}

async function openEventNewsLink(event) {
  const rawUrl = String(event?.link || event?.url || "").trim();
  if (!rawUrl) return;

  if (!isGoogleNewsLink(rawUrl)) {
    window.open(rawUrl, "_blank", "noopener,noreferrer");
    return;
  }

  // Open synchronously so browsers do not block the tab while the local
  // backend resolves the Google News RSS redirect to the publisher.
  const popup = window.open("about:blank", "_blank");
  if (!popup) return;
  try { popup.opener = null; } catch {}

  try {
    popup.document.title = "Resolving news source…";
    popup.document.body.innerHTML = '<div style="background:#020a0f;color:#9beaf0;font:14px monospace;padding:24px">Resolving publisher link…</div>';
  } catch {}

  try {
    const params = new URLSearchParams({ url: rawUrl });
    if (event?.sourceUrl) params.set("sourceUrl", event.sourceUrl);
    const response = await fetch(`http://127.0.0.1:3001/resolve-news-link?${params.toString()}`);
    const data = await response.json();
    popup.location.replace(data?.url || event?.sourceUrl || rawUrl);
  } catch (error) {
    popup.location.replace(event?.sourceUrl || rawUrl);
  }
}


// V8.26 shared expandable PIN NEWS inspector for GLOBAL + TEMPERATURE.
function openPinNewsInspector(event, origin="PIN NEWS") {
  let box=document.querySelector("#pinNewsInspectorV826");
  if(!box){box=document.createElement("div");box.id="pinNewsInspectorV826";box.className="pin-news-inspector-v826";document.body.appendChild(box);}
  const assets=(event?.assets||[]).map(assetIdentityMarkup).join(' ')||'UNRESOLVED';const importance=newsImportance(event);const marketRows=newsMarketMarkup(event,marketState,globalResourcePayload?.resources||[]);
  box.style.setProperty("--news-importance",importance.color);
  box.innerHTML=`<button class="pin-news-close">×</button><small>${escapeHtml(origin)}</small><h2>${newsCountryFlag(event)} ${escapeHtml(event?.title||"EVENT")}</h2><dl><dt>IMPORTANCE</dt><dd style="color:${importance.color}">${importance.level} · ${Math.round(importance.score*100)}/100</dd><dt>SOURCE</dt><dd>${escapeHtml(event?.source||"RSS")}</dd><dt>LOCATION</dt><dd>${escapeHtml(event?.geography?.name||"GLOBAL")}</dd><dt>TIME</dt><dd>${event?.date?new Date(event.date).toLocaleString():"—"}</dd><dt>ASSETS</dt><dd>${assets}</dd><dt>DIVERGENCE</dt><dd>${Number(event?.divergence||0).toFixed(2)}</dd><dt>ECONOMIC WEIGHT</dt><dd>${Number(event?.economicWeight||0).toFixed(2)}</dd><dt>NEURAL PATH</dt><dd>${newsNeuralPath(event)}</dd></dl>${marketRows}<button class="pin-news-source">CONSULT SOURCE</button>`;
  box.querySelector('.pin-news-close').onclick=()=>box.remove();box.querySelector('.pin-news-source').onclick=()=>openEventNewsLink(event);
}
const pinNewsStyle=document.createElement('style');pinNewsStyle.textContent=`.pin-news-inspector-v826{position:fixed;right:22px;top:90px;z-index:10050;width:min(460px,42vw);max-height:70vh;overflow:auto;padding:18px;border:1px solid #39ff88;background:rgba(0,8,6,.97);color:#dfffee;font:13px Helvetica}.pin-news-inspector-v826 small{color:#39ff88;letter-spacing:.16em}.pin-news-inspector-v826 h2{font-size:16px!important}.pin-news-inspector-v826 dl{display:grid;grid-template-columns:130px 1fr;gap:8px}.pin-news-inspector-v826 dd{margin:0;color:#fff}.pin-news-close{float:right;background:none;border:1px solid #39ff88;color:#39ff88;font-size:20px}.pin-news-source{padding:8px;border:1px solid #39ff88;background:#02110b;color:#39ff88}`;document.head.appendChild(pinNewsStyle);

// ======================================================
// DRAW LABELS
// ======================================================

let temperatureLabelElements = [];


function drawTemperatureLabels() {

  if (
    !temperatureLabels
  ) {

    return;

  }


  temperatureLabels.innerHTML =
    "";


  temperatureLabelElements = [];


  /*
   * Las etiquetas se crean una sola vez
   * por actualización de datos.
   * Su posición NO se fija aquí: se
   * recalcula en cada frame siguiendo
   * la esfera 3D.
   */

  const visibleEvents =
    temperatureEngine.events
      .filter((event) => event.promoted !== false)
      .slice(0, 14);


  visibleEvents.forEach(
    (
      event,
      index
    ) => {

      const label =
        document.createElement(
          "div"
        );


      label.className =
        "temperature-event-label";


      label.dataset.eventIndex =
        String(
          index
        );


      const source =
        event.source ||
        "RSS";


      const title =
        event.title ||
        "DIVERGENCE EVENT";


      const geography =
        event.geography?.name ||
        "GLOBAL";


      const zone =
        event.zone ||
        "";


      const divergence =
        Number(
          event.divergence ||
          0
        );


      const economicWeight =
        Number(
          event.economicWeight ||
          0
        );


      const sourceCount =
        Number(
          event.sourceCount ||
          0
        );

      const importance = newsImportance(event);
      label.dataset.importance = importance.level.toLowerCase();
      label.style.setProperty("--news-importance", importance.color);


      label.innerHTML = `

        <div
          class="temperature-event-label-line"
        ></div>

        <div
          class="temperature-event-label-box"
        >

          <div
            class="temperature-event-label-source"
          >
            ${newsCountryFlag(event)} · ${importance.level} ${Math.round(importance.score * 100)} · ${escapeHtml(
              source
            )}
          </div>

          <div
            class="temperature-event-label-title"
          >
            ${escapeHtml(
              title
            )}
          </div>

          <div
            class="temperature-event-label-meta"
          >
            ${escapeHtml(
              geography
            )}
            ${zone
              ? ` · ${escapeHtml(zone)}`
              : ""}
          </div>

          <div
            class="temperature-event-label-meta"
          >
            <span class="temperature-critical-metric">DIVERGENCE ${divergence.toFixed(1)} / 10</span>
          </div>

          <div
            class="temperature-event-label-meta"
          >
            <span class="temperature-critical-metric">ECONOMIC WEIGHT ${economicWeight.toFixed(1)} / 10</span>
            ·
            <span class="temperature-critical-metric">${sourceCount} SRC</span>
          </div>

        </div>

      `;


      label.title="LEFT CLICK · EXPAND / RIGHT CLICK · OPEN SOURCE"; label.style.cursor="pointer";

      temperatureLabels.appendChild(
        label
      );


      temperatureLabelElements.push({

        element:
          label,

        event:
          event

      });


      label.addEventListener(
        "pointerdown",
        (eventObject) => {

          eventObject.stopPropagation();

        }
      );


      label.addEventListener(
        "pointerup",
        (eventObject) => {

          eventObject.stopPropagation();

        }
      );


      label.addEventListener(
        "click",
        (eventObject) => {

          eventObject.stopPropagation();

          const wasFocused =
            label.classList.contains(
              "is-focused"
            );

          temperatureLabelElements.forEach(
            (entry) => {

              entry.element.classList.remove(
                "is-focused"
              );

            }
          );

          if (
            !wasFocused
          ) {

            label.classList.add(
              "is-focused"
            );

          }

        }
      );

      label.addEventListener("contextmenu",(eventObject)=>{
        eventObject.preventDefault();eventObject.stopPropagation();openEventNewsLink(event);
      });

    }
  );

}


// ======================================================
// TEMPERATURE LABEL 3D POSITION
// ======================================================

const temperatureLabelWorld =
  new THREE.Vector3();

const temperatureLabelScreen =
  new THREE.Vector3();

const temperatureLabelNormal =
  new THREE.Vector3();

const temperatureLabelView =
  new THREE.Vector3();


function getTemperatureEventWorldPosition(
  event
) {

  const latitude =
    Number(
      event.geography?.lat ||
      0
    ) *
    Math.PI /
    180;


  const longitude =
    Number(
      event.geography?.lon ||
      0
    ) *
    Math.PI /
    180;


  const strength =
    temperatureClamp(
      Number(
        event.divergence ||
        0
      ) /
      10
    );


  /*
   * El anclaje de la etiqueta coincide con
   * la cima visual del pico 3D.
   * La altura está limitada para impedir que
   * el pico salga del encuadre.
   */

  const peakHeight =
    Math.min(
      1.24,
      0.325 +
      strength *
      0.985
    );


  let radius =
    temperature3DConfig.radius +
    peakHeight;

  if (temperature3DMode === "map") {
    const sourceScore = temperatureClamp(Number(event.weightedSourceScore || 0));
    const needleLength = 0.30 + strength * 1.18 + sourceScore * 0.36;
    radius = temperature3DConfig.radius + 0.07 + needleLength;
  }


  const cosLatitude =
    Math.cos(
      latitude
    );


  temperatureLabelWorld.set(

    Math.sin(
      longitude
    ) *
    cosLatitude *
    radius,

    Math.sin(
      latitude
    ) *
    radius,

    Math.cos(
      longitude
    ) *
    cosLatitude *
    radius

  );


  temperature3DGroup.localToWorld(
    temperatureLabelWorld
  );


  return temperatureLabelWorld;

}


function updateTemperatureLabels3D() {

  if (
    activeMainTab !==
      "temperature" ||
    !temperatureLabelElements.length
  ) {

    return;

  }


  const width =
    window.innerWidth;


  const height =
    window.innerHeight;


  temperatureLabelElements.forEach(
    (
      item
    ) => {

      const event =
        item.event;


      if (
        !event
      ) {

        item.element.style.display =
          "none";

        return;

      }


      const worldPosition =
        getTemperatureEventWorldPosition(
          event
        );


      temperatureLabelNormal
        .copy(
          worldPosition
        )
        .normalize();


      temperatureLabelView
        .copy(
          camera.position
        )
        .sub(
          worldPosition
        )
        .normalize();


      /*
       * Acontecimiento en la cara
       * posterior de la esfera:
       * desaparece, igual que una
       * etiqueta que sale de la cara
       * oculta de la hélice.
       */

      const frontFacing =
        temperatureLabelNormal.dot(
          temperatureLabelView
        ) >
        0.08;


      if (
        !frontFacing
      ) {

        item.element.style.opacity =
          "0";

        item.element.style.pointerEvents =
          "none";

        return;

      }


      temperatureLabelScreen
        .copy(
          worldPosition
        )
        .project(
          camera
        );


      if (
        !Number.isFinite(
          temperatureLabelScreen.x
        ) ||
        !Number.isFinite(
          temperatureLabelScreen.y
        ) ||
        temperatureLabelScreen.z <
          -1 ||
        temperatureLabelScreen.z >
          1
      ) {

        item.element.style.opacity =
          "0";

        return;

      }


      const x =
        (
          temperatureLabelScreen.x *
          0.5 +
          0.5
        ) *
        width;


      const y =
        (
          -temperatureLabelScreen.y *
          0.5 +
          0.5
        ) *
        height;


      const side =
        x >=
          width / 2
          ? "right"
          : "left";


      item.element.classList.toggle(
        "temperature-event-label-right",
        side ===
          "right"
      );


      item.element.classList.toggle(
        "temperature-event-label-left",
        side ===
          "left"
      );


      item.element.style.left =
        `${x}px`;


      item.element.style.top =
        `${y}px`;


      item.element.style.opacity =
        "1";


      /*
       * Una etiqueta que estuvo en la cara oculta
       * recibe pointer-events:none. Al volver al
       * frente debemos reactivarla para que el
       * click de ampliación funcione siempre.
       */
      item.element.style.pointerEvents =
        "auto";
      const newsOrigin=temperatureWorldMapPoint(Number(item.event.geography?.lat||0),Number(item.event.geography?.lon||0),temperature3DConfig.radius+.035);
      temperature3DGroup.localToWorld(newsOrigin);newsOrigin.project(camera);
      item.element.dataset.hoverTether="true";
      positionFloatingNews(item.element,{x:(newsOrigin.x*.5+.5)*width,y:(-newsOrigin.y*.5+.5)*height});

    }
  );

  /*
   * Anti-solapamiento sin romper el anclaje visual:
   * no desplazamos la etiqueta fuera de su pico. Si dos
   * tarjetas ocuparían el mismo espacio, se conserva la de
   * mayor divergencia y la otra se oculta hasta que la
   * rotación vuelva a separarlas.
   */
  ["left", "right"].forEach((side) => {
    const candidates = temperatureLabelElements
      .filter((entry) => {
        const element = entry.element;
        const isSide = element.classList.contains(`temperature-event-label-${side}`);
        return isSide && Number(element.style.opacity || 0) > 0.5;
      })
      .sort((a, b) => Number(b.event?.divergence || 0) - Number(a.event?.divergence || 0));

    const occupied = [];
    candidates.forEach((entry) => {
      const element = entry.element;
      const y = Number.parseFloat(element.style.top || "0");
      const focused = element.classList.contains("is-focused");
      const minGap = focused ? 156 : 104;
      const collision = !element.classList.contains("floating-news-pinned") && occupied.some((slot) => Math.abs(slot.y - y) < Math.max(slot.gap, minGap));
      if (collision) {
        element.style.opacity = "0";
        element.style.pointerEvents = "none";
      } else {
        occupied.push({ y, gap: minGap });
      }
    });
  });

}


// ======================================================
// REDRAW TEMPERATURE
// ======================================================

function redrawTemperature() {

  drawTemperatureParticles();

  drawTemperaturePeaks();

  drawTemperatureLabels();

}


// ======================================================
// TEMPERATURE UPDATE
// ======================================================

function updateTemperatureSurface(
  news = null
) {

  /*
   * Si recibimos noticias nuevas,
   * reconstruimos acontecimientos.
   */

  if (
    Array.isArray(
      news
    )
  ) {

    temperatureEngine.news =
      news.slice(
        0,
        500
      );

  }


  /*
   * Señal de mercado actual.
   */

  temperatureEngine.marketSignal =
    temperatureMarketSignal();


  /*
   * Señal Fed / SSR.
   */

  temperatureEngine.fedSSR =
    temperatureFedSSR();


  /*
   * Reconstruimos acontecimientos.
   */

  temperatureEngine.events =
    buildTemperatureEvents(
      temperatureEngine.news
    );


  /*
   * Divergencia media.
   */

  const averageDivergence =

    temperatureEngine.events.length

      ? temperatureEngine.events.reduce(

          (
            sum,
            event
          ) =>

            sum +

            Number(
              event.divergence ||
              0
            ),

          0

        )

        /

        temperatureEngine.events.length

      : 0;


  /*
   * Presión del mercado.
   */

  const marketPressure =

    Math.abs(
      temperatureEngine.marketSignal
    ) *

    10;


  /*
   * Presión institucional.
   */

  const fedPressure =

    Math.abs(
      temperatureEngine.fedSSR
    ) *

    10;


  /*
   * Temperatura global provisional.
   *
   * Divergencia      55%
   * Mercado          25%
   * Fed / SSR        20%
   */

  temperatureEngine.temperature =

    temperatureClamp(

        averageDivergence *
        0.55

      +

        marketPressure *
        0.25

      +

        fedPressure *
        0.20,

      0,

      10

    );

  organism.setTemperatureContext?.({temperature:temperatureEngine.temperature,state:temperatureEngine.temperature>=7.5?'CRITICAL':temperatureEngine.temperature>=5?'HOT':temperatureEngine.temperature>=2.5?'ACTIVE':'CALM',events:temperatureEngine.events.length});


  /*
   * Elementos HUD.
   */

  const number =
    document.querySelector(
      "#temperatureNumber"
    );


  const status =
    document.querySelector(
      "#temperatureStatus"
    );


  const events =
    document.querySelector(
      "#temperatureEvents"
    );


  const divergence =
    document.querySelector(
      "#temperatureDivergence"
    );


  const rss =
    document.querySelector(
      "#temperatureRSS"
    );


  const market =
    document.querySelector(
      "#temperatureMarket"
    );


  const reading =
    document.querySelector(
      "#temperatureReading"
    );


  if (
    number
  ) {

    number.textContent =
      temperatureEngine.temperature
        .toFixed(
          1
        );

  }


  if (
    events
  ) {

    events.textContent =
      String(
        temperatureEngine.events.length
      );

  }


  if (
    divergence
  ) {

    divergence.textContent =
      averageDivergence
        .toFixed(
          1
        );

  }


  if (
    rss
  ) {

    rss.textContent =
      String(
        temperatureEngine.news.length
      );

  }


  if (
    market
  ) {

    market.textContent =
      temperatureEngine.marketSignal
        .toFixed(
          2
        );

  }


  /*
   * Estado global.
   */

  let state =
    "CALM";


  if (
    temperatureEngine.temperature >=
    8
  ) {

    state =
      "EXTREME";

  }

  else if (
    temperatureEngine.temperature >=
    6
  ) {

    state =
      "HIGH";

  }

  else if (
    temperatureEngine.temperature >=
    4
  ) {

    state =
      "ACTIVE";

  }

  else if (
    temperatureEngine.temperature >=
    2
  ) {

    state =
      "ELEVATED";

  }


  if (
    status
  ) {

    status.textContent =
      `MARKET TEMPERATURE · ${state}`;

  }


  /*
   * Lectura principal.
   */

  if (
    reading
  ) {

    const strongest =
      temperatureEngine.events[0];


    if (
      strongest
    ) {

      reading.textContent =

        `${strongest.category.toUpperCase()} · ${strongest.geography?.name || "GLOBAL"} · DIVERGENCE ${Number(strongest.divergence || 0).toFixed(1)} · ECONOMIC WEIGHT ${Number(strongest.economicWeight || 0).toFixed(1)}`;

    }

    else {

      reading.textContent =
        "NO SIGNIFICANT DIVERGENCE EVENT";

    }

  }


  redrawTemperature();

  if (temperatureEnhancementsReady) {
    updateTemperatureWorldMapHeat();
    rebuildTemperatureNeedles();
  }

}


// ======================================================
// TEMPERATURE RESIZE
// ======================================================

function resizeTemperatureSurface() {

  redrawTemperature();

}


window.addEventListener(
  "resize",
  resizeTemperatureSurface
);


// ======================================================
// INITIAL TEMPERATURE SURFACE
// ======================================================

updateTemperatureSurface(
  []
);

// ======================================================
// NAVIGATION STYLE
// ======================================================

const mainTabsStyle =
  document.createElement("style");


mainTabsStyle.textContent = `

/* ====================================================
   MAIN TABS
   ==================================================== */

.main-tabs {

  position:
    fixed;

  top:
    20px;

  left:
    240px;

  right:
    18px;

  transform:
    none;

  display:
    flex;

  gap:
    4px;

  padding:
    4px;

  background:
    rgba(
      3,
      12,
      19,
      0.92
    );

  border:
    1px solid
    rgba(
      0,
      229,
      255,
      0.22
    );

  z-index:
    10003;

  backdrop-filter:
    blur(5px);

  max-width:calc(100vw - 36px);
  overflow-x:auto;

}


.main-tab {

  padding:
    7px 11px;

  white-space:
    nowrap;

  border:
    1px solid
    transparent;

  background:
    transparent;

  color:
    rgba(
      216,
      250,
      255,
      0.48
    );

  font-family:
    Arial,
    sans-serif;

  font-size:
    9px;

  letter-spacing:
    1.5px;

  cursor:
    pointer;

}


.main-tab.active {

  color:
    #00e5ff;

  border-color:
    rgba(
      0,
      229,
      255,
      0.35
    );

  background:
    rgba(
      0,
      229,
      255,
      0.06
    );

}


.main-tab:hover {

  color:
    #d8faff;

}

.main-tab:focus-visible,button:focus-visible,input:focus-visible,a:focus-visible {
  outline:2px solid #ffe45c;
  outline-offset:2px;
}


/* ====================================================
   TEMPERATURE PANEL
   ==================================================== */

.temperature-panel {

  position:
    fixed;

  inset:
    0;

  display:
    none;

  align-items:
    center;

  justify-content:
    center;

  width:
    100vw;

  height:
    100vh;

  margin:
    0;

  padding:
    0;

  background:
    transparent;

  pointer-events:
    none;

  overflow:
    hidden;

  z-index:
    8500;

}


/* ====================================================
   TEMPERATURE FRAME
   ==================================================== */

.temperature-frame {

  position:
    fixed;

  inset:
    0;

  width:
    100vw;

  height:
    100vh;

  margin:
    0;

  padding:
    0;

  background:
    transparent;

  border:
    0;

  box-shadow:
    none;

  overflow:
    visible;

}


/* ====================================================
   TEMPERATURE STAGE
   ==================================================== */

.temperature-stage {

  position:
    fixed;

  inset:
    0;

  width:
    100vw;

  height:
    100vh;

  display:
    flex;

  align-items:
    center;

  justify-content:
    center;

  overflow:
    visible;

}


/* ====================================================
   TEMPERATURE GLOBE
   ==================================================== */

.temperature-globe {

  display:
    none;

  position:
    absolute;

  left:
    50%;

  top:
    50%;

  width:
    10cm;

  height:
    10cm;

  transform:
    translate(
      -50%,
      -50%
    );

  overflow:
    visible;

}


/* ====================================================
   TEMPERATURE SURFACE
   ==================================================== */

.temperature-surface {

  position:
    absolute;

  left:
    50%;

  top:
    50%;

  width:
    10cm;

  height:
    10cm;

  transform:
    translate(
      -50%,
      -50%
    );

  display:
    block;

  margin:
    0;

  padding:
    0;

  overflow:
    visible;

  background:
    transparent;

  border:
    0;

  outline:
    none;

  box-shadow:
    none;

  pointer-events:
    auto;

  cursor:
    crosshair;

}


/* ====================================================
   TEMPERATURE PARTICLES
   ==================================================== */

#temperatureParticles {

  overflow:
    visible;

}


.temperature-data-point {

  vector-effect:
    non-scaling-stroke;

  shape-rendering:
    geometricPrecision;

}


/* ====================================================
   TEMPERATURE PEAKS
   ==================================================== */

#temperaturePeaks {

  overflow:
    visible;

}


.temperature-peak-point {

  vector-effect:
    non-scaling-stroke;

}


.temperature-event-leader {

  display:
    none;

}


/* ====================================================
   TEMPERATURE LABELS
   ==================================================== */

.temperature-labels {

  position:
    fixed;

  inset:
    0;

  width:
    100vw;

  height:
    100vh;

  overflow:
    visible;

  pointer-events:
    none;

  z-index:
    20;

}


.temperature-event-label {

  position:
    absolute;

  display:
    flex;

  align-items:
    center;

  width:
    275px;

  height:
    auto;

  opacity:
    0;

  transition:
    opacity 0.16s ease;

  pointer-events:
    auto;

  cursor:
    pointer;

  font-family:
    Arial,
    sans-serif;

  transition:
    opacity 0.16s ease,
    filter 0.18s ease;

}


.temperature-event-label-right {

  flex-direction:
    row;

  transform:
    translate(
      0,
      -50%
    );

}


.temperature-event-label-left {

  flex-direction:
    row-reverse;

  transform:
    translate(
      -100%,
      -50%
    );

}


.temperature-event-label-line {

  flex:
    0 0 92px;

  width:
    92px;

  height:
    1px;

  background:
    var(--news-importance, #35ff88);

  opacity:
    0.8;

  position:
    relative;

}


.temperature-event-label-line::after {

  content:
    "";

  position:
    absolute;

  width:
    7px;

  height:
    7px;

  top:
    -3px;

  border-radius:
    50%;

  background:
    var(--news-importance, #35ff88);

  box-shadow:
    0 0 8px
    rgba(
      53,
      255,
      136,
      0.8
    );

}


.temperature-event-label-right
.temperature-event-label-line::after {

  left:
    -3px;

}


.temperature-event-label-left
.temperature-event-label-line::after {

  right:
    -3px;

}


.temperature-event-label-box {

  min-width:
    175px;

  max-width:
    175px;

  padding:
    8px 11px;

  background:
    rgba(
      0,
      10,
      20,
      0.88
    );

  border:
    1px solid
    rgba(
      53,
      255,
      136,
      0.42
    );

  box-shadow:
    0 0 14px
    rgba(
      53,
      255,
      136,
      0.10
    );

  backdrop-filter:
    blur(4px);

  color:
    #d8faff;

  transform-origin:
    center left;

  transition:
    transform 0.18s ease,
    min-width 0.18s ease,
    max-width 0.18s ease,
    box-shadow 0.18s ease,
    background 0.18s ease;

}


.temperature-event-label-left
.temperature-event-label-box {

  transform-origin:
    center right;

}


.temperature-event-label.is-focused {

  z-index:
    80;

}


.temperature-event-label.is-focused
.temperature-event-label-box {

  min-width:
    330px;

  max-width:
    330px;

  transform:
    scale(1.12);

  background:
    rgba(0, 10, 20, 0.97);

  box-shadow:
    0 0 28px rgba(0, 229, 255, 0.22);

}


.temperature-event-label.is-focused
.temperature-event-label-title {

  font-size:
    12px;

  line-height:
    1.45;

}


.temperature-event-label-source {

  color:
    var(--news-importance, #35ff88);

  font-size:
    8px;

  font-weight:
    700;

  letter-spacing:
    1.4px;

}


.temperature-event-label-title {

  margin-top:
    5px;

  color:
    #d8faff;

  font-size:
    8px;

  line-height:
    1.35;

}


.temperature-event-label-meta {

  margin-top:
    4px;

  color:
    rgba(
      216,
      250,
      255,
      0.56
    );

  font-size:
    7px;

  line-height:
    1.35;

  letter-spacing:
    0.4px;

}


.temperature-critical-metric {
  color: #ff3131;
  font-weight: 800;
  text-shadow: 0 0 8px rgba(255,49,49,0.32);
}

/* ====================================================
   OCULTAR HUD DE TEMPERATURE
   ==================================================== */

.temperature-title,
.temperature-status,
.temperature-center,
.temperature-metrics,
.temperature-reading {

  display:
    none !important;

}


/* ====================================================
   RESPONSIVE
   ==================================================== */

@media (
  max-width: 900px
) {

  .temperature-globe,
  .temperature-surface {

    width:
      8cm;

    height:
      8cm;

  }

}


@media (
  max-width: 600px
) {

  .temperature-globe,
  .temperature-surface {

    width:
      6.5cm;

    height:
      6.5cm;

  }

}

`;


document.head.appendChild(
  mainTabsStyle
);


// ======================================================
// TEMPERATURE 3D SPHERE
// ======================================================

const temperature3DGroup =
  new THREE.Group();

temperature3DGroup.name =
  "TEMPERATURE_3D_SPHERE";

temperature3DGroup.visible =
  false;

scene.add(
  temperature3DGroup
);


// ======================================================
// TEMPERATURE 3D CONFIG
// ======================================================

const temperature3DConfig = {

  radius:
    6.0,

  particleCount:
    4200,

  particleSize:
    0.14,

  rotationSpeed:
    0.0007

};


// ======================================================
// TEMPERATURE 3D PARTICLES
// ======================================================

const temperature3DPositions =
  new Float32Array(
    temperature3DConfig.particleCount * 3
  );

const temperature3DColors =
  new Float32Array(
    temperature3DConfig.particleCount * 3
  );

const temperature3DDirections =
  [];

const temperature3DGoldenAngle =
  Math.PI *
  (
    3 -
    Math.sqrt(5)
  );


for (
  let i = 0;
  i < temperature3DConfig.particleCount;
  i++
) {

  const y =
    1 -
    (
      (
        i +
        0.5
      ) /
      temperature3DConfig.particleCount
    ) *
    2;


  const radial =
    Math.sqrt(
      Math.max(
        0,
        1 -
        y * y
      )
    );


  const theta =
    i *
    temperature3DGoldenAngle;


  const x =
    Math.cos(
      theta
    ) *
    radial;


  const z =
    Math.sin(
      theta
    ) *
    radial;


  const direction =
    new THREE.Vector3(
      x,
      y,
      z
    ).normalize();


  temperature3DDirections.push(
    direction
  );


  const offset =
    i *
    3;


  temperature3DPositions[
    offset
  ] =
    direction.x *
    temperature3DConfig.radius;


  temperature3DPositions[
    offset +
    1
  ] =
    direction.y *
    temperature3DConfig.radius;


  temperature3DPositions[
    offset +
    2
  ] =
    direction.z *
    temperature3DConfig.radius;


  temperature3DColors[
    offset
  ] =
    0.10;


  temperature3DColors[
    offset +
    1
  ] =
    0.72;


  temperature3DColors[
    offset +
    2
  ] =
    1.00;

}


const temperature3DGeometry =
  new THREE.BufferGeometry();


temperature3DGeometry.setAttribute(
  "position",
  new THREE.BufferAttribute(
    temperature3DPositions,
    3
  )
);


temperature3DGeometry.setAttribute(
  "color",
  new THREE.BufferAttribute(
    temperature3DColors,
    3
  )
);


const temperature3DMaterial =
  new THREE.PointsMaterial({

    size:
      temperature3DConfig.particleSize,

    sizeAttenuation:
      true,

    transparent:
      true,

    opacity:
      0.92,

    vertexColors:
      true,

    depthWrite:
      false

  });


const temperature3DPoints =
  new THREE.Points(
    temperature3DGeometry,
    temperature3DMaterial
  );


temperature3DPoints.frustumCulled =
  false;


temperature3DGroup.add(
  temperature3DPoints
);


// ======================================================
// TEMPERATURE WORLD MAP VARIANT — NATURAL EARTH POINT GLOBE
// ======================================================

const temperatureWorldMapGroup = new THREE.Group();
temperatureWorldMapGroup.name = "TEMPERATURE_WORLD_MAP";
temperatureWorldMapGroup.visible = false;
temperature3DGroup.add(temperatureWorldMapGroup);

// BEE TEMPERATURE — hexagonal capital accumulation layer.
// Uses the same geographic source points; visual mass is a reversible overlay.
const temperatureBeeHexGroup = new THREE.Group();
temperatureBeeHexGroup.name = "TEMPERATURE_BEE_HEX_CAPITAL";
temperatureBeeHexGroup.visible = false;
temperature3DGroup.add(temperatureBeeHexGroup);
const beeHexGeometry = new THREE.CircleGeometry(0.052, 16);
const beeHexMaterial = new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.88,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true});
const beeHexPoints = Array.from({length:700},(_,i)=>{const y=1-2*(i+.5)/700,r=Math.sqrt(Math.max(0,1-y*y)),a=i*Math.PI*(3-Math.sqrt(5));return[Math.asin(y)*180/Math.PI,Math.atan2(Math.cos(a)*r,Math.sin(a)*r)*180/Math.PI]});
const beeHexMesh = new THREE.InstancedMesh(beeHexGeometry, beeHexMaterial, beeHexPoints.length);
const beeDummy = new THREE.Object3D();
const beeCapitalColor = new THREE.Color();
beeHexPoints.forEach(([lat,lon],i)=>{const p=temperatureWorldMapPoint(lat,lon,temperature3DConfig.radius+.075);beeDummy.position.copy(p);beeDummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),p.clone().normalize());beeDummy.scale.setScalar(.65);beeDummy.updateMatrix();beeHexMesh.setMatrixAt(i,beeDummy.matrix);beeHexMesh.setColorAt(i,new THREE.Color(0x167da0))});
beeHexMesh.instanceMatrix.needsUpdate=true;beeHexMesh.instanceColor.needsUpdate=true;temperatureBeeHexGroup.add(beeHexMesh);
beeHexMesh.visible=false;
const beeCapitalLinks=[];for(let i=0;i<beeHexPoints.length;i+=3){const a=temperatureWorldMapPoint(...beeHexPoints[i],temperature3DConfig.radius+.02),b=temperatureWorldMapPoint(...beeHexPoints[(i+8)%beeHexPoints.length],temperature3DConfig.radius+.02);beeCapitalLinks.push(a.x,a.y,a.z,b.x,b.y,b.z)}
const beeCapitalLinkGeometry=new THREE.BufferGeometry();beeCapitalLinkGeometry.setAttribute('position',new THREE.Float32BufferAttribute(beeCapitalLinks,3));
const beeCapitalLinkMaterial=new THREE.LineBasicMaterial({color:0x21b8c7,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
const beeCapitalLinkLines=new THREE.LineSegments(beeCapitalLinkGeometry,beeCapitalLinkMaterial);beeCapitalLinkLines.visible=false;temperatureBeeHexGroup.add(beeCapitalLinkLines);
const beeCapitalReferenceGroup=new THREE.Group();beeCapitalReferenceGroup.name='BEE_CAPITAL_REFERENCE_RIBBONS';temperatureBeeHexGroup.add(beeCapitalReferenceGroup);
const beeCapitalRibbonGeometry=new THREE.BufferGeometry(),beeCapitalRibbonMaterial=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.78,depthWrite:false,blending:THREE.AdditiveBlending});
const beeCapitalRibbonLines=new THREE.LineSegments(beeCapitalRibbonGeometry,beeCapitalRibbonMaterial);beeCapitalReferenceGroup.add(beeCapitalRibbonLines);
const beeCapitalGhostMaterial=new THREE.LineBasicMaterial({color:0x2378bc,transparent:true,opacity:.20,depthWrite:false,blending:THREE.AdditiveBlending});
const beeCapitalGhostLines=new THREE.LineSegments(new THREE.BufferGeometry(),beeCapitalGhostMaterial);beeCapitalReferenceGroup.add(beeCapitalGhostLines);
const beeCapitalSparkGeometry=new THREE.BufferGeometry(),beeCapitalSparkMaterial=new THREE.PointsMaterial({color:0xa9ffff,size:.055,sizeAttenuation:true,transparent:true,opacity:.76,depthWrite:false,blending:THREE.AdditiveBlending});
const beeCapitalSparks=new THREE.Points(beeCapitalSparkGeometry,beeCapitalSparkMaterial);beeCapitalReferenceGroup.add(beeCapitalSparks);
const beeCapitalRibbonLayers=24,beeCapitalRibbonSteps=72;
let beeCapitalHeatState={resourcePressure:0,concentration:0,assets:[],regions:[]};
function beeCapitalRibbonPoint(layer,index,time,ghost=false){const latitude=-Math.PI/2+index/(beeCapitalRibbonSteps-1)*Math.PI,baseLongitude=layer/beeCapitalRibbonLayers*Math.PI*2,phase=time*.32,flow=Math.sin(latitude*2+phase)*.16,longitude=baseLongitude+flow,radius=5.15+Math.sin(latitude*3+phase)*.10+Math.sin(phase*.7)*.055+(ghost?.055:0),ring=Math.cos(latitude)*radius;return new THREE.Vector3(Math.cos(longitude)*ring,Math.sin(latitude)*radius,Math.sin(longitude)*ring)}
function beeCapitalGradientColor(value){const t=temperatureClamp(value),stops=[[0x173f87,0],[0x27d9ff,.22],[0x35ff88,.48],[0xffe45c,.68],[0xff8a24,.84],[0xff315f,1]],upper=stops.findIndex(([,at])=>at>=t),hi=Math.max(1,upper<0?stops.length-1:upper),lo=hi-1,k=(t-stops[lo][1])/Math.max(.001,stops[hi][1]-stops[lo][1]);return new THREE.Color(stops[lo][0]).lerp(new THREE.Color(stops[hi][0]),k)}
function beeCapitalLocalHeat(layer,index){const state=beeCapitalHeatState||{},longitude=layer/beeCapitalRibbonLayers*Math.PI*2,latitude=index/(beeCapitalRibbonSteps-1),assets=state.assets||[],invested=Math.max(.0001,Number(state.invested||0)),assetHeat=assets.slice(0,8).reduce((heat,item,assetIndex)=>{const share=Number(item.capital||0)/invested,center=assetIndex/Math.max(1,Math.min(8,assets.length))*Math.PI*2,distance=Math.atan2(Math.sin(longitude-center),Math.cos(longitude-center)),latEnvelope=.45+.55*Math.sin(latitude*Math.PI);return Math.max(heat,share*Math.pow(Math.max(0,Math.cos(distance)),6)*latEnvelope)},0),region=(state.regions||[])[layer%Math.max(1,(state.regions||[]).length)]||{},resourceHeat=1-temperatureClamp(Number(region.energy??1));return temperatureClamp(Number(state.resourcePressure||0)*.20+Number(state.concentration||0)*.18+assetHeat*.72+resourceHeat*.28)}
function updateBeeCapitalReference(time=0){const main=[],colors=[],ghost=[],sparks=[];for(let layer=0;layer<beeCapitalRibbonLayers;layer++){for(let i=0;i<beeCapitalRibbonSteps-1;i++){const a=beeCapitalRibbonPoint(layer,i,time),b=beeCapitalRibbonPoint(layer,i+1,time),heatA=beeCapitalLocalHeat(layer,i),heatB=beeCapitalLocalHeat(layer,i+1),colorA=beeCapitalGradientColor(heatA),colorB=beeCapitalGradientColor(heatB);main.push(a.x,a.y,a.z,b.x,b.y,b.z);colors.push(colorA.r,colorA.g,colorA.b,colorB.r,colorB.g,colorB.b);if(i%6===0)sparks.push(a.x,a.y,a.z);if(i%6===0){const c=beeCapitalRibbonPoint((layer+1)%beeCapitalRibbonLayers,i,time),colorC=beeCapitalGradientColor(beeCapitalLocalHeat((layer+1)%beeCapitalRibbonLayers,i));main.push(a.x,a.y,a.z,c.x,c.y,c.z);colors.push(colorA.r,colorA.g,colorA.b,colorC.r,colorC.g,colorC.b)}}}for(let layer=0;layer<beeCapitalRibbonLayers;layer+=2)for(let i=0;i<beeCapitalRibbonSteps-1;i+=2){const a=beeCapitalRibbonPoint(layer,i,time,true),b=beeCapitalRibbonPoint(layer,i+1,time,true);ghost.push(a.x,a.y,a.z,b.x,b.y,b.z)}beeCapitalRibbonGeometry.setAttribute('position',new THREE.Float32BufferAttribute(main,3));beeCapitalRibbonGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));beeCapitalGhostLines.geometry.setAttribute('position',new THREE.Float32BufferAttribute(ghost,3));beeCapitalSparkGeometry.setAttribute('position',new THREE.Float32BufferAttribute(sparks,3));beeCapitalRibbonGeometry.computeBoundingSphere();beeCapitalGhostLines.geometry.computeBoundingSphere();beeCapitalSparkGeometry.computeBoundingSphere()}
updateBeeCapitalReference(0);
const beeCapitalPinsGroup=new THREE.Group();temperatureBeeHexGroup.add(beeCapitalPinsGroup);
let beeCapitalLastUpdate=0,beeCapitalMorphLast=0,beeCapitalPressure=0;
const beeCapitalHubs={SPY:[37.24,-99.31,'🇺🇸'],QQQ:[40.71,-74.0,'🇺🇸'],VIX:[41.88,-87.63,'🇺🇸'],IBEX:[40.42,-3.7,'🇪🇸'],FTSE:[51.51,-.13,'🇬🇧'],DAX:[50.11,8.68,'🇩🇪'],CAC:[48.86,2.35,'🇫🇷'],EUROSTOXX:[50.11,8.68,'🇪🇺'],GLD:[46.2,6.14,'🇨🇭'],TLT:[40.71,-74,'🇺🇸'],BTC:[1.35,103.82,'🌐']};
const beeCapitalHud=document.createElement('div');beeCapitalHud.className='bee-capital-hud';beeCapitalHud.hidden=true;document.body.appendChild(beeCapitalHud);

function updateBeeCapitalHeat(force=false){return updateGlobalResourceMap(force)}


function temperatureWorldMapPoint(latitudeDegrees, longitudeDegrees, radius = temperature3DConfig.radius + 0.055) {
  const latitude = latitudeDegrees * Math.PI / 180;
  const longitude = longitudeDegrees * Math.PI / 180;
  const cosLatitude = Math.cos(latitude);
  return new THREE.Vector3(
    Math.sin(longitude) * cosLatitude * radius,
    Math.sin(latitude) * radius,
    Math.cos(longitude) * cosLatitude * radius
  );
}

// A faint complete point sphere gives the map the same data-sphere language
// as SIGNAL without turning the continents into solid volumes.
const temperatureMapScaffoldPositions = [];
const temperatureMapScaffoldCount = 3300;
const temperatureGoldenAngle = Math.PI * (3 - Math.sqrt(5));
for (let i = 0; i < temperatureMapScaffoldCount; i++) {
  const y = 1 - (i / (temperatureMapScaffoldCount - 1)) * 2;
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = temperatureGoldenAngle * i;
  const radius = temperature3DConfig.radius - 0.015;
  temperatureMapScaffoldPositions.push(
    Math.cos(theta) * r * radius,
    y * radius,
    Math.sin(theta) * r * radius
  );
}
const temperatureMapScaffoldGeometry = new THREE.BufferGeometry();
temperatureMapScaffoldGeometry.setAttribute(
  "position",
  new THREE.Float32BufferAttribute(temperatureMapScaffoldPositions, 3)
);
const temperatureMapScaffoldMaterial = new THREE.PointsMaterial({
  size: 0.038,
  sizeAttenuation: true,
  transparent: true,
  opacity: 0.17,
  color: 0x168a5b,
  depthWrite: false
});
const temperatureMapScaffold = new THREE.Points(
  temperatureMapScaffoldGeometry,
  temperatureMapScaffoldMaterial
);
temperatureMapScaffold.frustumCulled = false;
temperatureWorldMapGroup.add(temperatureMapScaffold);

function buildTemperatureMapPointGeometry(points, radiusOffset) {
  const positions = new Float32Array(points.length * 3);
  const colors = new Float32Array(points.length * 3);
  points.forEach(([lat, lon], index) => {
    const p = temperatureWorldMapPoint(lat, lon, temperature3DConfig.radius + radiusOffset);
    positions[index * 3] = p.x;
    positions[index * 3 + 1] = p.y;
    positions[index * 3 + 2] = p.z;
    colors[index * 3] = 0.12;
    colors[index * 3 + 1] = 0.82;
    colors[index * 3 + 2] = 0.42;
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

const temperatureWorldLandGeometry = buildTemperatureMapPointGeometry(WORLD_LAND_POINTS, 0.038);
const temperatureWorldCoastGeometry = buildTemperatureMapPointGeometry(WORLD_COAST_POINTS, 0.068);

const temperatureWorldLandMaterial = new THREE.PointsMaterial({
  size: 0.082,
  sizeAttenuation: true,
  transparent: true,
  opacity: 0.86,
  vertexColors: true,
  depthWrite: false
});
const temperatureWorldCoastMaterial = new THREE.PointsMaterial({
  size: 0.052,
  sizeAttenuation: true,
  transparent: true,
  opacity: 0.92,
  vertexColors: true,
  depthWrite: false
});

const temperatureWorldLandPoints = new THREE.Points(temperatureWorldLandGeometry, temperatureWorldLandMaterial);
const temperatureWorldCoastPoints = new THREE.Points(temperatureWorldCoastGeometry, temperatureWorldCoastMaterial);
temperatureWorldLandPoints.frustumCulled = false;
temperatureWorldCoastPoints.frustumCulled = false;
temperatureWorldMapGroup.add(temperatureWorldLandPoints, temperatureWorldCoastPoints);

// GLOBAL RESOURCE MAP — an independent copy of WORLD MAP geometry and UI infrastructure.
const globalResourceMapGroup=new THREE.Group();globalResourceMapGroup.name='GLOBAL_RESOURCE_WORLD_MAP';temperatureBeeHexGroup.add(globalResourceMapGroup);
beeCapitalReferenceGroup.visible=false;beeCapitalPinsGroup.visible=false;
const globalResourceScaffold=new THREE.Points(temperatureMapScaffoldGeometry.clone(),temperatureMapScaffoldMaterial.clone());globalResourceScaffold.material.color.set(0x176f88);globalResourceScaffold.material.opacity=.20;globalResourceMapGroup.add(globalResourceScaffold);
const globalResourceLandGeometry=temperatureWorldLandGeometry.clone(),globalResourceCoastGeometry=temperatureWorldCoastGeometry.clone();
const globalResourceLandMaterial=temperatureWorldLandMaterial.clone(),globalResourceCoastMaterial=temperatureWorldCoastMaterial.clone();
const globalResourceLandPoints=new THREE.Points(globalResourceLandGeometry,globalResourceLandMaterial),globalResourceCoastPoints=new THREE.Points(globalResourceCoastGeometry,globalResourceCoastMaterial);globalResourceLandPoints.frustumCulled=false;globalResourceCoastPoints.frustumCulled=false;globalResourceMapGroup.add(globalResourceLandPoints,globalResourceCoastPoints);
const globalResourcePinsGroup=new THREE.Group();globalResourceMapGroup.add(globalResourcePinsGroup);
const globalResourceCaptions=document.createElement('div');globalResourceCaptions.className='temperature-needle-captions global-resource-captions';globalResourceCaptions.hidden=true;document.body.appendChild(globalResourceCaptions);
let globalResourceEntries=[],globalResourcePayload={provider:'YAHOO_FINANCE',resources:[]},globalResourceRequestAt=0,globalResourceRequestInFlight=false;
const RESOURCE_SYMBOL={ENERGY:'⚡',METALS:'◆',INDUSTRIAL:'⚙',FOOD:'◈',BATTERY:'▣',TECH:'⌬',WATER:'◉',FORESTRY:'♧'};
function resourceFlag(code=''){const value=String(code).toUpperCase();return /^[A-Z]{2}$/.test(value)?String.fromCodePoint(...[...value].map(char=>127397+char.charCodeAt(0))):'🌐'}
function globalResourceHeat(lat,lon){let heat=0;for(const item of globalResourcePayload.resources||[]){const lat1=lat*Math.PI/180,lon1=lon*Math.PI/180,lat2=Number(item.lat||0)*Math.PI/180,lon2=Number(item.lon||0)*Math.PI/180,cosine=Math.sin(lat1)*Math.sin(lat2)+Math.cos(lat1)*Math.cos(lat2)*Math.cos(lon1-lon2),angle=Math.acos(THREE.MathUtils.clamp(cosine,-1,1)),strength=temperatureClamp(Math.abs(Number(item.change||0))/6+Number(item.concentration||0)*3.2);heat=Math.max(heat,strength*Math.exp(-Math.pow(angle/.34,2)))}return temperatureClamp(heat)}
function paintGlobalResourceMap(){const paint=(geometry,points,boost=0)=>{const colors=geometry.attributes.color.array;points.forEach(([lat,lon],index)=>{temperatureHeatColor(temperatureClamp(globalResourceHeat(lat,lon)+boost),lat,lon,temperatureHeatScratch);colors[index*3]=temperatureHeatScratch.r;colors[index*3+1]=temperatureHeatScratch.g;colors[index*3+2]=temperatureHeatScratch.b});geometry.attributes.color.needsUpdate=true};paint(globalResourceLandGeometry,WORLD_LAND_POINTS);paint(globalResourceCoastGeometry,WORLD_COAST_POINTS,.04)}
function clearGlobalResourcePins(){while(globalResourcePinsGroup.children.length){const child=globalResourcePinsGroup.children.pop();child.geometry?.dispose?.();child.material?.dispose?.()}globalResourceCaptions.innerHTML='';globalResourceEntries=[]}
function openGlobalResourceMarketWindow(item={}){const payload=globalResourcePayload||{},symbol=String(item.symbol||item.name||'RESOURCE'),event={title:`${item.name||symbol} · MARKET RESOURCE EVENT`,source:`${payload.provider||'YAHOO_FINANCE'} / ${item.exchange||'MARKET'}`,date:payload.fetchedAt||Date.now(),assets:[symbol],divergence:Math.abs(Number(item.change||0)),economicWeight:Number(item.concentration||0),weightedSourceScore:Math.min(1,Number(item.concentration||0)+Math.abs(Number(item.change||0))/10),geography:{name:item.country||'GLOBAL MARKET',countryCode:item.country||'',lat:Number(item.lat||0),lon:Number(item.lon||0)},link:item.url||`https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`,marketData:{price:Number(item.price||0),change:Number(item.change||0),capitalFlow:Number(item.capitalFlow||0),concentration:Number(item.concentration||0),category:item.category||'RESOURCE'}};openPinNewsInspector(event,'GLOBAL RESOURCES · MARKET EVENT')}function rebuildGlobalResourcePins(){clearGlobalResourcePins();globalResourceScaffold.visible=true;globalResourceLandPoints.visible=true;globalResourceCoastPoints.visible=true;const resources=(globalResourcePayload.resources||[]).slice(0,25),maxConcentration=Math.max(.001,...resources.map(item=>Number(item.concentration||0)));resources.forEach((item,index)=>{const strength=temperatureClamp(Number(item.concentration||0)/maxConcentration*.65+Math.abs(Number(item.change||0))/8),start=temperatureWorldMapPoint(item.lat,item.lon,temperature3DConfig.radius+.08),end=temperatureWorldMapPoint(item.lat,item.lon,temperature3DConfig.radius+.34+strength*.9),color=beeCapitalGradientColor(strength),line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([start,end]),new THREE.LineBasicMaterial({color,transparent:true,opacity:.88,depthWrite:false}));line.visible=false;globalResourcePinsGroup.add(line);const marker=new THREE.Mesh(new THREE.RingGeometry(.045+strength*.035,.075+strength*.06,6),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false}));marker.position.copy(end);marker.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),end.clone().normalize());globalResourcePinsGroup.add(marker);const caption=document.createElement('button');caption.type='button';caption.className='temperature-needle-caption global-resource-caption';caption.style.setProperty('--news-importance',`#${color.getHexString()}`);caption.innerHTML=`<b class="resource-decal">${RESOURCE_SYMBOL[item.category]||'◇'} ${item.icon}</b><strong>${resourceFlag(item.country)}</strong><span>${escapeHtml(item.name)} · ${Number(item.change||0)>=0?'+':''}${Number(item.change||0).toFixed(2)}% · ${(Number(item.concentration||0)*100).toFixed(1)}%</span>`;caption.title=`${item.name} · ${item.symbol} · ${item.exchange||'YAHOO FINANCE'} · CLICK TO OPEN MARKET WINDOW`;caption.addEventListener('click',event=>{event.stopPropagation();openGlobalResourceMarketWindow(item)});globalResourceCaptions.appendChild(caption);caption.addEventListener("pointerenter",()=>{line.visible=true});caption.addEventListener("pointerleave",()=>{line.visible=false});globalResourceEntries.push({element:caption,line,point:end,item,index,marker})})}
function updateGlobalResourceCaptions3D(){if(activeMainTab!=='temperature'||temperature3DMode!=='beehex')return;const width=innerWidth,height=innerHeight,center=temperature3DGroup.getWorldPosition(new THREE.Vector3()),cameraDirection=new THREE.Vector3();camera.getWorldDirection(cameraDirection);for(const entry of globalResourceEntries){const world=entry.point.clone();temperature3DGroup.localToWorld(world);const normal=world.clone().sub(center).normalize(),projected=world.clone().project(camera),visible=normal.dot(cameraDirection.clone().multiplyScalar(-1))>-.2&&projected.z>-1&&projected.z<1;entry.element.style.display=visible?'flex':'none';if(!visible)continue;entry.element.style.left=`${(projected.x*.5+.5)*width}px`;entry.element.style.top=`${(-projected.y*.5+.5)*height}px`;entry.element.style.transform='translate(10px,-50%)'}}
function renderGlobalResourceHud(){const data=globalResourcePayload,resources=data.resources||[],totalFlow=resources.reduce((sum,item)=>sum+Number(item.capitalFlow||0),0),age=data.fetchedAt?Math.max(0,Date.now()-data.fetchedAt):null,state=data.stale?'STALE':data.cached?'CACHED':'LIVE',cards=resources.slice(0,12).map(item=>`<span style="--capital-heat:${Math.round(Number(item.concentration||0)*100)}%"><b>${RESOURCE_SYMBOL[item.category]||'◇'} ${item.icon} ${escapeHtml(item.name)}</b><i>${Number(item.price||0).toFixed(2)} · ${Number(item.change||0)>=0?'+':''}${Number(item.change||0).toFixed(2)}%</i></span>`).join('');beeCapitalHud.innerHTML=`<header><b>GLOBAL CAPITAL / RESOURCES</b><span>${data.provider||'YAHOO_FINANCE'} · ${state}${age==null?'':` · ${Math.round(age/1000)}s`}</span></header><div class="bee-capital-assets"><div class="bee-capital-track">${cards}${cards}</div></div><footer>GLOBAL LIQUIDITY PROXY ${totalFlow.toExponential(3)} · ${resources.length} RESOURCE MARKETS · NEAR REAL TIME</footer>`;const economic=organism.economyContext?.world;const summary=document.createElement('small');summary.className='resource-economy-summary';summary.textContent=economic?`ECONOMY / ${economic.regime} / ${economic.coverage.observations} datos / ${economic.coverage.stale} antiguos / temperatura ${Number.isFinite(economic.temperature)?economic.temperature.toFixed(3):'sin evidencia calibrada'}`:'ECONOMY OFF / sin influencia economica';beeCapitalHud.append(summary)}
async function updateGlobalResourceMap(force=false){const now=Date.now();if(globalResourceRequestInFlight||(!force&&now-globalResourceRequestAt<12000))return;globalResourceRequestInFlight=true;globalResourceRequestAt=now;try{const response=await fetch('http://127.0.0.1:3001/global-resources');if(!response.ok)throw new Error(`resources-${response.status}`);globalResourcePayload=await response.json();organism.setGlobalResources(globalResourcePayload);paintGlobalResourceMap();rebuildGlobalResourcePins();renderGlobalResourceHud()}catch(error){beeCapitalHud.innerHTML=`<header><b>GLOBAL CAPITAL / RESOURCES</b><span>FEED UNAVAILABLE</span></header><footer>${escapeHtml(error.message||error)}</footer>`}finally{globalResourceRequestInFlight=false}}
setTimeout(()=>updateGlobalResourceMap(true),250);
setInterval(()=>updateGlobalResourceMap(),12000);
function temperatureHeatColor(intensity, latitude, longitude, target) {
  const t = temperatureClamp(intensity, 0, 1);
  // Low heat varies geographically through cool cyan/blue/teal hues.
  if (t < 0.22) {
    const regional = (Math.sin((longitude + latitude * 0.7) * Math.PI / 180) + 1) * 0.5;
    target.setHSL(0.49 + regional * 0.09, 0.72, 0.38 + regional * 0.10);
  } else if (t < 0.52) {
    const k = (t - 0.22) / 0.30;
    target.setRGB(
      THREE.MathUtils.lerp(0.15, 0.96, k),
      THREE.MathUtils.lerp(0.72, 0.82, k),
      THREE.MathUtils.lerp(0.78, 0.18, k)
    );
  } else if (t < 0.78) {
    const k = (t - 0.52) / 0.26;
    target.setRGB(1.0, THREE.MathUtils.lerp(0.78, 0.30, k), THREE.MathUtils.lerp(0.12, 0.04, k));
  } else {
    const k = (t - 0.78) / 0.22;
    target.setRGB(1.0, THREE.MathUtils.lerp(0.28, 0.04, k), THREE.MathUtils.lerp(0.03, 0.01, k));
  }
  return target;
}

function temperatureGeographicHeat(lat, lon) {
  let heat = 0;
  const lat1 = lat * Math.PI / 180;
  const lon1 = lon * Math.PI / 180;
  const topEvents = temperatureEngine.events.slice(0, 24);
  for (const event of topEvents) {
    const lat2 = Number(event.geography?.lat || 0) * Math.PI / 180;
    const lon2 = Number(event.geography?.lon || 0) * Math.PI / 180;
    const cosine = Math.sin(lat1) * Math.sin(lat2) + Math.cos(lat1) * Math.cos(lat2) * Math.cos(lon1 - lon2);
    const angle = Math.acos(THREE.MathUtils.clamp(cosine, -1, 1));
    const divergence = temperatureClamp(Number(event.divergence || 0) / 10);
    const sourceSignal = temperatureClamp(Number(event.weightedSourceScore || 0));
    const influence = divergence * (0.68 + sourceSignal * 0.32) * Math.exp(-Math.pow(angle / 0.32, 2));
    heat = Math.max(heat, influence);
  }
  return temperatureClamp(heat);
}

const temperatureHeatScratch = new THREE.Color();
function updateTemperatureWorldMapHeat() {
  const updateGeometry = (geometry, points, boost = 0) => {
    const colors = geometry.attributes.color.array;
    points.forEach(([lat, lon], index) => {
      const heat = temperatureClamp(temperatureGeographicHeat(lat, lon) + boost);
      temperatureHeatColor(heat, lat, lon, temperatureHeatScratch);
      colors[index * 3] = temperatureHeatScratch.r;
      colors[index * 3 + 1] = temperatureHeatScratch.g;
      colors[index * 3 + 2] = temperatureHeatScratch.b;
    });
    geometry.attributes.color.needsUpdate = true;
  };
  updateGeometry(temperatureWorldLandGeometry, WORLD_LAND_POINTS, 0);
  updateGeometry(temperatureWorldCoastGeometry, WORLD_COAST_POINTS, 0.035);
}

// ======================================================
// GEOGRAPHIC NEEDLES / PINS
// ======================================================

const temperatureNeedlesGroup = new THREE.Group();
temperatureNeedlesGroup.name = "TEMPERATURE_NEEDLES";
temperature3DGroup.add(temperatureNeedlesGroup);
let temperatureNeedleEntries = [];

const temperatureNeedleCaptions = document.createElement("div");
temperatureNeedleCaptions.className = "temperature-needle-captions";
document.body.appendChild(temperatureNeedleCaptions);

function temperatureDivergenceColor(value) {
  const t = temperatureClamp(Number(value || 0) / 10);
  const color = new THREE.Color();
  if (t < 0.35) color.setHSL(0.51, 0.82, 0.54);
  else if (t < 0.60) color.setHSL(0.31, 0.78, 0.54);
  else if (t < 0.78) color.setHSL(0.14, 0.95, 0.54);
  else if (t < 0.90) color.setHSL(0.075, 1.0, 0.52);
  else color.setRGB(1.0, 0.03, 0.02);
  return color;
}

function clearTemperatureNeedles() {
  while (temperatureNeedlesGroup.children.length) {
    const child = temperatureNeedlesGroup.children.pop();
    child.geometry?.dispose?.();
    child.material?.dispose?.();
  }
  temperatureNeedleCaptions.innerHTML = "";
  temperatureNeedleEntries = [];
}

function conciseNeedleSentence(event) {
  const raw = String(event?.title || "MARKET EVENT")
    .replace(/\s+-\s+[^-]{2,45}$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const firstSentence = raw.split(/(?<=[.!?])\s+/)[0] || raw;
  if (firstSentence.length <= 92) return firstSentence;
  const clipped = firstSentence.slice(0, 89).replace(/\s+\S*$/, "");
  return `${clipped}…`;
}

function newsImportance(event) {
  const divergence = temperatureClamp(Number(event?.divergence || 0) / 10);
  const economic = temperatureClamp(Number(event?.economicWeight || 0) / 10);
  const sources = temperatureClamp(Number(event?.sourceCount || 0) / 5);
  const score = temperatureClamp(divergence * 0.46 + economic * 0.38 + sources * 0.16);
  if (score >= 0.78) return { score, level:"CRITICAL", color:"#ff344f" };
  if (score >= 0.58) return { score, level:"HIGH", color:"#ff9f32" };
  if (score >= 0.36) return { score, level:"MEDIUM", color:"#ffe45c" };
  return { score, level:"INFORMATIVE", color:"#35d8ff" };
}

function newsCountryFlag(event) {
  const text = `${event?.geography?.countryCode || ""} ${event?.geography?.country || ""} ${event?.geography?.name || ""} ${event?.title || ""}`.toUpperCase();
  const countries = [
    ["ES", /\b(ES|SPAIN|ESPAÑA|MADRID|BARCELONA|IBEX)\b/], ["GB", /\b(GB|UK|UNITED KINGDOM|BRITAIN|LONDON|FTSE)\b/],
    ["DE", /\b(DE|GERMANY|ALEMANIA|BERLIN|FRANKFURT|DAX)\b/], ["FR", /\b(FR|FRANCE|FRANCIA|PARIS|CAC)\b/],
    ["IT", /\b(IT|ITALY|ITALIA|ROME|MILAN)\b/], ["PT", /\b(PT|PORTUGAL|LISBON|LISBOA)\b/],
    ["US", /\b(US|USA|UNITED STATES|WASHINGTON|NEW YORK|WALL STREET|FED)\b/], ["CA", /\b(CA|CANADA|TORONTO)\b/],
    ["JP", /\b(JP|JAPAN|TOKYO|NIKKEI)\b/], ["CN", /\b(CN|CHINA|BEIJING|SHANGHAI)\b/],
    ["IN", /\b(IN|INDIA|MUMBAI)\b/], ["BR", /\b(BR|BRAZIL|BRASIL|SÃO PAULO|SAO PAULO)\b/],
    ["CH", /\b(CH|SWITZERLAND|SWISS|ZURICH)\b/], ["NL", /\b(NL|NETHERLANDS|AMSTERDAM)\b/]
  ];
  const code = countries.find(([,pattern]) => pattern.test(text))?.[0];
  return code ? String.fromCodePoint(...[...code].map(char => 127397 + char.charCodeAt(0))) : "🌐";
}

function rebuildTemperatureNeedles() {
  clearTemperatureNeedles();
  const events = temperatureEngine.events.slice(0, 64);
  events.forEach((event) => {
    const lat = Number(event.geography?.lat || 0);
    const lon = Number(event.geography?.lon || 0);
    const divergence = temperatureClamp(Number(event.divergence || 0) / 10);
    const sourceScore = temperatureClamp(Number(event.weightedSourceScore || 0));
    const startRadius = temperature3DConfig.radius + 0.07;
    const needleLength = 0.30 + divergence * 1.18 + sourceScore * 0.36;
    const start = temperatureWorldMapPoint(lat, lon, startRadius);
    const end = temperatureWorldMapPoint(lat, lon, startRadius + needleLength);
    const geometry = new THREE.BufferGeometry().setFromPoints([start, end]);
    const color = temperatureDivergenceColor(event.divergence);
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.50 + divergence * 0.48,
      depthWrite: false
    });
    const line = new THREE.Line(geometry, material);
    line.visible=false;
    temperatureNeedlesGroup.add(line);

    const tipGeometry = new THREE.SphereGeometry(0.035 + divergence * 0.028, 8, 8);
    const tipMaterial = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92, depthWrite: false });
    const tip = new THREE.Mesh(tipGeometry, tipMaterial);
    tip.position.copy(end);
    temperatureNeedlesGroup.add(tip);

    // Every geographic needle has a compact sentence. Rich cards remain
    // available in TEMPERATURE; GLOBAL uses these restrained captions.
    if (temperatureNeedleEntries.length < 30) {
      const caption = document.createElement("div");
      caption.className = "temperature-needle-caption";
      caption.addEventListener("pointerenter",()=>{caption.dataset.geoHovered="true"});
      caption.addEventListener("pointerleave",()=>{caption.dataset.geoHovered="false"});
      const importance = newsImportance(event);
      caption.style.setProperty("--news-importance", importance.color);
      caption.innerHTML = `<b class="needle-country">${newsCountryFlag(event)}</b><strong>${Math.round(importance.score * 100)}</strong><span>${escapeHtml(conciseNeedleSentence(event))}</span>`;
      caption.title = readableNewsText(event.title || "");
      caption.setAttribute("aria-label", `${importance.level} · weight ${Math.round(importance.score * 100)} · ${event.title || "event"}`);
      caption.addEventListener("click", (pointerEvent) => { pointerEvent.stopPropagation(); openPinNewsInspector(event, "GLOBAL / TEMPERATURE · PIN NEWS"); });
      temperatureNeedleCaptions.appendChild(caption);
      temperatureNeedleEntries.push({ element: caption, line, start: start.clone(), point: end.clone(), event });
    }
  });
}

function updateTemperatureNeedleCaptions3D() {
  if (!["temperature", "global"].includes(activeMainTab)) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const cameraDirection = new THREE.Vector3();
  camera.getWorldDirection(cameraDirection);

  temperatureNeedleEntries.forEach((entry,index) => {
    entry.line.visible=entry.element.dataset.geoHovered==="true"||activeMainTab==="global"&&entry.pinHovered===true;
    const world = entry.point.clone();
    const baseWorld = entry.start.clone();
    temperature3DGroup.localToWorld(world);
    temperature3DGroup.localToWorld(baseWorld);
    const normal = world.clone().sub(temperature3DGroup.getWorldPosition(new THREE.Vector3())).normalize();
    const front = normal.dot(cameraDirection.clone().multiplyScalar(-1)) > -0.38;
    const projected = world.clone().project(camera);
    const baseProjected = baseWorld.clone().project(camera);
    const visible = front && projected.z > -1 && projected.z < 1;
    entry.element.style.display = visible ? "block" : "none";
    if (!visible) return;
    const screenX = (projected.x * 0.5 + 0.5) * width;
    const screenY = (-projected.y * 0.5 + 0.5) * height;
    const baseX = (baseProjected.x * 0.5 + 0.5) * width;
    const baseY = (-baseProjected.y * 0.5 + 0.5) * height;
    let angle = Math.atan2(screenY - baseY, screenX - baseX);
    const rightSide = Math.cos(angle) >= 0;
    if (!rightSide) angle += Math.PI;
    entry.element.classList.toggle("temperature-needle-caption-right", rightSide);
    entry.element.classList.toggle("temperature-needle-caption-left", !rightSide);
    entry.element.style.left = `${screenX}px`;
    entry.element.style.top = `${screenY}px`;
    entry.element.style.setProperty("--needle-caption-angle", `${angle}rad`);
    entry.element.dataset.hoverTether="true";
    positionFloatingNews(entry.element,{x:baseX,y:baseY});
    const linkedAssets=["spy","qqq","ibex","ftse","dax","cac","eurostoxx","gld","tlt","btc","vix"];const marketMove=Number(marketState.assets?.[linkedAssets[index%linkedAssets.length]]?.change||0);
    entry.element.style.borderColor=marketMove>0.05?"rgba(93,255,176,.62)":marketMove<-.05?"rgba(255,85,119,.68)":"rgba(255,228,92,.55)";
  });

  // Captions deliberately remain attached to their projected pin axes. Moving
  // them into horizontal lanes would break the visual link with the event.
}

// ======================================================
// MEDIA AFFILIATES — BLOOMBERG LIVE
// ======================================================

const temperatureMediaAffiliates = document.createElement("div");
temperatureMediaAffiliates.className = "temperature-media-affiliates";
temperatureMediaAffiliates.innerHTML = `
  <div class="temperature-media-head">
    <span>MEDIA AFFILIATES</span>
    <span class="temperature-media-live">LIVE</span>
  </div>
  <div class="temperature-media-channel">BLOOMBERG TELEVISION · YOUTUBE</div>
  <label class="temperature-opacity-control">TRANSPARENCY <input type="range" min="15" max="100" value="50"><output>50%</output></label>
  <div class="temperature-media-frame">
    <iframe
      title="Bloomberg Business News Live"
      src="https://www.youtube.com/embed/QB5BNdBFujE?autoplay=1&mute=1&controls=1&playsinline=1&rel=0&modestbranding=1"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowfullscreen
      referrerpolicy="strict-origin-when-cross-origin"
    ></iframe>
    <div class="temperature-media-channel affiliate-feed">MARKET NEWS AFFILIATE · INTERNAL LIVE FEED</div>
</div>
`;
temperatureMediaAffiliates.insertAdjacentHTML('beforeend','<div class="temperature-media-channel">AL JAZEERA ENGLISH</div><div class="temperature-media-frame"><iframe title="Al Jazeera English Live" src="https://www.youtube.com/embed/gCNeDWCI0vo?autoplay=1&mute=1&controls=1&playsinline=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe></div><a href="https://www.youtube.com/watch?v=gCNeDWCI0vo" target="_blank" rel="noopener noreferrer">Abrir canal en YouTube</a>');
temperatureMediaAffiliates.insertAdjacentHTML('beforeend','<div class="temperature-media-channel">RTVE NOTICIAS / CANAL 24H</div><div class="temperature-media-frame"><iframe title="RTVE Noticias Canal 24H" src="https://www.youtube.com/embed/b4tE5aKhtlg?autoplay=1&mute=1&controls=1&playsinline=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe></div><a href="https://www.youtube.com/watch?v=b4tE5aKhtlg" target="_blank" rel="noopener noreferrer">Abrir canal en YouTube</a>');

mountVideoLiveBadges(temperatureMediaAffiliates);
document.body.appendChild(temperatureMediaAffiliates);
temperatureMediaAffiliates.querySelector("input[type=range]").addEventListener("input",(event)=>{const value=Number(event.target.value)/100;temperatureMediaAffiliates.style.setProperty("--temperature-video-opacity",String(value));event.target.nextElementSibling.value=`${event.target.value}%`;});
// V8.26: media affiliates restored to TEMPERATURE as an optional information layer.

// ======================================================
// WORLD CLOCKS
// ======================================================

const temperatureWorldClocks = document.createElement("div");
temperatureWorldClocks.className = "temperature-world-clocks";
temperatureWorldClocks.setAttribute("role", "region");
temperatureWorldClocks.setAttribute("aria-label", "Relojes mundiales");
const temperatureClockZones = [
  ["NEW YORK","America/New_York"],
  ["LONDON","Europe/London"],
  ["FRANKFURT","Europe/Berlin"],
  ["DUBAI","Asia/Dubai"],
  ["MUMBAI","Asia/Kolkata"],
  ["SINGAPORE","Asia/Singapore"],
  ["HONG KONG","Asia/Hong_Kong"],
  ["TOKYO","Asia/Tokyo"],
  ["SYDNEY","Australia/Sydney"],
  ["SÃO PAULO","America/Sao_Paulo"]
];
const temperatureClockMarkup = temperatureClockZones.map(([city], index) => `
  <div class="temperature-world-clock" data-clock-index="${index}">
    <span>${escapeHtml(city)}</span><strong>--:--:--</strong>
  </div>
`).join("");
temperatureWorldClocks.innerHTML = `<div class="temperature-clock-track"><div class="temperature-clock-set">${temperatureClockMarkup}</div><div class="temperature-clock-set" aria-hidden="true">${temperatureClockMarkup}</div></div>`;
document.body.appendChild(temperatureWorldClocks);

function updateTemperatureWorldClocks() {
  const now = new Date();
  temperatureWorldClocks.querySelectorAll(".temperature-world-clock").forEach((clock) => {
    const index = Number(clock.dataset.clockIndex || 0);
    const [, zone] = temperatureClockZones[index];
    clock.querySelector("strong").textContent = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).format(now);
  });
}
setInterval(updateTemperatureWorldClocks, 1000);
updateTemperatureWorldClocks();

// ======================================================
// MINI HELIX OVERLAY
// ======================================================

const temperatureMiniHelix = helix.group.clone(true);
temperatureMiniHelix.name = "TEMPERATURE_MINI_HELIX";
temperatureMiniHelix.visible = false;
temperatureMiniHelix.scale.setScalar(0.22);
scene.add(temperatureMiniHelix);

function updateTemperatureMiniHelix() {
  if (!temperatureMiniHelix.visible || activeMainTab !== "temperature") return;
  const ndc = new THREE.Vector3(-0.78, -0.68, 0.25).unproject(camera);
  const direction = ndc.sub(camera.position).normalize();
  temperatureMiniHelix.position.copy(camera.position).add(direction.multiplyScalar(16.0));
  temperatureMiniHelix.quaternion.copy(camera.quaternion);
  temperatureMiniHelix.rotateY(performance.now() * 0.00024);
}

// ======================================================
// TEMPERATURE DISPLAY LAYERS
// ======================================================

const temperatureLayerState = {
  news: true,
  labels: true,
  needles: true,
  needleCaptions: true,
  clocks: true,
  geoHeat: true,
  media: true,
  miniHelix: false
};

const temperatureLayersPanel = document.createElement("div");
temperatureLayersPanel.className = "temperature-layers-panel";
temperatureLayersPanel.innerHTML = `
  <div class="temperature-layers-title">DISPLAY LAYERS / TEMPERATURE</div>
  <button type="button" class="open-content-organizer" data-organizer-scope="temperature">CONTENT ORGANIZER ↗</button>
  <label><input type="checkbox" data-temperature-layer="news" checked><span>NEWS EVENTS</span></label>
  <label><input type="checkbox" data-temperature-layer="labels" checked><span>NEWS LABELS</span></label>
  <label><input type="checkbox" data-temperature-layer="needles" checked><span>PINS / NEEDLES</span></label>
  <label><input type="checkbox" data-temperature-layer="needleCaptions" checked><span>PIN TEXT</span></label>
  <label><input type="checkbox" data-temperature-layer="clocks" checked><span>WORLD CLOCKS</span></label>
  <label><input type="checkbox" data-temperature-layer="geoHeat" checked><span>GEO TEMPERATURE</span></label>
  <label><input type="checkbox" data-temperature-layer="media" checked><span>MEDIA AFFILIATES</span></label><label><input type="checkbox" data-temperature-layer="miniHelix"><span>MINI HELIX</span></label>
`;
document.body.appendChild(temperatureLayersPanel);

temperatureLayersPanel.addEventListener("change", (event) => {
  const input = event.target.closest("input[data-temperature-layer]");
  if (!input) return;
  const layer = input.dataset.temperatureLayer;
  temperatureLayerState[layer] = input.checked;
  if (layer === "news") {
    temperatureLayerState.labels = input.checked;
    temperatureLayerState.needles = input.checked;
    temperatureLayerState.needleCaptions = input.checked;
    temperatureLabels.style.display = input.checked ? "" : "none";
    temperatureNeedlesGroup.visible = input.checked;
    temperatureNeedleCaptions.style.display = input.checked ? "" : "none";
    temperatureLayersPanel.querySelectorAll('[data-temperature-layer="labels"], [data-temperature-layer="needles"], [data-temperature-layer="needleCaptions"]').forEach((child) => {
      child.checked = input.checked;
    });
  }
  if (layer === "labels") temperatureLabels.style.display = input.checked ? "" : "none";
  if (layer === "needles") temperatureNeedlesGroup.visible = input.checked;
  if (layer === "needleCaptions") temperatureNeedleCaptions.style.display = input.checked ? "" : "none";
  if (layer === "clocks") temperatureWorldClocks.style.display = input.checked ? "" : "none";
  if (layer === "geoHeat") {
    temperatureWorldLandMaterial.vertexColors = input.checked;
    temperatureWorldCoastMaterial.vertexColors = input.checked;
    if (!input.checked) {
      temperatureWorldLandMaterial.color.set(0x6eced0);
      temperatureWorldCoastMaterial.color.set(0xe1c979);
    }
    temperatureWorldLandMaterial.needsUpdate = true;
    temperatureWorldCoastMaterial.needsUpdate = true;
  }
  if (layer === "media") temperatureMediaAffiliates.style.display = input.checked && activeMainTab === "temperature" ? "block" : "none";
  if (layer === "miniHelix") temperatureMiniHelix.visible = input.checked && activeMainTab === "temperature";
});

let temperature3DMode = "signal";
function setTemperature3DMode(mode) {
  temperature3DMode = ["map","beehex"].includes(mode) ? mode : "signal";
  const mapMode = temperature3DMode === "map";
  const beeMode = temperature3DMode === "beehex";
  temperatureWorldMapGroup.visible = mapMode;
  temperatureBeeHexGroup.visible = beeMode;
  temperature3DPoints.visible = !mapMode && !beeMode;
  // Capital mode has its own asset pins; financial news remains in SIGNAL/MAP.
  temperatureNeedlesGroup.visible = !beeMode && temperatureLayerState.needles;
  temperatureLabels.style.display = !beeMode && temperatureLayerState.labels ? "" : "none";
  temperatureNeedleCaptions.style.display = !beeMode && temperatureLayerState.needleCaptions ? "" : "none";
  beeCapitalHud.hidden = !beeMode;
  globalResourceCaptions.hidden = !beeMode;
  if(beeMode)updateBeeCapitalHeat(true)
  document.querySelectorAll(".temperature-view-mode").forEach((button) => {
    button.classList.toggle("active", button.dataset.temperatureMode === temperature3DMode);
  });
}

const temperatureModeControls = document.createElement("div");
temperatureModeControls.className = "temperature-view-modes";
temperatureModeControls.innerHTML = `
  <button type="button" class="temperature-view-mode active" data-temperature-mode="signal">SIGNAL</button>
  <button type="button" class="temperature-view-mode" data-temperature-mode="map">WORLD MAP</button>
  <button type="button" class="temperature-view-mode" data-temperature-mode="beehex">GLOBAL RESOURCES</button>
`;
const temperatureFrame = temperaturePanel.querySelector(".temperature-frame");
if (temperatureFrame) temperatureFrame.appendChild(temperatureModeControls);
function layoutTemperatureModeControls() {
  if (activeMainTab !== "temperature") return;
  const top = `${Math.ceil(mainTabs.getBoundingClientRect().bottom) + 8}px`;
  if (temperatureModeControls.style.top !== top) temperatureModeControls.style.top = top;
}
const temperatureNavigationObserver = new ResizeObserver(layoutTemperatureModeControls);
temperatureNavigationObserver.observe(mainTabs);
window.addEventListener("resize", layoutTemperatureModeControls);
temperatureModeControls.addEventListener("pointerdown", (event) => event.stopPropagation());
temperatureModeControls.addEventListener("click", (event) => {
  const button = event.target.closest(".temperature-view-mode");
  if (!button) return;
  event.stopPropagation();
  setTemperature3DMode(button.dataset.temperatureMode);
});

const temperatureModeStyle = document.createElement("style");
temperatureModeStyle.textContent = `
  .temperature-view-modes {
    position: fixed; top: 78px; left: 50%; transform: translateX(-50%); display: flex;
    z-index: 9800; pointer-events: auto !important; border: 1px solid rgba(0,229,255,0.25);
    background: rgba(0,8,14,0.82); backdrop-filter: blur(6px);
  }
  .temperature-view-mode {
    min-width: 92px; padding: 6px 12px; border: 0; border-right: 1px solid rgba(0,229,255,0.18);
    background: transparent; color: rgba(185,235,245,0.58); font: 700 9px Arial, sans-serif;
    letter-spacing: 0.14em; cursor: pointer; pointer-events: auto !important;
  }
  .temperature-view-mode:last-child { border-right: 0; }
  .temperature-view-mode:hover, .temperature-view-mode.active {
    color: #35ff88; background: rgba(0,229,255,0.08); box-shadow: inset 0 0 16px rgba(0,229,255,0.06);
  }
  .temperature-needle-captions {
    position: fixed; inset: 0; z-index: 33; pointer-events: none; overflow: visible;
  }
  .temperature-needle-caption {
    position: absolute; max-width: 230px;
    padding:4px 6px;border-left:2px solid rgba(0,229,255,.55);background:rgba(1,7,11,.58);
    color: rgba(207,245,248,0.76); font: 700 7px/1.25 Arial, sans-serif; letter-spacing: 0.04em;
    text-transform: uppercase; text-shadow: 0 0 8px rgba(0,229,255,0.35); white-space: nowrap; overflow: hidden;
    text-overflow: ellipsis; pointer-events: none;
  }
  .temperature-needle-caption-right { transform: translate(10px, -50%) rotate(var(--needle-caption-angle, 0rad)); transform-origin: 0 50%; text-align: left; }
  .temperature-needle-caption-left { transform: translate(-10px, -50%) rotate(var(--needle-caption-angle, 0rad)); transform-origin: 100% 50%; text-align: right; }
  .temperature-needle-caption{pointer-events:auto!important;cursor:pointer!important;display:flex;align-items:center;gap:4px;border-color:var(--news-importance,#35ff88)!important;color:var(--news-importance,#dff)!important}
  .temperature-needle-caption .needle-country{font-size:13px;line-height:1}.temperature-needle-caption strong{min-width:20px;padding:1px 3px;border:1px solid currentColor;background:rgba(0,0,0,.72);font:800 8px monospace}.temperature-needle-caption span{color:#dff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .temperature-media-affiliates {
    position: fixed; left: 22px; top: 104px; width: 310px; z-index: 9790; pointer-events: auto;
    padding: 9px; border: 1px solid rgba(0,229,255,0.22); background: rgba(3,12,19,0.82);
    backdrop-filter: blur(7px); box-shadow: 0 0 18px rgba(0,229,255,0.06); font-family: Arial, sans-serif;
  }
  .temperature-media-head { display: flex; align-items: center; justify-content: space-between; color: #35ff88; font: 700 8px Arial; letter-spacing: .14em; margin-bottom: 5px; }
  .temperature-media-live { color: #ff3b3b; text-shadow: 0 0 8px rgba(255,0,0,.45); }
  .temperature-media-channel { color: rgba(207,245,248,.58); font: 700 7px Arial; letter-spacing: .10em; margin-bottom: 7px; }
  .temperature-media-frame { position: relative; width: 100%; aspect-ratio: 16 / 9; overflow: hidden; border: 1px solid rgba(0,229,255,.12); background: #000; }
  .temperature-opacity-control{display:flex;align-items:center;gap:7px;margin-bottom:6px;color:rgba(190,225,230,.55);font:700 6px Arial;letter-spacing:.08em}.temperature-opacity-control input{flex:1;accent-color:#35ff88}.temperature-opacity-control output{width:28px;color:#35ff88}.temperature-media-frame iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; opacity:var(--temperature-video-opacity,.5); }
  .temperature-world-clocks {
    position: fixed; right: 24px; top: 125px; width: 162px; z-index: 32; display: grid; gap: 5px;
    pointer-events: auto;
  }
  .temperature-world-clock {
    display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 6px 8px;
    border: 1px solid rgba(0,229,255,0.09); background: rgba(3,12,19,0.17); opacity: 0.34;
    transform-origin: right center; transition: opacity .16s ease, transform .16s ease, background .16s ease, border-color .16s ease;
    backdrop-filter: blur(3px);
  }
  .temperature-world-clock:hover {
    opacity: 0.96; transform: scale(1.08); background: rgba(3,12,19,0.82); border-color: rgba(0,229,255,0.35);
  }
  .temperature-world-clock span { color: rgba(170,220,229,0.72); font: 700 7px Arial; letter-spacing: .12em; }
  .temperature-world-clock strong { color: #dffcff; font: 700 12px/1 monospace; letter-spacing: .05em; }
  .temperature-layers-panel {
    position: fixed; right: 24px; bottom: 102px; width: 190px; z-index: 9800; pointer-events: auto;
    padding: 10px 12px; border: 1px solid rgba(35,145,255,0.24); background: rgba(3,12,24,0.68);
    backdrop-filter: blur(6px); font-family: Arial, sans-serif; opacity:.28; transition:opacity .22s ease,border-color .22s ease;
  }
  .temperature-layers-panel:hover,.temperature-layers-panel:focus-within { opacity:.94; border-color:rgba(35,145,255,.62); }
  .temperature-layers-title { color: #2391ff; font: 700 8px Arial; letter-spacing: .12em; margin-bottom: 7px; }
  .temperature-layers-panel label { display: flex; align-items: center; gap: 7px; padding: 3px 0; color: rgba(196,235,242,.70); font: 700 8px Arial; letter-spacing: .08em; cursor: pointer; }
  .temperature-layers-panel input { accent-color: #2391ff; }
`;
document.head.appendChild(temperatureModeStyle);
const beeCapitalStyle=document.createElement('style');beeCapitalStyle.textContent=`
.bee-capital-hud{position:fixed;left:20px;right:20px;bottom:18px;top:auto;z-index:9795;width:auto;padding:8px 0;border:0;border-top:1px solid rgba(35,145,255,.42);background:linear-gradient(180deg,rgba(0,10,20,.48),rgba(0,10,20,.08));backdrop-filter:none;color:#dff;font:10px/1.35 Arial;letter-spacing:.08em;pointer-events:none;box-shadow:none}
.bee-capital-hud[hidden]{display:none}.bee-capital-hud header{display:flex;justify-content:space-between;color:#2391ff;border-bottom:1px solid rgba(35,145,255,.2);padding-bottom:5px}.bee-capital-hud header span{color:#74bfff;font-size:8px}.bee-capital-equation{display:grid;grid-template-columns:1fr auto 18px 1fr auto 18px 1fr auto;align-items:end;gap:4px;padding:7px 0}.bee-capital-equation strong{font:800 15px monospace;color:#fff}.bee-capital-equation i{font-style:normal;font-size:7px;color:#69b9c7}.bee-capital-equation em{font-style:normal;color:#2391ff;text-align:center}.bee-capital-assets{display:flex;flex-flow:row nowrap;gap:5px;overflow-x:auto}.bee-capital-assets span{position:relative;display:flex;flex:0 0 min(190px,15vw);justify-content:space-between;padding:6px;border-left:2px solid hsl(calc(210 - var(--capital-heat,0%)*.7),90%,58%);background:linear-gradient(90deg,rgba(35,145,255,.12),transparent)}.bee-capital-assets i{font-style:normal;color:#74bfff;font:8px monospace}.bee-capital-hud footer{margin-top:5px;color:#71b7ff;font:8px monospace}.global-display-layers{opacity:.28!important;transition:opacity .22s ease,border-color .22s ease!important;border-color:rgba(35,145,255,.24)!important}.global-display-layers:hover,.global-display-layers:focus-within{opacity:.94!important;border-color:rgba(35,145,255,.62)!important}.global-layers-title{color:#2391ff!important}`;document.head.appendChild(beeCapitalStyle);

temperatureEnhancementsReady = true;
updateTemperatureWorldMapHeat();
rebuildTemperatureNeedles();

// ======================================================
// TEMPERATURE 3D ROTATION
// ======================================================

let temperature3DDragging =
  false;

let temperature3DLastX =
  0;

let temperature3DLastY =
  0;


renderer.domElement.addEventListener(
  "pointerdown",
  (
    event
  ) => {

    if (
      !["temperature", "global"].includes(activeMainTab) ||
      event.button !== 0
    ) {

      return;

    }


    temperature3DDragging =
      true;


    temperature3DLastX =
      event.clientX;


    temperature3DLastY =
      event.clientY;


    renderer.domElement.setPointerCapture(
      event.pointerId
    );

  }
);


renderer.domElement.addEventListener(
  "pointermove",
  (
    event
  ) => {

    if (
      !temperature3DDragging ||
      !["temperature", "global"].includes(activeMainTab)
    ) {

      return;

    }


    const dx =
      event.clientX -
      temperature3DLastX;


    const dy =
      event.clientY -
      temperature3DLastY;


    temperature3DLastX =
      event.clientX;


    temperature3DLastY =
      event.clientY;


    temperature3DGroup.rotation.y +=
      dx *
      0.005;


    temperature3DGroup.rotation.x +=
      dy *
      0.005;

    temperature3DGroup.rotation.z +=
      (dx - dy) *
      0.0018;


    /* Movimiento libre: sin bloqueo del eje X. */
    if (temperature3DGroup.rotation.x > Math.PI * 2 || temperature3DGroup.rotation.x < -Math.PI * 2) {
      temperature3DGroup.rotation.x %= Math.PI * 2;
    }

  }
);


renderer.domElement.addEventListener(
  "pointerup",
  (
    event
  ) => {

    temperature3DDragging =
      false;


    try {

      renderer.domElement.releasePointerCapture(
        event.pointerId
      );

    } catch {

      // noop

    }

  }
);


renderer.domElement.addEventListener(
  "pointercancel",
  () => {

    temperature3DDragging =
      false;

  }
);


// ======================================================
// TEMPERATURE 3D ZOOM
// ======================================================

renderer.domElement.addEventListener(
  "wheel",
  (
    event
  ) => {

    if (
      !["temperature", "global"].includes(activeMainTab)
    ) {

      return;

    }


    event.preventDefault();


    const current =
      temperature3DGroup.scale.x;


    const next =
      THREE.MathUtils.clamp(
        current +
        (
          event.deltaY < 0
            ? 0.05
            : -0.05
        ),
        0.72,
        1.65
      );


    temperature3DGroup.scale.set(
      next,
      next,
      next
    );

  },
  {
    passive:
      false
  }
);


// ======================================================
// TEMPERATURE 3D STATE
// ======================================================

function syncTemperature3DState() {

  const active =
    ["temperature", "global"].includes(activeMainTab);


  temperature3DGroup.visible =
    active;
  beeCapitalHud.hidden=!(activeMainTab==="temperature"&&temperature3DMode==="beehex");globalResourceCaptions.hidden=beeCapitalHud.hidden;


  if (
    active
  ) {

    helix.group.visible =
      false;


    grid.visible =
      false;


    renderer.domElement.style.visibility =
      "visible";


    renderer.domElement.style.zIndex =
      "8501";

  } else {

    temperature3DGroup.visible =
      false;


    helix.group.visible =
      true;


    grid.visible =
      true;


    renderer.domElement.style.zIndex =
      "1";

  }

}


// ======================================================
// TEMPERATURE 3D UPDATE
// ======================================================

function updateTemperature3DSurface() {

  if (
    !["temperature", "global"].includes(activeMainTab)
  ) {

    return;

  }

  if(temperature3DMode==="beehex"){
    updateBeeCapitalHeat();
    updateGlobalResourceCaptions3D();
    return;
  }


  const positions =
    temperature3DGeometry.attributes
      .position
      .array;


  const colors =
    temperature3DGeometry.attributes
      .color
      .array;


  const t =
    performance.now() *
    0.001;


  const activeEvents =
    temperatureEngine.events
      .slice(0, 18)
      .map(
        (event, index) => {

          const latitude =
            Number(
              event.geography?.lat ||
              0
            ) *
            Math.PI /
            180;


          const longitude =
            Number(
              event.geography?.lon ||
              0
            ) *
            Math.PI /
            180;


          const cosLatitude =
            Math.cos(
              latitude
            );


          const direction =
            new THREE.Vector3(

              Math.sin(
                longitude
              ) *
              cosLatitude,

              Math.sin(
                latitude
              ),

              Math.cos(
                longitude
              ) *
              cosLatitude

            ).normalize();


          const strength =
            temperatureClamp(
              Number(
                event.divergence ||
                0
              ) /
              10
            );


          return {
            direction,
            strength,
            index
          };

        }
      );


  for (
    let i = 0;
    i < temperature3DConfig.particleCount;
    i++
  ) {

    const direction =
      temperature3DDirections[
        i
      ];


    let radialOffset =
      Math.sin(
        t * 1.35 +
        i * 0.017
      ) *
      0.010;


    let eventHeat =
      0;

    let strongestRelief = 0;


    for (
      const event
      of activeEvents
    ) {

      const alignment =
        direction.dot(
          event.direction
        );


      if (alignment < 0.955) {
        continue;
      }

      /*
       * Equalizador radial sin mesetas:
       * usamos distancia angular y un cono continuo.
       * La cima se afila con una potencia alta; los
       * acontecimientos coincidentes usan MAX, no suma,
       * evitando el recorte plano que producía "bombachos".
       */
      const angularDistance = Math.acos(THREE.MathUtils.clamp(alignment, -1, 1));
      const baseRadius = 0.302 + event.strength * 0.050;
      const cone = temperatureClamp(1 - angularDistance / baseRadius);
      if (cone <= 0) continue;

      const mountain = Math.pow(cone, 2.35);
      const summit = Math.pow(cone, 11.5);
      const noiseEnvelope = Math.pow(cone, 3.2);


      const noise =
        (
          Math.sin(
            i * 0.173 +
            event.index * 2.71 +
            t * 2.6
          ) +
          Math.sin(
            i * 0.047 +
            event.index * 7.13 -
            t * 1.9
          ) +
          2
        ) /
        4;


      const peakHeight =
        0.26 +
        event.strength *
        0.90;

      const localHeight =
        mountain * peakHeight * 0.58 +
        summit * peakHeight * 0.42 +
        noiseEnvelope * (noise - 0.5) * (0.018 + event.strength * 0.034);

      strongestRelief = Math.max(strongestRelief, localHeight);

      eventHeat = Math.max(
        eventHeat,
        temperatureClamp(localHeight / 1.16)
      );

    }


    /*
     * Límite físico del relieve. Incluso si
     * coinciden varias noticias en la misma
     * zona, la esfera permanece en pantalla.
     */

    radialOffset += Math.max(0, strongestRelief);

    radialOffset = Math.min(radialOffset, 1.18);


    const radius =
      temperature3DConfig.radius +
      radialOffset;


    const offset =
      i *
      3;


    positions[offset] =
      direction.x *
      radius;


    positions[
      offset +
      1
    ] =
      direction.y *
      radius;


    positions[
      offset +
      2
    ] =
      direction.z *
      radius;


    /*
     * Gradiente de temperatura del relieve:
     * superficie cyan -> verde -> amarillo ->
     * naranja -> rojo en la cima.
     */

    const heat =
      temperatureClamp(
        eventHeat
      );


    let r = 0.10;
    let g = 0.72;
    let b = 1.00;


    if (
      heat > 0
    ) {

      if (
        heat < 0.25
      ) {

        const k =
          heat /
          0.25;

        r =
          0.10 +
          0.05 * k;

        g =
          0.72 +
          0.28 * k;

        b =
          1.00 -
          0.45 * k;

      } else if (
        heat < 0.55
      ) {

        const k =
          (
            heat -
            0.25
          ) /
          0.30;

        r =
          0.15 +
          0.85 * k;

        g =
          1.00;

        b =
          0.55 -
          0.50 * k;

      } else if (
        heat < 0.82
      ) {

        const k =
          (
            heat -
            0.55
          ) /
          0.27;

        r =
          1.00;

        g =
          1.00 -
          0.55 * k;

        b =
          0.05;

      } else {

        const k =
          (
            heat -
            0.82
          ) /
          0.18;

        r =
          1.00;

        g =
          0.45 -
          0.35 * k;

        b =
          0.05;

      }

    }


    colors[offset] =
      r;


    colors[
      offset +
      1
    ] =
      g;


    colors[
      offset +
      2
    ] =
      b;

  }


  temperature3DGeometry
    .attributes
    .position
    .needsUpdate =
    true;


  temperature3DGeometry
    .attributes
    .color
    .needsUpdate =
    true;

}



// ======================================================
// GLOBAL INTELLIGENCE TAB — GEO HOVER / MEDIA / WEATHER
// ======================================================

const globalDashboard = document.createElement("div");
globalDashboard.className = "global-dashboard";
globalDashboard.innerHTML = `
  <section class="global-center-console">
    <div class="global-console-head">
      <span>USER INTERACTION SCENE</span>
      <span id="globalHoverCoords">MOVE OVER THE GLOBE</span>
    </div>
    <div class="global-inspector-grid">
      <div class="global-news-inspector">
        <div class="global-subtitle">LOCAL EVENT FEED</div>
        <div id="globalHoverLocation" class="global-hover-location">GLOBAL</div>
        <div id="globalHoverNews" class="global-hover-news">
          <div class="global-empty">Move the pointer over the globe to inspect the local information field.</div>
        </div>
      </div>
      <div class="global-geo-graph">
        <div class="global-subtitle">GEOGRAPHIC DIVERGENCE SECTION</div>
        <canvas id="globalGeoCanvas"></canvas>
        <div class="global-geo-scale"><span>LOW</span><span>LOCAL FIELD</span><span>HIGH</span></div>
      </div>
    </div>

  </section>

  <aside class="global-media-column">
    <div class="global-media-title">MEDIA AFFILIATES <span>LIVE</span></div>
    <label class="global-opacity-control">VIDEO TRANSPARENCY <input id="globalMediaOpacity" type="range" min="15" max="100" value="50"><output>50%</output></label>
    <div class="global-media-card">
      <div class="global-media-label">RTVE · CANAL 24H</div>
      <iframe title="RTVE Noticias Canal 24H" src="https://www.youtube.com/embed/b4tE5aKhtlg?autoplay=1&mute=1&controls=1&playsinline=1&rel=0&modestbranding=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
    </div>
    <div class="global-media-card affiliate-data-card"><div class="global-media-label">MARKET NEWS AFFILIATE · LIVE DATA CHANNEL</div><div style="padding:10px;font:700 10px Helvetica;color:#55ff9a">NEWS / DIVERGENCE / ECONOMIC WEIGHT / SOURCE COUNT</div></div><div class="global-media-card">
      <div class="global-media-label">BLOOMBERG TELEVISION</div>
      <iframe title="Bloomberg Business News Live" src="https://www.youtube.com/embed/QB5BNdBFujE?autoplay=1&mute=1&controls=1&playsinline=1&rel=0&modestbranding=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
    </div>
    <div class="global-weather-time">
      <div class="global-weather-time-head"><span>TIME / WEATHER</span><span>LIVE CONDITIONS</span></div>
      <div class="global-time-row"><div class="global-clock-track">
        <div><small>LONDON</small><strong id="globalTimeLondon">--:--:--</strong></div>
        <div><small>MADRID</small><strong id="globalTimeMadrid">--:--:--</strong></div>
      </div></div>
      <div class="global-weather-strip"><div id="globalWeatherTrack" class="global-weather-track">SPAIN · LOADING WEATHER · UNITED KINGDOM · LOADING WEATHER</div></div>
    </div>
  </aside>

  <section class="global-bottom-market">
    <div class="global-bottom-head"><span>GLOBAL STOCK GROWTH</span><span id="globalMarketPulse">LIVE MARKET STATE</span></div>
    <div class="global-bottom-body">
      <div class="global-growth-wrap">
        <div class="global-growth-number" id="globalGrowthNumber">+0.00%</div>
        <canvas id="globalGrowthCanvas"></canvas>
      </div>
      <div id="globalGrowthAssets" class="global-growth-assets"></div>
    </div>
  </section>

  <div class="global-display-layers">
    <div class="global-layers-title">DISPLAY LAYERS / GLOBAL</div>
    <button type="button" class="open-content-organizer" data-organizer-scope="global">CONTENT ORGANIZER ↗</button>
    <label><input type="checkbox" data-global-layer="interaction" checked><span>USER INTERACTION SCENE</span></label>
    <label><input type="checkbox" data-global-layer="media" checked><span>MEDIA AFFILIATES</span></label>
    <label><input type="checkbox" data-global-layer="weather" checked><span>TIME / WEATHER</span></label>
    <label><input type="checkbox" data-global-layer="growth" checked><span>GLOBAL STOCK GROWTH</span></label>
  </div>

  <div class="global-globe-controls">
    <button class="global-globe-mode active" data-global-mode="map">WORLD MAP</button>
    <button class="global-globe-mode" data-global-mode="signal">SIGNAL</button>
  </div>
`;
globalDashboard.querySelector(".global-media-column").insertAdjacentHTML('beforeend','<div class="global-media-card"><div class="global-media-label">AL JAZEERA ENGLISH</div><iframe title="Al Jazeera English Live" src="https://www.youtube.com/embed/gCNeDWCI0vo?autoplay=1&mute=1&controls=1&playsinline=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe><a href="https://www.youtube.com/watch?v=gCNeDWCI0vo" target="_blank" rel="noopener noreferrer">Abrir canal en YouTube</a></div>');
document.body.appendChild(globalDashboard);
mountVideoLiveBadges(globalDashboard);
mountEconomyInterpretation(globalDashboard.querySelector(".global-center-console"),organismDashboard.economyPanel.bridge);
mountEconomyInterpretation(temperaturePanel,organismDashboard.economyPanel.bridge);
organismDashboard.economyPanel.bridge.addEventListener('helix:economy:world-state',()=>renderGlobalResourceHud());
const economyGlobe=mountEconomyGlobe({THREE,parent:temperature3DGroup,bridge:organismDashboard.economyPanel.bridge,countries:WORLD_COUNTRY_CENTERS,point:temperatureWorldMapPoint,radius:temperature3DConfig.radius,panel:temperaturePanel,camera,isVisible:()=>activeMainTab==='temperature'});

const globalStyle = document.createElement("style");
globalStyle.textContent = `
  .global-dashboard { position:fixed; inset:0; z-index:9600; display:none; pointer-events:none; font-family:Arial,sans-serif; color:#d7f5f7; }
  .global-center-console { position:absolute; left:38%; top:104px; width:37%; height:49%; padding:9px; box-sizing:border-box; border:1px solid rgba(0,229,255,.20); background:rgba(2,10,15,.73); backdrop-filter:blur(7px); pointer-events:auto; box-shadow:0 0 26px rgba(0,229,255,.045); }
  .global-console-head,.global-bottom-head,.global-weather-time-head { height:22px; display:flex; justify-content:space-between; align-items:center; border-top:1px solid rgba(0,229,255,.36); border-bottom:1px solid rgba(0,229,255,.18); color:#bfeef2; font:700 8px/1 Arial; letter-spacing:.14em; }
  .global-console-head span:last-child,.global-weather-time-head span:last-child,.global-bottom-head span:last-child { color:rgba(111,205,215,.55); font-size:7px; }
  .global-inspector-grid { display:grid; grid-template-columns:38% 62%; gap:8px; height:59%; margin-top:8px; }
  .global-news-inspector,.global-geo-graph,.global-event-matrix { border:1px solid rgba(0,229,255,.10); background:rgba(0,5,9,.62); overflow:hidden; }
  .global-subtitle { height:20px; padding:6px 8px 0; box-sizing:border-box; color:rgba(122,222,231,.68); font:700 7px Arial; letter-spacing:.13em; border-bottom:1px solid rgba(0,229,255,.09); }
  .global-hover-location { padding:8px 8px 4px; color:#35ff88; font:700 13px Arial; letter-spacing:.08em; }
  .global-hover-news { padding:0 8px 8px; height:calc(100% - 53px); overflow:auto; scrollbar-width:thin; }
  .global-news-item { display:block; width:100%; padding:7px 0; border:0; border-bottom:1px solid rgba(0,229,255,.07); text-decoration:none; color:inherit; background:transparent; text-align:left; cursor:pointer; }
  .global-news-item:hover { background:rgba(0,229,255,.045); }
  .global-news-source { color:var(--news-importance,#ff4c4c); font:700 7px Arial; letter-spacing:.11em; }
  .global-news-title { margin-top:4px; color:#d9f3f5; font:700 9px/1.28 Arial; }
  .global-news-meta { margin-top:4px; color:rgba(191,230,234,.52); font:700 6px Arial; letter-spacing:.08em; }
  .global-news-meta b { color:#ff4c4c; font-weight:700; }
  .global-empty { color:rgba(190,225,230,.45); font:700 8px/1.5 Arial; padding:12px 0; }
  .global-geo-graph { position:relative; }
  #globalGeoCanvas,#globalEventCanvas,#globalGrowthCanvas { width:100%; height:100%; display:block; }
  #globalGeoCanvas { height:calc(100% - 39px); }
  .global-geo-scale { position:absolute; left:8px; right:8px; bottom:5px; display:flex; justify-content:space-between; color:rgba(185,228,232,.38); font:700 6px Arial; letter-spacing:.10em; }
  .global-event-matrix { height:calc(41% - 16px); margin-top:8px; }
  #globalEventCanvas { height:calc(100% - 20px); }
  .global-media-column { position:absolute; right:18px; top:112px; width:22.5%; height:60%; pointer-events:auto; }
  .global-media-title { height:24px; display:flex; align-items:center; justify-content:space-between; border-top:1px solid rgba(241,191,76,.45); border-bottom:1px solid rgba(241,191,76,.20); color:#d9eef0; font:700 8px Arial; letter-spacing:.14em; }
  .global-media-title span { color:#ff4141; }
  .global-opacity-control{display:flex;align-items:center;gap:7px;height:23px;color:rgba(190,225,230,.55);font:700 6px Arial;letter-spacing:.08em}.global-opacity-control input{flex:1;accent-color:#35ff88}.global-opacity-control output{width:27px;color:#35ff88}.global-media-card { margin-top:5px; border:1px solid rgba(241,191,76,.19); background:rgba(0,0,0,.55); }
  .global-media-label { height:19px; padding:6px 7px 0; box-sizing:border-box; color:rgba(226,210,162,.68); font:700 7px Arial; letter-spacing:.12em; background:rgba(10,9,4,.92); }
  .global-media-card iframe { display:block; width:100%; aspect-ratio:16/8.3; border:0; background:#000; opacity:var(--global-video-opacity,.5); }
  .global-weather-time { position:fixed;left:18px;right:220px;top:63px;height:40px;margin:0;border:1px solid rgba(0,229,255,.13);background:rgba(1,8,12,.82);z-index:5; }
  .global-weather-time-head { padding:0 7px; }
  .global-time-row { position:absolute;right:0;top:0;width:255px;height:39px;display:grid; grid-template-columns:1fr 1fr; gap:1px; background:rgba(0,229,255,.08); }
  .global-time-row > div { background:rgba(1,7,11,.95); padding:6px 8px; }
  .global-time-row small { display:block; color:rgba(187,224,228,.48); font:700 6px Arial; letter-spacing:.13em; }
  .global-time-row strong { display:block; margin-top:3px; color:#dffcff; font:700 15px monospace; letter-spacing:.08em; }
  .global-weather-strip { position:absolute;left:0;right:255px;bottom:0;height:18px;overflow:hidden;white-space:nowrap;border-top:1px solid rgba(0,229,255,.08); }
  .global-weather-track { display:inline-block; padding-top:5px; min-width:100%; color:rgba(209,242,245,.72); font:700 7px Arial; letter-spacing:.08em; animation:globalWeatherTicker 48s linear infinite; }
  @keyframes globalWeatherTicker { from{transform:translateX(100%)} to{transform:translateX(-100%)} }
  .global-bottom-market { position:absolute; left:38%; bottom:12px; width:37%; height:15%; padding:8px; box-sizing:border-box; border:1px solid rgba(0,229,255,.16); background:rgba(2,10,15,.77); backdrop-filter:blur(6px); pointer-events:none; }
  .global-bottom-body { height:calc(100% - 25px); display:grid;grid-template-columns:1fr 1fr;gap:10px; }
  .global-growth-wrap { position:relative; min-width:0; }
  .global-growth-number { position:absolute; left:8px; top:6px; z-index:2; color:#dffcff; font:700 18px monospace; }
  .global-growth-assets{display:grid;grid-template-columns:repeat(2,1fr);gap:3px;align-content:center}.global-growth-assets span{padding:3px 5px;border-left:2px solid currentColor;background:rgba(255,255,255,.025);font:700 7px monospace}.global-display-layers { position:absolute; right:18px; top:515px; width:22.5%; padding:7px 9px 8px; box-sizing:border-box; border:1px solid rgba(0,229,255,.16); background:rgba(2,10,15,.86); pointer-events:auto; z-index:4; }
  .global-layers-title { color:#77dce5; font:700 7px Arial; letter-spacing:.13em; padding-bottom:5px; margin-bottom:3px; border-bottom:1px solid rgba(0,229,255,.12); }
  .global-display-layers label { display:flex; align-items:center; gap:6px; padding:2px 0; color:rgba(196,235,242,.72); font:700 7px Arial; letter-spacing:.07em; cursor:pointer; }
  .global-display-layers input { accent-color:#35ff88; width:10px; height:10px; margin:0; }
  .global-globe-controls { position:absolute; left:11.5%; bottom:34px; display:flex; pointer-events:auto; border:1px solid rgba(0,229,255,.18); background:rgba(2,10,15,.72); }
  .global-globe-mode { border:0; border-right:1px solid rgba(0,229,255,.13); background:transparent; color:rgba(194,230,234,.55); padding:7px 12px; font:700 7px Arial; letter-spacing:.10em; cursor:pointer; }
  .global-globe-mode.active,.global-globe-mode:hover { color:#35ff88; background:rgba(0,229,255,.07); }
  @media (max-width:1150px){ .global-center-console{left:37%;width:38%}.global-media-column{width:23%}.global-bottom-market{left:37%;width:38%} }
`;
document.head.appendChild(globalStyle);
const globalPeriodicStyle=document.createElement("style");
globalPeriodicStyle.textContent=`
.global-weather-time{left:20px!important;right:20px!important;top:auto!important;bottom:50px!important;height:66px!important}
.global-weather-time-head{height:27px;font-size:12px}
.global-weather-time-head span:last-child{font-size:11px}
.global-time-row{height:65px;width:300px}
.global-time-row small{font-size:10px}
.global-time-row strong{font-size:21px}
.global-weather-strip{right:300px;height:32px}
.global-weather-track{font-size:14px;padding-top:7px}
.global-weather-time{background:rgba(0,8,16,.94)!important;border-top:1px solid rgba(0,229,255,.22)!important;border-bottom:1px solid rgba(0,229,255,.08)!important;color:#00e5ff}
.global-weather-track,.global-weather-time-head,.global-time-row strong{color:#00e5ff!important}
.global-weather-time{height:100px!important;overflow:hidden}
.global-time-row{left:0!important;right:0!important;top:27px!important;width:auto!important;height:43px!important;display:block!important;overflow:hidden}
.global-clock-track{display:flex;width:max-content;gap:42px;animation:globalClockTicker 40s linear infinite;will-change:transform}
.global-clock-track>div{display:flex;align-items:center;gap:12px;background:transparent!important;padding:6px 8px;white-space:nowrap}
.global-clock-track strong{margin:0;font-size:21px}
.global-clock-track small{font-size:12px}
.global-weather-strip{right:0!important;height:30px!important}
@keyframes globalClockTicker{from{transform:translateX(-100%)}to{transform:translateX(calc(100vw - 40px))}}
@media(prefers-reduced-motion:reduce){.global-clock-track{animation:none;transform:none}}

.global-weather-time,.global-weather-time-head,.global-weather-strip,.global-time-row,.global-time-row>div{background:transparent!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important}
.global-weather-time-head span:last-child,.global-time-row small{color:rgba(0,229,255,.65)!important}
.global-time-row>div{background:rgba(0,8,16,.94)!important}

@media(max-width:650px){.global-time-row{width:200px}.global-weather-strip{right:200px}.global-time-row strong{font-size:16px}.global-weather-track{font-size:12px}}
.global-center-console{left:36%!important;right:22%!important;width:auto!important;top:110px!important;bottom:332px!important;height:auto!important;min-height:330px!important}
.global-media-column{right:18px!important;top:110px!important;width:20.5%!important;bottom:299px!important;height:auto!important;overflow:auto!important;scrollbar-width:thin}
.global-display-layers{right:18px!important;top:auto!important;bottom:128px!important;width:20.5%!important;max-height:158px!important;overflow:auto!important}
.global-bottom-market{left:36%!important;right:22%!important;width:auto!important;bottom:128px!important;height:190px!important;pointer-events:auto!important}
.global-bottom-body{grid-template-columns:135px minmax(0,1fr)!important;gap:8px!important}
.global-growth-assets{grid-template-columns:repeat(auto-fit,minmax(58px,1fr))!important;gap:4px!important;align-content:stretch!important;overflow:auto!important}
.global-growth-assets .market-element{position:relative;display:grid!important;grid-template-rows:auto 1fr auto;min-height:40px;padding:4px!important;border:1px solid currentColor!important;border-left:3px solid currentColor!important;background:linear-gradient(135deg,rgba(255,255,255,.055),rgba(0,0,0,.36))!important}
.market-element b{font:800 11px monospace}.market-element small{position:absolute;right:4px;top:4px;color:rgba(220,245,247,.5);font:6px monospace}.market-element em{align-self:end;font:700 8px monospace;font-style:normal}.market-element i{font:6px monospace;font-style:normal;color:rgba(205,237,240,.58);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.global-globe-controls{left:11%!important;bottom:132px!important}
@media(max-width:1180px){.global-center-console{left:34%!important;right:25%!important}.global-bottom-market{left:34%!important;right:25%!important}.global-media-column,.global-display-layers{width:23%!important}}
`;
document.head.appendChild(globalPeriodicStyle);

let globalDashboardActive = false;
let globalSavedGlobePosition = null;
let globalSavedGlobeScale = null;
let globalHoverEventSet = [];
const globalRaycaster = new THREE.Raycaster();
const globalPointer = new THREE.Vector2();
const globalHoverSphere = new THREE.Mesh(
  new THREE.SphereGeometry(temperature3DConfig.radius + 0.35, 32, 20),
  new THREE.MeshBasicMaterial({ transparent:true, opacity:0.001, depthWrite:false })
);
globalHoverSphere.name = "GLOBAL_HOVER_SPHERE";
temperature3DGroup.add(globalHoverSphere);

const globalGeoCanvas = globalDashboard.querySelector("#globalGeoCanvas");
const globalEventCanvas = globalDashboard.querySelector("#globalEventCanvas");
const globalGrowthCanvas = globalDashboard.querySelector("#globalGrowthCanvas");
const globalGrowthHistory = [];
let globalNewsLastRefresh=0,globalNewsEntries=[];
function refreshGlobalFloatingNews(force=false){if(activeMainTab!=='global'||!force&&performance.now()-globalNewsLastRefresh<60000)return;const newsBox=globalDashboard.querySelector('#globalHoverNews');if(!force&&newsBox.matches(':hover,:focus-within'))return;globalNewsLastRefresh=performance.now();newsBox.style.setProperty('--news-travel',Math.max(200,newsBox.clientHeight)+'px');const box=newsBox,pool=[...(temperatureEngine.events||[])];for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}const old=[...box.children];old.forEach(node=>{node.classList.add('global-news-leaving');setTimeout(()=>node.remove(),600)});globalNewsEntries=[];const newsSlots=Math.max(1,Math.min(3,Math.floor(box.clientHeight/150))),selected=pool.slice(0,newsSlots);selected.forEach((event,index)=>{const importance=newsImportance(event),node=document.createElement('button');node.type='button';node.className='global-news-item global-news-carousel';node.dataset.hoverTether='true';node.style.setProperty('--news-importance',importance.color);node.style.setProperty('--economy-color',importance.color);node.style.top='0';node.style.left='0';node.style.setProperty('--news-lane-delay',String(-index*36/Math.max(1,selected.length))+'s');node.innerHTML=`<div class="global-news-source">${newsCountryFlag(event)} · ${escapeHtml(event.source||'RSS')} · ${escapeHtml(event.geography?.name||'GLOBAL')}</div><div class="global-news-title">${escapeHtml(event.title||'EVENT')}</div><div class="global-news-meta">${event.date?new Date(event.date).toLocaleString():''} · ${importance.level} ${Math.round(importance.score*100)}</div>`;node.onclick=()=>openPinNewsInspector(event,'GLOBAL · FEED NEWS');box.append(node);globalNewsEntries.push({node,event})});const tallest=Math.max(1,...globalNewsEntries.map(entry=>entry.node.offsetHeight));box.style.setProperty('--news-start',(-tallest)+'px');box.style.setProperty('--news-travel',Math.max(box.clientHeight,(tallest+24)*globalNewsEntries.length-tallest)+'px');}
setInterval(()=>refreshGlobalFloatingNews(),1000);
const globalDivergenceColor=value=>value>=8?'#ff4f91':value>=6?'#ffbb55':value>=4?'#b38bff':value>=2?'#45b9ff':'#35ffd0';
let globalGeoView={zoom:1},globalGeoSector={lat:0,lon:0,nearby:[]},globalGeoPlotPoints=[];
const globalGeoPanel=globalDashboard.querySelector('.global-geo-graph');
const divergenceLegend=document.createElement('div');divergenceLegend.className='global-divergence-legend';for(const [value,label] of [[0,'0–2'],[2,'2–4'],[4,'4–6'],[6,'6–8'],[8,'8+']]){const chip=document.createElement('span');chip.style.color=globalDivergenceColor(value);chip.textContent=label;divergenceLegend.append(chip)}globalGeoPanel.append(divergenceLegend);
const graphHeader=globalGeoPanel.querySelector('.global-subtitle');graphHeader.title='Arrastrar ventana; rueda sobre gráfica para zoom; clic en un punto para consultar su noticia';graphHeader.style.cursor='move';let graphDrag=null;
graphHeader.addEventListener('pointerdown',event=>{const rect=globalGeoPanel.getBoundingClientRect();graphDrag={id:event.pointerId,x:event.clientX,y:event.clientY,left:rect.left,top:rect.top};graphHeader.setPointerCapture(event.pointerId);event.stopPropagation()});
graphHeader.addEventListener('pointermove',event=>{if(!graphDrag)return;globalGeoPanel.style.setProperty('left',Math.max(8,Math.min(innerWidth-globalGeoPanel.offsetWidth-8,graphDrag.left+event.clientX-graphDrag.x))+'px','important');globalGeoPanel.style.setProperty('top',Math.max(75,Math.min(innerHeight-globalGeoPanel.offsetHeight-100,graphDrag.top+event.clientY-graphDrag.y))+'px','important');event.preventDefault()});
graphHeader.addEventListener('pointerup',()=>graphDrag=null);graphHeader.addEventListener('pointercancel',()=>graphDrag=null);
globalGeoCanvas.addEventListener('wheel',event=>{event.preventDefault();globalGeoView.zoom=Math.max(.6,Math.min(2.5,globalGeoView.zoom*(event.deltaY<0?1.1:.9)));drawGlobalGeoSection(globalGeoSector.lat,globalGeoSector.lon,globalGeoSector.nearby)},{passive:false});
globalGeoCanvas.addEventListener('click',event=>{const rect=globalGeoCanvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top,nearest=[...globalGeoPlotPoints].sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(nearest&&Math.hypot(nearest.x-x,nearest.y-y)<24)openPinNewsInspector(nearest.event,'GLOBAL · GEOGRAPHIC GRAPH')});


function globalCanvasSize(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(10, Math.floor(rect.width * dpr));
  const h = Math.max(10, Math.floor(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width=w; canvas.height=h; }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr,0,0,dpr,0,0);
  return {ctx,w:rect.width,h:rect.height};
}

function globalAngularDistance(lat1, lon1, lat2, lon2) {
  const a1=lat1*Math.PI/180, a2=lat2*Math.PI/180;
  const dl=(lon2-lon1)*Math.PI/180;
  const c=Math.sin(a1)*Math.sin(a2)+Math.cos(a1)*Math.cos(a2)*Math.cos(dl);
  return Math.acos(Math.max(-1,Math.min(1,c))) * 180/Math.PI;
}

function getGlobalNearbyEvents(lat, lon) {
  return (temperatureEngine.events || []).map((event)=>({
    event,
    distance: globalAngularDistance(lat, lon, Number(event.geography?.lat||0), Number(event.geography?.lon||0))
  })).sort((a,b)=>a.distance-b.distance).slice(0,7);
}

function newsNeuralPath(event) {
  const text=`${event?.category||""} ${event?.title||""}`.toLowerCase();
  if (/(war|attack|crisis|crash|emergency|sanction)/.test(text)) return "AL→LH→CX";
  if (/(market|stock|price|earnings|bond|currency|crypto)/.test(text)) return "OL→SMP→CX";
  if (/(repeat|history|anniversary|pattern)/.test(text)) return "AL→MB→CRE";
  return Number(event?.divergence||0)>5.5 ? "AL→CRE→CX" : "AL→SMP→CX";
}

function updateGlobalHoverInspector(lat, lon) {
  const nearby = getGlobalNearbyEvents(lat, lon);
  globalHoverEventSet = nearby;
  const nearest = nearby[0]?.event;
  const place = nearest && nearby[0].distance < 42 ? (nearest.geography?.name || "LOCAL SECTOR") : `${lat.toFixed(1)}°, ${lon.toFixed(1)}°`;
  globalDashboard.querySelector("#globalHoverLocation").textContent = place;
  globalDashboard.querySelector("#globalHoverCoords").textContent = `${lat.toFixed(2)}° / ${lon.toFixed(2)}°`;
  drawGlobalGeoSection(lat,lon,nearby);

}

function drawGlobalGeoSection(lat, lon, nearby=globalHoverEventSet) {
  globalGeoSector={lat,lon,nearby};globalGeoPlotPoints=[];
  const {ctx,w,h}=globalCanvasSize(globalGeoCanvas);
  ctx.clearRect(0,0,w,h);
  ctx.strokeStyle=globalDivergenceColor(Math.max(0,...nearby.map(({event})=>Number(event.divergence)||0)));ctx.globalAlpha=.45;ctx.lineWidth=1;
  const rows=16, cols=20;
  function heightAt(x,z){
    let v=0;
    nearby.forEach(({event,distance},i)=>{
      const strength=Math.max(0,1-distance/48)*Math.min(1,Math.log1p(Math.max(0,Number(event.divergence||0)))/Math.log(11));
      const cx=(i%4-1.5)*.38, cz=(Math.floor(i/4)-.5)*.42;
      const d=((x-cx)**2+(z-cz)**2);
      v=Math.max(v,strength*Math.exp(-d*6));
    });
    return v;
  }
  const project=(x,z,y)=>({x:w*.52+(x*w*.31-z*w*.09)*globalGeoView.zoom, y:h*.75-(z*h*.32+y*h*.46)*globalGeoView.zoom});
  for(let rz=0;rz<=rows;rz++){
    const z=(rz/rows)*2-1; ctx.beginPath();
    for(let cx=0;cx<=cols;cx++){
      const x=(cx/cols)*2-1, y=heightAt(x,z); const p=project(x,z,y);
      if(cx===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
    } ctx.stroke();
  }
  for(let cx=0;cx<=cols;cx++){
    const x=(cx/cols)*2-1; ctx.beginPath();
    for(let rz=0;rz<=rows;rz++){
      const z=(rz/rows)*2-1, y=heightAt(x,z); const p=project(x,z,y);
      if(rz===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
    } ctx.stroke();
  }
  nearby.slice(0,4).forEach(({event,distance},i)=>{
    const strength=Math.max(.08,Math.max(0,1-distance/48)*Math.min(1,Math.log1p(Math.max(0,Number(event.divergence||0)))/Math.log(11)));
    const x=(i%4-1.5)*.38, z=(Math.floor(i/4)-.5)*.42; const p=project(x,z,strength);
    ctx.globalAlpha=1;ctx.fillStyle=globalDivergenceColor(Number(event.divergence)||0);ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;
    globalGeoPlotPoints.push({...p,event});ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();
  });
  ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.fillStyle="#a8e9ff";ctx.font="11px Arial";ctx.fillText(`SECTOR ${lat.toFixed(1)} / ${lon.toFixed(1)}`,8,12);
}

function drawGlobalEventMatrix(nearby=globalHoverEventSet) {
  if(!globalEventCanvas)return;
  const {ctx,w,h}=globalCanvasSize(globalEventCanvas); ctx.clearRect(0,0,w,h);
  ctx.strokeStyle="rgba(0,229,255,.09)";ctx.lineWidth=.6;
  for(let x=0;x<w;x+=24){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
  for(let y=0;y<h;y+=18){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  nearby.slice(0,7).forEach(({event},i)=>{
    const d=Math.min(10,Number(event.divergence||0)); const ex=Number(event.economicWeight||0);
    const x=18+(i/(Math.max(1,nearby.length-1)))*(w-36); const y=h-12-(d/10)*(h-26);
    ctx.strokeStyle="rgba(0,229,255,.42)";ctx.beginPath();ctx.moveTo(x,h-10);ctx.lineTo(x,y);ctx.stroke();
    ctx.fillStyle=d>7?"#ff4141":d>4?"#f1bd45":"#35ff88";ctx.fillRect(x-2,y-2,4,4);
    ctx.fillStyle="rgba(210,241,244,.42)";ctx.font="6px Arial";ctx.fillText(`${ex.toFixed(1)}`,x+4,y+2);
  });
}

function drawGlobalGrowth() {
  const values = Object.values(marketState.assets || {}).map(a=>Number(a?.change||0)).filter(Number.isFinite);
  const composite = values.length ? values.reduce((a,b)=>a+b,0)/values.length : 0;
  if (!globalGrowthHistory.length || performance.now()-(globalGrowthHistory.at(-1)?.t||0)>1600) {
    globalGrowthHistory.push({t:performance.now(),v:composite}); if(globalGrowthHistory.length>70)globalGrowthHistory.shift();
  }
  globalDashboard.querySelector("#globalGrowthNumber").textContent=`${composite>=0?"+":""}${composite.toFixed(2)}%`;
  const assetPanel=globalDashboard.querySelector('#globalGrowthAssets');
  if(assetPanel){
    const now=performance.now(), available=Object.keys(marketState.assets||{}).filter(symbol=>marketState.assets[symbol]);
    while(assetPanel.children.length<Math.min(8,available.length)){
      const item=document.createElement('button');item.type='button';item.className='market-element global-market-stable';item.innerHTML='<span class="global-asset-icon"></span><b></b><i></i><em></em>';
      item.onclick=()=>{const symbol=item.dataset.symbol,quote=marketState.assets?.[symbol]||{};openPinNewsInspector({title:symbol.toUpperCase()+' ? MARKET',source:'MARKET QUOTE',assets:[symbol],date:quote.quoteTime||marketState.quoteTime,marketData:{price:quote.price,change:quote.change},geography:{name:'MARKET'},link:'https://finance.yahoo.com/quote/'+encodeURIComponent(symbol)},'GLOBAL ? STOCK GROWTH')};assetPanel.append(item);
    }
    for(const item of assetPanel.children){
      if(!available.includes(item.dataset.symbol)){
        const occupied=[...assetPanel.children].filter(other=>other!==item).map(other=>other.dataset.symbol);
        const choices=available.filter(symbol=>!occupied.includes(symbol));
        if(choices.length)item.dataset.symbol=choices[0];
      }
      const symbol=item.dataset.symbol,quote=marketState.assets?.[symbol]||{},value=Number(quote.change||0),price=Number(quote.price||0);
      if(item.dataset.iconSymbol!==symbol){item.querySelector('.global-asset-icon').innerHTML=assetIconMarkup(symbol);item.dataset.iconSymbol=symbol;}
      item.style.color=value>.02?'#5dffb0':value<-.02?'#ff5577':'#ffe45c';item.querySelector('b').textContent=(symbol||'').toUpperCase();item.querySelector('i').textContent=price?price.toLocaleString(undefined,{maximumFractionDigits:2}):'NO PRICE';item.querySelector('em').textContent=(value>=0?'+':'')+value.toFixed(2)+'%';
    }
  }

  const {ctx,w,h}=globalCanvasSize(globalGrowthCanvas);ctx.clearRect(0,0,w,h);
  ctx.strokeStyle="rgba(0,229,255,.08)";ctx.lineWidth=.6; for(let y=10;y<h;y+=16){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  if(globalGrowthHistory.length>1){const vals=globalGrowthHistory.map(x=>x.v); const mn=Math.min(-.2,...vals), mx=Math.max(.2,...vals);ctx.strokeStyle=composite>=0?'#5dffb0':'#ff5577';ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=8;ctx.lineWidth=1.5;ctx.beginPath();globalGrowthHistory.forEach((p,i)=>{const x=i/(globalGrowthHistory.length-1)*(w-14)+7;const y=h-8-(p.v-mn)/(mx-mn)*(h-18);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});ctx.stroke();}
}

const globalClockZones=temperatureClockZones;
const globalClockTrack=globalDashboard.querySelector('.global-clock-track');
globalClockTrack.innerHTML=globalClockZones.map(([city,zone],index)=>`<div class="global-clock-item" data-global-clock-index="${index}"><small>${escapeHtml(city)}</small><strong>--:--:--</strong></div>`).join('');
function updateGlobalTimes(){const now=new Date(),current=(Math.floor(performance.now()/16000)*2)%globalClockZones.length;globalClockTrack.querySelectorAll('[data-global-clock-index]').forEach(item=>{const index=Number(item.dataset.globalClockIndex);const slot=index===current?0:index===(current+1)%globalClockZones.length?1:-1;item.dataset.globalClockActive=String(slot>=0);item.style.setProperty('--clock-slot',String(Math.max(0,slot)));item.querySelector('strong').textContent=new Intl.DateTimeFormat('en-GB',{timeZone:globalClockZones[index][1],hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(now)})}
setInterval(updateGlobalTimes,1000); updateGlobalTimes();

const globalWeatherCities=[
  ["MADRID",40.4168,-3.7038],["BARCELONA",41.3874,2.1686],["JEREZ",36.6850,-6.1261],["LONDON",51.5072,-0.1276],["MANCHESTER",53.4808,-2.2426],["EDINBURGH",55.9533,-3.1883]
];
function globalWeatherIcon(code){if(code===0)return"CLEAR";if([1,2,3].includes(code))return"CLOUD";if([45,48].includes(code))return"FOG";if(code>=51&&code<=67)return"RAIN";if(code>=71&&code<=77)return"SNOW";if(code>=80&&code<=82)return"SHOWERS";if(code>=95)return"STORM";return"WX";}
async function updateGlobalWeather(){
  try{
    const rows=await Promise.all(globalWeatherCities.map(async([name,lat,lon])=>{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`);const j=await r.json();return `${name} ${Math.round(Number(j.current?.temperature_2m||0))}° ${globalWeatherIcon(Number(j.current?.weather_code||0))}`;}));
    const track=globalDashboard.querySelector("#globalWeatherTrack"); if(track)track.textContent=`SPAIN · ${rows.slice(0,3).join("   ◆   ")}   ◆   UNITED KINGDOM · ${rows.slice(3).join("   ◆   ")}   ◆   `+rows.join("   ◆   ");
  }catch(e){console.warn("GLOBAL WEATHER:",e);}
}
updateGlobalWeather(); setInterval(updateGlobalWeather,15*60*1000);

globalDashboard.querySelectorAll(".global-globe-mode").forEach((button)=>button.addEventListener("click",()=>{
  const mode=button.dataset.globalMode; setTemperature3DMode(mode); globalDashboard.querySelectorAll(".global-globe-mode").forEach(b=>b.classList.toggle("active",b===button));
}));

const globalLayerState = { interaction:true, media:true, weather:true, growth:true };
const globalInteractionScene = globalDashboard.querySelector(".global-center-console");
const globalMediaColumn = globalDashboard.querySelector(".global-media-column");
const globalMediaTitle = globalDashboard.querySelector(".global-media-title");
const globalMediaCards = [...globalDashboard.querySelectorAll(".global-media-card")];
const globalOpacityControl = globalDashboard.querySelector(".global-opacity-control");
const globalAffiliateTitle=globalMediaColumn.querySelector('.affiliate-data-card');if(globalAffiliateTitle)globalMediaColumn.insertBefore(globalAffiliateTitle,globalOpacityControl);
globalDashboard.append(globalDashboard.querySelector('.global-weather-time'));

const globalWeatherPanel = globalDashboard.querySelector(".global-weather-time");
const globalGrowthPanel = globalDashboard.querySelector(".global-bottom-market");
const globalMediaOpacity=globalDashboard.querySelector("#globalMediaOpacity");
globalMediaOpacity.addEventListener("input",()=>{const value=Number(globalMediaOpacity.value)/100;globalDashboard.style.setProperty("--global-video-opacity",String(value));globalMediaOpacity.nextElementSibling.value=`${globalMediaOpacity.value}%`;});
const GLOBAL_GLOBE_DOCKED_X = -10.15;
const GLOBAL_GLOBE_DOCKED_SCALE = 0.42;
const GLOBAL_GLOBE_CENTER_X = 0;
const GLOBAL_GLOBE_CENTER_SCALE = 0.58;

function updateGlobalGlobeLayout(){if(!globalDashboardActive)return;temperature3DGroup.position.set(GLOBAL_GLOBE_CENTER_X,.05,0);temperature3DGroup.scale.setScalar(.50);globalDashboard.querySelector('.global-globe-controls').style.left='50%';layoutGlobalPanels();}
globalDashboard.append(globalDashboard.querySelector('.global-time-row'));
function layoutGlobalPanels(){const tabs=document.querySelector('.main-tabs')?.getBoundingClientRect(),top=(tabs?.bottom||60)+8;globalDashboard.style.setProperty('--global-toolbar-top',top+'px');const toolbar=globalDashboard.querySelector('.global-display-layers'),mediaTop=top+(toolbar.offsetHeight||54)+12;globalDashboard.style.setProperty('--global-media-top',mediaTop+'px');let width=innerWidth*.23;const cards=[...globalMediaColumn.querySelectorAll('.global-media-card')],videos=cards.filter(card=>card.querySelector('iframe'));for(let pass=0;pass<2;pass++){globalDashboard.style.setProperty('--global-media-width',width+'px');const overhead=[...globalMediaColumn.children].reduce((sum,element)=>{const style=getComputedStyle(element),margin=parseFloat(style.marginTop||0)+parseFloat(style.marginBottom||0);if(element.querySelector('iframe'))return sum+[...element.children].filter(child=>child.tagName!=='IFRAME').reduce((v,child)=>v+child.getBoundingClientRect().height,0)+margin;return sum+element.getBoundingClientRect().height+margin},0);const available=Math.max(100,innerHeight-mediaTop-180-overhead);width=Math.max(100,Math.min(innerWidth*.23,available*16/(9*Math.max(1,videos.length))))}globalDashboard.style.setProperty('--global-media-width',width+'px');const last=videos.at(-1);if(last)globalDashboard.style.setProperty('--global-clock-top',(last.getBoundingClientRect().bottom+12)+'px');}
addEventListener('resize',()=>{if(globalDashboardActive){layoutGlobalPanels();drawGlobalGeoSection(globalGeoSector.lat,globalGeoSector.lon,globalGeoSector.nearby)}});

globalDashboard.querySelectorAll("[data-global-layer]").forEach((input)=>{
  input.addEventListener("change",()=>{
    const layer=input.dataset.globalLayer;
    globalLayerState[layer]=input.checked;
    if(layer==="interaction") {
      globalInteractionScene.style.display=input.checked?"":"none";
      updateGlobalGlobeLayout();
    }
    if(layer==="media") {
      globalMediaColumn.hidden=!input.checked;if(input.checked)requestAnimationFrame(layoutGlobalPanels);
      globalMediaTitle.style.display=input.checked?"":"none";
      globalOpacityControl.style.display=input.checked?"":"none";
      globalMediaCards.forEach((card)=>card.style.display=input.checked?"":"none");
    }
    if(layer==="weather") globalWeatherPanel.style.display=input.checked?"":"none";
    if(layer==="growth") globalGrowthPanel.style.display=input.checked?"":"none";
  });
});

let contentOrganizerScope="global";
function organizerRows(scope){
  const selector=scope==="temperature"?"[data-temperature-layer]":"[data-global-layer]";
  const source=scope==="temperature"?temperatureLayersPanel:globalDashboard;
  return [...source.querySelectorAll(selector)].map(input=>({input,key:input.dataset.temperatureLayer||input.dataset.globalLayer,label:input.nextElementSibling?.textContent||input.dataset.temperatureLayer||input.dataset.globalLayer}));
}
function openContentOrganizer(scope="global"){
  contentOrganizerScope=scope;
  let box=document.querySelector("#contentOrganizerRCT");
  if(!box){box=document.createElement("section");box.id="contentOrganizerRCT";box.className="content-organizer-rct";document.body.appendChild(box);}
  const render=()=>{box.dataset.scope=contentOrganizerScope;const rows=organizerRows(contentOrganizerScope);box.innerHTML=`<header><div><b>CONTENT ORGANIZER · ${contentOrganizerScope.toUpperCase()}</b><small>RCT DISPLAY MANAGEMENT · DATA IS NOT DELETED</small></div><button type="button" data-organizer-close>×</button></header><nav><button data-organizer-tab="global" class="${contentOrganizerScope==='global'?'active':''}">GLOBAL</button><button data-organizer-tab="temperature" class="${contentOrganizerScope==='temperature'?'active':''}">TEMPERATURE</button></nav><div class="content-organizer-list">${rows.map(({key,label,input})=>`<label><span>${escapeHtml(label)}</span><input type="checkbox" data-organizer-toggle="${escapeHtml(key)}" ${input.checked?'checked':''}></label>`).join('')}</div><footer><button data-organizer-all="on">SHOW ALL</button><button data-organizer-all="off">HIDE OPTIONAL</button></footer>`;box.querySelector('[data-organizer-close]').onclick=()=>box.remove();box.querySelectorAll('[data-organizer-tab]').forEach(button=>button.onclick=()=>{contentOrganizerScope=button.dataset.organizerTab;render()});box.querySelectorAll('[data-organizer-toggle]').forEach(toggle=>toggle.onchange=()=>{const row=organizerRows(contentOrganizerScope).find(item=>item.key===toggle.dataset.organizerToggle);if(row&&row.input.checked!==toggle.checked)row.input.click()});box.querySelectorAll('[data-organizer-all]').forEach(button=>button.onclick=()=>{const enabled=button.dataset.organizerAll==='on';organizerRows(contentOrganizerScope).forEach(({input,key})=>{const protectedLayer=key==='news'||key==='needles';const desired=enabled||(protectedLayer&&contentOrganizerScope==='temperature');if(input.checked!==desired)input.click()});render()});};
  render();
}
document.querySelectorAll('.open-content-organizer').forEach(button=>button.onclick=()=>openContentOrganizer(button.dataset.organizerScope));
const organizerStyle=document.createElement('style');organizerStyle.textContent=`.open-content-organizer{width:100%;margin:3px 0 6px;padding:6px;border:1px solid rgba(53,255,136,.45);background:rgba(1,18,12,.85);color:#55ff9a;font:800 8px Arial;letter-spacing:.1em}.content-organizer-rct{position:fixed;left:24px;right:auto;top:80px;max-height:calc(100dvh - 180px);overflow:auto;z-index:14000;width:360px;max-width:calc(100vw - 40px);border:1px solid #55ff9a;background:rgba(1,9,7,.98);color:#dffff1;font:11px Arial;box-shadow:0 12px 40px #000}.content-organizer-rct>header{display:flex;justify-content:space-between;padding:9px;border-bottom:1px solid rgba(85,255,154,.3);background:#063c2e}.content-organizer-rct header small{display:block;margin-top:2px;color:#84b9a6;font-size:7px}.content-organizer-rct header button{border:1px solid #b8ffe0;background:transparent;color:#fff}.content-organizer-rct nav{display:flex;padding:7px;gap:5px}.content-organizer-rct nav button,.content-organizer-rct footer button{padding:6px 9px;border:1px solid rgba(85,255,154,.35);background:#02140e;color:#8ddfbe;font:800 8px Arial}.content-organizer-rct nav button.active{color:#fff;background:#0b5943}.content-organizer-list{padding:0 10px 8px}.content-organizer-list label{display:flex;justify-content:space-between;align-items:center;padding:8px 4px;border-bottom:1px solid rgba(85,255,154,.13);letter-spacing:.08em}.content-organizer-list input{accent-color:#35ff88}.content-organizer-rct footer{display:flex;gap:6px;padding:9px;border-top:1px solid rgba(85,255,154,.2)}`;document.head.appendChild(organizerStyle);

renderer.domElement.addEventListener("pointermove",(event)=>{
  if(activeMainTab!=="global" || temperature3DDragging)return;
  globalPointer.x=(event.clientX/window.innerWidth)*2-1; globalPointer.y=-(event.clientY/window.innerHeight)*2+1;
  globalRaycaster.setFromCamera(globalPointer,camera); const hits=globalRaycaster.intersectObject(globalHoverSphere,false); if(!hits.length)return;
  const local=temperature3DGroup.worldToLocal(hits[0].point.clone()); const r=Math.max(.001,local.length()); const lat=Math.asin(local.y/r)*180/Math.PI; const lon=Math.atan2(local.x,local.z)*180/Math.PI; updateGlobalHoverInspector(lat,lon);
});

function clearGlobalPinHover(){for(const entry of temperatureNeedleEntries)entry.pinHovered=false;for(const entry of globalResourceEntries)entry.line.visible=entry.element.matches(':hover');}
renderer.domElement.addEventListener('pointerleave',clearGlobalPinHover);
renderer.domElement.addEventListener('pointermove',event=>{
  clearGlobalPinHover();if(activeMainTab!=='global'||temperature3DDragging)return;
  temperature3DGroup.updateWorldMatrix(true,true);
  globalPointer.set(event.clientX/innerWidth*2-1,-event.clientY/innerHeight*2+1);
  globalRaycaster.setFromCamera(globalPointer,camera);
  const hit=globalRaycaster.intersectObjects(globalResourceEntries.map(entry=>entry.marker),false)[0];
  if(hit){const entry=globalResourceEntries.find(entry=>entry.marker===hit.object);if(entry)entry.line.visible=true;}
  let nearest=null,best=18;
  for(const entry of temperatureNeedleEntries){const projected=temperature3DGroup.localToWorld(entry.point.clone()).project(camera);if(projected.z<-1||projected.z>1)continue;const distance=Math.hypot((projected.x*.5+.5)*innerWidth-event.clientX,(-projected.y*.5+.5)*innerHeight-event.clientY);if(distance<best){best=distance;nearest=entry;}}
  if(nearest)nearest.pinHovered=true;
});
let globalPinPointerStart=null;
renderer.domElement.addEventListener('pointerdown',event=>{if(activeMainTab==='global')globalPinPointerStart={x:event.clientX,y:event.clientY};});
renderer.domElement.addEventListener('pointerup',event=>{if(activeMainTab!=='global'||!globalPinPointerStart||Math.hypot(event.clientX-globalPinPointerStart.x,event.clientY-globalPinPointerStart.y)>6)return;globalPinPointerStart=null;globalPointer.set(event.clientX/innerWidth*2-1,-event.clientY/innerHeight*2+1);temperature3DGroup.updateWorldMatrix(true,true);globalRaycaster.setFromCamera(globalPointer,camera);const hits=globalRaycaster.intersectObjects(globalResourceEntries.map(e=>e.marker).filter(Boolean),false);if(hits.length){const entry=globalResourceEntries.find(e=>e.marker===hits[0].object);if(entry){openGlobalResourceMarketWindow(entry.item);return}}let nearest=null,best=20;for(const entry of temperatureNeedleEntries){const projected=temperature3DGroup.localToWorld(entry.point.clone()).project(camera);if(projected.z<-1||projected.z>1)continue;const distance=Math.hypot((projected.x*.5+.5)*innerWidth-event.clientX,(-projected.y*.5+.5)*innerHeight-event.clientY);if(distance<best){best=distance;nearest=entry}}if(nearest)openPinNewsInspector(nearest.event,'GLOBAL · NEWS PIN');});
function enterGlobalDashboard(){
  globalDashboardActive=true;document.body.classList.add("helix-global-static");globalDashboard.style.display="block";
  globalSavedGlobePosition=temperature3DGroup.position.clone(); globalSavedGlobeScale=temperature3DGroup.scale.clone();
  updateGlobalGlobeLayout();
  setTemperature3DMode("map");refreshGlobalFloatingNews(true);
  globalDashboard.querySelectorAll(".global-globe-mode").forEach(b=>b.classList.toggle("active",b.dataset.globalMode==="map"));
  temperatureLabels.style.display="none";temperatureNeedlesGroup.visible=temperatureLayerState.needles;temperatureNeedleCaptions.style.display=temperatureLayerState.needleCaptions?"":"none";
  if((temperatureEngine.events||[]).length){const e=temperatureEngine.events[0];updateGlobalHoverInspector(Number(e.geography?.lat||0),Number(e.geography?.lon||0));} else {drawGlobalGeoSection(0,0,[]);}
}
function leaveGlobalDashboard(){
  if(!globalDashboardActive)return;document.body.classList.remove("helix-global-static");globalDashboardActive=false; globalDashboard.style.display="none";
  if(globalSavedGlobePosition)temperature3DGroup.position.copy(globalSavedGlobePosition); if(globalSavedGlobeScale)temperature3DGroup.scale.copy(globalSavedGlobeScale);
}

// ======================================================
// TEMPERATURE 3D INIT
// ======================================================

temperature3DGroup.visible =
  false;

// ======================================================
// MAIN TAB CONTROL
// ======================================================

function restoreLayers() {

  document
    .querySelectorAll(
      ".layer-row input"
    )
    .forEach(
      (
        checkbox
      ) => {

        const element =
          getLayerElement(
            checkbox.dataset.layer
          );


        if (
          !element
        ) {

          return;

        }


        element.style.display =
          checkbox.checked
            ? ""
            : "none";

      }
    );

}


function hideLayersForTemperature() {

  interpretationPanel.style.visibility =
    "hidden";


  marketTicker.style.visibility =
    "hidden";


  newsTicker.style.visibility =
    "hidden";


  helixLabels.style.visibility =
    "hidden";


  layersPanel.style.visibility =
    "hidden";


  if (
    radar?.canvas
  ) {

    radar.canvas.style.visibility =
      "hidden";

  }

}


function restoreMainView() {

  interpretationPanel.style.visibility =
    "";


  marketTicker.style.visibility =
    "";


  newsTicker.style.visibility =
    "";


  helixLabels.style.visibility =
    "";


  layersPanel.style.visibility =
    "";


  if (
    radar?.canvas
  ) {

    radar.canvas.style.visibility =
      "";

  }


  restoreLayers();

}


function showMainTab(
  tab
) {

  activeMainTab =
    tab;
  if (tab === "temperature") layoutTemperatureModeControls();
  document.querySelectorAll(".economy-globe-labels").forEach(node=>{node.hidden=tab!=="temperature";});


  mainTabs
    .querySelectorAll(
      ".main-tab"
    )
    .forEach(
      (
        button
      ) => {

        button.classList.toggle(
          "active",
          button.dataset.tab ===
            tab
        );

      }
    );


  leaveGlobalDashboard();
  organismDashboard.hide();

  if (["market", "brain", "connectome", "full-connectome", "organism", "life", "memory", "lab", "multidimensional", "systems", "admin", "opportunities", "autotrade", "hive", "superinstance", "gamedevs", "economy", "eagle-eye", "portfolio", "dev-assets"].includes(tab)) {
    temperaturePanel.style.display = "none";
    renderer.domElement.style.visibility = "hidden";
    hideLayersForTemperature();
    temperatureLayersPanel.style.display = "none";
    temperatureWorldClocks.style.display = "none";
    temperatureNeedleCaptions.style.display = "none";
    temperatureMediaAffiliates.style.display = "none";
    temperatureMiniHelix.visible = false;
    organismDashboard.show(tab);
    return;
  }

  if (
    tab ===
    "global"
  ) {

    temperaturePanel.style.display = "none";
    renderer.domElement.style.visibility = "visible";
    hideLayersForTemperature();
    syncTemperature3DState();

    temperatureLayersPanel.style.display = "none";
    temperatureWorldClocks.style.display = "none";
    temperatureNeedleCaptions.style.display = "block";
    temperatureLabels.style.display = "";
    temperatureNeedlesGroup.visible = true;
    temperatureMediaAffiliates.style.display = "none";
    temperatureMiniHelix.visible = false;

    enterGlobalDashboard();
    return;
  }


  if (
    tab ===
    "temperature"
  ) {

    temperaturePanel.style.display =
      "flex";


    renderer.domElement.style.visibility =
      "visible";


    hideLayersForTemperature();


    syncTemperature3DState();

    temperatureLayersPanel.style.display = "block";
    temperatureWorldClocks.style.display = temperatureLayerState.clocks ? "flex" : "none";
    temperatureNeedleCaptions.style.display = temperatureLayerState.needleCaptions ? "block" : "none";
    temperatureMediaAffiliates.style.display = temperatureLayerState.media ? "block" : "none";
    temperatureMiniHelix.visible = temperatureLayerState.miniHelix;

    return;

  }


  temperaturePanel.style.display =
    "none";


  renderer.domElement.style.visibility =
    "visible";


  syncTemperature3DState();

  temperatureLayersPanel.style.display = "none";
  temperatureWorldClocks.style.display = "none";
  temperatureNeedleCaptions.style.display = "none";
  temperatureMediaAffiliates.style.display = "none";
  temperatureMiniHelix.visible = false;

  restoreMainView();

}


mainTabs
  .querySelectorAll(
    ".main-tab"
  )
  .forEach(
    (
      button
    ) => {

      button.addEventListener(
        "click",
        () => {

          showMainTab(
            button.dataset.tab
          );

        }
      );

    }
  );

document.addEventListener("keydown",(event)=>{
  const target=event.target;
  if(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement||target instanceof HTMLSelectElement)return;
  if(document.querySelector(".grid-control-deck:not(.closed)"))return;
  const tabs=[...mainTabs.querySelectorAll(".main-tab")];
  const current=Math.max(0,tabs.findIndex(button=>button.dataset.tab===activeMainTab));
  if(event.key==="ArrowLeft"||event.key==="ArrowRight"){
    event.preventDefault();const delta=event.key==="ArrowRight"?1:-1;const next=tabs[(current+delta+tabs.length)%tabs.length];next.focus();showMainTab(next.dataset.tab);
  } else if(event.key==="ArrowDown"||event.key==="ArrowUp"){
    event.preventDefault();window.scrollBy({top:event.key==="ArrowDown"?160:-160,behavior:"smooth"});
    const visible=document.querySelector('.bio-root[style*="display: block"]');if(visible)visible.scrollBy({top:event.key==="ArrowDown"?160:-160,behavior:"smooth"});
  }
});


showMainTab(
  "organism"
);
mountStrategyOperationMode(organism);
const strategyLab=mountStrategyLab(organism);
const controlDeck=mountControlDeck(tab=>showMainTab(tab),{strategyLabButton:strategyLab.button,openFloating:plugin=>organismDashboard.openPluginFloating(plugin),getSnapshot:()=>organism.snapshot(),getGameDevs:()=>organism.gameDevs,getEconomy:()=>organismDashboard.economyPanel.bridge,toggleFullscreen:()=>immersiveUI.button.click()});
organismDashboard.superInstance.mountMenuControl(mainTabs);
installMenuKeyboardNavigation();
// Keep section navigation available inside the app.
immersiveUI.button.remove();
const navigateDeckHash=()=>{
 const tab=decodeURIComponent(location.hash.slice(1));
 if(DECK_MODULES.some(item=>item.tab===tab)){showMainTab(tab);controlDeck.classList.add('closed');}
};
addEventListener('hashchange',navigateDeckHash);
addEventListener('popstate',navigateDeckHash);
navigateDeckHash();

window.__DNA_BOOT_STAGE = "ULTIMATE_READY";
window.dispatchEvent(new CustomEvent("dna-ultimate-ready"));


// ======================================================
// TEMPERATURE ZOOM
// ======================================================

temperatureSurface.addEventListener(
  "wheel",
  (
    event
  ) => {

    event.preventDefault();


    const direction =
      event.deltaY < 0
        ? 1
        : -1;


    temperatureEngine.zoom =
      Math.min(

        Math.max(

          temperatureEngine.zoom +

          direction *
          0.08,

          0.65

        ),

        2.20

      );


    temperatureSurface.style.transform =
      `translate(-50%, -50%) scale(${temperatureEngine.zoom})`;

  },
  {
    passive:
      false
  }
);


// ======================================================
// TEMPERATURE RESIZE
// ======================================================

window.addEventListener(
  "resize",
  () => {

    redrawTemperature();

  }
);

// ======================================================
// TICKER DATA
// ======================================================

function updateTicker(
  assets
) {

  if (
    !assets
  ) {

    return;

  }


  const symbols = [

    "spy",
    "qqq",
    "vix",
    "gld",
    "tlt",
    "btc",
    "ibex",
    "ftse",
    "dax",
    "cac",
    "eurostoxx"

  ];


  for (
    const symbol of symbols
  ) {

    const asset =
      assets[
        symbol
      ];


    if (
      !asset
    ) {

      continue;

    }


    const price =
      Number(
        asset.price
      );


    const change =
      Number(
        asset.change
      );


    const priceText =
      Number.isFinite(
        price
      )

        ? price.toLocaleString(
            "en-US",
            {
              minimumFractionDigits:
                2,

              maximumFractionDigits:
                2
            }
          )

        : "—";


    const changeText =
      Number.isFinite(
        change
      )

        ? `${
            change >= 0
              ? "+"
              : ""
          }${change.toFixed(2)}%`

        : "—";


    document
      .querySelectorAll(
        `[data-ticker="${symbol}"]`
      )
      .forEach(
        (
          element
        ) => {

          element.textContent =
            priceText;

        }
      );


    document
      .querySelectorAll(
        `[data-ticker-copy="${symbol}"]`
      )
      .forEach(
        (
          element
        ) => {

          element.textContent =
            priceText;

        }
      );


    document
      .querySelectorAll(
        `[data-change="${symbol}"]`
      )
      .forEach(
        (
          element
        ) => {

          element.textContent =
            changeText;


          element.style.color =
            change >= 0
              ? "#39ff88"
              : "#ff4d8d";

        }
      );


    document
      .querySelectorAll(
        `[data-change-copy="${symbol}"]`
      )
      .forEach(
        (
          element
        ) => {

          element.textContent =
            changeText;


          element.style.color =
            change >= 0
              ? "#39ff88"
              : "#ff4d8d";

        }
      );

  }

}


// ======================================================
// NEWS RENDER
// ======================================================

function escapeHtml(
  value = ""
) {

  return readableNewsText(
    value
  )

    .replace(
      /&/g,
      "&amp;"
    )

    .replace(
      /</g,
      "&lt;"
    )

    .replace(
      />/g,
      "&gt;"
    )

    .replace(
      /"/g,
      "&quot;"
    )

    .replace(
      /'/g,
      "&#039;"
    );

}


function renderNews(
  news
) {

  const containers =
    document.querySelectorAll(
      ".news-content"
    );


  if (
    !Array.isArray(
      news
    ) ||
    news.length ===
      0
  ) {

    containers.forEach(
      (
        container
      ) => {

        container.innerHTML = `

          <span
            class="news-loading"
          >
            NEWS FEED UNAVAILABLE
          </span>

        `;

      }
    );


    return;

  }


  const html =
    news
      .map(
        (
          item
        ) => {

          const source =
            escapeHtml(
              item.source ||
              "NEWS"
            );


          const title =
            escapeHtml(
              item.title ||
              ""
            );


          return `

            <span
              class="news-item"
            >

              <span
                class="news-source"
              >
                ${source}
              </span>


              <span
                class="news-title"
              >
                ${title}
              </span>


              <span
                class="news-separator"
              >
                ◆
              </span>

            </span>

          `;

        }
      )
      .join("");


  containers.forEach(
    (
      container
    ) => {

      container.innerHTML =
        html;

    }
  );

}


// ======================================================
// NEWS UPDATE
// ======================================================

async function updateNews() {

  try {

    const response =
      await fetch(
        "http://127.0.0.1:3001/news"
      );


    if (
      !response.ok
    ) {

      throw new Error(
        `News API error: ${response.status}`
      );

    }


    const data =
      await response.json();


    const news =
      Array.isArray(
        data?.news
      )

        ? data.news

        : [];

    organism.ingestNews(news);
    organism.step(marketState);
    organismDashboard.render();


    /*
     * Mantener la velocidad visual original del ticker:
     * el ticker sigue mostrando 40 titulares, como antes de
     * usar fuentes editoriales directas. TEMPERATURE recibe
     * el pool completo y lo distribuye en 1000 canales sensoriales.
     */
    renderNews(
      news.slice(0, 40)
    );


    /*
     * La misma información RSS
     * alimenta TEMPERATURE.
     */

    if (
      typeof
        updateTemperatureSurface ===
      "function"
    ) {

      updateTemperatureSurface(
        news
      );

    }

  } catch (
    error
  ) {

    console.error(
      "NEWS ERROR:",
      error
    );


    renderNews(
      []
    );


    if (
      typeof
        updateTemperatureSurface ===
      "function"
    ) {

      updateTemperatureSurface(
        []
      );

    }

  }

}


// ======================================================
// LIVE MARKET DATA
// ======================================================

let marketUpdateInFlight=false;
async function updateMarketData() {
  if(marketUpdateInFlight)return; marketUpdateInFlight=true;

  try {

    const response =
      await fetch(
        "http://127.0.0.1:3001/market",{signal:AbortSignal.timeout(20000)}
      );


    if (
      !response.ok
    ) {

      throw new Error(
        `Market API error: ${response.status}`
      );

    }


    const data =
      await response.json();


    updateTicker(
      data.assets
    );


    updateMarketState(
      marketState,
      data
    );


    helix.setFinancialState(
      marketState
    );


    updateInterpretation();

    organism.step(marketState);

    radar.update(
      marketState, organism.snapshot()
    );
    organismDashboard.render();


    /*
     * Actualizamos TEMPERATURE
     * con el mercado nuevo.
     */

    updateTemperatureSurface();

  } catch (
    error
  ) {

    console.error(
      "MARKET DATA ERROR:",
      error
    );

  } finally { marketUpdateInFlight=false; }

}


// ======================================================
// INITIAL STATE
// ======================================================

helix.setFinancialState(
  marketState
);


updateInterpretation();

organism.step(marketState);

radar.update(
  marketState, organism.snapshot()
);
organismDashboard.render();


// ======================================================
// INITIAL MARKET UPDATE
// ======================================================

updateMarketData();
// V8.26 fast quote polling: reacts to genuinely new timestamps; no synthetic quotes.
setInterval(updateMarketData, 3000);


// ======================================================
// INITIAL NEWS UPDATE
// ======================================================

updateNews();


// ======================================================
// PERIODIC NEWS UPDATE
// ======================================================

setInterval(
  updateNews,
  5 * 60 * 1000
);


// ======================================================
// ARCball STATE
// ======================================================

let dragging =
  false;


const arcballStart =
  new THREE.Vector3();


const arcballCurrent =
  new THREE.Vector3();


const dragQuaternion =
  new THREE.Quaternion();


const startQuaternion =
  new THREE.Quaternion();


// ======================================================
// ARCball VECTOR
// ======================================================

function getArcballVector(
  clientX,
  clientY
) {

  const rect =
    renderer.domElement
      .getBoundingClientRect();


  const x =
    (
      (
        clientX -
        rect.left
      ) /
      rect.width
    ) *
      2 -
      1;


  const y =
    -(
      (
        (
          clientY -
          rect.top
        ) /
        rect.height
      ) *
        2 -
        1
    );


  const lengthSquared =
    x * x +
    y * y;


  if (
    lengthSquared <=
    1
  ) {

    return new THREE.Vector3(

      x,

      y,

      Math.sqrt(
        1 -
        lengthSquared
      )

    ).normalize();

  }


  const length =
    Math.sqrt(
      lengthSquared
    );


  return new THREE.Vector3(

    x /
      length,

    y /
      length,

    0

  );

}


// ======================================================
// POINTER DOWN
// ======================================================

renderer.domElement.addEventListener(
  "pointerdown",
  (
    event
  ) => {

    if (
      event.button !==
      0
    ) {

      return;

    }


    dragging =
      true;


    startQuaternion.copy(
      helix.group.quaternion
    );


    arcballStart.copy(
      getArcballVector(
        event.clientX,
        event.clientY
      )
    );


    renderer.domElement.setPointerCapture(
      event.pointerId
    );

  }
);


// ======================================================
// POINTER MOVE
// ======================================================

renderer.domElement.addEventListener(
  "pointermove",
  (
    event
  ) => {

    if (
      !dragging
    ) {

      return;

    }


    arcballCurrent.copy(
      getArcballVector(
        event.clientX,
        event.clientY
      )
    );


    const axis =
      new THREE.Vector3()
        .crossVectors(
          arcballStart,
          arcballCurrent
        );


    const dot =
      THREE.MathUtils.clamp(

        arcballStart.dot(
          arcballCurrent
        ),

        -1,
        1

      );


    if (
      axis.lengthSq() <
      0.0000001
    ) {

      return;

    }


    axis.normalize();


    const angle =
      Math.acos(
        dot
      );


    dragQuaternion.setFromAxisAngle(
      axis,
      angle
    );


    helix.group.quaternion
      .copy(
        startQuaternion
      )
      .premultiply(
        dragQuaternion
      );

  }
);


// ======================================================
// POINTER UP
// ======================================================

renderer.domElement.addEventListener(
  "pointerup",
  (
    event
  ) => {

    dragging =
      false;


    try {

      renderer.domElement.releasePointerCapture(
        event.pointerId
      );

    } catch {

      // Nada que hacer

    }

  }
);


// ======================================================
// POINTER CANCEL
// ======================================================

renderer.domElement.addEventListener(
  "pointercancel",
  () => {

    dragging =
      false;

  }
);


// ======================================================
// CONTEXT MENU
// ======================================================

renderer.domElement.addEventListener(
  "contextmenu",
  (
    event
  ) => {

    event.preventDefault();

  }
);


// ======================================================
// CAMERA ZOOM
// ======================================================

renderer.domElement.addEventListener(
  "wheel",
  (
    event
  ) => {

    camera.position.z =
      THREE.MathUtils.clamp(

        camera.position.z +

          event.deltaY *

          0.012,

        10,

        50

      );

  },
  {
    passive:
      true
  }
);


// ======================================================
// FLOATING LABEL POSITION
// ======================================================

const labelWorldPosition =
  new THREE.Vector3();


const labelScreenPosition =
  new THREE.Vector3();


function updateHelixLabels() {

  if (
    !helix ||
    !Array.isArray(
      helix.nodesA
    )
  ) {

    return;

  }


  for (
    const item
    of helixLabelElements
  ) {

    const node =
      helix.nodesA[
        item.index
      ];


    if (
      !node
    ) {

      item.element.style.opacity =
        "0";

      continue;

    }


    node.getWorldPosition(
      labelWorldPosition
    );


    labelScreenPosition
      .copy(
        labelWorldPosition
      )
      .project(
        camera
      );


    const x =
      (
        labelScreenPosition.x *
        0.5 +
        0.5
      ) *

      window.innerWidth;


    const y =
      (
        -labelScreenPosition.y *
        0.5 +
        0.5
      ) *

      window.innerHeight;


    if (

      labelScreenPosition.z <
        -1 ||

      labelScreenPosition.z >
        1 ||

      !Number.isFinite(
        x
      ) ||

      !Number.isFinite(
        y
      )

    ) {

      item.element.style.opacity =
        "0";

      continue;

    }


    item.element.style.opacity =
      "1";


    item.element.style.left =
      `${x}px`;


    item.element.style.top =
      `${y}px`;


    const asset =
      marketState.assets?.[
        item.key
      ];


    const price =
      Number(
        asset?.price
      );


    const change =
      Number(
        asset?.change
      );


    const valueElement =
      item.element.querySelector(
        "strong"
      );


    const changeElement =
      item.element.querySelector(
        "em"
      );


    if (
      valueElement
    ) {

      valueElement.textContent =

        Number.isFinite(
          price
        )

          ? price.toLocaleString(
              "en-US",
              {
                minimumFractionDigits:
                  2,

                maximumFractionDigits:
                  2
              }
            )

          : "—";

    }


    if (
      changeElement
    ) {

      changeElement.textContent =

        Number.isFinite(
          change
        )

          ? `${
              change >=
              0
                ? "+"
                : ""
            }${change.toFixed(2)}%`

          : "—";


      changeElement.style.color =

        change >=
        0

          ? "#39ff88"

          : "#ff4d8d";

    }

  }

}


// ======================================================
// RESIZE
// ======================================================

window.addEventListener(
  "resize",
  () => {

    camera.aspect =
      window.innerWidth /
      window.innerHeight;


    camera.updateProjectionMatrix();


    renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );


    /*
     * TEMPERATURE utiliza su propio
     * sistema de redibujado.
     */

    redrawTemperature();

  }
);


// ======================================================
// ANIMATION
// ======================================================

const clock =
  new THREE.Clock();


function animate() {

  requestAnimationFrame(
    animate
  );


  /*
   * Las etiquetas de la hélice
   * siguen sus nodos.
   */

  updateHelixLabels();


  const elapsed =
    clock.getElapsedTime();


  if (
    ["temperature", "global"].includes(activeMainTab)
  ) {

    /*
     * Misma velocidad automática que la hélice.
     * Mientras el usuario arrastra la esfera,
     * la rotación automática se pausa.
     */

    if (
      !temperature3DDragging
    ) {

      temperature3DGroup.rotateY(
        0.0007
      );

    }


    updateTemperature3DSurface();

    if (activeMainTab === "temperature") {
      updateTemperatureLabels3D();
      updateTemperatureMiniHelix();
    }

    updateTemperatureNeedleCaptions3D();
    economyGlobe.update(performance.now());

    if (activeMainTab === "global") {
      drawGlobalGrowth();
      for(const {node,event} of globalNewsEntries){const lat=event.geography?.lat,lon=event.geography?.lon;if(typeof lat==='number'&&typeof lon==='number'&&Number.isFinite(lat)&&Number.isFinite(lon)){const origin=temperature3DGroup.localToWorld(temperatureWorldMapPoint(lat,lon,temperature3DConfig.radius+.035)).project(camera);positionFloatingNews(node,{x:(origin.x*.5+.5)*innerWidth,y:(-origin.y*.5+.5)*innerHeight})}}

    }

  } else {

    /*
     * Rotación automática lenta
     * de la hélice.
     */

    helix.group.rotateY(
      0.0007
    );

  }


  axisMaterial.opacity =
    ["temperature", "global"].includes(activeMainTab)
      ? 0
      : 0.5 + Math.sin(elapsed * 1.2) * 0.08;


  renderer.render(
    scene,
    camera
  );

}


animate();
