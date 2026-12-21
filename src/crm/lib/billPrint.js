// Printable layouts (A4, 794 px wide) for billing documents and supplier orders, plus Print, PDF and WhatsApp share.
// Estimate / Quotation follow the Bill No 54; Tax Invoice follows Invoice 33 (HSN, CGST/SGST, bank, seal).
import { BS, LOGO, SEAL, TYPES, custBalance, dmy, f2, receivedOn, totals, words } from './billing.js';
import { waLink } from './leadHelpers.js';
import { by } from './store.js';
import { esc, money, toast } from './utils.js';

const abs=p=>{try{return new URL(p,document.baseURI).href}catch(e){return p}};
const nl=s=>esc(s||'').replace(/\n/g,'<br>');
const RED='#d62828',MAG='#b0127a',GRN='#2e8b3e',INK='#1d2330';
const CSS=`.bp{width:794px;box-sizing:border-box;padding:34px 40px 40px;background:#fff;color:${INK};font:13px/1.45 Arial,Helvetica,sans-serif}
.bp *{box-sizing:border-box}.bp table{width:100%;border-collapse:collapse}.bp td,.bp th{padding:6px 8px;vertical-align:top}
.bp .bx{border:1px solid #333}.bp .t th{border:1px solid #333;background:#f1f1f1;font-weight:700;font-size:12px}.bp .t td{border:1px solid #333}
.bp .n{text-align:right;white-space:nowrap}.bp .c{text-align:center}.bp h1{margin:6px 0 10px;text-align:center;font:700 20px Arial,Helvetica,sans-serif;letter-spacing:2px}
.bp .mut{color:#555}.bp .sig{height:60px}.bp .inv th{background:${MAG};color:#fff;border:1px solid ${MAG}}.bp .inv td{border:1px solid #c9c9c9}`;

function headEst(s){return `<table class="brk"><tr><td style="padding:0;width:50%"><img src="${abs(LOGO)}" alt="Olo Homes" style="height:78px"></td>
 <td style="padding:0;text-align:right;font-weight:700;line-height:1.6">${esc(s.addr1)}<br>${esc(s.addr2)}<br>Mob No : ${esc(s.mob)}</td></tr></table>`}
function headInv(s){return `<table class="brk"><tr><td style="padding:0"><div style="font-size:26px;font-weight:800;color:${GRN}">${esc(s.name)}</div>
 <div>${esc(s.addr1)}, ${esc(s.addr2)}</div><div>Phone: ${esc(s.phone)}</div><div>E-Mail: ${esc(s.email)}</div>${s.gstin?`<div>GSTIN: ${esc(s.gstin)}</div>`:''}<div>State: ${esc(s.state)} - ${esc(s.stateCode)}</div></td>
 <td style="padding:0;text-align:right;width:42%"><img src="${abs(LOGO)}" alt="Olo Homes" style="height:74px"></td></tr></table><hr style="border:0;border-top:2px solid ${MAG};margin:10px 0 2px">`}
const custBox=(d,right)=>{const c=d.c||{};return `<table class="bx brk" style="margin-bottom:12px"><tr><td style="width:62%;border-right:1px solid #333">
 <b>NAME :</b> ${esc(c.name)}<br><b>Address :</b> ${nl(c.addr)}<br><b>Phone :</b> ${esc(c.phone)}${c.gstin?`<br><b>GSTIN :</b> ${esc(c.gstin)}`:''}</td><td>${right}</td></tr></table>`};
const signs=(...l)=>`<table class="brk" style="margin-top:34px"><tr>${l.map(x=>`<td class="c" style="width:${100/l.length}%"><div class="sig"></div><div style="border-top:1px solid #333;padding-top:4px">${x}</div></td>`).join('')}</tr></table>`;
const sealBlock=s=>`<div class="brk" style="text-align:right;margin-top:16px"><div>For : <b>${esc(s.name)}</b></div>${s.seal?`<img src="${abs(SEAL)}" alt="" style="height:96px;margin:4px 18px">`:'<div class="sig"></div>'}<div><b>Authorized Signatory</b></div></div>`;
const terms=t=>t?`<div class="brk" style="margin-top:14px"><b>Terms and Conditions</b><div class="mut">${nl(t)}</div></div>`:'';
const partic=i=>`<b>${esc(i.title)}</b>${i.room?`<div style="font-style:italic">${esc(i.room)}</div>`:''}${i.size?`<div>Size: ${esc(i.size)}</div>`:''}${i.desc?`<div style="font-size:12px">${nl(i.desc)}</div>`:''}`;

