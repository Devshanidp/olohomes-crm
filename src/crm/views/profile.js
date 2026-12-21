// My profile: who I am, my roles, duties, what I can see and do, and my message templates
import { topbar } from '../app/render.js';
import { AREAS } from '../lib/constants.js';
import { ME, isAdmin, isOwner, permOf, scopeOf } from '../lib/session.js';
import { D } from '../lib/store.js';
import { dutiesOf, roleIdsOf, roleById } from '../lib/roles.js';
import { tplsFor } from '../lib/templates.js';
import { av, esc, ico, money, today } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';

const LV={none:'No access',view:'View only',edit:'View and edit'};
VIEWS.profile=()=>{
  const m=ME();const ds=dutiesOf(m);const done=(m.dutyDone||{})[today()]||[];
  const mine=D.leads.filter(l=>l.owner===m.id);
  return topbar('My profile',esc(m.designation||''))+
  `<div class="grid g2" style="align-items:start"><div class="grid" style="align-content:start">
   <div class="card"><div class="row" style="flex-wrap:nowrap;gap:14px">${av(m.name,m.id).replace('class="av"','class="av" style="width:56px;height:56px;font-size:20px"')}<div><h3 style="margin:0">${esc(m.name)}${isOwner()?' <span class="pill amber">Owner</span>':''}</h3><small style="color:var(--muted)">${esc(m.designation||'')} · ${esc(m.mobile)}</small><div class="row" style="gap:6px;margin-top:6px">${roleIdsOf(m).map(r=>`<span class="pill teal">${esc((roleById(r)||{name:r}).name)}</span>`).join('')}</div></div></div>
    <div class="grid g3" style="margin-top:14px"><div class="kpi"><span>My open leads</span><b>${mine.filter(l=>!['Won','Lost'].includes(l.stage)).length}</b></div><div class="kpi"><span>Won</span><b>${mine.filter(l=>l.stage==='Won').length}</b></div><div class="kpi"><span>Monthly target</span><b>${money(m.target)}</b></div></div></div>
   <div class="card"><h3>My duties today<span class="r">${done.length}/${ds.length} done</span></h3>${dutyList(m)}</div></div>
   <div class="grid" style="align-content:start">
   <div class="card"><h3>What I can see and do<span class="r">${scopeOf(m)==='all'?'Whole team’s records':'My own records'}</span></h3>
    ${isAdmin()?'<p class="note">Admin: everything.</p>':`<div class="mini">${AREAS.map(a=>{const v=permOf(m,a[0]);return `<div class="li"><div><b>${esc(a[1])}</b></div><span class="pill ${v==='edit'?'teal':v==='view'?'blue':''}">${LV[v]}</span></div>`}).join('')}</div>`}</div>
   <div class="card"><h3>My WhatsApp templates</h3>${tplsFor(m,isAdmin()).map(t=>`<div class="sw-row"><div><b>${esc(t.name)}</b><small>${esc(t.text)}</small></div></div>`).join('')||'<div class="empty">No templates for your role.</div>'}</div></div></div>`};

// Duty checklist (ticks reset every day)
function dutyList(m){const ds=dutiesOf(m);const done=(m.dutyDone||{})[today()]||[];
  return ds.length?`<div class="mini">${ds.map((d,i)=>`<label class="li" style="cursor:pointer"><input type="checkbox" data-duty="${i}" ${done.includes(d)?'checked':''}><div><b style="${done.includes(d)?'text-decoration:line-through;color:var(--muted)':''}">${esc(d)}</b></div></label>`).join('')}</div>`:'<div class="empty">No duties set. Ask the owner to add them to your role.</div>'}

export { dutyList };
