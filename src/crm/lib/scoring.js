// scoring
import { topbar } from '../app/render.js';
import { ST } from './session.js';
import { D } from './store.js';
import { av, esc, fdate, moneyK, today, ymd } from './utils.js';
import { ME, isAdmin } from './session.js';
import { VIEWS } from './views.js';
import { BOARD, boardData, boardText, inr } from './dailyBoard.js';

const inPeriod=(t,p)=>p==='all'||(t&&ymd(new Date(t)).slice(0,7)===today().slice(0,7));
function scoreRows(){
  const p=ST.period;
  return D.team.filter(t=>t.active!==false).map(t=>{
    const os=D.orders.filter(o=>o.owner===t.id&&o.status!=='Cancelled'&&inPeriod(o.created,p));
    const rev=os.reduce((s,o)=>s+(+o.total||0),0);
    const ls=D.leads.filter(l=>l.owner===t.id&&inPeriod(l.created,p)).length;
    const mt=D.meetings.filter(m=>m.owner===t.id&&m.status==='Done'&&inPeriod(m.date&&new Date(m.date+'T00:00').getTime(),p)).length;
    const tk=D.tasks.filter(x=>x.owner===t.id&&x.done&&inPeriod(x.doneAt,p)).length;
    const allLeads=D.leads.filter(l=>l.owner===t.id).length||1;const wonAll=D.leads.filter(l=>l.owner===t.id&&l.stage==='Won').length;
    const pts=Math.round(os.length*50+rev/10000+ls*2+mt*5+tk);
    return {id:t.id,name:t.name,won:os.length,rev,leads:ls,meets:mt,tasks:tk,conv:Math.round(wonAll/allLeads*100),pts,target:t.target||0,role:t.role}
  }).sort((a,b)=>b.pts-a.pts)}
const canSetGoals=()=>isAdmin()||roleIdsOf(ME()).some(r=>['manager','sales_lead'].includes(r));
VIEWS.scoreboard=()=>{
  const view=ST.tab.score||'board';
  const vt=`<div class="tabs" style="margin-bottom:14px"><button class="tab ${view==='board'?'on':''}" data-act="tab" data-k="score" data-v="board">Leaderboard</button><button class="tab ${view==='goals'?'on':''}" data-act="tab" data-k="score" data-v="goals">Goals &amp; roadmap</button><button class="tab ${view==='daily'?'on':''}" data-act="tab" data-k="score" data-v="daily">Daily group update</button></div>`;
  if(view==='daily')return topbar('Scoreboard','Daily sales scoreboard for the team WhatsApp group')+vt+dailyView(canSetGoals());
  if(view==='goals')return topbar('Scoreboard','Each person’s monthly goals, split into weekly steps')+vt+goalsView(canSetGoals());
  const rows=scoreRows();const per=ST.period;const top=rows.slice(0,3);
  const order=[top[1],top[0],top[2]].filter(Boolean);const hts={0:150,1:190,2:120};const cols=['#8a90a6','#eaa51a','#b5651d'];
  const medal=r=>top.indexOf(r);
  return topbar('Scoreboard','Points: sale 50 · meeting 5 · new lead 2 · task 1 · ₹10K sold 1',`<div class="tabs"><button class="tab ${per==='month'?'on':''}" data-act="period" data-v="month">This month</button><button class="tab ${per==='all'?'on':''}" data-act="period" data-v="all">All time</button></div>`)+
  vt+(rows.length&&rows[0].pts>0?`<div class="card" style="margin-bottom:14px"><div class="podium">${order.map(r=>{const m=medal(r);return `<div style="height:${hts[m]}px;background:${cols[m]}"><b style="font:800 22px var(--fd)">${m+1}</b>${av(r.name,r.id)}<b>${esc(r.name.split(' ')[0])}</b><span style="font-size:12px">${r.pts} pts</span></div>`}).join('')}</div></div>`:`<div class="card empty" style="margin-bottom:14px"><b>No points yet</b>Points start counting with the first order, meeting or lead.</div>`)+
  `<div class="card tblw"><table><thead><tr><th>#</th><th>Sales person</th><th class="num">Leads</th><th class="num">Meetings</th><th class="num">Orders</th><th class="num">Revenue</th><th class="num">Win %</th><th style="min-width:150px">Monthly target</th><th class="num">Points</th></tr></thead><tbody>${rows.map((r,i)=>{const mrev=D.orders.filter(o=>o.owner===r.id&&o.status!=='Cancelled'&&inPeriod(o.created,'month')).reduce((s,o)=>s+(+o.total||0),0);const pc=r.target?Math.min(100,mrev/r.target*100):0;
   return `<tr><td><b>${i+1}</b></td><td><div class="row" style="flex-wrap:nowrap">${av(r.name,r.id)}<b>${esc(r.name)}</b></div></td><td class="num">${r.leads}</td><td class="num">${r.meets}</td><td class="num">${r.won}</td><td class="num">${moneyK(r.rev)}</td><td class="num">${r.conv}%</td><td><div class="prog"><i style="width:${pc}%;background:${pc>=100?'var(--teal)':'var(--accent)'}"></i></div><small style="color:var(--muted)">${moneyK(mrev)} of ${moneyK(r.target)}</small></td><td class="num"><b style="font:800 18px var(--fd)">${r.pts}</b></td></tr>`}).join('')}</tbody></table></div>`};

