// voice notes
import { ST } from './session.js';
import { put } from './store.js';
import { ico, toast } from './utils.js';
import { openLead } from '../views/leads.js';

let REC=null;
function stopRec(cancel){try{if(REC){REC.cancel=!!cancel;if(REC.mr.state!=='inactive')REC.mr.stop();else REC.stream.getTracks().forEach(t=>t.stop())}}catch(e){}if(cancel)REC=null}
const blobToUrl=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});
async function saveVoice(leadId,kind,blob,extra){
  const url=await blobToUrl(blob);
  if(url.length>235000){toast('Recording too long. Keep voice notes under about a minute.','err');return false}
  await put('notes',Object.assign({lead:leadId,kind,audio:url,t:Date.now(),by:ST.me},extra||{}));toast('Voice note saved');return true}
// opt.extra: more fields for the note (e.g. {order:id}); opt.after: what to reopen when saved (default: the lead)
async function toggleRec(leadId,kind,btn,opt){opt=opt||{};
  if(REC){REC.mr.stop();return}
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    const mr=new MediaRecorder(stream,{audioBitsPerSecond:24000});const chunks=[];
    REC={mr,stream};mr.ondataavailable=e=>chunks.push(e.data);
    mr.onstop=async()=>{const r=REC;stream.getTracks().forEach(t=>t.stop());REC=null;if(r&&r.cancel)return;await saveVoice(leadId,kind,new Blob(chunks,{type:mr.mimeType||'audio/webm'}),opt.extra);if(opt.after)opt.after();else openLead(leadId)};
    mr.start();btn.innerHTML=ico('mic')+'Stop recording';btn.classList.add('red');
    setTimeout(()=>{if(REC&&REC.mr===mr&&mr.state!=='inactive')mr.stop()},75000);
  }catch(e){REC=null;toast('This view cannot use the microphone. Use "Attach audio" to add a recording.','err')}}
function dictate(ta){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){toast('Dictation is not available here. Type the note instead.','err');return}
  try{const r=new SR();r.lang='en-IN';r.onresult=e=>{ta.value+=(ta.value?' ':'')+e.results[0][0].transcript};r.onerror=()=>toast('Dictation was blocked. Type the note instead.','err');r.start()}catch(e){toast('Dictation is not available here.','err')}}

export { REC, stopRec, blobToUrl, saveVoice, toggleRec, dictate };
