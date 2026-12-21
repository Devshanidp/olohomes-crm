// leads
import { live, topbar } from '../app/render.js';
import { logAct, onNewLead, onStage } from '../lib/automationRules.js';
import { CATS, SOURCES, STAGES } from '../lib/constants.js';
import { leadTL, tlPill } from '../lib/timeline.js';
import { timelineOn } from '../lib/autopilot.js';
import { isSite, visitSt } from './sites.js';
import { heatPill, srcBadge, stagePill, waLink } from '../lib/leadHelpers.js';
import { ME, ST, company, isMgr, myLeads, userName } from '../lib/session.js';
import { D, by, put } from '../lib/store.js';
import { addDays, ago, digits, esc, fdate, ico, money, toast, today, uid } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { autoOn, pickOwner } from '../lib/autopilot.js';
import { closeM, fld, fv, inp, modal, opts, teamOpts } from '../ui/modal.js';

VIEWS.leads=()=>{
  let ls=myLeads().slice().sort((a,b)=>(b.created||0)-(a.created||0));
  if(ST.q)ls=ls.filter(l=>(l.name+l.phone+l.interest+l.city).toLowerCase().includes(ST.q.toLowerCase()));
  if(ST.fSrc)ls=ls.filter(l=>l.source===ST.fSrc);if(ST.fStage)ls=ls.filter(l=>l.stage===ST.fStage);if(ST.fOwner)ls=ls.filter(l=>l.owner===ST.fOwner);
  return topbar('Leads',ls.length+' customers & enquiries',`<button class="btn" data-act="exportLeads">${ico('down')}Export</button><button class="btn pri" data-act="newLead">${ico('plus')}New lead</button>`)+
  `<div class="row" style="margin-bottom:12px">${live('q','Search name, phone, city')}<select class="search" data-set="fStage" style="max-width:160px">${opts(STAGES.map(s=>s[0]),ST.fStage,'All stages')}</select><select class="search" data-set="fSrc" style="max-width:150px">${opts(SOURCES.map(s=>s[0]),ST.fSrc,'All sources')}</select>${isMgr()?`<select class="search" data-set="fOwner" style="max-width:170px">${opts(D.team.map(t=>[t.id,t.name]),ST.fOwner,'Whole team')}</select>`:''}</div>
  <div class="card tblw">${ls.length?`<table><thead><tr><th>Customer</th><th>Interest</th><th>Source</th><th>Stage</th><th>Heat</th><th class="num">Budget</th><th>Owner</th><th>Next follow-up</th></tr></thead><tbody>${ls.map(l=>`<tr class="click" data-act="lead" data-id="${l.id}"><td><b>${esc(l.name)}</b><br><small style="color:var(--muted)">${esc(l.phone)} ${l.city?'· '+esc(l.city):''}</small></td><td>${esc(l.interest||'—')}</td><td>${srcBadge(l.source)}</td><td>${stagePill(l.stage)}</td><td>${heatPill(l)}</td><td class="num">${money(l.budget)}</td><td>${esc(userName(l.owner).split(' ')[0])}</td><td>${fdate(l.next)}</td></tr>`).join('')}</tbody></table>`:`<div class="empty"><b>No leads match</b>Try clearing the filters, or add a new lead.</div>`}</div>`};

