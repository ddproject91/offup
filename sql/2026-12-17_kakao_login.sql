-- Kakao OAuth login: the profile-creation trigger needs to work for OAuth
-- sign-ins too, where there's no 'nickname' key passed at signUp() time and
-- the email can be null (we don't request Kakao's email consent item).
-- Run once in the Supabase SQL Editor.

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, nickname)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data->>'nickname', ''),
      nullif(new.raw_user_meta_data->>'name', ''),
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'preferred_username', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      '회원'
    )
  );
  return new;
end;
$$ language plpgsql security definer set search_path = public;
