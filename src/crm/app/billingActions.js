// Actions for Billing: make, edit, convert, print, PDF and WhatsApp-share documents; customers, items, settings.
import { ACT } from './actions.js';
import { render } from './render.js';
import { BS, BITEMS, CUSTS, STARTER_ITEMS, TYPES, nextNo, receivedOn, totals } from '../lib/billing.js';
import { docHTML, docMsg, fileName, pdfBlob, poHTML, printHTML, saveBlob, sharePDF } from '../lib/billPrint.js';
import { ST, canEdit, userName } from '../lib/session.js';
import { formHTML, leadsHTML, orderHTML, salesHTML, statementHTML } from '../lib/reportPrint.js';
import { D, by, del, put } from '../lib/store.js';
import { supName } from '../lib/suppliers.js';
import { $, addDays, digits, money, toast, today, uid } from '../lib/utils.js';
import { closeM, fv, modal } from '../ui/modal.js';
import { PFX, bdCalc, blank, docNo, openCust, openCustForm, openDoc, openDocForm, openItemForm, readDraft } from '../views/billing.js';

const main=()=>by('settings','main')||{};
const FORMS={enquiry:'Customer enquiry form',measure:'Site measurement form',handover:'Delivery and installation handover form'};
function rptOf(d){const k=d.k,t=today();
  if(k==='order'){const o=by('orders',d.id);return o&&[orderHTML(o),`Order ${o.no} - ${o.customer||''}`]}
  if(k==='stmt'){const c=by('settings',d.id);return c&&[statementHTML(d.id),`Statement - ${c.name} - ${t}`]}
  if(k==='sales')return [salesHTML(),`Sales report ${t}`];
  if(k==='leads')return [leadsHTML(),`Leads report ${t}`];
  if(FORMS[k])return [formHTML(k),'OLO HOMES '+FORMS[k]]}
const can=()=>{if(canEdit('orders'))return true;toast('You have view-only access to Billing','err');return false};
const custToC=c=>({name:c.name,phone:c.phone||'',addr:c.addr||'',gstin:c.gstin||'',stateCode:c.stateCode||BS().stateCode,state:BS().state});

// Customer record for a document: the chosen one, one with the same phone, or a new one.
async function upsertCust(d){
  let c=d.cust&&by('settings',d.cust);const ph=digits(d.c.phone).slice(-10);
  if(!c&&ph)c=CUSTS().find(x=>digits(x.phone).slice(-10)===ph);
  if(!c)c={id:'cust:'+uid(),kind:'cust',t:Date.now(),by:ST.me};
  Object.assign(c,{name:d.c.name,phone:d.c.phone,addr:d.c.addr,gstin:d.c.gstin,stateCode:d.c.stateCode,lead:c.lead||d.lead||''});
  await put('settings',c);return c.id}

// A new document copied from another (estimate → quotation → invoice → receipt / work order → delivery challan).
function convert(src,to){
  const d=blank(to);Object.assign(d,{cust:src.cust,lead:src.lead||'',c:Object.assign({},src.c),from:src.id,refNo:docNo(src)});
  if(to==='rec'){const due=totals(src).grand-receivedOn(src);Object.assign(d,{against:src.type==='inv'?src.id:'',amount:due>0?Math.round(due):''})}
  else d.items=(src.items||[]).map(i=>Object.assign({},i));
  if(to==='inv'){d.disc=src.disc||0;d.items.forEach(i=>{if(!i.hsn){const b=BITEMS().find(x=>x.title===i.title);i.hsn=b?b.hsn:/MATTRESS/i.test(i.title)?BS().hsnMattress:BS().hsnFurniture}if(i.gst==null)i.gst=BS().gst})}
  if(to==='dc'&&src.type==='wo')d.site=src.site||'';
  return d}

