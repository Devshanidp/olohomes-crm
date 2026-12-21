// Lead capture: website enquiry form, file import and live connections (Meta lead ads, WhatsApp, website)
import { AP, autoOn } from '../lib/autopilot.js';
import { CATS, SOURCES } from '../lib/constants.js';
import { company } from '../lib/session.js';
import { D } from '../lib/store.js';
import { brandLogo, esc, ico } from '../lib/utils.js';
import { fld, inp, opts } from '../ui/modal.js';

const formLink=()=>location.href.split('#')[0]+'#enquiry';

function captureTab(){
  const web=D.leads.filter(l=>l.capture==='form').length,imp=D.leads.filter(l=>l.capture==='import').length,api=D.leads.filter(l=>l.capture==='api').length;
  return `<div class="grid g3" style="margin-bottom:14px">
   <div class="card kpi"><span>From enquiry form</span><b>${web}</b><em>website / Instagram bio link</em></div>
   <div class="card kpi"><span>Imported</span><b>${imp}</b><em>Meta lead ads, Google Sheets, JustDial</em></div>
   <div class="card kpi"><span>Live connection</span><b>${api}</b><em>${api?'connected':'not connected yet'}</em></div></div>
  <div class="grid g2" style="align-items:start">
  <div class="card"><h3>1. Enquiry form link<span class="r pill ${autoOn()&&AP().assign?'teal':''}">${autoOn()&&AP().assign?'Autopilot assigns':'Assign manually'}</span></h3>
   <p style="margin:0 0 10px">Put this link in your Instagram bio, Facebook page, Google Business profile and WhatsApp catalogue. Every form sent becomes a <b>New</b> lead, is assigned by Autopilot, and gets a "first call within 1 hour" reminder.</p>
   <input class="search" readonly value="${esc(formLink())}" id="formlink" style="width:100%;margin-bottom:8px">
   <div class="row"><button class="btn" data-act="copyFormLink">${ico('link')}Copy link</button><a class="btn" href="#enquiry" data-act="openForm">${ico('play')}Open the form</a></div></div>
  <div class="card"><h3>2. Import leads from a file</h3>
   <p style="margin:0 0 10px">Download leads as CSV from Facebook / Instagram lead ads, Google Sheets, JustDial or IndiaMART and add them in one go. Columns are matched by name (name, phone, city, requirement, budget). Numbers already in the CRM are skipped.</p>
   <div class="row">${fld('Source for these leads',`<select id="impsrc" class="search">${opts(SOURCES.map(s=>s[0]),'Facebook')}</select>`)}<label class="btn pri" style="cursor:pointer;align-self:end">${ico('plus')}Choose CSV file<input type="file" id="impfile" accept=".csv,text/csv" hidden></label></div></div>
  <div class="card" style="grid-column:1/-1"><h3>3. Live connections<span class="r pill">needs setup</span></h3>
   <p style="margin:0 0 10px">For leads to arrive by themselves, the CRM gets a secure receiving address (<code>supabase/functions/lead-capture</code>, included in the code, not switched on yet). Once it is deployed:</p>
   <div class="mini">
    <div class="li">${ico('share')}<div><b>Facebook & Instagram lead ads</b><small>Meta sends each new form lead to the CRM instantly (needs a Meta app and page access token).</small></div><span class="pill">Not connected</span></div>
    <div class="li">${ico('msg')}<div><b>WhatsApp Business API</b><small>New chats to the business number become leads (needs WhatsApp Cloud API / a BSP like Interakt or WATI).</small></div><span class="pill">Not connected</span></div>
    <div class="li">${ico('link')}<div><b>Website contact form</b><small>Your website form posts to the same address with a secret key.</small></div><span class="pill">Not connected</span></div></div>
   <p class="note" style="margin-top:10px">These need your Meta / WhatsApp business accounts, so they are set up together with the security fix before going live.</p></div></div>`}

// Public enquiry form (no login) at #enquiry
function enquiryView(done){
  return `<div class="login"><div class="box"><div class="row" style="gap:10px">${brandLogo('width:56px;height:56px;border-radius:14px')}<b style="font:800 20px var(--fd)">${esc(company())}</b></div>
  ${done?`<h1>Thank you!</h1><p style="color:var(--muted)">We received your enquiry. Our team will call you shortly.</p><a class="btn" href="#enquiry" data-act="enqAgain">Send another enquiry</a>`:
  `<h1>Get a free design consultation</h1><p style="color:var(--muted);margin:0 0 16px">Wardrobes, modular kitchens, TV units and full home interiors, made to your size.</p>
  <form id="enqf">${fld('Your name',inp('name','','text','Full name','required'))}${fld('Mobile / WhatsApp',inp('phone','','tel','10-digit mobile','required inputmode="numeric"'))}
  <div class="row">${fld('Looking for',`<select name="interest">${opts(CATS,'','Select')}</select>`)}${fld('City / area',inp('city',''))}</div>
  ${fld('Approximate budget (₹)',inp('budget','','number','e.g. 300000'))}
  ${fld('Message',`<textarea name="msg" rows="2" placeholder="Rooms, sizes, when you want it ready"></textarea>`)}
  <p id="enqerr" style="color:var(--red);min-height:18px;margin:0 0 6px"></p>
  <button class="btn pri" style="width:100%;justify-content:center" type="submit">Send enquiry</button></form>`}</div></div>`}

export { captureTab, enquiryView, formLink };
