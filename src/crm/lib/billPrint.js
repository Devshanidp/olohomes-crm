// Printable layouts (A4, 794 px wide) for billing documents and supplier orders, plus Print, PDF and WhatsApp share.
// Olohomes design for every document. GST columns and lines appear only when GST is switched on in Billing → Settings.
import { BS, LOGO, SEAL, TYPES, gstOn, custBalance, dmy, f2, receivedOn, totals, words } from './billing.js';
import { waLink } from './leadHelpers.js';
import { by } from './store.js';
import { userName } from './session.js';
import { esc, money, toast } from './utils.js';

const abs=p=>{try{return new URL(p,document.baseURI).href}catch(e){return p}};
const nl=s=>esc(s||'').replace(/\n/g,'<br>');
// Corporate A4 letterhead for every Olo Homes document (794 × 1123 px = A4 at 96 dpi).
// Brand: deep olive #32300a and gold #d9b878 from the logo; cream panels; Georgia headings, Arial body.
const OLV='#32300a',GOLD='#d9b878',GOLDDK='#8a6a2a',CREAM='#f8f4ea',INK='#22200c',MUT='#6e6a58',LINE='#ddd5bf';
const CSS=`.bp{width:794px;min-height:1123px;box-sizing:border-box;padding:0 0 12px;background:#fff;color:${INK};font:12.5px/1.5 Arial,Helvetica,sans-serif}
.bp *{box-sizing:border-box}.bp table{width:100%;border-collapse:collapse;font-size:inherit;color:inherit}.bp td,.bp th{padding:7px 10px;vertical-align:top}
.bp .in{padding:0 44px}.bp .n{text-align:right;white-space:nowrap}.bp .c{text-align:center}.bp .mut{color:${MUT}}
.bp .lh{display:flex;align-items:stretch;border-bottom:3px solid ${GOLD}}
.bp .lh .lg{background:${OLV};padding:18px 26px 16px 44px;display:flex;align-items:center}.bp .lh .lg img{height:84px;display:block}
.bp .lh .co{flex:1;padding:16px 44px 14px 26px;display:flex;flex-direction:column;justify-content:center}
.bp .lh .nm{font:700 22px Georgia,'Times New Roman',serif;letter-spacing:4px;color:${OLV}}.bp .lh .tg{font:italic 12px Georgia,serif;color:${GOLDDK};margin:1px 0 8px;letter-spacing:1px}
.bp .lh .ct{display:grid;grid-template-columns:1fr 1fr;gap:2px 18px;font-size:11px;color:${MUT}}.bp .lh .ct b{color:${INK};font-weight:700}
.bp .tb{display:flex;justify-content:space-between;align-items:center;background:${OLV};color:#fff;padding:12px 44px;margin-bottom:0}
.bp .tb h1{margin:0;font:700 22px Georgia,'Times New Roman',serif;letter-spacing:5px;color:#fff}.bp .tb .no{font:700 14px Arial;color:${GOLD};letter-spacing:1px}
.bp .ig{display:grid;grid-template-columns:repeat(4,1fr);border-bottom:1px solid ${LINE};margin-bottom:18px;background:${CREAM}}
.bp .ig>div{padding:8px 12px 8px 44px;border-right:1px solid ${LINE}}.bp .ig>div+div{padding-left:14px}.bp .ig>div:last-child{border-right:0}
.bp .lb{font-size:9.5px;letter-spacing:1.4px;text-transform:uppercase;color:${GOLDDK};font-weight:700;margin-bottom:2px}.bp .ig .v{font-weight:700;font-size:12.5px}
.bp .pt{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:18px}.bp .pt>div{border:1px solid ${LINE};border-top:3px solid ${OLV};padding:9px 13px}.bp .pt .nm{font-weight:700;font-size:14px}
.bp .it{border:1px solid ${LINE}}.bp .it th{background:${CREAM};color:${OLV};font-size:10px;letter-spacing:1.1px;text-transform:uppercase;font-weight:700;text-align:left;border-bottom:2px solid ${OLV}}
.bp .it th.n{text-align:right}.bp .it th.c{text-align:center}.bp .it td{border-bottom:1px solid ${LINE};border-right:1px solid #eee8d8}.bp .it td:last-child{border-right:0}
.bp .it .tl{font-weight:700}.bp .it .ds{font-size:11px;color:${MUT}}.bp .it .tr td{background:${CREAM};font-weight:700}
.bp .sm{display:grid;grid-template-columns:1fr 290px;gap:20px;margin-top:14px;align-items:start}
.bp .tot td{padding:6px 10px;border-bottom:1px solid ${LINE}}.bp .tot .g td{background:${OLV};color:${GOLD};font-weight:800;font-size:15px;border:0}
.bp .box{border:1px solid ${LINE};padding:9px 13px;margin-top:12px}.bp .box ol{margin:2px 0 0;padding-left:18px;color:${MUT};font-size:11.5px}
.bp .sig{height:40px}.bp .sg{margin-top:20px}.bp .sg td{text-align:center;padding:0 16px}.bp .sg .l{border-top:1px solid ${INK};padding-top:5px;font-size:11px}
.bp .amt{background:${OLV};color:${GOLD};padding:14px 22px;font:800 28px Arial,Helvetica,sans-serif;text-align:center}
.bp .ft{margin:16px 44px 0;padding-top:8px;border-top:1px solid ${GOLD};display:flex;justify-content:space-between;font-size:10.5px;color:${MUT}}
.bp .cb{display:inline-block;width:11px;height:11px;flex:none;border:1px solid ${INK};margin-right:5px;vertical-align:-1px}
.bp .ln{border-bottom:1px solid ${MUT};height:22px}.bp .kp{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px}.bp .kp>div{border:1px solid ${LINE};border-top:3px solid ${GOLD};padding:8px 12px}.bp .kp b{display:block;font:700 19px Georgia,serif;color:${OLV}}
.bp h3{font:700 13px Georgia,serif;letter-spacing:1px;color:${OLV};margin:18px 0 8px;text-transform:uppercase;border-bottom:1px solid ${LINE};padding-bottom:4px}`;

