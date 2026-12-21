// A4 reports and printable forms on the Olo Homes corporate letterhead (same design as the bills).
// Order confirmation, customer statement, sales report, leads report,
// and blank forms: customer enquiry, site measurement, delivery & installation handover.
import { BS, DOCS, TYPES, custBalance, dmy, f2, receivedOn, totals } from './billing.js';
import { infoGrid, nl, page, parties, party, row, rs, sealSign, signs, termsBox, titleBar } from './billPrint.js';
import { SOURCES, STAGES } from './constants.js';
import { scoreRows } from './scoring.js';
import { myLeads, userName } from './session.js';
import { D, by } from './store.js';
import { esc, today, ymd } from './utils.js';

const paidOf=o=>(o.pays||[]).reduce((s,p)=>s+(+p.amt||0),0);
const dt=t=>t?dmy(ymd(new Date(t))):'';
const fd=s=>s?dmy(String(s).slice(0,10)):'';
const tbl=(head,rows,foot)=>`<table class="it"><thead><tr class="brk">${head.map(h=>`<th${h[1]?` class="${h[1]}"`:''}${h[2]?` style="width:${h[2]}px"`:''}>${h[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr class="brk">${r.map((c,i)=>`<td${head[i][1]?` class="${head[i][1]}"`:''}>${c}</td>`).join('')}</tr>`).join('')}${foot?`<tr class="brk tr">${foot.map((c,i)=>`<td${head[i][1]?` class="${head[i][1]}"`:''}>${c}</td>`).join('')}</tr>`:''}</tbody></table>`;
const kpis=list=>`<div class="kp brk">${list.map(k=>`<div><div class="lb">${k[0]}</div><b>${k[1]}</b>${k[2]?`<small class="mut">${k[2]}</small>`:''}</div>`).join('')}</div>`;
const h3=t=>`<h3 class="brk">${t}</h3>`;
const blankLines=n=>Array.from({length:n},()=>'<div class="ln"></div>').join('');
const box=(lbl,inner)=>`<div class="box brk"><div class="lb">${lbl}</div>${inner}</div>`;
const checks=items=>`<div class="brk" style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px 14px;margin:4px 0 10px">${items.map(i=>`<div><span class="cb"></span>${esc(i)}</div>`).join('')}</div>`;
const field=(l,w)=>`<div style="flex:${w||1};min-width:0"><div class="lb">${l}</div><div class="ln"></div></div>`;
const fieldRow=(...f)=>`<div class="brk" style="display:flex;gap:18px;margin-bottom:10px">${f.join('')}</div>`;
function bars(labels,vals){const W=700,H=170,pb=22,pt=14,mx=Math.max(1,...vals)*1.12,bw=W/vals.length;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block">${vals.map((v,i)=>{const h=(H-pb-pt)*v/mx,x=i*bw+bw*.22,w=bw*.56;
    return `<rect x="${x}" y="${H-pb-h}" width="${w}" height="${h}" fill="#32300a"/><rect x="${x}" y="${H-pb-h}" width="${w}" height="3" fill="#d9b878"/><text x="${x+w/2}" y="${H-6}" text-anchor="middle" font-size="11" fill="#6e6a58">${esc(labels[i])}</text>${v?`<text x="${x+w/2}" y="${H-pb-h-5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#22200c">₹${f2(v).replace(/\.00$/,'')}</text>`:''}`}).join('')}<line x1="0" x2="${W}" y1="${H-pb}" y2="${H-pb}" stroke="#ddd5bf"/></svg>`}

// Order confirmation: what was ordered, what was paid, what is due, and when it is delivered.
function orderHTML(o){const s=BS();const pd=paidOf(o);const sub=(o.items||[]).reduce((a,i)=>a+i.qty*i.price,0);
  return page(s,titleBar('ORDER CONFIRMATION','Order '+esc(o.no))+infoGrid([['Order date',dt(o.created)],['Delivery date',fd(o.delivery)],['Status',esc(o.status||'')],['Sales person',o.owner?esc(userName(o.owner)):'']])+
   parties(party('Customer',{name:o.customer,phone:o.phone,addr:o.addr}),`<div><div class="lb">Payment summary</div><div>Order total: <b>${rs(o.total)}</b></div><div>Paid: <b>${rs(pd)}</b></div><div>Balance before delivery: <b style="color:${o.total-pd>0?'#a3261b':'#8a6a2a'}">${rs(o.total-pd)}</b></div></div>`)+
   `<div class="in">${tbl([['No','c',38],['Item',''],['Qty','c',50],['Rate (₹)','n',100],['Amount (₹)','n',110]],(o.items||[]).map((i,k)=>[k+1,`<div class="tl">${esc(i.name)}</div>`,i.qty,f2(i.price),`<b>${f2(i.qty*i.price)}</b>`]))}
   <div class="sm brk"><div>${(o.pays||[]).length?h3('Payments received')+tbl([['Date',''],['Mode',''],['Amount (₹)','n',120]],o.pays.map(p=>[dt(p.t),esc(p.mode||''),f2(p.amt)])):''}${o.cnote?box('Customisation notes',nl(o.cnote)):''}</div>
   <table class="tot">${row('Sub total',rs(sub))}${o.disc?row('Discount','− '+rs(o.disc)):''}${row('Order total',rs(o.total),'g')}${row('Paid',rs(pd))}${row('<b>Balance</b>','<b>'+rs(o.total-pd)+'</b>')}</table></div>
   ${termsBox(s.estTerms,'Terms')}${sealSign(s,'Customer acceptance')}</div>`)}

// Statement of account for a billing customer: invoices and receipts with a running balance.
function statementHTML(cid){const s=BS();const c=by('settings',cid)||{};
  const ds=DOCS().filter(d=>d.cust===cid&&(d.type==='inv'||d.type==='rec')).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(+a.no||0)-(+b.no||0));
  let bal=0;const rows=[];ds.forEach(d=>{if(d.type==='inv'){const g=totals(d).grand;bal+=g;rows.push([dmy(d.date),`${TYPES.inv} ${esc(d.no)}`,f2(g),'',f2(bal)]);if(+d.paidNow){bal-=+d.paidNow;rows.push([dmy(d.date),`Paid with ${TYPES.inv} ${esc(d.no)}`,'',f2(d.paidNow),f2(bal)])}}
    else{bal-=+d.amount||0;rows.push([dmy(d.date),`Receipt ${esc(d.no)}${d.mode?' · '+esc(d.mode):''}`,'',f2(d.amount),f2(bal)])}});
  const inv=ds.filter(d=>d.type==='inv').reduce((a,d)=>a+totals(d).grand,0),rec=inv-custBalance(cid);
  return page(s,titleBar('STATEMENT OF ACCOUNT',dmy(today()))+infoGrid([['Statement date',dmy(today())],['Documents',String(ds.length)],['Total billed',rs(inv)],['Balance due',rs(custBalance(cid))]])+
   parties(party('Customer',c),`<div><div class="lb">Summary</div><div>Billed: <b>${rs(inv)}</b></div><div>Received: <b>${rs(rec)}</b></div><div>Balance due: <b>${rs(custBalance(cid))}</b></div></div>`)+
   `<div class="in">${rows.length?tbl([['Date','',90],['Particulars',''],['Debit (₹)','n',110],['Credit (₹)','n',110],['Balance (₹)','n',120]],rows,['','<b>Closing balance</b>','','',`<b>${f2(custBalance(cid))}</b>`]):'<p class="mut">No invoices or receipts yet.</p>'}
   ${termsBox('Please check this statement and tell us within 7 days if anything does not match your records.\nPay the balance by UPI, bank transfer or at the showroom and share the payment screenshot.','Notes')}${sealSign(s,'')}</div>`)}

// Sales report: the Reports page on paper.
function salesHTML(){const s=BS();const os=D.orders.filter(o=>o.status!=='Cancelled');const months=[];const d0=new Date();
  for(let i=5;i>=0;i--){const d=new Date(d0.getFullYear(),d0.getMonth()-i,1);months.push(ymd(d).slice(0,7))}
  const rev=months.map(m=>os.filter(o=>ymd(new Date(o.created||0)).slice(0,7)===m).reduce((a,o)=>a+(+o.total||0),0));
  const lab=months.map(m=>new Date(m+'-01T00:00').toLocaleDateString('en-IN',{month:'short',year:'2-digit'}));
  const won=D.leads.filter(l=>l.stage==='Won').length,lost=D.leads.filter(l=>l.stage==='Lost').length,closed=won+lost;
  const total=os.reduce((a,o)=>a+(+o.total||0),0),coll=os.reduce((a,o)=>a+paidOf(o),0);
  const src=SOURCES.map(([x])=>[x,D.leads.filter(l=>l.source===x).length,D.leads.filter(l=>l.source===x&&l.stage==='Won').length]).filter(r=>r[1]);
  const stg=STAGES.map(([x])=>[x,D.leads.filter(l=>l.stage===x).length]).filter(r=>r[1]);const team=scoreRows();
  return page(s,titleBar('SALES REPORT','As on '+dmy(today()))+infoGrid([['Report date',dmy(today())],['Period','Last 6 months'],['Orders',String(os.length)],['Prepared for','Management']])+
   `<div class="in">${kpis([['Total leads',D.leads.length],['Win rate',(closed?Math.round(won/closed*100):0)+'%',` ${won} won · ${lost} lost`],['Revenue',rs(total).replace('.00','')],['Collected',rs(coll).replace('.00',''),` due ${rs(total-coll).replace('.00','')}`]])}
   ${h3('Revenue by month')}<div class="brk">${bars(lab,rev)}</div>
   <div class="brk" style="display:grid;grid-template-columns:1fr 1fr;gap:18px"><div>${h3('Leads by source')}${tbl([['Source',''],['Leads','n',70],['Won','n',60]],src.map(r=>[esc(r[0]),r[1],r[2]]))}</div>
   <div>${h3('Pipeline by stage')}${tbl([['Stage',''],['Leads','n',70]],stg.map(r=>[esc(r[0]),r[1]]))}</div></div>
   ${h3('Team performance')}${tbl([['Name',''],['Leads','n',70],['Meetings','n',80],['Orders','n',70],['Revenue (₹)','n',120],['Win %','n',70]],team.map(r=>[`<b>${esc(r.name)}</b>`,r.leads,r.meets,r.won,f2(r.rev),r.conv+'%']))}</div>`)}

// Leads list: everyone this person can see, newest first (max 400 rows on paper).
function leadsHTML(){const s=BS();const ls=myLeads().slice().sort((a,b)=>(b.created||0)-(a.created||0)).slice(0,400);
  return page(s,titleBar('LEADS REPORT','As on '+dmy(today()))+infoGrid([['Report date',dmy(today())],['Leads',String(ls.length)],['Open',String(ls.filter(l=>!['Won','Lost'].includes(l.stage)).length)],['Won',String(ls.filter(l=>l.stage==='Won').length)]])+
   `<div class="in" style="font-size:11px">${tbl([['No','c',34],['Name',''],['Phone','',96],['Source','',72],['Stage','',96],['Interest','',100],['Budget (₹)','n',80],['Owner','',80]],
   ls.map((l,k)=>[k+1,`<b>${esc(l.name||l.phone||'')}</b>${l.city?`<div class="ds">${esc(l.city)}</div>`:''}`,esc(l.phone||''),esc(l.source||''),esc(l.stage||''),esc(l.interest||''),l.budget?f2(l.budget).replace('.00',''):'',esc(l.owner?userName(l.owner):'')]))}</div>`)}

// Blank printable forms, filled by hand at the showroom or the customer's home.
function formHTML(k){const s=BS();
  if(k==='enquiry')return page(s,titleBar('CUSTOMER ENQUIRY FORM','No. ________')+infoGrid([['Date','____ / ____ / ______'],['Attended by','________________'],['Source',''],['Lead ID','']])+
   `<div class="in">${h3('Customer details')}${fieldRow(field('Full name',2),field('Phone / WhatsApp'))}${fieldRow(field('Address',2),field('Place / district'))}${fieldRow(field('Occasion'),field('Needed by (date)'),field('Budget range (₹)'))}
   ${h3('How did you hear about us?')}${checks(['Instagram','Facebook','WhatsApp','YouTube','Google','Friend / referral','Walk-in','Old customer','Other'])}
   ${h3('Interested in')}${checks(['Bedroom set','Cot','Mattress','Wardrobe','Dressing unit','Cot box','Sofa','Dining','Full interiors'])}
   ${h3('Requirements & notes')}${blankLines(4)}${h3('Next step')}${checks(['Send catalogue','Showroom visit','Site measurement','Send quotation','Call back'])}${fieldRow(field('Follow-up date'),field('Sales person'))}
   ${signs('Customer signature','Sales person')}</div>`);
  if(k==='measure')return page(s,titleBar('SITE MEASUREMENT FORM','No. ________')+infoGrid([['Date','____ / ____ / ______'],['Measured by','________________'],['Order / quote no.',''],['Room','']])+
   `<div class="in">${h3('Customer & site')}${fieldRow(field('Customer name',2),field('Phone'))}${fieldRow(field('Site address',3))}${fieldRow(field('Floor / lift'),field('Door width (in)'),field('Staircase width (in)'))}
   ${h3('Room measurements (inches)')}${tbl([['Wall / item',''],['Width','c',80],['Height','c',80],['Depth','c',80],['Remarks','',180]],Array.from({length:5},()=>['&nbsp;','','','','']))}
   ${h3('Site checks')}${checks(['Electrical points marked','Window / AC positions','Skirting height','Floor level checked','Wall is even','Photos taken'])}
   ${h3('Sketch / layout')}<div class="brk" style="border:1px dashed #b8ae92;height:110px"></div>
   ${signs('Measured by','Customer confirmation')}</div>`);
  return page(s,titleBar('INSTALLATION HANDOVER','No. ________')+infoGrid([['Date','____ / ____ / ______'],['Order no.','________________'],['Installed by',''],['Vehicle','']])+
   `<div class="in">${h3('Customer')}${fieldRow(field('Customer name',2),field('Phone'))}${fieldRow(field('Delivery address',3))}
   ${h3('Items delivered')}${tbl([['No','c',38],['Item',''],['Qty','c',60],['Condition','',150]],Array.from({length:5},(_,i)=>[i+1,'','','']))}
   ${h3('Installation checklist')}${checks(['All items delivered','No scratches / damage','Doors aligned','Soft-close & hinges OK','Locks & keys handed over','Site cleaned','Care tips explained','Customer shown how to use','Photos taken'])}
   ${h3('Customer feedback')}${checks(['Excellent','Good','Average','Needs attention'])}
   ${termsBox('Please check every item before signing.\nAny damage must be noted on this form at the time of delivery.\nLoved your furniture? Review us on Google and tag us on Instagram '+(s.insta||'')+'.','Note to customer')}
   ${signs('Installed by','Supervisor','Customer: received in good condition')}</div>`)}

export { orderHTML, statementHTML, salesHTML, leadsHTML, formHTML };
