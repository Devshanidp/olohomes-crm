// pipeline
import { live, topbar } from '../app/render.js';
import { SOURCES, STAGES } from '../lib/constants.js';
import { heatPill, srcBadge } from '../lib/leadHelpers.js';
import { ST, isMgr, myLeads, userName } from '../lib/session.js';
import { D } from '../lib/store.js';
import { av, esc, fdate, ico, money, moneyK } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { opts } from '../ui/modal.js';
import { TL, leadTL, tlPill } from '../lib/timeline.js';
import { timelineOn } from '../lib/autopilot.js';

VIEWS.pipeline=()=>{
  let ls=myLeads();
  if(ST.fOwner)ls=ls.filter(l=>l.owner===ST.fOwner);if(ST.fSrc)ls=ls.filter(l=>l.source===ST.fSrc);
  if(ST.q)ls=ls.filter(l=>(l.name+l.phone+l.interest).toLowerCase().includes(ST.q.toLowerCase()));
  const filters=`<div class="row" style="margin-bottom:12px">${live('q','Search name or phone')}<select class="search" data-set="fSrc" style="max-width:160px">${opts(SOURCES.map(s=>s[0]),ST.fSrc,'All sources')}</select>${isMgr()?`<select class="search" data-set="fOwner" style="max-width:180px">${opts(D.team.map(t=>[t.id,t.name]),ST.fOwner,'Whole team')}</select>`:''}</div>`;
  const tlOn=timelineOn();const late=tlOn?ls.filter(l=>(leadTL(l)||{}).late).length:0;
  return topbar('Sales pipeline',late?`${late} lead${late>1?'s':''} past the stage timeline`:'Drag a card to move it to the next stage',`<button class="btn pri" data-act="newLead">${ico('plus')}New lead</button>`)+filters+
  `<div class="kan">${STAGES.map(([s,c])=>{const cl=ls.filter(l=>l.stage===s);const tot=cl.reduce((a,l)=>a+(+l.budget||0),0);
   return `<div class="col" data-stage="${s}"><h4><i style="background:${c}"></i>${s}<small>${tlOn&&TL().lead[s]?TL().lead[s]+'d · ':''}${cl.length} · ${moneyK(tot)}</small></h4>${cl.map(l=>`<div class="lc" draggable="true" data-id="${l.id}" data-act="lead">
    <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b>${esc(l.name)}</b>${heatPill(l)}</div>
    ${tlOn?`<div>${tlPill(leadTL(l))}</div>`:''}
    <small>${esc(l.interest||'General')} · ${esc(l.city||'')}</small>
    <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b style="font-family:var(--fd)">${money(l.budget)}</b>${srcBadge(l.source)}</div>
    <div class="row" style="justify-content:space-between;flex-wrap:nowrap;color:var(--muted);font-size:12px"><span>${l.next?'Next: '+fdate(l.next):'No follow-up set'}</span>${av(userName(l.owner),l.owner)}</div></div>`).join('')||'<div class="empty" style="padding:14px 4px;font-size:12px">Drop leads here</div>'}</div>`}).join('')}</div>`};