export { inPeriod, scoreRows };

// ---------- Goals & roadmap ----------
// Monthly goals per person (set by the owner, an admin, a manager or the sales leader). Each goal is split into
// a 4-step roadmap for the month (25% by day 7, 50% by day 14, 75% by day 21, 100% by month end).
import { SITE_TYPES } from './constants.js';
import { roleIdsOf } from './roles.js';
import { addDays, ico as ico2 } from './utils.js';
const GOALS=[['leads','New leads'],['visits','Site / showroom visits done'],['quotes','Quotations sent'],['orders','Orders won'],['revenue','Sales value (₹)']];
const ROLE_GOALS={telesales:{leads:80,visits:15},sales:{visits:12,quotes:10,orders:4},sales_lead:{quotes:15,orders:6},marketing:{leads:150},crm:{orders:0}};
function goalsOf(t){
  const g=Object.assign({},...roleIdsOf(t).map(r=>ROLE_GOALS[r]||{}),t.goals||{});
  if(t.target)g.revenue=+t.target;Object.keys(g).forEach(k=>{if(!(+g[k]>0))delete g[k]});return g}
// Count of one goal for a person between two dates (YYYY-MM-DD, inclusive).
function actual(t,k,f,to){
  const inR=ms=>{if(!ms)return false;const d=ymd(new Date(ms));return d>=f&&d<=to};
  const mkt=roleIdsOf(t).includes('marketing');
  if(k==='leads')return D.leads.filter(l=>(mkt||l.owner===t.id)&&inR(l.created)).length;
  if(k==='visits')return D.meetings.filter(m=>m.owner===t.id&&m.status==='Done'&&(SITE_TYPES.includes(m.type)||m.type==='Showroom visit')&&m.date>=f&&m.date<=to).length;
  if(k==='quotes')return D.leads.filter(l=>l.owner===t.id).reduce((s,l)=>s+(l.log||[]).filter(x=>x.kind==='stage'&&/→ Quote Sent$/.test(x.text||'')&&inR(x.t)).length,0);
  const os=D.orders.filter(o=>o.owner===t.id&&o.status!=='Cancelled'&&inR(o.created));
  if(k==='orders')return os.length;
  if(k==='revenue')return os.reduce((s,o)=>s+(+o.total||0),0);
  return 0}
function roadmap(t){
  const td=today(),first=td.slice(0,8)+'01';const [y,m]=td.split('-').map(Number);const dim=new Date(y,m,0).getDate();const last=td.slice(0,8)+String(dim).padStart(2,'0');
  const ends=[addDays(first,6),addDays(first,13),addDays(first,20),last];const g=goalsOf(t);const day=+td.slice(8);
  return Object.keys(g).map(k=>{const goal=+g[k];const now=actual(t,k,first,td);
    const steps=ends.map((e,i)=>{const need=Math.ceil(goal*(i+1)/4);const got=actual(t,k,first,e<td?e:td);return {e,need,state:got>=need?'done':e<td?'missed':(i===0||ends[i-1]<td)?'now':'next'}});
    const pace=goal*day/dim;const proj=Math.round(now/Math.max(1,day)*dim);
    return {k,label:GOALS.find(x=>x[0]===k)[1],goal,now,pct:Math.min(100,Math.round(now/goal*100)),status:now>=goal?'Achieved':now>=pace*0.9?'On track':'Behind',proj,steps}})}
