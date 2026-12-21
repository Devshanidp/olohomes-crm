// Actions for roles, duties, templates, autopilot, lead capture, timeline, editable reminders,
// order photos / voice / supplier order, site visits and room sketches, and goals.
import { ACT } from './actions.js';
import { render } from './render.js';
import { addTask, logAct, onDelivered, onNewLead } from '../lib/automationRules.js';
import { AP, APDEF, autoOn, pickOwner } from '../lib/autopilot.js';
import { hashPin } from '../lib/auth.js';
import { AREAS, SOURCES, ORDER_ST, STAGES } from '../lib/constants.js';
import { addPhotos } from '../lib/images.js';
import { waLink } from '../lib/leadHelpers.js';
import { HOMEFY_TEAM, allRoles, dutiesOf, isAdminT, roleById } from '../lib/roles.js';
import { CFG, ME, ST, company, isAdmin, isMgr, isOwner, ownerId, saveCfg } from '../lib/session.js';
import { drawPlan } from '../lib/sketch.js';
import { D, LOCAL, by, del, enquire, put, teamApi, upsertLocal } from '../lib/store.js';
import { orderMsg, supplierList } from '../lib/supplier.js';
import { DEFAULT_TEMPLATES, fillTpl, tplsFor } from '../lib/templates.js';
import { LEAD_DAYS, ORDER_DAYS } from '../lib/timeline.js';
import { $, addDays, copy, digits, esc, ico, money, toast, today, uid } from '../lib/utils.js';
import { blobToUrl, saveVoice, toggleRec } from '../lib/voice.js';
import { closeM, fld, fv, modal, opts } from '../ui/modal.js';
import { openRoleForm, openTplForm, openUserForm, permBox } from '../views/admin.js';
import { formLink } from '../views/capture.js';
import { openMeetForm } from '../views/meetings.js';
import { openOrder, paid } from '../views/orders.js';
import { GOALS, goalsOf } from '../lib/scoring.js';
import { openSketch, openVisit } from '../views/sites.js';
import { openTaskForm } from '../views/tasks.js';
import { HOMEFY_SUPPLIERS, PAY_MODES, PO_ST, SUPS, advPay, autoNote, canSup, nextPoNo, payText, poBal, saveAdvance } from '../lib/suppliers.js';
import { openPO, openPOForm, openPayForm, openSupForm, openSupplier } from '../views/suppliers.js';
import { shrink } from '../lib/images.js';
import { HR, attId, attOf, ATT, isHR, hm, hours, lateMin } from '../lib/hrm.js';
import { openHrSettings, openLeaveForm } from '../views/hrm.js';
import { parseLead } from '../lib/parseLead.js';
import { changeStage, stIdx } from '../lib/leadHelpers.js';
import { csv, saveFile } from '../lib/files.js';
import { userName } from '../lib/session.js';
import { BOARD } from '../lib/dailyBoard.js';
import { openLead } from '../views/leads.js';

const main=()=>by('settings','main')||{};
const last10=p=>digits(p).slice(-10);
const findDup=ph=>ph.length===10&&D.leads.find(l=>last10(l.phone)===ph);

/* ---------- public enquiry form (#enquiry) ---------- */
function wireEnquiry(){
  const f=$('#enqf');if(!f)return;
  f.addEventListener('submit',async e=>{e.preventDefault();
    const v=fv(f);const err=$('#enqerr');const ph=last10(v.phone);
    if(!v.name.trim()){err.textContent='Please enter your name.';return}
    if(ph.length!==10){err.textContent='Please enter a 10-digit mobile number.';return}
    const btn=f.querySelector('button[type=submit]');btn.disabled=true;
    if(!LOCAL){const ok=await enquire({name:v.name.trim(),phone:ph,city:v.city,interest:v.interest,budget:+v.budget||0,msg:(v.msg||'').trim()});
      if(!ok){btn.disabled=false;const t=encodeURIComponent(`Hi Olo Homes, I am ${v.name.trim()} (${ph}). Interested in: ${v.interest||'furniture'}. ${(v.msg||'').trim()}`);
        err.innerHTML=`Could not send. Please <a href="https://wa.me/918138940405?text=${t}" target="_blank" rel="noopener">send it on WhatsApp</a> or call +91 81389 40405.`;return}
      ST.enqDone=true;render();return}
    const dup=findDup(ph);
    if(dup){logAct(dup,'Enquired again from the website form'+(v.msg?': '+v.msg:''),'create');await put('leads',dup)}
    else{const who=pickOwner();
      const l={id:uid(),name:v.name.trim(),phone:ph,source:'Website',capture:'form',city:v.city,interest:v.interest,budget:+v.budget||0,stage:'New',owner:who?who.id:ownerId(),created:Date.now(),stageAt:Date.now(),log:[]};
      logAct(l,'Lead created from the website enquiry form','create');
      await put('leads',l);if(v.msg.trim())await put('notes',{lead:l.id,kind:'followup',text:v.msg.trim(),t:Date.now(),by:l.owner});
      await onNewLead(l)}
    ST.enqDone=true;render()})}
window.addEventListener('hashchange',()=>{ST.enqDone=false;render()});

