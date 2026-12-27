-- El hub necesita saber si el miembro ya jugó Caza-Mitos para mostrarle la invitación.
grant select on table public.arcade_scores to authenticated;

drop policy if exists "arcade_scores_select_own" on public.arcade_scores;
create policy "arcade_scores_select_own"
  on public.arcade_scores
  for select
  to authenticated
  using (auth.uid() = user_id);