function openLeadForm(id){
  const l=id?by('leads',id):{owner:ST.me,source:'WhatsApp',stage:'New'};
  modal(`<h2>${id?'Edit lead':'New lead'}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  ${id?'':`<div class="field"><label>Quick fill: paste the customer's message</label><div class="row" style="flex-wrap:nowrap"><textarea id="lead_paste" class="search" rows="2" style="flex:1" placeholder="e.g. Hi, I am Anil from Kozhikode, need a wardrobe and TV unit, budget 1.5 lakh, 9847012345"></textarea><button class="btn" data-act="pasteLead">Fill</button></div></div>`}
  <div class="row">${fld('Customer name',inp('name',l.name,'text','Full name','required'))}${fld('Mobile / WhatsApp',inp('phone',l.phone,'tel','10-digit number','inputmode="numeric"'))}</div>
  <div class="row">${fld('Source',`<select name="source">${opts(SOURCES.map(s=>s[0]),l.source)}</select>`)}${fld('City / area',inp('city',l.city))}</div>
  <div class="row">${fld('Looking for',`<select name="interest">${opts(CATS,l.interest,'Select category')}</select>`)}${fld('Budget (₹)',inp('budget',l.budget,'number','e.g. 85000'))}</div>
  <div class="row">${isMgr()?fld('Assigned to',`<select name="owner">${!id&&autoOn()?'<option value="">Auto-assign (Autopilot)</option>':''}${teamOpts(id||!autoOn()?l.owner:'')}</select>`):''}${fld('Stage',`<select name="stage">${opts(STAGES.map(s=>s[0]),l.stage)}</select>`)}</div>
  ${fld('Note',`<textarea name="note" rows="2" placeholder="Anything the team should know"></textarea>`)}
  <div class="row"><button class="btn pri" data-act="saveLead" data-id="${id||''}">${id?'Save changes':'Add lead'}</button><button class="btn" data-act="closeM">Cancel</button></div>`)}
async function saveLead(id){
  const v=fv();if(!v.name.trim()){toast('Add the customer name','err');return}
  const ex=id?by('leads',id):null;const l=ex||{created:Date.now(),log:[]};
  const ph=digits(v.phone).slice(-10);
  const dup=ph.length===10&&D.leads.find(x=>x.id!==id&&digits(x.phone).slice(-10)===ph);
  if(dup){toast('This number is already a lead: '+dup.name+' ('+userName(dup.owner)+')','err');return}
  const auto=!ex&&isMgr()&&!v.owner&&autoOn()?pickOwner():null;
  const oldStage=l.stage;
  Object.assign(l,{name:v.name.trim(),phone:digits(v.phone),source:v.source,city:v.city,interest:v.interest,budget:+v.budget||0,owner:v.owner||(auto&&auto.id)||l.owner||ST.me,stage:v.stage||'New'});
  if(!ex){logAct(l,'Lead created from '+l.source,'create')}
  if(v.note.trim())await put('notes',{lead:l.id||(l.id=uid()),kind:'followup',text:v.note.trim(),t:Date.now(),by:ST.me});
  await put('leads',l);
  if(!ex)await onNewLead(l);else if(oldStage!==l.stage)await onStage(l,oldStage,l.stage);
  closeM();toast(ex?'Lead updated':auto?'Lead added and assigned to '+auto.name:'Lead added')}

function openLead(id){
  const l=by('leads',id);if(!l){closeM();return}
  const notes=D.notes.filter(n=>n.lead===id);
  const tl=[...notes.map(n=>({t:n.t,by:n.by,n})),...(l.log||[]).map(x=>({t:x.t,by:x.by,log:x}))].sort((a,b)=>b.t-a.t);
  const custom=notes.filter(n=>n.kind==='custom').sort((a,b)=>b.t-a.t);
  const orders=D.orders.filter(o=>o.lead===id);
  const visits=D.meetings.filter(m=>m.lead===id&&isSite(m)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const msg=`Hello ${l.name.split(' ')[0]}, this is ${ME().name} from ${company()}. `;
  modal(`<h2>${esc(l.name)} <span style="margin-left:10px;display:flex;gap:6px">${stagePill(l.stage)}${heatPill(l)}${timelineOn()?tlPill(leadTL(l)):''}</span><button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="row" style="margin-bottom:12px">
   <a class="btn wa" href="${waLink(l.phone,msg)}" target="_blank" rel="noopener">${ico('msg')}WhatsApp</a>
   <button class="btn" data-act="waTpl" data-id="${id}">${ico('msg')}Templates</button>
   <button class="btn" data-act="copyPhone" data-v="${esc(l.phone)}">${ico('phone')}${esc(l.phone||'No number')}</button>
   <button class="btn" data-act="newMeeting" data-lead="${id}">${ico('cal')}Meeting</button>
   <button class="btn" data-act="newSite" data-lead="${id}">${ico('pin')}Site visit</button>
   <button class="btn" data-act="newOrder" data-lead="${id}">${ico('cart')}Create order</button>
   <button class="btn" data-act="editLead" data-id="${id}">${ico('edit')}Edit</button>
   ${isMgr()?`<button class="btn red" data-act="delLead" data-id="${id}">${ico('trash')}</button>`:''}</div>
  <div class="tabs" style="margin-bottom:12px">${STAGES.map(s=>`<button class="tab ${l.stage===s[0]?'on':''}" data-act="stageTo" data-id="${id}" data-s="${s[0]}">${s[0]}</button>`).join('')}</div>
  <div class="grid g2" style="align-items:start"><div>
   <div class="card" style="background:var(--surface2);box-shadow:none;margin-bottom:12px"><div class="row" style="gap:18px">
    <div><small>Source</small><br>${srcBadge(l.source)}</div><div><small>Looking for</small><br><b>${esc(l.interest||'—')}</b></div><div><small>Budget</small><br><b>${money(l.budget)}</b></div><div><small>City</small><br><b>${esc(l.city||'—')}</b></div><div><small>Owner</small><br><b>${esc(userName(l.owner))}</b></div></div></div>
   <div class="card" style="background:var(--surface2);box-shadow:none;margin-bottom:12px"><h3>Next follow-up ${l.next?`<span class="r">${fdate(l.next)}</span>`:''}</h3>
    <div class="row"><input type="datetime-local" id="fu_at" class="search" value="${addDays(today(),1)}T11:00" style="flex:1;min-width:170px"><button class="btn dark" data-act="setFollow" data-id="${id}">${ico('bell')}Set reminder</button></div></div>
   ${visits.length?`<div class="card" style="background:var(--surface2);box-shadow:none;margin-bottom:12px"><h3>Site visits</h3>${visits.map(m=>`<div class="row" style="justify-content:space-between"><a href="#" data-act="visit" data-id="${m.id}">${esc(m.type)} · ${fdate(m.date)}</a><span class="pill ${({Done:'teal',Pending:'red',Planned:'blue'})[visitSt(m)]||''}">${visitSt(m)}</span></div>`).join('')}</div>`:''}
   ${orders.length?`<div class="card" style="background:var(--surface2);box-shadow:none;margin-bottom:12px"><h3>Orders</h3>${orders.map(o=>`<div class="row" style="justify-content:space-between"><a href="#" data-act="order" data-id="${o.id}">#${esc(o.no)}</a><span>${money(o.total)}</span><span class="pill teal">${esc(o.status)}</span></div>`).join('')}</div>`:''}
   <div class="card" style="background:var(--surface2);box-shadow:none"><h3>Customisation notes<span class="r">text &amp; voice</span></h3>
    ${custom.map(n=>noteHtml(n)).join('')||'<small style="color:var(--muted)">Sizes, finish, fabric, colour changes. Add them here so production sees the same notes.</small>'}</div>
  </div><div>
   <div class="card" style="background:var(--surface2);box-shadow:none;margin-bottom:12px"><h3>Add a note</h3>
    <textarea id="nt" class="search" rows="3" placeholder="Type a note or customisation request"></textarea>
    <div class="row" style="margin-top:8px"><select id="nk" class="search" style="max-width:190px"><option value="custom">Customisation note</option><option value="followup">Follow-up note</option></select>
    <button class="btn pri" data-act="addNote" data-id="${id}">Add note</button>
    <button class="btn" data-act="rec" data-id="${id}">${ico('mic')}Record</button>
    <label class="btn" style="cursor:pointer">${ico('plus')}Attach audio<input type="file" id="aud" accept="audio/*" hidden data-lead="${id}"></label>
    <button class="btn sm" data-act="dictate">Dictate</button></div></div>
   <div class="card" style="background:var(--surface2);box-shadow:none"><h3>Timeline</h3><div class="tl">${tl.map(x=>x.n?`<div class="it">${noteHtml(x.n,1)}</div>`:`<div class="it"><b>${esc(x.log.text)}</b><br><small>${esc(userName(x.by))} · ${ago(x.t)}</small></div>`).join('')||'<small style="color:var(--muted)">No activity yet.</small>'}</div></div></div></div>`,true)}
function noteHtml(n,tag){return `<div style="margin-bottom:8px">${tag?`<span class="pill ${n.kind==='custom'?'violet':n.kind==='order'?'amber':''}">${n.kind==='custom'?'Customisation':n.kind==='order'?'Order note':'Follow-up'}</span> `:''}${n.text?`<span>${esc(n.text)}</span>`:''}${n.audio?`<audio controls src="${n.audio}"></audio>`:''}<br><small style="color:var(--muted)">${esc(userName(n.by))} · ${ago(n.t)} ${(isMgr()||n.by===ST.me)?`· <a href="#" data-act="delNote" data-id="${n.id}" data-lead="${n.lead}" data-order="${n.order||''}">delete</a>`:''}</small></div>`}

export { openLeadForm, saveLead, openLead, noteHtml };
