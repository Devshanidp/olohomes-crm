// meetings
import { topbar } from '../app/render.js';
import { MEET_TYPES } from '../lib/constants.js';
import { ST, isMgr, myLeads, myMeets, userName } from '../lib/session.js';
import { by } from '../lib/store.js';
import { esc, fdate, ico, pad, today } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { fld, inp, modal, opts, teamOpts } from '../ui/modal.js';

const monthLabel=m=>new Date(m+'-01T00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
VIEWS.meetings=()=>{
  const ms=myMeets();const [y,mo]=ST.calMonth.split('-').map(Number);
  const first=new Date(y,mo-1,1);const start=(first.getDay()+6)%7;const dim=new Date(y,mo,0).getDate();
  let cells='';['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].forEach(d=>cells+=`<b>${d}</b>`);
  for(let i=0;i<start;i++)cells+='<span></span>';
  for(let d=1;d<=dim;d++){const ds=y+'-'+pad(mo)+'-'+pad(d);const has=ms.some(m=>m.date===ds&&m.status!=='Done');
    cells+=`<button class="${ds===ST.calDay?'on':''} ${ds===today()?'today':''}" data-act="calDay" data-d="${ds}">${d}${has?'<i></i>':''}</button>`}
  const day=ms.filter(m=>m.date===ST.calDay).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
  const up=ms.filter(m=>m.date>ST.calDay&&m.status!=='Done').sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,6);
  const card=m=>{const l=m.lead?by('leads',m.lead):null;return `<div class="sw-row"><div style="flex:0 0 52px"><b style="font-family:var(--fd);font-size:17px">${esc(m.time||'')}</b></div><div><b style="${m.status==='Done'?'text-decoration:line-through;opacity:.6':''}">${esc(m.title)}</b><small>${esc(m.type)}${m.place?' · '+esc(m.place):''}${l?' · '+esc(l.name):''}${isMgr()?' · '+esc(userName(m.owner)):''}</small></div>${m.status!=='Done'?`<button class="btn sm" data-act="meetDone" data-id="${m.id}">Done</button>`:'<span class="pill teal">Done</span>'}<button class="btn sm" data-act="editMeet" data-id="${m.id}" aria-label="Edit">${ico('edit')}</button><button class="btn sm red" data-act="delMeet" data-id="${m.id}" aria-label="Delete">${ico('trash')}</button></div>`};
  return topbar('Meeting schedule','Showroom visits, home visits and measurements',`<button class="btn pri" data-act="newMeeting">${ico('plus')}Schedule meeting</button>`)+
  `<div class="grid g2" style="align-items:start"><div class="card"><h3><button class="btn sm" data-act="calNav" data-n="-1" aria-label="Previous month">‹</button>${monthLabel(ST.calMonth)}<button class="btn sm" data-act="calNav" data-n="1" aria-label="Next month">›</button><span class="r"><button class="btn sm" data-act="calDay" data-d="${today()}">Today</button></span></h3><div class="cal">${cells}</div></div>
  <div class="grid"><div class="card"><h3>${fdate(ST.calDay)}${ST.calDay===today()?' · Today':''}</h3>${day.length?day.map(card).join(''):'<div class="empty">No meetings this day.</div>'}</div>
  ${up.length?`<div class="card"><h3>Coming up</h3>${up.map(m=>`<div class="sw-row"><div><b>${fdate(m.date)} · ${esc(m.time||'')}</b><small>${esc(m.title)} · ${esc(m.type)}</small></div></div>`).join('')}</div>`:''}</div></div>`};
function openMeetForm(id,lead){
  const m=id?by('meetings',id):{date:ST.calDay,time:'11:00',type:MEET_TYPES[0],owner:ST.me,lead:lead||''};
  modal(`<h2>${id?'Edit meeting':'Schedule meeting'}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  ${fld('Title',inp('title',m.title,'text','Sofa selection – Mrs. Rao','required'))}
  <div class="row">${fld('Type',`<select name="type">${opts(MEET_TYPES,m.type)}</select>`)}${fld('Customer',`<select name="lead" data-search="Search customer">${opts(myLeads().map(l=>[l.id,l.name+' · '+(l.phone||'')]),m.lead,'No customer')}</select>`)}</div>
  <div class="row">${fld('Date',inp('date',m.date,'date'))}${fld('Time',inp('time',m.time,'time'))}</div>
  <div class="row">${fld('Place / link',inp('place',m.place,'text','Showroom, address or video link'))}${isMgr()?fld('With',`<select name="owner">${teamOpts(m.owner)}</select>`):''}</div>
  <div class="sw-row"><div><b>Alarm 30 minutes before</b></div><input type="checkbox" name="alarm" ${m.alarm!==false?'checked':''} style="width:20px;height:20px"></div>
  <div class="row"><button class="btn pri" data-act="saveMeet" data-id="${id||''}">Save meeting</button><button class="btn" data-act="closeM">Cancel</button></div>`)}

export { monthLabel, openMeetForm };
