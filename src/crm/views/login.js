// login
import { render } from '../app/render.js';
import { hashPin } from '../lib/auth.js';
import { staleSweep } from '../lib/automationRules.js';
import { CFGDEF, ST, company, saveCfg } from '../lib/session.js';
import { D, LOCAL, put, signIn } from '../lib/store.js';
import { $, brandLogo, digits, esc, ico, lsSet } from '../lib/utils.js';
import { fld, fv, inp } from '../ui/modal.js';

function loginView(){
  const first=LOCAL&&D.team.length===0;
  return `<div class="login"><div class="box"><div class="row" style="gap:10px">${brandLogo('width:56px;height:56px;border-radius:14px')}<b style="font:800 20px var(--fd)">${esc(company())}</b></div>
  <h1>${first?'Set up your CRM':'Welcome back'}</h1><p style="color:var(--muted);margin:0 0 16px">${first?'Create the owner account. You add the sales team from the Admin panel.':(LOCAL?'Log in with your mobile number and 4-digit PIN.':'Log in with your mobile number and password.')}</p>
  <form id="lf">${first?fld('Company name',inp('company','OLO HOMES')):''}${first?fld('Your name',inp('name','','text','Owner name','required')):''}
  ${fld('Mobile number',inp('mobile','',LOCAL?'tel':'text',LOCAL?'10-digit mobile':'10-digit mobile (or admin)','required autocomplete="username"'))}
  ${LOCAL?fld('PIN',inp('pin','','password','4 digits','required inputmode="numeric" maxlength="4" autocomplete="current-password"')):fld('Password',inp('pin','','password','Your password','required autocomplete="current-password"'))}
  <p id="lerr" style="color:var(--red);min-height:18px;margin:0 0 6px"></p>
  <button class="btn pri" style="width:100%;justify-content:center" type="submit">${first?'Create account & start':'Log in'}</button></form>
  ${LOCAL?'<p class="note" style="margin-top:14px">Preview mode: data is stored only in this browser.</p>':''}<a class="back" href="#">← Back to website</a></div></div>`}
function wireLogin(){
  const f=$('#lf');if(!f)return;
  f.onsubmit=async e=>{e.preventDefault();const v=fv(f);const raw=String(v.mobile||'').trim().toLowerCase();
    // the live database has an 'admin' login (admin@team.olohomes.in) besides 10-digit mobiles
    const mob=!LOCAL&&raw==='admin'?'admin':digits(raw).slice(-10);const err=$('#lerr');
    if(mob!=='admin'&&mob.length<10){err.textContent='Enter a 10-digit mobile number.';return}
    if(LOCAL&&!/^\d{4}$/.test(v.pin)){err.textContent='PIN must be 4 digits.';return}
    if(!LOCAL){if(!v.pin){err.textContent='Enter your password.';return}const btn=f.querySelector('button[type=submit]');btn.disabled=true;err.textContent='';
      const r=await signIn(mob,v.pin);btn.disabled=false;
      if(r.error){err.textContent=r.error;return}
      ST.me=r.teamId;lsSet('olo_me',r.teamId);afterLogin();return}
    const h=await hashPin(v.pin,mob);
    if(D.team.length===0){
      if(v.company)await saveCfg({company:v.company});
      const t=await put('team',{name:v.name,mobile:mob,pin:h,role:'admin',roles:['sales'],owner:true,designation:'Managing Director (MD)',active:true,target:CFGDEF.target,created:Date.now()});
      ST.me=t.id;lsSet('olo_me',t.id);afterLogin();return}
    const t=D.team.find(x=>x.mobile===mob&&x.active!==false);
    if(!t||t.pin!==h){err.textContent='Mobile number or PIN is not right.';return}
    ST.me=t.id;lsSet('olo_me',t.id);afterLogin()}}
function afterLogin(){if(location.hash==='#login')history.replaceState(null,'',location.pathname+location.search);render();staleSweep();try{if('Notification' in window&&Notification.permission==='default')Notification.requestPermission()}catch(e){}}

export { loginView, wireLogin, afterLogin };
