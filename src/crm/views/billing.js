// Billing: estimates, quotations, tax invoices, receipts, work orders and delivery challans; customers and items.
// Every document prints on the Olo Homes A4 letterhead, downloads as PDF and goes to the customer's WhatsApp.
import { topbar } from '../app/render.js';
import { BS, BITEMS, CUSTS, DOCS, TYPES, gstOn, custBalance, dmy, nextNo, receivedOn, totals } from '../lib/billing.js';
import { docHTML } from '../lib/billPrint.js';
import { SUPS } from '../lib/suppliers.js';
import { ST, canEdit, myLeads, userName } from '../lib/session.js';
import { D, by } from '../lib/store.js';
import { $, esc, ico, money, moneyK, today, addDays } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { fld, inp, modal, opts, teamOpts } from '../ui/modal.js';

const PFX={est:'EST',quo:'QT',inv:'INV',rec:'RC',wo:'WO',dc:'DC'};
const ICO={est:'edit',quo:'tag',inv:'rupee',rec:'check',wo:'gear',dc:'box'};
const ST_OF={est:['Draft','Sent','Accepted','Rejected'],quo:['Draft','Sent','Accepted','Rejected'],inv:['Unpaid','Part paid','Paid'],rec:['Received'],wo:['Pending','In production','Ready','Dispatched'],dc:['Dispatched','Delivered']};
const PRICED=t=>['est','quo','inv'].includes(t);
const canBill=()=>canEdit('orders');
const docNo=d=>PFX[d.type]+'-'+d.no;
const valOf=d=>d.type==='rec'?+d.amount||0:PRICED(d.type)?totals(d).grand:0;
const invStatus=d=>{const g=totals(d).grand,r=receivedOn(d);return r<=0?'Unpaid':r>=g-0.5?'Paid':'Part paid'};
const statusOf=d=>d.type==='inv'?invStatus(d):d.status||ST_OF[d.type][0];
const pillCls=s=>({Paid:'green',Accepted:'green',Delivered:'green',Received:'green',Dispatched:'blue',Ready:'blue',Sent:'blue','Part paid':'amber','In production':'amber',Unpaid:'red',Rejected:'red',Pending:'amber'})[s]||'';
const NEXT={est:[['quo','Make quotation'],['inv','Make invoice'],['wo','Make work order']],quo:[['inv','Make invoice'],['wo','Make work order']],inv:[['rec','Record receipt'],['wo','Make work order'],['dc','Make delivery challan']],wo:[['dc','Make delivery challan']],dc:[],rec:[]};