Object.assign(ACT,{
  billF(d){ST.billF=d.v;render()},
  newBdoc(d){if(!can())return;const x=blank(d.type);
    if(d.cust){const c=by('settings',d.cust);if(c){x.cust=c.id;x.c=custToC(c)}}
    if(d.order){const o=by('orders',d.order);if(o){x.order=o.id;x.lead=o.lead||'';x.c={name:o.customer,phone:o.phone||'',addr:o.addr||'',stateCode:BS().stateCode};
      x.items=(o.items||[]).map(i=>({title:i.name,qty:+i.qty||1,rate:+i.price||0,disc:0,amount:(+i.qty||1)*(+i.price||0),gst:BS().gst,hsn:/MATTRESS/i.test(i.name)?BS().hsnMattress:BS().hsnFurniture}));x.disc=o.disc||0;
      const c=CUSTS().find(c=>digits(c.phone).slice(-10)===digits(o.phone).slice(-10)&&o.phone);if(c)x.cust=c.id}}
    openDocForm(x)},
  editBdoc(d){if(!can())return;const x=by('settings',d.id);if(x)openDocForm(JSON.parse(JSON.stringify(x)))},
  bdoc(d){openDoc(d.id)},
  bdItemAdd(){const x=readDraft();x.items=(x.items||[]).concat([{qty:1,gst:BS().gst}]);openDocForm(x);const r=document.querySelectorAll('#bdf tr[data-row]');const last=r[r.length-1];if(last)last.querySelector('input').focus()},
  bdItemDel(d){const x=readDraft();x.items.splice(+d.k,1);if(!x.items.length)x.items=[{qty:1,gst:BS().gst}];openDocForm(x)},
  async saveBdoc(){
    const x=readDraft();const t=x.type;
    if(!x.c.name){toast('Type the customer name','err');$('#f_c_name').focus();return}
    if(x.c.phone&&digits(x.c.phone).length<10){toast('Phone number looks short','err');return}
    if(t==='rec'){if(!(+x.amount>0)){toast('Type the amount received','err');return}x.amount=+x.amount}
    else{x.items=x.items.filter(i=>i.title);if(!x.items.length){toast('Add at least one item','err');return}}
    x.no=+x.no||nextNo(t);if(D.settings.some(o=>o.kind==='bdoc'&&o.type===t&&+o.no===x.no&&o.id!==x.id)){toast(`${TYPES[t]} number ${x.no} is already used`,'err');return}
    x.disc=+x.disc||0;x.paidNow=+x.paidNow||0;
    if(t==='wo'){x.assignName=userName(x.assign);x.supName=x.sup?supName(x.sup):'Own workshop'}
    x.cust=await upsertCust(x);
    const isNew=!x.id;if(isNew)Object.assign(x,{id:'bdoc:'+uid(),kind:'bdoc',by:ST.me,t:Date.now()});x.edited=Date.now();
    await put('settings',x);
    if(isNew){const m=main();const b=Object.assign({},m.billing||{});b.next=Object.assign({},BS().next,b.next||{},{[t]:x.no+1});m.billing=b;await put('settings',m)}
    toast(TYPES[t]+' '+docNo(x)+' saved');ST.bd=null;openDoc(x.id)},
  bdConvert(d){if(!can())return;const s=by('settings',d.id);if(s)openDocForm(convert(s,d.to))},
  async delBdoc(d){if(!can())return;const x=by('settings',d.id);if(!x)return;
    const kids=D.settings.filter(o=>o.kind==='bdoc'&&(o.against===x.id));
    if(!confirm(`Delete ${docNo(x)}?${kids.length?` ${kids.length} receipt(s) linked to it stay on the customer's account.`:''} This cannot be undone.`))return;
    await del('settings',x.id);toast(docNo(x)+' deleted');closeM()},
  bdPrint(d){const x=by('settings',d.id);if(x)printHTML(docHTML(x),fileName(x))},
  async bdPdf(d){const x=by('settings',d.id);if(!x)return;toast('Preparing PDF…');try{saveBlob(await pdfBlob(docHTML(x)),fileName(x))}catch(e){console.error(e);toast('Could not make the PDF','err')}},
  async bdShare(d){const x=by('settings',d.id);if(!x)return;
    try{const r=await sharePDF(docHTML(x),fileName(x),(x.c||{}).phone,docMsg(x));
      if(r!=='cancelled'){x.sent={by:ST.me,t:Date.now()};if(['est','quo'].includes(x.type)&&(!x.status||x.status==='Draft'))x.status='Sent';await put('settings',x);openDoc(x.id)}}
    catch(e){console.error(e);toast('Could not make the PDF','err')}},
  bcust(d){openCust(d.id)},
  editBcust(d){if(can())openCustForm(d.id)},
  async saveBcust(d){const v=fv($('#bcf'));if(!v.name.trim()){toast('Type the name','err');return}
    const c=d.id?by('settings',d.id):{id:'cust:'+uid(),kind:'cust',t:Date.now(),by:ST.me};Object.assign(c,{name:v.name.trim(),phone:v.phone.trim(),gstin:v.gstin.trim().toUpperCase(),stateCode:v.stateCode.trim(),addr:v.addr.trim()});
    await put('settings',c);toast('Customer saved');openCust(c.id)},
  bitem(d){if(can())openItemForm(d.id)},editBitem(){if(can())openItemForm()},
  async saveBitem(d){const v=fv($('#bif'));if(!v.title.trim()){toast('Type the item name','err');return}
    const i=d.id?by('settings',d.id):{id:'bitem:'+uid(),kind:'bitem',t:Date.now()};Object.assign(i,{title:v.title.trim().toUpperCase(),desc:v.desc.trim(),rate:+v.rate||0,hsn:v.hsn.trim(),gst:+v.gst||0});
    await put('settings',i);toast('Item saved');closeM()},
  async delBitem(d){if(!confirm('Delete this saved item? Documents that used it are not changed.'))return;await del('settings',d.id);closeM()},
  async bitemStarter(){if(!can())return;for(const i of STARTER_ITEMS)await put('settings',Object.assign({id:'bitem:'+uid(),kind:'bitem',t:Date.now()},i));toast(STARTER_ITEMS.length+' items added');render()},
  async saveBillSet(){if(!can())return;const v=fv($('#bsetf'));const m=main();const b={};
    ['name','addr1','addr2','mob','phone','email','gstin','state','stateCode','bank','acc','ifsc','holder','upi','insta','web','review','tagline','estTerms','invTerms','woTerms','dcTerms'].forEach(k=>{if(v[k]!==undefined)b[k]=String(v[k]||'').trim()});
    b.gstOn=!!v.gstOn;if(v.gst!==undefined)b.gst=+v.gst||0;b.seal=!!v.seal;b.next={};Object.keys(TYPES).forEach(t=>b.next[t]=+v['next_'+t]||1);m.billing=Object.assign({},m.billing||{},b);await put('settings',m);toast('Billing settings saved');render()},
  // Reports and forms as A4 PDF (download) or print. k: order | stmt | sales | leads | enquiry | measure | handover
  async rptPdf(d){const r=rptOf(d);if(!r)return;toast('Preparing PDF…');try{saveBlob(await pdfBlob(r[0]),r[1]+'.pdf')}catch(e){console.error(e);toast('Could not make the PDF','err')}},
  rptPrint(d){const r=rptOf(d);if(r)printHTML(r[0],r[1])},
  poPrint(d){const p=by('settings',d.id);if(!p)return;printHTML(poHTML(p,by('settings',p.sup)||{},p.order&&by('orders',p.order)),p.no)},
  async poPdf(d){const p=by('settings',d.id);if(!p)return;const s=by('settings',p.sup)||{};
    try{await sharePDF(poHTML(p,s,p.order&&by('orders',p.order)),`Purchase order ${p.no} - ${s.name||''}.pdf`,s.wa,`Hello ${s.name||''}, please find our purchase order ${p.no} attached. Kindly confirm the delivery date.\n— ${BS().name}`)}catch(e){console.error(e);toast('Could not make the PDF','err')}},
});

// Live totals; picking a saved customer, lead or item fills the fields.
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#bdf')&&e.target.classList.contains('bcalc'))bdCalc()});
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#bdf'))return;const f=n=>$('#bdf [name="'+n+'"]');
  if(t.id==='bd_cust'&&t.value){const c=by('settings',t.value);if(c){const C=custToC(c);f('c_name').value=C.name;f('c_phone').value=C.phone;f('c_addr').value=C.addr;f('c_gstin').value=C.gstin;f('c_stateCode').value=C.stateCode}
    const ag=$('#bd_against');if(ag){ST.bd=readDraft();openDocForm(ST.bd)}return}
  if(t.id==='bd_lead'&&t.value){const l=by('leads',t.value);if(l){f('c_name').value=l.name||'';f('c_phone').value=l.phone||'';if(!f('c_addr').value)f('c_addr').value=l.city||l.addr||'';
    const c=CUSTS().find(c=>l.phone&&digits(c.phone).slice(-10)===digits(l.phone).slice(-10));if(c)$('#bd_cust').value=c.id}return}
  if(t.dataset.bitem!==undefined){const b=BITEMS().find(x=>x.title.toLowerCase()===t.value.trim().toLowerCase());if(!b)return;const k=t.dataset.bitem;
    const set=(n,v)=>{const e=f(`it_${n}_${k}`);if(e&&(!e.value||n!=='desc'||true))e.value=v};const d=f(`it_desc_${k}`);if(d&&!d.value)d.value=b.desc||'';
    if(f(`it_rate_${k}`))set('rate',b.rate||'');if(f(`it_hsn_${k}`))set('hsn',b.hsn||'');if(f(`it_gst_${k}`))set('gst',b.gst==null?BS().gst:b.gst);bdCalc()}});

export { convert };
