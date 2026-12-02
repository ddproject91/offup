-- Event reviews ("인증 후기"): a logged-in user leaves one sentiment + comment
-- per event. Run once in the Supabase SQL Editor.

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  sentiment text not null check (sentiment in ('good', 'soso', 'bad')),
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, user_id)
);

alter table public.reviews enable row level security;

drop policy if exists "reviews are publicly readable" on public.reviews;
create policy "reviews are publicly readable" on public.reviews
  for select using (true);

drop policy if exists "users can insert own review" on public.reviews;
create policy "users can insert own review" on public.reviews
  for insert with check (auth.uid() = user_id);

drop policy if exists "users can update own review" on public.reviews;
create policy "users can update own review" on public.reviews
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "users can delete own review" on public.reviews;
create policy "users can delete own review" on public.reviews
  for delete using (auth.uid() = user_id);

-- Reuses the set_updated_at() function created by 2026-10-21_events.sql.
drop trigger if exists reviews_set_updated_at on public.reviews;
create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function set_updated_at();

-- Reviews display each author's nickname to everyone, so profiles need to be
-- publicly readable. This replaces the old own-row-only read policy with one
-- that still lets a user manage their own row but also exposes nicknames.
drop policy if exists "users can read own profile" on public.profiles;
drop policy if exists "profiles are publicly readable" on public.profiles;
create policy "profiles are publicly readable" on public.profiles
  for select using (true);
