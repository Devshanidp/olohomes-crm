// orders
import { topbar } from '../app/render.js';
import { logAct } from '../lib/automationRules.js';
import { ORDER_ST } from '../lib/constants.js';
import { waLink } from '../lib/leadHelpers.js';
import { ST, company, isMgr, myLeads, myOrders, userName } from '../lib/session.js';
import { D, by, put } from '../lib/store.js';
import { $, addDays, esc, fdate, ico, money, moneyK, toast, today, ymd } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { closeM, fld, fv, inp, modal, opts, teamOpts } from '../ui/modal.js';
import { noteHtml } from './leads.js';

const paid=o=>(o.pays||[]).reduce((s,p)=>s+(+p.amt||0),0);
const stCls=s=>({Confirmed:'blue','In production':'amber','Quality check':'violet',Dispatched:'blue',Delivered:'teal',Cancelled:'red'}[s]||'');
VIEWS.orders=()=>{
  let os=myOrders().slice().sort((a,b)=>(b.created||0)-(a.created||0));const f=ST.tab.orders||'';
  if(f)os=os.filter(o=>o.status===f);
  const act=myOrders().filter(o=>o.status!=='Cancelled');
  const tot=act.reduce((s,o)=>s+(+o.total||0),0),pd=act.reduce((s,o)=>s+paid(o),0);
  return topbar('Order management',isMgr()?'All team orders':'Your orders',`<button class="btn" data-act="exportOrders">${ico('down')}Export</button><button class="btn pri" data-act="newOrder">${ico('plus')}New order</button>`)+
  `<div class="grid g4" style="margin-bottom:14px"><div class="card kpi"><span>Orders</span><b>${act.length}</b></div><div class="card kpi"><span>Order value</span><b>${moneyK(tot)}</b></div><div class="card kpi"><span>Collected</span><b>${moneyK(pd)}</b></div><div class="card kpi"><span>Balance due</span><b style="color:var(--red)">${moneyK(tot-pd)}</b></div></div>
  <div class="tabs" style="margin-bottom:12px"><button class="tab ${!f?'on':''}" data-act="tab" data-k="orders" data-v="">All</button>${ORDER_ST.map(s=>`<button class="tab ${f===s?'on':''}" data-act="tab" data-k="orders" data-v="${s}">${s}</button>`).join('')}</div>
  <div class="card tblw">${os.length?`<table><thead><tr><th>Order</th><th>Customer</th><th>Status</th><th class="num">Total</th><th class="num">Balance</th><th>Delivery</th><th>Owner</th></tr></thead><tbody>${os.map(o=>`<tr class="click" data-act="order" data-id="${o.id}"><td><b>${esc(o.no)}</b><br><small style="color:var(--muted)">${fdate(ymd(new Date(o.created||0)))}</small></td><td>${esc(o.customer)}</td><td><span class="pill ${stCls(o.status)}">${o.status}</span></td><td class="num">${money(o.total)}</td><td class="num" style="${o.total-paid(o)>0?'color:var(--red)':''}">${money(o.total-paid(o))}</td><td>${fdate(o.delivery)}</td><td>${esc(userName(o.owner).split(' ')[0])}</td></tr>`).join('')}</tbody></table>`:`<div class="empty"><b>No orders yet</b>Mark a lead as Won or tap New order.</div>`}</div>`};
