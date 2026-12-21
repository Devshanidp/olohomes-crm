// Order placing: the WhatsApp message sent to a supplier's chat or group.
// The template is editable in Admin panel → WhatsApp templates. Placeholders:
// {orderNo} {supplier} {customer} {items} {notes} {delivery} {address} {photos} {me} {company}
import { D, by } from './store.js';
import { fdate } from './utils.js';

const SUP_TPL=`*Order {orderNo} – {company}*
To: {supplier}

*Items*
{items}

*Sizes / customisation*
{notes}

Delivery needed by: *{delivery}*
Delivery / site address: {address}
Photos & drawings: {photos}

Please confirm the order, rate and dispatch date.
– {me}, {company}`;
const cfg=()=>by('settings','main')||{};
const supTpl=()=>cfg().supTpl||SUP_TPL;

// Suppliers: saved WhatsApp chats / groups (Admin → WhatsApp templates) + suppliers from Accounts & Finance.
function supplierList(){
  const out=D.settings.filter(x=>x.kind==='supplier'&&!x.archived).sort((a,b)=>a.name.localeCompare(b.name)).map(s=>({id:s.id,name:s.name,wa:s.wa||'',group:s.group||''}));
  (cfg().supChats||[]).forEach(s=>{if(!out.find(x=>x.name.toLowerCase()===s.name.toLowerCase()))out.push({name:s.name,wa:s.wa||'',group:s.group||''})});
  const acc=((by('settings','accounts')||{}).data||{}).suppliers||[];
  acc.forEach(s=>{if(s&&s.name&&!out.find(x=>x.name.toLowerCase()===s.name.toLowerCase()))out.push({name:s.name,wa:s.phone||'',group:''})});
  return out}

function orderMsg(o,supplier,me,company){
  const items=(o.items||[]).map((i,n)=>`${n+1}. ${i.name} – Qty ${i.qty}`).join('\n')||'—';
  const notes=[o.cnote,...D.notes.filter(n=>(n.order===o.id||(o.lead&&n.lead===o.lead&&n.kind==='custom'))&&n.text).map(n=>n.text)].filter(Boolean);
  const voice=D.notes.filter(n=>n.order===o.id&&n.audio).length;
  const ph=D.photos.filter(p=>p.order===o.id).length;
  const v={orderNo:o.no,supplier:supplier||'',customer:(o.customer||'').split(' ')[0],items,
    notes:(notes.map(x=>'• '+x).join('\n')||'As per drawing')+(voice?`\n• ${voice} voice note${voice>1?'s':''} (forwarding separately)`:''),
    delivery:fdate(o.delivery),address:o.addr||'Will share',photos:ph?`${ph} attached`:'none',me,company};
  return supTpl().replace(/\{(\w+)\}/g,(m,k)=>v[k]!=null?String(v[k]):m)}

export { SUP_TPL, supTpl, supplierList, orderMsg };
