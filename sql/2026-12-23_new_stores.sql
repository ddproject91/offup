-- "우리 동네 신규 오픈 매장" (nearby new-store) feature. Run once in the Supabase SQL Editor.

create table if not exists new_stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  description text,
  address text not null,
  lat double precision,
  lng double precision,
  opened_date date,
  link_url text,
  image_url text,
  verify_status text default '확인 필요',
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table new_stores enable row level security;

create policy "public read published new_stores"
  on new_stores for select
  using (published = true);

-- No insert/update/delete policy for anon/authenticated: the admin pages
-- write through the service-role key (getSupabaseAdmin), which bypasses RLS.

-- Reuses the set_updated_at() function created by 2026-10-21_events.sql.
drop trigger if exists new_stores_set_updated_at on new_stores;
create trigger new_stores_set_updated_at
  before update on new_stores
  for each row execute function set_updated_at();

-- Images for stores reuse the existing public "images" storage bucket
-- (created by 2026-10-21_events.sql) under the "stores/" path prefix.
