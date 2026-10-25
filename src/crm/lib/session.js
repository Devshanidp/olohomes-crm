// session & permissions
import { D, by, put } from './store.js';
import { lsGet, today } from './utils.js';

const ST={view:lsGet('olo_view','dashboard'),me:null,busy:false,q:'',fSrc:'',fOwner:'',fStage:'',cat:'',tab:{},calDay:today(),calMonth:today().slice(0,7),period:'month',store:false};
const ME=()=>by('team',ST.me);
const isAdmin=()=>ME()&&ME().role==='admin';
const isMgr=()=>ME()&&(ME().role==='admin'||ME().role==='manager');
const company=()=>CFG().company||'Olohomes';
const CFGDEF={id:'main',company:'Olohomes',rules:{newLead:true,quote:true,stale:true,won:true,delivered:true,missed:true},channels:{},target:1500000};
const CFG=()=>Object.assign({},CFGDEF,by('settings','main')||{});
async function saveCfg(patch){const c=Object.assign({},CFG(),patch);await put('settings',c)}
const myLeads=()=>isMgr()?D.leads:D.leads.filter(l=>l.owner===ST.me);
const myOrders=()=>isMgr()?D.orders:D.orders.filter(o=>o.owner===ST.me);
const myTasks=()=>isMgr()?D.tasks:D.tasks.filter(t=>t.owner===ST.me);
const myMeets=()=>isMgr()?D.meetings:D.meetings.filter(t=>t.owner===ST.me);
const userName=id=>(by('team',id)||{}).name||'Unassigned';

export { ST, ME, isAdmin, isMgr, company, CFGDEF, CFG, saveCfg, myLeads, myOrders, myTasks, myMeets, userName };
