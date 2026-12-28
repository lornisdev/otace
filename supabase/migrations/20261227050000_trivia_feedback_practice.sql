-- J-07: modo práctica, retroalimentación inmediata y preguntas sin arranque automático.
alter table public.trivia_attempts
  add column if not exists practice boolean not null default false;

alter table public.trivia_attempts
  drop constraint if exists trivia_attempts_status_check;

alter table public.trivia_attempts
  add constraint trivia_attempts_status_check
  check (status in ('in_progress', 'completed', 'abandoned', 'practice'));

create or replace function public.mark_trivia_practice(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  update public.trivia_attempts
  set practice = true
  where id = p_attempt_id and user_id = v_uid and status = 'in_progress';

  if not found then
    raise exception 'ATTEMPT_NOT_FOUND';
  end if;

  return jsonb_build_object('practice', true);
end;
$$;

revoke execute on function public.mark_trivia_practice(uuid) from public;
grant execute on function public.mark_trivia_practice(uuid) to authenticated;

create or replace function public.begin_trivia_question(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_seconds integer;
  v_attempt record;
  v_next record;
  v_score integer;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select *
  into v_attempt
  from public.trivia_attempts
  where id = p_attempt_id and user_id = v_uid and status = 'in_progress'
  for update;

  if not found then
    raise exception 'ATTEMPT_NOT_FOUND';
  end if;

  select coalesce((value->>'question_seconds')::integer, 10)
  into v_seconds
  from public.app_settings
  where key = 'trivia';
  if v_seconds is null or v_seconds < 1 then v_seconds := 10; end if;

  select aq.position, q.id, q.prompt, q.options, q.difficulty
  into v_next
  from public.trivia_attempt_questions aq
  join public.trivia_questions q on q.id = aq.question_id
  where aq.attempt_id = p_attempt_id
    and aq.answered_at is null
    and aq.started_at is null
  order by aq.position
  limit 1;

  if not found then
    raise exception 'NO_NEXT_QUESTION';
  end if;

  update public.trivia_attempt_questions
  set started_at = clock_timestamp()
  where attempt_id = p_attempt_id and question_id = v_next.id;

  select count(*) into v_score
  from public.trivia_attempt_questions
  where attempt_id = p_attempt_id and is_correct;

  return jsonb_build_object(
    'index', v_next.position,
    'score', v_score,
    'total', v_attempt.question_count,
    'seconds', v_seconds,
    'practice', v_attempt.practice,
    'question', jsonb_build_object(
      'id', v_next.id,
      'prompt', v_next.prompt,
      'options', v_next.options,
      'difficulty', v_next.difficulty
    )
  );
end;
$$;

revoke execute on function public.begin_trivia_question(uuid) from public;
grant execute on function public.begin_trivia_question(uuid) to authenticated;

create or replace function public.submit_trivia_answer_feedback(
  p_attempt_id uuid,
  p_question_id text,
  p_selected_index integer
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_seconds integer;
  v_attempt record;
  v_answer record;
  v_next record;
  v_elapsed integer;
  v_correct boolean;
  v_score integer;
  v_total integer;
  v_completed timestamptz;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_selected_index is not null and p_selected_index not between 0 and 3 then
    raise exception 'INVALID_OPTION';
  end if;

  select *
  into v_attempt
  from public.trivia_attempts
  where id = p_attempt_id and user_id = v_uid and status = 'in_progress'
  for update;

  if not found then
    raise exception 'ATTEMPT_NOT_FOUND';
  end if;

  select coalesce((value->>'question_seconds')::integer, 10)
  into v_seconds
  from public.app_settings
  where key = 'trivia';
  if v_seconds is null or v_seconds < 1 then v_seconds := 10; end if;

  select aq.position, aq.started_at, q.correct_index
  into v_answer
  from public.trivia_attempt_questions aq
  join public.trivia_questions q on q.id = aq.question_id
  where aq.attempt_id = p_attempt_id
    and aq.question_id = p_question_id
    and aq.answered_at is null
    and aq.started_at is not null;

  if not found then
    raise exception 'QUESTION_NOT_AVAILABLE';
  end if;

  if exists (
    select 1 from public.trivia_attempt_questions
    where attempt_id = p_attempt_id and answered_at is null and position < v_answer.position
  ) then
    raise exception 'OUT_OF_ORDER';
  end if;

  v_elapsed := greatest(0, floor(extract(epoch from (clock_timestamp() - v_answer.started_at)) * 1000))::integer;
  v_correct := p_selected_index is not null
    and p_selected_index = v_answer.correct_index
    and (v_attempt.practice or v_elapsed <= v_seconds * 1000 + 500);

  update public.trivia_attempt_questions
  set answered_at = clock_timestamp(),
      selected_index = p_selected_index,
      is_correct = v_correct,
      elapsed_ms = least(v_elapsed, v_seconds * 1000)
  where attempt_id = p_attempt_id and question_id = p_question_id;

  if not exists (
    select 1 from public.trivia_attempt_questions
    where attempt_id = p_attempt_id and answered_at is null
  ) then
    select count(*) filter (where is_correct), coalesce(sum(elapsed_ms), 0)
    into v_score, v_total
    from public.trivia_attempt_questions
    where attempt_id = p_attempt_id;

    v_completed := clock_timestamp();

    update public.trivia_attempts
    set status = case when v_attempt.practice then 'practice' else 'completed' end,
        score = v_score,
        total_time_ms = v_total,
        completed_at = v_completed
    where id = p_attempt_id;

    return jsonb_build_object(
      'done', true,
      'attempt_id', p_attempt_id,
      'score', v_score,
      'total', v_attempt.question_count,
      'total_time_ms', v_total,
      'completed_at', v_completed,
      'practice', v_attempt.practice,
      'feedback', jsonb_build_object(
        'correct', v_correct,
        'correct_index', v_answer.correct_index,
        'selected_index', p_selected_index
      )
    );
  end if;

  select aq.position, q.id, q.prompt, q.options, q.difficulty
  into v_next
  from public.trivia_attempt_questions aq
  join public.trivia_questions q on q.id = aq.question_id
  where aq.attempt_id = p_attempt_id and aq.answered_at is null
  order by aq.position
  limit 1;

  select count(*) into v_score
  from public.trivia_attempt_questions
  where attempt_id = p_attempt_id and is_correct;

  return jsonb_build_object(
    'done', false,
    'index', v_next.position,
    'score', v_score,
    'total', v_attempt.question_count,
    'seconds', v_seconds,
    'practice', v_attempt.practice,
    'feedback', jsonb_build_object(
      'correct', v_correct,
      'correct_index', v_answer.correct_index,
      'selected_index', p_selected_index
    ),
    'question', jsonb_build_object(
      'id', v_next.id,
      'prompt', v_next.prompt,
      'options', v_next.options,
      'difficulty', v_next.difficulty
    )
  );
end;
$$;

revoke execute on function public.submit_trivia_answer_feedback(uuid, text, integer) from public;
grant execute on function public.submit_trivia_answer_feedback(uuid, text, integer) to authenticated;
