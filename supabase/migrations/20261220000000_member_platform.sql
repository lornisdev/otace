-- OTACE CA member platform.
-- Adds roles, profiles, trivia, rankings and application settings.
-- Run after the contact_leads migration so administrators can also read leads.

create extension if not exists pgcrypto;

do $$ begin
  create type public.app_role as enum ('user', 'admin', 'super_admin');
exception when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default '',
  role public.app_role not null default 'user',
  ranking_visible boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.app_role := 'user';
begin
  if lower(new.email) in ('lornisdev@gmail.com', 'lhervi@yahoo.com') then
    v_role := 'super_admin';
  elsif lower(new.email) = 'enriquerivero1974@gmail.com' then
    v_role := 'admin';
  end if;

  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    lower(new.email),
    coalesce(
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'name', ''),
      split_part(new.email, '@', 1)
    ),
    v_role
  )
  on conflict (id) do update set email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill any users that existed before this migration.
insert into public.profiles (id, email, display_name, role)
select
  u.id,
  lower(u.email),
  coalesce(
    nullif(u.raw_user_meta_data->>'full_name', ''),
    nullif(u.raw_user_meta_data->>'name', ''),
    split_part(u.email, '@', 1)
  ),
  case
    when lower(u.email) in ('lornisdev@gmail.com', 'lhervi@yahoo.com') then 'super_admin'::public.app_role
    when lower(u.email) = 'enriquerivero1974@gmail.com' then 'admin'::public.app_role
    else 'user'::public.app_role
  end
from auth.users u
on conflict (id) do nothing;

update public.profiles
set role = 'super_admin'
where lower(email) in ('lornisdev@gmail.com', 'lhervi@yahoo.com');

update public.profiles
set role = 'admin'
where lower(email) = 'enriquerivero1974@gmail.com';

create or replace function public.current_user_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role in ('admin', 'super_admin') from public.profiles where id = auth.uid()),
    false
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role = 'super_admin' from public.profiles where id = auth.uid()),
    false
  );
$$;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name, ranking_visible) on table public.profiles to authenticated;

create or replace function public.admin_list_users()
returns table (
  id uuid,
  email text,
  display_name text,
  role public.app_role,
  ranking_visible boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  provider text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    u.id,
    u.email,
    coalesce(nullif(p.display_name, ''), split_part(u.email, '@', 1)),
    p.role,
    p.ranking_visible,
    u.created_at,
    u.last_sign_in_at,
    coalesce(u.raw_app_meta_data->>'provider', 'email')
  from auth.users u
  join public.profiles p on p.id = u.id
  where public.is_admin()
  order by u.created_at desc;
$$;

drop function if exists public.admin_set_role(uuid, public.app_role);

create or replace function public.admin_set_role(p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'FORBIDDEN';
  end if;

  if p_role is null or p_role not in ('user', 'admin', 'super_admin') then
    raise exception 'INVALID_ROLE';
  end if;

  update public.profiles set role = p_role::public.app_role where id = p_user_id;
  if not found then
    raise exception 'USER_NOT_FOUND';
  end if;
end;
$$;

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value)
values ('trivia', '{"question_seconds": 10}'::jsonb)
on conflict (key) do nothing;

alter table public.app_settings enable row level security;

drop policy if exists "app_settings_select_authenticated" on public.app_settings;
create policy "app_settings_select_authenticated"
  on public.app_settings
  for select
  to authenticated
  using (true);

drop policy if exists "app_settings_admin_write" on public.app_settings;
create policy "app_settings_admin_write"
  on public.app_settings
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on table public.app_settings from anon, authenticated;
grant select on table public.app_settings to authenticated;
grant insert, update, delete on table public.app_settings to authenticated;

create table if not exists public.trivia_topics (
  slug text primary key,
  name text not null,
  description text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0
);

insert into public.trivia_topics (slug, name, description, sort_order)
values
  ('liderazgo', 'Liderazgo', 'Estilos de liderazgo, equipos, comunicación, motivación y toma de decisiones.', 1),
  ('gestion-de-proyectos', 'Gestión de proyectos', 'Alcance, tiempo, costo, riesgos, interesados y metodologías de proyecto.', 2),
  ('calidad', 'Calidad', 'Procesos, mejora continua, auditorías, indicadores y herramientas de calidad.', 3)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order;

alter table public.trivia_topics enable row level security;

drop policy if exists "trivia_topics_select_authenticated" on public.trivia_topics;
create policy "trivia_topics_select_authenticated"
  on public.trivia_topics
  for select
  to authenticated
  using (active);

revoke all on table public.trivia_topics from anon, authenticated;
grant select on table public.trivia_topics to authenticated;

create table if not exists public.trivia_questions (
  id text primary key,
  topic_slug text not null references public.trivia_topics(slug) on delete cascade,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  prompt text not null check (char_length(prompt) between 5 and 1000),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4),
  correct_index smallint not null check (correct_index between 0 and 3),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trivia_questions_topic_difficulty_idx
  on public.trivia_questions (topic_slug, difficulty) where active;

alter table public.trivia_questions enable row level security;

drop policy if exists "trivia_questions_admin_all" on public.trivia_questions;
create policy "trivia_questions_admin_all"
  on public.trivia_questions
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on table public.trivia_questions from anon, authenticated;
grant select, insert, update, delete on table public.trivia_questions to authenticated;

create table if not exists public.trivia_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_slug text not null references public.trivia_topics(slug),
  question_count integer not null check (question_count in (6, 12, 20)),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'abandoned')),
  score integer not null default 0,
  total_time_ms integer not null default 0,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists trivia_attempts_user_idx on public.trivia_attempts (user_id, started_at desc);
