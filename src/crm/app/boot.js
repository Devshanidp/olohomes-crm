// boot
import { render } from './render.js';
import { alarmCheck, primeAudio } from '../lib/alarms.js';
import { signOut } from '../lib/auth.js';
import { staleSweep } from '../lib/automationRules.js';
import { ST } from '../lib/session.js';
import { D, LOCAL, api, by, initStore, loadAll, sb } from '../lib/store.js';
import { $, lsGet } from '../lib/utils.js';

let booted=false;
async function boot(){
  if(booted)return;booted=true;
  const th=lsGet('olo_theme','');if(th)document.documentElement.setAttribute('data-theme',th);
  $('#app').innerHTML='<div class="empty" style="padding:90px 20px"><b>Opening Olohomes CRM…</b></div>';
  await initStore();
  if(LOCAL){const me=lsGet('olo_me','');const t=me&&by('team',me);if(t&&t.active!==false)ST.me=me}
  else{
    try{
      const {data:{session}}=await sb.auth.getSession();
      if(session){await loadAll();const t=D.team.find(x=>x.uid===session.user.id&&x.active!==false);if(t)ST.me=t.id;else await signOut()}
    }catch(e){await signOut()}
    if(!ST.me){try{ST.needsSetup=(await api('/api/setup')).needsSetup}catch(e){ST.needsSetup=false}}
  }
  render();if(ST.me)staleSweep();
  setInterval(alarmCheck,20000);setTimeout(alarmCheck,3000);
  document.addEventListener('click',primeAudio,{once:true});
}

export { booted, boot };
