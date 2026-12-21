// actions
import { navFor, render } from './render.js';
import { beep, showAlarm } from '../lib/alarms.js';
import { MIN_PW, hashPin, signOut } from '../lib/auth.js';
import { addTask, logAct, onDelivered, staleSweep } from '../lib/automationRules.js';
import { AREAS, CATS, deptAccess } from '../lib/constants.js';
import { csv, saveFile } from '../lib/files.js';
import { addPhotos } from '../lib/images.js';
import { changeStage } from '../lib/leadHelpers.js';
import { clearSample, loadSample } from '../lib/sampleData.js';
import { CFG, CFGDEF, ST, canEdit, company, isAdmin, myLeads, myOrders, saveCfg, userName } from '../lib/session.js';
import { COLS, D, LOCAL, api, by, del, put, upsertLocal } from '../lib/store.js';
import { $, COLORS, copy, digits, esc, fdate, ico, lsSet, money, toast, today, ymd } from '../lib/utils.js';
import { dictate, saveVoice, toggleRec } from '../lib/voice.js';
import { closeM, fv, modal, fld, inp } from '../ui/modal.js';
import { openDeleteUser, openUserForm, permFields } from '../views/admin.js';
import { openDailyReportForm } from '../ui/charts.js';
import { openAlbumForm, openPhoto } from '../views/albums.js';
import { openEnquire, openProduct, openProductForm, sendEnquiry, shareText } from '../views/catalog.js';
import { TEMPLATES, openChannel } from '../views/channels.js';
import { openLead, openLeadForm, saveLead } from '../views/leads.js';
import { openMeetForm } from '../views/meetings.js';
import { calcOrder, openOrder, openOrderForm, paid, saveOrder } from '../views/orders.js';
import { openTaskForm } from '../views/tasks.js';

