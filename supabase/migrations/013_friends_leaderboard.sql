-- FutStats — Ranking / tabla de temporada entre amigos aceptados
-- Ejecutar en Supabase SQL Editor.

drop function if exists public.friends_leaderboard(integer, integer);

create function public.friends_leaderboard(
  p_season integer default null,
  p_format integer default null
)
returns table (
  user_id uuid,
  is_me boolean,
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
  streak integer,
  saves integer,
  saves_matches integer,
  clean_sheets integer
)
language plpgsql
stable
security definer
set search_path = public
set row_security = off
as $$
declare
  v_uid uuid := auth.uid();
  v_format integer := case when p_format in (5, 7, 8, 11) then p_format else null end;
begin
  if v_uid is null then
    raise exception 'Tenés que iniciar sesión';
  end if;

  return query
  with people as (
    select v_uid as uid, true as is_me
    union
    select
      case
        when f.requester_id = v_uid then f.addressee_id
        else f.requester_id
      end as uid,
      false as is_me
    from public.friendships f
    where f.status = 'accepted'
      and f.requester_id <> f.addressee_id
      and (f.requester_id = v_uid or f.addressee_id = v_uid)
  ),
  scoped as (
    select
      m.user_id,
      m.result,
      m.goals,
      m.assists,
      m.is_mvp,
      m.self_rating,
      m.saves,
      m.goals_scored,
      m.goals_conceded,
      m.date,
      m.id
    from public.matches m
    inner join people pe on pe.uid = m.user_id
    where (
        p_season is null
        or extract(year from (m.date at time zone 'utc'))::int = p_season
      )
      and (v_format is null or m.format = v_format)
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
      round(avg(s.self_rating)::numeric, 2) as avg_rating,
      coalesce(sum(s.saves), 0)::int as saves,
      count(*) filter (where s.saves is not null)::int as saves_matches,
      count(*) filter (where s.goals_conceded = 0 and s.goals_scored is not null)::int as clean_sheets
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
  )
  select
    pe.uid::uuid as user_id,
    pe.is_me::boolean as is_me,
    coalesce(nullif(btrim(pr.display_name::text), ''), 'Sin nombre')::text as display_name,
    coalesce(pr.jersey_number::text, '')::text as jersey_number,
    coalesce(pr.default_position::text, 'mid')::text as default_position,
    coalesce(pr.preferred_foot::text, '')::text as preferred_foot,
    pr.avatar_config::jsonb as avatar_config,
    a.avg_rating::numeric as avg_rating,
    coalesce(a.played, 0)::int as played,
    coalesce(a.wins, 0)::int as wins,
    coalesce(a.draws, 0)::int as draws,
    coalesce(a.losses, 0)::int as losses,
    (case
      when coalesce(a.played, 0) = 0 then 0::numeric
      else round((a.wins::numeric / a.played) * 100, 0)
    end)::numeric as win_rate,
    coalesce(a.goals, 0)::int as goals,
    coalesce(a.assists, 0)::int as assists,
    coalesce(a.mvps, 0)::int as mvps,
    coalesce(st.streak, 0)::int as streak,
    coalesce(a.saves, 0)::int as saves,
    coalesce(a.saves_matches, 0)::int as saves_matches,
    coalesce(a.clean_sheets, 0)::int as clean_sheets
  from people pe
  left join public.profiles pr on pr.id = pe.uid
  left join agg a on a.user_id = pe.uid
  left join streaks st on st.user_id = pe.uid
  order by
    coalesce(a.goals, 0) desc,
    coalesce(a.played, 0) desc,
    coalesce(nullif(btrim(pr.display_name::text), ''), 'Sin nombre') asc;
end;
$$;

revoke all on function public.friends_leaderboard(integer, integer) from public;
grant execute on function public.friends_leaderboard(integer, integer) to authenticated;

notify pgrst, 'reload schema';
