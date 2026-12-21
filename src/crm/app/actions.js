// actions
import { NAV_GROUPS, navFor, render } from './render.js';
import { resetAccounts } from '../lib/accounts.js';
import { blocked } from '../lib/access.js';
import { beep, showAlarm } from '../lib/alarms.js';
import { hashPin } from '../lib/auth.js';
import { addTask, logAct, onDelivered, staleSweep } from '../lib/automationRules.js';
import { AREAS, CATS } from '../lib/constants.js';
import { isAdminT } from '../lib/roles.js';
import { csv, saveFile } from '../lib/files.js';
import { addPhotos } from '../lib/images.js';
import { changeStage } from '../lib/leadHelpers.js';
import { clearSample, loadSample } from '../lib/sampleData.js';
import { CFG, CFGDEF, ST, canEdit, company, myLeads, myOrders, saveCfg, userName } from '../lib/session.js';
import { COLS, D, LOCAL, by, del, put, signOut, teamApi } from '../lib/store.js';
import { $, COLORS, copy, digits, esc, fdate, ico, lsSet, money, toast, today, ymd } from '../lib/utils.js';
import { dictate, saveVoice, toggleRec } from '../lib/voice.js';
import { closeM, closeQuiet, fv, modal, navDepth, onPop, pushNav, replaceNav } from '../ui/modal.js';
import { openUserForm, permBox } from '../views/admin.js';
import { openAlbumForm, openPhoto } from '../views/albums.js';
import { openEnquire, openProduct, openProductForm, sendEnquiry, shareText } from '../views/catalog.js';
import { TEMPLATES, openChannel } from '../views/channels.js';
import { openLead, openLeadForm, saveLead } from '../views/leads.js';
import { openMeetForm } from '../views/meetings.js';
import { addItemRow, calcOrder, delItemRow, openOrder, openOrderForm, paid, saveOrder } from '../views/orders.js';
import { openTaskForm } from '../views/tasks.js';

