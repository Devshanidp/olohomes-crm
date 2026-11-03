// login
import { render } from '../app/render.js';
import { MIN_PW, hashPin, signIn } from '../lib/auth.js';
import { staleSweep } from '../lib/automationRules.js';
import { CFGDEF, ST, company, saveCfg } from '../lib/session.js';
import { D, LOCAL, api, put } from '../lib/store.js';
import { $, digits, esc, ico, lsSet } from '../lib/utils.js';
import { fld, fv, inp } from '../ui/modal.js';

const isFirst=()=>LOCAL?D.team.length===0:!!ST.needsSetup;
function loginView(){
  const first=isFirst();
  return `<div class="login"><div class="box"><div class="row" style="gap:10px"><span class="logo" style="width:42px;height:42px;border-radius:12px;background:var(--accent);display:grid;place-items:center;color:var(--accent-ink)">${ico('home')}</span><b style="font:800 20px var(--fd)">${esc(company())}</b></div>
  <h1>${first?'Set up your CRM':'Welcome back'}</h1><p style="color:var(--muted);margin:0 0 16px">${first?'Create the owner account. You add the team from the Admin panel.':'Log in with your mobile number and password.'}</p>
  <form id="lf">${first?fld('Company name',inp('company','Olohomes')):''}${first?fld('Your name',inp('name','','text','Owner name','required')):''}
  ${fld('Mobile number',inp('mobile','','tel','10-digit mobile','required inputmode="numeric" autocomplete="tel"'))}
  ${fld(first?`Password (at least ${MIN_PW} characters)`:'Password',inp('pin','','password','','required autocomplete="'+(first?'new-password':'current-password')+'"'))}
  <p id="lerr" style="color:var(--red);min-height:18px;margin:0 0 6px"></p>
  <button class="btn pri" style="width:100%;justify-content:center" type="submit">${first?'Create account & start':'Log in'}</button></form>
  ${LOCAL?'<p class="note" style="margin-top:14px">Preview mode: data is stored only in this browser.</p>':''}</div></div>`}
function wireLogin(){
  const f=$('#lf');if(!f)return;
  f.onsubmit=async e=>{e.preventDefault();const v=fv(f);const raw=v.mobile.trim();const mob=raw==='admin'?'admin':digits(raw).slice(-10);const err=$('#lerr');const btn=f.querySelector('button[type=submit]');
    if(mob.length<10&&v.mobile.trim()!=='admin'){err.textContent='Enter a 10-digit mobile number.';return}
    const first=isFirst();
    if(first&&v.pin.length<MIN_PW){err.textContent=`Password must be at least ${MIN_PW} characters.`;return}
    if(!v.pin){err.textContent='Enter your password.';return}
    btn.disabled=true;err.textContent='';
    try{
      if(LOCAL){
        const h=await hashPin(v.pin,mob);
        if(first){
          if(v.company)await saveCfg({company:v.company});
          const t=await put('team',{name:v.name,mobile:mob,pin:h,role:'admin',dept:'management',active:true,target:CFGDEF.target,created:Date.now()});
          return done(t)}
        const t=D.team.find(x=>x.mobile===mob&&x.active!==false);
        if(!t||t.pin!==h)throw new Error('Mobile number or password is not right.');
        return done(t)}
      if(first){if(!v.name.trim())throw new Error('Enter your name.');await api('/api/setup',{company:v.company,name:v.name,mobile:mob,password:v.pin});ST.needsSetup=false}
      done(await signIn(mob,v.pin))
    }catch(x){err.textContent=x.message||'Could not log in.';btn.disabled=false}}}
function done(t){ST.me=t.id;if(LOCAL)lsSet('olo_me',t.id);afterLogin()}
function afterLogin(){render();staleSweep();try{if('Notification' in window&&Notification.permission==='default')Notification.requestPermission()}catch(e){}}

export { loginView, wireLogin, afterLogin };
