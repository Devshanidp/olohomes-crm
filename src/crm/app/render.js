// navigation
import { ROLES } from '../lib/constants.js';
import { ME, ST, canView, company, isAdmin, myTasks } from '../lib/session.js';
import { $, av, esc, ico, nowLocal } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { loginView, wireLogin } from '../views/login.js';

const NAV=[['dashboard','Dashboard','home'],['pipeline','Pipeline','kanban'],['leads','Leads','users'],['tasks','Reminders','bell'],['meetings','Meetings','cal'],['catalog','Catalog','tag'],['albums','Photo albums','img'],['orders','Orders','cart'],['billing','Billing','rupee'],['scoreboard','Scoreboard','trophy'],['reports','Reports','chart'],['channels','Social channels','share'],['automations','Automations','bolt'],['admin','Admin panel','shield',2]];
// Which access area each screen belongs to (screens not listed are open to everyone).
const VIEW_AREA={pipeline:'leads',leads:'leads',tasks:'tasks',meetings:'meetings',catalog:'catalog',albums:'albums',orders:'orders',billing:'orders',scoreboard:'scoreboard',reports:'reports',channels:'channels',automations:'automations'};
const navFor=()=>NAV.filter(n=>n[3]===2?isAdmin():!VIEW_AREA[n[0]]||canView(VIEW_AREA[n[0]]));
const dueCount=()=>myTasks().filter(t=>!t.done&&t.at&&t.at<=nowLocal()).length;

function render(){
  const app=$('#app');if(!app)return;
  const act=document.activeElement,fid=act&&act.id,pos=act&&act.selectionStart;
  const sc=app.querySelector('.main');const st=sc?sc.scrollTop:0;
  if(!ME()){app.innerHTML=loginView();wireLogin();return}
  if(!navFor().find(n=>n[0]===ST.view))ST.view='dashboard';
  const nav=navFor();
  const side=`<aside class="side"><div class="brand"><span class="logo">${ico('home')}</span>${esc(company())}</div>`+
   nav.map(n=>`<button class="nav ${ST.view===n[0]?'on':''}" data-act="go" data-v="${n[0]}">${ico(n[2])}${n[1]}${n[0]==='tasks'&&dueCount()?`<span class="n">${dueCount()}</span>`:''}</button>`).join('')+
   `<div class="me">${av(ME().name,ME().id)}<div style="flex:1;min-width:0"><b>${esc(ME().name)}</b><small>${(ROLES.find(r=>r[0]===ME().role)||[0,''])[1]}</small></div><button class="nav" style="width:auto;padding:6px" data-act="theme" title="Theme">${ico('moon')}</button><button class="nav" style="width:auto;padding:6px" data-act="logout" title="Log out">${ico('out')}</button></div></aside>`;
  const v=VIEWS[ST.view]?VIEWS[ST.view]():'';
  const bt=[['dashboard','Home','home'],['pipeline','Pipeline','kanban'],['leads','Leads','users'],['tasks','Alerts','bell']].filter(n=>navFor().find(x=>x[0]===n[0])).map(n=>`<button class="${ST.view===n[0]?'on':''}" data-act="go" data-v="${n[0]}">${ico(n[2])}${n[1]}</button>`).join('')+`<button data-act="more">${ico('menu')}More</button>`;
  app.innerHTML=side+`<main class="main"><div class="wrap">${v}</div></main><nav class="bar-btm">${bt}</nav>`;
  const m=app.querySelector('.main');if(m)m.scrollTop=st;
  if(fid){const e=document.getElementById(fid);if(e){e.focus();try{if(pos!=null)e.setSelectionRange(pos,pos)}catch(_){}}}
}
const topbar=(title,sub,actions)=>`<div class="top"><h1>${title}<span class="sub">${sub||''}</span></h1>${actions||''}</div>`;
const live=(key,ph)=>`<input class="search" id="live_${key}" data-set="${key}" value="${esc(ST[key]||'')}" placeholder="${esc(ph)}" style="max-width:260px">`;

export { NAV, VIEW_AREA, navFor, dueCount, render, topbar, live };
