// OLO HOMES CRM public website enquiry form: saves a lead on the server (no staff login needed).
// Deployed with verify_jwt = false. Calls public.crm_enquiry (service role only).
import { createClient } from 'jsr:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const s = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let b: Record<string, unknown> = {};
  try { b = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const name = s(b.name, 120);
  const phone = String(b.phone ?? '').replace(/\D/g, '').slice(-10);
  if (!name || phone.length !== 10) return json({ error: 'invalid' }, 400);
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data, error } = await admin.rpc('crm_enquiry', {
    p_name: name, p_phone: phone, p_city: s(b.city, 120), p_interest: s(b.interest, 120),
    p_budget: Number(b.budget) || 0, p_msg: s(b.msg, 2000), p_ip: ip,
  });
  if (error) { console.error(error); return json({ error: 'server' }, 500); }
  if (data?.limited) return json({ error: 'limited' }, 429);
  return json({ ok: true });
});
