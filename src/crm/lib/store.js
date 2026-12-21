// data store: Supabase tables (shared by the whole team) when configured, otherwise this browser only
import { createClient } from '@supabase/supabase-js';
import { render } from '../app/render.js';
import { ST } from './session.js';
import { lsGet, lsSet, toast, uid } from './utils.js';
import { TABLES, toRow as rowOf, fromRow } from './tables.js';

const COLS=['leads','products','orders','meetings','tasks','team','albums','settings','notes','photos'];
const D={};COLS.forEach(c=>D[c]=[]);
let DB=null,LOCAL=false,CAN_WRITE=true,SB=null,AUTH=false,TEAM_ID='',CH=null;
// LEGACY: the new tables are not created yet, so keep using the old single table crm_docs.
let LEGACY=false;const OLD='crm_docs';
const ready={};let rq=0;
// The existing OLO HOMES database. The publishable key is meant to be public: data is protected by sign-in and the
// row rules already on the database. Set VITE_SUPABASE_URL to an empty value to run in browser-only preview mode.
const SB_URL=import.meta.env.VITE_SUPABASE_URL??'https://gvnfdlzeynrfhyijuubz.supabase.co';
const SB_KEY=import.meta.env.VITE_SUPABASE_ANON_KEY??import.meta.env.VITE_SUPABASE_KEY??'sb_publishable_tPdYzOfx77mnAt9AS_oxFA_uJZh4Std';
const BUCKET='crm-media';
const schedule=()=>{cancelAnimationFrame(rq);rq=requestAnimationFrame(()=>{if(!ST.busy)render()})};
function persist(c){lsSet('olo_'+c,JSON.stringify(D[c]))}
function loadLocal(){COLS.forEach(c=>{try{D[c]=JSON.parse(lsGet('olo_'+c,'[]'))}catch(e){D[c]=[]}})}

// Table layout of the existing OLO HOMES database (column names as they already are, so no data has to move).
// Fields without their own column are kept in the `extra` column. See tables.js.
const MAP=TABLES;
const toRow=(c,obj)=>Object.assign(rowOf(c,obj),{updated_at:new Date().toISOString()});

// Photos and voice notes: upload inline data to Storage and keep only the link.
const MEDIA={photos:'data',notes:'audio'};
function dataUrlToBlob(u){
  const i=u.indexOf(',');const head=u.slice(5,i);const type=head.split(';')[0]||'application/octet-stream';const body=u.slice(i+1);
  if(head.includes(';base64')){const bin=atob(body);const a=new Uint8Array(bin.length);for(let j=0;j<bin.length;j++)a[j]=bin.charCodeAt(j);return new Blob([a],{type})}
  return new Blob([decodeURIComponent(body)],{type})}
const EXT={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/svg+xml':'svg','audio/webm':'webm','audio/ogg':'ogg','audio/mp4':'m4a','audio/mpeg':'mp3'};
async function uploadMedia(c,obj){
  const k=MEDIA[c];const v=obj&&k&&obj[k];
  if(typeof v!=='string'||!v.startsWith('data:'))return;
  const blob=dataUrlToBlob(v);const type=blob.type.split(';')[0];
  const path=`${c}/${obj.id}-${Date.now()}.${EXT[type]||'bin'}`;
  const {error}=await DB.storage.from(BUCKET).upload(path,blob,{contentType:blob.type,upsert:true});
  if(error){console.error('upload failed',error);return}   // keep the inline copy so nothing is lost
  obj[k]=DB.storage.from(BUCKET).getPublicUrl(path).data.publicUrl}
async function removeMedia(c,obj){
  const k=MEDIA[c];const v=obj&&k&&obj[k];const mark=`/object/public/${BUCKET}/`;
  if(typeof v!=='string'||!v.includes(mark))return;
  try{await DB.storage.from(BUCKET).remove([decodeURIComponent(v.split(mark)[1])])}catch(e){}}

async function fetchTable(sb,c){
  const rows=[];const step=1000;
  for(let from=0;;from+=step){
    const {data,error}=await sb.from(c).select('*').order('id').range(from,from+step-1);
    if(error)throw error;rows.push(...data);if(data.length<step)break}
  return rows.map(r=>fromRow(c,r))}

// One-time copy from the old single table (crm_docs), if the new tables are still empty.
async function migrateOld(sb){
  const {data,error}=await sb.from(OLD).select('col,id,data');
  if(error||!data||!data.length)return 0;
  let n=0;
  for(const r of data){const c=r.col;if(!MAP[c])continue;const obj=Object.assign({},r.data,{id:r.id});
    await uploadMedia(c,obj);const {error:e}=await sb.from(c).upsert(toRow(c,obj));
    if(!e){D[c]=D[c].filter(x=>x.id!==obj.id).concat([obj]);n++}else console.error('migrate',c,obj.id,e)}
  return n}

function applyChange(c,p){
  if(p.eventType==='DELETE'){const id=p.old&&p.old.id;D[c]=D[c].filter(x=>x.id!==id)}
  else{const obj=fromRow(c,p.new);const i=D[c].findIndex(x=>x.id===obj.id);if(i<0)D[c].push(obj);else D[c][i]=obj}
  schedule()}

// Staff sign in through the crm-login function (PIN checked on the server); the database only answers signed-in staff.
function client(){if(!SB){SB=createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'olo-crm-auth'}});
  SB.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&AUTH){AUTH=false;TEAM_ID='';COLS.forEach(c=>D[c]=[]);schedule()}})}return SB}
