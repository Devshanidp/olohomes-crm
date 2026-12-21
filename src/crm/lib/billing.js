// Billing: customers, item list, and documents — Estimate, Quotation, Tax Invoice (GST), Receipt,
// Work Order and Delivery Challan. Stored in the settings table (kind 'cust' | 'bitem' | 'bdoc'), so no database change.
// Layouts follow the original current estimate (Bill No 54) and GST invoice (Invoice 33).
import { BRAND } from './brand.js';
import { by, D } from './store.js';

const BASE=(typeof import.meta!=='undefined'&&import.meta.env&&import.meta.env.BASE_URL)||'/';
const LOGO=BASE+'brand/olohomes-logo.png',SEAL=BASE+'brand/olohomes-seal.png';

// Company details on every document come from brand.js; Billing → Settings overrides them. Bank details stay empty until added there.
const BDEF={name:BRAND.name,tagline:BRAND.tagline,addr1:BRAND.addr1,addr2:BRAND.addr2,
  mob:BRAND.phone,phone:BRAND.phone,email:'',gstin:'',state:'Kerala',stateCode:'32',web:BRAND.links,insta:'@'+BRAND.instagram,review:BRAND.review,
  bank:'',acc:'',ifsc:'',holder:BRAND.name,seal:false,gstOn:false,upi:'',
  estTerms:'50% advance to confirm the order, balance before delivery.\nThis quotation is valid for 15 days.\nDelivery and installation charges, if any, are extra.\nColours and finishes may vary slightly from photos.',
  invTerms:'Thank you for doing business with us.',
  woTerms:'Check all sizes at site before cutting. Any change must be approved by the customer and the sales person.',
  dcTerms:'Goods received in good condition. Please check all items at the time of delivery.',
  next:{est:1,quo:1,inv:1,rec:1,wo:1,dc:1},hsnFurniture:'94036000',hsnMattress:'94042920',gst:18};
const BS=()=>{const s=(by('settings','main')||{}).billing||{};return Object.assign({},BDEF,s,{next:Object.assign({},BDEF.next,s.next||{})})};

// GST is off until Olohomes registers: no GSTIN, HSN or tax lines anywhere, and the invoice is a plain "Invoice".
const gstOn=()=>!!BS().gstOn;
const TYPES={est:'Estimate',quo:'Quotation',get inv(){return gstOn()?'Tax Invoice':'Invoice'},rec:'Receipt',wo:'Work Order',dc:'Delivery Challan'};
const CUSTS=()=>D.settings.filter(x=>x.kind==='cust'&&!x.archived).sort((a,b)=>a.name.localeCompare(b.name));
const BITEMS=()=>D.settings.filter(x=>x.kind==='bitem').sort((a,b)=>a.title.localeCompare(b.title));
const DOCS=t=>D.settings.filter(x=>x.kind==='bdoc'&&(!t||x.type===t)).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(+b.no||0)-(+a.no||0));
const nextNo=t=>{const used=DOCS(t).map(d=>+d.no||0);return Math.max(BS().next[t]||1,used.length?Math.max(...used)+1:0)};

// Starter item list from the original estimates and invoices (editable in Billing → Items).
const STARTER_ITEMS=[
  {title:'WARDROBE WITH LOFT',desc:'80*72 WARDROBE\n18 DEPTH\n2 MM EDGE BANDING\nMAT FINISHED\nPREMIUM MODEL AND GOOD FITTING\nBLACK LONG HANDLE\n2 DOOR GLASS DOOR WITH SOFT CLOSE HINGES\n(LOFT HEIGHT 20 OR 22 INCH)',rate:42000,hsn:'94036000',gst:18},
  {title:'WARDROBE 3 DOOR',desc:'',rate:16900,hsn:'94036000',gst:18},{title:'WARDROBE 2 DOOR',desc:'',rate:12500,hsn:'94036000',gst:18},
  {title:'MIRROR UNIT WITH BOX',desc:'MIRROR UNIT WITH PANEL WORK\nCUSTOMISED MODEL - AS PER GIVEN IMAGE',rate:8850,hsn:'94036000',gst:18},
  {title:'75/60 COT',desc:'QUEEN SIZE COT\nHEAD BOARD CUSHION ADDED\nPREMIUM MODEL',rate:18000,hsn:'94036000',gst:18},
  {title:'75/72 COT',desc:'KING SIZE COT WITH COT BOX\nPREMIUM HEADBOARD\nHEADBOARD CUSHION ADDED',rate:32000,hsn:'94036000',gst:18},
  {title:'COT BOX',desc:'',rate:3000,hsn:'94036000',gst:18},{title:'DRESSING UNIT',desc:'FOXY MODEL DRESSING UNIT',rate:4500,hsn:'94036000',gst:18},
  {title:'LIGHT WORK',desc:'ADD LIGHTING INSIDE FOR GLASS DOOR',rate:2500,hsn:'',gst:18},
  {title:'FLOATED BEDROOM SET',desc:'',rate:61900,hsn:'94036000',gst:18},{title:'FOXY MATT BEDROOM SET',desc:'',rate:34300,hsn:'94036000',gst:18},
  {title:'MATTRESS SEMI MEDICATED',desc:'',rate:16200,hsn:'94042920',gst:18},{title:'MATTRESS',desc:'',rate:12800,hsn:'94042920',gst:18}];