create index if not exists trivia_attempts_ranking_idx
  on public.trivia_attempts (topic_slug, question_count, status, score desc, total_time_ms asc);

alter table public.trivia_attempts enable row level security;

drop policy if exists "trivia_attempts_select_own_or_admin" on public.trivia_attempts;
create policy "trivia_attempts_select_own_or_admin"
  on public.trivia_attempts
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

revoke all on table public.trivia_attempts from anon, authenticated;
grant select on table public.trivia_attempts to authenticated;

create table if not exists public.trivia_attempt_questions (
  attempt_id uuid not null references public.trivia_attempts(id) on delete cascade,
  question_id text not null references public.trivia_questions(id),
  position integer not null,
  started_at timestamptz,
  answered_at timestamptz,
  selected_index smallint,
  is_correct boolean,
  elapsed_ms integer,
  primary key (attempt_id, question_id),
  unique (attempt_id, position)
);

-- Tabla interna: solo las funciones security definer deben gestionarla.
alter table public.trivia_attempt_questions enable row level security;

revoke all on table public.trivia_attempt_questions from anon, authenticated;

create or replace function public.start_trivia(p_topic text, p_question_count integer)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_easy integer;
  v_medium integer;
  v_hard integer;
  v_seconds integer;
  v_attempt uuid;
  v_question record;
  v_topic_name text;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_question_count not in (6, 12, 20) then
    raise exception 'INVALID_QUESTION_COUNT';
  end if;

  select name into v_topic_name
  from public.trivia_topics
  where slug = p_topic and active;

  if v_topic_name is null then
    raise exception 'UNKNOWN_TOPIC';
  end if;

  select coalesce((value->>'question_seconds')::integer, 10)
  into v_seconds
  from public.app_settings
  where key = 'trivia';

  if v_seconds is null or v_seconds < 1 then
    v_seconds := 10;
  end if;

  if p_question_count = 6 then
    v_easy := 1; v_medium := 2; v_hard := 3;
  elsif p_question_count = 12 then
    v_easy := 2; v_medium := 4; v_hard := 6;
  else
    v_easy := 4; v_medium := 6; v_hard := 10;
  end if;

  if (select count(*) from public.trivia_questions where topic_slug = p_topic and difficulty = 'easy' and active) < v_easy
     or (select count(*) from public.trivia_questions where topic_slug = p_topic and difficulty = 'medium' and active) < v_medium
     or (select count(*) from public.trivia_questions where topic_slug = p_topic and difficulty = 'hard' and active) < v_hard then
    raise exception 'NOT_ENOUGH_QUESTIONS';
  end if;

  update public.trivia_attempts
  set status = 'abandoned'
  where user_id = v_uid and status = 'in_progress';

  insert into public.trivia_attempts (user_id, topic_slug, question_count)
  values (v_uid, p_topic, p_question_count)
  returning id into v_attempt;

  with picked as (
    (select id from public.trivia_questions where topic_slug = p_topic and difficulty = 'easy' and active order by random() limit v_easy)
    union all
    (select id from public.trivia_questions where topic_slug = p_topic and difficulty = 'medium' and active order by random() limit v_medium)
    union all
    (select id from public.trivia_questions where topic_slug = p_topic and difficulty = 'hard' and active order by random() limit v_hard)
  ),
  ordered as (
    select id, row_number() over (order by random()) as position from picked
  )
  insert into public.trivia_attempt_questions (attempt_id, question_id, position, started_at)
  select v_attempt, id, position, case when position = 1 then clock_timestamp() else null end
  from ordered;

  select q.id, q.prompt, q.options, q.difficulty
  into v_question
  from public.trivia_attempt_questions aq
  join public.trivia_questions q on q.id = aq.question_id
  where aq.attempt_id = v_attempt and aq.position = 1;

  return jsonb_build_object(
    'attempt_id', v_attempt,
    'topic', p_topic,
    'topic_name', v_topic_name,
    'total', p_question_count,
    'index', 1,
    'score', 0,
    'seconds', v_seconds,
    'question', jsonb_build_object(
      'id', v_question.id,
      'prompt', v_question.prompt,
      'options', v_question.options,
      'difficulty', v_question.difficulty
    )
  );