function estHTML(d,s){const T=totals(d);const it=d.items||[];
  return headEst(s)+`<h1>${d.type==='quo'?'QUOTATION':'ESTIMATE'}</h1>`+custBox(d,`<b>${d.type==='quo'?'Quote No':'Bill No'} :</b> ${esc(d.code||d.no)}<br><b>Date :</b> ${dmy(d.date)}${d.valid?`<br><b>Valid till :</b> ${dmy(d.valid)}`:''}`)+
  `<table class="t"><thead><tr class="brk"><th style="width:44px">SL</th><th>PARTICULARS</th><th class="n" style="width:96px">RATE</th><th class="c" style="width:54px">QTY</th><th class="n" style="width:104px">TOTAL</th></tr></thead><tbody>
  ${it.map((i,k)=>`<tr class="brk"><td class="c">${k+1}</td><td>${partic(i)}</td><td class="n">${f2(i.rate)}</td><td class="c">${esc(i.qty)}</td><td class="n">${f2(i.amount)}</td></tr>`).join('')}</tbody></table>
  <table class="brk" style="width:46%;margin:10px 0 0 auto"><tr><td>Sub Total</td><td class="n">${f2(T.sub)}</td></tr><tr><td>Total Discount</td><td class="n">${f2(T.discount)}</td></tr>
  <tr><td style="color:${RED};font-weight:800;font-size:15px">GRAND TOTAL</td><td class="n" style="color:${RED};font-weight:800;font-size:15px">${f2(T.grand)}</td></tr></table>
  <div class="brk mut" style="margin-top:6px"><b>Amount in words:</b> ${words(T.grand)}</div>${terms(d.terms)}
  <div class="brk" style="margin-top:18px">Thanks &amp; Best Regards<br><b>${esc(s.name)}</b><br>${esc(s.mob)}</div>`}

function invHTML(d,s){const T=totals(d);const it=d.items||[];const rec=receivedOn(d);const prev=d.cust?custBalance(d.cust,d):0;const c=d.c||{};
  const qty=it.reduce((a,i)=>a+(+i.qty||0),0);
  return headInv(s)+`<h1 style="color:${MAG}">Tax Invoice</h1>
  <table class="brk" style="margin-bottom:12px"><tr><td style="width:60%;padding-left:0"><b>Bill To</b><div style="font-weight:700;font-size:15px">${esc(c.name)}</div><div>${nl(c.addr)}</div>
   ${c.phone?`<div>Contact No: ${esc(c.phone)}</div>`:''}${c.gstin?`<div>GSTIN: ${esc(c.gstin)}</div>`:''}<div>State: ${esc(c.state||s.state)}${c.stateCode||s.stateCode?' - '+esc(c.stateCode||s.stateCode):''}</div></td>
   <td style="text-align:right;padding-right:0"><b>Invoice Details</b><div>Invoice No.: <b>${esc(d.code||d.no)}</b></div><div>Date: ${dmy(d.date)}</div>${d.due?`<div>Due: ${dmy(d.due)}</div>`:''}<div>Place of supply: ${esc(c.state||s.state)}</div></td></tr></table>
  <table class="inv"><thead><tr class="brk"><th style="width:32px">#</th><th>Item name</th><th>HSN/ SAC</th><th class="c">Quantity</th><th class="n">Price/ Unit</th><th class="n">GST</th><th class="n">Amount</th></tr></thead><tbody>
  ${it.map((i,k)=>{const L=T.lines[k];return `<tr class="brk"><td class="c">${k+1}</td><td>${partic(i)}</td><td>${esc(i.hsn||'')}</td><td class="c">${esc(i.qty)}</td><td class="n">₹ ${f2(L.taxable/(+i.qty||1))}</td><td class="n">₹ ${f2(L.tax)}<br><small>(${L.g}%)</small></td><td class="n">₹ ${f2(L.amt)}</td></tr>`}).join('')}
  <tr class="brk"><td></td><td><b>Total</b></td><td></td><td class="c"><b>${qty}</b></td><td></td><td class="n"><b>₹ ${f2(T.lines.reduce((a,l)=>a+l.tax,0))}</b></td><td class="n"><b>₹ ${f2(T.amount)}</b></td></tr></tbody></table>
  <table class="brk" style="margin-top:12px"><tr><td style="width:52%;padding-left:0"><b>Invoice Amount In Words</b><div>${words(T.grand)}</div>${terms(d.terms)}
   <div style="margin-top:12px"><b>Pay To:</b><div>Bank Name : ${esc(s.bank)}</div><div>Bank Account No. : ${esc(s.acc)}</div><div>Bank IFSC code : ${esc(s.ifsc)}</div><div>Account holder's name : ${esc(s.holder)}</div></div></td>
   <td style="padding-right:0"><table>${[['Discount',T.discount],['Sub Total',T.sub],...(T.inter?[['IGST'+(T.rate?'@'+T.rate+'%':''),T.igst]]:[['CGST'+(T.rate?'@'+T.rate/2+'%':''),T.cgst],['SGST'+(T.rate?'@'+T.rate/2+'%':''),T.sgst]])].map(r=>`<tr><td>${r[0]}</td><td class="n">₹ ${f2(r[1])}</td></tr>`).join('')}
   <tr style="background:${MAG};color:#fff;font-weight:800"><td>Total</td><td class="n">₹ ${f2(T.grand)}</td></tr><tr><td>Received</td><td class="n">₹ ${f2(rec)}</td></tr><tr><td>Balance</td><td class="n">₹ ${f2(T.grand-rec)}</td></tr>
   ${d.cust?`<tr><td>Previous Balance</td><td class="n">₹ ${f2(prev)}</td></tr><tr><td><b>Current Balance</b></td><td class="n"><b>₹ ${f2(prev+T.grand-rec)}</b></td></tr>`:''}</table></td></tr></table>`+sealBlock(s)}

