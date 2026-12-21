// alarms
import { ME, myMeets, myTasks } from './session.js';
import { addDays, esc, fdate, ico, lsGet, lsSet, nowLocal, pad, today, ymd } from './utils.js';

let audioCtx=null;
function beep(){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();[0,.25,.5].forEach(o=>{const os=audioCtx.createOscillator(),g=audioCtx.createGain();os.frequency.value=880;g.gain.value=.15;os.connect(g);g.connect(audioCtx.destination);os.start(audioCtx.currentTime+o);os.stop(audioCtx.currentTime+o+.15)})}catch(e){}}
function alarmCheck(){
  if(!ME())return;const now=nowLocal();const fired=JSON.parse(lsGet('olo_fired','[]'));let changed=false;
  const items=[];
  myTasks().forEach(t=>{if(!t.done&&t.alarm&&t.at&&t.at<=now&&!fired.includes(t.id))items.push({id:t.id,title:t.title,sub:'Reminder · '+fdate(t.at)})});
  myMeets().forEach(m=>{if(m.status!=='Done'&&m.date&&m.alarm!==false){const a=m.date+'T'+(m.time||'09:00');const pre=new Date(new Date(a).getTime()-30*6e4);const ps=ymd(pre)+'T'+pad(pre.getHours())+':'+pad(pre.getMinutes());if(ps<=now&&a>=addDays(today(),-1)+'T00:00'&&!fired.includes('m'+m.id))items.push({id:'m'+m.id,title:m.title+' at '+m.time,sub:'Meeting in 30 min · '+m.type})}});
  if(!items.length)return;
  const it=items[0];fired.push(it.id);lsSet('olo_fired',JSON.stringify(fired.slice(-300)));
  beep();showAlarm(it);
  try{if('Notification' in window&&Notification.permission==='granted')new Notification('OLO HOMES: '+it.title)}catch(e){}}
function showAlarm(it){
  const d=document.createElement('div');d.className='alarm';
  d.innerHTML=`${ico('bell')}<div style="flex:1;min-width:0"><b>${esc(it.title)}</b><br><small>${esc(it.sub)}</small></div><button class="btn sm dark" data-act="alarmDone">Dismiss</button>`;
  document.body.appendChild(d)}
function primeAudio(){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}

export { audioCtx, beep, alarmCheck, showAlarm, primeAudio };
