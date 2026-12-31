-- Agrega posición de jugador (obligatoria, default 'mid') y atajadas (arquero) a matches
alter table public.matches
  add column if not exists position text default 'mid',
  add column if not exists saves integer;

-- Asigna 'mid' (Mediocampista) a todos los partidos existentes sin posición
update public.matches
set position = 'mid'
where position is null;

alter table public.matches
  alter column position set default 'mid',
  alter column position set not null;

do $$
begin
  if exists (
    select 1 from pg_constraint where conname = 'matches_position_check'
  ) then
    alter table public.matches drop constraint matches_position_check;
  end if;

  alter table public.matches
    add constraint matches_position_check
    check (position in ('gk', 'def', 'mid', 'fwd'));

  if not exists (
    select 1 from pg_constraint where conname = 'matches_saves_check'
  ) then
    alter table public.matches
      add constraint matches_saves_check
      check (saves is null or (saves >= 0 and saves <= 99));
  end if;
end $$;
