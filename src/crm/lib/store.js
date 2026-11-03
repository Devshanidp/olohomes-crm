// data store: Supabase (shared by the whole team, live updates), or this browser only when no keys are set
import { createClient } from '@supabase/supabase-js';
import { render } from '../app/render.js';
import { ST } from './session.js';
import { lsGet, lsSet, toast, uid } from './utils.js';
import { fromRow, toRow } from './tables.js';

const COLS=['leads','products','orders','meetings','tasks','team','albums','settings','notes','photos','dailyreports'];
const D={};COLS.forEach(c=>D[c]=[]);

// Each list is its own Supabase table (see tables.js and supabase/schema.sql).
// The publishable key is meant to be public: data is protected by sign-in and the rules in supabase/schema.sql.
const SB_URL=import.meta.env.VITE_SUPABASE_URL??'https://gvnfdlzeynrfhyijuubz.supabase.co';
const SB_KEY=import.meta.env.VITE_SUPABASE_KEY??'sb_publishable_tPdYzOfx77mnAt9AS_oxFA_uJZh4Std';
const sb=SB_URL&&SB_KEY?createClient(SB_URL,SB_KEY):null;
const LOCAL=!sb;

let rq=0,chan=null;
const schedule=()=>{cancelAnimationFrame(rq);rq=requestAnimationFrame(()=>{if(!ST.busy)render()})};
function persist(c){lsSet('olo_'+c,JSON.stringify(D[c]))}
function upsertLocal(c,obj){const i=D[c].findIndex(x=>x.id===obj.id);if(i<0)D[c].push(obj);else D[c][i]=obj}

async function initStore(){
  if(LOCAL)COLS.forEach(c=>{try{D[c]=JSON.parse(lsGet('olo_'+c,'[]'))}catch(e){D[c]=[]}});
}
// Load everything the signed-in person can see, then listen for changes from the rest of the team.
async function loadAll(){
  if(LOCAL)return;
  const next={};
  await Promise.all(COLS.map(async c=>{
    next[c]=[];
    for(let from=0;;from+=1000){
      const {data,error}=await sb.from(c).select('*').order('id').range(from,from+999);
      if(error)throw error;
      data.forEach(r=>next[c].push(fromRow(c,r)));
      if(data.length<1000)break}}));
  COLS.forEach(c=>D[c]=next[c]);
  listen()}
function listen(){
  if(chan)sb.removeChannel(chan);
  chan=sb.channel('crm');
  COLS.forEach(c=>chan.on('postgres_changes',{event:'*',schema:'public',table:c},p=>{
    if(p.eventType==='DELETE'){const id=(p.old||{}).id;D[c]=D[c].filter(x=>x.id!==id)}
    else{
      // Live updates can leave out big values that did not change (like photos): keep the copy we have.
      const old=D[c].find(x=>x.id===p.new.id);const row=old?Object.assign(toRow(c,old),p.new):p.new;
      upsertLocal(c,fromRow(c,row))}
    schedule()}));
  chan.subscribe()}
function clearData(){if(chan){sb.removeChannel(chan);chan=null}COLS.forEach(c=>D[c]=[])}

async function put(c,obj){
  obj.id=obj.id||uid();
  upsertLocal(c,obj);
  if(LOCAL)persist(c);else{const row=toRow(c,JSON.parse(JSON.stringify(obj)));row.updated_at=new Date().toISOString();
    const {error}=await sb.from(c).upsert(row);
    if(error)toast('Not saved: '+(error.message||'error'),'err')}
  schedule();return obj}
async function del(c,id){
  D[c]=D[c].filter(x=>x.id!==id);
  if(LOCAL)persist(c);else{const {error}=await sb.from(c).delete().eq('id',id);if(error)toast('Could not delete','err')}
  schedule()}
const by=(c,id)=>D[c].find(x=>x.id===id);

// Calls the server functions in /api, signed in as the current person.
async function api(path,body){
  const {data:{session}}=await sb.auth.getSession();
  const r=await fetch(path,{method:body?'POST':'GET',headers:Object.assign({'Content-Type':'application/json'},session?{Authorization:'Bearer '+session.access_token}:{}),body:body?JSON.stringify(body):undefined});
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw new Error(j.error||'Server error ('+r.status+')');
  return j}

export { COLS, D, sb, LOCAL, schedule, persist, initStore, loadAll, clearData, put, del, by, upsertLocal, api };
