// modal
import { render } from '../app/render.js';
import { ST } from '../lib/session.js';
import { D } from '../lib/store.js';
import { $, esc } from '../lib/utils.js';
import { stopRec } from '../lib/voice.js';

function modal(html,wide){const o=$('#ov');o.hidden=false;o.innerHTML=`<div class="modal ${wide?'wide':''}" role="dialog" aria-modal="true">${html}</div>`;ST.busy=true}
function closeM(){const o=$('#ov');o.hidden=true;o.innerHTML='';ST.busy=false;stopRec();render()}
const fv=root=>{const o={};(root||$('#ov')).querySelectorAll('[name]').forEach(e=>{o[e.name]=e.type==='checkbox'?e.checked:e.value});return o};
const opts=(list,sel,blank)=>(blank!=null?`<option value="">${esc(blank)}</option>`:'')+list.map(x=>{const v=Array.isArray(x)?x[0]:x,t=Array.isArray(x)?x[1]:x;return `<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(t)}</option>`}).join('');
const teamOpts=sel=>opts(D.team.filter(t=>t.active!==false).map(t=>[t.id,t.name]),sel);
const fld=(label,inner)=>`<div class="field"><label>${label}</label>${inner}</div>`;
const inp=(name,val,type,ph,extra)=>`<input name="${name}" id="f_${name}" type="${type||'text'}" value="${esc(val==null?'':val)}" placeholder="${esc(ph||'')}" ${extra||''}>`;

export { modal, closeM, fv, opts, teamOpts, fld, inp };