/* ---------- CSV import ---------- */
function parseCSV(txt){const rows=[];let r=[],c='',q=false;
  for(let i=0;i<txt.length;i++){const ch=txt[i];
    if(q){if(ch==='"'){if(txt[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}
    else if(ch==='"')q=true;else if(ch===','){r.push(c);c=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&txt[i+1]==='\n')i++;r.push(c);rows.push(r);r=[];c=''}else c+=ch}
  if(c||r.length){r.push(c);rows.push(r)}return rows.filter(x=>x.some(y=>y.trim()))}
async function importCSV(file,source){
  const rows=parseCSV(await file.text());if(rows.length<2){toast('The file has no rows','err');return}
  const h=rows[0].map(x=>x.trim().toLowerCase());
  const col=(...keys)=>h.findIndex(x=>keys.some(k=>x.includes(k)));
  const ci={name:col('full_name','full name','name'),phone:col('phone','mobile','whatsapp','contact'),city:col('city','location','area'),interest:col('requirement','interest','looking','product','service'),budget:col('budget')};
  if(ci.name<0||ci.phone<0){toast('Need at least a name column and a phone column','err');return}
  ST.busy=true;let n=0,skip=0;
  for(const r of rows.slice(1)){const ph=last10(r[ci.phone]||'');const name=(r[ci.name]||'').trim();
    if(!name||ph.length!==10||findDup(ph)){skip++;continue}
    const who=autoOn()&&AP().assign?pickOwner():null;
    const l={id:uid(),name,phone:ph,source,capture:'import',city:ci.city>=0?r[ci.city]:'',interest:ci.interest>=0?r[ci.interest]:'',budget:ci.budget>=0?+digits(r[ci.budget])||0:0,stage:'New',owner:(who&&who.id)||ST.me,created:Date.now(),stageAt:Date.now(),log:[]};
    logAct(l,'Imported from '+source+' file','create');await put('leads',l);await onNewLead(l);n++}
  ST.busy=false;toast(`${n} leads added${skip?`, ${skip} skipped (duplicate or no number)`:''}`);render()}

/* ---------- people and roles ---------- */
const checkedRoles=()=>allRoles().filter(r=>{const c=$('#userform [name=role_'+r.id+']');return c&&c.checked}).map(r=>r.id);

/* ---------- order photos / supplier ---------- */
const dataToFile=(d,i)=>{const b=atob(d.split(',')[1]);const a=new Uint8Array(b.length);for(let k=0;k<b.length;k++)a[k]=b.charCodeAt(k);return new File([a],`photo-${i+1}.jpg`,{type:'image/jpeg'})};
async function supLog(o,to){o.supLog=[{t:Date.now(),by:ST.me,to}].concat(o.supLog||[]).slice(0,20);if(o.status==='Confirmed')o.status='In production',o.stAt=Date.now();await put('orders',o);
  // Also record a supplier order (PO) when the supplier is in the Suppliers list
  const pick=$('#sup_pick');const sl=supplierList()[pick?+pick.value:-1];const cb=$('#sup_po');
  const sup=(sl&&sl.id&&sl.name===$('#sup_name').value)?sl.id:(SUPS().find(x=>x.name.toLowerCase()===String($('#sup_name').value).trim().toLowerCase())||{}).id;
  if(cb&&cb.checked&&sup&&!D.settings.find(p=>p.kind==='po'&&p.order===o.id&&p.sup===sup&&p.status!=='Cancelled')){
    const po={id:'po:'+uid(),kind:'po',no:nextPoNo(),sup,order:o.id,items:(o.items||[]).map(i=>i.qty+' × '+i.name).join('\n')+(o.cnote?'\n'+o.cnote:''),amount:+($('#sup_amt').value)||0,placed:today(),expected:$('#sup_exp').value||addDays(today(),10),status:'Placed',owner:ST.me,t:Date.now()};
    const adv=Math.min(Math.max(0,+(($('#sup_adv')||{}).value)||0),po.amount||Infinity);
    if(adv>0){po.advance=adv;po.advMode=($('#sup_advm')||{}).value||'UPI';po.balance=poBal(po.amount,adv)}
    await put('settings',po);await autoNote(sup,`Order ${po.no} placed for ${o.no}${po.amount?' · '+money(po.amount):''}${adv?' · advance '+money(adv)+' · balance '+money(po.balance):''} · expected ${po.expected}`,po);
    const pay=await saveAdvance(po,adv,po.advMode);if(pay)await autoNote(sup,payText(pay)+' · advance at order',po)}}
const supText=()=>($('#sup_msg')||{}).value||'';

/* ---------- sketch pad ---------- */
const SK={strokes:[],color:'#1f2433',cur:null};
function skRedraw(){const cv=$('#sk_cv');if(!cv)return;const pl=drawPlan(cv,$('#sk_cmd').value);const g=cv.getContext('2d');
  g.lineCap='round';g.lineJoin='round';
  SK.strokes.forEach(s=>{g.strokeStyle=s.c;g.lineWidth=3;g.beginPath();s.p.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()});
  const e=$('#sk_err');if(e)e.textContent=pl.errors.length?'Not understood: '+pl.errors.join(' · '):''}
function wireSketch(){const cv=$('#sk_cv');if(!cv)return;SK.strokes=[];SK.cur=null;skRedraw();
  const pt=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);SK.cur={c:SK.color,p:[pt(e)]};SK.strokes.push(SK.cur)});
  cv.addEventListener('pointermove',e=>{if(!SK.cur)return;SK.cur.p.push(pt(e));skRedraw()});
  const end=()=>{SK.cur=null};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  $('#sk_cmd').addEventListener('input',skRedraw)}

