// Automations: Autopilot switches, default stage timeline, and (optional) automatic reminder rules
import { topbar } from '../app/render.js';
import { ORDER_ST, STAGES } from '../lib/constants.js';
import { AP, autoOn, remindersOn } from '../lib/autopilot.js';
import { allRoles } from '../lib/roles.js';
import { CFG, canEdit, isOwner, isAdmin, myLeads, myOrders } from '../lib/session.js';
import { TL, leadTL, orderTL } from '../lib/timeline.js';
import { esc, ico } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';

const RULES=[['newLead','New lead arrives','Creates a "call within 1 hour" reminder for the owner.'],['quote','Quote sent','Schedules a follow-up two days later.'],['stale','Lead goes quiet','Every day, flags open leads with no activity for 3 days.'],['won','Deal won','Reminds the owner to create the order and collect the advance.'],['delivered','Order delivered','Three days later, asks the customer for a review and referral.']];
const sw=(on,act,k,label,dis)=>`<button class="sw ${on?'on':''}" data-act="${act}" data-k="${k}" aria-label="${esc(label)}" ${dis?'disabled':''}></button>`;
const row=(title,sub,ctl)=>`<div class="sw-row"><span class="logo" style="width:36px;height:36px;border-radius:10px;background:var(--amber-bg);color:var(--orange)">${ico('bolt')}</span><div><b>${title}</b><small>${sub}</small></div>${ctl}</div>`;

VIEWS.automations=()=>{
  const r=CFG().rules,ap=AP(),on=autoOn(),tl=TL();const own=isOwner()||isAdmin();
  const lateL=myLeads().filter(l=>(leadTL(l)||{}).late).length,lateO=myOrders().filter(o=>(orderTL(o)||{}).late).length;
  const stages=STAGES.filter(s=>tl.lead[s[0]]!==undefined),ost=ORDER_ST.filter(s=>tl.order[s]!==undefined);
  return topbar('Automations','Autopilot, stage timeline and reminders',remindersOn()?`<button class="btn" data-act="runSweep">${ico('bolt')}Run daily check now</button>`:'')+
  `<div class="grid g2" style="align-items:start"><div class="card"><h3>Autopilot<span class="r pill ${on?'teal':''}">${on?'On':'Off'}</span></h3>
   ${row('Autopilot','Main switch for everything below.',sw(on,'ap','on','Autopilot on or off',!own))}
   ${row('Assign new leads','Every new lead (manual, website form, import) goes to the person with the fewest open leads, in turn.',sw(ap.assign,'ap','assign','Auto-assign',!own||!on))}
   <div style="padding:0 0 10px 48px"><small style="color:var(--muted)">Assign to these roles:</small><div class="row" style="gap:6px;margin-top:4px">${allRoles().filter(x=>!x.admin).map(x=>`<button class="btn sm ${ap.assignRoles.includes(x.id)?'pri':''}" data-act="apRole" data-k="${x.id}" ${!own?'disabled':''}>${esc(x.name)}</button>`).join('')}</div></div>
   ${row('Move leads forward by themselves','New → Contacted after the first call note or WhatsApp template; → Showroom Visit when a showroom visit is done; → Site Measurement when a site visit is booked; → Design when the site visit is marked done. Leads never move backwards.',sw(ap.autoStage,'ap','autoStage','Auto stage',!own||!on))}
   ${row('Stage timeline','Each pipeline stage and order work stage has a number of days. Cards show “Day 2 of 3” and turn red when late.',sw(ap.timeline,'ap','timeline','Stage timeline',!own||!on))}
   ${row('Date popups','When a lead, order or supplier order reaches its date, the person responsible gets one popup a day (Customer relations sees orders and supplier deliveries; Accounts sees supplier payments due). Nothing is added to Reminders.',sw(ap.alerts,'ap','alerts','Date popups',!own||!on))}
   ${row('Automatic reminders <span class="pill">off by default</span>','When off, nobody gets reminders they did not set: each person creates and edits their own. Switch on only if you want the CRM to create follow-ups by itself.',sw(ap.reminders,'ap','reminders','Automatic reminders',!own||!on))}
   ${row('Payment due before delivery','Part of automatic reminders: a collection reminder 3 days before delivery when a balance is due.',sw(ap.payments,'ap','payments','Payment reminders',!own||!remindersOn()))}
   ${row('Tell the sales leader about overdue work','Part of automatic reminders: one reminder listing who has overdue follow-ups.',sw(ap.escalate,'ap','escalate','Escalation',!own||!remindersOn()))}
   ${own?'':'<p class="note">Only the owner or an admin can change Autopilot.</p>'}</div>
  <div class="card"><h3>Default timeline (days per stage)<span class="r">${lateL} leads · ${lateO} orders late</span></h3>
   <div id="tlform"><b style="display:block;margin:4px 0 6px">Sales pipeline</b><div class="perm-grid">${stages.map(s=>`<div class="field"><label>${esc(s[0])}</label><input class="search" type="number" min="0" name="tl_lead_${esc(s[0])}" value="${tl.lead[s[0]]}" ${own?'':'disabled'}></div>`).join('')}</div>
   <b style="display:block;margin:10px 0 6px">Order work stages</b><div class="perm-grid">${ost.map(s=>`<div class="field"><label>${esc(s)}</label><input class="search" type="number" min="0" name="tl_order_${esc(s)}" value="${tl.order[s]}" ${own?'':'disabled'}></div>`).join('')}</div></div>
   ${own?`<div class="row"><button class="btn pri" data-act="saveTimeline">Save timeline</button><button class="btn" data-act="resetTimeline">Reset to Homefy defaults</button></div>`:''}
   <p class="note" style="margin-top:8px">0 days = no timeline for that stage. The clock starts when a lead or order moves into the stage.</p></div></div>
  <div class="card" style="margin-top:14px"><h3>Automatic reminder rules<span class="r">${remindersOn()?'active':'not active — automatic reminders are off'}</span></h3>
   ${RULES.map(x=>row(x[1],x[2],sw(r[x[0]]!==false,'rule',x[0],'Turn '+x[1]+' on or off',!canEdit('automations')||!remindersOn()))).join('')}</div>`};

export { RULES };
