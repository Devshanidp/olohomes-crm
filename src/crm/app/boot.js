// boot
import { render } from './render.js';
import { alarmCheck, primeAudio } from '../lib/alarms.js';
import { staleSweep } from '../lib/automationRules.js';
import { ST } from '../lib/session.js';
import { by, initStore } from '../lib/store.js';
import { $, lsGet } from '../lib/utils.js';

let booted=false;
async function boot(){
  if(booted)return;booted=true;
  const th=lsGet('olo_theme','');if(th)document.documentElement.setAttribute('data-theme',th);
  $('#app').innerHTML='<div class="empty" style="padding:90px 20px"><b>Opening Olohomes CRM…</b></div>';
  await initStore();
  const me=lsGet('olo_me','');const t=me&&by('team',me);if(t&&t.active!==false)ST.me=me;
  render();if(ST.me)staleSweep();
  setInterval(alarmCheck,20000);setTimeout(alarmCheck,3000);
  document.addEventListener('click',primeAudio,{once:true});
}

export { booted, boot };
