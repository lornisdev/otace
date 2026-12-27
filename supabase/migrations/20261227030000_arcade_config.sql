-- Configuración global de Caza-Mitos: velocidad de caída de las tarjetas.
insert into public.app_settings (key, value)
values ('arcade', '{"fall_speed": 0.55}'::jsonb)
on conflict (key) do nothing;

create or replace function public.get_arcade_config()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'fall_speed', coalesce(
      (select (value ->> 'fall_speed')::numeric from public.app_settings where key = 'arcade'),
      0.55
    ),
    'can_edit', public.is_super_admin()
  );
$$;

revoke execute on function public.get_arcade_config() from public;
grant execute on function public.get_arcade_config() to anon, authenticated;

create or replace function public.set_arcade_fall_speed(p_speed numeric)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'FORBIDDEN';
  end if;

  if p_speed is null or p_speed < 0.25 or p_speed > 2.0 then
    raise exception 'INVALID_SPEED';
  end if;

  insert into public.app_settings (key, value, updated_at)
  values ('arcade', jsonb_build_object('fall_speed', p_speed), now())
  on conflict (key) do update
    set value = jsonb_set(coalesce(public.app_settings.value, '{}'::jsonb), '{fall_speed}', to_jsonb(p_speed), true),
        updated_at = now();

  return jsonb_build_object('fall_speed', p_speed);
end;
$$;

revoke execute on function public.set_arcade_fall_speed(numeric) from public;
grant execute on function public.set_arcade_fall_speed(numeric) to authenticated;
