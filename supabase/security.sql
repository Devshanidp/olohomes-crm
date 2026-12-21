-- OLO HOMES CRM security (Dec 2026). Run after schema.sql.
-- 1. Staff log in through the crm-login Edge Function: the PIN is checked on the server,
--    with a 15-minute lockout after 5 wrong tries (20 per network address).
-- 2. Only signed-in, active staff can read or change CRM data. The publishable key alone gets nothing.
-- 3. PIN hashes live in private.team_pins, which the website cannot read.
-- 4. The public enquiry form saves through the crm-enquiry Edge Function (max 10 per hour per address).
-- The private tables and the functions crm_login_check, crm_link_auth, crm_enquiry, is_crm_staff
-- are created by the migration "crm_secure_login_phase1" (applied in Supabase).

-- Move PINs out of the readable table; the trigger keeps catching new PINs set from the Admin panel.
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
update public.team set pin = null where pin is not null;

-- Staff-only access to every CRM table.
do $$
declare t text;
begin
  foreach t in array array['team','leads','products','orders','meetings','tasks','notes','albums','photos','settings','crm_docs'] loop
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
