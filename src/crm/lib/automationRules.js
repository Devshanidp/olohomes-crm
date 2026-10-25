// activity + automations
import { CFG, ME, ST, myLeads } from './session.js';
import { D, by, put } from './store.js';
import { addDays, inHours, lsGet, lsSet, today } from './utils.js';

function logAct(lead,text,kind,extra){
  lead.log=lead.log||[];lead.log.unshift(Object.assign({t:Date.now(),by:ST.me,kind:kind||'note',text},extra||{}));
  if(lead.log.length>80)lead.log.length=80}
async function addTask(o){return put('tasks',Object.assign({done:false,alarm:true,owner:ST.me,created:Date.now()},o))}
async function onNewLead(l){
  if(!CFG().rules.newLead)return;
  await addTask({title:'Call '+l.name+' – first response',at:inHours(1),lead:l.id,owner:l.owner,auto:true})}
async function onStage(l,from,to){
  const r=CFG().rules;
  if(to==='Quote Sent'&&r.quote)await addTask({title:'Follow up quote with '+l.name,at:addDays(today(),2)+'T11:00',lead:l.id,owner:l.owner,auto:true});
  if(to==='Won'&&r.won){l.wonAt=Date.now();await addTask({title:'Create order & collect advance – '+l.name,at:inHours(2),lead:l.id,owner:l.owner,auto:true})}
  if(to==='Lost'){l.lostAt=Date.now()}}
async function onDelivered(o){
  if(!CFG().rules.delivered)return;const l=by('leads',o.lead);
  await addTask({title:'Ask '+(o.customer||'customer')+' for a review & referral',at:addDays(today(),3)+'T12:00',lead:o.lead,owner:o.owner,auto:true})}
async function staleSweep(){
  if(!CFG().rules.stale||!ME())return;
  const k='olo_sweep_'+today();if(lsGet(k,''))return;lsSet(k,'1');
  for(const l of myLeads()){
    if(['Won','Lost'].includes(l.stage))continue;
    const last=(l.log&&l.log[0]&&l.log[0].t)||l.created||0;
    if(Date.now()-last>3*864e5&&!D.tasks.find(t=>t.lead===l.id&&!t.done&&t.stale)){
      await addTask({title:'No activity for 3 days – nudge '+l.name,at:inHours(1),lead:l.id,owner:l.owner,auto:true,stale:true})}}}

export { logAct, addTask, onNewLead, onStage, onDelivered, staleSweep };
