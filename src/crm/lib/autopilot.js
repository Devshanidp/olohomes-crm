// Autopilot: runs the CRM's routine work by itself.
// - assigns every new lead (manual, website, import) to the right person, in turn
// - keeps a default timeline for every pipeline stage and order work stage (see timeline.js) and flags what is late
// - automatic reminders are OFF by default: the team sets and edits their own reminders.
//   The owner can switch automatic reminders on in Automations if wanted.
import { D, by } from './store.js';
import { roleIdsOf } from './roles.js';

const APDEF={on:true,assign:true,assignRoles:['telesales','sales'],timeline:true,alerts:true,autoStage:true,reminders:false,payments:true,escalate:true};
const AP=()=>Object.assign({},APDEF,((by('settings','main')||{}).autopilot)||{});
const autoOn=()=>AP().on!==false;
// Automatic reminders only when Autopilot is on AND the owner switched "automatic reminders" on.
const remindersOn=()=>autoOn()&&AP().reminders===true;
const timelineOn=()=>autoOn()&&AP().timeline!==false;

// Who gets the next new lead: active people holding one of the chosen roles, fewest open leads first.
function pickOwner(){
  const ap=AP();const act=D.team.filter(t=>t.active!==false);
  let pool=ap.assign&&autoOn()?act.filter(t=>roleIdsOf(t).some(r=>ap.assignRoles.includes(r))):[];
  if(!pool.length)pool=act.filter(t=>t.role!=='admin');if(!pool.length)pool=act;
  const load=t=>D.leads.filter(l=>l.owner===t.id&&!['Won','Lost'].includes(l.stage)).length;
  const last=t=>Math.max(0,...D.leads.filter(l=>l.owner===t.id).map(l=>l.created||0));
  return pool.slice().sort((a,b)=>load(a)-load(b)||last(a)-last(b))[0]}

export { APDEF, AP, autoOn, remindersOn, timelineOn, pickOwner };
