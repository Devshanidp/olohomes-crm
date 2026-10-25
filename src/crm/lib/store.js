// data store (shared db with local fallback)
import { render } from '../app/render.js';
import { ST } from './session.js';
import { lsGet, lsSet, toast, uid } from './utils.js';

const COLS=['leads','products','orders','meetings','tasks','team','albums','settings','notes','photos'];
const D={};COLS.forEach(c=>D[c]=[]);
let DB=null,LOCAL=false,CAN_WRITE=true;
const ready={};let rq=0;
const schedule=()=>{cancelAnimationFrame(rq);rq=requestAnimationFrame(()=>{if(!ST.busy)render()})};
function persist(c){lsSet('olo_'+c,JSON.stringify(D[c]))}
async function initStore(){
  try{const cl=window.claude;DB=cl&&cl.use?await cl.use('db'):null}catch(e){DB=null}
  try{const cl=window.claude;const u=cl&&cl.use?await cl.use('user'):null;if(u&&u.can){const w=u.can('data.write');if(w===false)CAN_WRITE=false}}catch(e){}
  if(!DB){LOCAL=true;COLS.forEach(c=>{try{D[c]=JSON.parse(lsGet('olo_'+c,'[]'))}catch(e){D[c]=[]}});return}
  const subs=COLS.map(c=>new Promise(res=>{
    try{DB.collection('olo_'+c).onSnapshot(s=>{D[c]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));if(!ready[c]){ready[c]=1;res()}else schedule()},()=>res())}catch(e){res()}
  }));
  await Promise.race([Promise.all(subs),new Promise(r=>setTimeout(r,6000))]);
}
async function put(c,obj){
  obj.id=obj.id||uid();
  const i=D[c].findIndex(x=>x.id===obj.id);if(i<0)D[c].push(obj);else D[c][i]=obj;
  if(LOCAL)persist(c);else{const body=JSON.parse(JSON.stringify(obj));delete body.id;
    try{await DB.collection('olo_'+c).doc(obj.id).set(body)}catch(e){toast('Not saved: '+(e&&(e.message||e.code)||'error')+(e&&e.code==='invalid_argument'?' (ask the owner for Contributor access)':''),1)}}
  schedule();return obj}
async function del(c,id){
  D[c]=D[c].filter(x=>x.id!==id);
  if(LOCAL)persist(c);else{try{await DB.collection('olo_'+c).doc(id).delete()}catch(e){toast('Could not delete','err')}}
  schedule()}
const by=(c,id)=>D[c].find(x=>x.id===id);

export { COLS, D, DB, LOCAL, CAN_WRITE, ready, rq, schedule, persist, initStore, put, del, by };
