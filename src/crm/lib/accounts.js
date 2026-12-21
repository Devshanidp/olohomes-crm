// Accounts & Finance module (quotations, estimates, calculator, billing, purchases, supplier payables).
// The module runs in its own frame (public/accounts/). It gets its data and the person's access from here,
// and every change it makes is saved through the CRM store as the settings record "accounts"
// (in Supabase when configured, otherwise in this browser).
import { canEdit, company, ME } from './session.js';
import { LOCAL, by, put } from './store.js';

const SRC='accounts/index.html';
let frame=null;

function payload(){
  const rec=by('settings','accounts');
  return {hh:'acc-init',data:rec&&rec.data||null,canEdit:canEdit('accounts'),isLocal:LOCAL,company:company(),user:ME()&&ME().name}}

function onMessage(e){
  if(!frame||e.source!==frame.contentWindow)return;
  const m=e.data||{};
  const to=(location.origin&&location.origin!=='null')?location.origin:'*';
  if(m.hh==='acc-hello')frame.contentWindow.postMessage(payload(),to);
  else if(m.hh==='acc-save'&&canEdit('accounts')&&m.data&&typeof m.data==='object')
    put('settings',{id:'accounts',data:m.data,updated:Date.now(),by:ME()&&ME().id})}

// Show or hide the module. The frame is created once and kept, so open forms survive re-renders.
function syncAccounts(show){
  if(!show){if(frame)frame.hidden=true;return}
  if(!frame){
    frame=document.createElement('iframe');
    frame.id='accFrame';frame.title='Accounts & Finance';frame.src=SRC;
    document.body.appendChild(frame);
    window.addEventListener('message',onMessage)}
  frame.hidden=false}

// Call after logout or a change of user, so the next person gets their own access level.
function resetAccounts(){if(frame){frame.remove();frame=null;window.removeEventListener('message',onMessage)}}

export { syncAccounts, resetAccounts };
