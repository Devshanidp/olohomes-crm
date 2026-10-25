// automations
import { topbar } from '../app/render.js';
import { CFG } from '../lib/session.js';
import { ico } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';

const RULES=[['newLead','New lead arrives','Creates a "call within 1 hour" task and alarm for the owner.'],['quote','Quote sent','Schedules a follow-up two days later.'],['stale','Lead goes quiet','Every day, flags open leads with no activity for 3 days.'],['won','Deal won','Reminds the owner to create the order and collect the advance.'],['delivered','Order delivered','Three days later, asks the customer for a review and referral.']];
VIEWS.automations=()=>{const r=CFG().rules;
  return topbar('Automations','Follow-ups that create themselves',`<button class="btn" data-act="runSweep">${ico('bolt')}Run daily check now</button>`)+
  `<div class="card">${RULES.map(x=>`<div class="sw-row"><span class="logo" style="width:36px;height:36px;border-radius:10px;background:var(--amber-bg);color:var(--orange)">${ico('bolt')}</span><div><b>${x[1]}</b><small>${x[2]}</small></div><button class="sw ${r[x[0]]!==false?'on':''}" data-act="rule" data-k="${x[0]}" aria-label="Turn ${x[1]} on or off"></button></div>`).join('')}</div>
  <p class="note" style="margin-top:12px">Automations run for the people who have the CRM open. Tasks they create show under Reminders with the label "automatic".</p>`};

export { RULES };