Object.assign(ACT,{
  /* dashboard period */
  dper(d){ST.dper=d.v;render()},

  /* team quick add, save with several roles, duties, owner */
  quickAdd(d){const h=HOMEFY_TEAM.find(x=>x.name===d.n);if(!h)return;
    if(h.roles.some(r=>(roleById(r)||{}).admin)&&!isOwner()){toast('Only the owner can add someone with the Admin role','err');return}
    openUserForm(null,Object.assign({target:CFG().target},h,{owner:false,roles:h.roles.slice()}))},
  resetPerms(){const rs=checkedRoles();$('#permbox').outerHTML=permBox({role:rs[0]||'sales',roles:rs.slice(1)});toast('Access reset to the usual for these roles')},
  async saveUser(d){const v=fv($('#userform'));const mob=String(v.mobile||'').trim().toLowerCase()==='admin'&&!LOCAL?'admin':last10(v.mobile);
    if(!v.name.trim()||(mob!=='admin'&&mob.length<10)){toast('Add a name and 10-digit mobile','err');return}
    if(D.team.find(t=>t.mobile===mob&&t.id!==d.id)){toast('That mobile number is already used','err');return}
    const rs=checkedRoles();if(!rs.length){toast('Tick at least one role','err');return}
    const t=d.id?by('team',d.id):{active:true,created:Date.now()};
    if(LOCAL){if(!d.id&&!/^\d{4}$/.test(v.pin)){toast('Set a 4-digit PIN','err');return}
      if(v.pin&&!/^\d{4}$/.test(v.pin)){toast('PIN must be 4 digits','err');return}
      if(d.id&&t.mobile!==mob&&!v.pin){toast('Set a new PIN when changing the mobile number','err');return}}
    else{if(!d.id&&!v.pin){toast('Set a login password','err');return}
      if(v.pin&&v.pin.length<6){toast('Password must be at least 6 characters','err');return}}
    const was=isAdminT(t),will=isAdminT({role:rs[0],roles:rs.slice(1)});
    if(was!==will&&!isOwner()){toast('Only the owner can give or remove the Admin role','err');return}
    if(was&&!will&&D.team.filter(x=>isAdminT(x)&&x.active!==false).length===1){toast('Keep at least one admin','err');return}
    if(isOwner()&&t.id===ST.me&&t.id===ownerId()&&v.owner===false){toast('Make someone else the owner first, from their profile','err');return}
    Object.assign(t,{name:v.name.trim(),designation:v.designation.trim(),mobile:mob,role:rs[0],roles:rs.slice(1),target:+v.target||0,duties:v.duties.trim()});
    if(v.pin&&LOCAL)t.pin=await hashPin(v.pin,mob);
    if(will){delete t.perms;delete t.scope}else{
      const sc=$('#userform [name=scope]');t.scope=sc&&sc.value!==sc.dataset.def?sc.value:undefined;if(!t.scope)delete t.scope;
      t.perms={};AREAS.forEach(a=>{const s=$('#userform [name=perm_'+a[0]+']');if(s&&s.value!==s.dataset.def)t.perms[a[0]]=s.value});
      if(!Object.keys(t.perms).length)delete t.perms}
    if(isOwner()&&v.owner===true&&ownerId()!==t.id){for(const x of D.team.filter(x=>x.owner&&x.id!==t.id)){x.owner=false;await put('team',x)}t.owner=true}
    if(!LOCAL&&(!d.id||v.pin||!t.uid||by('team',d.id).mobile!==mob)){
      // new login or changed password/mobile: the server updates the login too
      try{const rec=Object.assign({},t);delete rec.pin;const r=await teamApi({action:'save',id:d.id||null,record:rec,password:v.pin||''});upsertLocal('team',r.record)}
      catch(e){toast(e.message,'err');return}
      closeM();toast('Saved');return}
    await put('team',t);closeM();toast('Saved')},

  /* roles (owner only) */
  editRole(d){if(!isOwner())return;openRoleForm(d.id)},newRole(){if(!isOwner())return;openRoleForm()},
  async saveRole(d){if(!isOwner()){toast('Only the owner can change roles','err');return}
    const v=fv($('#roleform'));if(!v.rname.trim()){toast('Give the role a name','err');return}
    const base=d.id?roleById(d.id):null;
    const id=d.id||v.rname.trim().toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')+'_'+Date.now().toString(36).slice(-3);
    const r={id,name:v.rname.trim(),duties:v.rduties.split('\n').map(x=>x.trim()).filter(Boolean)};
    if(!(base&&base.admin)){r.scope=v.rscope||'own';r.perms={};AREAS.forEach(a=>{r.perms[a[0]]=v['rp_'+a[0]]||'none'})}
    const roles=(main().roles||[]).filter(x=>x.id!==id).concat([r]);await saveCfg({roles});closeM();toast('Role saved')},
  async delRole(d){if(!isOwner())return;const n=D.team.filter(t=>t.role===d.id||(t.roles||[]).includes(d.id)).length;
    if(n){toast(`${n} ${n>1?'people have':'person has'} this role. Change their roles first.`,'err');return}
    await saveCfg({roles:(main().roles||[]).filter(x=>x.id!==d.id)});closeM();toast('Role deleted')},
  async resetRole(d){if(!isOwner())return;await saveCfg({roles:(main().roles||[]).filter(x=>x.id!==d.id)});closeM();toast('Role reset to the Homefy default')},

  /* WhatsApp templates */
  editTpl(d){openTplForm(d.id)},
  async saveTpl(d){const v=fv($('#tplform'));if(!v.tname.trim()||!v.ttext.trim()){toast('Add a name and the message','err');return}
    const ts=(Array.isArray(main().waTemplates)?main().waTemplates:DEFAULT_TEMPLATES).map(x=>Object.assign({},x));
    const t={id:d.id||'t'+Date.now().toString(36),name:v.tname.trim(),text:v.ttext.trim(),roles:allRoles().filter(r=>v['tr_'+r.id]).map(r=>r.id)};
    const i=ts.findIndex(x=>x.id===t.id);if(i<0)ts.push(t);else ts[i]=t;await saveCfg({waTemplates:ts});closeM();toast('Template saved')},
  async delTpl(d){const ts=(Array.isArray(main().waTemplates)?main().waTemplates:DEFAULT_TEMPLATES).filter(x=>x.id!==d.id);await saveCfg({waTemplates:ts});closeM();toast('Template deleted')},
  resetTpls(){modal(`<h2>Reset templates?</h2><p>Your edited and new templates are replaced with the defaults.</p><div class="row"><button class="btn red" data-act="resetTplsYes">Reset</button><button class="btn" data-act="closeM">Cancel</button></div>`)},
  async resetTplsYes(){await saveCfg({waTemplates:null});closeM();toast('Templates reset')},
  waTpl(d){const l=by('leads',d.id);if(!l)return;const o=D.orders.filter(x=>x.lead===l.id).sort((a,b)=>(b.created||0)-(a.created||0))[0];
    const val={name:l.name.split(' ')[0],me:ME().name,company:company(),interest:l.interest||'interiors',stage:l.stage,amount:o?Math.round(o.total-paid(o)).toLocaleString('en-IN'):''};
    const ts=tplsFor(ME(),isAdmin());
    modal(`<h2>WhatsApp templates · ${esc(l.name)}<button class="btn sm x" data-act="lead" data-id="${l.id}" aria-label="Back">${ico('x')}</button></h2>
    ${ts.map(t=>{const txt=fillTpl(t.text,val);return `<div class="sw-row"><div style="flex:1"><b>${esc(t.name)}</b><small>${esc(txt)}</small></div><a class="btn sm wa" href="${waLink(l.phone,txt)}" target="_blank" rel="noopener" data-act="tplSent" data-id="${l.id}" data-n="${esc(t.name)}">${ico('msg')}Send</a><button class="btn sm" data-act="copyTxt" data-t="${esc(txt)}">${ico('link')}Copy</button></div>`}).join('')||'<div class="empty">No templates for your role. Ask the owner to add one.</div>'}`,true)},
  async tplSent(d){const l=by('leads',d.id);if(l){logAct(l,'WhatsApp sent: '+d.n,'msg');await put('leads',l)}},
  copyTxt(d){copy(d.t)},

  /* lead capture */
  copyFormLink(){copy(formLink())},
  openForm(d,b,e){e&&e.preventDefault();location.hash='#enquiry'},
  enqAgain(d,b,e){e&&e.preventDefault();ST.enqDone=false;render()},

  /* autopilot + timeline (owner or admin) */
  async ap(d){if(!(isOwner()||isAdmin()))return;const a=Object.assign({},AP());a[d.k]=!a[d.k];await saveCfg({autopilot:a});toast(d.k==='reminders'?(a.reminders?'Automatic reminders on':'Automatic reminders off'):'Saved')},
  async apRole(d){if(!(isOwner()||isAdmin()))return;const a=Object.assign({},AP());const s=new Set(a.assignRoles);s.has(d.k)?s.delete(d.k):s.add(d.k);a.assignRoles=[...s];await saveCfg({autopilot:a})},
  async saveTimeline(){if(!(isOwner()||isAdmin()))return;const v=fv($('#tlform'));const lead={},order={};
    Object.keys(v).forEach(k=>{const n=Math.max(0,+v[k]||0);if(k.startsWith('tl_lead_'))lead[k.slice(8)]=n;else if(k.startsWith('tl_order_'))order[k.slice(9)]=n});
    await saveCfg({timeline:{lead,order}});toast('Timeline saved')},
  async resetTimeline(){if(!(isOwner()||isAdmin()))return;await saveCfg({timeline:{lead:LEAD_DAYS,order:ORDER_DAYS}});toast('Timeline reset')},

  /* reminders: edit */
  editTask(d){openTaskForm(null,d.id)},
  async saveTask(d){const v=fv();if(!v.title.trim()){toast('Say what needs doing','err');return}
    if(d.id){const t=by('tasks',d.id);Object.assign(t,{title:v.title.trim(),at:v.at,lead:v.lead,alarm:v.alarm,owner:v.owner||t.owner||ST.me,auto:false,rung:false});await put('tasks',t);closeM();toast('Reminder updated');return}
    await addTask({title:v.title.trim(),at:v.at,lead:v.lead,alarm:v.alarm,owner:v.owner||ST.me});closeM();toast('Reminder saved')},

  /* orders: status timeline, notes, voice, photos */
  async orderStatus(d){const o=by('orders',d.id);if(o.status===d.s)return;o.status=d.s;o.stAt=Date.now();await put('orders',o);
    if(o.lead){const l=by('leads',o.lead);if(l){logAct(l,'Order '+o.no+': '+d.s,'order');await put('leads',l)}}
    if(d.s==='Delivered')await onDelivered(o);openOrder(d.id)},
  delOrder(d){const o=by('orders',d.id);modal(`<h2>Delete order ${esc(o.no)}?</h2><p>Its payments, photos and notes are removed too. This cannot be undone.</p><div class="row"><button class="btn red" data-act="delOrderYes" data-id="${d.id}">Delete order</button><button class="btn" data-act="order" data-id="${d.id}">Keep</button></div>`)},
  async delOrderYes(d){for(const p of D.photos.filter(p=>p.order===d.id))await del('photos',p.id);for(const n of D.notes.filter(n=>n.order===d.id))await del('notes',n.id);await del('orders',d.id);closeM();toast('Order deleted')},
  async ordNote(d){const t=$('#ordnt').value.trim();if(!t){toast('Type a note first','err');return}const o=by('orders',d.id);
    await put('notes',{lead:o.lead||'',order:d.id,kind:'order',text:t,t:Date.now(),by:ST.me});openOrder(d.id)},
  ordRec(d,b){const o=by('orders',d.id);toggleRec(o.lead||'','order',b,{extra:{order:d.id},after:()=>openOrder(d.id)})},
  async delNote(d){await del('notes',d.id);if(d.order)openOrder(d.order);else openLead(d.lead)},
  async delOrdPhoto(d){await del('photos',d.id);openOrder(d.order)},

  /* order placing with supplier */
  sendSupplier(d){const o=by('orders',d.id);const sl=supplierList();const first=sl[0]||{name:'',wa:''};
    modal(`<div id="supform"><h2>Send order ${esc(o.no)} to supplier<button class="btn sm x" data-act="order" data-id="${d.id}" aria-label="Back">${ico('x')}</button></h2>
    <div class="row">${fld('Supplier',`<select id="sup_pick" class="search" data-order="${d.id}">${opts(sl.map((s,i)=>[String(i),s.name+(s.group?' (group)':'')]),'0','Type a name below')}</select>`)}${fld('Name',`<input id="sup_name" class="search" value="${esc(first.name)}">`)}${fld('WhatsApp number',`<input id="sup_wa" class="search" inputmode="numeric" value="${esc(first.wa)}" placeholder="blank = choose chat or group">`)}</div>
    <div class="row" style="align-items:end">${fld('Supplier order amount (₹)',`<input id="sup_amt" class="search" type="number" placeholder="optional" data-adv>`)}${fld('Advance paid (₹)',`<input id="sup_adv" class="search" type="number" placeholder="0" data-adv>`)}${fld('Advance paid by',`<select id="sup_advm" class="search">${opts(PAY_MODES,'UPI')}</select>`)}${fld('Balance (₹)',`<input id="sup_bal" class="search" readonly tabindex="-1" value="${money(0)}">`)}${fld('Expected delivery',`<input id="sup_exp" class="search" type="date" value="${addDays(today(),10)}">`)}<label style="display:flex;gap:6px;align-items:center;margin-bottom:12px"><input type="checkbox" id="sup_po" checked> Record as supplier order (PO) for date popups &amp; accounts</label></div>
    ${fld('Message (edit before sending)',`<textarea id="sup_msg" class="search" rows="14" style="font-family:monospace">${esc(orderMsg(o,first.name,ME().name,company()))}</textarea>`)}
    <div class="row"><button class="btn wa" data-act="supChat" data-id="${d.id}">${ico('msg')}Send to supplier's number</button><button class="btn" data-act="supAny" data-id="${d.id}">${ico('share')}Choose chat or group</button><button class="btn" data-act="supShare" data-id="${d.id}">${ico('img')}Share with photos</button><button class="btn" data-act="supCopy" data-id="${d.id}">${ico('link')}Copy</button></div>
    <p class="note" style="margin-top:10px">WhatsApp links carry text only. To send photos, use <b>Share with photos</b> on a phone, or forward them from the order after the message. <b>Choose chat or group</b> opens WhatsApp so you can pick the supplier group.</p></div>`,true)},
  async supChat(d){const n=last10($('#sup_wa').value);if(n.length!==10){toast('Add the supplier’s 10-digit WhatsApp number, or use Choose chat or group','err');return}
    window.open(waLink(n,supText()),'_blank','noopener');await supLog(by('orders',d.id),$('#sup_name').value||n);toast('Opened WhatsApp')},
  async supAny(d){window.open('https://wa.me/?text='+encodeURIComponent(supText()),'_blank','noopener');await supLog(by('orders',d.id),($('#sup_name').value||'a WhatsApp chat / group'));toast('Pick the supplier chat or group in WhatsApp')},
  async supShare(d){const ph=D.photos.filter(p=>p.order===d.id).map((p,i)=>dataToFile(p.data,i));const data={text:supText()};
    if(ph.length&&navigator.canShare&&navigator.canShare({files:ph}))data.files=ph;
    if(!navigator.share){toast('Sharing is available on phones. Use Choose chat or group, then forward the photos.','err');return}
    try{await navigator.share(data);await supLog(by('orders',d.id),($('#sup_name').value||'shared'))}catch(e){}},
  async supCopy(d){copy(supText())},
  async saveSupTpl(){await saveCfg({supTpl:$('#sup_tpl').value});toast('Supplier message saved')},
  async resetSupTpl(){await saveCfg({supTpl:null});toast('Reset to default')},
  async addSupChat(){const name=$('#sc_name').value.trim();const wa=last10($('#sc_wa').value);const group=$('#sc_group').value.trim();
    if(!name){toast('Add a name','err');return}if(!wa&&!group){toast('Add a number or a group link','err');return}if(wa&&wa.length!==10){toast('Number must be 10 digits','err');return}
    await saveCfg({supChats:(main().supChats||[]).concat([{name,wa,group}])});toast('Added')},
  async delSupChat(d){const s=(main().supChats||[]).slice();s.splice(+d.i,1);await saveCfg({supChats:s})},

  /* site visits */
  newSite(d){openMeetForm(null,d.lead);const t=$('#ov [name=type]');if(t)t.value='Site measurement';const l=d.lead&&by('leads',d.lead);
    const ti=$('#ov [name=title]');if(ti&&l)ti.value='Site measurement – '+l.name;const pl=$('#ov [name=place]');if(pl&&l&&l.city)pl.value=l.city;
    const h=$('#ov h2');if(h)h.firstChild.textContent='Schedule site visit'},
  visit(d){openVisit(d.id)},
  async siteStatus(d){const m=by('meetings',d.id);if((m.status||'Planned')===d.s)return;m.status=d.s;
    m.updates=[{t:Date.now(),by:ST.me,text:'Status: '+d.s}].concat(m.updates||[]);await put('meetings',m);
    if(m.lead){const l=by('leads',m.lead);if(l){logAct(l,`${m.type}: ${d.s}`,'meet');await put('leads',l)}}openVisit(d.id)},
  async siteUpdate(d){const t=$('#site_upd').value.trim();if(!t)return;const m=by('meetings',d.id);m.updates=[{t:Date.now(),by:ST.me,text:t}].concat(m.updates||[]);await put('meetings',m);
    if(m.lead){const l=by('leads',m.lead);if(l){logAct(l,'Site update: '+t,'meet');await put('leads',l)}}openVisit(d.id)},
  async saveMeas(d){const m=by('meetings',d.id);m.meas=$('#site_meas').value;await put('meetings',m);toast('Measurements saved')},
  async siteWa(d){const m=by('meetings',d.id);m.updates=[{t:Date.now(),by:ST.me,text:'Update sent to customer on WhatsApp'}].concat(m.updates||[]);await put('meetings',m)},
  async delSitePhoto(d){await del('photos',d.id);openVisit(d.visit)},
  sketch(d){openSketch(d.id);wireSketch()},
  skPen(d,b){SK.color=d.c;b.parentNode.querySelectorAll('[data-act=skPen]').forEach(x=>x.classList.toggle('on',x===b))},
  skUndo(){SK.strokes.pop();skRedraw()},skClear(){SK.strokes=[];skRedraw()},
  async saveSketch(d){const cv=$('#sk_cv');const m=by('meetings',d.id);const cmd=$('#sk_cmd').value;const name=$('#sk_name').value.trim()||'Room sketch';
    const data=cv.toDataURL('image/jpeg',0.85);m.sketchCmd=cmd;await put('meetings',m);
    await put('photos',{data,visit:d.id,lead:m.lead||'',sketch:true,caption:name,t:Date.now(),by:ST.me});toast('Sketch saved');openVisit(d.id)},

  /* goals */
  editGoals(d){const t=by('team',d.id);const g=goalsOf(t);
    modal(`<div id="goalform"><h2>Monthly goals · ${esc(t.name)}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
    <p class="note" style="margin:0 0 10px">Leave 0 for goals that do not apply. Each goal is split into 4 weekly steps on the roadmap.</p>
    <div class="perm-grid">${GOALS.map(([k,lb])=>fld(lb,`<input class="search" type="number" min="0" name="g_${k}" value="${g[k]||0}">`)).join('')}</div>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" data-act="closeM">Cancel</button><button class="btn pri" data-act="saveGoals" data-id="${t.id}">Save goals</button></div></div>`)},
  async saveGoals(d){const t=by('team',d.id);const v=fv($('#goalform'));t.goals={};
    GOALS.forEach(([k])=>{if(k!=='revenue')t.goals[k]=Math.max(0,+v['g_'+k]||0)});t.target=Math.max(0,+v.g_revenue||0);await put('team',t);closeM();toast('Goals saved')},
  /* suppliers */
  poF(d){ST.poF=d.v;render()},
  supplier(d){openSupplier(d.id)},po(d){openPO(d.id)},
  newSup(){if(canSup())openSupForm()},editSup(d){if(canSup())openSupForm(d.id)},
  async addHomefySups(){if(!canSup())return;let n=0;for(const h of HOMEFY_SUPPLIERS){if(SUPS().some(s=>s.name.toLowerCase()===h.name.toLowerCase()))continue;
    await put('settings',Object.assign({id:'sup:'+uid(),kind:'supplier',t:Date.now(),log:[{t:Date.now(),by:ST.me,text:'Supplier added'}]},h));n++}toast(n+' suppliers added. Open each one to add the WhatsApp number.')},
  async saveSup(d){const v=fv($('#supf'));if(!v.name.trim()){toast('Add the supplier name','err');return}
    if(SUPS().find(s=>s.id!==d.id&&s.name.toLowerCase()===v.name.trim().toLowerCase())){toast('A supplier with this name already exists','err');return}
    const wa=last10(v.wa);if(v.wa&&wa.length!==10){toast('WhatsApp number must be 10 digits','err');return}
    const s=d.id?by('settings',d.id):{id:'sup:'+uid(),kind:'supplier',t:Date.now(),log:[]};
    Object.assign(s,{name:v.name.trim(),category:v.category,contact:v.contact,wa,group:v.group.trim(),gstin:v.gstin,bank:v.bank,opening:+v.opening||0,addr:v.addr,terms:v.terms});
    s.log=[{t:Date.now(),by:ST.me,text:d.id?'Details edited':'Supplier added'}].concat(s.log||[]);await put('settings',s);closeM();toast('Supplier saved')},
  archSup(d){modal(`<h2>Remove supplier?</h2><p>The supplier is hidden from lists. Their orders and payments stay in the records.</p><div class="row"><button class="btn red" data-act="archSupYes" data-id="${d.id}">Remove</button><button class="btn" data-act="closeM">Cancel</button></div>`)},
  async archSupYes(d){const s=by('settings',d.id);s.archived=true;await put('settings',s);closeM();toast('Supplier removed')},
  async supNote(d){const t=$('#sup_note').value.trim();if(!t)return;await autoNote(d.id,t);openSupplier(d.id)},
  newPO(d){if(canSup())openPOForm(null,{sup:d.sup||''})},editPO(d){if(canSup())openPOForm(d.id)},
  async savePO(d){const v=fv($('#pof'));if(!v.sup){toast('Choose the supplier','err');return}if(!v.items.trim()){toast('Write what is ordered','err');return}
    const ex=d.id?by('settings',d.id):null;const p=ex||{id:'po:'+uid(),kind:'po',no:nextPoNo(),t:Date.now()};const old=ex&&ex.status;
    const amount=+v.amount||0,ap=ex&&advPay(ex),adv=ap?+ap.amt:Math.max(0,+v.advance||0);
    if(adv>amount&&amount>0){toast('Advance cannot be more than the order amount','err');return}
    Object.assign(p,{sup:v.sup,order:v.order,items:v.items.trim(),amount,placed:v.placed,expected:v.expected,payDue:v.payDue,status:v.status,owner:v.owner||p.owner||ST.me});
    if(adv>0||p.advance!=null){p.advance=adv;p.advMode=ap?ap.mode:v.advMode;p.balance=poBal(amount,adv)}
    await put('settings',p);
    await autoNote(p.sup,ex?(old!==p.status?`${p.no}: ${old} → ${p.status}`:`${p.no} edited · ${money(p.amount)} · expected ${p.expected}`):`Order ${p.no} placed · ${money(p.amount)}${adv?' · advance '+money(adv)+' · balance '+money(p.balance):''} · expected ${p.expected}`,p);
    const pay=await saveAdvance(p,adv,p.advMode);if(pay)await autoNote(p.sup,payText(pay)+' · advance at order',p);
    closeM();toast(p.no+' saved')},
  async poStatus(d){const p=by('settings',d.id);if(p.status===d.s)return;const old=p.status;p.status=d.s;if(d.s==='Received')p.receivedOn=today();await put('settings',p);
    await autoNote(p.sup,`${p.no}: ${old} → ${d.s}`,p);openPO(d.id)},
  newSPay(d){if(canSup())openPayForm(d.sup,d.po)},
  async saveSPay(){const v=fv($('#spf'));const amt=+v.amt;if(!v.sup){toast('Choose the supplier','err');return}if(!(amt>0)){toast('Enter the amount paid','err');return}
    const f=($('#spf_shot').files||[])[0];if(!f&&['UPI','Bank transfer'].includes(v.mode)){toast('Add the payment screenshot','err');return}
    const p={id:'spay:'+uid(),kind:'spay',sup:v.sup,po:v.po,amt,date:v.date||today(),mode:v.mode,ref:v.ref.trim(),note:v.note.trim(),by:ST.me,t:Date.now()};
    if(f){const data=await shrink(f,1400,.7);if(data)await put('photos',{data,spay:p.id,sup:v.sup,caption:'Payment screenshot',t:Date.now(),by:ST.me})}
    await put('settings',p);const po=v.po&&by('settings',v.po);
    await autoNote(v.sup,payText(p)+(p.note?' · '+p.note:''),po);closeM();toast('Payment saved')},
  shot(d){const x=by('photos',d.id);if(!x)return;modal(`<h2>${esc(x.caption||'Screenshot')}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2><img src="${x.data}" alt="Payment screenshot" style="width:100%;border-radius:8px">`)},
  /* modules (owner) */
  async modToggle(d){if(!isOwner())return;const m=Object.assign({},main().modules||{});m[d.k]=m[d.k]===false;await saveCfg({modules:m});toast(m[d.k]===false?'Module switched off':'Module switched on')},

  /* quick fill a new lead from a pasted message */
  pasteLead(){const r=parseLead($('#lead_paste').value);const set=(n,v)=>{const e=$('#ov [name='+n+']');if(e&&v!=null&&v!=='')e.value=v};
    ['name','phone','city','interest','budget','source'].forEach(k=>set(k,r[k]));
    const n=Object.keys(r).length;toast(n?'Filled '+n+' field'+(n>1?'s':'')+'. Check and save.':'Could not find details. Type them in.',n?'':'err');
    if(r.phone&&findDup(r.phone))toast('This number is already a lead: '+findDup(r.phone).name,'err')},

  /* HR & attendance */
  async checkIn(){if(attOf(ST.me))return;const a={id:attId(ST.me,today()),kind:'att',person:ST.me,date:today(),in:Date.now()};
    if(ST.attLoc)a.loc=await getLoc();await put('settings',a);const l=lateMin(a);toast(l?`Checked in at ${hm(a.in)} · ${l} min late`:`Checked in at ${hm(a.in)}. Have a good day!`,l?'err':'')},
  async checkOut(){const a=attOf(ST.me);if(!a||a.out)return;a.out=Date.now();if(ST.attLoc&&!a.loc)a.loc=await getLoc();await put('settings',a);toast(`Checked out at ${hm(a.out)} · ${hours(a).toFixed(1)} hours`)},
  applyLeave(){openLeaveForm()},
  async saveLeave(){const v=fv($('#lvf'));if(!v.from||!v.to||v.to<v.from){toast('Check the dates','err');return}
    await put('settings',{id:'leave:'+uid(),kind:'leave',by:ST.me,type:v.type,from:v.from,to:v.to,reason:v.reason.trim(),status:'Pending',t:Date.now()});closeM();toast('Leave request sent')},
  async leaveDecide(d){if(!isHR())return;const l=by('settings',d.id);l.status=d.s;l.decidedBy=ST.me;l.decidedAt=Date.now();await put('settings',l);toast('Leave '+d.s.toLowerCase())},
  async leaveCancel(d){const l=by('settings',d.id);if(l&&l.by===ST.me&&l.status==='Pending'){await del('settings',l.id);toast('Request cancelled')}},
  hrSettings(){if(isHR())openHrSettings()},
  async saveHr(){const v=fv($('#hrf'));await saveCfg({hr:Object.assign({},HR(),{start:v.start,end:v.end,grace:+v.grace||0})});closeM();toast('Office time saved')},
  exportAtt(){const mk=ST.hrMonth||today().slice(0,7);
    saveFile('homefy-attendance-'+mk+'.csv',csv([['Date','Person','Check in','Check out','Hours','Late (min)','Location']].concat(ATT().filter(a=>(a.date||'').slice(0,7)===mk).sort((a,b)=>a.date.localeCompare(b.date)).map(a=>[a.date,userName(a.person),hm(a.in),a.out?hm(a.out):'',hours(a).toFixed(1),lateMin(a),a.loc||'']))))},
  /* daily group update + daily report */
  boardCopy(){copy($('#board_txt').value)},
  boardSend(){window.open('https://wa.me/?text='+encodeURIComponent($('#board_txt').value),'_blank','noopener')},
  boardSet(){const b=BOARD();modal(`<div id="bsf"><h2>Board settings<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
    <div class="row">${fld('Team goal (₹) — blank = total of personal targets',`<input name="teamGoal" class="search" type="number" value="${b.teamGoal||''}">`)}${fld('Target end date',`<input name="end" class="search" type="date" value="${b.end}">`)}${fld('Daily report by',`<input name="reportBy" class="search" type="time" value="${b.reportBy}">`)}</div>
    ${fld('Daily rule',`<textarea name="rule" class="search" rows="2">${esc(b.rule)}</textarea>`)}
    <p class="note">Personal goals are each person’s monthly target (Scoreboard → Goals &amp; roadmap → Set goals, or Admin → Team).</p>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeM">Cancel</button><button class="btn pri" data-act="saveBoard">Save</button></div></div>`)},
  async saveBoard(){const v=fv($('#bsf'));await saveCfg({board:{teamGoal:+v.teamGoal||0,end:v.end,reportBy:v.reportBy||'20:00',rule:v.rule.trim()}});closeM();toast('Saved')},
  dReport(){const r=by('settings','drep:'+ST.me+':'+today())||{};
    modal(`<div id="drf"><h2>Daily report · ${esc(ME().name)}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
    <div class="row">${fld('Calls made',`<input name="calls" class="search" type="number" value="${r.calls||''}">`)}${fld('Showroom / site visits',`<input name="visits" class="search" type="number" value="${r.visits||''}">`)}${fld('Quotations sent',`<input name="quotes" class="search" type="number" value="${r.quotes||''}">`)}${fld('Sales closed (₹)',`<input name="sales" class="search" type="number" value="${r.sales||''}">`)}</div>
    ${fld('What happened today',`<textarea name="done" class="search" rows="3">${esc(r.done||'')}</textarea>`)}${fld('Plan for tomorrow',`<textarea name="plan" class="search" rows="2">${esc(r.plan||'')}</textarea>`)}
    <div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeM">Cancel</button><button class="btn pri" data-act="saveDReport">Submit</button></div></div>`)},
  async saveDReport(){const v=fv($('#drf'));const id='drep:'+ST.me+':'+today();const r=by('settings',id)||{id,kind:'dreport',person:ST.me,date:today()};
    Object.assign(r,{calls:+v.calls||0,visits:+v.visits||0,quotes:+v.quotes||0,sales:+v.sales||0,done:v.done.trim(),plan:v.plan.trim(),t:Date.now()});await put('settings',r);closeM();toast('Daily report submitted')},
});