const needLogin=()=>!LOCAL&&!AUTH;
// Each team member is a Supabase user; the mobile number becomes a login address (never emailed). Keep in sync with api/_admin.js.
const emailFor=mobile=>mobile+'@team.olohomes.in';
async function signIn(mobile,password){
  const sb=client();
  const {data,error}=await sb.auth.signInWithPassword({email:emailFor(mobile),password});
  if(error)return {error:/invalid/i.test(error.message)?'Mobile number or password is not right.':/rate|too many/i.test(error.message)?'Too many tries. Wait a few minutes and try again.':'Could not log in. Check the internet and try again.'};
  await initStore();
  if(!TEAM_ID){await signOut();return {error:'This login is not an active team member. Ask your admin.'}}
  return {teamId:TEAM_ID}}
async function enquire(body){
  try{const r=await fetch('/api/enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return r.ok}catch(e){return false}}
// Admin team changes go through the server (api/team.js), which also creates or updates the person's login.
async function teamApi(body){
  const {data:{session}}=await client().auth.getSession();
  const r=await fetch('/api/team',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(session?session.access_token:'')},body:JSON.stringify(body)});
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw new Error(j.error||'Could not save. Try again.');
  return j}
function upsertLocal(c,obj){const i=D[c].findIndex(x=>x.id===obj.id);if(i<0)D[c].push(obj);else D[c][i]=obj;schedule()}
async function signOut(){
  if(LOCAL||!SB)return;
  try{if(CH){await SB.removeChannel(CH);CH=null}await SB.auth.signOut()}catch(e){}
  AUTH=false;TEAM_ID='';DB=null;COLS.forEach(c=>D[c]=[])}
async function initStore(){
  if(!SB_URL||!SB_KEY){LOCAL=true;loadLocal();return}
  const sb=client();
  const {data:{session}}=await sb.auth.getSession();
  if(!session){AUTH=false;return}
  AUTH=true;TEAM_ID='';const UID=session.user&&session.user.id;
  if(CH){try{await sb.removeChannel(CH)}catch(e){}CH=null}
  try{
    DB=sb;
    let all;
    try{await fetchTable(sb,'settings');all=await Promise.all(COLS.map(c=>fetchTable(sb,c)))}
    catch(e){if(e&&e.code==='PGRST205'){LEGACY=true;console.warn('New tables missing: run supabase/schema.sql. Using crm_docs for now.')}else throw e}
    const ch=sb.channel('crm-live');CH=ch;
    if(LEGACY){
      const {data,error}=await sb.from(OLD).select('col,id,data');if(error)throw error;
      COLS.forEach(c=>{D[c]=[];ready[c]=1});
      data.forEach(r=>{if(D[r.col])D[r.col].push(Object.assign({},r.data,{id:r.id}))});
      ch.on('postgres_changes',{event:'*',schema:'public',table:OLD},p=>{const r=p.eventType==='DELETE'?p.old:p.new;const c=r&&r.col;if(!c||!D[c])return;
        if(p.eventType==='DELETE')D[c]=D[c].filter(x=>x.id!==r.id);else{const o=Object.assign({},r.data,{id:r.id});const i=D[c].findIndex(x=>x.id===o.id);if(i<0)D[c].push(o);else D[c][i]=o}schedule()});
    }else{
      COLS.forEach((c,i)=>{D[c]=all[i];ready[c]=1});
      const me=D.team.find(t=>t.uid===UID&&t.active!==false);TEAM_ID=me?me.id:'';
      COLS.forEach(c=>ch.on('postgres_changes',{event:'*',schema:'public',table:c},p=>applyChange(c,p)));
    }
    ch.subscribe();
  }catch(e){
    console.error('Supabase unavailable',e);DB=null;LOCAL=true;loadLocal();
    setTimeout(()=>toast('Could not reach the shared database. Working in this browser only.','err'),800)}
}
async function put(c,obj){
  obj.id=obj.id||uid();
  const i=D[c].findIndex(x=>x.id===obj.id);if(i<0)D[c].push(obj);else D[c][i]=obj;
  if(LOCAL)persist(c);else{
    let error;
    if(LEGACY){const body=JSON.parse(JSON.stringify(obj));delete body.id;({error}=await DB.from(OLD).upsert({col:c,id:obj.id,data:body,updated_at:new Date().toISOString()}))}
    else{await uploadMedia(c,obj);({error}=await DB.from(c).upsert(toRow(c,JSON.parse(JSON.stringify(obj)))))}
    if(error)toast('Not saved: '+(error.message||'error'),'err')}
  schedule();return obj}
async function del(c,id){
  const old=D[c].find(x=>x.id===id);
  D[c]=D[c].filter(x=>x.id!==id);
  if(LOCAL)persist(c);else if(LEGACY){const {error}=await DB.from(OLD).delete().match({col:c,id});if(error)toast('Could not delete','err')}
  else{const {error}=await DB.from(c).delete().eq('id',id);if(error)toast('Could not delete','err');else removeMedia(c,old)}
  schedule()}
const by=(c,id)=>D[c].find(x=>x.id===id);

export { COLS, D, DB, LOCAL, CAN_WRITE, AUTH, TEAM_ID, needLogin, signIn, signOut, enquire, teamApi, upsertLocal, ready, rq, schedule, persist, initStore, put, del, by };
