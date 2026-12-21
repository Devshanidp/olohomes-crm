// charts
import { topbar } from '../app/render.js';
import { SOURCES, STAGES } from '../lib/constants.js';
import { scoreRows } from '../lib/scoring.js';
import { ST, ME, isAdmin, isMgr, userName } from '../lib/session.js';
import { D, by } from '../lib/store.js';
import { esc, ico, moneyK, ymd, today } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';

function barSVG(labels,vals,color,fmt){
  const W=560,H=220,pl=44,pb=26,pt=12,mx=Math.max(1,...vals)*1.1;const bw=(W-pl-10)/vals.length;
  let s=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;max-height:260px" role="img" aria-label="Bar chart">`;
  for(let i=0;i<=4;i++){const y=pt+(H-pb-pt)*(1-i/4);s+=`<line x1="${pl}" x2="${W-6}" y1="${y}" y2="${y}" style="stroke:var(--line)"/><text x="${pl-6}" y="${y+4}" text-anchor="end" font-size="10" style="fill:var(--muted)">${(fmt||moneyK)(mx*i/4)}</text>`}
  vals.forEach((v,i)=>{const h=(H-pb-pt)*v/mx;const x=pl+i*bw+bw*.18,w=bw*.64;s+=`<rect x="${x}" y="${H-pb-h}" width="${w}" height="${h}" rx="5" fill="${color}"/><text x="${x+w/2}" y="${H-8}" text-anchor="middle" font-size="10.5" style="fill:var(--muted)">${esc(labels[i])}</text>${v?`<text x="${x+w/2}" y="${H-pb-h-5}" text-anchor="middle" font-size="10" font-weight="700" style="fill:var(--ink)">${(fmt||moneyK)(v)}</text>`:''}`});
  return s+'</svg>'}
function donutSVG(items){
  const tot=items.reduce((s,i)=>s+i.v,0)||1;let off=0;const R=60,C=2*Math.PI*R;
  let s=`<svg viewBox="0 0 160 160" style="width:150px;height:150px;flex:none" role="img" aria-label="Leads by source"><circle cx="80" cy="80" r="${R}" fill="none" style="stroke:var(--line)" stroke-width="22"/>`;
  items.forEach(i=>{const len=i.v/tot*C;s+=`<circle cx="80" cy="80" r="${R}" fill="none" stroke="${i.c}" stroke-width="22" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-off}" transform="rotate(-90 80 80)"/>`;off+=len});
  return s+`<text x="80" y="78" text-anchor="middle" font-size="26" font-weight="800" style="fill:var(--ink);font-family:var(--fd)">${tot}</text><text x="80" y="96" text-anchor="middle" font-size="10" style="fill:var(--muted)">leads</text></svg>`}
function hbars(items,fmt){const mx=Math.max(1,...items.map(i=>i.v));return items.map(i=>`<div style="margin-bottom:9px"><div class="row" style="justify-content:space-between;font-size:12px"><span>${esc(i.l)}</span><b>${(fmt||String)(i.v)}</b></div><div class="prog"><i style="width:${i.v/mx*100}%;background:${i.c||'var(--blue)'}"></i></div></div>`).join('')}

