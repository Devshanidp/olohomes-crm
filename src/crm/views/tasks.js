// tasks & reminders
import { topbar } from '../app/render.js';
import { ST, isMgr, myLeads, myTasks, userName } from '../lib/session.js';
import { by } from '../lib/store.js';
import { esc, fdate, ico, inHours, nowLocal } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { leadLabel } from '../lib/automationRules.js';
import { fld, inp, modal, opts, teamOpts } from '../ui/modal.js';

VIEWS.tasks=()=>{
  // Tabs: Today, Overdue, Upcoming, Completed, with counts. A long pile is shown 150 at a time.
  const now=nowLocal(),day=now.slice(0,10);
  const open=myTasks().filter(t=>!t.done);
  const isToday=t=>t.at&&t.at.slice(0,10)===day,isOver=t=>t.at&&t.at.slice(0,10)<day,isUp=t=>!t.at||t.at.slice(0,10)>day;
  const cnt={today:open.filter(isToday).length,over:open.filter(isOver).length,up:open.filter(isUp).length};
  let tab=ST.tab.tasks||'today';if(tab==='open')tab='today';
  let ts=(tab==='done'?myTasks().filter(t=>t.done):open.filter(tab==='over'?isOver:tab==='up'?isUp:isToday))
    .sort((a,b)=>tab==='over'?(b.at||'').localeCompare(a.at||''):(a.at||'z').localeCompare(b.at||'z'));
  const total=ts.length;ts=ts.slice(0,150);const over=cnt.over;
  const nudges=open.filter(t=>t.stale).length;
  return topbar('Reminders & alarms',over?over+' overdue':'Follow-ups, calls and deliveries',`<button class="btn" data-act="testAlarm">${ico('bell')}Test alarm</button><button class="btn pri" data-act="newTask">${ico('plus')}Reminder</button>`)+
  `<div class="tabs" style="margin-bottom:12px"><button class="tab ${tab==='today'?'on':''}" data-act="tab" data-k="tasks" data-v="today">Today · ${cnt.today}</button><button class="tab ${tab==='over'?'on':''}" data-act="tab" data-k="tasks" data-v="over">Overdue · ${cnt.over}</button><button class="tab ${tab==='up'?'on':''}" data-act="tab" data-k="tasks" data-v="up">Upcoming · ${cnt.up}</button><button class="tab ${tab==='done'?'on':''}" data-act="tab" data-k="tasks" data-v="done">Completed</button></div>
  <div class="card">${ts.length?ts.map(t=>{const l=t.lead?by('leads',t.lead):null;return `<div class="sw-row"><button class="btn sm" data-act="${t.done?'taskUndo':'taskDone'}" data-id="${t.id}" aria-label="Toggle done">${ico('check')}</button>
   <div><b style="${t.done?'text-decoration:line-through;opacity:.6':''}">${esc(t.title)}</b><small class="${!t.done&&t.at&&t.at<now?'hot':''}">${fdate(t.at)}${l?` · <a href="#" data-act="lead" data-id="${l.id}">${esc(leadLabel(l))}</a>`:''}${isMgr()?' · '+esc(userName(t.owner)):''}${t.auto?' · automatic':''}</small></div>
   <button class="sw ${t.alarm?'on':''}" data-act="toggleAlarm" data-id="${t.id}" aria-label="Alarm on or off" title="Alarm"></button>
   <button class="btn sm red" data-act="delTask" data-id="${t.id}" aria-label="Delete">${ico('trash')}</button></div>`}).join(''):`<div class="empty"><b>${tab==='done'?'Nothing completed yet':'All clear'}</b>${tab!=='done'?'Add a reminder or let automations create follow-ups for you.':''}</div>`}</div>
  ${total>ts.length?`<p class="note" style="margin-top:12px">Showing ${ts.length} of ${total}. Finish these to see the rest.</p>`:''}
  ${isMgr()&&nudges>20?`<div class="card soft" style="margin-top:12px;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b>${nudges} automatic "no activity" reminders are open</b><small style="display:block;color:var(--muted)">From now on each person gets at most 10 at a time, warmest leads first. Close the old pile here; they move to Completed and can be reopened.</small></div><button class="btn" data-act="clearNudges">Close old nudges</button></div>`:''}
  <p class="note" style="margin-top:12px">Alarms ring with a sound and a banner while this page is open. Keep the tab open on the showroom computer or phone.</p>`};
function openTaskForm(lead){
  modal(`<h2>New reminder<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>
  ${fld('What needs doing?',inp('title','','text','Call about sofa quote','required'))}
  <div class="row">${fld('When',inp('at',inHours(2),'datetime-local'))}${fld('Customer (optional)',`<select name="lead">${opts(myLeads().map(l=>[l.id,l.name]),lead||'','No customer')}</select>`)}</div>
  ${isMgr()?fld('Assign to',`<select name="owner">${teamOpts(ST.me)}</select>`):''}
  <div class="sw-row"><div><b>Ring an alarm</b><small>Sound and banner at the set time</small></div><input type="checkbox" name="alarm" checked style="width:20px;height:20px"></div>
  <div class="row"><button class="btn pri" data-act="saveTask">Save reminder</button><button class="btn" data-act="closeM">Cancel</button></div>`)}

export { openTaskForm };
