// dashboard
import { topbar } from '../app/render.js';
import { STAGES } from '../lib/constants.js';
import { heat, srcBadge } from '../lib/leadHelpers.js';
import { scoreRows } from '../lib/scoring.js';
import { ME, isAdmin, myLeads, myMeets, myOrders, myTasks, userName } from '../lib/session.js';
import { D } from '../lib/store.js';
import { av, esc, fdate, ico, money, moneyK, nowLocal, today, ymd } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';

VIEWS.dashboard=()=>{
  const ls=myLeads(),open=ls.filter(l=>!['Won','Lost'].includes(l.stage));
  const mk=today().slice(0,7);
  const orders=myOrders().filter(o=>o.status!=='Cancelled');
  const monthRev=orders.filter(o=>ymd(new Date(o.created||0)).slice(0,7)===mk).reduce((s,o)=>s+(+o.total||0),0);
  const pv=open.reduce((s,l)=>s+(+l.budget||0),0);
  const now=nowLocal();
  const due=myTasks().filter(t=>!t.done&&t.at&&t.at.slice(0,10)<=today()).sort((a,b)=>a.at.localeCompare(b.at));
  const meets=myMeets().filter(m=>m.date===today()&&m.status!=='Done').sort((a,b)=>(a.time||'').localeCompare(b.time||''));
  const hot=open.filter(l=>(heat(l)||[])[0]==='Hot').slice(0,5);
  const hr=new Date().getHours();const greet=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
  const funnel=STAGES.slice(0,7).map(([s,c])=>{const n=ls.filter(l=>l.stage===s).length;return {s,c,n}});const mx=Math.max(1,...funnel.map(f=>f.n));
  const board=scoreRows().slice(0,3);
  const empty=!D.leads.length;
  return topbar(`${greet}, ${esc(ME().name.split(' ')[0])}`,new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'}),
   `<button class="btn" data-act="newMeeting">${ico('cal')}Meeting</button><button class="btn pri" data-act="newLead">${ico('plus')}New lead</button>`)+
  (empty?`<div class="card empty" style="margin-bottom:14px"><b>Your CRM is ready</b>Add your first lead, or load example data to look around. ${isAdmin()?`<br><br><button class="btn dark" data-act="loadSample">Load example data</button>`:''}</div>`:'')+
  `<div class="grid g4" style="margin-bottom:14px">
   <div class="card kpi"><span>Open leads</span><b>${open.length}</b><em>${ls.filter(l=>l.stage==='New').length} new, untouched</em></div>
   <div class="card kpi"><span>Pipeline value</span><b>${moneyK(pv)}</b><em>${hot.length} hot right now</em></div>
   <div class="card kpi"><span>Revenue this month</span><b>${moneyK(monthRev)}</b><em>${orders.length} active orders</em></div>
   <div class="card kpi"><span>Due today</span><b>${due.length+meets.length}</b><em>${meets.length} meetings, ${due.length} tasks</em></div></div>
  <div class="grid g21"><div class="grid" style="align-content:start">
   <div class="card"><h3>Today's agenda<span class="r"><a href="#" data-act="go" data-v="tasks">All reminders</a></span></h3><div class="mini">
    ${meets.map(m=>`<div class="li">${ico('cal')}<div><b>${esc(m.time||'')} · ${esc(m.title)}</b><small>${esc(m.type)} · ${esc(userName(m.owner))}</small></div><button class="btn sm" data-act="meetDone" data-id="${m.id}">Done</button></div>`).join('')}
    ${due.slice(0,8).map(t=>`<div class="li"><button class="btn sm" data-act="taskDone" data-id="${t.id}" aria-label="Mark done">${ico('check')}</button><div><b>${esc(t.title)}</b><small class="${t.at<now?'hot':''}">${fdate(t.at)}${t.at<now?' · overdue':''}</small></div></div>`).join('')}
    ${!due.length&&!meets.length?'<div class="empty">Nothing due. A good day to follow up on warm leads.</div>':''}</div></div>
   <div class="card"><h3>Hot leads<span class="r"><a href="#" data-act="go" data-v="pipeline">Open pipeline</a></span></h3><div class="mini">
    ${hot.map(l=>`<div class="li" style="cursor:pointer" data-act="lead" data-id="${l.id}">${av(l.name,l.id)}<div><b>${esc(l.name)}</b><small>${esc(l.interest||'')} · ${money(l.budget)} · ${esc(l.stage)}</small></div>${srcBadge(l.source)}</div>`).join('')||'<div class="empty">No hot leads yet.</div>'}</div></div></div>
  <div class="grid" style="align-content:start">
   <div class="card"><h3>Sales funnel</h3>${funnel.map(f=>`<div style="margin-bottom:8px"><div class="row" style="justify-content:space-between;font-size:12px"><span>${f.s}</span><b>${f.n}</b></div><div class="prog"><i style="width:${f.n/mx*100}%;background:${f.c}"></i></div></div>`).join('')}</div>
   <div class="card"><h3>Top performers<span class="r"><a href="#" data-act="go" data-v="scoreboard">Scoreboard</a></span></h3><div class="mini">${board.map((r,i)=>`<div class="li"><b style="width:18px;font-family:var(--fd)">${i+1}</b>${av(r.name,r.id)}<div><b>${esc(r.name)}</b><small>${r.won} won · ${moneyK(r.rev)}</small></div><b>${r.pts}</b></div>`).join('')||'<div class="empty">Scores appear after the first sale.</div>'}</div></div></div></div>`};
