-- 009_security_and_profile_sync.sql
-- Endurecimiento de seguridad, sincronización de perfil/rivales en la nube,
-- links de invitación con vencimiento/revocación y baja de cuenta.
-- Ejecutar en el SQL Editor de Supabase (idempotente).

-- ============================================================
-- 1. RLS base y políticas estrictas por propietario
-- ============================================================
alter table if exists public.matches enable row level security;
alter table if exists public.profiles enable row level security;
alter table if exists public.feedback enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'matches' and policyname = 'matches_owner_select'
  ) then
    create policy matches_owner_select on public.matches
      for select to authenticated using (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'matches' and policyname = 'matches_owner_insert'
  ) then
    create policy matches_owner_insert on public.matches
      for insert to authenticated with check (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'matches' and policyname = 'matches_owner_update'
  ) then
    create policy matches_owner_update on public.matches
      for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'matches' and policyname = 'matches_owner_delete'
  ) then
    create policy matches_owner_delete on public.matches
      for delete to authenticated using (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'profiles_owner_select'
  ) then
    create policy profiles_owner_select on public.profiles
      for select to authenticated using (id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'profiles_owner_update'
  ) then
    create policy profiles_owner_update on public.profiles
      for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'feedback' and policyname = 'feedback_owner_insert'
  ) then
    create policy feedback_owner_insert on public.feedback
      for insert to authenticated with check (user_id = auth.uid());
  end if;
end $$;

-- Eliminar función legacy que permitía enumerar emails sin sesión
drop function if exists public.check_email_exists(text);

-- ============================================================
-- 2. Índices de rendimiento y validaciones server-side en matches
-- ============================================================
create index if not exists matches_user_date_idx
  on public.matches (user_id, date desc);

create index if not exists matches_user_format_idx
  on public.matches (user_id, format);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'matches_goals_bounds') then
    alter table public.matches
      add constraint matches_goals_bounds
      check (goals is null or (goals >= 0 and goals <= 50)) not valid;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'matches_assists_bounds') then
    alter table public.matches
      add constraint matches_assists_bounds
      check (assists is null or (assists >= 0 and assists <= 50)) not valid;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'matches_rating_bounds') then
    alter table public.matches
      add constraint matches_rating_bounds
      check (self_rating is null or (self_rating >= 1 and self_rating <= 10)) not valid;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'matches' and column_name = 'goals_scored'
  ) then
    if not exists (select 1 from pg_constraint where conname = 'matches_score_bounds') then
      alter table public.matches
        add constraint matches_score_bounds
        check (
          (goals_scored is null or (goals_scored >= 0 and goals_scored <= 99))
          and (goals_conceded is null or (goals_conceded >= 0 and goals_conceded <= 99))
        ) not valid;
    end if;

    if not exists (select 1 from pg_constraint where conname = 'matches_goals_le_team') then
      alter table public.matches
        add constraint matches_goals_le_team
        check (goals_scored is null or goals is null or goals <= goals_scored) not valid;
    end if;
  end if;
end $$;

-- ============================================================
-- 3. Sincronización de Perfil y Rivales guardados en Supabase
-- ============================================================
alter table public.profiles
  add column if not exists jersey_number text,
  add column if not exists preferred_foot text,
  add column if not exists default_format smallint default 5,
  add column if not exists default_match_type text default 'friendly',
  add column if not exists default_position text default 'mid',
  add column if not exists default_opponent text default '',
  add column if not exists saved_rivals text[] not null default '{}';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_jersey_check') then
    alter table public.profiles
      add constraint profiles_jersey_check
      check (jersey_number is null or jersey_number = '' or jersey_number ~ '^[0-9]{1,2}$');
  end if;

  if not exists (select 1 from pg_constraint where conname = 'profiles_foot_check') then
    alter table public.profiles
      add constraint profiles_foot_check
      check (preferred_foot is null or preferred_foot in ('', 'right', 'left', 'both'));
  end if;

  if not exists (select 1 from pg_constraint where conname = 'profiles_default_format_check') then
    alter table public.profiles
      add constraint profiles_default_format_check
      check (default_format is null or default_format in (5, 7, 8, 11));
  end if;

  if not exists (select 1 from pg_constraint where conname = 'profiles_default_match_type_check') then
    alter table public.profiles
      add constraint profiles_default_match_type_check
      check (default_match_type is null or default_match_type in ('friendly', 'tournament', 'cup'));
  end if;

  if not exists (select 1 from pg_constraint where conname = 'profiles_default_position_check') then
    alter table public.profiles
      add constraint profiles_default_position_check
      check (default_position is null or default_position in ('gk', 'def', 'mid', 'fwd'));
  end if;
