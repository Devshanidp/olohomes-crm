// admin
import { topbar } from '../app/render.js';
import { ROLES } from '../lib/constants.js';
import { CFG, ST } from '../lib/session.js';
import { D, by } from '../lib/store.js';
import { ago, av, esc, ico, money } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { fld, inp, modal, opts } from '../ui/modal.js';

VIEWS.admin=()=>{
  const tab=ST.tab.admin||'team';const cf=CFG();
  const tabs=[['team','Team'],['company','Company'],['backup','Backup & data'],['domain','Domain']];
  let body='';
  if(tab==='team')body=`<div class="card tblw"><table><thead><tr><th>Person</th><th>Mobile (login)</th><th>Role</th><th class="num">Monthly target</th><th>Active</th><th></th></tr></thead><tbody>${D.team.map(t=>`<tr><td><div class="row" style="flex-wrap:nowrap">${av(t.name,t.id)}<b>${esc(t.name)}</b></div></td><td>${esc(t.mobile)}</td><td>${(ROLES.find(r=>r[0]===t.role)||[0,t.role])[1]}</td><td class="num">${money(t.target)}</td><td><button class="sw ${t.active!==false?'on':''}" data-act="toggleUser" data-id="${t.id}" aria-label="Active"></button></td><td><button class="btn sm" data-act="editUser" data-id="${t.id}">${ico('edit')}Edit</button></td></tr>`).join('')}</tbody></table></div><p class="note" style="margin-top:12px">Each person logs in with their own mobile number and PIN and sees only their own leads, orders and reminders. Managers and admins see the whole team.</p>`;
  if(tab==='company')body=`<div class="card" style="max-width:520px">${fld('Company name',`<input id="co_name" class="search" value="${esc(cf.company)}">`)}${fld('Default monthly target per person (₹)',`<input id="co_target" type="number" class="search" value="${esc(cf.target)}">`)}<button class="btn pri" data-act="saveCompany">Save</button></div>`;
  if(tab==='backup')body=`<div class="grid g2" style="align-items:start"><div class="card"><h3>Backup</h3><p style="margin:0 0 10px;color:var(--muted)">Last backup: ${cf.lastBackup?ago(cf.lastBackup):'never'}. Save the file, then upload it to your Google Drive folder.</p><div class="row"><button class="btn pri" data-act="backup">${ico('down')}Download backup</button><label class="btn" style="cursor:pointer">Restore from file<input type="file" id="restoref" accept=".json" hidden></label></div></div>
  <div class="card"><h3>Example data</h3><p style="margin:0 0 10px;color:var(--muted)">Load sample products, leads and orders to train the team, then remove them in one click.</p><div class="row"><button class="btn" data-act="loadSample">Load example data</button><button class="btn red" data-act="clearSample">Remove example data</button></div></div></div>`;
  if(tab==='domain')body=`<div class="card" style="max-width:720px"><h3>Connect your domain</h3><p>This CRM is live on its own link now. To use an address like <b>crm.olohomes.com</b>:</p><ol style="padding-left:20px;line-height:1.8"><li>Buy or open your domain with your registrar.</li><li>Move the CRM to hosting that supports custom domains (the build is a single page, so any static host works).</li><li>Add a CNAME record for <b>crm</b> pointing to the host's address.</li><li>Keep the shared database connected so the team's data comes along.</li></ol><p class="note">Tell me the host you choose and I will prepare the files and exact DNS entries.</p></div>`;
  return topbar('Admin panel','People, company, backups and domain',tab==='team'?`<button class="btn pri" data-act="newUser">${ico('plus')}Add team member</button>`:'')+`<div class="tabs" style="margin-bottom:14px">${tabs.map(t=>`<button class="tab ${tab===t[0]?'on':''}" data-act="tab" data-k="admin" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>`+body+(tab==='team'?'':'')};
function openUserForm(id){
  const t=id?by('team',id):{role:'sales',target:CFG().target};
  modal(`<h2>${id?'Edit person':'Add team member'}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  ${fld('Full name',inp('name',t.name,'text','','required'))}<div class="row">${fld('Mobile number (login)',inp('mobile',t.mobile,'tel','','inputmode="numeric"'))}${fld('Role',`<select name="role">${opts(ROLES,t.role)}</select>`)}</div>
  <div class="row">${fld(id?'New PIN (leave blank to keep)':'4-digit PIN',inp('pin','','password','','inputmode="numeric" maxlength="4"'))}${fld('Monthly target (₹)',inp('target',t.target,'number'))}</div>
  <div class="row"><button class="btn pri" data-act="saveUser" data-id="${id||''}">Save</button><button class="btn" data-act="closeM">Cancel</button></div>`)}

export { openUserForm };
