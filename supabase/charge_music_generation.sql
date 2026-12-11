-- TECHNORYN AI Creator: idempotent 15-credit music-generation charge
-- Run once in Supabase Dashboard -> SQL Editor.

create table if not exists public.music_generation_charges (
  task_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  credits_used integer not null check (credits_used = 15),
  created_at timestamptz not null default now()
);

alter table public.music_generation_charges enable row level security;
revoke all on table public.music_generation_charges from public, anon, authenticated;

create or replace function public.charge_music_generation(p_task_id text)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_inserted integer;
  v_deducted boolean;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_task_id is null or length(trim(p_task_id)) = 0 then
    raise exception 'A valid music task ID is required';
  end if;

  insert into public.music_generation_charges (task_id, user_id, credits_used)
  values (p_task_id, v_user_id, 15)
  on conflict (task_id) do nothing;
  get diagnostics v_inserted = row_count;

  if v_inserted = 0 then
    if not exists (
      select 1 from public.music_generation_charges
      where task_id = p_task_id and user_id = v_user_id
    ) then raise exception 'This music task is already linked to another account'; end if;
    return true;
  end if;

  select public.use_creator_credits(credits_to_use => 15) into v_deducted;
  if coalesce(v_deducted, false) is not true then
    delete from public.music_generation_charges
    where task_id = p_task_id and user_id = v_user_id;
    return false;
  end if;
  return true;
end;
$$;

revoke all on function public.charge_music_generation(text) from public, anon;
grant execute on function public.charge_music_generation(text) to authenticated;
