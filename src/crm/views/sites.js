// Site visits: site measurement, home visit, site work check and delivery & install.
// Each visit has a status (Planned, Done, Pending, Cancelled), site updates, photos, measurements and room sketches.
import { topbar } from '../app/render.js';
import { SITE_ST, SITE_TYPES } from '../lib/constants.js';
import { waLink } from '../lib/leadHelpers.js';
import { EXAMPLE } from '../lib/sketch.js';
import { ME, ST, company, isMgr, myMeets, userName } from '../lib/session.js';
import { D, by } from '../lib/store.js';
import { ago, esc, fdate, ico, today } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { modal } from '../ui/modal.js';

const isSite=m=>SITE_TYPES.includes(m.type);
// A planned visit whose date has passed shows as Pending until someone marks it Done or reschedules it.
const visitSt=m=>{const s=m.status||'Planned';return s==='Planned'&&m.date&&m.date<today()?'Pending':s};
const stCls=s=>({Planned:'blue',Done:'teal',Pending:'red',Cancelled:''}[s]||'');
const sitePhotos=id=>D.photos.filter(p=>p.visit===id);

VIEWS.sites=()=>{
  const all=myMeets().filter(isSite);const tab=ST.tab.sites||'upcoming';const mk=today().slice(0,7);
  const pend=all.filter(m=>visitSt(m)==='Pending');
  let ls=tab==='upcoming'?all.filter(m=>visitSt(m)==='Planned'):tab==='pending'?pend:tab==='done'?all.filter(m=>visitSt(m)==='Done'):all;
  ls=ls.slice().sort((a,b)=>tab==='upcoming'?(a.date+a.time).localeCompare(b.date+b.time):(b.date+b.time).localeCompare(a.date+a.time));
  const kpi=(t,n,c)=>`<div class="card kpi"><span>${t}</span><b ${c?`style="color:${c}"`:''}>${n}</b></div>`;
  return topbar('Site visits','Measurements, site work checks and installations',`<button class="btn pri" data-act="newSite">${ico('plus')}Schedule site visit</button>`)+
  `<div class="grid g4" style="margin-bottom:14px">${kpi('Today',all.filter(m=>m.date===today()&&visitSt(m)!=='Cancelled').length)}${kpi('Upcoming',all.filter(m=>visitSt(m)==='Planned').length)}${kpi('Pending',pend.length,pend.length?'var(--red)':'')}${kpi('Done this month',all.filter(m=>visitSt(m)==='Done'&&(m.date||'').slice(0,7)===mk).length)}</div>
  <div class="tabs" style="margin-bottom:12px">${[['upcoming','Upcoming'],['pending','Pending'],['done','Done'],['all','All']].map(t=>`<button class="tab ${tab===t[0]?'on':''}" data-act="tab" data-k="sites" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>
  <div class="card">${ls.length?ls.map(m=>{const l=m.lead?by('leads',m.lead):null;const s=visitSt(m);const ph=sitePhotos(m.id);
   return `<div class="sw-row click" data-act="visit" data-id="${m.id}" style="cursor:pointer"><div style="flex:0 0 74px"><b style="font-family:var(--fd)">${fdate(m.date)}</b><small>${esc(m.time||'')}</small></div>
   <div><b>${esc(l?l.name:m.title)}</b><small>${esc(m.type)}${m.place?' · '+esc(m.place):''}${isMgr()?' · '+esc(userName(m.owner)):''}${(m.updates||[]).length?' · '+m.updates.length+' updates':''}${ph.length?' · '+ph.filter(p=>!p.sketch).length+' photos · '+ph.filter(p=>p.sketch).length+' sketches':''}</small></div>
   <span class="pill ${stCls(s)}">${s}</span></div>`}).join(''):`<div class="empty"><b>${tab==='pending'?'Nothing pending':'No site visits here'}</b>Schedule a site measurement from a lead or with the button above.</div>`}</div>
  <p class="note" style="margin-top:12px">A planned visit that is not marked <b>Done</b> after its date moves to <b>Pending</b>. Open a visit to add updates, photos, measurements and a room sketch.</p>`};

function openVisit(id){
  const m=by('meetings',id);if(!m)return;const l=m.lead?by('leads',m.lead):null;const s=visitSt(m);const ph=sitePhotos(id);
  const upd=`Hi ${l?l.name.split(' ')[0]:''}, update on your ${company()} site visit (${m.type}, ${fdate(m.date)}): ${s==='Done'?'completed':s.toLowerCase()}. ${(m.updates||[])[0]?m.updates[0].text:''} – ${ME().name}`;
  modal(`<h2>${esc(m.type)} · ${esc(l?l.name:m.title)} <span class="pill ${stCls(s)}" style="margin-left:10px">${s}</span><button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="tabs" style="margin-bottom:12px">${SITE_ST.map(x=>`<button class="tab ${(m.status||'Planned')===x?'on':''}" data-act="siteStatus" data-id="${id}" data-s="${x}">${x==='Done'?'Mark done':x}</button>`).join('')}</div>
  <div class="row" style="margin-bottom:12px"><span><b>${fdate(m.date)} ${esc(m.time||'')}</b> · ${esc(m.place||'No address')} · ${esc(userName(m.owner))}</span><span class="sp"></span>
   ${l?`<a class="btn sm wa" href="${waLink(l.phone,upd)}" target="_blank" rel="noopener" data-act="siteWa" data-id="${id}">${ico('msg')}Update customer</a><button class="btn sm" data-act="lead" data-id="${l.id}">${ico('users')}Lead</button>`:''}
   <button class="btn sm" data-act="editMeet" data-id="${id}">${ico('edit')}Reschedule / edit</button></div>
  <div class="grid g2" style="align-items:start"><div>
   <div class="card" style="background:var(--surface2);box-shadow:none;margin-bottom:12px"><h3>Measurements</h3>
    <textarea id="site_meas" class="search" rows="4" placeholder="Room-wise sizes, wall lengths, ceiling height, plug points, plumbing…">${esc(m.meas||'')}</textarea>
    <div class="row" style="margin-top:8px"><button class="btn dark" data-act="saveMeas" data-id="${id}">Save measurements</button></div></div>
   <div class="card" style="background:var(--surface2);box-shadow:none"><h3>Site updates<span class="r">${(m.updates||[]).length}</span></h3>
    <div class="row" style="margin-bottom:10px;flex-wrap:nowrap"><input id="site_upd" class="search" placeholder="e.g. Measurement done, client wants loft in wardrobe" style="flex:1"><button class="btn pri" data-act="siteUpdate" data-id="${id}">Add</button></div>
    <div class="tl">${(m.updates||[]).map(u=>`<div class="it"><b>${esc(u.text)}</b><br><small>${esc(userName(u.by))} · ${ago(u.t)}</small></div>`).join('')||'<small style="color:var(--muted)">No updates yet.</small>'}</div></div></div>
  <div>
   <div class="card" style="background:var(--surface2);box-shadow:none;margin-bottom:12px"><h3>Room sketches<span class="r"><button class="btn sm pri" data-act="sketch" data-id="${id}">${ico('edit')}New sketch</button></span></h3>
    <div class="grid g2">${ph.filter(p=>p.sketch).map(p=>`<div><img src="${p.data}" alt="Room sketch" style="width:100%;border-radius:8px;border:1px solid var(--line);background:#fff"><small>${esc(p.caption||'')} <a href="#" data-act="delSitePhoto" data-id="${p.id}" data-visit="${id}">delete</a></small></div>`).join('')||'<small style="color:var(--muted)">Draw by hand or type the room size and the CRM draws the plan.</small>'}</div></div>
   <div class="card" style="background:var(--surface2);box-shadow:none"><h3>Site photos<span class="r"><label class="btn sm" style="cursor:pointer">${ico('plus')}Add photos<input type="file" id="sitefiles" data-visit="${id}" accept="image/*" multiple hidden></label></span></h3>
    <div class="grid g3">${ph.filter(p=>!p.sketch).map(p=>`<div><img src="${p.data}" alt="Site photo" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px"><small><a href="#" data-act="delSitePhoto" data-id="${p.id}" data-visit="${id}">delete</a></small></div>`).join('')||'<small style="color:var(--muted)">Photos of walls, corners, electrical and plumbing points.</small>'}</div></div></div></div>`,true)}

function openSketch(id){
  const m=by('meetings',id);
  modal(`<h2>Room sketch<button class="btn sm x" data-act="visit" data-id="${id}" aria-label="Back">${ico('x')}</button></h2>
  <div class="grid g2" style="align-items:start;grid-template-columns:minmax(220px,1fr) 2fr">
   <div><div class="field"><label>Type the room (feet)</label><textarea id="sk_cmd" class="search" rows="9" style="font-family:monospace">${esc(m.sketchCmd||EXAMPLE)}</textarea></div>
    <small style="color:var(--muted);line-height:1.6;display:block">room 12x10 · door S 1 3 · window N 4 4<br>wardrobe W 1 7 2 <i>(wall, from, length, depth)</i><br>bed 6x6.5 at 4,2 · note text<br>Walls: N top, S bottom, W left, E right</small>
    <p id="sk_err" style="color:var(--red);font-size:12px;min-height:16px"></p>
    ${'<div class="field"><label>Sketch name</label><input id="sk_name" class="search" placeholder="e.g. Master bedroom"></div>'}</div>
   <div><canvas id="sk_cv" width="760" height="540" style="width:100%;border:1px solid var(--line);border-radius:10px;background:#fff;touch-action:none;cursor:crosshair"></canvas>
    <div class="row" style="margin-top:8px"><span>Draw on the plan:</span><button class="btn sm on" data-act="skPen" data-c="#1f2433">Pen</button><button class="btn sm" data-act="skPen" data-c="#d4433b">Red</button><button class="btn sm" data-act="skPen" data-c="#3a6dd8">Blue</button><button class="btn sm" data-act="skUndo">Undo</button><button class="btn sm" data-act="skClear">Clear drawing</button><span class="sp"></span><button class="btn pri" data-act="saveSketch" data-id="${id}">Save sketch</button></div></div></div>`,true)}

export { isSite, visitSt, openVisit, openSketch };
