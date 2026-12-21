-- OLO HOMES CRM database. Run in Supabase → SQL Editor → New query → Run.
-- Safe to run again: it only creates what is missing.
--
-- One table per kind of record. Times ending in _ms are JavaScript timestamps
-- (milliseconds since 1970). Dates are 'YYYY-MM-DD' text. Any field the app adds
-- later that has no column yet is kept in `extra`, so nothing is ever lost.

create table if not exists public.team (
  id text primary key,
  name text, mobile text, pin text, role text, active boolean,
  target numeric, created_ms bigint, sample boolean,
  extra jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);

create table if not exists public.leads (
  id text primary key,
  name text, phone text, source text, city text, interest text,
  budget numeric, stage text, owner text,
  next_followup text, created_ms bigint,
  log jsonb,                    -- activity history: [{t, by, kind, text}]
  sample boolean,
  extra jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  name text, category text, price numeric, mrp numeric, stock integer,
  material text, dimensions text, colors text, lead_time text, description text,
  art text, color text, sample boolean,
  extra jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  order_no text, lead text, customer text, phone text,
  items jsonb,                  -- [{pid, name, qty, price}]
  discount numeric, total numeric, delivery text, address text, custom_note text,
  owner text, status text, created_ms bigint,
  payments jsonb,               -- [{amt, t, by, mode}]
  sample boolean,
  extra jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);

create table if not exists public.meetings (
  id text primary key,
  title text, type text, lead text, date text, time text, place text,
  owner text, status text, sample boolean,
  extra jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key,
  title text, at text, lead text, owner text, done boolean, alarm boolean,
  created_ms bigint, sample boolean,
  extra jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);

create table if not exists public.notes (
  id text primary key,
  lead text, kind text, text text,
  audio text,                   -- link to the voice note in Storage
  created_ms bigint, created_by text, sample boolean,
  extra jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);

create table if not exists public.albums (
  id text primary key,
  name text, description text, art text, color text, created_ms bigint, sample boolean,
  extra jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);

create table if not exists public.photos (
  id text primary key,
  album text, ref text,         -- ref = 'p' + product id for product photos
  url text,                     -- link to the image in Storage
  caption text, created_ms bigint, created_by text, sample boolean,
  extra jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);

create table if not exists public.settings (
  id text primary key,          -- always 'main'
  company text, target numeric, rules jsonb, channels jsonb, last_backup_ms bigint,
  extra jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);

-- Links between records (lead, owner, album) are plain text ids, matching the app.

-- Helpful indexes for the screens that filter by lead / owner.
create index if not exists leads_owner_idx    on public.leads(owner);
create index if not exists leads_stage_idx    on public.leads(stage);
create index if not exists orders_lead_idx    on public.orders(lead);
create index if not exists meetings_date_idx  on public.meetings(date);
create index if not exists tasks_owner_idx    on public.tasks(owner);
create index if not exists notes_lead_idx     on public.notes(lead);
create index if not exists photos_album_idx   on public.photos(album);

-- Access rules + live updates for every table.
-- The app checks mobile + PIN itself and talks to Supabase with the publishable key,
-- so these rules allow that key to read and write. (Tighten when login moves to Supabase Auth.)
do $$
declare t text;
begin
  foreach t in array array['team','leads','products','orders','meetings','tasks','notes','albums','photos','settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "crm all" on public.%I', t);
    execute format('create policy "crm all" on public.%I for all to anon, authenticated using (true) with check (true)', t);
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- File storage for photos and voice notes.
insert into storage.buckets (id, name, public)
values ('crm-media', 'crm-media', true)
on conflict (id) do nothing;

drop policy if exists "crm media read"   on storage.objects;
drop policy if exists "crm media upload" on storage.objects;
drop policy if exists "crm media update" on storage.objects;
drop policy if exists "crm media delete" on storage.objects;
create policy "crm media read"   on storage.objects for select to anon, authenticated using (bucket_id = 'crm-media');
create policy "crm media upload" on storage.objects for insert to anon, authenticated with check (bucket_id = 'crm-media');
create policy "crm media update" on storage.objects for update to anon, authenticated using (bucket_id = 'crm-media');
create policy "crm media delete" on storage.objects for delete to anon, authenticated using (bucket_id = 'crm-media');

-- Copy anything saved in the old single table (crm_docs) into the new tables.
-- The app does this field-by-field on its next start; the old table is left untouched as a backup.
