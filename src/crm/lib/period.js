// Date range used by the dashboard: today, yesterday, this week, this month or custom
import { ST } from './session.js';
import { addDays, today, ymd } from './utils.js';

const PERIODS=[['today','Today'],['yesterday','Yesterday'],['week','This week'],['month','This month'],['custom','Custom']];
function range(){
  const t=today(),p=ST.dper||'today';
  if(p==='yesterday'){const y=addDays(t,-1);return [y,y]}
  if(p==='week'){const d=new Date(t+'T00:00');const back=(d.getDay()+6)%7;return [addDays(t,-back),t]}  // week starts Monday
  if(p==='month')return [t.slice(0,8)+'01',t];
  if(p==='custom'){const f=ST.dFrom||addDays(t,-6),to=ST.dTo||t;return f<=to?[f,to]:[to,f]}
  return [t,t]}
const inRange=(ms,[f,t])=>{if(!ms)return false;const d=ymd(new Date(ms));return d>=f&&d<=t};
const label=([f,t])=>{const o={day:'numeric',month:'short'};const a=new Date(f+'T00:00').toLocaleDateString('en-IN',o),b=new Date(t+'T00:00').toLocaleDateString('en-IN',o);return f===t?a:a+' – '+b};

export { PERIODS, range, inRange, label };
