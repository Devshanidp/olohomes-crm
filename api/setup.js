// GET: does the CRM still need its first (owner) account?  POST: create that owner account.
import { MIN_PW, adminClient, digits, emailFor, err, fail, rid, send } from './_admin.js';

export default async function handler(req,res){
  try{
    const db=adminClient();
    const {count,error}=await db.from('records').select('id',{count:'exact',head:true}).eq('col','team');
    if(error)throw error;
    if(req.method==='GET')return send(res,200,{needsSetup:count===0});
    if(req.method!=='POST')throw err(405,'Method not allowed');
    if(count>0)throw err(409,'This CRM is already set up. Log in instead.');

    const b=req.body||{};const mobile=digits(b.mobile);const name=String(b.name||'').trim();const password=String(b.password||'');
    if(!name||mobile.length<10)throw err(400,'Enter your name and a 10-digit mobile number.');
    if(password.length<MIN_PW)throw err(400,`Password must be at least ${MIN_PW} characters.`);

    const {data:u,error:ue}=await db.auth.admin.createUser({email:emailFor(mobile),password,email_confirm:true});
    if(ue)throw err(400,ue.message);
    const rec={name,mobile,role:'admin',dept:'management',active:true,target:1500000,created:Date.now(),uid:u.user.id};
    const {error:ie}=await db.from('records').insert({col:'team',id:rid(),data:rec});
    if(ie){await db.auth.admin.deleteUser(u.user.id);throw ie}
    const company=String(b.company||'').trim();
    if(company)await db.from('records').upsert({col:'settings',id:'main',data:{company}});
    send(res,200,{ok:true});
  }catch(e){fail(res,e)}
}
