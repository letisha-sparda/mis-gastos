-- Mis gastos · estructura de la base de datos
-- Pégalo completo en Supabase → SQL Editor → New query → Run.

create table if not exists public.items (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  id         text        not null,
  kind       text        not null,
  data       jsonb       not null default '{}'::jsonb,
  deleted    boolean     not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists items_user_updated on public.items (user_id, updated_at);

-- La hora la pone el servidor, así todos tus dispositivos se ponen de acuerdo.
create or replace function public.items_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists items_touch on public.items;
create trigger items_touch before insert or update on public.items
for each row execute function public.items_touch();

-- Seguridad: cada persona solo puede ver y cambiar SUS propios datos.
alter table public.items enable row level security;

-- Los proyectos nuevos de Supabase no dan acceso automático a tablas nuevas:
-- solo las personas con sesión iniciada pueden usar esta tabla (y solo sus filas, por las reglas de abajo).
grant select, insert, update, delete on public.items to authenticated;

drop policy if exists "leer lo mio" on public.items;
drop policy if exists "crear lo mio" on public.items;
drop policy if exists "editar lo mio" on public.items;
drop policy if exists "borrar lo mio" on public.items;

create policy "leer lo mio"   on public.items for select using (auth.uid() = user_id);
create policy "crear lo mio"  on public.items for insert with check (auth.uid() = user_id);
create policy "editar lo mio" on public.items for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "borrar lo mio" on public.items for delete using (auth.uid() = user_id);
