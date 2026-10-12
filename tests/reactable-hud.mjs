import fs from 'node:fs';
const js=fs.readFileSync(new URL('../src/organism/reactableFlowView.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
const checks=[
 ['traffic quality states',/HIGH.*MEDIUM.*LOW/s.test(js)&&js.includes('WAITING')],
 ['middle-click dependency focus',js.includes('onauxclick')&&js.includes('e.button!==1')],
 ['right-click functional halo',js.includes('oncontextmenu')&&js.includes('n.halo=!n.halo')],
 ['draggable nodes/core',js.includes('onpointerdown')&&js.includes('onpointermove')],
 ['waveform signals',js.includes('waveform(')&&js.includes('LIVE WAVEFORMS')],
 ['graphite HUD override',css.includes('V8.18 HUD CORE')&&css.includes('--hud-bg:#020304')],
 ['graphics safety retained',js.includes('linearGradient(c,0,0,w,h)')]
];
for(const [name,ok] of checks){if(!ok)throw new Error('FAIL '+name);console.log('PASS',name)}