const fmt=(k,v)=>k==='revenue'?moneyK(v):String(v);
function goalsView(canSet){
  const ppl=D.team.filter(t=>t.active!==false);
  return ppl.map(t=>{const rm=roadmap(t);
    return `<div class="card" style="margin-bottom:14px"><h3><span class="row" style="flex-wrap:nowrap;gap:8px">${av(t.name,t.id)}${esc(t.name)} <small style="color:var(--muted);font-weight:500">${esc(t.designation||'')}</small></span><span class="r">${canSet?`<button class="btn sm" data-act="editGoals" data-id="${t.id}">${ico2('edit')}Set goals</button>`:''}</span></h3>
    ${rm.length?rm.map(g=>`<div style="margin:10px 0 14px"><div class="row" style="justify-content:space-between"><b>${g.label}</b><span><b>${fmt(g.k,g.now)}</b> of ${fmt(g.k,g.goal)} · <span class="pill ${g.status==='Behind'?'red':'teal'}">${g.status}</span> <small style="color:var(--muted)">month-end at this pace: ${fmt(g.k,g.proj)}</small></span></div>
     <div class="prog" style="margin:6px 0"><i style="width:${g.pct}%;background:${g.status==='Behind'?'var(--red)':'var(--teal)'}"></i></div>
     <div class="grid g4" style="gap:6px">${g.steps.map((s,i)=>`<div style="padding:6px 8px;border-radius:8px;font-size:12px;border:1px solid var(--line);background:${s.state==='done'?'var(--teal)':s.state==='missed'?'#d4433b22':s.state==='now'?'var(--amber-bg)':'transparent'};color:${s.state==='done'?'#fff':'inherit'}"><b>Week ${i+1}</b> · ${fmt(g.k,s.need)}<br>${s.state==='done'?'✓ reached':s.state==='missed'?'missed':s.state==='now'?'this week':'by '+fdate(s.e)}</div>`).join('')}</div></div>`).join(''):'<div class="empty">No goals set yet.</div>'}</div>`}).join('')}
export { GOALS, ROLE_GOALS, goalsOf, actual, roadmap, goalsView };

// ---------- Daily group update ----------
function dailyView(canSet){
  const day=ST.boardDay||today();const x=boardData(day);const mine=D.settings.find(r=>r.kind==='dreport'&&r.person===ST.me&&r.date===today());
  return `<div class="grid g2" style="align-items:start"><div class="card"><h3>Message<span class="r"><input type="date" class="search" data-set="boardDay" value="${day}" style="max-width:160px"></span></h3>
   <textarea id="board_txt" class="search" rows="26" style="font-family:monospace;font-size:13px">${esc(boardText(day))}</textarea>
   <div class="row" style="margin-top:8px"><button class="btn wa" data-act="boardSend">${ico2('msg')}Send to WhatsApp group</button><button class="btn" data-act="boardCopy">${ico2('link')}Copy</button>${canSet?`<button class="btn" data-act="boardSet">${ico2('gear')}Board settings</button>`:''}</div>
   <p class="note" style="margin-top:8px">Built from orders in the CRM (owner of the order = the sales person). You can edit the text before sending.</p></div>
  <div class="grid" style="align-content:start"><div class="card"><h3>Team<span class="r">${inr(x.ach)} of ${inr(x.goal)} · ${x.left} days left</span></h3><div class="prog" style="margin-bottom:10px"><i style="width:${Math.min(100,x.goal?x.ach/x.goal*100:0)}%"></i></div>
   ${x.ppl.map(p=>`<div class="sw-row"><div class="row" style="flex-wrap:nowrap;gap:8px">${av(p.t.name,p.t.id)}<div><b>${esc(p.t.name)}${p.tl?' (TL)':''}</b><small>${inr(p.ach)} of ${inr(p.goal)} · today ${p.today} sale${p.today===1?'':'s'}</small></div></div><span class="sp"></span><span class="pill ${p.report?'teal':'red'}">${p.report?'report ✓':'no report'}</span></div>`).join('')||'<div class="empty">Set monthly targets for the sales team (Admin → Team, or Goals).</div>'}</div>
   <div class="card"><h3>My daily report · ${fdate(today())}<span class="r">${mine?'<span class="pill teal">submitted</span>':'before '+BOARD().reportBy}</span></h3><button class="btn ${mine?'':'pri'}" data-act="dReport">${mine?'Edit my report':'Submit daily report'}</button></div></div></div>`}