const ACT={
 go(d){if(ST.busy){$('#ov').hidden=true;$('#ov').innerHTML='';ST.busy=false}ST.view=d.v;ST.q='';ST.album=null;ST.fSrc='';ST.fStage='';ST.fOwner='';lsSet('olo_view',d.v);render()},
 more(){modal(`<h2>Menu<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2><div class="grid g2">${navFor().map(n=>`<button class="btn" data-act="go" data-v="${n[0]}">${ico(n[2])}${n[1]}</button>`).join('')}</div><div class="row" style="margin-top:14px"><button class="btn" data-act="theme">${ico('moon')}Theme</button><button class="btn red" data-act="logout">${ico('out')}Log out</button></div>`)},
 theme(){const r=document.documentElement;const cur=r.getAttribute('data-theme');const dark=cur?cur==='dark':matchMedia('(prefers-color-scheme:dark)').matches;const n=dark?'light':'dark';r.setAttribute('data-theme',n);lsSet('olo_theme',n)},
 logout(){if(ST.busy){$('#ov').hidden=true;$('#ov').innerHTML='';ST.busy=false}ST.me=null;lsSet('olo_me','');signOut().then(render)},
 closeM(){closeM()},
 loadSample(){loadSample()},clearSample(){clearSample()},
 newLead(d,b){openLeadForm();if(d.src){const s=$('#ov [name=source]');if(s)s.value=d.src}},
 editLead(d){openLeadForm(d.id)},saveLead(d){saveLead(d.id)},
 lead(d){openLead(d.id)},
 delLead(d){modal(`<h2>Delete this lead?</h2><p>The lead and its notes will be removed. Orders stay.</p><div class="row"><button class="btn red" data-act="delLeadYes" data-id="${d.id}">Delete lead</button><button class="btn" data-act="lead" data-id="${d.id}">Keep</button></div>`)},
 async delLeadYes(d){for(const n of D.notes.filter(n=>n.lead===d.id))await del('notes',n.id);await del('leads',d.id);closeM();toast('Lead deleted')},
 copyPhone(d){copy(d.v)},
 async stageTo(d){await changeStage(d.id,d.s);if(!$('#ov').hidden&&ST.busy&&!document.querySelector('#f_customer'))openLead(d.id)},
 async setFollow(d){const at=$('#fu_at').value;if(!at)return;const l=by('leads',d.id);l.next=at.slice(0,10);logAct(l,'Follow-up set for '+fdate(at),'follow');await put('leads',l);await addTask({title:'Follow up with '+l.name,at,lead:l.id,owner:l.owner});openLead(d.id);toast('Reminder set')},
 async addNote(d){const t=$('#nt').value.trim();if(!t){toast('Type a note first','err');return}await put('notes',{lead:d.id,kind:$('#nk').value,text:t,t:Date.now(),by:ST.me});const l=by('leads',d.id);logAct(l,'Note added','note');await put('leads',l);openLead(d.id)},
 rec(d,b){toggleRec(d.id,$('#nk').value,b)},
 dictate(){dictate($('#nt'))},
 async delNote(d){await del('notes',d.id);openLead(d.lead)},
 newMeeting(d){openMeetForm(null,d.lead)},editMeet(d){openMeetForm(d.id)},
 async saveMeet(d){const v=fv();if(!v.title.trim()||!v.date){toast('Add a title and date','err');return}const m=d.id?by('meetings',d.id):{status:'Planned'};Object.assign(m,{title:v.title.trim(),type:v.type,lead:v.lead,date:v.date,time:v.time,place:v.place,alarm:v.alarm,owner:v.owner||m.owner||ST.me});await put('meetings',m);if(v.lead){const l=by('leads',v.lead);if(l){logAct(l,'Meeting scheduled: '+m.type+' on '+fdate(m.date)+' '+m.time,'meet');await put('leads',l)}}ST.calDay=m.date;ST.calMonth=m.date.slice(0,7);closeM();toast('Meeting saved')},
 async meetDone(d){const m=by('meetings',d.id);m.status='Done';await put('meetings',m);if(m.lead){const l=by('leads',m.lead);if(l){logAct(l,'Meeting done: '+m.title,'meet');await put('leads',l)}}toast('Marked done')},
 async delMeet(d){await del('meetings',d.id)},
 calDay(d){ST.calDay=d.d;ST.calMonth=d.d.slice(0,7);render()},
 calNav(d){const [y,m]=ST.calMonth.split('-').map(Number);const n=new Date(y,m-1+(+d.n),1);ST.calMonth=ymd(n).slice(0,7);render()},
 newTask(){openTaskForm()},
 async saveTask(){const v=fv();if(!v.title.trim()){toast('Say what needs doing','err');return}await addTask({title:v.title.trim(),at:v.at,lead:v.lead,alarm:v.alarm,owner:v.owner||ST.me});closeM();toast('Reminder saved')},
 async taskDone(d){const t=by('tasks',d.id);t.done=true;t.doneAt=Date.now();await put('tasks',t);if(t.lead){const l=by('leads',t.lead);if(l){logAct(l,'Done: '+t.title,'task');await put('leads',l)}}},
 async taskUndo(d){const t=by('tasks',d.id);t.done=false;await put('tasks',t)},
 async toggleAlarm(d){const t=by('tasks',d.id);t.alarm=!t.alarm;await put('tasks',t)},
 async delTask(d){await del('tasks',d.id)},
 clearNudges(){const n=D.tasks.filter(t=>t.stale&&!t.done).length;modal(`<h2>Close ${n} old nudges?<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2><p>All open automatic "No activity for 3 days" reminders for the whole team are marked done. Nothing is deleted: they stay under Completed. Tomorrow each person gets up to 10 fresh nudges for their warmest quiet leads.</p><div class="row"><button class="btn pri" data-act="clearNudgesYes">Close ${n} nudges</button><button class="btn" data-act="closeM">Cancel</button></div>`)},
 async clearNudgesYes(){closeM();const ts=D.tasks.filter(t=>t.stale&&!t.done);toast('Closing '+ts.length+' nudges…');let n=0;for(const t of ts){t.done=true;t.doneAt=Date.now();t.bulkClosed=true;await put('tasks',t);n++}toast(n+' nudges closed');render()},
 testAlarm(){beep();showAlarm({title:'Test alarm',sub:'Reminders and meetings look like this'})},
 alarmDone(d,b){b.closest('.alarm').remove()},
 tab(d){ST.tab[d.k]=d.v;render()},
 cat(d){ST.cat=d.v;render()},
 period(d){ST.period=d.v;render()},
 toggleStore(){ST.store=!ST.store;render()},
 product(d){openProduct(d.id)},newProduct(){openProductForm()},editProduct(d){openProductForm(d.id)},enquire(d){openEnquire(d.id)},sendEnquiry(d){sendEnquiry(d.id)},
 thumb(d,b){$('#heroimg').src=b.src;b.parentNode.querySelectorAll('img').forEach(i=>i.classList.toggle('on',i===b))},
 copyText(d){copy(shareText(by('products',d.id)))},
 shareCatalog(){const t=`*${company()} – Catalogue*\n`+CATS.map(c=>{const ps=D.products.filter(p=>p.category===c);return ps.length?`\n*${c}*\n`+ps.map(p=>`• ${p.name} – ${money(p.price)}`).join('\n'):''}).join('')+'\n\nAll pieces can be customised. Message us to visit the showroom.';modal(`<h2>Share catalogue<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2><textarea class="search" rows="12" id="cattext">${esc(t)}</textarea><div class="row" style="margin-top:10px"><button class="btn pri" data-act="copyCat">${ico('link')}Copy</button><a class="btn wa" href="https://wa.me/?text=${encodeURIComponent(t)}" target="_blank" rel="noopener">${ico('msg')}Send on WhatsApp</a></div>`)},
 copyCat(){copy($('#cattext').value)},
 async saveProduct(d){const v=fv();if(!v.name.trim()){toast('Add the product name','err');return}const ex=by('products',d.pid);const p=Object.assign(ex||{id:d.pid},{name:v.name.trim(),category:v.category,price:+v.price||0,mrp:+v.mrp||0,stock:+v.stock||0,material:v.material,dims:v.dims,colors:v.colors,lead:v.lead,desc:v.desc});if(!ex){p.art=({Sofas:'sofa',Beds:'bed',Dining:'dining',Wardrobes:'wardrobe',Chairs:'chair',Tables:'table',Storage:'shelf'})[p.category]||'decor';p.color='#8b5e3c'}const files=[...($('#pfiles').files||[])];await put('products',p);if(files.length){toast('Uploading photos…');await addPhotos(files,{ref:'p'+p.id})}closeM();toast('Product saved')},
 async delProduct(d){for(const x of D.photos.filter(x=>x.ref==='p'+d.id))await del('photos',x.id);await del('products',d.id);closeM()},
 async delPhoto(d){await del('photos',d.id);if(d.back==='album'){closeM()}else{const pid=d.back.slice(1);openProductForm(pid)}},
 album(d){ST.album=d.id;render()},albumBack(){ST.album=null;render()},newAlbum(){openAlbumForm()},
 async saveAlbum(){const v=fv();if(!v.name.trim())return;const a=await put('albums',{name:v.name.trim(),desc:v.desc,created:Date.now(),art:'decor',color:COLORS[D.albums.length%COLORS.length]});ST.album=a.id;closeM()},
 async delAlbum(d){for(const x of D.photos.filter(x=>x.album===d.id))await del('photos',x.id);await del('albums',d.id);ST.album=null;render()},
 photo(d){openPhoto(d.id)},
 async saveCaption(d){const x=by('photos',d.id);x.caption=fv().caption;await put('photos',x);closeM()},
 order(d){openOrder(d.id)},
 newOrder(d){openOrderForm(null,d.lead)},editOrder(d){openOrderForm(d.id)},saveOrder(d){saveOrder(d.id)},
 async delOrder(d){await del('orders',d.id);closeM()},
 async orderStatus(d){const o=by('orders',d.id);if(o.status===d.s)return;o.status=d.s;await put('orders',o);if(o.lead){const l=by('leads',o.lead);if(l){logAct(l,'Order '+o.no+': '+d.s,'order');await put('leads',l)}}if(d.s==='Delivered')await onDelivered(o);openOrder(d.id)},
 async addPay(d){const a=+$('#payamt').value;if(!(a>0)){toast('Enter the amount received','err');return}const o=by('orders',d.id);o.pays=(o.pays||[]).concat([{amt:a,t:Date.now(),by:ST.me,mode:'Payment'}]);await put('orders',o);openOrder(d.id);toast('Payment added')},
 exportLeads(){saveFile('olohomes-leads-'+today()+'.csv',csv([['Name','Phone','Source','City','Interest','Budget','Stage','Owner','Next follow-up']].concat(myLeads().map(l=>[l.name,l.phone,l.source,l.city,l.interest,l.budget,l.stage,userName(l.owner),l.next]))))},
 exportOrders(){saveFile('olohomes-orders-'+today()+'.csv',csv([['Order','Customer','Status','Total','Paid','Balance','Delivery','Owner']].concat(myOrders().map(o=>[o.no,o.customer,o.status,o.total,paid(o),o.total-paid(o),o.delivery,userName(o.owner)]))))},
 editChannel(d){openChannel(d.k)},
 async saveChannel(d){const c=Object.assign({},CFG().channels||{});c[d.k]=fv().val.trim();await saveCfg({channels:c});closeM()},
 copyTpl(d){copy(TEMPLATES[+d.i][1])},
 async rule(d){const r=Object.assign({},CFG().rules);r[d.k]=r[d.k]===false;await saveCfg({rules:r})},
 async runSweep(){lsSet('olo_sweep_'+today(),'');await staleSweep();toast('Check complete')},
 newUser(){openUserForm()},editUser(d){openUserForm(d.id)},
 async toggleUser(d){if(d.id===ST.me){toast('You cannot deactivate yourself','err');return}const t=by('team',d.id);t.active=t.active===false;await put('team',t)},
 async saveUser(d,btn){const v=fv();const mob=digits(v.mobile).slice(-10);if(!v.name.trim()||mob.length<10){toast('Add a name and 10-digit mobile','err');return}
  if(!v.dept){toast('Choose a department','err');return}
  if(D.team.find(t=>t.mobile===mob&&t.id!==d.id)){toast('That mobile number is already used','err');return}
  const old=d.id?by('team',d.id):null;
  if(!old&&!v.pin){toast('Set a login password','err');return}
  if(v.pin&&v.pin.length<MIN_PW){toast(`Password must be at least ${MIN_PW} characters`,'err');return}
  const active=v.status!=='inactive';
  if(d.id===ST.me&&(!active||v.role!=='admin')){toast('You cannot remove your own admin access or deactivate yourself','err');return}
  if(LOCAL&&old&&old.mobile!==mob&&!v.pin){toast('Set a new password when changing the mobile number','err');return}
  const access={};AREAS.forEach(a=>access[a[0]]=v['perm_'+a[0]]||'none');
  const rec={name:v.name.trim(),mobile:mob,dept:v.dept,title:v.title.trim(),role:v.role,active,access,target:+v.target||0};
  if(LOCAL){const t=old||{created:Date.now()};Object.assign(t,rec);if(v.pin)t.pin=await hashPin(v.pin,mob);await put('team',t);closeM();toast('Saved');return}
  if(btn)btn.disabled=true;
  try{const r=await api('/api/team',{action:'save',id:d.id||null,record:rec,password:v.pin||''});upsertLocal('team',r.record);closeM();toast('Saved')}
  catch(e){toast(e.message,'err');if(btn)btn.disabled=false}},
 resetPerms(){const dep=($('#userform [name=dept]')||{}).value;if(!dep){toast('Choose a department first','err');return}$('#permbox').innerHTML=permFields(deptAccess(dep));toast('Access reset to department defaults')},
 delUser(d){if(d.id===ST.me){toast('You cannot delete yourself','err');return}openDeleteUser(d.id)},
 async delUserYes(d,btn){const t=by('team',d.id);if(!t)return;
  if(t.role==='admin'&&!D.team.some(x=>x.id!==t.id&&x.role==='admin'&&x.active!==false)){toast('Keep at least one active admin','err');return}
  const to=($('#du_to')||{}).value||ST.me;if(btn)btn.disabled=true;
  try{
    for(const c of ['leads','orders','tasks','meetings'])for(const x of D[c].filter(x=>x.owner===t.id)){x.owner=to;await put(c,x)}
    if(LOCAL)await del('team',t.id);else{await api('/api/team',{action:'delete',id:t.id});D.team=D.team.filter(x=>x.id!==t.id)}
    closeM();toast(t.name+' deleted')}
  catch(e){toast(e.message,'err');if(btn)btn.disabled=false}},
 openDailyReport(d){openDailyReportForm(d.id||'',{modal,fld,inp})},
 async saveDailyReport(d){const v=fv();if(!v.drdate){toast('Pick a date','err');return}
  const me=ST.me;const id=d.id||(D.dailyreports.find(r=>r.member===me&&r.date===v.drdate)||{}).id;
  await put('dailyreports',Object.assign(id?by('dailyreports',id)||{}:{created:Date.now()},{id:id||undefined,date:v.drdate,member:me,summary:v.summary.trim(),leadsCount:+v.leadsCount||0,meetsCount:+v.meetsCount||0,ordersCount:+v.ordersCount||0,challenges:v.challenges.trim(),plan:v.plan.trim()}));
  closeM();toast('Daily report saved')},
 async delDailyReport(d){await del('dailyreports',d.id);toast('Report deleted')},
 clearDrFilters(){ST.drMember='';ST.drFrom='';ST.drTo='';render()},
 async saveCompany(){await saveCfg({company:$('#co_name').value.trim()||'Olohomes',target:+$('#co_target').value||CFGDEF.target});toast('Saved');render()},
 async backup(){const data={};COLS.forEach(c=>data[c]=D[c]);const ok=await saveFile('olohomes-backup-'+today()+'.json',JSON.stringify({app:'olohomes-crm',v:1,at:Date.now(),data}));if(ok)await saveCfg({lastBackup:Date.now()})},
 async doRestore(){const j=window.__restore;if(!j)return;ST.busy=true;let n=0;for(const c of COLS){for(const x of (j.data[c]||[])){if(x&&x.id){await put(c,x);n++}}}window.__restore=null;ST.busy=false;closeM();toast(n+' records restored')}
};
// Actions that change data, by access area. People with "View only" or "No access" are stopped here.
const WRITE_AREA={newLead:'leads',editLead:'leads',saveLead:'leads',delLead:'leads',delLeadYes:'leads',stageTo:'leads',setFollow:'leads',addNote:'leads',rec:'leads',delNote:'leads',
 newMeeting:'meetings',editMeet:'meetings',saveMeet:'meetings',meetDone:'meetings',delMeet:'meetings',
 newTask:'tasks',saveTask:'tasks',taskDone:'tasks',taskUndo:'tasks',toggleAlarm:'tasks',delTask:'tasks',clearNudges:'tasks',clearNudgesYes:'tasks',
 newProduct:'catalog',editProduct:'catalog',saveProduct:'catalog',delProduct:'catalog',
 newAlbum:'albums',saveAlbum:'albums',delAlbum:'albums',saveCaption:'albums',
 newOrder:'orders',editOrder:'orders',saveOrder:'orders',delOrder:'orders',orderStatus:'orders',addPay:'orders',
 editChannel:'channels',saveChannel:'channels',rule:'automations',runSweep:'automations',
 saveDailyReport:'reports',delDailyReport:'reports'};
