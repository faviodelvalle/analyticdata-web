-- =====================================================================================
-- AnalyticData · Supabase · 017 roles del equipo, permiso por división y Mi diario (V13, 21-dic-2026)
-- Se pega UNA vez en Supabase → SQL Editor → Run. Se puede volver a correr: no borra datos ni tablas.
-- Es aditivo: amplía rol_usuario (SQL 001), reemplaza admin_asignar_rol (SQL 004) con la lista nueva
-- y agrega rol_division, puede(), puede_division(), mis_permisos(), admin_asignar_division() y diario_usuario.
-- Regla central: los permisos se deciden aquí, en el servidor. La web solo ordena lo que muestra.
-- Ninguna clave ni contraseña va en este archivo.
-- =====================================================================================

-- ---------- 1. roles: Admin, Editor, Analista (analista_interno) y Soporte ('moderador' se conserva como Soporte) ----------
do $$
declare c text;
begin
  for c in select conname from pg_constraint where conrelid = 'public.rol_usuario'::regclass and contype = 'c' loop
    execute format('alter table public.rol_usuario drop constraint %I', c);
  end loop;
end $$;
alter table public.rol_usuario add constraint rol_usuario_rol_check
  check (rol in ('admin', 'editor', 'analista_interno', 'soporte', 'moderador'));

-- tiene_rol: admin pasa siempre; 'soporte' cuenta como 'moderador' para las políticas viejas (incidencias, pronósticos)
create or replace function public.tiene_rol(r text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.rol_usuario
                 where user_id = auth.uid()
                   and (rol = r or rol = 'admin' or (r = 'moderador' and rol = 'soporte') or (r = 'soporte' and rol = 'moderador')));
$$;

-- ---------- 2. acceso por división (un colaborador solo entra a lo que se le asigna) ----------
create table if not exists public.rol_division (
  user_id uuid not null references auth.users(id) on delete cascade,
  division text not null check (division in ('analytics', 'tactical', 'creator', 'todas')),
  otorgado_en timestamptz not null default now(),
  primary key (user_id, division)
);
alter table public.rol_division enable row level security;
drop policy if exists propio on public.rol_division;
create policy propio on public.rol_division for select to authenticated using (user_id = auth.uid() or public.tiene_rol('admin'));
-- sin políticas de escritura: solo cambia con admin_asignar_division() (pide motivo y queda en la auditoría)
revoke all on public.rol_division from anon;
grant select on public.rol_division to authenticated;