end;
$$;

drop function if exists public.submit_trivia_answer(uuid, text, smallint);

create or replace function public.submit_trivia_answer(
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

  if v_seconds is null or v_seconds < 1 then
    v_seconds := 10;
  end if;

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
    and v_elapsed <= v_seconds * 1000 + 500
    and p_selected_index = v_answer.correct_index;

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
    set status = 'completed', score = v_score, total_time_ms = v_total, completed_at = v_completed
    where id = p_attempt_id;

    return jsonb_build_object(
      'done', true,
      'attempt_id', p_attempt_id,
      'score', v_score,
      'total', v_attempt.question_count,
      'total_time_ms', v_total,
      'completed_at', v_completed
    );
  end if;

  select aq.position, q.id, q.prompt, q.options, q.difficulty
  into v_next
  from public.trivia_attempt_questions aq
  join public.trivia_questions q on q.id = aq.question_id
  where aq.attempt_id = p_attempt_id and aq.answered_at is null
  order by aq.position
  limit 1;

  update public.trivia_attempt_questions
  set started_at = clock_timestamp()
  where attempt_id = p_attempt_id and question_id = v_next.id;

  select count(*) into v_score
  from public.trivia_attempt_questions
  where attempt_id = p_attempt_id and is_correct;

  return jsonb_build_object(
    'done', false,
    'index', v_next.position,
    'score', v_score,
    'total', v_attempt.question_count,
    'seconds', v_seconds,
    'question', jsonb_build_object(
      'id', v_next.id,
      'prompt', v_next.prompt,
      'options', v_next.options,
      'difficulty', v_next.difficulty
    )
  );
end;
$$;

create or replace function public.get_trivia_leaderboard(
  p_topic text,
  p_question_count integer,
  p_limit integer default 20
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
  with best_attempts as (
    select distinct on (a.user_id)
      a.user_id,
      a.score,
      a.total_time_ms,
      a.completed_at
    from public.trivia_attempts a
    where a.topic_slug = p_topic
      and a.question_count = p_question_count
      and a.status = 'completed'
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
  limit greatest(1, least(coalesce(p_limit, 20), 100));
$$;

revoke all on function public.current_user_role() from public;
revoke all on function public.is_admin() from public;
revoke all on function public.is_super_admin() from public;
revoke all on function public.admin_list_users() from public;
revoke all on function public.admin_set_role(uuid, text) from public;
revoke all on function public.start_trivia(text, integer) from public;
revoke all on function public.submit_trivia_answer(uuid, text, integer) from public;
revoke all on function public.get_trivia_leaderboard(text, integer, integer) from public;

grant execute on function public.current_user_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.start_trivia(text, integer) to authenticated;
grant execute on function public.submit_trivia_answer(uuid, text, integer) to authenticated;
grant execute on function public.get_trivia_leaderboard(text, integer, integer) to authenticated;

-- Administrators can read leads when the contact_leads table exists.
do $$
begin
  if to_regclass('public.contact_leads') is not null then
    grant select on table public.contact_leads to authenticated;

    drop policy if exists "contact_leads_admin_select" on public.contact_leads;
    create policy "contact_leads_admin_select"
      on public.contact_leads
      for select
      to authenticated
      using (public.is_admin());
  end if;
end $$;
