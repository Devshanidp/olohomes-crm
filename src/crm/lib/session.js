// session & permissions
import { isAdminT, rolePerm, roleScope } from './roles.js';
import { D, by, put } from './store.js';
import { lsGet, today } from './utils.js';

const ST={view:lsGet('olo_view','dashboard'),me:null,busy:false,q:'',fSrc:'',fOwner:'',fStage:'',cat:'',tab:{},calDay:today(),calMonth:today().slice(0,7),period:'month',store:false};
const ME=()=>by('team',ST.me);
const isAdmin=()=>isAdminT(ME());
// Owner: the person marked as owner; if nobody is marked yet, the first admin account. Only the owner edits roles.
const ownerId=()=>{const o=D.team.find(t=>t.owner);if(o)return o.id;const a=D.team.filter(isAdminT).sort((x,y)=>(x.created||0)-(y.created||0))[0];return a&&a.id};
const isOwner=()=>!!ME()&&ownerId()===ST.me;
// Access level for an area: saved per person, else the usual access for their role. Admins can do everything.
const permOf=(t,a)=>{if(!t)return 'none';if(isAdminT(t))return 'edit';return (t.perms&&t.perms[a])||rolePerm(t,a)};
const scopeOf=t=>!t?'own':isAdminT(t)?'all':(t.scope||roleScope(t));
const perm=a=>permOf(ME(),a);
const canSee=a=>perm(a)!=='none';
const canEdit=a=>perm(a)==='edit';
// isMgr = sees the whole team's records (and can assign work to others).
const isMgr=()=>scopeOf(ME())==='all';
const company=()=>CFG().company||'OLO HOMES';
const CFGDEF={id:'main',company:'OLO HOMES',rules:{newLead:true,quote:true,stale:true,won:true,delivered:true,missed:true},channels:{},target:1500000};
const CFG=()=>Object.assign({},CFGDEF,by('settings','main')||{});
async function saveCfg(patch){const c=Object.assign({},CFG(),patch);await put('settings',c)}
const myLeads=()=>isMgr()?D.leads:D.leads.filter(l=>l.owner===ST.me);
const myOrders=()=>isMgr()?D.orders:D.orders.filter(o=>o.owner===ST.me);
const myTasks=()=>isMgr()?D.tasks:D.tasks.filter(t=>t.owner===ST.me);
const myMeets=()=>isMgr()?D.meetings:D.meetings.filter(t=>t.owner===ST.me);
const userName=id=>(by('team',id)||{}).name||'Unassigned';

export { ST, ME, isAdmin, isOwner, ownerId, isMgr, permOf, scopeOf, perm, canSee, canEdit, company, CFGDEF, CFG, saveCfg, myLeads, myOrders, myTasks, myMeets, userName };
