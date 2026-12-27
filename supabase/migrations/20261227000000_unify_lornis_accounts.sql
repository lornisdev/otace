-- T-05: unificar la cuenta de Lornis en la cuenta de Google lornis.dev@gmail.com.
-- Pasa los intentos de la cuenta lornisdev@gmail.com (email) y conserva la
-- preferencia de nombre oculto que el propietario había elegido.
update public.trivia_attempts
  set user_id = 'f067152f-ed26-4bbe-a1db-aa820a1c0332'
  where user_id = '5ebf43a8-6d86-44f2-b455-82a1c5d541f8';

update public.profiles
  set role = 'super_admin',
      ranking_visible = false
  where id = 'f067152f-ed26-4bbe-a1db-aa820a1c0332';
