// navigation
import { applyPerms } from '../lib/access.js';
import { AREAS } from '../lib/constants.js';
import { roleNames } from '../lib/roles.js';
import { ME, ST, canSee, company, isAdmin, myTasks } from '../lib/session.js';
import { $, av, brandLogo, esc, ico, nowLocal } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { loginView, wireLogin } from '../views/login.js';
import { syncAccounts } from '../lib/accounts.js';
import { enquiryView } from '../views/capture.js';
import { landingView, initLanding } from '../views/landing.js';
import { wireEnquiry } from './actions2.js';
import { viewOn, modOn } from '../lib/modules.js';
import { checkInBar } from '../views/hrm.js';

// Menu, grouped by work: [view, label, icon] — each group shows only the screens the person can open.
const NAV_GROUPS=[['Overview',[['dashboard','Dashboard','home'],['scoreboard','Scoreboard','trophy'],['reports','Reports','chart']]],
 ['Sales',[['pipeline','Pipeline','kanban'],['leads','Leads','users'],['tasks','Reminders','bell'],['meetings','Meetings','cal'],['sites','Site visits','pin']]],
 ['Operations',[['orders','Orders','cart'],['suppliers','Suppliers','box'],['billing','Billing','rupee'],['accounts','Accounts & Finance','chart']]],
 ['Showcase',[['catalog','Catalog','tag'],['albums','Photo albums','img'],['channels','Social channels','share']]],
 ['Team',[['hrm','HR & attendance','check'],['automations','Automations','bolt'],['admin','Admin panel','shield'],['profile','My profile','users']]]];
const NAV=NAV_GROUPS.flatMap(g=>g[1]);
// A screen shows if the person has at least view access to its area. Admin panel is for admins only.
const areaOfView=v=>(AREAS.find(a=>a[2].includes(v))||[])[0];
const navFor=()=>NAV.filter(n=>viewOn(n[0])).filter(n=>n[0]==='dashboard'||n[0]==='hrm'||(n[0]==='suppliers'&&(canSee('orders')||canSee('accounts')))||(n[0]==='admin'?isAdmin():(areaOfView(n[0])?canSee(areaOfView(n[0])):true)));
const dueCount=()=>myTasks().filter(t=>!t.done&&t.at&&t.at<=nowLocal()).length;

function render(){
  const app=$('#app');if(!app)return;
  const act=document.activeElement,fid=act&&act.id,pos=act&&act.selectionStart;
  const sc=app.querySelector('.main');const st=sc?sc.scrollTop:0;
  if(location.hash==='#enquiry'){app.dataset.screen='';syncAccounts(false);app.innerHTML=enquiryView(ST.enqDone);wireEnquiry();return}
  if(!ME()){syncAccounts(false);
    // Visitors see the landing page; staff tap "Staff login" (#login).
    if(location.hash!=='#login'){const key='land'+(ST.enqDone?1:0);if(app.dataset.screen===key)return;
      app.innerHTML=landingView(ST.enqDone);app.dataset.screen=key;wireEnquiry();initLanding(app.querySelector('.ol-land'));return}
    app.dataset.screen='';app.innerHTML=loginView();wireLogin();return}
  app.dataset.screen='';
  if(!navFor().find(n=>n[0]===ST.view))ST.view='dashboard';
  const nav=navFor();
  const side=`<aside class="side"><div class="brand">${brandLogo()}<div>${esc(company())}<small>The art of comfort</small></div></div>`+
   NAV_GROUPS.map(g=>{const its=g[1].filter(n=>nav.find(x=>x[0]===n[0]));return its.length?`<div class="navh">${g[0]}</div>`+its.map(n=>`<button class="nav ${ST.view===n[0]?'on':''}" data-act="go" data-v="${n[0]}">${ico(n[2])}${n[1]}${n[0]==='tasks'&&dueCount()?`<span class="n">${dueCount()}</span>`:''}</button>`).join(''):''}).join('')+
   `<div class="me">${av(ME().name,ME().id)}<div style="flex:1;min-width:0"><b>${esc(ME().name)}</b><small>${esc(ME().designation||roleNames(ME()))}</small></div><button class="nav" style="width:auto;padding:6px" data-act="theme" title="Theme">${ico('moon')}</button><button class="nav" style="width:auto;padding:6px" data-act="logout" title="Log out">${ico('out')}</button></div></aside>`;
  const v=VIEWS[ST.view]?VIEWS[ST.view]():'';
  const bt=[['dashboard','Home','home'],['pipeline','Pipeline','kanban'],['leads','Leads','users'],['tasks','Alerts','bell']].filter(n=>nav.find(x=>x[0]===n[0])).map(n=>`<button class="${ST.view===n[0]?'on':''}" data-act="go" data-v="${n[0]}">${ico(n[2])}${n[1]}</button>`).join('')+`<button data-act="more">${ico('menu')}More</button>`;
  app.innerHTML=side+`<main class="main"><div class="wrap">${modOn('hrm')&&ST.view!=='hrm'?checkInBar():''}${v}</div></main><nav class="bar-btm">${bt}</nav>`;
  applyPerms(app.querySelector('.main'));
  syncAccounts(ST.view==='accounts');
  const m=app.querySelector('.main');if(m)m.scrollTop=ST._lastView===ST.view?st:0;ST._lastView=ST.view;
  if(fid){const e=document.getElementById(fid);if(e){e.focus();try{if(pos!=null)e.setSelectionRange(pos,pos)}catch(_){}}}
}
const topbar=(title,sub,actions)=>`<div class="top">${ST.view!=='dashboard'?`<button class="btn sm backbtn" data-act="back" aria-label="Back">${ico('back')}</button>`:''}<h1>${title}<span class="sub">${sub||''}</span></h1>${actions||''}</div>`;
const live=(key,ph)=>`<input class="search" id="live_${key}" data-set="${key}" value="${esc(ST[key]||'')}" placeholder="${esc(ph)}" style="max-width:260px">`;

export { NAV, NAV_GROUPS, navFor, dueCount, render, topbar, live };