end $$;

create or replace function public.get_my_profile()
returns table (
  display_name text,
  jersey_number text,
  preferred_foot text,
  default_format smallint,
  default_match_type text,
  default_position text,
  default_opponent text,
  saved_rivals text[]
)
language plpgsql
stable
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  return query
  select
    p.display_name,
    coalesce(p.jersey_number, ''),
    coalesce(p.preferred_foot, ''),
    coalesce(p.default_format, 5)::smallint,
    coalesce(p.default_match_type, 'friendly'),
    coalesce(p.default_position, 'mid'),
    coalesce(p.default_opponent, ''),
    coalesce(p.saved_rivals, '{}')
  from public.profiles p
  where p.id = v_uid;
end;
$$;

create or replace function public.update_my_profile(
  p_display_name text default null,
  p_jersey_number text default '',
  p_preferred_foot text default '',
  p_default_format smallint default 5,
  p_default_match_type text default 'friendly',
  p_default_position text default 'mid',
  p_default_opponent text default ''
)
returns table (
  display_name text,
  jersey_number text,
  preferred_foot text,
  default_format smallint,
  default_match_type text,
  default_position text,
  default_opponent text
)
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_jersey text := regexp_replace(coalesce(p_jersey_number, ''), '\D', '', 'g');
  v_foot text := coalesce(p_preferred_foot, '');
  v_fmt smallint := case when p_default_format in (5, 7, 8, 11) then p_default_format else 5 end;
  v_type text := case when p_default_match_type in ('friendly', 'tournament', 'cup') then p_default_match_type else 'friendly' end;
  v_pos text := case when p_default_position in ('gk', 'def', 'mid', 'fwd') then p_default_position else 'mid' end;
  v_opp text := left(trim(coalesce(p_default_opponent, '')), 50);
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  if length(v_jersey) > 2 then
    v_jersey := left(v_jersey, 2);
  end if;

  if v_foot not in ('', 'right', 'left', 'both') then
    v_foot := '';
  end if;

  v_name := public.normalize_display_name(p_display_name);
  if v_name is not null then
    if char_length(v_name) < 3 or char_length(v_name) > 20 then
      raise exception 'El nombre tiene que tener entre 3 y 20 caracteres';
    end if;
    if v_name !~ '^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+)*$' then
      raise exception 'Usá solo letras, números y espacios';
    end if;
    if exists (
      select 1
      from public.profiles
      where lower(public.normalize_display_name(profiles.display_name)) = lower(v_name)
        and id <> v_uid
    ) then
      raise exception 'Ese nombre ya está en uso';
    end if;
  end if;

  insert into public.profiles (
    id, display_name, jersey_number, preferred_foot,
    default_format, default_match_type, default_position, default_opponent
  )
  values (
    v_uid, v_name, v_jersey, v_foot, v_fmt, v_type, v_pos, v_opp
  )
  on conflict (id) do update
  set
    display_name = excluded.display_name,
    jersey_number = excluded.jersey_number,
    preferred_foot = excluded.preferred_foot,
    default_format = excluded.default_format,
    default_match_type = excluded.default_match_type,
    default_position = excluded.default_position,
    default_opponent = excluded.default_opponent;

  return query
  select
    p.display_name,
    coalesce(p.jersey_number, ''),
    coalesce(p.preferred_foot, ''),
    coalesce(p.default_format, 5)::smallint,
    coalesce(p.default_match_type, 'friendly'),
    coalesce(p.default_position, 'mid'),
    coalesce(p.default_opponent, '')
  from public.profiles p
  where p.id = v_uid;
exception
  when unique_violation then
    raise exception 'Ese nombre ya está en uso';
end;
$$;

