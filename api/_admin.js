// Shared helpers for the server functions. Files starting with _ are not routes on Vercel.
import { createClient } from '@supabase/supabase-js';
import { fromRow, toRow } from '../src/crm/lib/tables.js';
export { fromRow, toRow };

const URL=process.env.SUPABASE_URL||'https://gvnfdlzeynrfhyijuubz.supabase.co';
const KEY=process.env.SUPABASE_SECRET_KEY;

// Full-access client. Only ever used on the server.
export function adminClient(){
  if(!KEY)throw new Error('SUPABASE_SECRET_KEY is not set on the server');
  return createClient(URL,KEY,{auth:{persistSession:false,autoRefreshToken:false}});
}
// Keep in sync with src/crm/lib/auth.js
export const emailFor=mobile=>mobile+'@team.olohomes.in';
export const MIN_PW=6;
export const digits=s=>String(s||'').trim().toLowerCase()==='admin'?'admin':String(s||'').replace(/\D/g,'').slice(-10);
export const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);

export async function teamList(db){
  const {data,error}=await db.from('team').select('*');
  if(error)throw error;
  return data.map(r=>fromRow('team',r));
}
export function send(res,code,body){res.status(code).json(body)}
export function fail(res,e){const code=e&&e.status||500;send(res,code,{error:e&&e.message||'Server error'})}
export function err(status,message){const e=new Error(message);e.status=status;return e}