const ACT={
 go(d){const inPop=history.state&&history.state.m;if(ST.busy)closeQuiet();
  if(inPop)replaceNav({v:d.v});else if(d.v!==ST.view)pushNav({v:d.v});
  showView(d.v)},
 back(){if(navDepth()>0)history.back();else ACT.go({v:'dashboard'})},
 more(){modal(`<h2>Menu<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>${NAV_GROUPS.map(g=>{const its=g[1].filter(n=>navFor().find(x=>x[0]===n[0]));return its.length?`<div class="navh" style="color:var(--muted);padding:10px 2px 6px">${g[0]}</div><div class="grid g2" style="gap:8px">${its.map(n=>`<button class="btn" data-act="go" data-v="${n[0]}">${ico(n[2])}${n[1]}</button>`).join('')}</div>`:''}).join('')}<div class="row" style="margin-top:14px"><button class="btn" data-act="theme">${ico('moon')}Theme</button><button class="btn red" data-act="logout">${ico('out')}Log out</button></div>`)},
 theme(){const r=document.documentElement;const cur=r.getAttribute('data-theme');const dark=cur?cur==='dark':false;const n=dark?'light':'dark';r.setAttribute('data-theme',n);lsSet('olo_theme',n)},
 logout(){resetAccounts();if(ST.busy){$('#ov').hidden=true;$('#ov').innerHTML='';ST.busy=false}ST.me=null;lsSet('olo_me','');history.replaceState(null,'','#login');signOut().then(render);render()},
 closeM(){closeM()},
 ordAddItem(){addItemRow()},ordDelItem(d){delItemRow(d.row)},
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
 exportLeads(){saveFile('homefy-homes-leads-'+today()+'.csv',csv([['Name','Phone','Source','City','Interest','Budget','Stage','Owner','Next follow-up']].concat(myLeads().map(l=>[l.name,l.phone,l.source,l.city,l.interest,l.budget,l.stage,userName(l.owner),l.next]))))},
 exportOrders(){saveFile('homefy-homes-orders-'+today()+'.csv',csv([['Order','Customer','Status','Total','Paid','Balance','Delivery','Owner']].concat(myOrders().map(o=>[o.no,o.customer,o.status,o.total,paid(o),o.total-paid(o),o.delivery,userName(o.owner)]))))},
 editChannel(d){openChannel(d.k)},
 async saveChannel(d){const c=Object.assign({},CFG().channels||{});c[d.k]=fv().val.trim();await saveCfg({channels:c});closeM()},
 copyTpl(d){copy(TEMPLATES[+d.i][1])},
 async rule(d){const r=Object.assign({},CFG().rules);r[d.k]=r[d.k]===false;await saveCfg({rules:r})},
 async runSweep(){lsSet('olo_sweep_'+today(),'');await staleSweep();toast('Check complete')},
 newUser(){openUserForm()},editUser(d){openUserForm(d.id)},
 resetPerms(){const r=$('#userform [name=role]');$('#permbox').outerHTML=permBox({role:r?r.value:'sales'});toast('Access reset to the usual for this role')},
 delUser(d){const t=by('team',d.id);if(!t)return;if(d.id===ST.me){toast('You cannot delete yourself','err');return}
  if(isAdminT(t)&&D.team.filter(x=>isAdminT(x)&&x.active!==false).length===1){toast('Keep at least one admin','err');return}
  const owns=c=>D[c].filter(x=>x.owner===t.id).length;const n={leads:owns('leads'),orders:owns('orders'),tasks:owns('tasks'),meetings:owns('meetings')};const tot=n.leads+n.orders+n.tasks+n.meetings;
  const others=D.team.filter(x=>x.id!==t.id&&x.active!==false);const pl=(k,w)=>k+' '+w+(k===1?'':'s');
  modal(`<h2>Delete ${esc(t.name)}?</h2><p>They will no longer be able to log in. This cannot be undone. To stop access for a while instead, switch off <b>Active</b>.</p>${tot?`<p>${esc(t.name)} has ${pl(n.leads,'lead')}, ${pl(n.orders,'order')}, ${pl(n.tasks,'reminder')} and ${pl(n.meetings,'meeting')}.</p><div class="field"><label>Move their work to</label><select id="del_to">${others.map(x=>`<option value="${x.id}" ${x.id===ST.me?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>`:''}<div class="row"><button class="btn red" data-act="delUserYes" data-id="${t.id}">Delete</button><button class="btn" data-act="closeM">Cancel</button></div>`)},
 async delUserYes(d){const to=($('#del_to')||{}).value||'';ST.busy=true;
  for(const c of ['leads','orders','tasks','meetings'])for(const x of D[c].filter(x=>x.owner===d.id)){x.owner=to;await put(c,x)}
  if(LOCAL)await del('team',d.id);else{try{await teamApi({action:'delete',id:d.id});D.team=D.team.filter(x=>x.id!==d.id)}catch(e){ST.busy=false;toast(e.message,'err');return}}
  ST.busy=false;closeM();toast('Team member deleted')},
 async toggleUser(d){if(d.id===ST.me){toast('You cannot deactivate yourself','err');return}const t=by('team',d.id);t.active=t.active===false;await put('team',t)},
 async saveUser(d){const v=fv();const mob=digits(v.mobile).slice(-10);if(!v.name.trim()||mob.length<10){toast('Add a name and 10-digit mobile','err');return}
  if(D.team.find(t=>t.mobile===mob&&t.id!==d.id)){toast('That mobile number is already used','err');return}
  const t=d.id?by('team',d.id):{active:true,created:Date.now()};if(!d.id&&!/^\d{4}$/.test(v.pin)){toast('Set a 4-digit PIN','err');return}
  if(v.pin&&!/^\d{4}$/.test(v.pin)){toast('PIN must be 4 digits','err');return}
  if(d.id&&t.mobile!==mob&&!v.pin){toast('Set a new PIN when changing the mobile number','err');return}
  const admins=D.team.filter(x=>x.role==='admin'&&x.active!==false);
  if(d.id&&t.role==='admin'&&v.role!=='admin'&&admins.length===1&&admins[0].id===t.id){toast('Keep at least one admin','err');return}
  Object.assign(t,{name:v.name.trim(),mobile:mob,role:v.role,target:+v.target||0});if(v.pin)t.pin=await hashPin(v.pin,mob);
  if(v.role==='admin'){delete t.perms;delete t.scope}else{t.perms={};AREAS.forEach(a=>{t.perms[a[0]]=v['perm_'+a[0]]||'none'});t.scope=v.scope||'own'}
  await put('team',t);closeM();toast('Saved')},
 async saveCompany(){await saveCfg({company:$('#co_name').value.trim()||'OLO HOMES',target:+$('#co_target').value||CFGDEF.target});toast('Saved');render()},
 async backup(){const data={};COLS.forEach(c=>data[c]=D[c]);const ok=await saveFile('olo-homes-backup-'+today()+'.json',JSON.stringify({app:'olo-homes-crm',v:1,at:Date.now(),data}));if(ok)await saveCfg({lastBackup:Date.now()})},
 async doRestore(){const j=window.__restore;if(!j)return;ST.busy=true;let n=0;for(const c of COLS){for(const x of (j.data[c]||[])){if(x&&x.id){await put(c,x);n++}}}window.__restore=null;ST.busy=false;closeM();toast(n+' records restored')}
};
document.addEventListener('click',e=>{
  const ov=$('#ov');if(e.target===ov){closeM();return}
  const b=e.target.closest('[data-act]');if(!b)return;
  if(b.tagName==='A'&&b.getAttribute('href')==='#')e.preventDefault();
  if(e.target.closest('a[target=_blank]')&&b!==e.target.closest('a[target=_blank]'))return;
  const f=ACT[b.dataset.act];if(!f)return;
  const no=blocked(b.dataset.act,b.dataset);if(no){toast(no,'err');return}
  f(b.dataset,b,e)});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset&&t.dataset.set){ST[t.dataset.set]=t.value;render();return}
  if(t.dataset&&t.dataset.adv!==undefined){advCalc(t);return}
  if(t.closest&&t.closest('#ordform'))calcOrder()});
// Supplier order: balance = amount − advance, shown as you type (PO form and Send order to supplier).
function advCalc(t){const f=t.closest('#pof');
  const amt=+(f?f.querySelector('[name=amount]').value:($('#sup_amt')||{}).value)||0,adv=+(f?f.querySelector('[name=advance]').value:($('#sup_adv')||{}).value)||0;
  const out=f?$('#po_bal'):$('#sup_bal');if(out)out.value=money(Math.max(0,amt-adv))}
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.dataset&&t.dataset.set){ST[t.dataset.set]=t.value;render();return}
  if(t.name==='role'&&t.closest('#userform')){$('#permbox').outerHTML=permBox({role:t.value});return}
  if(t.dataset&&t.dataset.ordp!==undefined){const i=t.dataset.ordp,p=by('products',t.value);const root=$('#ordform');if(p){root.querySelector(`[name=r${i}]`).value=p.price;const q=root.querySelector(`[name=q${i}]`);if(!q.value)q.value=1}calcOrder();return}
  if(t.id==='aud'&&t.files[0]){const ok=await saveVoice(t.dataset.lead,($('#nk')||{}).value||'custom',t.files[0]);if(ok)openLead(t.dataset.lead);return}
  if(t.id==='albfiles'&&t.files.length){toast('Uploading photos…');const n=await addPhotos([...t.files],{album:t.dataset.album});toast(n+' photos added');render();return}
  if(t.id==='restoref'&&t.files[0]){try{const j=JSON.parse(await t.files[0].text());if((j.app!=='olo-homes-crm'&&j.app!=='homefy-homes-crm'))throw 0;window.__restore=j;const n=COLS.reduce((s,c)=>s+(j.data[c]||[]).length,0);modal(`<h2>Restore backup?</h2><p>${n} records from ${fdate(ymd(new Date(j.at)))} will be added to the CRM. Records with the same ID are overwritten.</p><div class="row"><button class="btn pri" data-act="doRestore">Restore</button><button class="btn" data-act="closeM">Cancel</button></div>`)}catch(err){toast('That is not a HOMEFY HOMES backup file','err')}}});
/* drag and drop on the pipeline */
document.addEventListener('dragstart',e=>{const c=e.target.closest&&e.target.closest('.lc');if(c){e.dataTransfer.setData('text/plain',c.dataset.id);e.dataTransfer.effectAllowed='move'}});
document.addEventListener('dragover',e=>{const c=e.target.closest&&e.target.closest('.col');if(c){e.preventDefault();document.querySelectorAll('.col.over').forEach(x=>x!==c&&x.classList.remove('over'));c.classList.add('over')}});
document.addEventListener('drop',e=>{const c=e.target.closest&&e.target.closest('.col');document.querySelectorAll('.col.over').forEach(x=>x.classList.remove('over'));if(c){e.preventDefault();if(!canEdit('leads')){toast('You have view-only access to Leads & pipeline','err');return}const id=e.dataTransfer.getData('text/plain');if(id)changeStage(id,c.dataset.stage)}});
document.addEventListener('dragend',()=>document.querySelectorAll('.col.over').forEach(x=>x.classList.remove('over')));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#ov').hidden)closeM()});
function showView(v){ST.view=v;ST.q='';ST.album=null;ST.fSrc='';ST.fStage='';ST.fOwner='';lsSet('olo_view',v);render();const m=$('.main');if(m)m.scrollTop=0}
window.addEventListener('popstate',e=>{if(onPop(e))return;const s=e.state;if(!s||!s.app)return;if(s.v&&s.v!==ST.view)showView(s.v)});
try{if(!(history.state&&history.state.app))history.replaceState({app:1,d:0,v:ST.view},'')}catch(e){}

export { ACT };
