// Date popups (not reminders): when something reaches its date, the right person gets one popup a day.
// - lead owner: lead past its stage timeline
// - order owner + Customer relations: order work stage past its timeline
// - PO responsible person + Customer relations: supplier delivery date reached / passed
// - Accounts & Finance + PO responsible: supplier payment date reached with a balance left
// The owner can switch these popups off in Automations → Autopilot.
import { AP, autoOn } from './autopilot.js';
import { roleIdsOf } from './roles.js';
import { ME, ST } from './session.js';
import { D } from './store.js';
import { leadTL, orderTL } from './timeline.js';
import { POS, poPaid, supName } from './suppliers.js';
import { beep } from './alarms.js';
import { BOARD, boardPeople } from './dailyBoard.js';
import { esc, fdate, ico, lsGet, lsSet, money, today } from './utils.js';

function dueItems(){
  const me=ME();if(!me)return [];const rs=roleIdsOf(me);const crm=rs.includes('crm'),acc=rs.includes('accounts');const t=today();const out=[];
  const late=s=>s.late?`${-s.left} day${s.left===-1?'':'s'} late`:'due today';
  if(AP().timeline!==false){
    D.leads.forEach(l=>{if(l.owner!==me.id)return;const s=leadTL(l);if(s&&(s.late||s.left===0))out.push({k:'l'+l.id+l.stage,act:'lead',id:l.id,txt:`${l.name}: ${l.stage} ${late(s)}`})});
    D.orders.forEach(o=>{if(o.owner!==me.id&&!crm)return;const s=orderTL(o);if(s&&(s.late||s.left===0))out.push({k:'o'+o.id+o.status,act:'order',id:o.id,txt:`Order ${o.no}: ${o.status} ${late(s)}`})});}
  POS().forEach(p=>{if(['Received','Cancelled'].includes(p.status))return;const mine=p.owner===me.id||crm;
    if(mine&&p.expected&&p.expected<=t)out.push({k:'p'+p.id+p.expected,act:'po',id:p.id,txt:`${p.no} from ${supName(p.sup)}: delivery ${p.expected<t?'late since '+fdate(p.expected):'due today'}`});
    const bal=(+p.amount||0)-poPaid(p);
    if((acc||p.owner===me.id)&&p.payDue&&p.payDue<=t&&bal>0)out.push({k:'pp'+p.id+p.payDue,act:'po',id:p.id,txt:`Pay ${money(bal)} to ${supName(p.sup)} (${p.no})`})});
  try{const b=BOARD();const [h,m]=b.reportBy.split(':').map(Number);const n=new Date();const tw=n.getHours()*60+n.getMinutes();
    const onBoard=boardPeople().some(x=>x.id===me.id);
    if(onBoard&&tw>=h*60+m-30&&!D.settings.find(r=>r.kind==='dreport'&&r.person===me.id&&r.date===t))out.push({k:'rep'+t,act:'dReport',id:'',txt:`Submit your daily report before ${b.reportBy}`})}catch(e){}
  return out}
function dueCheck(){
  if(!ME()||!autoOn()||AP().alerts===false||document.querySelector('.alarm.due'))return;
  const key='olo_due_'+today()+'_'+ST.me;const seen=JSON.parse(lsGet(key,'[]'));
  const items=dueItems().filter(x=>!seen.includes(x.k));if(!items.length)return;
  lsSet(key,JSON.stringify(seen.concat(items.map(x=>x.k)).slice(-500)));
  const d=document.createElement('div');d.className='alarm due';
  d.innerHTML=`${ico('bell')}<div style="flex:1;min-width:0"><b>${items.length} item${items.length>1?'s':''} reached ${items.length>1?'their':'its'} date</b>${items.slice(0,6).map(x=>`<br><a href="#" data-act="${x.act}" data-id="${x.id}"><small>${esc(x.txt)}</small></a>`).join('')}${items.length>6?`<br><small>+${items.length-6} more</small>`:''}</div><button class="btn sm dark" data-act="alarmDone">Dismiss</button>`;
  document.body.appendChild(d);beep()}

export { dueItems, dueCheck };