create or replace function public.set_my_saved_rivals(p_rivals text[])
returns text[]
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text[];
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  select coalesce(array_agg(distinct left(trim(r), 50) order by left(trim(r), 50)), '{}')
    into v_clean
  from unnest(coalesce(p_rivals, '{}')) as r
  where length(trim(coalesce(r, ''))) > 0;

  if array_length(v_clean, 1) > 100 then
    v_clean := v_clean[1:100];
  end if;

  insert into public.profiles (id, saved_rivals)
  values (v_uid, v_clean)
  on conflict (id) do update
  set saved_rivals = excluded.saved_rivals;

  return v_clean;
end;
$$;

-- ============================================================
-- 4. Invitaciones de amigos con vencimiento, preview, revocación y rate limit
-- ============================================================
alter table public.friend_invites
  add column if not exists expires_at timestamptz not null default (now() + interval '7 days');

create table if not exists public.friend_invite_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists friend_invite_attempts_user_time_idx
  on public.friend_invite_attempts (user_id, created_at desc);

alter table public.friend_invite_attempts enable row level security;

-- Sin enumeración de emails + límite de 10 intentos por hora
create or replace function public.send_friend_request_by_email(p_email text)
returns uuid
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(trim(coalesce(p_email, '')));
  v_recent_count integer;
  v_target uuid;
  v_id uuid;
  v_requester uuid;
  v_status text;
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'El email no es válido';
  end if;

  delete from public.friend_invite_attempts
  where created_at < now() - interval '2 hours';

  select count(*)::int into v_recent_count
  from public.friend_invite_attempts
  where user_id = v_uid
    and created_at > now() - interval '1 hour';

  if v_recent_count >= 10 then
    raise exception 'Alcanzaste el límite de invitaciones por hora. Intentá más tarde.';
  end if;

  insert into public.friend_invite_attempts (user_id) values (v_uid);

  select u.id
    into v_target
  from auth.users u
  where lower(u.email) = v_email;

  -- Respuesta neutra para no revelar si el email está registrado
  if v_target is null then
    return null;
  end if;

  if v_target = v_uid then
    raise exception 'No podés agregarte a vos mismo';
  end if;

  select f.id, f.requester_id, f.status
    into v_id, v_requester, v_status
  from public.friendships f
  where least(f.requester_id, f.addressee_id) = least(v_uid, v_target)
    and greatest(f.requester_id, f.addressee_id) = greatest(v_uid, v_target);

  if v_id is not null and v_status = 'accepted' then
    raise exception 'Ya son amigos';
  end if;
  if v_id is not null and v_status = 'pending' and v_requester = v_uid then
    raise exception 'Ya enviaste esa solicitud';
  end if;
  if v_id is not null and v_status = 'pending' and v_requester = v_target then
    update public.friendships
      set status = 'accepted'
      where id = v_id;
    return v_id;
  end if;

  insert into public.friendships (requester_id, addressee_id, status)
  values (v_uid, v_target, 'pending')
  returning id into v_id;

  return v_id;
exception
  when unique_violation then
    raise exception 'Ya existe una solicitud entre ustedes';
end;
$$;

