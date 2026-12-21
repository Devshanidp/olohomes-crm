// boot
import { render } from './render.js';
import { alarmCheck, primeAudio } from '../lib/alarms.js';
import { dueCheck } from '../lib/dueAlerts.js';
import { staleSweep } from '../lib/automationRules.js';
import { ST } from '../lib/session.js';
import { by, initStore, needLogin, TEAM_ID } from '../lib/store.js';
import { $, lsGet } from '../lib/utils.js';
import { watchTables } from '../ui/mobileTables.js';
import { watchSelects } from '../ui/selectSearch.js';

let booted=false;
async function boot(){
  if(booted)return;booted=true;
  const th=lsGet('olo_theme','');if(th)document.documentElement.setAttribute('data-theme',th);
  $('#app').innerHTML='<div class="empty" style="padding:90px 20px"><b>Opening OLO HOMES CRM…</b></div>';
  watchTables();watchSelects();
  await initStore();
  const me=needLogin()?'':(TEAM_ID||lsGet('olo_me',''));const t=me&&by('team',me);if(t&&t.active!==false)ST.me=me;
  render();if(ST.me)staleSweep();
  setInterval(alarmCheck,20000);setTimeout(alarmCheck,3000);
  setInterval(dueCheck,10*6e4);setTimeout(dueCheck,6000);
  document.addEventListener('click',primeAudio,{once:true});
}

export { booted, boot };