function recHTML(d,s){const inv=d.against&&by('settings',d.against);const c=d.c||{};
  return headInv(s)+`<h1 style="color:${MAG}">RECEIPT</h1>`+custBox(d,`<b>Receipt No :</b> ${esc(d.code||d.no)}<br><b>Date :</b> ${dmy(d.date)}`)+
  `<div class="brk" style="font-size:15px;line-height:2">Received with thanks from <b>${esc(c.name)}</b> the sum of <b>${words(d.amount)}</b>
   by <b>${esc(d.mode||'Cash')}</b>${d.ref?` (Ref: ${esc(d.ref)})`:''} ${inv?`against Invoice No. <b>${esc(inv.code||inv.no)}</b> dated ${dmy(inv.date)}`:'on account'}.${d.note?`<br><span class="mut">${nl(d.note)}</span>`:''}</div>
  <table class="brk" style="margin-top:14px"><tr><td style="padding-left:0"><div style="display:inline-block;border:2px solid ${MAG};padding:10px 18px;font-size:20px;font-weight:800">₹ ${f2(d.amount)}</div>
   ${inv?`<div style="margin-top:10px">Invoice total ₹ ${f2(totals(inv).grand)} · Received so far ₹ ${f2(receivedOn(inv))} · <b>Balance ₹ ${f2(totals(inv).grand-receivedOn(inv))}</b></div>`:''}</td></tr></table>`+sealBlock(s)}

function woHTML(d,s){const c=d.c||{};const it=d.items||[];
  return headEst(s)+`<h1>WORK ORDER</h1>`+custBox(d,`<b>WO No :</b> ${esc(d.code||d.no)}<br><b>Date :</b> ${dmy(d.date)}<br><b>Delivery by :</b> ${dmy(d.due)}${d.refNo?`<br><b>Ref :</b> ${esc(d.refNo)}`:''}`)+
  `<table class="bx brk" style="margin-bottom:12px"><tr><td style="width:50%;border-right:1px solid #333"><b>Site address :</b> ${nl(d.site||c.addr)}</td><td><b>Assigned to :</b> ${esc(d.assignName||'')}<br><b>Workshop / supplier :</b> ${esc(d.supName||'')}</td></tr></table>
  <table class="t"><thead><tr class="brk"><th style="width:40px">SL</th><th>ITEM &amp; SPECIFICATION</th><th style="width:110px">ROOM</th><th style="width:110px">SIZE</th><th class="c" style="width:50px">QTY</th></tr></thead><tbody>
  ${it.map((i,k)=>`<tr class="brk"><td class="c">${k+1}</td><td><b>${esc(i.title)}</b>${i.desc?`<div style="font-size:12px">${nl(i.desc)}</div>`:''}</td><td>${esc(i.room||'')}</td><td>${esc(i.size||'')}</td><td class="c">${esc(i.qty)}</td></tr>`).join('')}</tbody></table>
  <table class="bx brk" style="margin-top:12px"><tr><td><b>Material / finish / colour :</b> ${nl(d.finish)}</td></tr><tr><td style="border-top:1px solid #333"><b>Special instructions &amp; measurements :</b> ${nl(d.note)}</td></tr></table>${terms(d.terms)}`+
  signs('Prepared by','Production / workshop','Customer approval')}

