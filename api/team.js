// Admin-only: add, change or delete a team member together with their login.
import { MIN_PW, adminClient, digits, emailFor, err, fail, rid, send, teamList, toRow } from './_admin.js';

// Fields the server always sets itself; everything else in the record is kept as sent.
const SERVER_ONLY=['id','uid','pin','mobile','created'];

export default async function handler(req,res){
  try{
    if(req.method!=='POST')throw err(405,'Method not allowed');
    const db=adminClient();
    const token=String(req.headers.authorization||'').replace(/^Bearer /,'');
    const {data:au}=token?await db.auth.getUser(token):{data:{}};
    if(!au||!au.user)throw err(401,'Please log in again.');
    const team=await teamList(db);
    const me=team.find(t=>t.uid===au.user.id&&t.active!==false);
    if(!me||me.role!=='admin')throw err(403,'Only admins can manage the team.');

    const b=req.body||{};
    const old=b.id?team.find(t=>t.id===b.id):null;
    if(b.id&&!old)throw err(404,'That team member no longer exists.');
    const otherAdmins=team.some(t=>t.id!==b.id&&t.role==='admin'&&t.active!==false);

    if(b.action==='delete'){
      if(old.id===me.id)throw err(400,'You cannot delete yourself.');
      if(old.role==='admin'&&!otherAdmins)throw err(400,'Keep at least one active admin.');
      if(old.uid){const {error}=await db.auth.admin.deleteUser(old.uid);if(error&&!/not.found/i.test(error.message))throw error}
      const {error}=await db.from('team').delete().eq('id',old.id);if(error)throw error;
      return send(res,200,{ok:true});
    }
    if(b.action!=='save')throw err(400,'Unknown action');

    const r=b.record||{};const mobile=digits(r.mobile);const password=String(b.password||'');
    if(!String(r.name||'').trim()||(mobile!=='admin'&&mobile.length<10))throw err(400,'Add a name and 10-digit mobile.');
    if(typeof r.role!=='string'||!r.role)throw err(400,'Choose a role.');
    if(team.some(t=>t.mobile===mobile&&t.id!==b.id))throw err(400,'That mobile number is already used.');
    if(password&&password.length<MIN_PW)throw err(400,`Password must be at least ${MIN_PW} characters.`);
    if(old&&old.id===me.id&&(r.role!=='admin'||r.active===false))throw err(400,'You cannot remove your own admin access or deactivate yourself.');
    if(old&&old.role==='admin'&&(r.role!=='admin'||r.active===false)&&!otherAdmins)throw err(400,'Keep at least one active admin.');

    let uid=old&&old.uid;
    if(uid){
      const patch={};if(old.mobile!==mobile)patch.email=emailFor(mobile);if(password)patch.password=password;
      if(Object.keys(patch).length){const {error}=await db.auth.admin.updateUserById(uid,patch);if(error)throw err(400,error.message)}
    }else{
      // New person, or one restored from a backup who has no login yet.
      if(!password)throw err(400,old?'Set a password so this person can log in.':'Set a login password.');
      const {data:u,error}=await db.auth.admin.createUser({email:emailFor(mobile),password,email_confirm:true});
      if(error)throw err(400,/already/i.test(error.message)?'That mobile number already has a login.':error.message);
      uid=u.user.id;
    }
    const rec=Object.assign({},old||{created:Date.now()});delete rec.id;delete rec.pin;
    for(const k in r)if(!SERVER_ONLY.includes(k)&&r[k]!==undefined)rec[k]=r[k];
    rec.name=String(rec.name).trim();rec.mobile=mobile;rec.uid=uid;rec.active=r.active!==false;
    const id=old?old.id:rid();
    const {error}=await db.from('team').upsert(Object.assign(toRow('team',Object.assign({id},rec)),{updated_at:new Date().toISOString()}));
    if(error){if(!old)await db.auth.admin.deleteUser(uid);throw error}
    send(res,200,{record:Object.assign({},rec,{id})});
  }catch(e){fail(res,e)}
}