function analyticsTab(){
  const os=D.orders.filter(o=>o.status!=='Cancelled');const months=[];const d0=new Date();
  for(let i=5;i>=0;i--){const d=new Date(d0.getFullYear(),d0.getMonth()-i,1);months.push(ymd(d).slice(0,7))}
  const rev=months.map(m=>os.filter(o=>ymd(new Date(o.created||0)).slice(0,7)===m).reduce((s,o)=>s+(+o.total||0),0));
  const lab=months.map(m=>new Date(m+'-01T00:00').toLocaleDateString('en-IN',{month:'short'}));
  const src=SOURCES.map(([s,c])=>({l:s,c,v:D.leads.filter(l=>l.source===s).length})).filter(x=>x.v);
  const cat={};os.forEach(o=>(o.items||[]).forEach(i=>{const p=by('products',i.pid);const k=p?p.category:'Custom';cat[k]=(cat[k]||0)+i.qty*i.price}));
  const catItems=Object.entries(cat).sort((a,b)=>b[1]-a[1]).map(([l,v])=>({l,v,c:'var(--violet)'}));
  const won=D.leads.filter(l=>l.stage==='Won').length,lost=D.leads.filter(l=>l.stage==='Lost').length;
  const closed=won+lost,conv=closed?Math.round(won/closed*100):0,leadConv=D.leads.length?(won/D.leads.length*100):0;const aov=os.length?os.reduce((s,o)=>s+(+o.total||0),0)/os.length:0;
  const srcWon=src.map(x=>({l:x.l,c:x.c,v:D.leads.filter(l=>l.source===x.l&&l.stage==='Won').length}));
  const rows=scoreRows();
  return `<div class="grid g4" style="margin-bottom:14px"><div class="card kpi"><span>Total leads</span><b>${D.leads.length}</b></div><div class="card kpi"><span>Win rate</span><b>${conv}%</b><em>${won} won · ${lost} lost · ${leadConv.toFixed(1)}% of all leads</em></div><div class="card kpi"><span>Avg order value</span><b>${moneyK(aov)}</b></div><div class="card kpi"><span>Revenue (all)</span><b>${moneyK(os.reduce((s,o)=>s+(+o.total||0),0))}</b></div></div>
  <div class="grid g2" style="margin-bottom:14px"><div class="card"><h3>Revenue, last 6 months</h3>${barSVG(lab,rev,'var(--blue)')}</div>
  <div class="card"><h3>Where leads come from</h3>${src.length?`<div class="row" style="flex-wrap:nowrap;align-items:center">${donutSVG(src)}<div class="legend" style="flex-direction:column;gap:6px">${src.map(s=>`<span><i style="background:${s.c}"></i>${esc(s.l)} · ${s.v}</span>`).join('')}</div></div>`:'<div class="empty">No leads yet.</div>'}</div></div>
  <div class="grid g3" style="margin-bottom:14px"><div class="card"><h3>Sales by category</h3>${catItems.length?hbars(catItems,moneyK):'<div class="empty">No orders yet.</div>'}</div>
  <div class="card"><h3>Won deals by source</h3>${srcWon.some(x=>x.v)?hbars(srcWon.filter(x=>x.v)):'<div class="empty">No won deals yet.</div>'}</div>
  <div class="card"><h3>Pipeline by stage</h3>${hbars(STAGES.map(([s,c])=>({l:s,c,v:D.leads.filter(l=>l.stage===s).length})))}</div></div>
  <div class="card tblw"><h3>Team performance <span class="r">${ST.period==='month'?'This month':'All time'}</span></h3><table><thead><tr><th>Name</th><th class="num">Leads</th><th class="num">Meetings</th><th class="num">Orders</th><th class="num">Revenue</th><th class="num">Win %</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.name)}</b></td><td class="num">${r.leads}</td><td class="num">${r.meets}</td><td class="num">${r.won}</td><td class="num">${moneyK(r.rev)}</td><td class="num">${r.conv}%</td></tr>`).join('')}</tbody></table></div>`}

function dailyReportsTab(){
  const me=ME();const admin=isMgr();
  const todayStr=today();
  // filter state
  const fMember=ST.drMember||'';
  const fFrom=ST.drFrom||'';
  const fTo=ST.drTo||'';
  const fSort=ST.drSort||'newest';
  // which reports to show
  let reps=admin?D.dailyreports:[...D.dailyreports.filter(r=>r.member===me.id)];
  if(fMember)reps=reps.filter(r=>r.member===fMember);
  if(fFrom)reps=reps.filter(r=>r.date>=fFrom);
  if(fTo)reps=reps.filter(r=>r.date<=fTo);
  reps=[...reps].sort((a,b)=>fSort==='oldest'?(a.date||'').localeCompare(b.date||''):(b.date||'').localeCompare(a.date||''));
  // has current user submitted today?
  const myToday=D.dailyreports.find(r=>r.member===me.id&&r.date===todayStr);
  const addBtn=`<button class="btn pri" data-act="openDailyReport" data-id="">${ico('plus')}${myToday?'Edit Today\'s Report':'Add Today\'s Report'}</button>`;
  const filters=admin?`<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:14px">
    <select class="search" style="max-width:180px" data-set="drMember"><option value="">All members</option>${D.team.filter(t=>t.active!==false).map(t=>`<option value="${t.id}"${fMember===t.id?' selected':''}>${esc(t.name)}</option>`).join('')}</select>
    <input type="date" class="search" style="max-width:150px" data-set="drFrom" value="${esc(fFrom)}" title="From date">
    <input type="date" class="search" style="max-width:150px" data-set="drTo" value="${esc(fTo)}" title="To date">
    <select class="search" style="max-width:150px" data-set="drSort"><option value="newest"${fSort==='newest'?' selected':''}>Newest first</option><option value="oldest"${fSort==='oldest'?' selected':''}>Oldest first</option></select>
    ${fMember||fFrom||fTo?`<button class="btn" data-act="clearDrFilters">${ico('x')} Clear</button>`:''}
  </div>`:'';
  const rows=reps.length?reps.map(r=>{
    const isOwn=r.member===me.id;
    return `<div class="card" style="margin-bottom:10px">
      <div class="row" style="justify-content:space-between;align-items:flex-start;gap:8px">
        <div>
          <b style="font-size:15px">${esc(r.date)}</b>
          ${admin&&r.member?`<span class="sub" style="margin-left:8px">${esc(userName(r.member))}</span>`:''}
        </div>
        <div class="row" style="gap:6px">
          ${isOwn?`<button class="btn sm" data-act="openDailyReport" data-id="${r.id}">${ico('edit')}</button>`:''}
          ${(isOwn||isAdmin())?`<button class="btn sm red" data-act="delDailyReport" data-id="${r.id}">${ico('trash')}</button>`:''}
        </div>
      </div>
      <div class="grid g3" style="margin:10px 0 8px;gap:8px">
        <div class="card kpi" style="padding:8px 12px"><span>Leads contacted</span><b>${r.leadsCount||0}</b></div>
        <div class="card kpi" style="padding:8px 12px"><span>Meetings done</span><b>${r.meetsCount||0}</b></div>
        <div class="card kpi" style="padding:8px 12px"><span>Orders closed</span><b>${r.ordersCount||0}</b></div>
      </div>
      ${r.summary?`<div style="margin-bottom:6px"><b>Work done:</b> ${esc(r.summary)}</div>`:''}
      ${r.challenges?`<div style="margin-bottom:6px"><b>Challenges:</b> ${esc(r.challenges)}</div>`:''}
      ${r.plan?`<div><b>Plan for tomorrow:</b> ${esc(r.plan)}</div>`:''}
    </div>`}).join(''):`<div class="empty">No daily reports yet.</div>`;
  return filters+`<div style="margin-bottom:14px">${addBtn}</div>`+rows}

function openDailyReportForm(id,{modal,fld,inp}){
  const r=id?D.dailyreports.find(x=>x.id===id):null;
  const me=ME();
  // if adding new, check if one exists today and use it
  const todayStr=today();
  const existing=!r&&me?D.dailyreports.find(x=>x.member===me.id&&x.date===todayStr):null;
  const rec=r||existing||null;
  const dt=rec?rec.date:todayStr;
  modal(`<h2>${rec?'Edit':'Add'} Daily Report<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  ${fld('Date',inp('drdate',dt,'date'))}
  ${fld('What did you do today?',`<textarea name="summary" rows="3" style="width:100%">${esc(rec?rec.summary||'':'')}</textarea>`)}
  <div class="grid g3" style="gap:8px">
  ${fld('Leads contacted',inp('leadsCount',rec?rec.leadsCount||'0':'0','number'))}
  ${fld('Meetings done',inp('meetsCount',rec?rec.meetsCount||'0':'0','number'))}
  ${fld('Orders closed',inp('ordersCount',rec?rec.ordersCount||'0':'0','number'))}
  </div>
  ${fld('Challenges faced',`<textarea name="challenges" rows="2" style="width:100%">${esc(rec?rec.challenges||'':'')}</textarea>`)}
  ${fld('Plan for tomorrow',`<textarea name="plan" rows="2" style="width:100%">${esc(rec?rec.plan||'':'')}</textarea>`)}
  <div class="row" style="margin-top:10px">
    <button class="btn pri" data-act="saveDailyReport" data-id="${rec?rec.id:''}">${ico('check')}Save report</button>
    <button class="btn" data-act="closeM">Cancel</button>
  </div>`,'wide')}

VIEWS.reports=()=>{
  const tab=ST.tab['reports']||'analytics';
  const tabs=`<div class="tabs row" style="margin-bottom:16px;gap:6px">
    <button class="btn${tab==='analytics'?' pri':''}" data-act="tab" data-k="reports" data-v="analytics">${ico('chart')}Analytics</button>
    <button class="btn${tab==='daily'?' pri':''}" data-act="tab" data-k="reports" data-v="daily">${ico('check')}Daily Reports</button>
  </div>`;
  const exportBtns=tab==='analytics'?`<button class="btn pri" data-act="rptPdf" data-k="sales">${ico('down')}Sales report PDF</button><button class="btn" data-act="exportLeads">${ico('down')}Leads CSV</button><button class="btn" data-act="exportOrders">${ico('down')}Orders CSV</button>`:'';
  return topbar('Reports','',exportBtns)+tabs+(tab==='daily'?dailyReportsTab():analyticsTab())};

export { barSVG, donutSVG, hbars, openDailyReportForm };
