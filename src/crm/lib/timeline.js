// Default timeline: how many days a lead should stay in each pipeline stage,
// and how many days an order should stay in each work stage. The owner can change the days in Automations.
import { by } from './store.js';
import { addDays, today, ymd } from './utils.js';

const LEAD_DAYS={'New':1,'Contacted':2,'Showroom Visit':3,'Site Measurement':2,'Design':5,'Quote Sent':3,'Customisation':4,'Negotiation':5};
const ORDER_DAYS={'Confirmed':2,'In production':15,'Quality check':2,'Dispatched':2};
const TL=()=>{const s=(by('settings','main')||{}).timeline||{};return {lead:Object.assign({},LEAD_DAYS,s.lead||{}),order:Object.assign({},ORDER_DAYS,s.order||{})}};

// When the lead entered its current stage: saved time, else the last "stage moved" entry, else when it was created.
function leadSince(l){
  if(l.stageAt)return l.stageAt;
  const e=(l.log||[]).find(x=>x.kind==='stage'&&String(x.text||'').endsWith('→ '+l.stage));
  return (e&&e.t)||l.created||Date.now()}
const orderSince=o=>o.stAt||o.created||Date.now();

// {limit, day, due, late, left} or null when the stage has no timeline (Won, Lost, Delivered, Cancelled).
function status(since,limit){
  if(!limit)return null;
  const start=ymd(new Date(since));const due=addDays(start,+limit);
  const day=Math.max(1,Math.round((new Date(today()+'T00:00')-new Date(start+'T00:00'))/864e5)+1);
  const left=Math.round((new Date(due+'T00:00')-new Date(today()+'T00:00'))/864e5);
  return {limit:+limit,day,due,late:left<0,left}}
const leadTL=l=>status(leadSince(l),TL().lead[l.stage]);
const orderTL=o=>status(orderSince(o),TL().order[o.status]);
// Small pill: "Day 2 of 3" / "Due today" / "3 days late"
function tlPill(s){
  if(!s)return '';
  if(s.late)return `<span class="pill red" title="Timeline: ${s.limit} days">${-s.left} day${s.left===-1?'':'s'} late</span>`;
  if(s.left===0)return `<span class="pill amber" title="Timeline: ${s.limit} days">Due today</span>`;
  return `<span class="pill teal" title="Due ${s.due}">Day ${Math.min(s.day,s.limit)} of ${s.limit}</span>`}

export { LEAD_DAYS, ORDER_DAYS, TL, leadSince, orderSince, leadTL, orderTL, tlPill };