/* location for check-in (only when the person ticks "Add my location") */
const getLoc=()=>new Promise(res=>{if(!navigator.geolocation)return res('');navigator.geolocation.getCurrentPosition(p=>res(p.coords.latitude.toFixed(5)+','+p.coords.longitude.toFixed(5)),()=>{toast('Location not shared. Saved without it.','err');res('')},{timeout:8000})});

/* Autopilot: move leads forward on events (never backwards, never to Won/Lost) */
async function autoStage(leadId,to){
  if(!autoOn()||AP().autoStage===false||!leadId)return;const l=by('leads',leadId);
  if(!l||['Won','Lost'].includes(l.stage)||stIdx(l.stage)>=stIdx(to))return;
  await changeStage(leadId,to);toast(`${l.name} moved to ${to}`)}
const wrap=(name,fn)=>{const orig=ACT[name];ACT[name]=async(d,b,e)=>{const pre=fn.pre?fn.pre(d):null;await orig(d,b,e);await fn(d,pre)}};
wrap('saveMeet',Object.assign(async(d,v)=>{if(v&&v.lead&&['Site measurement','Home visit'].includes(v.type))await autoStage(v.lead,'Site Measurement')},{pre:()=>{const v=fv();return v.title&&v.date?v:null}}));
wrap('meetDone',async d=>{const m=by('meetings',d.id);if(m&&m.lead&&m.type==='Showroom visit')await autoStage(m.lead,'Showroom Visit');if(m&&m.lead&&m.type==='Site measurement')await autoStage(m.lead,'Design')});
wrap('siteStatus',async d=>{const m=by('meetings',d.id);if(d.s==='Done'&&m&&m.lead&&m.type==='Site measurement'){await autoStage(m.lead,'Design');openVisit(d.id)}});
wrap('tplSent',async d=>{await autoStage(d.id,'Contacted')});
wrap('addNote',async d=>{await autoStage(d.id,'Contacted');if($('#ov')&&!$('#ov').hidden)openLead(d.id)});

