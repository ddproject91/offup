-- A user's saved ("찜") events. Each row is one user+event pair.
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, event_id)
);
alter table public.favorites enable row level security;

drop policy if exists "users can read own favorites" on public.favorites;
create policy "users can read own favorites" on public.favorites
  for select using (auth.uid() = user_id);

drop policy if exists "users can insert own favorites" on public.favorites;
create policy "users can insert own favorites" on public.favorites
  for insert with check (auth.uid() = user_id);

drop policy if exists "users can delete own favorites" on public.favorites;
create policy "users can delete own favorites" on public.favorites
  for delete using (auth.uid() = user_id);