VIEWS.billing=()=>{
  const tab=ST.tab.bill||'docs';const mk=today().slice(0,7);const ed=canBill();
  const invM=DOCS('inv').filter(d=>(d.date||'').slice(0,7)===mk).reduce((a,d)=>a+totals(d).grand,0);
  const recM=DOCS('rec').filter(d=>(d.date||'').slice(0,7)===mk).reduce((a,d)=>a+(+d.amount||0),0)+DOCS('inv').filter(d=>(d.date||'').slice(0,7)===mk).reduce((a,d)=>a+(+d.paidNow||0),0);
  const due=DOCS('inv').reduce((a,d)=>a+Math.max(0,totals(d).grand-receivedOn(d)),0);
  const openEst=DOCS().filter(d=>['est','quo'].includes(d.type)&&!['Accepted','Rejected'].includes(d.status)).length;
  const kpi=(t,v,c,sub)=>`<div class="card kpi"><span>${t}</span><b ${c?`style="color:${c}"`:''}>${v}</b>${sub?`<small>${sub}</small>`:''}</div>`;
  let body='';
  if(tab==='docs'){const f=ST.billF||'all';const q=(ST.q||'').toLowerCase();
    const ls=DOCS(f==='all'?null:f).filter(d=>!q||(docNo(d)+' '+((d.c||{}).name||'')+' '+((d.c||{}).phone||'')).toLowerCase().includes(q));
    body=`<div class="row" style="margin-bottom:12px;gap:10px"><div class="tabs">${[['all','All'],...Object.keys(TYPES).map(t=>[t,TYPES[t]])].map(x=>`<button class="tab ${f===x[0]?'on':''}" data-act="billF" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>
     <input class="search" id="live_q" data-set="q" value="${esc(ST.q||'')}" placeholder="Search number, customer, phone" style="max-width:260px"></div>
    <div class="card tblw">${ls.length?`<table><thead><tr><th>Document</th><th>Customer</th><th>Date</th><th>Status</th><th class="num">Amount</th><th class="num">Balance</th><th>By</th></tr></thead><tbody>${ls.map(d=>{const v=valOf(d);const b=d.type==='inv'?v-receivedOn(d):0;const s=statusOf(d);
      return `<tr class="click" data-act="bdoc" data-id="${d.id}"><td><span class="doc-ic t-${d.type}">${ico(ICO[d.type])}</span><b>${esc(docNo(d))}</b><br><small style="color:var(--muted)">${TYPES[d.type]}</small></td><td>${esc((d.c||{}).name||'')}<br><small style="color:var(--muted)">${esc((d.c||{}).phone||'')}</small></td><td>${dmy(d.date)}</td><td><span class="pill ${pillCls(s)}">${esc(s)}</span></td><td class="num">${v?money(v):'—'}</td><td class="num" style="${b>0?'color:var(--red)':''}">${d.type==='inv'?money(b):''}</td><td>${esc(userName(d.by).split(' ')[0])}</td></tr>`}).join('')}</tbody></table>`:
      `<div class="empty"><b>No documents yet</b>Make an estimate, invoice or work order with the buttons above.</div>`}</div>`}
  if(tab==='cust'){const q=(ST.q||'').toLowerCase();const ls=CUSTS().filter(c=>!q||(c.name+' '+(c.phone||'')).toLowerCase().includes(q));
    body=`<div class="row" style="margin-bottom:12px"><input class="search" id="live_q" data-set="q" value="${esc(ST.q||'')}" placeholder="Search customer or phone" style="max-width:260px"></div>
    <div class="card tblw">${ls.length?`<table><thead><tr><th>Customer</th><th>Phone</th><th>Place</th><th class="num">Documents</th><th class="num">Billed</th><th class="num">Balance</th></tr></thead><tbody>${ls.map(c=>{const ds=DOCS().filter(d=>d.cust===c.id);const billed=ds.filter(d=>d.type==='inv').reduce((a,d)=>a+totals(d).grand,0);const bal=custBalance(c.id);
      return `<tr class="click" data-act="bcust" data-id="${c.id}"><td><b>${esc(c.name)}</b>${c.gstin?`<br><small style="color:var(--muted)">GSTIN ${esc(c.gstin)}</small>`:''}</td><td>${esc(c.phone||'')}</td><td>${esc((c.addr||'').split('\n')[0])}</td><td class="num">${ds.length}</td><td class="num">${money(billed)}</td><td class="num" style="${bal>0?'color:var(--red)':''}"><b>${money(bal)}</b></td></tr>`}).join('')}</tbody></table>`:
      `<div class="empty"><b>No customers yet</b>Add one, or they are saved automatically when you make a document.</div>`}</div>`}
  if(tab==='items'){const ls=BITEMS();
    body=`${!ls.length&&ed?`<div class="card" style="margin-bottom:14px"><h3>Starter item list<span class="r"><button class="btn sm pri" data-act="bitemStarter">${ico('plus')}Add starter items</button></span></h3><small style="color:var(--muted)">Wardrobes, cots, mirror units, dressing units, mattresses and bedroom sets with the specifications from your estimates.</small></div>`:''}
    <div class="card tblw">${ls.length?`<table><thead><tr><th>Item</th><th>Specification</th>${gstOn()?'<th>HSN</th><th class="num">GST</th>':''}<th class="num">Rate</th></tr></thead><tbody>${ls.map(i=>`<tr class="click" data-act="bitem" data-id="${i.id}"><td><b>${esc(i.title)}</b></td><td><small>${esc((i.desc||'').split('\n').slice(0,2).join(' · '))}</small></td>${gstOn()?`<td>${esc(i.hsn||'')}</td><td class="num">${i.gst||0}%</td>`:''}<td class="num">${money(i.rate)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty"><b>No items saved</b>Saved items fill the specification, rate and HSN when you type the item name.</div>'}</div>`}
  if(tab==='forms'){const F=[['enquiry','Customer enquiry form','Showroom walk-ins and phone enquiries: needs, budget, source, next step.'],['measure','Site measurement form','Room sizes, site checks and a sketch area for the measurement visit.'],['handover','Delivery & installation handover','Items delivered, installation checklist, feedback and customer sign-off.'],
     ['sales','Sales report','Revenue by month, leads by source, pipeline and team performance.'],['leads','Leads report','Every lead with phone, source, stage, interest, budget and owner.']];
    body=`<div class="grid g3">${F.map(f=>`<div class="card"><h3>${f[1]}</h3><small style="color:var(--muted);display:block;min-height:36px">${f[2]}</small><div class="row" style="margin-top:10px"><button class="btn sm pri" data-act="rptPdf" data-k="${f[0]}">${ico('down')}PDF</button><button class="btn sm" data-act="rptPrint" data-k="${f[0]}">Print</button></div></div>`).join('')}</div>
    <p class="note" style="margin-top:12px">Every form and report prints on the A4 OLO HOMES letterhead. Bills are under Documents; order confirmations open from each order; statements from each customer.</p>`}
  if(tab==='set'){const s=BS();
    body=`<div class="card" id="bsetf"><h3>Company details on documents</h3>
     <div class="grid g3">${fld('Company name',inp('name',s.name))}${fld('Address line 1',inp('addr1',s.addr1))}${fld('Address line 2',inp('addr2',s.addr2))}
     ${fld('Mobile numbers (estimate)',inp('mob',s.mob))}${fld('Phone (invoice)',inp('phone',s.phone))}${fld('E-mail',inp('email',s.email))}
     ${fld('GST',`<label class="chk"><input type="checkbox" name="gstOn" ${s.gstOn?'checked':''}> Registered for GST (shows GSTIN, HSN, tax and "Tax Invoice")</label>`)}${fld('UPI ID (shown on bills)',inp('upi',s.upi))}${fld('Instagram (letterhead)',inp('insta',s.insta))}${fld('Website / Linktree (letterhead)',inp('web',s.web))}${fld('Google review link',inp('review',s.review))}${fld('Tagline',inp('tagline',s.tagline))}${fld('State',inp('state',s.state))}
     ${s.gstOn?fld('GSTIN',inp('gstin',s.gstin))+fld('State code',inp('stateCode',s.stateCode))+fld('Default GST %',inp('gst',s.gst,'number')):''}
     ${fld('Bank name',inp('bank',s.bank))}${fld('Account number',inp('acc',s.acc))}${fld('IFSC',inp('ifsc',s.ifsc))}
     ${fld('Account holder',inp('holder',s.holder))}${fld('Seal on invoice and receipt',`<label class="chk"><input type="checkbox" name="seal" ${s.seal?'checked':''}> Show the round seal</label>`)}</div>
     <div class="grid g2">${fld('Estimate / quotation terms','<textarea name="estTerms" rows="5">'+esc(s.estTerms)+'</textarea>')}${fld('Invoice terms','<textarea name="invTerms" rows="5">'+esc(s.invTerms)+'</textarea>')}
     ${fld('Work order note','<textarea name="woTerms" rows="3">'+esc(s.woTerms)+'</textarea>')}${fld('Delivery challan note','<textarea name="dcTerms" rows="3">'+esc(s.dcTerms)+'</textarea>')}</div>
     <h3 style="margin-top:8px">Next numbers</h3><div class="grid g6">${Object.keys(TYPES).map(t=>fld(TYPES[t],inp('next_'+t,nextNo(t),'number'))).join('')}</div>
     ${ed?`<div class="row" style="justify-content:flex-end"><button class="btn pri" data-act="saveBillSet">Save settings</button></div>`:''}</div>`}
  return topbar('Billing','Estimates, quotations, invoices, receipts, work orders and delivery',ed?`<div class="btn-group">${['est','quo','inv','rec','wo','dc'].map(t=>`<button class="btn ${t==='inv'?'pri':''}" data-act="newBdoc" data-type="${t}">${ico(ICO[t])}${TYPES[t]}</button>`).join('')}</div>`:'')+
  `<div class="grid g4" style="margin-bottom:14px">${kpi('Invoiced this month',moneyK(invM))}${kpi('Received this month',moneyK(recM),'var(--green)')}${kpi('Outstanding from customers',moneyK(due),due>0?'var(--red)':'')}${kpi('Open estimates & quotes',openEst)}</div>
  <div class="tabs" style="margin-bottom:12px">${[['docs','Documents'],['cust','Customers'],['items','Items'],['forms','Forms & reports'],['set','Settings']].map(t=>`<button class="tab ${tab===t[0]?'on':''}" data-act="tab" data-k="bill" data-v="${t[0]}">${t[1]}</button>`).join('')}
   ${ed&&tab==='cust'?`<button class="btn sm" style="margin-left:auto" data-act="editBcust">${ico('plus')}Customer</button>`:''}${ed&&tab==='items'?`<button class="btn sm" style="margin-left:auto" data-act="editBitem">${ico('plus')}Item</button>`:''}</div>`+body};

// ---- editor ----
const blank=type=>{const s=BS();return {type,no:nextNo(type),date:today(),items:type==='rec'?[]:[{qty:1,gst:s.gst}],disc:0,c:{},
  terms:{est:s.estTerms,quo:s.estTerms,inv:s.invTerms,wo:s.woTerms,dc:s.dcTerms}[type]||'',valid:['est','quo'].includes(type)?addDays(today(),15):'',due:type==='wo'?addDays(today(),21):'',mode:'Cash'}};

function itemRow(i,k,t){const pr=PRICED(t);
  return `<tr data-row="${k}"><td style="min-width:220px"><input name="it_title_${k}" list="bitems" value="${esc(i.title||'')}" placeholder="Item name" data-bitem="${k}">
   <textarea name="it_desc_${k}" rows="2" placeholder="Specification (one per line)">${esc(i.desc||'')}</textarea></td>
   <td><input name="it_room_${k}" value="${esc(i.room||'')}" placeholder="Room"><input name="it_size_${k}" value="${esc(i.size||'')}" placeholder="Size"></td>
   ${t==='inv'&&gstOn()?`<td style="width:96px"><input name="it_hsn_${k}" value="${esc(i.hsn||'')}" placeholder="HSN"><input name="it_gst_${k}" type="number" value="${i.gst==null?BS().gst:i.gst}" title="GST %" placeholder="GST %"></td>`:''}
   <td style="width:64px"><input name="it_qty_${k}" type="number" min="0" step="any" value="${i.qty==null?1:i.qty}" class="bcalc"></td>
   ${pr?`<td style="width:110px"><input name="it_rate_${k}" type="number" min="0" step="any" value="${i.rate||''}" class="bcalc" placeholder="Rate"></td><td style="width:96px"><input name="it_disc_${k}" type="number" min="0" step="any" value="${i.disc||''}" class="bcalc" placeholder="0"></td><td class="num" style="width:104px"><b id="it_amt_${k}">${money((+i.rate||0)*(+i.qty||0)-(+i.disc||0))}</b></td>`:
     t==='dc'?`<td><input name="it_remark_${k}" value="${esc(i.remark||'')}" placeholder="Remarks"></td>`:''}
   <td style="width:36px"><button class="btn sm" data-act="bdItemDel" data-k="${k}" aria-label="Remove item">${ico('x')}</button></td></tr>`}

function openDocForm(d){
  ST.bd=d;const t=d.type;const c=d.c||{};const pr=PRICED(t);const s=BS();
  const custs=CUSTS();const invs=d.cust?DOCS('inv').filter(x=>x.cust===d.cust):DOCS('inv');
  modal(`<div id="bdf"><h2>${d.id?'Edit':'New'} ${TYPES[t]} <span class="pill">${PFX[t]}-${esc(d.no)}</span><button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <datalist id="bitems">${BITEMS().map(i=>`<option value="${esc(i.title)}">`).join('')}</datalist>
  <div class="grid g4">${fld('Number',inp('no',d.no,'number'))}${fld('Date',inp('date',d.date,'date'))}
   ${['est','quo'].includes(t)?fld('Valid till',inp('valid',d.valid,'date')):t==='inv'?fld('Payment due',inp('due',d.due,'date')):t==='wo'?fld('Delivery by',inp('due',d.due,'date')):''}
   ${['est','quo','wo','dc'].includes(t)?fld('Status',`<select name="status">${opts(ST_OF[t],d.status||ST_OF[t][0])}</select>`):''}</div>
  <div class="card soft" style="margin:4px 0 12px"><h3>Customer</h3>
   <div class="grid g2">${fld('Saved customer',`<select name="cust" id="bd_cust">${opts(custs.map(x=>[x.id,x.name+(x.phone?' · '+x.phone:'')]),d.cust||'','New customer')}</select>`)}
    ${fld('Or pick from leads',`<select id="bd_lead" name="lead">${opts(myLeads().map(l=>[l.id,l.name+' · '+(l.phone||'')]),d.lead||'','—')}</select>`)}</div>
   <div class="grid g4">${fld('Name',inp('c_name',c.name,'text','Customer name','required'))}${fld('Phone / WhatsApp',inp('c_phone',c.phone,'tel','10-digit number'))}${gstOn()?fld('GSTIN (if any)',inp('c_gstin',c.gstin))+fld('State code',inp('c_stateCode',c.stateCode||s.stateCode)):''}</div>
   ${fld('Address','<textarea name="c_addr" rows="2">'+esc(c.addr||'')+'</textarea>')}</div>
  ${t==='rec'?`<div class="grid g4">${fld('Against invoice',`<select name="against" id="bd_against">${opts(invs.map(x=>[x.id,'INV-'+x.no+' · '+money(totals(x).grand-receivedOn(x))+' due']),d.against||'','On account')}</select>`)}
    ${fld('Amount received',inp('amount',d.amount,'number','₹','required min="1"'))}${fld('Mode',`<select name="mode">${opts(['Cash','UPI','Bank transfer','Cheque','Card'],d.mode)}</select>`)}${fld('Reference / UTR',inp('ref',d.ref))}</div>${fld('Note','<textarea name="note" rows="2">'+esc(d.note||'')+'</textarea>')}`:
  `<div class="card tblw soft"><table class="bd-items"><thead><tr><th>Item &amp; specification</th><th>Room / size</th>${t==='inv'&&gstOn()?'<th>HSN / GST%</th>':''}<th>Qty</th>${pr?`<th>Rate${t==='inv'&&gstOn()?' (incl. GST)':''}</th><th>Discount</th><th class="num">Total</th>`:t==='dc'?'<th>Remarks</th>':''}<th></th></tr></thead>
   <tbody>${(d.items||[]).map((i,k)=>itemRow(i,k,t)).join('')}</tbody></table>
   <div class="row" style="margin-top:8px"><button class="btn sm" data-act="bdItemAdd">${ico('plus')}Add item</button><span class="sp"></span>${pr?`<span id="bd_tot" class="bd-tot"></span>`:''}</div></div>
  ${pr?`<div class="grid g4">${fld('Extra discount on total',inp('disc',d.disc||'','number','0','class="bcalc"'))}${t==='inv'?fld('Received now',inp('paidNow',d.paidNow||'','number','0','class="bcalc"'))+fld('Mode',`<select name="mode">${opts(['Cash','UPI','Bank transfer','Cheque','Card'],d.mode)}</select>`):''}</div>`:''}
  ${t==='wo'?`<div class="grid g3">${fld('Assigned to',`<select name="assign">${teamOpts(d.assign||ST.me)}</select>`)}${fld('Workshop / supplier',`<select name="sup">${opts(SUPS().map(x=>[x.id,x.name]),d.sup||'','Own workshop')}</select>`)}${fld('Site address (if different)','<textarea name="site" rows="1">'+esc(d.site||'')+'</textarea>')}</div>
    <div class="grid g2">${fld('Material / finish / colour','<textarea name="finish" rows="3">'+esc(d.finish||'')+'</textarea>')}${fld('Special instructions & measurements','<textarea name="note" rows="3">'+esc(d.note||'')+'</textarea>')}</div>`:''}
  ${t==='dc'?`<div class="grid g4">${fld('Vehicle number',inp('vehicle',d.vehicle))}${fld('Driver',inp('driver',d.driver))}${fld('Driver phone',inp('driverPh',d.driverPh,'tel'))}${fld('Deliver to (if different)','<textarea name="site" rows="1">'+esc(d.site||'')+'</textarea>')}</div>${fld('Note','<textarea name="note" rows="2">'+esc(d.note||'')+'</textarea>')}`:''}
  ${fld('Terms / note printed on the document','<textarea name="terms" rows="3">'+esc(d.terms||'')+'</textarea>')}`}
  <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn" data-act="closeM">Cancel</button><button class="btn pri" data-act="saveBdoc">${ico('check')}Save &amp; preview</button></div></div>`,true);
  bdCalc()}

// Read the editor back into a document (used for live totals, adding rows and saving).
function readDraft(){
  const root=$('#bdf');const d=Object.assign({},ST.bd);if(!root)return d;const g=n=>{const e=root.querySelector(`[name="${n}"]`);return e?e.value:undefined};
  ['no','date','valid','due','status','disc','paidNow','mode','amount','ref','note','terms','assign','sup','site','finish','vehicle','driver','driverPh','against'].forEach(k=>{const v=g(k);if(v!==undefined)d[k]=v});
  d.cust=g('cust')||'';d.lead=g('lead')||'';d.c={name:(g('c_name')||'').trim(),phone:(g('c_phone')||'').trim(),gstin:(g('c_gstin')||'').trim().toUpperCase(),stateCode:(g('c_stateCode')||'').trim(),addr:(g('c_addr')||'').trim()};
  d.c.state=d.c.stateCode&&d.c.stateCode!==BS().stateCode?'':BS().state;
  if(d.type!=='rec'){d.items=[...root.querySelectorAll('tr[data-row]')].map(tr=>{const k=tr.dataset.row;const v=n=>g(`it_${n}_${k}`);
    const i={title:(v('title')||'').trim(),desc:(v('desc')||'').trim(),room:(v('room')||'').trim(),size:(v('size')||'').trim(),qty:+v('qty')||0,rate:+v('rate')||0,disc:+v('disc')||0,hsn:(v('hsn')||'').trim(),gst:v('gst')===undefined?BS().gst:+v('gst')||0,remark:(v('remark')||'').trim()};
    i.amount=Math.round((i.rate*i.qty-i.disc)*100)/100;return i})}
  return d}

function bdCalc(){const d=readDraft();if(!PRICED(d.type))return;
  (d.items||[]).forEach((i,k)=>{const e=$('#it_amt_'+k);if(e)e.textContent=money(i.amount)});
  const T=totals(d),e=$('#bd_tot');if(e)e.innerHTML=d.type==='inv'&&gstOn()?`Taxable ${money(T.sub)} · GST ${money(T.cgst+T.sgst+T.igst)} · <b>Total ${money(T.grand)}</b>`:`Sub total ${money(T.sub)} · Discount ${money(T.discount)} · <b>Grand total ${money(T.grand)}</b>`}

// ---- viewer ----
function openDoc(id){
  const d=by('settings',id);if(!d)return;const ed=canBill();const s=statusOf(d);
  const linked=DOCS().filter(x=>x.from===id||x.id===d.from||(d.type==='inv'&&x.type==='rec'&&x.against===id));
  modal(`<h2>${TYPES[d.type]} ${esc(docNo(d))} <span class="pill ${pillCls(s)}" style="margin-left:8px">${esc(s)}</span><button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="row" style="gap:8px;margin-bottom:12px;flex-wrap:wrap">
   <button class="btn wa" data-act="bdShare" data-id="${id}">${ico('msg')}Send PDF on WhatsApp</button><button class="btn" data-act="bdPdf" data-id="${id}">${ico('down')}Download PDF</button><button class="btn" data-act="bdPrint" data-id="${id}">${ico('img')}Print</button>
   ${ed?`<button class="btn" data-act="editBdoc" data-id="${id}">${ico('edit')}Edit</button>`:''}<span class="sp"></span>
   ${ed?NEXT[d.type].map(n=>`<button class="btn ${n[0]==='rec'?'pri':''}" data-act="bdConvert" data-id="${id}" data-to="${n[0]}">${ico(ICO[n[0]])}${n[1]}</button>`).join(''):''}
   ${ed?`<button class="btn sm" data-act="delBdoc" data-id="${id}" aria-label="Delete">${ico('trash')}</button>`:''}</div>
  ${linked.length?`<div class="row" style="gap:6px;margin-bottom:10px"><small style="color:var(--muted)">Linked:</small>${linked.map(x=>`<a href="#" class="pill" data-act="bdoc" data-id="${x.id}">${esc(docNo(x))}</a>`).join('')}</div>`:''}
  ${d.sent?`<p style="margin:0 0 10px;color:var(--muted);font-size:13px">Last sent to the customer by ${esc(userName(d.sent.by))} · ${new Date(d.sent.t).toLocaleString('en-IN')}</p>`:''}
  <div class="paper-wrap"><div class="paper">${docHTML(d)}</div></div>`,true)}

function openCust(id){
  const c=by('settings',id);if(!c)return;const ds=DOCS().filter(d=>d.cust===id);const bal=custBalance(id);const ed=canBill();
  modal(`<h2>${esc(c.name)}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="row" style="margin-bottom:12px;gap:8px"><span>${esc(c.phone||'')} ${c.addr?'· '+esc(c.addr.split('\n')[0]):''} ${c.gstin?'· GSTIN '+esc(c.gstin):''}</span><span class="sp"></span>
   ${ed?`<button class="btn sm" data-act="newBdoc" data-type="est" data-cust="${id}">${ico('edit')}Estimate</button><button class="btn sm pri" data-act="newBdoc" data-type="inv" data-cust="${id}">${ico('rupee')}Invoice</button><button class="btn sm" data-act="newBdoc" data-type="rec" data-cust="${id}">${ico('check')}Receipt</button><button class="btn sm" data-act="editBcust" data-id="${id}">${ico('edit')}Edit</button>`:''}<button class="btn sm" data-act="rptPdf" data-k="stmt" data-id="${id}">${ico('down')}Statement PDF</button></div>
  <div class="grid g3" style="margin-bottom:12px"><div class="kpi"><span>Invoiced</span><b>${money(ds.filter(d=>d.type==='inv').reduce((a,d)=>a+totals(d).grand,0))}</b></div><div class="kpi"><span>Received</span><b>${money(ds.filter(d=>d.type==='rec').reduce((a,d)=>a+(+d.amount||0),0)+ds.filter(d=>d.type==='inv').reduce((a,d)=>a+(+d.paidNow||0),0))}</b></div><div class="kpi"><span>Balance</span><b style="${bal>0?'color:var(--red)':''}">${money(bal)}</b></div></div>
  <div class="card tblw soft">${ds.length?`<table><thead><tr><th>Document</th><th>Date</th><th>Status</th><th class="num">Amount</th></tr></thead><tbody>${ds.map(d=>`<tr class="click" data-act="bdoc" data-id="${d.id}"><td><b>${esc(docNo(d))}</b> <small style="color:var(--muted)">${TYPES[d.type]}</small></td><td>${dmy(d.date)}</td><td><span class="pill ${pillCls(statusOf(d))}">${esc(statusOf(d))}</span></td><td class="num">${valOf(d)?money(valOf(d)):'—'}</td></tr>`).join('')}</tbody></table>`:'<div class="empty"><b>No documents yet</b></div>'}</div>`,true)}

function openCustForm(id){const c=id?by('settings',id):{stateCode:BS().stateCode};
  modal(`<div id="bcf"><h2>${id?'Edit customer':'New customer'}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="grid g2">${fld('Name',inp('name',c.name,'text','','required'))}${fld('Phone / WhatsApp',inp('phone',c.phone,'tel'))}${gstOn()?fld('GSTIN',inp('gstin',c.gstin))+fld('State code',inp('stateCode',c.stateCode)):''}</div>
  ${fld('Address','<textarea name="addr" rows="3">'+esc(c.addr||'')+'</textarea>')}
  <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn" data-act="closeM">Cancel</button><button class="btn pri" data-act="saveBcust" data-id="${id||''}">Save</button></div></div>`)}

function openItemForm(id){const i=id?by('settings',id):{gst:BS().gst,hsn:BS().hsnFurniture};
  modal(`<div id="bif"><h2>${id?'Edit item':'New item'}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  ${fld('Item name',inp('title',i.title,'text','e.g. WARDROBE WITH LOFT','required'))}${fld('Specification (one per line)','<textarea name="desc" rows="6">'+esc(i.desc||'')+'</textarea>')}
  <div class="grid g3">${fld('Rate',inp('rate',i.rate,'number'))}${gstOn()?fld('HSN / SAC',inp('hsn',i.hsn))+fld('GST %',inp('gst',i.gst,'number')):''}</div>
  <div class="row" style="justify-content:flex-end;gap:8px">${id?`<button class="btn" data-act="delBitem" data-id="${id}">${ico('trash')}Delete</button><span class="sp"></span>`:''}<button class="btn" data-act="closeM">Cancel</button><button class="btn pri" data-act="saveBitem" data-id="${id||''}">Save</button></div></div>`)}

export { PFX, blank, openDocForm, readDraft, bdCalc, openDoc, openCust, openCustForm, openItemForm, docNo, statusOf };
