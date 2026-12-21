// Suppliers, supplier orders (POs) and supplier payments.
// Stored as records in the settings table (kind: 'supplier' | 'po' | 'spay'), so no database change is needed.
// Payment screenshots are photos linked with {spay: paymentId}.
import { ME, ST, canEdit, isAdmin } from './session.js';
import { D, by, put } from './store.js';
import { money, today, uid } from './utils.js';
import { fyCode, nextCode } from './ids.js';

const HOMEFY_SUPPLIERS=[];  // add Olo Homes suppliers in Suppliers
const PO_ST=['Placed','Confirmed','In production','Ready','Received','Cancelled'];
const PAY_MODES=['UPI','Bank transfer','Cash','Cheque','Card'];
const poCls=s=>({Placed:'blue',Confirmed:'blue','In production':'amber',Ready:'violet',Received:'teal',Cancelled:''}[s]||'');

const SUPS=()=>D.settings.filter(x=>x.kind==='supplier'&&!x.archived).sort((a,b)=>a.name.localeCompare(b.name));
const POS=()=>D.settings.filter(x=>x.kind==='po').sort((a,b)=>(b.t||0)-(a.t||0));
const PAYS=()=>D.settings.filter(x=>x.kind==='spay').sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.t||0)-(a.t||0));
const supName=id=>(by('settings',id)||{}).name||'—';
// Edit rights: orders team (Customer relations, sales) or Accounts & Finance.
const canSup=()=>isAdmin()||canEdit('orders')||canEdit('accounts');

const poPaid=po=>PAYS().filter(p=>p.po===po.id).reduce((s,p)=>s+(+p.amt||0),0);
function ledger(sid){
  const s=by('settings',sid)||{};const pos=POS().filter(p=>p.sup===sid&&p.status!=='Cancelled');const pays=PAYS().filter(p=>p.sup===sid);
  const ordered=pos.reduce((a,p)=>a+(+p.amount||0),0),paid=pays.reduce((a,p)=>a+(+p.amt||0),0);
  return {opening:+s.opening||0,ordered,paid,bal:(+s.opening||0)+ordered-paid,open:pos.filter(p=>p.status!=='Received').length,
    late:pos.filter(p=>p.status!=='Received'&&p.expected&&p.expected<today()).length}}
const nextPoNo=()=>nextCode(fyCode()+'-PO',POS().map(p=>p.no));
// Advance paid when the order is placed. It is kept on the PO (advance, balance) and also saved once as a
// supplier payment (adv:true), so the supplier account and due alerts count it like any other payment.
const advPay=po=>PAYS().find(p=>p.po===po.id&&p.adv);
const poBal=(amount,adv)=>Math.max(0,(+amount||0)-(+adv||0));
async function saveAdvance(po,amt,mode){amt=+amt||0;if(!(amt>0)||advPay(po))return null;
  const p={id:'spay:'+uid(),kind:'spay',sup:po.sup,po:po.id,amt,date:po.placed||today(),mode:mode||'UPI',ref:'',note:'Advance at order',adv:true,by:ST.me,t:Date.now()};
  await put('settings',p);return p}

// Automatic note on the supplier, and on the customer order when the PO is linked to one.
async function autoNote(sup,text,po){
  const s=by('settings',sup);if(s){s.log=[{t:Date.now(),by:ST.me,text}].concat(s.log||[]).slice(0,200);await put('settings',s)}
  const o=po&&po.order&&by('orders',po.order);
  if(o)await put('notes',{lead:o.lead||'',order:o.id,kind:'order',text,auto:true,t:Date.now(),by:ST.me})}
const payText=(p)=>`Paid ${money(p.amt)} to ${supName(p.sup)} by ${p.mode}${p.ref?' (ref '+p.ref+')':''}${p.po?' for '+((by('settings',p.po)||{}).no||''):''}`;

export { HOMEFY_SUPPLIERS, PO_ST, PAY_MODES, poCls, SUPS, POS, PAYS, supName, canSup, poPaid, ledger, nextPoNo, autoNote, payText, advPay, poBal, saveAdvance };
