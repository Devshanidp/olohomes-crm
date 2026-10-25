// scoring
import { topbar } from '../app/render.js';
import { ST } from './session.js';
import { D } from './store.js';
import { av, esc, moneyK, today, ymd } from './utils.js';
import { VIEWS } from './views.js';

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
VIEWS.scoreboard=()=>{
  const rows=scoreRows();const per=ST.period;const top=rows.slice(0,3);
  const order=[top[1],top[0],top[2]].filter(Boolean);const hts={0:150,1:190,2:120};const cols=['#8a90a6','#eaa51a','#b5651d'];
  const medal=r=>top.indexOf(r);
  return topbar('Scoreboard','Points: sale 50 · meeting 5 · new lead 2 · task 1 · ₹10K sold 1',`<div class="tabs"><button class="tab ${per==='month'?'on':''}" data-act="period" data-v="month">This month</button><button class="tab ${per==='all'?'on':''}" data-act="period" data-v="all">All time</button></div>`)+
  (rows.length&&rows[0].pts>0?`<div class="card" style="margin-bottom:14px"><div class="podium">${order.map(r=>{const m=medal(r);return `<div style="height:${hts[m]}px;background:${cols[m]}"><b style="font:800 22px var(--fd)">${m+1}</b>${av(r.name,r.id)}<b>${esc(r.name.split(' ')[0])}</b><span style="font-size:12px">${r.pts} pts</span></div>`}).join('')}</div></div>`:`<div class="card empty" style="margin-bottom:14px"><b>No points yet</b>Points start counting with the first order, meeting or lead.</div>`)+
  `<div class="card tblw"><table><thead><tr><th>#</th><th>Sales person</th><th class="num">Leads</th><th class="num">Meetings</th><th class="num">Orders</th><th class="num">Revenue</th><th class="num">Win %</th><th style="min-width:150px">Monthly target</th><th class="num">Points</th></tr></thead><tbody>${rows.map((r,i)=>{const mrev=D.orders.filter(o=>o.owner===r.id&&o.status!=='Cancelled'&&inPeriod(o.created,'month')).reduce((s,o)=>s+(+o.total||0),0);const pc=r.target?Math.min(100,mrev/r.target*100):0;
   return `<tr><td><b>${i+1}</b></td><td><div class="row" style="flex-wrap:nowrap">${av(r.name,r.id)}<b>${esc(r.name)}</b></div></td><td class="num">${r.leads}</td><td class="num">${r.meets}</td><td class="num">${r.won}</td><td class="num">${moneyK(r.rev)}</td><td class="num">${r.conv}%</td><td><div class="prog"><i style="width:${pc}%;background:${pc>=100?'var(--teal)':'var(--accent)'}"></i></div><small style="color:var(--muted)">${moneyK(mrev)} of ${moneyK(r.target)}</small></td><td class="num"><b style="font:800 18px var(--fd)">${r.pts}</b></td></tr>`}).join('')}</tbody></table></div>`};

export { inPeriod, scoreRows };