const ADMIN_ONLY=['newUser','editUser','saveUser','toggleUser','delUser','delUserYes','resetPerms','saveCompany','backup','doRestore','loadSample','clearSample'];
function allowed(act,d){
  if(ADMIN_ONLY.includes(act)&&!isAdmin()){toast('Only admins can do this','err');return false}
  const area=act==='delPhoto'?(d.back==='album'?'albums':'catalog'):WRITE_AREA[act];
  if(area&&!canEdit(area)){toast('You have view-only access here','err');return false}
  return true}
document.addEventListener('click',e=>{
  const ov=$('#ov');if(e.target===ov){closeM();return}
  const b=e.target.closest('[data-act]');if(!b)return;
  if(b.tagName==='A'&&b.getAttribute('href')==='#')e.preventDefault();
  if(e.target.closest('a[target=_blank]')&&b!==e.target.closest('a[target=_blank]'))return;
  const f=ACT[b.dataset.act];if(f&&allowed(b.dataset.act,b.dataset))f(b.dataset,b,e)});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset&&t.dataset.set){ST[t.dataset.set]=t.value;render();return}
  if(t.closest&&t.closest('#ordform'))calcOrder()});
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.name==='dept'&&t.closest('#userform')&&!t.closest('#userform').dataset.id){$('#permbox').innerHTML=permFields(deptAccess(t.value));return}
  if(t.dataset&&t.dataset.set){ST[t.dataset.set]=t.value;render();return}
  if(t.dataset&&t.dataset.ordp!==undefined){const i=t.dataset.ordp,p=by('products',t.value);const root=$('#ordform');if(p){root.querySelector(`[name=r${i}]`).value=p.price;const q=root.querySelector(`[name=q${i}]`);if(!q.value)q.value=1}calcOrder();return}
  if(t.id==='aud'&&t.files[0]){const ok=await saveVoice(t.dataset.lead,($('#nk')||{}).value||'custom',t.files[0]);if(ok)openLead(t.dataset.lead);return}
  if(t.id==='albfiles'&&t.files.length){if(!canEdit('albums')){toast('You have view-only access here','err');return}toast('Uploading photos…');const n=await addPhotos([...t.files],{album:t.dataset.album});toast(n+' photos added');render();return}
  if(t.id==='restoref'&&t.files[0]){try{const j=JSON.parse(await t.files[0].text());if(j.app!=='olohomes-crm')throw 0;window.__restore=j;const n=COLS.reduce((s,c)=>s+(j.data[c]||[]).length,0);modal(`<h2>Restore backup?</h2><p>${n} records from ${fdate(ymd(new Date(j.at)))} will be added to the CRM. Records with the same ID are overwritten.</p><div class="row"><button class="btn pri" data-act="doRestore">Restore</button><button class="btn" data-act="closeM">Cancel</button></div>`)}catch(err){toast('That is not an Olohomes backup file','err')}}});
/* drag and drop on the pipeline */
document.addEventListener('dragstart',e=>{const c=e.target.closest&&e.target.closest('.lc');if(c){e.dataTransfer.setData('text/plain',c.dataset.id);e.dataTransfer.effectAllowed='move'}});
document.addEventListener('dragover',e=>{const c=e.target.closest&&e.target.closest('.col');if(c){e.preventDefault();document.querySelectorAll('.col.over').forEach(x=>x!==c&&x.classList.remove('over'));c.classList.add('over')}});
document.addEventListener('drop',e=>{const c=e.target.closest&&e.target.closest('.col');document.querySelectorAll('.col.over').forEach(x=>x.classList.remove('over'));if(c){e.preventDefault();const id=e.dataTransfer.getData('text/plain');if(id){if(!canEdit('leads')){toast('You have view-only access here','err');return}changeStage(id,c.dataset.stage)}}});
document.addEventListener('dragend',()=>document.querySelectorAll('.col.over').forEach(x=>x.classList.remove('over')));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#ov').hidden)closeM()});

export { ACT };
