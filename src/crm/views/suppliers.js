// Suppliers: supplier list and accounts (ordered, paid, balance), supplier orders (POs) with expected dates,
// and payments with screenshots. Every change writes an automatic note on the supplier (and on the customer order).
import { topbar } from '../app/render.js';
import { waLink } from '../lib/leadHelpers.js';
import { ST, isMgr, myOrders, userName } from '../lib/session.js';
import { D, by } from '../lib/store.js';
import { HOMEFY_SUPPLIERS, PAY_MODES, PO_ST, PAYS, POS, SUPS, advPay, canSup, ledger, poBal, poCls, poPaid, supName } from '../lib/suppliers.js';
import { ago, esc, fdate, ico, money, moneyK, today, addDays } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { fld, inp, modal, opts, teamOpts } from '../ui/modal.js';

const shotOf=pid=>D.photos.find(p=>p.spay===pid);
const lateTxt=p=>p.status!=='Received'&&p.status!=='Cancelled'&&p.expected?(p.expected<today()?`<span class="pill red">late since ${fdate(p.expected)}</span>`:p.expected===today()?'<span class="pill amber">due today</span>':''):'';

VIEWS.suppliers=()=>{
  const tab=ST.tab.sup||'list';const sups=SUPS();const ed=canSup();
  const tot=sups.reduce((a,s)=>a+ledger(s.id).bal,0);const mk=today().slice(0,7);
  const paidM=PAYS().filter(p=>(p.date||'').slice(0,7)===mk).reduce((a,p)=>a+(+p.amt||0),0);
  const open=POS().filter(p=>!['Received','Cancelled'].includes(p.status));const late=open.filter(p=>p.expected&&p.expected<today());
  const missing=HOMEFY_SUPPLIERS.filter(h=>!sups.some(s=>s.name.toLowerCase()===h.name.toLowerCase()));
  const kpi=(t,v,c)=>`<div class="card kpi"><span>${t}</span><b ${c?`style="color:${c}"`:''}>${v}</b></div>`;
  let body='';
  if(tab==='list'){const q=(ST.q||'').toLowerCase();const ls=sups.filter(s=>!q||(s.name+(s.contact||'')+(s.category||'')).toLowerCase().includes(q));
    body=(missing.length&&ed?`<div class="card" style="margin-bottom:14px"><h3>Starter suppliers<span class="r"><button class="btn sm pri" data-act="addHomefySups">${ico('plus')}Add all ${missing.length}</button></span></h3><small style="color:var(--muted)">${missing.map(h=>esc(h.name)).join(' · ')}</small></div>`:'')+
    `<div class="row" style="margin-bottom:12px"><input class="search" id="live_q" data-set="q" value="${esc(ST.q||'')}" placeholder="Search supplier" style="max-width:260px"></div>
    <div class="card tblw">${ls.length?`<table><thead><tr><th>Supplier</th><th>Category</th><th>Contact</th><th class="num">Open orders</th><th class="num">Ordered</th><th class="num">Paid</th><th class="num">Balance</th></tr></thead><tbody>${ls.map(s=>{const L=ledger(s.id);
     return `<tr class="click" data-act="supplier" data-id="${s.id}"><td><b>${esc(s.name)}</b>${L.late?` <span class="pill red">${L.late} late</span>`:''}</td><td>${esc(s.category||'')}</td><td>${esc(s.contact||'')}<br><small style="color:var(--muted)">${esc(s.wa||'')}</small></td><td class="num">${L.open}</td><td class="num">${money(L.ordered+L.opening)}</td><td class="num">${money(L.paid)}</td><td class="num" style="${L.bal>0?'color:var(--red)':''}"><b>${money(L.bal)}</b></td></tr>`}).join('')}</tbody></table>`:'<div class="empty"><b>No suppliers yet</b>Add your suppliers to place orders and keep their accounts.</div>'}</div>`}
  if(tab==='po'){const f=ST.poF||'open';let ls=POS();ls=f==='open'?ls.filter(p=>!['Received','Cancelled'].includes(p.status)):f==='late'?late:f==='all'?ls:ls.filter(p=>p.status===f);
    body=`<div class="tabs" style="margin-bottom:12px">${[['open','Open'],['late','Late'],...PO_ST.map(s=>[s,s]),['all','All']].map(x=>`<button class="tab ${f===x[0]?'on':''}" data-act="poF" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
    <div class="card tblw">${ls.length?`<table><thead><tr><th>PO</th><th>Supplier</th><th>Customer order</th><th>Status</th><th>Expected</th><th class="num">Amount</th><th class="num">Advance</th><th class="num">Paid</th><th class="num">Balance</th><th>By</th></tr></thead><tbody>${ls.map(p=>{const o=p.order&&by('orders',p.order);const ap=advPay(p),pd=poPaid(p);
     return `<tr class="click" data-act="po" data-id="${p.id}"><td><b>${esc(p.no)}</b><br><small style="color:var(--muted)">${fdate(p.placed)}</small></td><td>${esc(supName(p.sup))}</td><td>${o?esc(o.no+' · '+o.customer):'—'}</td><td><span class="pill ${poCls(p.status)}">${esc(p.status)}</span> ${lateTxt(p)}</td><td>${fdate(p.expected)}</td><td class="num">${money(p.amount)}</td><td class="num">${ap?money(ap.amt):'—'}</td><td class="num">${money(pd)}</td><td class="num" style="${(+p.amount||0)-pd>0?'color:var(--red)':''}"><b>${money((+p.amount||0)-pd)}</b></td><td>${esc(userName(p.owner).split(' ')[0])}</td></tr>`}).join('')}</tbody></table>`:'<div class="empty"><b>No supplier orders here</b>Place one from a customer order (Send order to supplier) or with New supplier order.</div>'}</div>`}
  if(tab==='pay'){const ls=PAYS();
    body=`<div class="card tblw">${ls.length?`<table><thead><tr><th>Date</th><th>Supplier</th><th>For</th><th>Mode</th><th class="num">Amount</th><th>Screenshot</th><th>By</th></tr></thead><tbody>${ls.map(p=>{const sh=shotOf(p.id);
     return `<tr><td>${fdate(p.date)}</td><td><a href="#" data-act="supplier" data-id="${p.sup}">${esc(supName(p.sup))}</a></td><td>${p.po?esc((by('settings',p.po)||{}).no||''):'On account'}</td><td>${esc(p.mode)}${p.ref?'<br><small style="color:var(--muted)">'+esc(p.ref)+'</small>':''}</td><td class="num"><b>${money(p.amt)}</b></td><td>${sh?`<img src="${sh.data}" alt="Payment screenshot" data-act="shot" data-id="${sh.id}" style="height:42px;border-radius:6px;cursor:zoom-in">`:'<span class="pill red">missing</span>'}</td><td>${esc(userName(p.by).split(' ')[0])}</td></tr>`}).join('')}</tbody></table>`:'<div class="empty"><b>No payments yet</b>Record a payment with its screenshot from a supplier.</div>'}</div>`}
  return topbar('Suppliers','Supplier orders, accounts and payments',ed?`<button class="btn" data-act="newPO">${ico('cart')}New supplier order</button><button class="btn" data-act="newSPay">${ico('rupee')}Record payment</button><button class="btn pri" data-act="newSup">${ico('plus')}Supplier</button>`:'')+
  `<div class="grid g4" style="margin-bottom:14px">${kpi('Payable to suppliers',moneyK(tot),tot>0?'var(--red)':'')}${kpi('Paid this month',moneyK(paidM))}${kpi('Open supplier orders',open.length)}${kpi('Late deliveries',late.length,late.length?'var(--red)':'')}</div>
  <div class="tabs" style="margin-bottom:12px">${[['list','Suppliers & accounts'],['po','Supplier orders'],['pay','Payments']].map(t=>`<button class="tab ${tab===t[0]?'on':''}" data-act="tab" data-k="sup" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>`+body};

function openSupplier(id){
  const s=by('settings',id);if(!s)return;const L=ledger(id);const ed=canSup();
  const rows=[...POS().filter(p=>p.sup===id&&p.status!=='Cancelled').map(p=>({d:p.placed||'',t:p.t,txt:`${p.no} · ${p.items||''}`,dr:+p.amount||0,po:p.id})),
    ...PAYS().filter(p=>p.sup===id).map(p=>({d:p.date||'',t:p.t,txt:`Payment · ${p.mode}${p.ref?' · '+p.ref:''}`,cr:+p.amt||0,pay:p.id}))].sort((a,b)=>a.d.localeCompare(b.d)||a.t-b.t);
  let run=L.opening;
  modal(`<h2>${esc(s.name)}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="row" style="margin-bottom:12px"><span>${esc(s.category||'')} ${s.contact?'· '+esc(s.contact):''} ${s.wa?'· '+esc(s.wa):''}</span><span class="sp"></span>
   ${s.wa?`<a class="btn sm wa" href="${waLink(s.wa,'')}" target="_blank" rel="noopener">${ico('msg')}WhatsApp</a>`:''}${s.group?`<a class="btn sm" href="${esc(s.group)}" target="_blank" rel="noopener">${ico('users')}Group</a>`:''}
   ${ed?`<button class="btn sm" data-act="newPO" data-sup="${id}">${ico('cart')}New order</button><button class="btn sm pri" data-act="newSPay" data-sup="${id}">${ico('rupee')}Record payment</button><button class="btn sm" data-act="editSup" data-id="${id}">${ico('edit')}Edit</button>`:''}</div>
  <div class="grid g4" style="margin-bottom:12px"><div class="kpi"><span>Ordered</span><b>${money(L.ordered)}</b></div><div class="kpi"><span>Paid</span><b>${money(L.paid)}</b></div><div class="kpi"><span>Balance payable</span><b style="${L.bal>0?'color:var(--red)':''}">${money(L.bal)}</b></div><div class="kpi"><span>Open orders</span><b>${L.open}</b></div></div>
  <div class="grid g2" style="align-items:start"><div class="card tblw" style="background:var(--surface2);box-shadow:none"><h3>Account statement</h3><table><thead><tr><th>Date</th><th>Details</th><th class="num">Order</th><th class="num">Paid</th><th class="num">Balance</th></tr></thead><tbody>
   ${L.opening?`<tr><td></td><td>Opening balance</td><td class="num">${money(L.opening)}</td><td></td><td class="num">${money(L.opening)}</td></tr>`:''}
   ${rows.map(r=>{run+=(r.dr||0)-(r.cr||0);return `<tr ${r.po?`class="click" data-act="po" data-id="${r.po}"`:''}><td>${fdate(r.d)}</td><td>${esc(r.txt)}${r.pay&&shotOf(r.pay)?` <a href="#" data-act="shot" data-id="${shotOf(r.pay).id}">screenshot</a>`:''}</td><td class="num">${r.dr?money(r.dr):''}</td><td class="num">${r.cr?money(r.cr):''}</td><td class="num">${money(run)}</td></tr>`}).join('')||'<tr><td colspan="5"><small style="color:var(--muted)">No entries yet.</small></td></tr>'}</tbody></table></div>
  <div class="card" style="background:var(--surface2);box-shadow:none"><h3>Notes &amp; activity</h3>
   ${ed?`<div class="row" style="flex-wrap:nowrap;margin-bottom:10px"><input id="sup_note" class="search" placeholder="Add a note (rates, quality, delays…)" style="flex:1"><button class="btn pri" data-act="supNote" data-id="${id}">Add</button></div>`:''}
   ${s.bank?`<p style="margin:0 0 8px"><small>Bank / UPI:</small> <b>${esc(s.bank)}</b></p>`:''}${s.terms?`<p style="margin:0 0 8px"><small>Terms:</small> ${esc(s.terms)}</p>`:''}
   <div class="tl">${(s.log||[]).map(x=>`<div class="it"><b>${esc(x.text)}</b><br><small>${esc(userName(x.by))} · ${ago(x.t)}</small></div>`).join('')||'<small style="color:var(--muted)">Orders, status changes and payments are noted here automatically.</small>'}</div></div></div>`,true)}

function openSupForm(id){
  const s=id?by('settings',id):{category:'Furniture'};
  modal(`<div id="supf"><h2>${id?'Edit supplier':'New supplier'}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="row">${fld('Supplier name',inp('name',s.name,'text','','required'))}${fld('Category',inp('category',s.category,'text','Furniture, wood, hardware, mattress…'))}</div>
  <div class="row">${fld('Contact person',inp('contact',s.contact))}${fld('WhatsApp number',inp('wa',s.wa,'tel','10-digit','inputmode="numeric"'))}${fld('WhatsApp group link',inp('group',s.group,'text','https://chat.whatsapp.com/…'))}</div>
  <div class="row">${fld('GSTIN',inp('gstin',s.gstin))}${fld('Bank / UPI details',inp('bank',s.bank))}${fld('Opening balance payable (₹)',inp('opening',s.opening||'','number'))}</div>
  ${fld('Address',inp('addr',s.addr))}${fld('Payment terms / notes',inp('terms',s.terms,'text','e.g. 50% advance, balance on delivery'))}
  <div class="row" style="justify-content:space-between"><span>${id?`<button class="btn red" data-act="archSup" data-id="${id}">${ico('trash')}Remove</button>`:''}</span><span><button class="btn" data-act="closeM">Cancel</button> <button class="btn pri" data-act="saveSup" data-id="${id||''}">Save</button></span></div></div>`,true)}

// Advance payment and balance on a supplier order. Balance = amount − advance, worked out as you type.
// Once the advance is saved as a payment it is shown here but changed only from Payments.
function advRow(p,ap){const adv=ap?ap.amt:(p.advance||'');
  return `<div class="row adv">${fld('Advance paid (₹)',inp('advance',adv,'number','0','data-adv'+(ap?' readonly':'')))}${fld('Advance paid by',`<select name="advMode" ${ap?'disabled':''}>${opts(PAY_MODES,(ap&&ap.mode)||p.advMode||'UPI')}</select>`)}${fld('Balance (₹)',`<input id="po_bal" value="${money(poBal(p.amount,adv))}" readonly tabindex="-1">`)}</div>${ap?'<small style="color:var(--muted);display:block;margin:-6px 0 10px">Advance already saved as a payment. To change it, use Payments.</small>':''}`}

function openPOForm(id,pre){
  const p=id?by('settings',id):Object.assign({status:'Placed',placed:today(),expected:addDays(today(),10),owner:ST.me},pre||{});
  modal(`<div id="pof"><h2>${id?'Edit '+esc(p.no):'New supplier order'}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="row">${fld('Supplier',`<select name="sup">${opts(SUPS().map(s=>[s.id,s.name]),p.sup,'Choose supplier')}</select>`)}${fld('Customer order (optional)',`<select name="order" data-search="Search order or customer">${opts(myOrders().filter(o=>o.status!=='Cancelled').map(o=>[o.id,o.no+' · '+o.customer]),p.order||'','Stock / no customer order')}</select>`)}</div>
  ${fld('Items / work',`<textarea name="items" rows="3" placeholder="e.g. 2-door wardrobe 6x7 ft, walnut laminate, with loft">${esc(p.items||'')}</textarea>`)}
  <div class="row">${fld('Amount (₹)',inp('amount',p.amount||'','number','','data-adv'))}${fld('Order date',inp('placed',p.placed,'date'))}${fld('Expected delivery',inp('expected',p.expected,'date'))}${fld('Pay by (optional)',inp('payDue',p.payDue||'','date'))}</div>
  ${advRow(p,id&&advPay(p))}
  <div class="row">${fld('Status',`<select name="status">${opts(PO_ST,p.status)}</select>`)}${isMgr()?fld('Responsible',`<select name="owner">${teamOpts(p.owner)}</select>`):''}</div>
  <div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeM">Cancel</button><button class="btn pri" data-act="savePO" data-id="${id||''}">Save</button></div></div>`,true)}

function openPO(id){
  const p=by('settings',id);if(!p)return;const o=p.order&&by('orders',p.order);const pd=poPaid(p);const ed=canSup();
  modal(`<h2>${esc(p.no)} · ${esc(supName(p.sup))} <span class="pill ${poCls(p.status)}" style="margin-left:8px">${esc(p.status)}</span>&nbsp;${lateTxt(p)}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  ${ed?`<div class="tabs" style="margin-bottom:12px">${PO_ST.map(s=>`<button class="tab ${p.status===s?'on':''}" data-act="poStatus" data-id="${id}" data-s="${s}">${s}</button>`).join('')}</div>`:''}
  <div class="grid g2" style="align-items:start"><div class="card" style="background:var(--surface2);box-shadow:none"><p style="margin:0 0 8px;white-space:pre-wrap">${esc(p.items||'—')}</p>
   <div class="row" style="gap:18px"><div><small>Amount</small><br><b>${money(p.amount)}</b></div>${(advPay(p)||p.advance)?`<div><small>Advance</small><br><b>${money(advPay(p)?advPay(p).amt:p.advance)}</b></div>`:''}<div><small>Total paid</small><br><b>${money(pd)}</b></div><div><small>Balance</small><br><b style="${p.amount-pd>0?'color:var(--red)':''}">${money((+p.amount||0)-pd)}</b></div></div>
   <div class="row" style="gap:18px;margin-top:8px"><div><small>Ordered</small><br>${fdate(p.placed)}</div><div><small>Expected</small><br>${fdate(p.expected)}</div>${p.payDue?`<div><small>Pay by</small><br>${fdate(p.payDue)}</div>`:''}<div><small>Responsible</small><br>${esc(userName(p.owner))}</div></div>
   ${o?`<p style="margin:10px 0 0">Customer order: <a href="#" data-act="order" data-id="${o.id}">${esc(o.no)} · ${esc(o.customer)}</a></p>`:''}</div>
  <div><div class="card" style="background:var(--surface2);box-shadow:none;margin-bottom:12px"><h3>Payments</h3>${PAYS().filter(x=>x.po===id).map(x=>{const sh=shotOf(x.id);return `<div class="row" style="justify-content:space-between"><span>${fdate(x.date)} · ${esc(x.mode)}${x.adv?' · Advance':''}</span>${sh?`<a href="#" data-act="shot" data-id="${sh.id}">screenshot</a>`:''}<b>${money(x.amt)}</b></div>`}).join('')||'<small style="color:var(--muted)">No payments yet.</small>'}</div>
   ${ed?`<div class="row"><button class="btn pri" data-act="newSPay" data-sup="${p.sup}" data-po="${id}">${ico('rupee')}Record payment</button><button class="btn" data-act="editPO" data-id="${id}">${ico('edit')}Edit</button><button class="btn" data-act="supplier" data-id="${p.sup}">Supplier account</button><button class="btn" data-act="poPrint" data-id="${id}">Print PO</button><button class="btn wa" data-act="poPdf" data-id="${id}">${ico('msg')}PO PDF to supplier</button></div>`:''}</div></div>`,true)}

function openPayForm(sup,po){
  const P=po&&by('settings',po);
  modal(`<div id="spf"><h2>Record supplier payment<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="row">${fld('Supplier',`<select name="sup" id="spf_sup">${opts(SUPS().map(s=>[s.id,s.name]),sup||'','Choose supplier')}</select>`)}${fld('For supplier order',`<select name="po">${opts(POS().filter(p=>!sup||p.sup===sup).map(p=>[p.id,p.no+' · '+money(p.amount)]),po||'','On account (no specific order)')}</select>`)}</div>
  <div class="row">${fld('Amount (₹)',inp('amt',P?Math.max(0,(+P.amount||0)-poPaid(P)):'','number','','required'))}${fld('Date',inp('date',today(),'date'))}${fld('Mode',`<select name="mode">${opts(PAY_MODES,'UPI')}</select>`)}${fld('UTR / ref no.',inp('ref',''))}</div>
  <div class="field"><label>Payment screenshot</label><label class="btn" style="cursor:pointer;width:fit-content">${ico('img')}Choose screenshot<input type="file" id="spf_shot" accept="image/*" hidden></label> <small id="spf_shotname" style="color:var(--muted)">Required for UPI and bank transfers</small></div>
  ${fld('Note (optional)',inp('note','','text','e.g. advance for wardrobe'))}
  <div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeM">Cancel</button><button class="btn pri" data-act="saveSPay">Save payment</button></div></div>`)}

export { openSupplier, openSupForm, openPOForm, openPO, openPayForm, shotOf };
