// charts
import { topbar } from '../app/render.js';
import { SOURCES, STAGES } from '../lib/constants.js';
import { scoreRows } from '../lib/scoring.js';
import { ST } from '../lib/session.js';
import { D, by } from '../lib/store.js';
import { esc, ico, moneyK, ymd } from '../lib/utils.js';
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

VIEWS.reports=()=>{
  const os=D.orders.filter(o=>o.status!=='Cancelled');const months=[];const d0=new Date();
  for(let i=5;i>=0;i--){const d=new Date(d0.getFullYear(),d0.getMonth()-i,1);months.push(ymd(d).slice(0,7))}
  const rev=months.map(m=>os.filter(o=>ymd(new Date(o.created||0)).slice(0,7)===m).reduce((s,o)=>s+(+o.total||0),0));
  const lab=months.map(m=>new Date(m+'-01T00:00').toLocaleDateString('en-IN',{month:'short'}));
  const src=SOURCES.map(([s,c])=>({l:s,c,v:D.leads.filter(l=>l.source===s).length})).filter(x=>x.v);
  const cat={};os.forEach(o=>o.items.forEach(i=>{const p=by('products',i.pid);const k=p?p.category:'Custom';cat[k]=(cat[k]||0)+i.qty*i.price}));
  const catItems=Object.entries(cat).sort((a,b)=>b[1]-a[1]).map(([l,v])=>({l,v,c:'var(--violet)'}));
  const won=D.leads.filter(l=>l.stage==='Won').length,lost=D.leads.filter(l=>l.stage==='Lost').length;
  const conv=D.leads.length?Math.round(won/D.leads.length*100):0;const aov=os.length?os.reduce((s,o)=>s+(+o.total||0),0)/os.length:0;
  const srcWon=src.map(x=>({l:x.l,c:x.c,v:D.leads.filter(l=>l.source===x.l&&l.stage==='Won').length}));
  const rows=scoreRows();
  return topbar('Reports','Revenue, lead sources and team performance',`<button class="btn" data-act="exportLeads">${ico('down')}Leads CSV</button><button class="btn" data-act="exportOrders">${ico('down')}Orders CSV</button>`)+
  `<div class="grid g4" style="margin-bottom:14px"><div class="card kpi"><span>Total leads</span><b>${D.leads.length}</b></div><div class="card kpi"><span>Win rate</span><b>${conv}%</b><em>${won} won · ${lost} lost</em></div><div class="card kpi"><span>Avg order value</span><b>${moneyK(aov)}</b></div><div class="card kpi"><span>Revenue (all)</span><b>${moneyK(os.reduce((s,o)=>s+(+o.total||0),0))}</b></div></div>
  <div class="grid g2" style="margin-bottom:14px"><div class="card"><h3>Revenue, last 6 months</h3>${barSVG(lab,rev,'var(--blue)')}</div>
  <div class="card"><h3>Where leads come from</h3>${src.length?`<div class="row" style="flex-wrap:nowrap;align-items:center">${donutSVG(src)}<div class="legend" style="flex-direction:column;gap:6px">${src.map(s=>`<span><i style="background:${s.c}"></i>${esc(s.l)} · ${s.v}</span>`).join('')}</div></div>`:'<div class="empty">No leads yet.</div>'}</div></div>
  <div class="grid g3" style="margin-bottom:14px"><div class="card"><h3>Sales by category</h3>${catItems.length?hbars(catItems,moneyK):'<div class="empty">No orders yet.</div>'}</div>
  <div class="card"><h3>Won deals by source</h3>${srcWon.some(x=>x.v)?hbars(srcWon.filter(x=>x.v)):'<div class="empty">No won deals yet.</div>'}</div>
  <div class="card"><h3>Pipeline by stage</h3>${hbars(STAGES.map(([s,c])=>({l:s,c,v:D.leads.filter(l=>l.stage===s).length})))}</div></div>
  <div class="card tblw"><h3>Team performance <span class="r">${ST.period==='month'?'This month':'All time'}</span></h3><table><thead><tr><th>Name</th><th class="num">Leads</th><th class="num">Meetings</th><th class="num">Orders</th><th class="num">Revenue</th><th class="num">Win %</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.name)}</b></td><td class="num">${r.leads}</td><td class="num">${r.meets}</td><td class="num">${r.won}</td><td class="num">${moneyK(r.rev)}</td><td class="num">${r.conv}%</td></tr>`).join('')}</tbody></table></div>`};

export { barSVG, donutSVG, hbars };
