import {STAGES} from '../../plugins/game-devs/engine.js';
import {assetLogoMarkup} from './assetLogos.js';
import './gameDevsProjects.css';
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const value=number=>Number.isFinite(number)?number.toFixed(4):'Sin dato';
export function renderDevProjects(container,projects=[],selected=''){
 container.innerHTML=`<header class="dev-project-gallery-header"><div><small>DEV / PROYECTOS GUARDADOS</small><h3>Proyectos y experimentos</h3></div><span>${projects.length} proyectos</span></header><div class="dev-project-grid">${projects.map(project=>{
  const stage=STAGES.indexOf(project.stage),action=project.commit?.action||project.design?.action||'WATCH';
  const source=project.context?.source==='synthetic'?'Experimento sintético':project.context?.source==='market'?'Datos de mercado':'Origen sin confirmar';
  const result=project.result||project.learningReport?.result;
  return `<article class="dev-project-card" data-action="${escape(action)}" data-selected="${project.projectId===selected}"><header>${assetLogoMarkup(project.asset)}<strong>${escape(project.asset)}</strong><span class="dev-project-stage">${escape(project.stage)}</span></header><div class="dev-project-stickers"><span>${escape(project.beeId)}</span><span>${escape(project.genre)}</span><span>${source}</span><b>${escape(action)}</b></div><p class="dev-project-thesis">${escape(project.research?.thesis||'Investigación pendiente')}</p><div class="dev-project-progress" role="progressbar" aria-label="Etapas del proyecto" aria-valuemin="0" aria-valuemax="${STAGES.length}" aria-valuenow="${Math.max(0,stage+1)}"><i style="width:${Math.max(0,(stage+1)/STAGES.length*100)}%"></i></div><dl><div><dt>Etapa</dt><dd>${stage>=0?`${stage+1} / ${STAGES.length}`:'Sin dato'}</dd></div><div><dt>Propuesta</dt><dd>${project.commit?`${value(project.commit.confidence*100)} %`:'Pendiente'}</dd></div><div><dt>Resultado de investigación</dt><dd>${result?value(result.reward):'Pendiente'}</dd></div><div><dt>Resultado financiero</dt><dd>${result?value(result.monetaryPnl):'Sin cierre'}</dd></div></dl><footer><small>${project.updatedAt?escape(new Date(project.updatedAt).toLocaleString()):'Sin fecha'}</small><button type="button" data-dev-project-open="${escape(project.projectId)}">Ver proyecto</button></footer></article>`;
 }).join('')||'<p class="dev-project-empty">No hay proyectos guardados disponibles.</p>'}</div>`;
}
