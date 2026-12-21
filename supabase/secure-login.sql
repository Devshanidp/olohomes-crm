-- OLO HOMES CRM: server-side PIN login and staff-only access.
-- Same as Homefy CRM's Supabase migrations "crm_secure_login_phase1" and "crm_secure_login_phase2_lockdown".
-- Run once in the NEW database, after schema.sql. Then deploy the Edge Functions crm-login and crm-enquiry
-- (verify_jwt = false). security.sql is already included at the end of this file.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.team_pins (team_id text primary key, pin_hash text not null, updated_at timestamptz not null default now());
create table if not exists private.team_auth (team_id text primary key, user_id uuid not null unique, created_at timestamptz not null default now());
create table if not exists private.login_attempts (id bigserial primary key, mobile text, ip text, ok boolean not null, at timestamptz not null default now());
create index if not exists login_attempts_mobile_at on private.login_attempts(mobile, at);
create index if not exists login_attempts_ip_at on private.login_attempts(ip, at);
create table if not exists private.enquiry_log (id bigserial primary key, ip text, at timestamptz not null default now());
create index if not exists enquiry_log_ip_at on private.enquiry_log(ip, at);
revoke all on all tables in schema private from public, anon, authenticated;

insert into private.team_pins(team_id, pin_hash)
select id, pin from public.team where pin is not null and pin <> ''
on conflict (team_id) do update set pin_hash = excluded.pin_hash, updated_at = now();

-- PINs set from the Admin panel go to the private table and are wiped from public.team.
create or replace function private.capture_team_pin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.pin is not null and new.pin <> '' then
    insert into private.team_pins(team_id, pin_hash) values (new.id, new.pin)
    on conflict (team_id) do update set pin_hash = excluded.pin_hash, updated_at = now();
  end if;
  new.pin := null;
  return new;
end $$;
drop trigger if exists team_capture_pin on public.team;
create trigger team_capture_pin before insert or update on public.team
for each row execute function private.capture_team_pin();
update public.team set pin = null where pin is not null;

create or replace function public.is_crm_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.team_auth a join public.team t on t.id = a.team_id
    where a.user_id = auth.uid() and coalesce(t.active, true)
  );
$$;
revoke all on function public.is_crm_staff() from public, anon;
grant execute on function public.is_crm_staff() to authenticated;

create or replace function public.crm_login_check(p_mobile text, p_hash text, p_ip text)
returns json language plpgsql security definer set search_path = '' as $$
declare v_team text; v_ok boolean := false; v_user uuid; v_fail_m int; v_fail_ip int;
begin
  select count(*) into v_fail_m from private.login_attempts where mobile = p_mobile and not ok and at > now() - interval '15 minutes';
  select count(*) into v_fail_ip from private.login_attempts where ip = p_ip and not ok and at > now() - interval '15 minutes';
  if v_fail_m >= 5 or v_fail_ip >= 20 then
    return json_build_object('ok', false, 'locked', true);
  end if;
  select t.id into v_team from public.team t join private.team_pins p on p.team_id = t.id
   where t.mobile = p_mobile and coalesce(t.active, true) and p.pin_hash = p_hash limit 1;
  v_ok := v_team is not null;
  insert into private.login_attempts(mobile, ip, ok) values (p_mobile, p_ip, v_ok);
  if not v_ok then return json_build_object('ok', false, 'locked', false); end if;
  select user_id into v_user from private.team_auth where team_id = v_team;
  return json_build_object('ok', true, 'team_id', v_team, 'user_id', v_user);
end $$;
revoke all on function public.crm_login_check(text, text, text) from public, anon, authenticated;
grant execute on function public.crm_login_check(text, text, text) to service_role;

create or replace function public.crm_link_auth(p_team text, p_user uuid) returns void
language sql security definer set search_path = '' as $$
  insert into private.team_auth(team_id, user_id) values (p_team, p_user)
  on conflict (team_id) do update set user_id = excluded.user_id;
$$;
revoke all on function public.crm_link_auth(text, uuid) from public, anon, authenticated;
grant execute on function public.crm_link_auth(text, uuid) to service_role;

