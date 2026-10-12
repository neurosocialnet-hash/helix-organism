export const BRAIN_REGIONS = [
  { id: "OL", name: "Optic lobes", role: "Visual motion, contrast and novelty", market: "Price velocity, volume shock and cross-asset motion", layer: "sensory" },
  { id: "AL", name: "Antennal lobes", role: "Odour identity and intensity", market: "News topics, source intensity and narrative signatures", layer: "sensory" },
  { id: "AMMC", name: "AMMC", role: "Mechanical and auditory signals", market: "Microstructure, spread and abrupt event pulses", layer: "sensory" },
  { id: "SEZ", name: "Subesophageal zone", role: "Taste and feeding commands", market: "Opportunity acceptance and capital deployment", layer: "action" },
  { id: "MB", name: "Mushroom bodies", role: "Associative learning and memory", market: "Pattern memory, reinforcement and outcome attribution", layer: "memory" },
  { id: "LH", name: "Lateral horn", role: "Innate valence and rapid choice", market: "Fast risk-on/risk-off classification", layer: "decision" },
  { id: "CX", name: "Central complex", role: "Orientation and action selection", market: "Regime navigation and portfolio direction", layer: "decision" },
  { id: "PB", name: "Protocerebral bridge", role: "Heading representation", market: "Direction across time horizons", layer: "decision" },
  { id: "FB", name: "Fan-shaped body", role: "State integration and sleep drive", market: "Global state, uncertainty and activity inhibition", layer: "homeostasis" },
  { id: "EB", name: "Ellipsoid body", role: "Heading persistence", market: "Trend continuity and reversal detection", layer: "decision" },
  { id: "NO", name: "Noduli", role: "Motor context and locomotor control", market: "Execution context and position sizing", layer: "action" },
  { id: "INP", name: "Inferior neuropils", role: "Local multimodal integration", market: "Impulse, stabilisation, concordance and action gating", layer: "integration" },
  { id: "SMP", name: "Superior medial protocerebrum", role: "Higher-order integration", market: "Macro, rates and institutional-flow synthesis", layer: "integration" },
  { id: "SLP", name: "Superior lateral protocerebrum", role: "Sensory association", market: "Sector and geographical association", layer: "integration" },
  { id: "CRE", name: "Crepine", role: "Premotor integration", market: "Cross-signal agreement before action", layer: "integration" },
  { id: "CCP", name: "Clamp", role: "Local integration", market: "Noise suppression and volatility control", layer: "integration" },
  { id: "IB", name: "Inferior bridge", role: "Bilateral integration", market: "Long/short evidence reconciliation", layer: "integration" },
  { id: "AN", name: "Antler", role: "Projection integration", market: "Directional novelty and acceleration", layer: "integration" },
  { id: "DN", name: "Descending neurons", role: "Brain-to-body commands", market: "Validated order intents", layer: "action" },
  { id: "ANEU", name: "Ascending neurons", role: "Body-to-brain feedback", market: "Fills, P&L, slippage and broker feedback", layer: "feedback" }
];

export const LAYERS = ["sensory", "integration", "memory", "decision", "homeostasis", "action", "feedback"];

export const CONNECTOME_MAP = {
  OL: ["ME", "LO", "LOP", "AME"], AL: ["AL"], AMMC: ["AMMC"], SEZ: ["GNG", "PRW"],
  MB: ["CA", "PED", "VL", "ML"], LH: ["LH"], CX: ["PB", "FB", "EB", "NO"], PB: ["PB"],
  FB: ["FB"], EB: ["EB"], NO: ["NO"], INP: ["CRE", "SCL", "ICL", "IB"], SMP: ["SMP"],
  SLP: ["SLP"], CRE: ["CRE"], CCP: ["SCL", "ICL"], IB: ["IB"], AN: ["ATL"],
  DN: ["GNG"], ANEU: ["GNG"]
};