function openOrderForm(id,leadId){
  const o=id?by('orders',id):{items:[],owner:ST.me,status:'Confirmed',lead:leadId||'',delivery:addDays(today(),21),disc:0};
  const l=o.lead?by('leads',o.lead):null;const rows=[];for(let i=0;i<5;i++)rows.push(o.items[i]||{});
  const ps=D.products;
  modal(`<h2>${id?'Edit order '+esc(o.no):'New order'}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2><div id="ordform">
  <div class="row">${fld('Customer (lead)',`<select name="lead" id="ord_lead">${opts(myLeads().map(x=>[x.id,x.name+' · '+x.phone]),o.lead,'Walk-in customer (type name)')}</select>`)}${fld('Name if no lead',inp('customer',o.lead?'':o.customer))}</div>
  ${fld('Items',`<div style="display:grid;gap:6px">${rows.map((r,i)=>`<div class="row" style="flex-wrap:nowrap"><select class="search" name="p${i}" data-ordp="${i}" style="flex:2;min-width:0">${opts(ps.map(p=>[p.id,p.name+' · '+money(p.price)]),r.pid,i?'— none —':'Select product')}<option value="custom" ${r.pid==='custom'?'selected':''}>Custom item…</option></select><input class="search" name="n${i}" placeholder="Custom item name" value="${esc(r.pid==='custom'?r.name:'')}" style="flex:2;min-width:0"><input class="search" name="q${i}" type="number" min="1" value="${r.qty||''}" placeholder="Qty" style="flex:.6;min-width:0"><input class="search" name="r${i}" type="number" value="${r.price||''}" placeholder="Price" style="flex:1;min-width:0"></div>`).join('')}</div>`)}
  <div class="row">${fld('Discount (₹)',inp('disc',o.disc,'number'))}${fld('Advance received now (₹)',id?inp('adv','','number','Use "Add payment" later'):inp('adv','','number','0'))}${fld('Delivery date',inp('delivery',o.delivery,'date'))}</div>
  <div class="row">${fld('Delivery address',inp('addr',o.addr))}${isMgr()?fld('Owner',`<select name="owner">${teamOpts(o.owner)}</select>`):''}</div>
  ${fld('Customisation / production notes',`<textarea name="cnote" rows="3" placeholder="Fabric, polish, size changes, special instructions">${esc(o.cnote||'')}</textarea>`)}
  <div class="row" style="justify-content:space-between"><b id="ordTot" style="font:800 22px var(--fd)">Total ₹0</b><span><button class="btn pri" data-act="saveOrder" data-id="${id||''}">Save order</button> <button class="btn" data-act="closeM">Cancel</button></span></div></div>`,true);calcOrder()}
function readItems(v){const it=[];for(let i=0;i<5;i++){const pid=v['p'+i];if(!pid)continue;const q=+v['q'+i]||1,pr=+v['r'+i]||0;const p=by('products',pid);const name=pid==='custom'?(v['n'+i]||'Custom item'):(p?p.name:'Item');if(pr||pid==='custom'||p)it.push({pid,name,qty:q,price:pr})}return it}
function calcOrder(){const root=$('#ordform');if(!root)return;const v=fv(root);const sub=readItems(v).reduce((s,i)=>s+i.qty*i.price,0);const t=$('#ordTot');if(t)t.textContent='Total '+money(sub-(+v.disc||0))}
async function saveOrder(id){
  const v=fv();const items=readItems(v);if(!items.length){toast('Add at least one item','err');return}
  const ex=id?by('orders',id):null;const o=ex||{created:Date.now(),status:'Confirmed',pays:[],no:'OLO-'+(1001+D.orders.length)};
  const l=v.lead?by('leads',v.lead):null;
  if(!(l||v.customer.trim())){toast('Choose a lead or type the customer name','err');return}
  Object.assign(o,{lead:v.lead||'',customer:l?l.name:v.customer.trim(),phone:l?l.phone:o.phone||'',items,disc:+v.disc||0,total:items.reduce((s,i)=>s+i.qty*i.price,0)-(+v.disc||0),delivery:v.delivery,addr:v.addr,cnote:v.cnote,owner:v.owner||o.owner||ST.me});
  if(!ex&&+v.adv>0)o.pays=[{amt:+v.adv,t:Date.now(),by:ST.me,mode:'Advance'}];
  await put('orders',o);
  if(l&&!['Won'].includes(l.stage)){l.stage='Won';logAct(l,'Order '+o.no+' created · '+money(o.total),'order');await put('leads',l)}
  closeM();toast('Order '+o.no+' saved')}
