// Daily group update: the team's sales scoreboard message for the WhatsApp group, built from CRM orders.
// Goal per person = their monthly target (Admin → Team, or Scoreboard → Goals). Team goal, target end date
// and the daily rule are editable (Scoreboard → Daily group update → Board settings).
import { company } from './session.js';
import { roleIdsOf } from './roles.js';
import { D, by } from './store.js';
import { pad, today, ymd } from './utils.js';

const inr=n=>'₹'+Math.round(+n||0).toLocaleString('en-IN');
const BDEF={rule:'All members - Submit your daily report before *8:00 PM*',reportBy:'20:00',end:''};
const BOARD=()=>{const b=Object.assign({},BDEF,(by('settings','main')||{}).board||{});
  if(!b.end){const [y,m]=today().split('-').map(Number);b.end=today().slice(0,8)+pad(new Date(y,m,0).getDate())}return b};
// People on the board: active, with a monthly target, sales-side roles (or anyone with a target if none match).
function boardPeople(){
  const act=D.team.filter(t=>t.active!==false&&+t.target>0);
  const sales=act.filter(t=>roleIdsOf(t).some(r=>['sales_lead','sales','telesales','crm'].includes(r))&&!t.offBoard);
  return (sales.length?sales:act).sort((a,b)=>(+b.target||0)-(+a.target||0))}
const dmy=d=>d.split('-').reverse().join('-');
function boardData(day){
  day=day||today();const mk=day.slice(0,7);const b=BOARD();
  const ords=D.orders.filter(o=>o.status!=='Cancelled');const on=(o,f)=>{const d=ymd(new Date(o.created||0));return f(d)};
  const ppl=boardPeople().map(t=>{
    const mine=ords.filter(o=>o.owner===t.id);
    const todayO=mine.filter(o=>on(o,d=>d===day));const ach=mine.filter(o=>on(o,d=>d.slice(0,7)===mk&&d<=day)).reduce((s,o)=>s+(+o.total||0),0);
    const items=todayO.map(o=>(o.items||[]).map(i=>(i.qty>1?i.qty+' ':'')+i.name).join(' + ')).filter(Boolean);
    return {t,goal:+t.target||0,today:todayO.length,todayAmt:todayO.reduce((s,o)=>s+(+o.total||0),0),items,ach,
      tl:roleIdsOf(t).includes('sales_lead'),report:D.settings.find(r=>r.kind==='dreport'&&r.person===t.id&&r.date===day)}});
  const goal=+b.teamGoal||ppl.reduce((s,p)=>s+p.goal,0);
  const ach=ppl.reduce((s,p)=>s+p.ach,0),todayAmt=ppl.reduce((s,p)=>s+p.todayAmt,0);
  const left=Math.max(0,Math.round((new Date(b.end+'T00:00')-new Date(day+'T00:00'))/864e5));
  return {day,b,ppl,goal,ach,todayAmt,left,bal:Math.max(0,goal-ach)}}
const pct=(a,g)=>g?(a/g*100).toFixed(1).replace(/\.0$/,''):'0';
function boardText(day){
  const x=boardData(day);
  const lines=[`🏡 *${company()} - Daily Sales Scoreboard*`,`📅 *Date: ${dmy(x.day)}*`,'',
    `🎯 *Team Goal: ${inr(x.goal)}*`,`💰 *Total Achieved: ${inr(x.ach)} / ${inr(x.goal)} (${pct(x.ach,x.goal)}%)*`,`💰 *Today's Business: ${inr(x.todayAmt)}*`,
    `⏳ *Remaining: ${x.left} Days | Balance: ${inr(x.bal)}*`,'','━━━━━━━━━━━━━━━','👤 *Individual Performance*',''];
  x.ppl.forEach((p,i)=>{lines.push(`*${i+1}. ${p.t.name}${p.tl?' (TL)':''} - Goal: ${inr(p.goal)}*`,
    ` - Today: ${p.today} Sale${p.today===1?'':'s'}${p.items.length?' - '+p.items.join(', ')+' '+'✅'.repeat(Math.min(p.today,5)):''}`,
    ` - Achieved: ${inr(p.ach)} / ${inr(p.goal)} (${pct(p.ach,p.goal)}%)`,` - Balance: ${inr(Math.max(0,p.goal-p.ach))}`,'')});
  lines.push('━━━━━━━━━━━━━━━','📌 *Daily Rule:*',x.b.rule,'','',`🔥 _${x.left} days left - Let's close ${x.goal>=100000?'₹'+(x.goal/100000).toFixed(x.goal%100000?1:0)+' Lakh':inr(x.goal)} together!_`);
  return lines.join('\n')}

export { BOARD, boardPeople, boardData, boardText, inr };
