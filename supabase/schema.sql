-- Olohomes CRM database. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Every CRM record (leads, orders, team, settings...) is one row: col = which list, id = record id, data = the record.

create table if not exists public.records (
  col text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (col, id)
);

alter table public.records enable row level security;

-- Is the signed-in person an active team member? / an active admin?
create or replace function public.olo_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.records
    where col = 'team' and data->>'uid' = auth.uid()::text
      and coalesce(data->>'active', 'true') <> 'false'
  );
$$;

create or replace function public.olo_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.records
    where col = 'team' and data->>'uid' = auth.uid()::text
      and coalesce(data->>'active', 'true') <> 'false'
      and data->>'role' = 'admin'
  );
$$;

revoke all on function public.olo_member() from anon;
revoke all on function public.olo_admin() from anon;

-- Only signed-in, active team members can see or change data.
-- Only admins can change the team list. Nobody signed out can see anything.
drop policy if exists "members read" on public.records;
drop policy if exists "members add" on public.records;
drop policy if exists "members change" on public.records;
drop policy if exists "members delete" on public.records;

create policy "members read" on public.records
  for select to authenticated using (public.olo_member());

create policy "members add" on public.records
  for insert to authenticated
  with check (public.olo_member() and (col <> 'team' or public.olo_admin()));

create policy "members change" on public.records
  for update to authenticated
  using (public.olo_member() and (col <> 'team' or public.olo_admin()))
  with check (public.olo_member() and (col <> 'team' or public.olo_admin()));

create policy "members delete" on public.records
  for delete to authenticated
  using (public.olo_member() and (col <> 'team' or public.olo_admin()));

revoke all on public.records from anon;
grant select, insert, update, delete on public.records to authenticated;

-- Live updates: everyone sees changes from the rest of the team straight away.
do $$ begin
  alter publication supabase_realtime add table public.records;
exception when duplicate_object then null; end $$;