create or replace function public.crm_enquiry(p_name text, p_phone text, p_city text, p_interest text, p_budget numeric, p_msg text, p_ip text)
returns json language plpgsql security definer set search_path = '' as $$
declare v_n int; v_lead text; v_owner text; v_now bigint := (extract(epoch from now())*1000)::bigint; v_log jsonb;
begin
  select count(*) into v_n from private.enquiry_log where ip = p_ip and at > now() - interval '1 hour';
  if v_n >= 10 then return json_build_object('ok', false, 'limited', true); end if;
  insert into private.enquiry_log(ip) values (p_ip);
  select id, owner into v_lead, v_owner from public.leads where right(regexp_replace(coalesce(phone,''), '\D', '', 'g'), 10) = p_phone limit 1;
  if v_lead is not null then
    update public.leads set log = coalesce(log, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('t', v_now, 'by', owner, 'kind', 'create', 'text', 'Enquired again from the website form' || case when coalesce(p_msg,'') <> '' then ': ' || p_msg else '' end)), updated_at = now()
     where id = v_lead;
    return json_build_object('ok', true, 'dup', true);
  end if;
  select t.id into v_owner from public.team t
   where coalesce(t.active, true) and coalesce(t.role, '') <> 'admin'
   order by (select count(*) from public.leads l where l.owner = t.id and coalesce(l.stage,'') not in ('Won','Lost')), t.created_ms
   limit 1;
  if v_owner is null then select id into v_owner from public.team where coalesce(active, true) order by created_ms limit 1; end if;
  v_lead := substr(md5(random()::text || clock_timestamp()::text), 1, 10);
  v_log := jsonb_build_array(jsonb_build_object('t', v_now, 'by', v_owner, 'kind', 'create', 'text', 'Lead created from the website enquiry form'));
  insert into public.leads(id, name, phone, source, city, interest, budget, stage, owner, created_ms, log, extra)
  values (v_lead, left(p_name, 120), p_phone, 'Website', left(p_city, 120), left(p_interest, 120), coalesce(p_budget, 0), 'New', v_owner, v_now, v_log,
          jsonb_build_object('capture', 'form', 'stageAt', v_now));
  if coalesce(trim(p_msg), '') <> '' then
    insert into public.notes(id, lead, kind, text, created_ms, created_by)
    values (substr(md5(random()::text || clock_timestamp()::text), 1, 10), v_lead, 'followup', left(trim(p_msg), 2000), v_now, v_owner);
  end if;
  return json_build_object('ok', true, 'dup', false);
end $$;
revoke all on function public.crm_enquiry(text, text, text, text, numeric, text, text) from public, anon, authenticated;
grant execute on function public.crm_enquiry(text, text, text, text, numeric, text, text) to service_role;
-- Staff-only access to every CRM table.
do $$
declare t text;
begin
  foreach t in array array['team','leads','products','orders','meetings','tasks','notes','albums','photos','settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "crm all" on public.%I', t);
    execute format('drop policy if exists "crm read" on public.%I', t);
    execute format('drop policy if exists "crm insert" on public.%I', t);
    execute format('drop policy if exists "crm update" on public.%I', t);
    execute format('drop policy if exists "crm delete" on public.%I', t);
    execute format('drop policy if exists "crm staff" on public.%I', t);
    execute format('create policy "crm staff" on public.%I for all to authenticated using ((select public.is_crm_staff())) with check ((select public.is_crm_staff()))', t);
  end loop;
end $$;

-- Photos and voice notes: anyone with the exact link can view (public bucket), only staff can upload, change or delete.
drop policy if exists "crm media read"   on storage.objects;
drop policy if exists "crm media upload" on storage.objects;
drop policy if exists "crm media update" on storage.objects;
drop policy if exists "crm media delete" on storage.objects;
create policy "crm media upload" on storage.objects for insert to authenticated with check (bucket_id = 'crm-media' and (select public.is_crm_staff()));
create policy "crm media update" on storage.objects for update to authenticated using (bucket_id = 'crm-media' and (select public.is_crm_staff()));
create policy "crm media delete" on storage.objects for delete to authenticated using (bucket_id = 'crm-media' and (select public.is_crm_staff()));
create policy "crm media staff read" on storage.objects for select to authenticated using (bucket_id = 'crm-media' and (select public.is_crm_staff()));
