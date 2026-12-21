// HR & attendance: check in / check out, today's team attendance, monthly register and leave requests.
import { topbar } from '../app/render.js';
import { HR, LEAVE_TYPES, LEAVES, attOf, hm, hours, isHR, lateMin, monthSum, onLeave } from '../lib/hrm.js';
import { ME, ST, userName } from '../lib/session.js';
import { D } from '../lib/store.js';
import { av, esc, fdate, ico, today } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { fld, inp, modal, opts } from '../ui/modal.js';

const lvCls=s=>({Approved:'teal',Rejected:'red',Pending:'amber'}[s]||'');
function myCard(){
  const a=attOf(ST.me);const hr=HR();
  const st=!a?'Not checked in':a.out?'Checked out':'Working';
  return `<div class="card"><h3>Today · ${fdate(today())}<span class="r pill ${a&&!a.out?'teal':''}">${st}</span></h3>
   <div class="row" style="gap:22px;margin-bottom:12px"><div><small>Check in</small><br><b style="font:800 22px var(--fd)">${a?hm(a.in):'--:--'}</b>${a&&lateMin(a)?`<br><span class="pill red">${lateMin(a)} min late</span>`:''}</div><div><small>Check out</small><br><b style="font:800 22px var(--fd)">${a&&a.out?hm(a.out):'--:--'}</b></div><div><small>Hours</small><br><b style="font:800 22px var(--fd)">${hours(a).toFixed(1)}</b></div></div>
   ${!a?`<button class="btn pri" data-act="checkIn" style="width:100%;justify-content:center;padding:14px">${ico('check')}Check in</button>`:!a.out?`<button class="btn dark" data-act="checkOut" style="width:100%;justify-content:center;padding:14px">${ico('out')}Check out</button>`:'<p class="note">Done for today. Thank you!</p>'}
   <label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-size:13px"><input type="checkbox" id="att_loc" ${ST.attLoc?'checked':''}> Add my location (for site work)</label>
   ${a&&a.loc?`<small style="color:var(--muted)">Location saved: <a href="https://maps.google.com/?q=${a.loc}" target="_blank" rel="noopener">open map</a></small>`:''}
   <p class="note" style="margin-top:10px">Office time ${hr.start} – ${hr.end}. Late after ${hr.grace} minutes.</p></div>`}

