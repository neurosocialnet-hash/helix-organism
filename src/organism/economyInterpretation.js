import {assetIconMarkup,currencyPair} from './assetIdentity.js';
import {renderEconomyNews} from './economyNews.js';
﻿import {mountStatusLights} from '../systemStatus.js';
export function mountEconomyInterpretation(container,bridge){
 const card=document.createElement('section');card.className='economy-world-interpretation';card.innerHTML='<header><b>ECONOMY / WORLD STATE</b></header><p data-economic-summary></p><div data-economic-values></div><div data-economic-news></div>';container.append(card);mountStatusLights(card,['economy','combined']);
 const render=()=>{const state=bridge.state,world=state?.world,summary=card.querySelector('[data-economic-summary]'),values=card.querySelector('[data-economic-values]');values.replaceChildren();
  if(!state){summary.textContent='Conectando ECONOMY...';return;}
  renderEconomyNews(card.querySelector('[data-economic-news]'),world||{},state.config.enabled);
  if(!state.config.enabled){summary.textContent='ECONOMY OFF / datos historicos conservados; no se aplican a esta vista.';return;}
  const coverage=world.coverage||{},temperature=world.temperature;
  summary.textContent=`${world.regime} / ${coverage.observations||0} observaciones / ${coverage.stale||0} antiguas / Temperatura: ${Number.isFinite(temperature)?temperature.toFixed(3):'SIN EVIDENCIA CALIBRADA'}`;
  const rows=(world.observations||[]).filter(o=>['macro','fx','market'].includes(o.category)).sort((a,b)=>Number(a.stale)-Number(b.stale)||({macro:0,fx:1,market:2}[a.category]-{macro:0,fx:1,market:2}[b.category])).slice(0,8);
  for(const o of rows){const row=document.createElement('p');row.textContent=`${o.metric}: ${o.value} ${o.metadata?.unit||''} / ${o.source} / ${o.referencePeriod}${o.stale?' / ANTIGUO':''}`;if(currencyPair(o.metric))row.insertAdjacentHTML('afterbegin',assetIconMarkup(o.metric)+' ');values.append(row);}
  card.dataset.regime=world.regime;card.dataset.source='economy';
 };
 bridge.addEventListener('helix:economy:world-state',render);render();return card;
}
