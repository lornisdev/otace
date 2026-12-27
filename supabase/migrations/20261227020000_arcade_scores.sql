-- J-06: puntajes del juego El Cañón Caza-Mitos.
create table if not exists public.arcade_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  score integer not null check (score >= 0),
  accuracy integer not null default 0 check (accuracy between 0 and 100),
  mode text not null default 'challenge' check (mode in ('challenge', 'practice')),
  topic text not null default 'all',
  myths_destroyed integer not null default 0,
  practices_saved integer not null default 0,
  mistakes integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists arcade_scores_ranking_idx
  on public.arcade_scores (mode, score desc, created_at asc);

alter table public.arcade_scores enable row level security;

revoke all on table public.arcade_scores from anon, authenticated;
grant insert on table public.arcade_scores to authenticated;

drop policy if exists "arcade_scores_insert_own" on public.arcade_scores;
create policy "arcade_scores_insert_own"
  on public.arcade_scores
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop function if exists public.get_arcade_leaderboard(integer);
create or replace function public.get_arcade_leaderboard(p_limit integer default 10)
returns table (
  place bigint,
  display_name text,
  score integer,
  accuracy integer,
  topic text,
  created_at timestamptz,
  is_current_user boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with best_attempts as (
    select distinct on (s.user_id)
      s.user_id,
      s.score,
      s.accuracy,
      s.topic,
      s.created_at
    from public.arcade_scores s
    where s.mode = 'challenge'
    order by s.user_id, s.score desc, s.created_at asc
  ),
  visible as (
    select
      b.user_id,
      b.score,
      b.accuracy,
      b.topic,
      b.created_at,
      p.display_name,
      p.ranking_visible
    from best_attempts b
    join public.profiles p on p.id = b.user_id
  )
  select
    dense_rank() over (order by score desc, created_at asc) as place,
    case
      when ranking_visible then coalesce(nullif(display_name, ''), 'Participante')
      else 'Anónimo'
    end as display_name,
    score,
    accuracy,
    topic,
    created_at,
    user_id = auth.uid() as is_current_user
  from visible
  order by score desc, created_at asc
  limit greatest(1, least(coalesce(p_limit, 10), 100));
$$;

revoke execute on function public.get_arcade_leaderboard(integer) from public;
grant execute on function public.get_arcade_leaderboard(integer) to anon, authenticated;