function dcHTML(d,s){const c=d.c||{};const it=d.items||[];
  return headEst(s)+`<h1>DELIVERY CHALLAN</h1>`+custBox(d,`<b>DC No :</b> ${esc(d.code||d.no)}<br><b>Date :</b> ${dmy(d.date)}${d.refNo?`<br><b>Ref :</b> ${esc(d.refNo)}`:''}`)+
  `<table class="bx brk" style="margin-bottom:12px"><tr><td style="width:50%;border-right:1px solid #333"><b>Deliver to :</b> ${nl(d.site||c.addr)}</td><td><b>Vehicle No :</b> ${esc(d.vehicle||'')}<br><b>Driver :</b> ${esc(d.driver||'')} ${d.driverPh?'· '+esc(d.driverPh):''}</td></tr></table>
  <table class="t"><thead><tr class="brk"><th style="width:40px">SL</th><th>ITEM</th><th class="c" style="width:60px">QTY</th><th style="width:220px">REMARKS</th></tr></thead><tbody>
  ${it.map((i,k)=>`<tr class="brk"><td class="c">${k+1}</td><td><b>${esc(i.title)}</b>${i.room?` <span class="mut">· ${esc(i.room)}</span>`:''}</td><td class="c">${esc(i.qty)}</td><td>${esc(i.remark||'')}</td></tr>`).join('')}
  <tr class="brk"><td></td><td><b>Total packages / items</b></td><td class="c"><b>${it.reduce((a,i)=>a+(+i.qty||0),0)}</b></td><td></td></tr></tbody></table>${d.note?`<div class="brk" style="margin-top:10px"><b>Note :</b> ${nl(d.note)}</div>`:''}${terms(d.terms)}`+
  signs('Dispatched by','Driver','Received in good condition (customer)')}

function poHTML(p,sup,order){const s=BS();
  return headEst(s)+`<h1>PURCHASE ORDER</h1><table class="bx brk" style="margin-bottom:12px"><tr><td style="width:62%;border-right:1px solid #333"><b>To :</b> ${esc(sup.name||'')}<br>${esc(sup.contact||'')} ${sup.wa?'· '+esc(sup.wa):''}</td>
  <td><b>PO No :</b> ${esc(p.no)}<br><b>Date :</b> ${dmy(p.placed)}<br><b>Deliver by :</b> ${dmy(p.expected)}</td></tr></table>
  ${order?`<div class="brk" style="margin-bottom:10px"><b>For customer order :</b> ${esc(order.no)} · ${esc(order.customer)}${order.addr?' · '+esc(order.addr):''}</div>`:''}
  <table class="t"><thead><tr class="brk"><th style="width:40px">SL</th><th>ITEMS / SPECIFICATION</th></tr></thead><tbody>${String(p.items||'').split('\n').filter(Boolean).map((l,k)=>`<tr class="brk"><td class="c">${k+1}</td><td>${esc(l)}</td></tr>`).join('')}</tbody></table>
  ${p.amount?`<table class="brk" style="width:46%;margin:10px 0 0 auto"><tr><td><b>Agreed amount</b></td><td class="n"><b>₹ ${f2(p.amount)}</b></td></tr>${+p.advance>0?`<tr><td>Advance paid</td><td class="n">₹ ${f2(p.advance)}</td></tr><tr><td><b>Balance</b></td><td class="n"><b>₹ ${f2(Math.max(0,p.amount-p.advance))}</b></td></tr>`:''}</table>`:''}
  <div class="brk mut" style="margin-top:12px">Please confirm the order and delivery date on WhatsApp. Send photos before dispatch.</div>`+signs('Ordered by '+esc(s.name),'Supplier confirmation')}

