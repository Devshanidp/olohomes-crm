// admin
import { topbar } from '../app/render.js';
import { AREAS, DEPTS, LEVELS, ROLES, deptAccess } from '../lib/constants.js';
import { CFG, ST, accessOf } from '../lib/session.js';
import { D, by } from '../lib/store.js';
import { ago, av, esc, ico, money } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { fld, inp, modal, opts } from '../ui/modal.js';

VIEWS.admin=()=>{
  const tab=ST.tab.admin||'team';const cf=CFG();
  const tabs=[['team','Team'],['company','Company'],['backup','Backup & data'],['domain','Domain']];
  let body='';
  const lbl=(list,k)=>(list.find(r=>r[0]===k)||[0,k||''])[1];
  if(tab==='team')body=`<div class="card tblw"><table><thead><tr><th>Person</th><th>Mobile (login)</th><th>Department</th><th>Role</th><th class="num">Monthly target</th><th>Active</th><th></th></tr></thead><tbody>${D.team.map(t=>`<tr><td><div class="row" style="flex-wrap:nowrap">${av(t.name,t.id)}<div><b>${esc(t.name)}</b>${t.title?`<br><small style="color:var(--muted)">${esc(t.title)}</small>`:''}</div></div></td><td>${esc(t.mobile)}</td><td>${esc(lbl(DEPTS,t.dept))||'<span style="color:var(--muted)">–</span>'}</td><td>${lbl(ROLES,t.role)}</td><td class="num">${money(t.target)}</td><td><button class="sw ${t.active!==false?'on':''}" data-act="toggleUser" data-id="${t.id}" aria-label="Active"></button></td><td><div class="row" style="flex-wrap:nowrap;justify-content:flex-end"><button class="btn sm" data-act="editUser" data-id="${t.id}">${ico('edit')}Edit</button>${t.id!==ST.me?`<button class="btn sm red" data-act="delUser" data-id="${t.id}" aria-label="Delete ${esc(t.name)}">${ico('trash')}</button>`:''}</div></td></tr>`).join('')}</tbody></table></div><p class="note" style="margin-top:12px">Each person logs in with their own mobile number and password and sees only their own leads, orders and reminders. Managers and admins see the whole team. Use Edit to choose what each person can open and change.</p>`;
  if(tab==='company')body=`<div class="card" style="max-width:520px">${fld('Company name',`<input id="co_name" class="search" value="${esc(cf.company)}">`)}${fld('Default monthly target per person (₹)',`<input id="co_target" type="number" class="search" value="${esc(cf.target)}">`)}<button class="btn pri" data-act="saveCompany">Save</button></div>`;
  if(tab==='backup')body=`<div class="grid g2" style="align-items:start"><div class="card"><h3>Backup</h3><p style="margin:0 0 10px;color:var(--muted)">Last backup: ${cf.lastBackup?ago(cf.lastBackup):'never'}. Save the file, then upload it to your Google Drive folder.</p><div class="row"><button class="btn pri" data-act="backup">${ico('down')}Download backup</button><label class="btn" style="cursor:pointer">Restore from file<input type="file" id="restoref" accept=".json" hidden></label></div></div>
  <div class="card"><h3>Example data</h3><p style="margin:0 0 10px;color:var(--muted)">Load sample products, leads and orders to train the team, then remove them in one click.</p><div class="row"><button class="btn" data-act="loadSample">Load example data</button><button class="btn red" data-act="clearSample">Remove example data</button></div></div></div>`;
  if(tab==='domain')body=`<div class="card" style="max-width:720px"><h3>Connect your domain</h3><p>This CRM is live on its own link now. To use an address like <b>crm.olohomes.com</b>:</p><ol style="padding-left:20px;line-height:1.8"><li>Buy or open your domain with your registrar.</li><li>Move the CRM to hosting that supports custom domains (the build is a single page, so any static host works).</li><li>Add a CNAME record for <b>crm</b> pointing to the host's address.</li><li>Keep the shared database connected so the team's data comes along.</li></ol><p class="note">Tell me the host you choose and I will prepare the files and exact DNS entries.</p></div>`;
  return topbar('Admin panel','People, company, backups and domain',tab==='team'?`<button class="btn pri" data-act="newUser">${ico('plus')}Add team member</button>`:'')+`<div class="tabs" style="margin-bottom:14px">${tabs.map(t=>`<button class="tab ${tab===t[0]?'on':''}" data-act="tab" data-k="admin" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>`+body+(tab==='team'?'':'')};
function permFields(access){
  return `<div class="grid g2" style="gap:0 10px">${AREAS.map(a=>fld(esc(a[1]),`<select name="perm_${a[0]}">${opts(LEVELS,access[a[0]])}</select>`)).join('')}</div>`}
function openUserForm(id){
  const t=id?by('team',id):{role:'sales',dept:'sales',target:CFG().target,active:true};
  const access={};AREAS.forEach(a=>access[a[0]]=id?accessOf(Object.assign({},t,{role:t.role==='admin'?'sales':t.role}),a[0]):deptAccess(t.dept)[a[0]]);
  modal(`<form id="userform" data-id="${id||''}" onsubmit="return false"><h2>${id?'Edit team member':'New team member'}<button type="button" class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  ${fld('Name',inp('name',t.name,'text','','required'))}
  <div class="row">${fld('Department',`<select name="dept">${opts(DEPTS,t.dept||'',t.dept?null:'Choose department')}</select>`)}${fld('Job title (e.g. Sales Coordinator)',inp('title',t.title))}</div>
  <div class="row">${fld('Mobile number (login)',inp('mobile',t.mobile,'tel','','inputmode="numeric"'))}${fld(id?'New password (leave blank to keep)':'Login password (at least 6 characters)',inp('pin','','password','','autocomplete="new-password"'))}</div>
  <div class="row">${fld('Role',`<select name="role">${opts(ROLES,t.role)}</select>`)}${fld('Status',`<select name="status">${opts([['active','Active'],['inactive','Inactive']],t.active===false?'inactive':'active')}</select>`)}</div>
  ${fld('Monthly target (₹)',inp('target',t.target,'number'))}
  <h3 style="color:var(--accent);margin:14px 0 6px;font-size:16px">What this person can do</h3>
  <p style="color:var(--muted);margin:0 0 10px;font-size:13px">Starts from the usual access for the department. Change any area to give more or less. Admins can always do everything. Only Admins manage the Team and Admin panel.</p>
  <div id="permbox">${permFields(access)}</div>
  <p style="color:var(--muted);margin:4px 0 10px;font-size:13px">This person signs in on their own phone with the mobile number and password above.</p>
  <button type="button" class="btn" data-act="resetPerms">Reset access to department defaults</button>
  <div class="row" style="justify-content:flex-end;margin-top:14px">${id&&id!==ST.me?`<button type="button" class="btn red" data-act="delUser" data-id="${id}" style="margin-right:auto">${ico('trash')}Delete</button>`:''}<button type="button" class="btn" data-act="closeM">Cancel</button><button type="button" class="btn pri" data-act="saveUser" data-id="${id||''}">Save</button></div></form>`)}
function openDeleteUser(id){
  const t=by('team',id);if(!t)return;
  const owned=['leads','orders','tasks','meetings'].reduce((n,c)=>n+D[c].filter(x=>x.owner===id).length,0);
  const others=D.team.filter(x=>x.id!==id);
  modal(`<h2>Delete ${esc(t.name)}?<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <p>They will no longer be able to log in, and they will be removed from the team list. This cannot be undone. To stop them logging in for a while, set them to Inactive instead.</p>
  ${owned?`<p>${owned} lead${owned===1?'':'s'}, orders, reminders and meetings are assigned to them.</p>${fld('Move their work to',`<select id="du_to">${opts(others.filter(x=>x.active!==false).map(x=>[x.id,x.name]),ST.me)}</select>`)}`:''}
  <div class="row"><button class="btn red" data-act="delUserYes" data-id="${id}">${ico('trash')}Delete team member</button><button class="btn" data-act="closeM">Keep</button></div>`)}

export { openUserForm, openDeleteUser, permFields };