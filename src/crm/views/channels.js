// social channels
import { topbar } from '../app/render.js';
import { waLink } from '../lib/leadHelpers.js';
import { CFG } from '../lib/session.js';
import { D } from '../lib/store.js';
import { esc, ico } from '../lib/utils.js';
import { VIEWS } from '../lib/views.js';
import { fld, inp, modal } from '../ui/modal.js';

const CHANNELS=[['whatsapp','WhatsApp','#1fa855','WA','Business number','918138940405',v=>waLink(v,'Hello, I am interested in OLO HOMES furniture.')],['instagram','Instagram','#d6457f','IG','Handle','olo_homes',v=>'https://instagram.com/'+v.replace('@','')],['facebook','Facebook','#3a6dd8','FB','Page name','olohomes',v=>'https://facebook.com/'+v],['youtube','YouTube','#d4433b','YT','Channel handle','@olohomes',v=>'https://youtube.com/'+(v[0]==='@'?v:'@'+v)],['google','Google Business','#e07a2b','G','Business profile link','https://g.page/r/CfuFP_4wG0F5EAE/review',v=>v],['website','Website / online store','#7657cf','WEB','Website address','https://crm.olohomes.in',v=>v]];
const TEMPLATES=[['First reply','Hello {name}, thank you for contacting OLO HOMES! Are you looking for a bedroom set, cot, mattress or dressing unit, and what is your budget range? I can share a catalogue right away.'],['Showroom invite','Hi {name}, would you like to see this in person? Our showroom is on Kakkanchery Road, Kodikuthiparamb, Pallikal. It is open 10 am – 8 pm. Tell me a convenient time and I will block it for you.'],['Quote follow-up','Hi {name}, just checking if you had a chance to look at the quote. We can customise size and finish. Happy to answer any questions.'],['Advance request','Thank you {name}! To confirm your order and start production, please pay the advance. I will share the payment details here.'],['Delivery update','Hi {name}, your furniture is ready and scheduled for delivery. Our team will call you before arriving.']];
VIEWS.channels=()=>{
  const cf=CFG().channels||{};
  return topbar('Social channels','Where your customers find you')+
  `<div class="grid g3" style="margin-bottom:14px">${CHANNELS.map(c=>{const v=cf[c[0]];const n=D.leads.filter(l=>l.source===(c[1].split(' ')[0])).length;
   return `<div class="card"><div class="chan"><span class="bd" style="background:${c[2]}">${c[3]}</span><div style="flex:1;min-width:0"><b>${c[1]}</b><br><small style="color:var(--muted);overflow:hidden;text-overflow:ellipsis;display:block">${v?esc(v):'Not added yet'}</small></div><span class="pill ${v?'teal':''}">${v?'Linked':'Add'}</span></div>
   <div class="row" style="margin-top:12px"><button class="btn sm" data-act="editChannel" data-k="${c[0]}">${ico('edit')}${v?'Edit':'Add details'}</button>${v?`<a class="btn sm" href="${esc(c[6](v))}" target="_blank" rel="noopener">${ico('link')}Open</a>`:''}<button class="btn sm" data-act="newLead" data-src="${c[1].split(' ')[0]}">${ico('plus')}Log lead</button><span class="sp"></span><small style="color:var(--muted)">${n} leads</small></div></div>`}).join('')}</div>
  <div class="grid g2" style="align-items:start"><div class="card"><h3>Quick replies<span class="r">tap to copy</span></h3>${TEMPLATES.map((t,i)=>`<div class="sw-row"><div><b>${t[0]}</b><small>${esc(t[1])}</small></div><button class="btn sm" data-act="copyTpl" data-i="${i}">${ico('link')}Copy</button></div>`).join('')}</div>
  <div class="card"><h3>Automatic message import</h3><p style="margin:0 0 10px">Today, every enquiry from WhatsApp, Instagram or Facebook is added by your team with <b>Log lead</b>, and each chat opens with one tap from the lead.</p><p class="note">Pulling messages in automatically needs the official WhatsApp Business API and Meta webhooks, which require your own server and verified business accounts. Once you have those, they connect to this lead list.</p></div></div>`};
function openChannel(k){const c=CHANNELS.find(x=>x[0]===k);const cf=CFG().channels||{};
  modal(`<h2>${c[1]}<button class="btn sm x" data-act="closeM" aria-label="Close">${ico('x')}</button></h2>${fld(c[4],inp('val',cf[k],'text',c[5]))}${k==='whatsapp'?'<small style="color:var(--muted)">Include country code, digits only (for India: 91 then the number).</small><br><br>':''}<button class="btn pri" data-act="saveChannel" data-k="${k}">Save</button>`)}

export { CHANNELS, TEMPLATES, openChannel };
