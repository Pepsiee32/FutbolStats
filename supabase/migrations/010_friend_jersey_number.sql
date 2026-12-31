-- 010_friend_jersey_number.sql
-- Incluye el dorsal (jersey_number) en la lista de amigos y en la comparativa mano a mano.
-- Ejecutar en el SQL Editor de Supabase (idempotente).

drop function if exists public.list_friendships();

create function public.list_friendships()
returns table (
  friendship_id uuid,
  user_id uuid,
  display_name text,
  jersey_number text,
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
    coalesce(p.jersey_number, ''),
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
    coalesce(pr.jersey_number, ''),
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

revoke all on function public.list_friendships() from public;
revoke all on function public.compare_with_friend(uuid, integer, integer) from public;

grant execute on function public.list_friendships() to authenticated;
grant execute on function public.compare_with_friend(uuid, integer, integer) to authenticated;
