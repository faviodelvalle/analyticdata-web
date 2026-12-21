-- =====================================================================================
-- AnalyticData · Supabase · 018 AD Intelligence Lab (marcadores exactos), solo admin y analista (21-dic-2026)
-- Se pega UNA vez en Supabase → SQL Editor → Run, DESPUÉS del 017 (usa tiene_rol). Se puede volver a correr.
-- Es aditivo: no borra ni cambia ninguna tabla existente.
-- Regla: el laboratorio es PRIVADO. Nadie sin rol admin o analista_interno puede leerlo; la protección está acá,
-- en el servidor (RLS), no en el menú de la web. Nadie puede editar ni borrar un paquete cargado (solo se agrega).
-- Ninguna clave ni contraseña va en este archivo.
-- =====================================================================================

create table if not exists public.lab_paquete (
  id         bigserial primary key,
  version    text not null,
  generado   timestamptz not null,
  contenido  jsonb not null,
  huella     text generated always as (md5(contenido::text)) stored,
  cargado    timestamptz not null default now(),
  cargado_por uuid default auth.uid()
);
alter table public.lab_paquete enable row level security;

drop policy if exists lab_leer on public.lab_paquete;
create policy lab_leer on public.lab_paquete for select to authenticated
  using (public.tiene_rol('admin') or public.tiene_rol('analista_interno'));
-- sin políticas de insert/update/delete para usuarios: la carga se hace desde el SQL Editor (rol del dueño del proyecto)
revoke insert, update, delete on public.lab_paquete from anon, authenticated;

-- solo agrega: ni el dueño puede editar o borrar un paquete por error
create or replace function public.lab_solo_agrega() returns trigger language plpgsql as $$
begin
  raise exception 'lab_paquete solo agrega: no se edita ni se borra';
end $$;
drop trigger if exists lab_solo_agrega on public.lab_paquete;
create trigger lab_solo_agrega before update or delete on public.lab_paquete for each row execute function public.lab_solo_agrega();

-- el panel pide solo el último paquete; la función vuelve a comprobar el rol
create or replace function public.lab_ultimo() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.tiene_rol('admin') or public.tiene_rol('analista_interno')) then
    raise exception 'sin_permiso' using errcode = '42501';
  end if;
  return (select jsonb_build_object('id', id, 'huella', huella, 'cargado', cargado, 'contenido', contenido)
          from public.lab_paquete order by generado desc, id desc limit 1);
end $$;
revoke all on function public.lab_ultimo() from public, anon;
grant execute on function public.lab_ultimo() to authenticated;
