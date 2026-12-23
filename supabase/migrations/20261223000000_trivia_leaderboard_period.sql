-- A-04: ranking con periodo (todos los tiempos, año y mes) y top 10.
-- La función anterior get_trivia_leaderboard se conserva como respaldo
-- mientras esta migración se aplica en Supabase.

create index if not exists trivia_attempts_period_idx
  on public.trivia_attempts (topic_slug, question_count, status, completed_at desc);

create or replace function public.get_trivia_leaderboard_period(
  p_topic text,
  p_question_count integer,
  p_period text default 'all',
  p_limit integer default 10
)
returns table (
  place bigint,
  display_name text,
  score integer,
  total_time_ms integer,
  completed_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with period_filtered as (
    select a.*
    from public.trivia_attempts a
    where a.topic_slug = p_topic
      and a.question_count = p_question_count
      and a.status = 'completed'
      and case
        when p_period = 'year' then
          a.completed_at >= (
            date_trunc('year', now() at time zone 'America/Caracas') at time zone 'America/Caracas'
          )
        when p_period = 'month' then
          a.completed_at >= (
            date_trunc('month', now() at time zone 'America/Caracas') at time zone 'America/Caracas'
          )
        else true
      end
  ),
  best_attempts as (
    select distinct on (a.user_id)
      a.user_id,
      a.score,
      a.total_time_ms,
      a.completed_at
    from period_filtered a
    order by a.user_id, a.score desc, a.total_time_ms asc, a.completed_at asc
  ),
  visible as (
    select
      p.display_name,
      b.score,
      b.total_time_ms,
      b.completed_at
    from best_attempts b
    join public.profiles p on p.id = b.user_id
    where p.ranking_visible
  )
  select
    dense_rank() over (order by score desc, total_time_ms asc) as place,
    coalesce(nullif(display_name, ''), 'Participante') as display_name,
    score,
    total_time_ms,
    completed_at
  from visible
  order by score desc, total_time_ms asc, completed_at asc
  limit greatest(1, least(coalesce(p_limit, 10), 100));
$$;

revoke all on function public.get_trivia_leaderboard_period(text, integer, text, integer) from public;
grant execute on function public.get_trivia_leaderboard_period(text, integer, text, integer) to authenticated;
