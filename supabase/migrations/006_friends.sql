-- Amigos y comparación de rendimiento.
-- Ejecutar este archivo completo en el SQL Editor de Supabase.
-- No abre partidos, notas ni rivales de otra cuenta: solo devuelve totales.

alter table public.profiles
  add column if not exists display_name text;

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users (id) on delete cascade,
  addressee_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  constraint friendships_no_self check (requester_id <> addressee_id)
);

create unique index if not exists friendships_pair_idx
  on public.friendships (
    least(requester_id, addressee_id),
    greatest(requester_id, addressee_id)
  );

alter table public.friendships enable row level security;

create or replace function public.normalize_display_name(raw text)
returns text
language sql
immutable
as $$
  select nullif(regexp_replace(trim(coalesce(raw, '')), '\s+', ' ', 'g'), '');
$$;

-- Si ya hay dos perfiles con el mismo nombre, se queda el primero y el otro queda libre para elegir otro.
drop index if exists public.profiles_display_name_lower_idx;

with ranked as (
  select
    id,
    row_number() over (
      partition by lower(public.normalize_display_name(display_name))
      order by id
    ) as rn
  from public.profiles
  where public.normalize_display_name(display_name) is not null
)
update public.profiles as p
set display_name = null
from ranked as r
where p.id = r.id
  and r.rn > 1;

create unique index profiles_display_name_lower_idx
  on public.profiles (lower(public.normalize_display_name(display_name)))
  where public.normalize_display_name(display_name) is not null;

create or replace function public.set_my_display_name(p_name text)
returns text
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_name text;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  v_name := public.normalize_display_name(p_name);
  if v_name is null or char_length(v_name) < 3 or char_length(v_name) > 20 then
    raise exception 'El nombre tiene que tener entre 3 y 20 caracteres';
  end if;
  if v_name !~ '^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+)*$' then
    raise exception 'Usá solo letras, números y espacios';
  end if;

  if exists (
    select 1
    from public.profiles
    where lower(public.normalize_display_name(display_name)) = lower(v_name)
      and id <> v_uid
  ) then
    raise exception 'Ese nombre ya está en uso';
  end if;

  update public.profiles
    set display_name = v_name
    where id = v_uid;

  if not found then
    raise exception 'No se encontró tu perfil';
  end if;

  return v_name;
exception
  when unique_violation then
    raise exception 'Ese nombre ya está en uso';
end;
$$;

create or replace function public.my_display_name()
returns text
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select display_name from public.profiles where id = auth.uid();
$$;

create or replace function public.search_players(p_query text)
returns table (id uuid, display_name text)
language plpgsql
stable
security definer
set search_path = public
set row_security = off
as $$
declare
  v_q text := public.normalize_display_name(p_query);
begin
  if auth.uid() is null then
    raise exception 'Tenés que iniciar sesión';
  end if;
  if v_q is null or char_length(v_q) < 2 then
    return;
  end if;

  return query
  select p.id, p.display_name
  from public.profiles p
  where p.display_name is not null
    and p.id <> auth.uid()
    and position(lower(v_q) in lower(p.display_name)) > 0
  order by p.display_name
  limit 8;
end;
$$;

create or replace function public.send_friend_request(p_user uuid)
returns uuid
language plpgsql
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_requester uuid;
  v_status text;
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;
  if p_user is null or p_user = v_uid then
    raise exception 'No podés agregarte a vos mismo';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = p_user and display_name is not null
  ) then
    raise exception 'No encontramos a ese jugador';
  end if;

  select f.id, f.requester_id, f.status
    into v_id, v_requester, v_status
  from public.friendships f
  where least(f.requester_id, f.addressee_id) = least(v_uid, p_user)
    and greatest(f.requester_id, f.addressee_id) = greatest(v_uid, p_user);

  if v_id is not null and v_status = 'accepted' then
    raise exception 'Ya son amigos';
  end if;
  if v_id is not null and v_status = 'pending' and v_requester = v_uid then
    raise exception 'Ya enviaste esa solicitud';
  end if;
  if v_id is not null and v_status = 'pending' and v_requester = p_user then
    update public.friendships
      set status = 'accepted'
      where id = v_id;
    return v_id;
  end if;

  insert into public.friendships (requester_id, addressee_id, status)
  values (v_uid, p_user, 'pending')
  returning id into v_id;

  return v_id;
exception
  when unique_violation then
    raise exception 'Ya existe una solicitud entre ustedes';
end;
$$;

create or replace function public.respond_friend_request(p_id uuid, p_accept boolean)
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

  if p_accept then
    update public.friendships
      set status = 'accepted'
      where id = p_id
        and addressee_id = v_uid
        and status = 'pending';
    if not found then
      raise exception 'Esa solicitud ya no está pendiente';
    end if;
  else
    delete from public.friendships
      where id = p_id
        and addressee_id = v_uid
        and status = 'pending';
    if not found then
      raise exception 'Esa solicitud ya no está pendiente';
    end if;
  end if;
end;
$$;

create or replace function public.remove_friendship(p_id uuid)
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

  delete from public.friendships
    where id = p_id
      and (requester_id = v_uid or addressee_id = v_uid);

  if not found then
    raise exception 'No encontramos esa amistad';
  end if;
end;
$$;

create or replace function public.list_friendships()
returns table (
  friendship_id uuid,
  user_id uuid,
  display_name text,
  status text,
  incoming boolean
)
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select
    f.id,
    case
      when f.requester_id = auth.uid() then f.addressee_id
      else f.requester_id
    end,
    p.display_name,
    f.status,
    (f.addressee_id = auth.uid() and f.status = 'pending')
  from public.friendships f
  join public.profiles p
    on p.id = case
      when f.requester_id = auth.uid() then f.addressee_id
      else f.requester_id
    end
  where f.requester_id = auth.uid()
     or f.addressee_id = auth.uid()
  order by f.status desc, p.display_name;
$$;

create or replace function public.compare_with_friend(
  p_friend uuid,
  p_season integer default null,
  p_format integer default null
)
returns table (
  side text,
  display_name text,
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
    select m.user_id, m.result, m.goals, m.assists, m.is_mvp, m.date, m.id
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
      count(*) filter (where s.is_mvp)::int as mvps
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

revoke all on function public.normalize_display_name(text) from public;
revoke all on function public.set_my_display_name(text) from public;
revoke all on function public.my_display_name() from public;
revoke all on function public.search_players(text) from public;
revoke all on function public.send_friend_request(uuid) from public;
revoke all on function public.respond_friend_request(uuid, boolean) from public;
revoke all on function public.remove_friendship(uuid) from public;
revoke all on function public.list_friendships() from public;
revoke all on function public.compare_with_friend(uuid, integer, integer) from public;

grant execute on function public.set_my_display_name(text) to authenticated;
grant execute on function public.my_display_name() to authenticated;
grant execute on function public.search_players(text) to authenticated;
grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.respond_friend_request(uuid, boolean) to authenticated;
grant execute on function public.remove_friendship(uuid) to authenticated;
grant execute on function public.list_friendships() to authenticated;
grant execute on function public.compare_with_friend(uuid, integer, integer) to authenticated;