const docHTML=d=>{const s=BS();const f={est:estHTML,quo:estHTML,inv:invHTML,rec:recHTML,wo:woHTML,dc:dcHTML}[d.type]||estHTML;return `<style>${CSS}</style><div class="bp">${f(d,s)}</div>`};
const fileName=d=>`${TYPES[d.type]||'Document'} ${d.code||d.no} - ${(d.c&&d.c.name)||''}`.replace(/[\\/:*?"<>|]+/g,'').trim()+'.pdf';

function printHTML(html,title){const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);
  const w=f.contentWindow;w.document.open();w.document.write(`<!doctype html><html><head><title>${esc(title||'Print')}</title><style>@page{size:A4;margin:0}body{margin:0}.brk{break-inside:avoid}</style></head><body>${html}</body></html>`);w.document.close();
  const go=()=>{w.focus();w.print();setTimeout(()=>f.remove(),1500)};const imgs=[...w.document.images];
  Promise.all(imgs.map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r}))).then(()=>setTimeout(go,100))}

// PDF: render off-screen, then cut pages only between rows (elements marked .brk) so no line is split.
async function pdfBlob(html){
  const [{jsPDF},h2c]=await Promise.all([import('jspdf'),import('html2canvas')]);const html2canvas=h2c.default||h2c;
  const box=document.createElement('div');box.style.cssText='position:fixed;left:-10000px;top:0;width:794px;background:#fff';box.innerHTML=html;document.body.appendChild(box);
  try{await Promise.all([...box.querySelectorAll('img')].map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r})));
    const root=box.querySelector('.bp')||box;const top0=root.getBoundingClientRect().top;
    const cuts=[...root.querySelectorAll('.brk')].map(e=>Math.round(e.getBoundingClientRect().top-top0)).sort((a,b)=>a-b);
    const sc=2,cv=await html2canvas(root,{scale:sc,backgroundColor:'#fff',useCORS:true,logging:false});
    const W=794,PH=1123,H=cv.height/sc,pdf=new jsPDF({unit:'px',format:[W,PH],orientation:'portrait',hotfixes:['px_scaling']});
    let y=0,pg=0;while(y<H-1){let end=H-y<=PH?H:Math.max(...cuts.filter(c=>c>y+80&&c<=y+PH-24),0);if(!end||end<=y)end=Math.min(H,y+PH);
      const part=document.createElement('canvas');part.width=cv.width;part.height=Math.round((end-y)*sc);part.getContext('2d').drawImage(cv,0,Math.round(y*sc),cv.width,part.height,0,0,cv.width,part.height);
      if(pg)pdf.addPage([W,PH],'portrait');pdf.addImage(part.toDataURL('image/jpeg',.92),'JPEG',0,0,W,end-y);
      if(end<H){pdf.setFontSize(10);pdf.setTextColor(120);pdf.text('Continued on Next Page...',W-40,PH-18,{align:'right'})}
      y=end;pg++}
    return pdf.output('blob')}finally{box.remove()}}

const saveBlob=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)};

// Share the PDF to the customer on WhatsApp. Phones: the share sheet with the PDF attached (pick WhatsApp).
// Computers: the PDF is downloaded and WhatsApp opens on the customer's number with the message; attach the PDF there.
async function sharePDF(html,name,phone,msg){
  toast('Preparing PDF…');const blob=await pdfBlob(html);const file=new File([blob],name,{type:'application/pdf'});
  const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  if(mobile&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],text:msg,title:name});return 'shared'}catch(e){if(e&&e.name==='AbortError')return 'cancelled'}}
  saveBlob(blob,name);if(phone){window.open(waLink(phone,msg),'_blank','noopener');toast('PDF downloaded. Attach it in the WhatsApp chat that just opened.')}else toast('PDF downloaded. No phone number for this customer.','err');return 'downloaded'}

const docMsg=d=>{const T=totals(d);const n=(d.c&&d.c.name)||'';const s=BS();
  const what={est:'estimate',quo:'quotation',inv:'invoice',rec:'payment receipt',wo:'work order',dc:'delivery challan'}[d.type];
  return `Dear ${n},\nGreetings from ${s.name}! Please find your ${what} No. ${d.code||d.no} dated ${dmy(d.date)} attached.`+
   (d.type==='rec'?`\nAmount received: ${money(d.amount)}. Thank you!`:['est','quo','inv'].includes(d.type)?`\nTotal: ${money(T.grand)}`:'')+`\nFor any help call ${s.mob}.\n— ${s.name}`};

export { docHTML, poHTML, fileName, printHTML, pdfBlob, saveBlob, sharePDF, docMsg };