create or replace function public.puede_division(d text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.tiene_rol('admin')
      or exists (select 1 from public.rol_division where user_id = auth.uid() and (division = d or division = 'todas'));
$$;

-- ---------- 3. matriz de permisos de la V13 (devuelve el nivel: si, no, lim, cons, prop, aprob, aut, seg, esc, restr) ----------
create or replace function public.permiso(p text) returns text
language plpgsql stable security definer set search_path = public as $$
declare r text;
begin
  select case when rol = 'moderador' then 'soporte' else rol end into r from public.rol_usuario where user_id = auth.uid();
  if r is null then return 'no'; end if;
  return case p
    when 'usuarios'    then case r when 'admin' then 'si' when 'soporte' then 'lim' else 'no' end
    when 'permisos'    then case r when 'admin' then 'si' else 'no' end
    when 'proveedores' then case r when 'admin' then 'si' when 'analista_interno' then 'cons' else 'no' end
    when 'contenido'   then case r when 'admin' then 'si' when 'editor' then 'si' when 'analista_interno' then 'prop' else 'no' end
    when 'modelos'     then case r when 'admin' then 'aprob' when 'analista_interno' then 'si' else 'no' end
    when 'publicar'    then case r when 'admin' then 'aut' when 'editor' then 'seg' when 'analista_interno' then 'prop' else 'no' end
    when 'seguridad'   then case r when 'admin' then 'si' when 'soporte' then 'esc' else 'no' end
    when 'privados'    then case r when 'admin' then 'restr' when 'soporte' then 'restr' else 'no' end
    else 'no' end;
end $$;

create or replace function public.mis_permisos() returns json
language plpgsql stable security definer set search_path = public as $$
declare r text; k text; m json;
begin
  select rol into r from public.rol_usuario where user_id = auth.uid();
  if r is null then raise exception 'sin rol' using errcode = '42501'; end if;
  select json_object_agg(x, public.permiso(x)) into m
    from unnest(array['usuarios', 'permisos', 'proveedores', 'contenido', 'modelos', 'publicar', 'seguridad', 'privados']) as x;
  return json_build_object(
    'rol', case when r = 'moderador' then 'soporte' else r end,
    'divisiones', case when r = 'admin' then json_build_array('todas')
                       else coalesce((select json_agg(division order by division) from public.rol_division where user_id = auth.uid()), '[]'::json) end,
    'permisos', m);
end $$;

-- ---------- 4. asignar rol (reemplaza la del SQL 004: misma regla, lista nueva) ----------
create or replace function public.admin_asignar_rol(p_fan text, p_rol text, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  if not public.tiene_rol('admin') then raise exception 'solo admin' using errcode = '42501'; end if;
  if coalesce(length(trim(p_motivo)), 0) < 3 then raise exception 'falta el motivo'; end if;
  if p_rol not in ('usuario', 'admin', 'editor', 'analista_interno', 'soporte', 'moderador') then raise exception 'rol no válido'; end if;
  select id_privado into u from public.perfil_fan where fan_id = p_fan;
  if u is null then raise exception 'no existe %', p_fan; end if;
  if u = auth.uid() and p_rol <> 'admin' and (select count(*) from public.rol_usuario where rol = 'admin') <= 1 then
    raise exception 'sos el único administrador: primero nombrá a otro';
  end if;
  if p_rol = 'usuario' then
    delete from public.rol_usuario where user_id = u;
    delete from public.rol_division where user_id = u;          -- sin rol, sin divisiones
  else insert into public.rol_usuario (user_id, rol) values (u, p_rol) on conflict (user_id) do update set rol = excluded.rol, otorgado_en = now();
  end if;
  insert into public.auditoria_admin (accion, objetivo, motivo) values ('rol', p_fan || ' → ' || p_rol, trim(p_motivo));
end $$;

-- ---------- 5. asignar o quitar una división (con motivo y auditoría) ----------
create or replace function public.admin_asignar_division(p_fan text, p_division text, p_activo boolean, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  if not public.tiene_rol('admin') then raise exception 'solo admin' using errcode = '42501'; end if;
  if coalesce(length(trim(p_motivo)), 0) < 3 then raise exception 'falta el motivo'; end if;
  if p_division not in ('analytics', 'tactical', 'creator', 'todas') then raise exception 'división no válida'; end if;
  select id_privado into u from public.perfil_fan where fan_id = p_fan;
  if u is null then raise exception 'no existe %', p_fan; end if;
  if not exists (select 1 from public.rol_usuario where user_id = u) then raise exception 'primero asigná un rol de equipo'; end if;
  if p_activo then insert into public.rol_division (user_id, division) values (u, p_division) on conflict do nothing;
  else delete from public.rol_division where user_id = u and division = p_division; end if;
  insert into public.auditoria_admin (accion, objetivo, motivo)
    values ('division', p_fan || (case when p_activo then ' + ' else ' − ' end) || p_division, trim(p_motivo));
end $$;

-- ---------- 6. Mi diario de análisis y preferencias del perfil (privado: solo su dueño) ----------
-- La administración NO tiene política de lectura: el diario es dato privado del usuario.
create table if not exists public.diario_usuario (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  datos jsonb not null default '{}'::jsonb,
  actualizado timestamptz not null default now(),
  constraint diario_tamano check (octet_length(datos::text) < 1000000)
);
create or replace function public.diario_sellar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then new.user_id := old.user_id;
  else new.user_id := coalesce(auth.uid(), new.user_id); end if;
  new.actualizado := now();
  return new;
end $$;
drop trigger if exists sellar on public.diario_usuario;
create trigger sellar before insert or update on public.diario_usuario for each row execute function public.diario_sellar();
alter table public.diario_usuario enable row level security;
drop policy if exists propio_ver on public.diario_usuario;
create policy propio_ver on public.diario_usuario for select to authenticated using (user_id = auth.uid());
drop policy if exists propio_crear on public.diario_usuario;
create policy propio_crear on public.diario_usuario for insert to authenticated with check (user_id = auth.uid());
drop policy if exists propio_editar on public.diario_usuario;
create policy propio_editar on public.diario_usuario for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists propio_borrar on public.diario_usuario;
create policy propio_borrar on public.diario_usuario for delete to authenticated using (user_id = auth.uid());
revoke all on public.diario_usuario from anon;
grant select, insert, update, delete on public.diario_usuario to authenticated;

-- ---------- 7. permisos de ejecución (el SQL 013 deja las funciones nuevas cerradas por defecto) ----------
revoke all on function public.tiene_rol(text) from public, anon;
revoke all on function public.puede_division(text) from public, anon;
revoke all on function public.permiso(text) from public, anon;
revoke all on function public.mis_permisos() from public, anon;
revoke all on function public.admin_asignar_rol(text, text, text) from public, anon;
revoke all on function public.admin_asignar_division(text, text, boolean, text) from public, anon;
revoke all on function public.diario_sellar() from public, anon;
grant execute on function public.tiene_rol(text) to authenticated;
grant execute on function public.puede_division(text) to authenticated;
grant execute on function public.permiso(text) to authenticated;
grant execute on function public.mis_permisos() to authenticated;
grant execute on function public.admin_asignar_rol(text, text, text) to authenticated;
grant execute on function public.admin_asignar_division(text, text, boolean, text) to authenticated;

-- Comprobación rápida después de correrlo (debe devolver 8 filas con 'no' si tu cuenta no tiene rol):
-- select x, public.permiso(x) from unnest(array['usuarios','permisos','proveedores','contenido','modelos','publicar','seguridad','privados']) x;
