// Website enquiry form: adds the visitor as a new lead (or notes a repeat enquiry on the existing lead).
// Runs on the server with the secret key, so visitors never get any access to the database.
import { adminClient, digits, err, fail, fromRow, rid, send, teamList, toRow } from './_admin.js';

const s=(v,n)=>String(v??'').trim().slice(0,n);
const hits=new Map();   // simple per-instance limit: 10 enquiries an hour from one address

export default async function handler(req,res){
  try{
    if(req.method!=='POST')throw err(405,'Method not allowed');
    const ip=String(req.headers['x-forwarded-for']||'').split(',')[0].trim()||'unknown';
    const now=Date.now();const h=(hits.get(ip)||[]).filter(t=>now-t<3600e3);
    if(h.length>=10)throw err(429,'Too many enquiries. Please call or WhatsApp us.');
    hits.set(ip,h.concat(now));
    const b=req.body||{};
    const name=s(b.name,120),phone=digits(b.phone),msg=s(b.msg,2000);
    if(!name||phone.length!==10)throw err(400,'Add your name and a 10-digit mobile number.');
    const db=adminClient();

    const {data:found,error:fe}=await db.from('leads').select('*').ilike('phone','%'+phone);
    if(fe)throw fe;
    const old=(found||[]).map(r=>fromRow('leads',r)).find(l=>digits(l.phone)===phone);
    if(old){
      old.log=(Array.isArray(old.log)?old.log:[]).concat([{t:now,by:old.owner||'',kind:'create',text:'Enquired again from the website form'+(msg?': '+msg:'')}]);
      const {error}=await db.from('leads').upsert(Object.assign(toRow('leads',old),{updated_at:new Date().toISOString()}));if(error)throw error;
      return send(res,200,{ok:true});
    }
    // Give the lead to the active non-admin with the fewest open leads (else the first active person).
    const team=(await teamList(db)).filter(t=>t.active!==false);
    const {data:open}=await db.from('leads').select('owner,stage');
    const load=id=>(open||[]).filter(l=>l.owner===id&&!['Won','Lost'].includes(l.stage)).length;
    const pool=team.filter(t=>t.role!=='admin');
    const owner=(pool.length?pool:team).sort((a,b)=>load(a.id)-load(b.id)||(a.created||0)-(b.created||0))[0];
    const by=owner?owner.id:'';
    const lead={id:rid(),name,phone,source:'Website',city:s(b.city,120),interest:s(b.interest,120),budget:Number(b.budget)||0,stage:'New',owner:by,created:now,
      log:[{t:now,by,kind:'create',text:'Lead created from the website enquiry form'}],capture:'form',stageAt:now};
    const {error}=await db.from('leads').insert(Object.assign(toRow('leads',lead),{updated_at:new Date().toISOString()}));if(error)throw error;
    if(msg){const {error:ne}=await db.from('notes').insert(Object.assign(toRow('notes',{id:rid(),lead:lead.id,kind:'followup',text:msg,t:now,by}),{updated_at:new Date().toISOString()}));if(ne)console.error('enquiry note',ne)}
    send(res,200,{ok:true});
  }catch(e){fail(res,e)}
}
