// admin
import { topbar } from '../app/render.js';
import { AREAS, LEVELS, SCOPES } from '../lib/constants.js';
import { CFG, ST, isOwner, ownerId, permOf, scopeOf } from '../lib/session.js';
import { D, LOCAL, by } from '../lib/store.js';
import { HOMEFY_TEAM, allRoles, isAdminT, roleById, roleIdsOf, roleNames, rolePerm, roleScope } from '../lib/roles.js';
import { TPLS } from '../lib/templates.js';
import { supTpl } from '../lib/supplier.js';
import { ago, av, esc, ico, money } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { fld, inp, modal, opts } from '../ui/modal.js';
import { captureTab } from './capture.js';
import { MODULES, modOn } from '../lib/modules.js';

const LV={none:'—',view:'View',edit:'Edit'};
VIEWS.admin=()=>{
  const tab=ST.tab.admin||'team';const cf=CFG();const own=isOwner();
  const tabs=[['team','Team'],...(own?[['modules','Modules']]:[]),['roles','Roles & access'],['templates','WhatsApp templates'],['capture','Lead capture'],['company','Company'],['backup','Backup & data'],['domain','Domain']];
  let body='';
  if(tab==='team'){
    const missing=HOMEFY_TEAM.filter(h=>!D.team.some(t=>t.name.trim().toLowerCase()===h.name.toLowerCase()));
    body=(missing.length?`<div class="card" style="margin-bottom:14px"><h3>Add the team<span class="r">roles and duties are filled in; you add the mobile number and PIN</span></h3><div class="row">${missing.map(h=>`<button class="btn" data-act="quickAdd" data-n="${esc(h.name)}">${ico('plus')}${esc(h.name)} · ${esc(h.designation)}</button>`).join('')}</div></div>`:'')+
    `<div class="card tblw"><table><thead><tr><th>Person</th><th>Mobile (login)</th><th>Roles</th><th>Access</th><th class="num">Monthly target</th><th>Active</th><th></th></tr></thead><tbody>${D.team.map(t=>`<tr><td><div class="row" style="flex-wrap:nowrap">${av(t.name,t.id)}<div><b>${esc(t.name)}</b>${t.id===ownerId()?' <span class="pill amber">Owner</span>':''}<br><small style="color:var(--muted)">${esc(t.designation||'')}</small></div></div></td><td>${esc(t.mobile)}</td><td>${roleIdsOf(t).map(r=>`<span class="pill">${esc((roleById(r)||{name:r}).name)}</span>`).join(' ')}</td><td><small>${accessSummary(t)}</small></td><td class="num">${money(t.target)}</td><td><button class="sw ${t.active!==false?'on':''}" data-act="toggleUser" data-id="${t.id}" aria-label="Active"></button></td><td><div class="row" style="flex-wrap:nowrap;gap:6px"><button class="btn sm" data-act="editUser" data-id="${t.id}">${ico('edit')}Edit</button>${t.id!==ST.me?`<button class="btn sm red" data-act="delUser" data-id="${t.id}" aria-label="Delete ${esc(t.name)}">${ico('trash')}</button>`:''}</div></td></tr>`).join('')}</tbody></table></div><p class="note" style="margin-top:12px">Each person logs in with their own mobile number and PIN. A person can hold several roles (for example Admin + Sales executive) and gets the highest access of all of them. Use <b>Edit</b> to change roles, duties or give one person extra or less access.</p>`}
  if(tab==='roles'){const rs=allRoles();
    body=`<p class="note" style="margin:0 0 12px">${own?'You are the owner: you can change what each role can see and do, its duties, and add new roles. Changes apply to everyone with that role straight away.':'Only the owner can change roles. You can see them here.'}</p>
    <div class="card tblw" style="margin-bottom:14px"><table><thead><tr><th>Area</th>${rs.map(r=>`<th>${esc(r.name)}</th>`).join('')}</tr></thead><tbody>
    <tr><td><b>Sees records of</b></td>${rs.map(r=>`<td>${r.admin?'Everyone':r.scope==='all'?'Whole team':'Own only'}</td>`).join('')}</tr>
    ${AREAS.map(a=>`<tr><td>${esc(a[1])}</td>${rs.map(r=>{const v=r.admin?'edit':(r.perms||{})[a[0]]||'none';return `<td><span class="pill ${v==='edit'?'teal':v==='view'?'blue':''}">${LV[v]}</span></td>`}).join('')}</tr>`).join('')}
    <tr><td><b>People</b></td>${rs.map(r=>`<td>${D.team.filter(t=>roleIdsOf(t).includes(r.id)).length}</td>`).join('')}</tr>
    ${own?`<tr><td></td>${rs.map(r=>`<td><button class="btn sm" data-act="editRole" data-id="${r.id}">${ico('edit')}Edit</button></td>`).join('')}</tr>`:''}</tbody></table></div>
    ${own?`<button class="btn pri" data-act="newRole">${ico('plus')}New role</button>`:''}`}
  if(tab==='templates'){const ts=TPLS();
    body=`<p class="note" style="margin:0 0 12px">Each template shows only for the roles you tick. Use {name}, {me}, {company}, {interest}, {stage} and {amount} — they are filled in from the lead.</p>
    <div class="card">${ts.map(x=>`<div class="sw-row"><div style="flex:1"><b>${esc(x.name)}</b> ${(x.roles&&x.roles.length?x.roles:['everyone']).map(r=>`<span class="pill">${esc(r==='everyone'?'Everyone':(roleById(r)||{name:r}).name)}</span>`).join(' ')}<small>${esc(x.text)}</small></div><button class="btn sm" data-act="editTpl" data-id="${x.id}">${ico('edit')}Edit</button></div>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn pri" data-act="editTpl">${ico('plus')}New template</button><button class="btn" data-act="resetTpls">Reset to defaults</button></div>
    <div class="grid g2" style="align-items:start;margin-top:18px"><div class="card"><h3>Supplier order message</h3><p class="note" style="margin:0 0 8px">Sent from an order with <b>Send order to supplier</b>. Use {orderNo}, {supplier}, {customer}, {items}, {notes}, {delivery}, {address}, {photos}, {me}, {company}.</p>
     <textarea id="sup_tpl" class="search" rows="14" style="font-family:monospace">${esc(supTpl())}</textarea>
     <div class="row" style="margin-top:8px"><button class="btn pri" data-act="saveSupTpl">Save</button><button class="btn" data-act="resetSupTpl">Reset</button></div></div>
    <div class="card"><h3>Supplier chats &amp; groups</h3><p class="note" style="margin:0 0 8px">Suppliers added in Accounts &amp; Finance show up too (with their phone number).</p>
     ${(CFG().supChats||[]).map((s,i)=>`<div class="sw-row"><div><b>${esc(s.name)}</b><small>${esc(s.wa||'')}${s.group?' · group link saved':''}</small></div><button class="btn sm red" data-act="delSupChat" data-i="${i}" aria-label="Remove">${ico('trash')}</button></div>`).join('')||'<small style="color:var(--muted)">None saved yet.</small>'}
     <div class="field" style="margin-top:10px"><label>Supplier / group name</label><input id="sc_name" class="search" placeholder="e.g. Plywood supplier group"></div>
     <div class="row">${fld('WhatsApp number',`<input id="sc_wa" class="search" inputmode="numeric" placeholder="10-digit, or leave blank for a group">`)}${fld('Group invite link (optional)',`<input id="sc_group" class="search" placeholder="https://chat.whatsapp.com/…">`)}</div>
     <button class="btn" data-act="addSupChat">${ico('plus')}Add</button></div></div>`}
  if(tab==='modules'&&own)body=`<p class="note" style="margin:0 0 12px">Switch a module off if Olo Homes does not use it. It disappears from everyone's menu; its data is kept and comes back when you switch it on.</p><div class="card">${MODULES.map(m=>`<div class="sw-row"><div><b>${esc(m[1])}</b><small>${esc(m[2])}</small></div><button class="sw ${modOn(m[0])?'on':''}" data-act="modToggle" data-k="${m[0]}" aria-label="${esc(m[1])} on or off"></button></div>`).join('')}</div>`;
  if(tab==='capture')body=captureTab();
  if(tab==='company')body=`<div class="card" style="max-width:520px">${fld('Company name',`<input id="co_name" class="search" value="${esc(cf.company)}">`)}${fld('Default monthly target per person (₹)',`<input id="co_target" type="number" class="search" value="${esc(cf.target)}">`)}<button class="btn pri" data-act="saveCompany">Save</button></div>`;
  if(tab==='backup')body=`<div class="grid g2" style="align-items:start"><div class="card"><h3>Backup</h3><p style="margin:0 0 10px;color:var(--muted)">Last backup: ${cf.lastBackup?ago(cf.lastBackup):'never'}. Save the file, then upload it to your Google Drive folder.</p><div class="row"><button class="btn pri" data-act="backup">${ico('down')}Download backup</button><label class="btn" style="cursor:pointer">Restore from file<input type="file" id="restoref" accept=".json" hidden></label></div></div>
  <div class="card"><h3>Example data</h3><p style="margin:0 0 10px;color:var(--muted)">Load sample products, leads and orders to train the team, then remove them in one click.</p><div class="row"><button class="btn" data-act="loadSample">Load example data</button><button class="btn red" data-act="clearSample">Remove example data</button></div></div></div>`;
  if(tab==='domain')body=`<div class="card" style="max-width:720px"><h3>Connect your domain</h3><p>This CRM is live on its own link now. To use an address like <b>crm.olohomes.in</b>:</p><ol style="padding-left:20px;line-height:1.8"><li>Buy or open your domain with your registrar.</li><li>Move the CRM to hosting that supports custom domains (the build is a single page, so any static host works).</li><li>Add a CNAME record for <b>crm</b> pointing to the host's address.</li><li>Keep the shared database connected so the team's data comes along.</li></ol><p class="note">Tell me the host you choose and I will prepare the files and exact DNS entries.</p></div>`;
  return topbar('Admin panel','People, roles, templates, lead capture and settings',tab==='team'?`<button class="btn pri" data-act="newUser">${ico('plus')}Add team member</button>`:'')+`<div class="tabs" style="margin-bottom:14px">${tabs.map(t=>`<button class="tab ${tab===t[0]?'on':''}" data-act="tab" data-k="admin" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>`+body};
// One-line summary for the team table.
function accessSummary(t){
  if(isAdminT(t))return 'Everything';
  const e=AREAS.filter(a=>permOf(t,a[0])==='edit').length,v=AREAS.filter(a=>permOf(t,a[0])==='view').length;
  const custom=t.perms&&Object.keys(t.perms).length?' · custom':'';
  return `${e} edit · ${v} view only · ${scopeOf(t)==='all'?'whole team':'own records'}${custom}`}

// "What this person can do": starts from their roles; change an area to give this one person more or less.
function permBox(t){
  if(isAdminT(t))return `<div id="permbox" class="perm"><h3>What this person can do</h3><p class="note">Admins can do everything, including managing the team and settings.</p></div>`;
  const sel=(name,list,v,def)=>`<select name="${name}" data-def="${def}">${opts(list,v)}</select>`;
  return `<div id="permbox" class="perm"><h3>What this person can do</h3>
  <p class="perm-sub">Filled in from the roles above (${esc(roleNames(t))}). Change an area only if this one person needs more or less than the role.</p>
  <div class="perm-grid">${fld('Sees records of',sel('scope',SCOPES,scopeOf(t),roleScope(t)))}${AREAS.map(a=>fld(a[1],sel('perm_'+a[0],LEVELS,permOf(t,a[0]),rolePerm(t,a[0])))).join('')}</div>
  <button type="button" class="btn" data-act="resetPerms">Reset to role access</button></div>`}

function roleChecks(t){const own=isOwner();
  return `<div class="field"><label>Roles (tick one or more)</label><div class="row" style="gap:6px 14px">${allRoles().map(r=>{const on=roleIdsOf(t).includes(r.id);const lock=r.admin&&!own;
    return `<label style="display:flex;gap:6px;align-items:center;font-weight:500"><input type="checkbox" name="role_${r.id}" ${on?'checked':''} ${lock?'disabled':''}>${esc(r.name)}</label>`}).join('')}</div>${own?'':'<small style="color:var(--muted)">Only the owner can give or remove the Admin role.</small>'}</div>`}

function openUserForm(id,preset){
  const t=id?by('team',id):Object.assign({role:'sales',target:CFG().target},preset||{});
  if(preset&&preset.roles){t.role=preset.roles[0];t.roles=preset.roles.slice(1)}
  modal(`<div id="userform"><h2>${id?'Edit person':'Add team member'}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="row">${fld('Full name',inp('name',t.name,'text','','required'))}${fld('Designation',inp('designation',t.designation,'text','e.g. Sales Leader'))}</div>
  <div class="row">${fld('Mobile number (login)',inp('mobile',t.mobile,'tel','','inputmode="numeric"'))}${LOCAL?fld(id?'New PIN (leave blank to keep)':'4-digit PIN',inp('pin','','password','','inputmode="numeric" maxlength="4"')):fld(id?'New password (leave blank to keep)':'Login password (6+ characters)',inp('pin','','password','','autocomplete="new-password"'))}${fld('Monthly target (₹)',inp('target',t.target,'number'))}</div>
  ${roleChecks(t)}
  ${fld('Personal duties (one per line, added to the role duties)',`<textarea name="duties" rows="3" placeholder="e.g. Order placing with suppliers">${esc(t.duties||'')}</textarea>`)}
  ${isOwner()?`<label style="display:flex;gap:8px;align-items:center;margin:4px 0 10px"><input type="checkbox" name="owner" ${t.id&&t.id===ownerId()?'checked':''}> Owner (can change roles and give Admin)</label>`:''}
  ${permBox(t)}
  <div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeM">Cancel</button><button class="btn pri" data-act="saveUser" data-id="${id||''}">Save</button></div></div>`,true)}

// Owner: edit one role (name, records scope, area access, duties).
function openRoleForm(id){
  const r=id?roleById(id):{id:'',name:'',scope:'own',perms:{},duties:[]};
  modal(`<div id="roleform"><h2>${id?'Edit role: '+esc(r.name):'New role'}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="row">${fld('Role name',inp('rname',r.name,'text','e.g. Site supervisor','required'))}${r.admin?'':fld('Sees records of',`<select name="rscope">${opts(SCOPES,r.scope||'own')}</select>`)}</div>
  ${r.admin?'<p class="note">Admin roles can do everything.</p>':`<div class="perm-grid">${AREAS.map(a=>fld(a[1],`<select name="rp_${a[0]}">${opts(LEVELS,(r.perms||{})[a[0]]||'none')}</select>`)).join('')}</div>`}
  ${fld('Duties for this role (one per line)',`<textarea name="rduties" rows="5">${esc((r.duties||[]).join('\n'))}</textarea>`)}
  <div class="row" style="justify-content:space-between"><span>${id&&!r.builtin?`<button class="btn red" data-act="delRole" data-id="${id}">${ico('trash')}Delete role</button>`:id&&r.builtin?`<button class="btn" data-act="resetRole" data-id="${id}">Reset to default</button>`:''}</span><span><button class="btn" data-act="closeM">Cancel</button> <button class="btn pri" data-act="saveRole" data-id="${id||''}">Save role</button></span></div></div>`,true)}

function openTplForm(id){
  const x=id?TPLS().find(t=>t.id===id):{name:'',text:'',roles:[]};
  modal(`<div id="tplform"><h2>${id?'Edit template':'New template'}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  ${fld('Template name',inp('tname',x.name,'text','e.g. Site visit reminder'))}
  ${fld('Message',`<textarea name="ttext" rows="5">${esc(x.text)}</textarea>`)}
  <div class="field"><label>Show for roles (none ticked = everyone)</label><div class="row" style="gap:6px 14px">${allRoles().map(r=>`<label style="display:flex;gap:6px;align-items:center;font-weight:500"><input type="checkbox" name="tr_${r.id}" ${(x.roles||[]).includes(r.id)?'checked':''}>${esc(r.name)}</label>`).join('')}</div></div>
  <div class="row" style="justify-content:space-between"><span>${id?`<button class="btn red" data-act="delTpl" data-id="${id}">${ico('trash')}Delete</button>`:''}</span><span><button class="btn" data-act="closeM">Cancel</button> <button class="btn pri" data-act="saveTpl" data-id="${id||''}">Save</button></span></div></div>`,true)}

export { openUserForm, permBox, openRoleForm, openTplForm };
