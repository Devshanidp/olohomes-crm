// modal
import { render } from '../app/render.js';
import { applyPerms } from '../lib/access.js';
import { ST } from '../lib/session.js';
import { D } from '../lib/store.js';
import { $, esc } from '../lib/utils.js';
import { stopRec } from '../lib/voice.js';

// Back button / iPhone swipe-back: every screen change and every popup adds a browser history entry,
// so Back closes the popup first, then returns to the previous screen instead of leaving the CRM.
let skipPop=0;
const navDepth=()=>(history.state&&history.state.app&&history.state.d)||0;
function pushNav(st){try{history.pushState(Object.assign({app:1,d:navDepth()+1},st),'')}catch(e){}}
function replaceNav(st){try{history.replaceState(Object.assign({app:1,d:navDepth()},st),'')}catch(e){}}
function closeQuiet(){const o=$('#ov');o.hidden=true;o.innerHTML='';ST.busy=false;stopRec()}
function onPop(e){if(skipPop){skipPop--;return}
  if(ST.busy){closeQuiet();render();return true}
  return false}
function modal(html,wide){const o=$('#ov');if(o.hidden&&!skipPop)pushNav({m:1,v:ST.view});o.hidden=false;o.innerHTML=`<div class="modal ${wide?'wide':''}" role="dialog" aria-modal="true">${html}</div>`;applyPerms(o);ST.busy=true}
function closeM(){closeQuiet();if(history.state&&history.state.m){skipPop++;history.back()}render()}
const fv=root=>{const o={};(root||$('#ov')).querySelectorAll('[name]').forEach(e=>{o[e.name]=e.type==='checkbox'?e.checked:e.value});return o};
const opts=(list,sel,blank)=>(blank!=null?`<option value="">${esc(blank)}</option>`:'')+list.map(x=>{const v=Array.isArray(x)?x[0]:x,t=Array.isArray(x)?x[1]:x;return `<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(t)}</option>`}).join('');
const teamOpts=sel=>opts(D.team.filter(t=>t.active!==false).map(t=>[t.id,t.name]),sel);
const fld=(label,inner)=>`<div class="field"><label>${label}</label>${inner}</div>`;
const inp=(name,val,type,ph,extra)=>`<input name="${name}" id="f_${name}" type="${type||'text'}" value="${esc(val==null?'':val)}" placeholder="${esc(ph||'')}" ${extra||''}>`;

export { pushNav, replaceNav, navDepth, closeQuiet, onPop, modal, closeM, fv, opts, teamOpts, fld, inp };
