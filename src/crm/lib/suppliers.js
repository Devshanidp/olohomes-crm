// Suppliers, supplier orders (POs) and supplier payments.
// Stored as records in the settings table (kind: 'supplier' | 'po' | 'spay'), so no database change is needed.
// Payment screenshots are photos linked with {spay: paymentId}.
import { ME, ST, canEdit, isAdmin } from './session.js';
import { D, by, put } from './store.js';
import { money, today } from './utils.js';

const SUPPLIER_PRESET=[
  {name:'Inspire',category:'Furniture'},{name:'Shahil Wood',category:'Wood / plywood'},{name:'Zain Furniture',category:'Furniture'},
  {name:'Famous Furniture',contact:'Sashi',category:'Furniture'},{name:'Jafarka Adavanad',category:'Furniture'},{name:'Loyal Furnitures',category:'Furniture'},
  {name:'Safa Furniture',category:'Furniture'},{name:'Elite Furniture',category:'Furniture'},{name:'Yellora Furniture',category:'Furniture'},
  {name:'Topsleep',category:'Mattress'},{name:'Comforter',category:'Mattress'}];
const PO_ST=['Placed','Confirmed','In production','Ready','Received','Cancelled'];
const PAY_MODES=['UPI','Bank transfer','Cash','Cheque','Card'];
const poCls=s=>({Placed:'blue',Confirmed:'blue','In production':'amber',Ready:'violet',Received:'teal',Cancelled:''}[s]||'');

const SUPS=()=>D.settings.filter(x=>x.kind==='supplier'&&!x.archived).sort((a,b)=>a.name.localeCompare(b.name));
const POS=()=>D.settings.filter(x=>x.kind==='po').sort((a,b)=>(b.t||0)-(a.t||0));
const PAYS=()=>D.settings.filter(x=>x.kind==='spay').sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.t||0)-(a.t||0));
const supName=id=>(by('settings',id)||{}).name||'—';
// Edit rights: orders team (Customer relations, sales) or Accounts & Finance.
const canSup=()=>isAdmin()||canEdit('orders');

const poPaid=po=>PAYS().filter(p=>p.po===po.id).reduce((s,p)=>s+(+p.amt||0),0);
function ledger(sid){
  const s=by('settings',sid)||{};const pos=POS().filter(p=>p.sup===sid&&p.status!=='Cancelled');const pays=PAYS().filter(p=>p.sup===sid);
  const ordered=pos.reduce((a,p)=>a+(+p.amount||0),0),paid=pays.reduce((a,p)=>a+(+p.amt||0),0);
  return {opening:+s.opening||0,ordered,paid,bal:(+s.opening||0)+ordered-paid,open:pos.filter(p=>p.status!=='Received').length,
    late:pos.filter(p=>p.status!=='Received'&&p.expected&&p.expected<today()).length}}
const nextPoNo=()=>'PO-'+(1001+POS().length);

// Automatic note on the supplier, and on the customer order when the PO is linked to one.
async function autoNote(sup,text,po){
  const s=by('settings',sup);if(s){s.log=[{t:Date.now(),by:ST.me,text}].concat(s.log||[]).slice(0,200);await put('settings',s)}
  const o=po&&po.order&&by('orders',po.order);
  if(o)await put('notes',{lead:o.lead||'',order:o.id,kind:'order',text,auto:true,t:Date.now(),by:ST.me})}
const payText=(p)=>`Paid ${money(p.amt)} to ${supName(p.sup)} by ${p.mode}${p.ref?' (ref '+p.ref+')':''}${p.po?' for '+((by('settings',p.po)||{}).no||''):''}`;

export { SUPPLIER_PRESET, PO_ST, PAY_MODES, poCls, SUPS, POS, PAYS, supName, canSup, poPaid, ledger, nextPoNo, autoNote, payText };
