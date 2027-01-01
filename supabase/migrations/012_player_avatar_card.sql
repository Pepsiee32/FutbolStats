-- 012_player_avatar_card.sql
-- Agrega configuración de avatar/figurita en profiles y la expone en Amigos y Comparativa.
-- Ejecutar en el SQL Editor de Supabase (idempotente).

-- ============================================================
-- 1. Columna avatar_config (JSONB liviano con límite de tamaño)
-- ============================================================
alter table public.profiles
  add column if not exists avatar_config jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_avatar_config_chk'
  ) then
    alter table public.profiles
      add constraint profiles_avatar_config_chk
      check (
        avatar_config is null
        or (
          jsonb_typeof(avatar_config) = 'object'
          and pg_column_size(avatar_config) <= 2048
        )
      ) not valid;
  end if;
end $$;

-- ============================================================
-- 2. Actualizar get_my_profile() y update_my_profile(...)
-- ============================================================
drop function if exists public.get_my_profile();

create function public.get_my_profile()
returns table (
  display_name text,
  jersey_number text,
  preferred_foot text,
  default_format smallint,
  default_match_type text,
  default_position text,
  default_opponent text,
  saved_rivals text[],
  avatar_config jsonb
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
    coalesce(p.saved_rivals, '{}'),
    p.avatar_config
  from public.profiles p
  where p.id = v_uid;
end;
$$;

drop function if exists public.update_my_profile(text, text, text, smallint, text, text, text);
drop function if exists public.update_my_profile(text, text, text, smallint, text, text, text, jsonb);

create function public.update_my_profile(
  p_display_name text default null,
  p_jersey_number text default '',
  p_preferred_foot text default '',
  p_default_format smallint default 5,
  p_default_match_type text default 'friendly',
  p_default_position text default 'mid',
  p_default_opponent text default '',
  p_avatar_config jsonb default null
)
returns table (
  display_name text,
  jersey_number text,
  preferred_foot text,
  default_format smallint,
  default_match_type text,
  default_position text,
  default_opponent text,
  avatar_config jsonb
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
  v_avatar jsonb := null;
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

  if p_avatar_config is not null then
    if jsonb_typeof(p_avatar_config) <> 'object' or pg_column_size(p_avatar_config) > 2048 then
      raise exception 'La configuración de la figurita no es válida';
    end if;
    v_avatar := jsonb_build_object(
      'skinTone', p_avatar_config->>'skinTone',
      'hairStyle', p_avatar_config->>'hairStyle',
      'hairColor', p_avatar_config->>'hairColor',
      'facialHair', p_avatar_config->>'facialHair',
      'expression', p_avatar_config->>'expression',
      'accessory', p_avatar_config->>'accessory',
      'jerseyPattern', p_avatar_config->>'jerseyPattern',
      'jerseyPrimary', p_avatar_config->>'jerseyPrimary',
      'jerseySecondary', p_avatar_config->>'jerseySecondary',
      'cardTheme', p_avatar_config->>'cardTheme'
    );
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
    default_format, default_match_type, default_position, default_opponent, avatar_config
  )
  values (
    v_uid, v_name, v_jersey, v_foot, v_fmt, v_type, v_pos, v_opp, v_avatar
  )
  on conflict (id) do update
  set
    display_name = excluded.display_name,
    jersey_number = excluded.jersey_number,
    preferred_foot = excluded.preferred_foot,
    default_format = excluded.default_format,
    default_match_type = excluded.default_match_type,
    default_position = excluded.default_position,
    default_opponent = excluded.default_opponent,
    avatar_config = coalesce(excluded.avatar_config, public.profiles.avatar_config);

  return query
  select
    p.display_name,
    coalesce(p.jersey_number, ''),
    coalesce(p.preferred_foot, ''),
    coalesce(p.default_format, 5)::smallint,
    coalesce(p.default_match_type, 'friendly'),
    coalesce(p.default_position, 'mid'),
    coalesce(p.default_opponent, ''),
    p.avatar_config
  from public.profiles p
  where p.id = v_uid;
exception
  when unique_violation then
    raise exception 'Ese nombre ya está en uso';
end;
$$;

-- ============================================================
-- 3. Exponer avatar_config y posición en Amigos y Comparativa
-- ============================================================
drop function if exists public.list_friendships();

create function public.list_friendships()
returns table (
  friendship_id uuid,
  user_id uuid,
  display_name text,
  jersey_number text,
  default_position text,
  avatar_config jsonb,
  status text,
  incoming boolean
)
language plpgsql
stable
security definer
set search_path = public
set row_security = off
as $$
begin
  if auth.uid() is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  return query
  select
    f.id,
    case
      when f.requester_id = auth.uid() then f.addressee_id
      else f.requester_id
    end,
    coalesce(nullif(btrim(p.display_name), ''), 'Sin nombre'),
    coalesce(p.jersey_number, ''),
    coalesce(p.default_position, 'mid'),
    p.avatar_config,
    f.status,
    (f.addressee_id = auth.uid() and f.status = 'pending')
  from public.friendships f
  left join public.profiles p
    on p.id = case
      when f.requester_id = auth.uid() then f.addressee_id
      else f.requester_id
    end
  where f.requester_id = auth.uid()
     or f.addressee_id = auth.uid()
  order by f.status desc, coalesce(nullif(btrim(p.display_name), ''), 'Sin nombre');
end;
$$;

drop function if exists public.compare_with_friend(uuid, integer, integer);

create function public.compare_with_friend(
  p_friend uuid,
  p_season integer default null,
  p_format integer default null
)
returns table (
  side text,
  display_name text,
  jersey_number text,
  default_position text,
  preferred_foot text,
  avatar_config jsonb,
  avg_rating numeric,
  played integer,
  wins integer,
  draws integer,
  losses integer,
  win_rate numeric,
  goals integer,
  assists integer,
  mvps integer,
  streak integer
)
language plpgsql
stable
security definer
set search_path = public
set row_security = off
as $$
begin
  if auth.uid() is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  if not exists (
    select 1
    from public.friendships f
    where f.status = 'accepted'
      and least(f.requester_id, f.addressee_id) = least(auth.uid(), p_friend)
      and greatest(f.requester_id, f.addressee_id) = greatest(auth.uid(), p_friend)
  ) then
    raise exception 'Solo podés comparar con un amigo aceptado';
  end if;

  return query
  with scoped as (
    select m.user_id, m.result, m.goals, m.assists, m.is_mvp, m.self_rating, m.date, m.id
    from public.matches m
    where m.user_id in (auth.uid(), p_friend)
      and (
        p_season is null
        or extract(year from (m.date at time zone 'utc'))::int = p_season
      )
      and (p_format is null or m.format = p_format)
  ),
  agg as (
    select
      s.user_id,
      count(*)::int as played,
      count(*) filter (where s.result = 1)::int as wins,
      count(*) filter (where s.result = 0)::int as draws,
      count(*) filter (where s.result = -1)::int as losses,
      coalesce(sum(s.goals), 0)::int as goals,
      coalesce(sum(s.assists), 0)::int as assists,
      count(*) filter (where s.is_mvp)::int as mvps,
      round(avg(s.self_rating)::numeric, 2) as avg_rating
    from scoped s
    group by s.user_id
  ),
  ordered as (
    select
      s.user_id,
      s.result,
      row_number() over (partition by s.user_id order by s.date desc, s.id desc) as rn
    from scoped s
  ),
  brk as (
    select o.user_id, min(o.rn) as first_break
    from ordered o
    where o.result is distinct from 1
    group by o.user_id
  ),
  streaks as (
    select o.user_id, count(*)::int as streak
    from ordered o
    left join brk b on b.user_id = o.user_id
    where o.result = 1
      and o.rn < coalesce(b.first_break, 1000000)
    group by o.user_id
  ),
  people as (
    select auth.uid() as user_id, 'me'::text as side
    union all
    select p_friend, 'friend'
  )
  select
    pe.side,
    pr.display_name,
    coalesce(pr.jersey_number, ''),
    coalesce(pr.default_position, 'mid'),
    coalesce(pr.preferred_foot, ''),
    pr.avatar_config,
    a.avg_rating,
    coalesce(a.played, 0),
    coalesce(a.wins, 0),
    coalesce(a.draws, 0),
    coalesce(a.losses, 0),
    case
      when coalesce(a.played, 0) = 0 then 0
      else round((a.wins::numeric / a.played) * 100, 0)
    end,
    coalesce(a.goals, 0),
    coalesce(a.assists, 0),
    coalesce(a.mvps, 0),
    coalesce(st.streak, 0)
  from people pe
  left join public.profiles pr on pr.id = pe.user_id
  left join agg a on a.user_id = pe.user_id
  left join streaks st on st.user_id = pe.user_id;
end;
$$;

revoke all on function public.get_my_profile() from public;
revoke all on function public.update_my_profile(text, text, text, smallint, text, text, text, jsonb) from public;
revoke all on function public.list_friendships() from public;
revoke all on function public.compare_with_friend(uuid, integer, integer) from public;

grant execute on function public.get_my_profile() to authenticated;
grant execute on function public.update_my_profile(text, text, text, smallint, text, text, text, jsonb) to authenticated;
grant execute on function public.list_friendships() to authenticated;
grant execute on function public.compare_with_friend(uuid, integer, integer) to authenticated;
