// Basic HR: attendance (check in / check out) and leave requests.
// Stored in the settings table: kind 'att' (one per person per day, id att:<person>:<date>) and kind 'leave'.
import { ME, ST, isAdmin } from './session.js';
import { roleIdsOf } from './roles.js';
import { D, by } from './store.js';
import { pad, today } from './utils.js';

const HRDEF={start:'10:00',grace:15,end:'19:00',offDay:0};   // offDay: 0 = Sunday
const HR=()=>Object.assign({},HRDEF,(by('settings','main')||{}).hr||{});
const LEAVE_TYPES=['Casual leave','Sick leave','Half day','Work from site','Other'];
const attId=(pid,d)=>'att:'+pid+':'+d;
const attOf=(pid,d)=>by('settings',attId(pid,d||today()));
const ATT=()=>D.settings.filter(x=>x.kind==='att');
const LEAVES=()=>D.settings.filter(x=>x.kind==='leave').sort((a,b)=>(b.t||0)-(a.t||0));
// HR manager: admins and managers approve leave and see everyone's attendance.
const isHR=()=>isAdmin()||roleIdsOf(ME()).includes('manager');
const hm=ms=>{const d=new Date(ms);return pad(d.getHours())+':'+pad(d.getMinutes())};
const lateMin=a=>{if(!a||!a.in)return 0;const [h,m]=HR().start.split(':').map(Number);const d=new Date(a.in);return Math.max(0,d.getHours()*60+d.getMinutes()-(h*60+m)-(+HR().grace||0))};
const hours=a=>a&&a.in?Math.max(0,((a.out||(a.date===today()?Date.now():a.in))-a.in)/36e5):0;
const onLeave=(pid,d)=>LEAVES().find(l=>l.by===pid&&l.status==='Approved'&&l.from<=d&&l.to>=d);
// Month summary for one person: present days, late days, hours, leave days.
function monthSum(pid,mk){
  const as=ATT().filter(a=>a.person===pid&&(a.date||'').slice(0,7)===mk);
  const lv=LEAVES().filter(l=>l.by===pid&&l.status==='Approved'&&(l.from.slice(0,7)===mk||l.to.slice(0,7)===mk));
  let ld=0;lv.forEach(l=>{for(let d=new Date(l.from+'T00:00');d<=new Date(l.to+'T00:00');d.setDate(d.getDate()+1)){const s=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());if(s.slice(0,7)===mk)ld+=l.type==='Half day'?.5:1}});
  return {present:as.length,late:as.filter(a=>lateMin(a)>0).length,hours:as.reduce((s,a)=>s+hours(a),0),leave:ld}}

export { HRDEF, HR, LEAVE_TYPES, attId, attOf, ATT, LEAVES, isHR, hm, lateMin, hours, onLeave, monthSum };
