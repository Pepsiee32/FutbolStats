-- FutStats — Vitrina de trofeos (vinculados a partidos de Torneo/Copa o cargados manualmente)
-- Ejecutar en Supabase SQL Editor.

create table if not exists public.trophies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  match_id uuid null references public.matches(id) on delete cascade,
  name text not null,
  style text not null default 'gold',
  year integer not null,
  competition_type text not null default 'tournament',
  opponent text null,
  score_label text null,
  match_date text null,
  notes text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trophies_name_len check (char_length(btrim(name)) between 2 and 40),
  constraint trophies_style_valid check (style in ('gold', 'silver', 'continental', 'shield')),
  constraint trophies_year_valid check (year between 1990 and 2100),
  constraint trophies_comp_valid check (competition_type in ('tournament', 'cup')),
  constraint trophies_opponent_len check (opponent is null or char_length(opponent) <= 50),
  constraint trophies_notes_len check (notes is null or char_length(notes) <= 100)
);

create index if not exists trophies_user_year_idx
  on public.trophies (user_id, year desc, created_at desc);

create unique index if not exists trophies_user_match_unique_idx
  on public.trophies (user_id, match_id)
  where match_id is not null;

alter table public.trophies enable row level security;

drop policy if exists "trophies_select_own" on public.trophies;
create policy "trophies_select_own"
  on public.trophies
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "trophies_insert_own" on public.trophies;
create policy "trophies_insert_own"
  on public.trophies
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "trophies_update_own" on public.trophies;
create policy "trophies_update_own"
  on public.trophies
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "trophies_delete_own" on public.trophies;
create policy "trophies_delete_own"
  on public.trophies
  for delete
  to authenticated
  using (auth.uid() = user_id);

notify pgrst, 'reload schema';
