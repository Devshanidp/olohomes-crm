// dashboard
import { topbar } from '../app/render.js';
import { STAGES } from '../lib/constants.js';
import { heat, srcBadge } from '../lib/leadHelpers.js';
import { scoreRows } from '../lib/scoring.js';
import { ME, isAdmin, myLeads, myMeets, myOrders, myTasks, userName } from '../lib/session.js';
import { D } from '../lib/store.js';
import { av, esc, fdate, ico, money, moneyK, nowLocal, today, ymd } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { PERIODS, inRange, label, range } from '../lib/period.js';
import { SOURCES, srcColor } from '../lib/constants.js';
import { dutyList } from './profile.js';
import { ST, isMgr } from '../lib/session.js';
import { autoOn } from '../lib/autopilot.js';

const periodBar=rg=>`<div class="row" style="margin-bottom:12px;gap:8px"><div class="tabs" style="padding:0">${PERIODS.map(p=>`<button class="tab ${(ST.dper||'today')===p[0]?'on':''}" data-act="dper" data-v="${p[0]}">${p[1]}</button>`).join('')}</div>${(ST.dper==='custom')?`<input type="date" class="search" data-set="dFrom" value="${rg[0]}" style="max-width:160px"> to <input type="date" class="search" data-set="dTo" value="${rg[1]}" style="max-width:160px">`:''}<small style="color:var(--muted)">${label(rg)}</small></div>`;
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
  const funnel=STAGES.filter(s=>s[0]!=='Lost').map(([s,c])=>{const n=ls.filter(l=>l.stage===s).length;return {s,c,n}});const mx=Math.max(1,...funnel.map(f=>f.n));
  const board=scoreRows().slice(0,3);
  const empty=!D.leads.length;
  const rg=range();
  const nl=ls.filter(l=>inRange(l.created,rg));
  const feed=ls.flatMap(l=>(l.log||[]).filter(e=>inRange(e.t,rg)).map(e=>({l,e}))).sort((a,b)=>b.e.t-a.e.t);
  const moves=feed.filter(x=>x.e.kind==='stage');
  const wonN=moves.filter(x=>/Won$/.test(x.e.text)).length,lostN=moves.filter(x=>/Lost$/.test(x.e.text)).length;
  const po=orders.filter(o=>inRange(o.created,rg));
  const coll=myOrders().flatMap(o=>o.pays||[]).filter(p=>inRange(p.t,rg)).reduce((a,p)=>a+(+p.amt||0),0);
  const fups=myTasks().filter(t=>t.done&&inRange(t.doneAt,rg)).length;
  const sc={};nl.forEach(l=>sc[l.source||'Other']=(sc[l.source||'Other']||0)+1);const bySrc=Object.entries(sc).sort((a,b)=>b[1]-a[1]);
  const team=D.team.filter(t=>t.active!==false).map(t=>({t,nl:nl.filter(l=>l.owner===t.id).length,mv:moves.filter(x=>x.e.by===t.id).length,fu:D.tasks.filter(k=>k.owner===t.id&&k.done&&inRange(k.doneAt,rg)).length,won:moves.filter(x=>x.e.by===t.id&&/Won$/.test(x.e.text)).length,od:D.tasks.filter(k=>k.owner===t.id&&!k.done&&k.at&&k.at<now).length}));
  return topbar(`${greet}, ${esc(ME().name.split(' ')[0])}`,new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'}),
   `<button class="btn" data-act="newMeeting">${ico('cal')}Meeting</button><button class="btn pri" data-act="newLead">${ico('plus')}New lead</button>`)+
  (empty?`<div class="card empty" style="margin-bottom:14px"><b>Your CRM is ready</b>Add your first lead, or load example data to look around. ${isAdmin()?`<br><br><button class="btn dark" data-act="loadSample">Load example data</button>`:''}</div>`:'')+
  periodBar(rg)+
  `<div class="grid g4" style="margin-bottom:14px">
   <div class="card kpi"><span>New leads</span><b>${nl.length}</b><em>${nl.filter(l=>l.capture).length} came in automatically</em></div>
   <div class="card kpi"><span>Pipeline updates</span><b>${moves.length}</b><em>${wonN} won · ${lostN} lost</em></div>
   <div class="card kpi"><span>Orders</span><b>${moneyK(po.reduce((s,o)=>s+(+o.total||0),0))}</b><em>${po.length} new orders</em></div>
   <div class="card kpi"><span>Collected</span><b>${moneyK(coll)}</b><em>${fups} follow-ups done</em></div></div>
  <div class="grid g4" style="margin-bottom:14px">
   <div class="card kpi"><span>Open leads (now)</span><b>${open.length}</b><em>${ls.filter(l=>l.stage==='New').length} new, untouched</em></div>
   <div class="card kpi"><span>Pipeline value</span><b>${moneyK(pv)}</b><em>${hot.length} hot right now</em></div>
   <div class="card kpi"><span>Revenue this month</span><b>${moneyK(monthRev)}</b><em>${orders.length} active orders</em></div>
   <div class="card kpi"><span>Due today</span><b>${due.length+meets.length}</b><em>${meets.length} meetings, ${due.length} tasks</em></div></div>
  <div class="grid g21" style="margin-bottom:14px"><div class="card"><h3>Updates · ${label(rg)}<span class="r">${feed.length} activities</span></h3><div class="tl" style="max-height:340px;overflow:auto">${feed.slice(0,40).map(x=>`<div class="it" style="cursor:pointer" data-act="lead" data-id="${x.l.id}"><b>${esc(x.l.name)}</b> — ${esc(x.e.text)}<br><small>${esc(userName(x.e.by))} · ${fdate(ymd(new Date(x.e.t)))}, ${new Date(x.e.t).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</small></div>`).join('')||'<div class="empty">No updates in this period.</div>'}</div></div>
   <div class="grid" style="align-content:start"><div class="card"><h3>New leads by source</h3>${bySrc.length?bySrc.map(([k,n])=>`<div style="margin-bottom:8px"><div class="row" style="justify-content:space-between;font-size:12px"><span>${esc(k)}</span><b>${n}</b></div><div class="prog"><i style="width:${n/Math.max(1,nl.length)*100}%;background:${srcColor(k)}"></i></div></div>`).join(''):'<div class="empty">No new leads in this period.</div>'}</div>
   <div class="card"><h3>My duties today<span class="r"><a href="#" data-act="go" data-v="profile">My profile</a></span></h3>${dutyList(ME())}</div></div></div>
  ${isMgr()?`<div class="card tblw" style="margin-bottom:14px"><h3 style="padding:0 0 8px">Team activity · ${label(rg)}${autoOn()?'<span class="r pill teal">Autopilot on</span>':''}</h3><table><thead><tr><th>Person</th><th class="num">New leads given</th><th class="num">Stage updates</th><th class="num">Follow-ups done</th><th class="num">Won</th><th class="num">Overdue now</th></tr></thead><tbody>${team.map(r=>`<tr><td>${av(r.t.name,r.t.id)} <b>${esc(r.t.name)}</b> <small style="color:var(--muted)">${esc(r.t.designation||'')}</small></td><td class="num">${r.nl}</td><td class="num">${r.mv}</td><td class="num">${r.fu}</td><td class="num">${r.won}</td><td class="num" style="${r.od?'color:var(--red);font-weight:700':''}">${r.od}</td></tr>`).join('')}</tbody></table></div>`:''}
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
