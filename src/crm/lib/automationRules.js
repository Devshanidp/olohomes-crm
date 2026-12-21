// activity + automations
import { CFG, ME, ST, isMgr, myLeads } from './session.js';
import { AP, remindersOn } from './autopilot.js';
import { roleIdsOf } from './roles.js';
import { D, by, put } from './store.js';
import { addDays, inHours, lsGet, lsSet, today } from './utils.js';

function logAct(lead,text,kind,extra){
  lead.log=lead.log||[];lead.log.unshift(Object.assign({t:Date.now(),by:ST.me,kind:kind||'note',text},extra||{}));
  if(lead.log.length>80)lead.log.length=80}
async function addTask(o){return put('tasks',Object.assign({done:false,alarm:true,owner:ST.me,created:Date.now()},o))}
// Automatic reminders below run only when the owner switches them on (Automations → Autopilot). Off by default.
async function onNewLead(l){
  if(!remindersOn()||!CFG().rules.newLead)return;
  await addTask({title:'Call '+l.name+' – first response',at:inHours(1),lead:l.id,owner:l.owner,auto:true})}
async function onStage(l,from,to){
  l.stageAt=Date.now();   // starts the stage timeline
  if(to==='Won')l.wonAt=Date.now();if(to==='Lost')l.lostAt=Date.now();
  await put('leads',l);
  const on=remindersOn();const r=on?CFG().rules:{};
  if(to==='Site Measurement'&&on)await addTask({title:'Confirm site measurement visit – '+l.name,at:inHours(3),lead:l.id,owner:l.owner,auto:true});
  if(to==='Design'&&on)await addTask({title:'Share design for approval – '+l.name,at:addDays(today(),3)+'T11:00',lead:l.id,owner:l.owner,auto:true});
  if(to==='Quote Sent'&&r.quote)await addTask({title:'Follow up quote with '+l.name,at:addDays(today(),2)+'T11:00',lead:l.id,owner:l.owner,auto:true});
  if(to==='Won'&&r.won){await addTask({title:'Create order & collect advance – '+l.name,at:inHours(2),lead:l.id,owner:l.owner,auto:true})}}
async function onDelivered(o){
  if(!remindersOn()||!CFG().rules.delivered)return;const l=by('leads',o.lead);
  await addTask({title:'Ask '+(o.customer||'customer')+' for a review & referral',at:addDays(today(),3)+'T12:00',lead:o.lead,owner:o.owner,auto:true})}
async function staleSweep(){
  if(!remindersOn()||!ME())return;
  const k='olo_sweep_'+today();if(lsGet(k,''))return;lsSet(k,'1');
  const ap=AP();
  if(ap.payments)await paymentSweep();
  if(ap.escalate&&isMgr())await escalateSweep();
  if(!CFG().rules.stale)return;
  for(const l of myLeads()){
    if(['Won','Lost'].includes(l.stage))continue;
    const last=(l.log&&l.log[0]&&l.log[0].t)||l.created||0;
    if(Date.now()-last>3*864e5&&!D.tasks.find(t=>t.lead===l.id&&!t.done&&t.stale)){
      await addTask({title:'No activity for 3 days – nudge '+l.name,at:inHours(1),lead:l.id,owner:l.owner,auto:true,stale:true})}}}

// Orders delivering in the next 3 days that still have a balance → collection reminder for the order owner.
async function paymentSweep(){
  const soon=addDays(today(),3);
  for(const o of D.orders){
    if(['Cancelled','Delivered'].includes(o.status)||!o.delivery||o.delivery>soon)continue;
    const bal=(+o.total||0)-(o.pays||[]).reduce((s,p)=>s+(+p.amt||0),0);
    if(bal<=0||D.tasks.find(t=>t.order===o.id&&!t.done&&t.pay))continue;
    if(o.owner!==ST.me&&!isMgr())continue;
    await addTask({title:`Collect ₹${Math.round(bal).toLocaleString('en-IN')} before delivery – ${o.customer} (${o.no})`,at:inHours(1),lead:o.lead,order:o.id,owner:o.owner,auto:true,pay:true})}}
// Follow-ups overdue by more than a day → one reminder for each sales leader (or the person running the check).
async function escalateSweep(){
  const late=D.tasks.filter(t=>!t.done&&!t.escalation&&t.at&&t.at.slice(0,10)<addDays(today(),-1));
  if(!late.length)return;
  const leads=D.team.filter(t=>t.active!==false&&roleIdsOf(t).includes('sales_lead'));
  const to=leads.length?leads.map(t=>t.id):[ST.me];
  const cnt={};late.forEach(t=>{cnt[t.owner]=(cnt[t.owner]||0)+1});
  const who=Object.entries(cnt).map(([id,n])=>((D.team.find(x=>x.id===id)||{}).name||'Unassigned')+' '+n).join(', ');
  for(const id of to){if(D.tasks.find(t=>t.escalation&&!t.done&&t.owner===id))continue;
    await addTask({title:'Overdue follow-ups in the team: '+who,at:inHours(1),owner:id,auto:true,escalation:true})}}

export { paymentSweep, escalateSweep, logAct, addTask, onNewLead, onStage, onDelivered, staleSweep };