/* checkbox / file inputs */
document.addEventListener('change',async e=>{const t=e.target;
  if(t.name&&t.name.startsWith('role_')&&t.closest('#userform')){const rs=checkedRoles();$('#permbox').outerHTML=permBox({role:rs[0]||'sales',roles:rs.slice(1)});return}
  if(t.dataset&&t.dataset.duty!==undefined){const m=ME();const duty=dutiesOf(m)[+t.dataset.duty];
    const dd=Object.assign({},m.dutyDone||{});const day=today();const list=new Set(dd[day]||[]);t.checked?list.add(duty):list.delete(duty);dd[day]=[...list];
    Object.keys(dd).forEach(k=>{if(k<addDays(day,-7))delete dd[k]});m.dutyDone=dd;await put('team',m);return}
  if(t.id==='impfile'&&t.files[0]){await importCSV(t.files[0],($('#impsrc')||{}).value||'Other');t.value='';return}
  if(t.id==='ordfiles'&&t.files.length){toast('Uploading photos…');const n=await addPhotos([...t.files],{order:t.dataset.order});toast(n+' photos added');openOrder(t.dataset.order);return}
  if(t.id==='ordaud'&&t.files[0]){const o=by('orders',t.dataset.order);const ok=await saveVoice(o.lead||'','order',t.files[0],{order:o.id});if(ok)openOrder(o.id);return}
  if(t.id==='sitefiles'&&t.files.length){const m=by('meetings',t.dataset.visit);toast('Uploading photos…');const n=await addPhotos([...t.files],{visit:m.id,lead:m.lead||''});toast(n+' photos added');openVisit(m.id);return}
  if(t.id==='att_loc'){ST.attLoc=t.checked;return}
  if(t.id==='spf_shot'){const n=$('#spf_shotname');if(n)n.textContent=t.files[0]?t.files[0].name:'';return}
  if(t.id==='spf_sup'){const po=$('#spf [name=po]');if(po)po.innerHTML=opts(D.settings.filter(p=>p.kind==='po'&&(!t.value||p.sup===t.value)).map(p=>[p.id,p.no+' · '+money(p.amount)]),'','On account (no specific order)');return}
  if(t.id==='sup_pick'){const s=supplierList()[+t.value];const o=by('orders',t.dataset.order);if(!s)return;$('#sup_name').value=s.name;$('#sup_wa').value=s.wa||'';$('#sup_msg').value=orderMsg(o,s.name,ME().name,company());
    if(s.group&&!s.wa)toast('Saved group: use Choose chat or group, then pick it in WhatsApp');return}
});

export { wireEnquiry };
