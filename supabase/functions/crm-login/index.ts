// OLO HOMES CRM login: checks mobile + PIN on the server (with lockout) and returns a Supabase session.
// Deployed with verify_jwt = false. Calls public.crm_login_check / crm_link_auth (service role only).
import { createClient } from 'jsr:@supabase/supabase-js@2';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const ALLOWED = ['https://crm.olohomes.in', 'http://localhost:5173', 'http://localhost:4173'];

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  const ok = ALLOWED.includes(o) || /^https:\/\/olo[a-z0-9-]*\.vercel\.app$/.test(o);
  return {
    'Access-Control-Allow-Origin': ok ? o : ALLOWED[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}
const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } });

async function sha256(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
function randomPassword() {
  const a = new Uint8Array(32); crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  if (req.method !== 'POST') return json(req, { error: 'method' }, 405);
  let body: { mobile?: string; pin?: string } = {};
  try { body = await req.json(); } catch { return json(req, { error: 'bad_request' }, 400); }
  const mobile = String(body.mobile || '').replace(/\D/g, '').slice(-10);
  const pin = String(body.pin || '');
  if (mobile.length !== 10 || !/^\d{4}$/.test(pin)) return json(req, { error: 'invalid' }, 400);
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';

  const admin = createClient(URL_, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  const hash = await sha256('olo|' + mobile + '|' + pin);
  const { data: chk, error: e1 } = await admin.rpc('crm_login_check', { p_mobile: mobile, p_hash: hash, p_ip: ip });
  if (e1) { console.error('check', e1); return json(req, { error: 'server' }, 500); }
  if (chk?.locked) return json(req, { error: 'locked' }, 429);
  if (!chk?.ok) return json(req, { error: 'wrong' }, 401);

  const teamId = chk.team_id as string;
  const email = `staff-${teamId}@crm.olohomes.in`;
  const password = randomPassword();
  let userId = chk.user_id as string | null;
  if (userId) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password, app_metadata: { crm: 'staff', team_id: teamId } });
    if (error) { console.error('update', error); userId = null; }
  }
  if (!userId) {
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { crm: 'staff', team_id: teamId } });
    if (error || !data.user) {
      const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const u = list?.users?.find((x) => x.email === email);
      if (!u) { console.error('create', error); return json(req, { error: 'server' }, 500); }
      userId = u.id;
      await admin.auth.admin.updateUserById(userId, { password, app_metadata: { crm: 'staff', team_id: teamId } });
    } else userId = data.user.id;
    const { error: e2 } = await admin.rpc('crm_link_auth', { p_team: teamId, p_user: userId });
    if (e2) { console.error('link', e2); return json(req, { error: 'server' }, 500); }
  }

  const pub = createClient(URL_, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: s, error: e3 } = await pub.auth.signInWithPassword({ email, password });
  if (e3 || !s.session) { console.error('signin', e3); return json(req, { error: 'server' }, 500); }
  return json(req, { team_id: teamId, access_token: s.session.access_token, refresh_token: s.session.refresh_token });
});