VIEWS.hrm=()=>{
  const tab=ST.tab.hrm||'today';const hr=isHR();const mk=ST.hrMonth||today().slice(0,7);
  const ppl=D.team.filter(t=>t.active!==false);
  const tabs=[['today','Attendance'],['month','Monthly register'],['leave','Leave']].filter(t=>hr||t[0]!=='month');
  let body='';
  if(tab==='today'){const rows=ppl.map(t=>{const a=attOf(t.id);const lv=onLeave(t.id,today());return {t,a,lv}});
    const pres=rows.filter(r=>r.a).length,late=rows.filter(r=>r.a&&lateMin(r.a)).length,lv=rows.filter(r=>r.lv).length;
    body=`<div class="grid g2" style="align-items:start">${myCard()}
    ${hr?`<div class="card"><h3>Team today<span class="r">${pres} in · ${late} late · ${lv} on leave · ${ppl.length-pres-lv} not in</span></h3>${rows.map(r=>`<div class="sw-row"><div class="row" style="flex-wrap:nowrap;gap:8px">${av(r.t.name,r.t.id)}<div><b>${esc(r.t.name)}</b><small>${esc(r.t.designation||'')}</small></div></div><span class="sp"></span>
     ${r.a?`<small>${hm(r.a.in)} – ${r.a.out?hm(r.a.out):'working'}</small> ${lateMin(r.a)?`<span class="pill red">late ${lateMin(r.a)}m</span>`:'<span class="pill teal">present</span>'}${r.a.loc?` <a href="https://maps.google.com/?q=${r.a.loc}" target="_blank" rel="noopener">${ico('pin')}</a>`:''}`:r.lv?`<span class="pill amber">${esc(r.lv.type)}</span>`:'<span class="pill">not in</span>'}</div>`).join('')}</div>`:`<div class="card"><h3>This month</h3>${(s=>`<div class="grid g2"><div class="kpi"><span>Days present</span><b>${s.present}</b></div><div class="kpi"><span>Late days</span><b>${s.late}</b></div><div class="kpi"><span>Hours</span><b>${s.hours.toFixed(0)}</b></div><div class="kpi"><span>Leave days</span><b>${s.leave}</b></div></div>`)(monthSum(ST.me,today().slice(0,7)))}</div>`}</div>`}
  if(tab==='month'&&hr){
    body=`<div class="row" style="margin-bottom:12px"><input type="month" class="search" data-set="hrMonth" value="${mk}" style="max-width:180px"></div>
    <div class="card tblw"><table><thead><tr><th>Person</th><th class="num">Days present</th><th class="num">Late days</th><th class="num">Hours</th><th class="num">Leave days</th></tr></thead><tbody>${ppl.map(t=>{const s=monthSum(t.id,mk);return `<tr><td><b>${esc(t.name)}</b><br><small style="color:var(--muted)">${esc(t.designation||'')}</small></td><td class="num">${s.present}</td><td class="num" style="${s.late?'color:var(--red)':''}">${s.late}</td><td class="num">${s.hours.toFixed(1)}</td><td class="num">${s.leave}</td></tr>`}).join('')}</tbody></table></div>
    <div class="row" style="margin-top:12px"><button class="btn" data-act="exportAtt">${ico('down')}Export attendance</button></div>`}
  if(tab==='leave'){const ls=LEAVES().filter(l=>hr||l.by===ST.me);
    body=`<div class="card">${ls.length?ls.map(l=>`<div class="sw-row"><div><b>${esc(userName(l.by))} · ${esc(l.type)}</b><small>${fdate(l.from)}${l.to!==l.from?' – '+fdate(l.to):''}${l.reason?' · '+esc(l.reason):''}${l.decidedBy?' · '+esc(l.status)+' by '+esc(userName(l.decidedBy)):''}</small></div><span class="pill ${lvCls(l.status)}">${l.status}</span>
     ${hr&&l.status==='Pending'?`<button class="btn sm pri" data-act="leaveDecide" data-id="${l.id}" data-s="Approved">Approve</button><button class="btn sm red" data-act="leaveDecide" data-id="${l.id}" data-s="Rejected">Reject</button>`:''}${l.by===ST.me&&l.status==='Pending'?`<button class="btn sm" data-act="leaveCancel" data-id="${l.id}">Cancel</button>`:''}</div>`).join(''):'<div class="empty"><b>No leave requests</b>Apply with the button above.</div>'}</div>`}
  return topbar('HR & attendance',hr?'Attendance, monthly register and leave approvals':'Check in, check out and apply for leave',`<button class="btn" data-act="dReport">${ico('edit')}Daily report</button><button class="btn" data-act="applyLeave">${ico('cal')}Apply leave</button>${hr?`<button class="btn" data-act="hrSettings">${ico('gear')}Office time</button>`:''}`)+
  `<div class="tabs" style="margin-bottom:14px">${tabs.map(t=>`<button class="tab ${tab===t[0]?'on':''}" data-act="tab" data-k="hrm" data-v="${t[0]}">${t[1]}${t[0]==='leave'&&hr&&LEAVES().some(l=>l.status==='Pending')?` <span class="pill amber">${LEAVES().filter(l=>l.status==='Pending').length}</span>`:''}</button>`).join('')}</div>`+body};

function openLeaveForm(){
  modal(`<div id="lvf"><h2>Apply for leave<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="row">${fld('Type',`<select name="type">${opts(LEAVE_TYPES,'Casual leave')}</select>`)}${fld('From',inp('from',today(),'date'))}${fld('To',inp('to',today(),'date'))}</div>
  ${fld('Reason',inp('reason','','text','optional'))}
  <div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeM">Cancel</button><button class="btn pri" data-act="saveLeave">Send request</button></div></div>`)}
function openHrSettings(){const h=HR();
  modal(`<div id="hrf"><h2>Office time<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  <div class="row">${fld('Starts at',inp('start',h.start,'time'))}${fld('Ends at',inp('end',h.end,'time'))}${fld('Late after (minutes)',inp('grace',h.grace,'number'))}</div>
  <div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeM">Cancel</button><button class="btn pri" data-act="saveHr">Save</button></div></div>`)}
// Reminder bar on every screen until the person checks in (only when HR is switched on).
const checkInBar=()=>!attOf(ST.me)&&!onLeave(ST.me,today())&&new Date().getDay()!==+HR().offDay?`<div class="note" style="display:flex;align-items:center;gap:10px;margin-bottom:12px"><span style="flex:1">Good day ${esc(ME().name.split(' ')[0])}! You have not checked in yet.</span><button class="btn sm pri" data-act="checkIn">${ico('check')}Check in</button></div>`:'';

export { openLeaveForm, openHrSettings, checkInBar };
