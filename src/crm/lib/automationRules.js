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
  await addTask({title:'Call '+leadLabel(l)+' – first response',at:inHours(1),lead:l.id,owner:l.owner,auto:true})}
async function onStage(l,from,to){
  const r=CFG().rules;
  if(to==='Quote Sent'&&r.quote)await addTask({title:'Follow up quote with '+leadLabel(l),at:addDays(today(),2)+'T11:00',lead:l.id,owner:l.owner,auto:true});
  if(to==='Won'&&r.won){l.wonAt=Date.now();await addTask({title:'Create order & collect advance – '+leadLabel(l),at:inHours(2),lead:l.id,owner:l.owner,auto:true})}
  if(to==='Lost'){l.lostAt=Date.now()}}
async function onDelivered(o){
  if(!CFG().rules.delivered)return;const l=by('leads',o.lead);
  await addTask({title:'Ask '+(o.customer||'customer')+' for a review & referral',at:addDays(today(),3)+'T12:00',lead:o.lead,owner:o.owner,auto:true})}
async function staleSweep(){
  if(!CFG().rules.stale||!ME())return;
  const k='olo_sweep_'+today();if(lsGet(k,''))return;lsSet(k,'1');
  // Quiet leads, warmest first (furthest stage, then most recent activity). Only STALE_MAX nudges per person,
  // so 1,000+ old leads do not bury the team under hundreds of reminders; the rest go into one summary reminder.
  const order=['Negotiation','Customisation','Quote Sent','Showroom Visit','Contacted','New'];
  const rank=l=>{const i=order.indexOf(l.stage);return i<0?order.length:i};
  const lastOf=l=>(l.log&&l.log[0]&&l.log[0].t)||l.created||0;
  const quiet=myLeads().filter(l=>!['Won','Lost'].includes(l.stage)&&Date.now()-lastOf(l)>3*864e5&&!D.tasks.find(t=>t.lead===l.id&&!t.done&&t.stale))
    .sort((a,b)=>rank(a)-rank(b)||lastOf(b)-lastOf(a));
  const byOwner={};quiet.forEach(l=>{(byOwner[l.owner||'']=byOwner[l.owner||'']||[]).push(l)});
  for(const [owner,ls] of Object.entries(byOwner)){
    const open=D.tasks.filter(t=>t.stale&&!t.done&&(t.owner||'')===owner).length;
    const room=Math.max(0,STALE_MAX-open);
    for(const l of ls.slice(0,room))
      await addTask({title:'No activity for 3 days – nudge '+leadLabel(l),at:inHours(1),lead:l.id,owner:l.owner,auto:true,stale:true});
    const rest=ls.length-Math.min(room,ls.length);
    if(rest>0&&!D.tasks.find(t=>t.staleSum&&!t.done&&(t.owner||'')===owner))
      await addTask(Object.assign({title:`${rest} more leads quiet for 3+ days – open Leads and sort by last activity`,at:inHours(1),auto:true,staleSum:true},owner?{owner}:{}))}}
const STALE_MAX=10;
// A lead's name for reminders: its name, or its phone number when the name is missing or a placeholder like "No name".
const leadLabel=l=>{const n=String(l.name||'').trim();return n&&!/^(no ?name|unknown|-+)$/i.test(n)?n:(l.phone||'lead without name')};

export { leadLabel, logAct, addTask, onNewLead, onStage, onDelivered, staleSweep };
