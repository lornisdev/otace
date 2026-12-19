-- Contact submissions from the OTACE CA website.
-- The public site can insert leads, but cannot read, update, or delete them.
-- The Supabase dashboard / service role remains the administrative interface.

create table if not exists public.contact_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 120),
  organization text check (organization is null or char_length(organization) <= 160),
  email text not null check (
    char_length(email) <= 254
    and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  phone text check (phone is null or char_length(phone) <= 40),
  interest text check (interest is null or char_length(interest) <= 160),
  message text not null check (char_length(message) between 10 and 4000),
  source text not null default 'website' check (source in ('website', 'event', 'other')),
  consent boolean not null default true check (consent),
  status text not null default 'new' check (status in ('new', 'contacted', 'closed'))
);

create index if not exists contact_leads_created_at_idx
  on public.contact_leads (created_at desc);

comment on table public.contact_leads is
  'Consultas enviadas desde el sitio web de OTACE CA. Inserción pública; lectura solo desde el panel o servicio de administración.';

alter table public.contact_leads enable row level security;

drop policy if exists "contact_leads_public_insert" on public.contact_leads;

create policy "contact_leads_public_insert"
  on public.contact_leads
  for insert
  to anon, authenticated
  with check (source = 'website' and consent = true);

-- Do not expose the table contents to the public client.
revoke all on table public.contact_leads from anon, authenticated;
grant insert (name, organization, email, phone, interest, message, source, consent)
  on table public.contact_leads to anon, authenticated;
grant usage on schema public to anon, authenticated;