create or replace function public.get_my_friend_link()
returns table (token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
  v_token text;
  v_exp timestamptz;
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  select fi.token, fi.expires_at
    into v_token, v_exp
  from public.friend_invites fi
  where fi.inviter_id = v_uid;

  if v_token is not null and v_exp > now() then
    return query select v_token, v_exp;
    return;
  end if;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_exp := now() + interval '7 days';

  insert into public.friend_invites (inviter_id, token, expires_at, created_at)
  values (v_uid, v_token, v_exp, now())
  on conflict (inviter_id) do update
  set token = excluded.token,
      expires_at = excluded.expires_at,
      created_at = excluded.created_at;

  return query select v_token, v_exp;
end;
$$;

create or replace function public.regenerate_friend_link()
returns table (token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
  v_token text;
  v_exp timestamptz := now() + interval '7 days';
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  insert into public.friend_invites (inviter_id, token, expires_at, created_at)
  values (v_uid, v_token, v_exp, now())
  on conflict (inviter_id) do update
  set token = excluded.token,
      expires_at = excluded.expires_at,
      created_at = excluded.created_at;

  return query select v_token, v_exp;
end;
$$;

create or replace function public.revoke_friend_link()
returns void
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  delete from public.friend_invites where inviter_id = v_uid;
end;
$$;

create or replace function public.create_friend_link()
returns text
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_token text;
begin
  select g.token into v_token from public.get_my_friend_link() g;
  return v_token;
end;
$$;

create or replace function public.preview_friend_invite(p_token text)
returns table (
  inviter_name text,
  expires_at timestamptz,
  is_self boolean,
  already_friends boolean
)
language plpgsql
stable
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
  v_inviter uuid;
  v_exp timestamptz;
  v_name text;
  v_already boolean := false;
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;
  if p_token is null or length(trim(p_token)) < 16 then
    raise exception 'El link no es válido';
  end if;

  select fi.inviter_id, fi.expires_at
    into v_inviter, v_exp
  from public.friend_invites fi
  where fi.token = trim(p_token);

  if v_inviter is null then
    raise exception 'El link no es válido o fue revocado';
  end if;
  if v_exp < now() then
    raise exception 'Este link de invitación venció. Pedile uno nuevo a tu amigo.';
  end if;

  select coalesce(p.display_name, 'Un jugador de FutStats')
    into v_name
  from public.profiles p
  where p.id = v_inviter;

  if v_inviter <> v_uid then
    select exists (
      select 1 from public.friendships f
      where f.status = 'accepted'
        and least(f.requester_id, f.addressee_id) = least(v_uid, v_inviter)
        and greatest(f.requester_id, f.addressee_id) = greatest(v_uid, v_inviter)
    ) into v_already;
  end if;

  return query
  select coalesce(v_name, 'Un jugador de FutStats'), v_exp, (v_inviter = v_uid), v_already;
end;
$$;

create or replace function public.accept_friend_link(p_token text)
returns text
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
  v_inviter uuid;
  v_exp timestamptz;
  v_name text;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;
  if p_token is null or length(trim(p_token)) < 16 then
    raise exception 'El link no es válido';
  end if;

  select inviter_id, expires_at
    into v_inviter, v_exp
  from public.friend_invites
  where token = trim(p_token);

  if v_inviter is null then
    raise exception 'El link no es válido o fue revocado';
  end if;
  if v_exp < now() then
    raise exception 'Este link de invitación venció. Pedile uno nuevo a tu amigo.';
  end if;
  if v_inviter = v_uid then
    raise exception 'Es tu propio link';
  end if;

  select coalesce(display_name, 'Tu amigo')
    into v_name
  from public.profiles
  where id = v_inviter;

  v_name := coalesce(v_name, 'Tu amigo');

  select id into v_id
  from public.friendships
  where least(requester_id, addressee_id) = least(v_uid, v_inviter)
    and greatest(requester_id, addressee_id) = greatest(v_uid, v_inviter);

  if v_id is null then
    insert into public.friendships (requester_id, addressee_id, status)
    values (v_inviter, v_uid, 'accepted');
  else
    update public.friendships
      set status = 'accepted'
      where id = v_id;
  end if;

  return v_name;
exception
  when unique_violation then
    return coalesce(v_name, 'Tu amigo');
end;
$$;

-- ============================================================
-- 5. Eliminación segura de cuenta propia
-- ============================================================
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  delete from public.matches where user_id = v_uid;
  delete from public.feedback where user_id = v_uid;
  delete from public.friendships where requester_id = v_uid or addressee_id = v_uid;
  delete from public.friend_invites where inviter_id = v_uid;
  delete from public.friend_invite_attempts where user_id = v_uid;
  delete from public.profiles where id = v_uid;
  delete from auth.users where id = v_uid;
end;
$$;

-- Permisos de ejecución explícitos
revoke all on function public.get_my_profile() from public;
revoke all on function public.update_my_profile(text, text, text, smallint, text, text, text) from public;
revoke all on function public.set_my_saved_rivals(text[]) from public;
revoke all on function public.get_my_friend_link() from public;
revoke all on function public.regenerate_friend_link() from public;
revoke all on function public.revoke_friend_link() from public;
revoke all on function public.preview_friend_invite(text) from public;
revoke all on function public.delete_my_account() from public;

grant execute on function public.get_my_profile() to authenticated;
grant execute on function public.update_my_profile(text, text, text, smallint, text, text, text) to authenticated;
grant execute on function public.set_my_saved_rivals(text[]) to authenticated;
grant execute on function public.get_my_friend_link() to authenticated;
grant execute on function public.regenerate_friend_link() to authenticated;
grant execute on function public.revoke_friend_link() to authenticated;
grant execute on function public.preview_friend_invite(text) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