const r2=n=>Math.round((+n||0)*100)/100;
const f2=n=>r2(n).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const dmy=d=>d?d.split('-').reverse().join('/'):'';

// Totals. Estimate/Quotation: RATE is the listed price, TOTAL is after the item discount (like Bill 54).
// Invoice: item amounts include GST (like Invoice 33); the overall discount also includes GST.
function totals(doc){
  const it=doc.items||[];const disc=+doc.disc||0;
  const gross=r2(it.reduce((s,i)=>s+(+i.rate||0)*(+i.qty||0),0)),net=r2(it.reduce((s,i)=>s+(+i.amount||0),0));
  if(doc.type!=='inv'||!gstOn())return {sub:gross,discount:r2(gross-net+disc),grand:r2(net-disc)};
  const A=net||1,f=(net-disc)/A;const lines=it.map(i=>{const g=+i.gst||0,amt=+i.amount||0,tax=amt-amt/(1+g/100);return {g,amt,taxable:amt-tax,tax}});
  const taxable=r2(lines.reduce((s,l)=>s+l.taxable,0)),tax=lines.reduce((s,l)=>s+l.tax,0);
  const inter=doc.c&&doc.c.stateCode&&doc.c.stateCode!==BS().stateCode;
  const rates=[...new Set(lines.map(l=>l.g))].filter(Boolean);
  return {lines,taxable,amount:net,discount:r2(taxable*(1-f)),sub:r2(taxable*f),cgst:inter?0:r2(tax*f/2),sgst:inter?0:r2(tax*f/2),igst:inter?r2(tax*f):0,
    rate:rates.length===1?rates[0]:null,inter,grand:r2(net-disc)}}
// Money received against a document (paid at billing time + receipts linked to it).
const receivedOn=doc=>r2((+doc.paidNow||0)+DOCS('rec').filter(r=>r.against===doc.id).reduce((s,r)=>s+(+r.amount||0),0));
// Customer outstanding = invoices − receipts (receipts on account included), before a given invoice if asked.
function custBalance(cid,beforeDoc){
  const invs=DOCS('inv').filter(d=>d.cust===cid&&(!beforeDoc||(d.id!==beforeDoc.id&&((d.date||'')<(beforeDoc.date||'')||((d.date===beforeDoc.date)&&(+d.no<+beforeDoc.no))))));
  const ids=new Set(invs.map(d=>d.id));
  const billed=invs.reduce((s,d)=>s+totals(d).grand-(+d.paidNow||0),0);
  const recs=DOCS('rec').filter(r=>r.cust===cid&&(ids.has(r.against)||(!r.against&&!beforeDoc))).reduce((s,r)=>s+(+r.amount||0),0);
  return r2(billed-recs)}

// Indian numbering in words: 124000 → "One Lakh Twenty Four Thousand Rupees Only"
function words(n){
  n=Math.round(+n||0);if(!n)return 'Zero Rupees Only';
  const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const two=x=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?' '+a[x%10]:'');
  const three=x=>(x>=100?a[Math.floor(x/100)]+' Hundred'+(x%100?' ':''):'')+(x%100?two(x%100):'');
  const parts=[];const cr=Math.floor(n/1e7);n%=1e7;const l=Math.floor(n/1e5);n%=1e5;const t=Math.floor(n/1e3);n%=1e3;
  if(cr)parts.push(three(cr)+' Crore');if(l)parts.push(two(l)+' Lakh');if(t)parts.push(two(t)+' Thousand');if(n)parts.push(three(n));
  return parts.join(' ')+' Rupees Only'}

export { LOGO, SEAL, BDEF, BS, TYPES, gstOn, CUSTS, BITEMS, DOCS, nextNo, STARTER_ITEMS, r2, f2, dmy, totals, receivedOn, custBalance, words };