const rs=n=>'₹ '+f2(n);
const row=(a,b,cls)=>`<tr${cls?` class="${cls}"`:''}><td>${a}</td><td class="n">${b}</td></tr>`;
function letterhead(s){const ct=[['Address',[s.addr1,s.addr2].filter(Boolean).map(esc).join(', ')],['Phone',esc(s.mob||s.phone||'')],['Instagram',esc(s.insta||'')],['Web',esc((s.web||'').replace(/^https?:\/\//,''))],['Email',esc(s.email||'')],['GSTIN',gstOn()?esc(s.gstin||''):'']].filter(x=>x[1]);
  return `<div class="lh brk"><div class="lg"><img src="${abs(LOGO)}" alt="${esc(s.name)}"></div><div class="co"><div class="nm">${esc(s.name)}</div>${s.tagline?`<div class="tg">${esc(s.tagline)}</div>`:''}
  <div class="ct">${ct.map(c=>`<div><b>${c[0]}:</b> ${c[1]}</div>`).join('')}</div></div></div>`}
const titleBar=(t,no)=>`<div class="tb brk"><h1>${esc(t)}</h1>${no?`<span class="no">${no}</span>`:''}</div>`;
const infoGrid=cells=>{cells=cells.filter(c=>c[1]);while(cells.length<4)cells.push(['','']);return `<div class="ig brk">${cells.slice(0,4).map(c=>`<div>${c[0]?`<div class="lb">${c[0]}</div><div class="v">${c[1]}</div>`:''}</div>`).join('')}</div>`};
const party=(lbl,c)=>`<div><div class="lb">${lbl}</div><div class="nm">${esc(c.name||'')}</div>${c.addr?`<div>${nl(c.addr)}</div>`:''}${c.phone?`<div>Ph: ${esc(c.phone)}</div>`:''}${gstOn()&&c.gstin?`<div>GSTIN: ${esc(c.gstin)}</div>`:''}</div>`;
const parties=(a,b)=>`<div class="in"><div class="pt brk">${a}${b||'<div style="border:0"></div>'}</div></div>`;
const termsBox=(t,label)=>{const ls=String(t||'').split('\n').map(x=>x.trim()).filter(Boolean);return ls.length?`<div class="box brk"><div class="lb">${label||'Terms &amp; conditions'}</div><ol>${ls.map(l=>`<li>${esc(l)}</li>`).join('')}</ol></div>`:''};
const payTo=s=>(s.bank||s.acc||s.upi)?`<div class="box brk"><div class="lb">Payment details</div><div style="font-size:11.5px">${s.bank?`Bank: <b>${esc(s.bank)}</b> · `:''}${s.acc?`A/c: <b>${esc(s.acc)}</b> · `:''}${s.ifsc?`IFSC: <b>${esc(s.ifsc)}</b><br>`:''}${s.holder?`Name: ${esc(s.holder)}`:''}${s.upi?` · UPI: <b>${esc(s.upi)}</b>`:''}</div></div>`:'';
const signs=(...l)=>`<table class="sg brk"><tr>${l.map(x=>`<td style="width:${100/l.length}%"><div class="sig"></div><div class="l">${x}</div></td>`).join('')}</tr></table>`;
const sealSign=(s,left)=>`<table class="sg brk"><tr><td style="width:50%;text-align:left;padding-left:0;vertical-align:bottom">${left?`<div class="sig"></div><div class="l" style="text-align:center">${left}</div>`:''}</td>
  <td style="width:50%;vertical-align:bottom"><div class="mut" style="font-size:11px">For <b style="color:${INK}">${esc(s.name)}</b></div>${s.seal?`<img src="${abs(SEAL)}" alt="" style="height:80px;margin:2px 0">`:'<div class="sig"></div>'}<div class="l">Authorised Signatory</div></td></tr></table>`;
const foot=s=>`<div class="ft brk"><span><b style="color:${INK}">${esc(s.name)}</b> · ${esc(s.tagline||'')} · ${esc(s.mob||s.phone||'')}</span><span>${s.review?'Loved it? Review us on Google':''}</span></div>`;
const partic=i=>`<div class="tl">${esc(i.title)}</div>${i.room||i.size?`<div class="ds">${[i.room,i.size&&'Size: '+i.size].filter(Boolean).map(esc).join(' · ')}</div>`:''}${i.desc?`<div class="ds">${nl(i.desc)}</div>`:''}`;
const page=(s,body)=>`<style>${CSS}</style><div class="bp">${letterhead(s)}${body}${foot(s)}</div>`;

function estHTML(d,s){const T=totals(d);const it=d.items||[];const q=d.type==='quo';const disc=it.some(i=>+i.disc);
  return titleBar(q?'QUOTATION':'ESTIMATE',(q?'QUO':'EST')+' No. '+esc(d.no))+infoGrid([['Date',dmy(d.date)],['Valid till',d.valid?dmy(d.valid):''],['Prepared by',d.by&&by('team',d.by)?esc(userName(d.by)):''],['Lead ref',esc(d.refNo||'')]])+
  parties(party(q?'Quotation for':'Estimate for',d.c||{}),d.site?`<div><div class="lb">Delivery / site</div><div>${nl(d.site)}</div></div>`:'')+
  `<div class="in"><table class="it"><thead><tr class="brk"><th class="c" style="width:38px">No</th><th>Description</th><th class="n" style="width:96px">Rate (₹)</th><th class="c" style="width:46px">Qty</th>${disc?'<th class="n" style="width:86px">Discount</th>':''}<th class="n" style="width:106px">Amount (₹)</th></tr></thead><tbody>
  ${it.map((i,k)=>`<tr class="brk"><td class="c">${k+1}</td><td>${partic(i)}</td><td class="n">${f2(i.rate)}</td><td class="c">${esc(i.qty)}</td>${disc?`<td class="n">${+i.disc?f2(i.disc):'—'}</td>`:''}<td class="n"><b>${f2(i.amount)}</b></td></tr>`).join('')}</tbody></table>
  <div class="sm brk"><div><div class="lb">Amount in words</div><div><b>${words(T.grand)}</b></div>${termsBox(d.terms)}</div>
  <table class="tot">${row('Sub total',rs(T.sub))}${T.discount?row('Discount','− '+rs(T.discount)):''}${row('Grand total',rs(T.grand),'g')}</table></div>
  ${sealSign(s,'Customer acceptance')}</div>`}

function invHTML(d,s){const T=totals(d);const it=d.items||[];const rec=receivedOn(d);const prev=d.cust?custBalance(d.cust,d):0;const G=gstOn();const c=d.c||{};
  return titleBar(G?'TAX INVOICE':'INVOICE','INV No. '+esc(d.no))+infoGrid([['Invoice date',dmy(d.date)],['Due date',d.due?dmy(d.due):''],['Place of supply',G?esc(c.state||s.state):''],['Status',T.grand-rec<=0?'Paid':rec?'Part paid':'Unpaid']])+
  parties(party('Bill to',c),`<div><div class="lb">Payment summary</div><div>Total: <b>${rs(T.grand)}</b></div><div>Received: <b>${rs(rec)}</b></div><div>Balance due: <b style="color:${T.grand-rec>0?'#a3261b':GOLDDK}">${rs(T.grand-rec)}</b></div></div>`)+
  `<div class="in"><table class="it"><thead><tr class="brk"><th class="c" style="width:38px">No</th><th>Description</th>${G?'<th style="width:76px">HSN</th>':''}<th class="c" style="width:46px">Qty</th><th class="n" style="width:96px">Rate (₹)</th>${G?'<th class="n" style="width:86px">GST</th>':''}<th class="n" style="width:106px">Amount (₹)</th></tr></thead><tbody>
  ${it.map((i,k)=>{const L=G?T.lines[k]:null;return `<tr class="brk"><td class="c">${k+1}</td><td>${partic(i)}</td>${G?`<td>${esc(i.hsn||'')}</td>`:''}<td class="c">${esc(i.qty)}</td><td class="n">${f2(G?L.taxable/(+i.qty||1):i.rate)}</td>${G?`<td class="n">${f2(L.tax)}<br><small class="mut">${L.g}%</small></td>`:''}<td class="n"><b>${f2(G?L.amt:i.amount)}</b></td></tr>`}).join('')}</tbody></table>
  <div class="sm brk"><div><div class="lb">Amount in words</div><div><b>${words(T.grand)}</b></div>${payTo(s)}${termsBox(d.terms)}</div>
  <table class="tot">${G?row('Taxable value',rs(T.sub))+(T.inter?row('IGST'+(T.rate?' @'+T.rate+'%':''),rs(T.igst)):row('CGST'+(T.rate?' @'+T.rate/2+'%':''),rs(T.cgst))+row('SGST'+(T.rate?' @'+T.rate/2+'%':''),rs(T.sgst))):row('Sub total',rs(T.sub))}
   ${T.discount&&!G?row('Discount','− '+rs(T.discount)):''}${row('Invoice total',rs(T.grand),'g')}${row('Received',rs(rec))}${row('<b>Balance due</b>','<b>'+rs(T.grand-rec)+'</b>')}
   ${d.cust&&prev?row('Previous balance',rs(prev))+row('<b>Total outstanding</b>','<b>'+rs(prev+T.grand-rec)+'</b>'):''}</table></div>
  ${sealSign(s,'Customer signature')}</div>`}

function recHTML(d,s){const inv=d.against&&by('settings',d.against);const c=d.c||{};
  return titleBar('PAYMENT RECEIPT','REC No. '+esc(d.no))+infoGrid([['Receipt date',dmy(d.date)],['Payment mode',esc(d.mode||'Cash')],['Reference',esc(d.ref||'')],['Against',inv?TYPES.inv+' '+esc(inv.no):'On account']])+
  parties(party('Received from',c),inv?`<div><div class="lb">${TYPES.inv} summary</div><div>Total: <b>${rs(totals(inv).grand)}</b></div><div>Received so far: <b>${rs(receivedOn(inv))}</b></div><div>Balance: <b>${rs(totals(inv).grand-receivedOn(inv))}</b></div></div>`:'')+
  `<div class="in"><div class="sm brk" style="grid-template-columns:240px 1fr;align-items:center;margin-top:0"><div class="amt">${rs(d.amount)}</div>
   <div style="font-size:13.5px;line-height:1.8">Received with thanks from <b>${esc(c.name)}</b> the sum of <b>${words(d.amount)}</b> by <b>${esc(d.mode||'Cash')}</b>${d.ref?` (Ref: ${esc(d.ref)})`:''}${inv?` towards ${TYPES.inv} No. <b>${esc(inv.no)}</b> dated ${dmy(inv.date)}`:' on account'}.</div></div>
  ${d.note?`<div class="box brk"><div class="lb">Note</div>${nl(d.note)}</div>`:''}${sealSign(s,'Received by (customer copy)')}</div>`}

function woHTML(d,s){const c=d.c||{};const it=d.items||[];
  return titleBar('WORK ORDER','WO No. '+esc(d.no))+infoGrid([['Date',dmy(d.date)],['Deliver by',d.due?dmy(d.due):''],['Assigned to',esc(d.assignName||'')],['Workshop',esc(d.supName||'')]])+
  parties(party('Customer',c),`<div><div class="lb">Site address</div><div>${nl(d.site||c.addr||'')}</div>${d.refNo?`<div class="mut">Ref: ${esc(d.refNo)}</div>`:''}</div>`)+
  `<div class="in"><table class="it"><thead><tr class="brk"><th class="c" style="width:38px">No</th><th>Item &amp; specification</th><th style="width:120px">Room</th><th style="width:120px">Size</th><th class="c" style="width:46px">Qty</th></tr></thead><tbody>
  ${it.map((i,k)=>`<tr class="brk"><td class="c">${k+1}</td><td><div class="tl">${esc(i.title)}</div>${i.desc?`<div class="ds">${nl(i.desc)}</div>`:''}</td><td>${esc(i.room||'')}</td><td>${esc(i.size||'')}</td><td class="c">${esc(i.qty)}</td></tr>`).join('')}</tbody></table>
  ${d.finish?`<div class="box brk"><div class="lb">Material / finish / colour</div>${nl(d.finish)}</div>`:''}${d.note?`<div class="box brk"><div class="lb">Special instructions &amp; measurements</div>${nl(d.note)}</div>`:''}${termsBox(d.terms,'Notes')}
  ${signs('Prepared by','Production / workshop','Customer approval')}</div>`}

function dcHTML(d,s){const c=d.c||{};const it=d.items||[];
  return titleBar('DELIVERY CHALLAN','DC No. '+esc(d.no))+infoGrid([['Date',dmy(d.date)],['Vehicle',esc(d.vehicle||'')],['Driver',esc((d.driver||'')+(d.driverPh?' · '+d.driverPh:''))],['Ref',esc(d.refNo||'')]])+
  parties(party('Customer',c),`<div><div class="lb">Deliver to</div><div>${nl(d.site||c.addr||'')}</div></div>`)+
  `<div class="in"><table class="it"><thead><tr class="brk"><th class="c" style="width:38px">No</th><th>Item</th><th class="c" style="width:56px">Qty</th><th style="width:200px">Condition / remarks</th></tr></thead><tbody>
  ${it.map((i,k)=>`<tr class="brk"><td class="c">${k+1}</td><td><div class="tl">${esc(i.title)}</div>${i.room?`<div class="ds">${esc(i.room)}</div>`:''}</td><td class="c">${esc(i.qty)}</td><td>${esc(i.remark||'')}</td></tr>`).join('')}
  <tr class="brk tr"><td></td><td>Total items</td><td class="c">${it.reduce((a,i)=>a+(+i.qty||0),0)}</td><td></td></tr></tbody></table>
  ${d.note?`<div class="box brk"><div class="lb">Note</div>${nl(d.note)}</div>`:''}${termsBox(d.terms,'Delivery notes')}${signs('Dispatched by','Driver','Received in good condition')}</div>`}

function poHTML(p,sup,order){const s=BS();
  return page(s,titleBar('PURCHASE ORDER','PO No. '+esc(p.no))+infoGrid([['PO date',dmy(p.placed)],['Deliver by',p.expected?dmy(p.expected):''],['Customer order',order?esc(order.no):''],['Amount',p.amount?rs(p.amount):'']])+
  parties(`<div><div class="lb">Supplier</div><div class="nm">${esc(sup.name||'')}</div>${sup.contact?`<div>${esc(sup.contact)}</div>`:''}${sup.wa?`<div>Ph: ${esc(sup.wa)}</div>`:''}</div>`,
   order?`<div><div class="lb">For customer</div><div class="nm">${esc(order.customer)}</div>${order.addr?`<div>${esc(order.addr)}</div>`:''}</div>`:'')+
  `<div class="in"><table class="it"><thead><tr class="brk"><th class="c" style="width:38px">No</th><th>Items / specification</th></tr></thead><tbody>${String(p.items||'').split('\n').filter(Boolean).map((l,k)=>`<tr class="brk"><td class="c">${k+1}</td><td>${esc(l)}</td></tr>`).join('')}</tbody></table>
  ${termsBox('Please confirm this order and the delivery date on WhatsApp.\nSend photos of the finished items before dispatch.\nQuote this PO number on your bill.','Instructions')}${signs('Ordered by '+esc(s.name),'Supplier confirmation')}</div>`)}

const docHTML=d=>{const s=BS();const f={est:estHTML,quo:estHTML,inv:invHTML,rec:recHTML,wo:woHTML,dc:dcHTML}[d.type]||estHTML;return page(s,f(d,s))};
const fileName=d=>`${TYPES[d.type]||'Document'} ${d.no} - ${(d.c&&d.c.name)||''}`.replace(/[\\/:*?"<>|]+/g,'').trim()+'.pdf';

function printHTML(html,title){const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);
  const w=f.contentWindow;w.document.open();w.document.write(`<!doctype html><html><head><title>${esc(title||'Print')}</title><style>@page{size:A4;margin:0}body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}.brk{break-inside:avoid}</style></head><body>${html}</body></html>`);w.document.close();
  const go=()=>{w.focus();w.print();setTimeout(()=>f.remove(),1500)};const imgs=[...w.document.images];
  Promise.all(imgs.map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r}))).then(()=>setTimeout(go,100))}

// PDF: render off-screen, cut pages only between rows (.brk) so no line is split, A4 pages with a running footer.
async function pdfBlob(html){
  const [{jsPDF},h2c]=await Promise.all([import('jspdf'),import('html2canvas')]);const html2canvas=h2c.default||h2c;
  const box=document.createElement('div');box.style.cssText='position:fixed;left:-10000px;top:0;width:794px;background:#fff';box.innerHTML=html;document.body.appendChild(box);
  try{await Promise.all([...box.querySelectorAll('img')].map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r})));
    const root=box.querySelector('.bp')||box;root.style.minHeight='0';const top0=root.getBoundingClientRect().top;
    const cuts=[...root.querySelectorAll('.brk')].map(e=>Math.round(e.getBoundingClientRect().top-top0)).sort((a,b)=>a-b);
    const sc=2,cv=await html2canvas(root,{scale:sc,backgroundColor:'#fff',useCORS:true,logging:false});
    const W=794,PH=1123,TOP=36,BOT=40,H=cv.height/sc,pdf=new jsPDF({unit:'px',format:[W,PH],orientation:'portrait',hotfixes:['px_scaling']});
    const pages=[];let y=0;while(y<H-1){const room=PH-BOT-(pages.length?TOP:0);let end=H-y<=room?H:Math.max(...cuts.filter(c=>c>y+80&&c<=y+room),0);if(!end||end<=y)end=Math.min(H,y+room);pages.push([y,end]);y=end}
    const s=BS();pages.forEach(([a,b],pg)=>{const part=document.createElement('canvas');part.width=cv.width;part.height=Math.round((b-a)*sc);part.getContext('2d').drawImage(cv,0,Math.round(a*sc),cv.width,part.height,0,0,cv.width,part.height);
      if(pg)pdf.addPage([W,PH],'portrait');const top=pg?TOP:0;pdf.addImage(part.toDataURL('image/jpeg',.92),'JPEG',0,top,W,b-a);
      if(pg){pdf.setFillColor(50,48,10);pdf.rect(0,0,W,6,'F')}
      pdf.setFontSize(9);pdf.setTextColor(110,106,88);pdf.text(`${s.name} · ${s.mob||s.phone||''}`,44,PH-18);pdf.text(`Page ${pg+1} of ${pages.length}`,W-44,PH-18,{align:'right'})});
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
  return `Dear ${n},\nGreetings from ${s.name}! Please find your ${what} No. ${d.no} dated ${dmy(d.date)} attached.`+
   (d.type==='rec'?`\nAmount received: ${money(d.amount)}. Thank you!`:['est','quo','inv'].includes(d.type)?`\nTotal: ${money(T.grand)}`:'')+`\nFor any help call ${s.mob}.\n— ${s.name}`};

export { page, letterhead, titleBar, infoGrid, parties, party, termsBox, signs, sealSign, rs, row, nl, docHTML, poHTML, fileName, printHTML, pdfBlob, saveBlob, sharePDF, docMsg };
