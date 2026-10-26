// sign-in helpers
import { D, LOCAL, clearData, loadAll, sb } from './store.js';

// Browser-only mode: passwords are stored hashed in the team record.
async function hashPin(pin,mobile){const s='olo|'+mobile+'|'+pin;try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return 'p:'+s}}

// Supabase mode: each person is a Supabase user. The mobile number becomes a login address; it is never emailed.
// Keep in sync with api/_admin.js.
const emailFor=mobile=>mobile+'@team.olohomes.in';
const MIN_PW=6;

// Signs in and loads the team's data. Returns the team member, or throws with a message to show.
async function signIn(mobile,password){
  const {data,error}=await sb.auth.signInWithPassword({email:emailFor(mobile),password});
  if(error)throw new Error(/invalid/i.test(error.message)?'Mobile number or password is not right.':error.message);
  await loadAll();
  const t=D.team.find(x=>x.uid===data.user.id&&x.active!==false);
  if(!t){await signOut();throw new Error('This account is switched off. Ask your admin.')}
  return t}
async function signOut(){if(!LOCAL){try{await sb.auth.signOut()}catch(e){}clearData()}}

export { hashPin, emailFor, MIN_PW, signIn, signOut };
