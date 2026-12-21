// session & permissions
import { BRAND } from './brand.js';
import { D, by, put } from './store.js';
import { lsGet, today } from './utils.js';
import { deptAccess } from './constants.js';

const ST={view:lsGet('olo_view','dashboard'),me:null,busy:false,q:'',fSrc:'',fOwner:'',fStage:'',cat:'',tab:{},calDay:today(),calMonth:today().slice(0,7),period:'month',store:false};
const ME=()=>by('team',ST.me);
const isAdmin=()=>ME()&&ME().role==='admin';
const isMgr=()=>ME()&&(ME().role==='admin'||ME().role==='manager');
// Access level for an area: 'none' | 'view' | 'edit'. Admins can do everything.
// People saved before access settings existed keep their old access (sales: catalog view only, no reports/automations).
function accessOf(t,area){
  if(!t)return 'none';if(t.role==='admin')return 'edit';
  if(t.access&&t.access[area])return t.access[area];
  if(t.dept)return deptAccess(t.dept)[area]||'none';
  if(t.role==='manager')return 'edit';
  return area==='reports'||area==='automations'?'none':area==='catalog'?'view':'edit'}
const canView=area=>accessOf(ME(),area)!=='none';
const canEdit=area=>accessOf(ME(),area)==='edit';
const company=()=>CFG().company||BRAND.name;
// Social links default to the Olo Homes Linktree details (brand.js); a link saved in Social channels wins.
const CFGDEF={id:'main',company:BRAND.name,rules:{newLead:true,quote:true,stale:true,won:true,delivered:true,missed:true},
  channels:{whatsapp:BRAND.wa,instagram:BRAND.instagram,facebook:BRAND.facebook,youtube:BRAND.youtube,threads:BRAND.threads,wachannel:BRAND.waChannel,google:BRAND.review,website:BRAND.links},target:1500000};
const CFG=()=>{const s=by('settings','main')||{};return Object.assign({},CFGDEF,s,{channels:Object.assign({},CFGDEF.channels,s.channels||{})})};
async function saveCfg(patch){const c=Object.assign({},CFG(),patch);await put('settings',c)}
const myLeads=()=>isMgr()?D.leads:D.leads.filter(l=>l.owner===ST.me);
const myOrders=()=>isMgr()?D.orders:D.orders.filter(o=>o.owner===ST.me);
const myTasks=()=>isMgr()?D.tasks:D.tasks.filter(t=>t.owner===ST.me);
const myMeets=()=>isMgr()?D.meetings:D.meetings.filter(t=>t.owner===ST.me);
const userName=id=>(by('team',id)||{}).name||'Unassigned';

export { ST, ME, isAdmin, isMgr, accessOf, canView, canEdit, company, CFGDEF, CFG, saveCfg, myLeads, myOrders, myTasks, myMeets, userName };
