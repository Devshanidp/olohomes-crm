// tasks & reminders
import { topbar } from '../app/render.js';
import { ST, isMgr, myLeads, myTasks, userName } from '../lib/session.js';
import { by } from '../lib/store.js';
import { esc, fdate, ico, inHours, nowLocal } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { fld, inp, modal, opts, teamOpts } from '../ui/modal.js';

VIEWS.tasks=()=>{
  const tab=ST.tab.tasks||'open';const now=nowLocal();
  let ts=myTasks().filter(t=>tab==='done'?t.done:!t.done).sort((a,b)=>(a.at||'z').localeCompare(b.at||'z'));
  const over=ts.filter(t=>tab==='open'&&t.at&&t.at<now).length;
  return topbar('Reminders & alarms',over?over+' overdue':'Follow-ups, calls and deliveries',`<button class="btn" data-act="testAlarm">${ico('bell')}Test alarm</button><button class="btn pri" data-act="newTask">${ico('plus')}Reminder</button>`)+
  `<div class="tabs" style="margin-bottom:12px"><button class="tab ${tab==='open'?'on':''}" data-act="tab" data-k="tasks" data-v="open">Open</button><button class="tab ${tab==='done'?'on':''}" data-act="tab" data-k="tasks" data-v="done">Completed</button></div>
  <div class="card">${ts.length?ts.map(t=>{const l=t.lead?by('leads',t.lead):null;return `<div class="sw-row"><button class="btn sm" data-act="${t.done?'taskUndo':'taskDone'}" data-id="${t.id}" aria-label="Toggle done">${ico('check')}</button>
   <div><b style="${t.done?'text-decoration:line-through;opacity:.6':''}">${esc(t.title)}</b><small class="${!t.done&&t.at&&t.at<now?'hot':''}">${fdate(t.at)}${l?` · <a href="#" data-act="lead" data-id="${l.id}">${esc(l.name)}</a>`:''}${isMgr()?' · '+esc(userName(t.owner)):''}${t.auto?' · automatic':''}</small></div>
   <button class="sw ${t.alarm?'on':''}" data-act="toggleAlarm" data-id="${t.id}" aria-label="Alarm on or off" title="Alarm"></button>
   <button class="btn sm red" data-act="delTask" data-id="${t.id}" aria-label="Delete">${ico('trash')}</button></div>`}).join(''):`<div class="empty"><b>${tab==='open'?'All clear':'Nothing completed yet'}</b>${tab==='open'?'Add a reminder or let automations create follow-ups for you.':''}</div>`}</div>
  <p class="note" style="margin-top:12px">Alarms ring with a sound and a banner while this page is open. Keep the tab open on the showroom computer or phone.</p>`};
function openTaskForm(lead){
  modal(`<h2>New reminder<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  ${fld('What needs doing?',inp('title','','text','Call about sofa quote','required'))}
  <div class="row">${fld('When',inp('at',inHours(2),'datetime-local'))}${fld('Customer (optional)',`<select name="lead">${opts(myLeads().map(l=>[l.id,l.name]),lead||'','No customer')}</select>`)}</div>
  ${isMgr()?fld('Assign to',`<select name="owner">${teamOpts(ST.me)}</select>`):''}
  <div class="sw-row"><div><b>Ring an alarm</b><small>Sound and banner at the set time</small></div><input type="checkbox" name="alarm" checked style="width:20px;height:20px"></div>
  <div class="row"><button class="btn pri" data-act="saveTask">Save reminder</button><button class="btn" data-act="closeM">Cancel</button></div>`)}

export { openTaskForm };
