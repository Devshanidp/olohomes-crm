// lead helpers
import { logAct, onStage } from './automationRules.js';
import { STAGES, srcColor, stageColor } from './constants.js';
import { D, by, put } from './store.js';
import { digits, esc, toast } from './utils.js';
import { openOrderForm } from '../views/orders.js';

const stIdx=s=>STAGES.findIndex(x=>x[0]===s);
function heat(l){
  if(l.stage==='Won'||l.stage==='Lost')return null;
  const last=(l.log&&l.log[0]&&l.log[0].t)||l.created||0;const days=(Date.now()-last)/864e5;
  let p=stIdx(l.stage)*9+(l.budget>=100000?18:l.budget>=40000?9:0)+(['Walk-in','Referral'].includes(l.source)?10:0)+(days<2?16:days<5?6:-8);
  return p>=42?['Hot','red']:p>=24?['Warm','amber']:['Cold','blue']}
const heatPill=l=>{const h=heat(l);return h?`<span class="pill ${h[1]}">${h[0]}</span>`:''};
const srcBadge=s=>`<span class="pill" style="background:${srcColor(s)}22;color:${srcColor(s)}">${esc(s||'Other')}</span>`;
const stagePill=s=>`<span class="pill" style="background:${stageColor(s)}22;color:${stageColor(s)}">${esc(s)}</span>`;
const waLink=(phone,text)=>{let n=digits(phone);if(n.length===10)n='91'+n;return 'https://wa.me/'+n+(text?'?text='+encodeURIComponent(text):'')};

async function changeStage(id,to){
  const l=by('leads',id);if(!l||l.stage===to)return;const from=l.stage;
  l.stage=to;logAct(l,`Stage moved: ${from} → ${to}`,'stage');await put('leads',l);await onStage(l,from,to);
  if(to==='Won'&&!D.orders.find(o=>o.lead===id)){toast('Won! Create the order now.');openOrderForm(null,id)}}

export { stIdx, heat, heatPill, srcBadge, stagePill, waLink, changeStage };
