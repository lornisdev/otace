-- A-09: mostrar los nombres en el ranking por defecto y permitir ocultarlos
-- desde la propia fila del ranking. La función anterior se reemplaza para
-- devolver is_current_user y que la interfaz sepa qué fila pertenece al dueño.

alter table public.profiles
  alter column ranking_visible set default true;

-- Los perfiles existentes pasan a mostrarse; cada dueño puede ocultarse después.
update public.profiles
  set ranking_visible = true
  where ranking_visible = false;

drop function if exists public.get_trivia_leaderboard_period(text, integer, text, integer);

create function public.get_trivia_leaderboard_period(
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
  completed_at timestamptz,
  is_current_user boolean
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
      b.user_id,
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
    completed_at,
    (user_id = auth.uid()) as is_current_user
  from visible
  order by score desc, total_time_ms asc, completed_at asc
  limit greatest(1, least(coalesce(p_limit, 10), 100));
$$;

revoke all on function public.get_trivia_leaderboard_period(text, integer, text, integer) from public;
grant execute on function public.get_trivia_leaderboard_period(text, integer, text, integer) to authenticated;