function openOrder(id){
  const o=by('orders',id);if(!o)return;const bal=o.total-paid(o);
  const summary=`Order ${o.no} – ${company()}\n${o.items.map(i=>`${i.qty} × ${i.name} – ${money(i.qty*i.price)}`).join('\n')}\nTotal ${money(o.total)} · Paid ${money(paid(o))} · Balance ${money(bal)}\nDelivery: ${fdate(o.delivery)}`;
  const idx=ORDER_ST.indexOf(o.status);const lead=o.lead?by('leads',o.lead):null;
  const cn=lead?D.notes.filter(n=>n.lead===lead.id&&n.kind==='custom'):[];
  modal(`<h2>${esc(o.no)} <span class="pill ${stCls(o.status)}" style="margin-left:10px">${o.status}</span> <button class="btn sm" data-act="rptPdf" data-k="order" data-id="${o.id}">${ico('down')}Order PDF</button><button class="btn sm" data-act="rptPrint" data-k="order" data-id="${o.id}">Print</button><button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="tabs" style="margin-bottom:12px">${ORDER_ST.map(s=>`<button class="tab ${o.status===s?'on':''}" data-act="orderStatus" data-id="${id}" data-s="${s}">${s}</button>`).join('')}</div>
  <div class="grid g2" style="align-items:start"><div><div class="card" style="background:var(--surface2);box-shadow:none;margin-bottom:12px"><h3>${esc(o.customer)}</h3><small>${esc(o.phone||'')} ${o.addr?'· '+esc(o.addr):''}</small><table style="margin-top:8px"><tbody>${o.items.map(i=>`<tr><td>${esc(i.name)}</td><td class="num">${i.qty} × ${money(i.price)}</td><td class="num"><b>${money(i.qty*i.price)}</b></td></tr>`).join('')}${o.disc?`<tr><td>Discount</td><td></td><td class="num">−${money(o.disc)}</td></tr>`:''}<tr><td><b>Total</b></td><td></td><td class="num"><b>${money(o.total)}</b></td></tr></tbody></table></div>
  <div class="card" style="background:var(--surface2);box-shadow:none"><h3>Production notes</h3>${o.cnote?`<p style="margin:0 0 8px">${esc(o.cnote)}</p>`:''}${cn.map(n=>noteHtml(n)).join('')||(o.cnote?'':'<small style="color:var(--muted)">No customisation notes.</small>')}</div></div>
  <div><div class="card" style="background:var(--surface2);box-shadow:none;margin-bottom:12px"><h3>Payments<span class="r">Balance ${money(bal)}</span></h3><div class="prog" style="margin-bottom:8px"><i style="width:${Math.min(100,paid(o)/Math.max(1,o.total)*100)}%"></i></div>
   ${(o.pays||[]).map(p=>`<div class="row" style="justify-content:space-between"><span>${esc(p.mode||'Payment')} · ${fdate(ymd(new Date(p.t)))}</span><b>${money(p.amt)}</b></div>`).join('')||'<small style="color:var(--muted)">No payments recorded.</small>'}
   <div class="row" style="margin-top:10px"><input class="search" id="payamt" type="number" placeholder="Amount ₹" style="flex:1"><button class="btn dark" data-act="addPay" data-id="${id}">Add payment</button></div></div>
   <div class="row"><a class="btn wa" href="${waLink(o.phone,summary)}" target="_blank" rel="noopener">${ico('msg')}Send summary</a><button class="btn" data-act="editOrder" data-id="${id}">${ico('edit')}Edit</button>${isMgr()?`<button class="btn red" data-act="delOrder" data-id="${id}">${ico('trash')}</button>`:''}</div></div></div>`,true)}

export { paid, stCls, openOrderForm, readItems, calcOrder, saveOrder, openOrder };
