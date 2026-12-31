-- =====================================================================================
-- AnalyticData · Supabase · 020 panel comercial y simulador (orden de FAVIO, 31-dic-2026, puntos 4 y 5)
-- Se pega UNA vez en Supabase → SQL Editor → Run. Se puede volver a correr: no borra datos.
-- Requiere 001, 004, 012, 017 y 019 (este archivo vuelve a crear borrar_mis_datos con lo que ya hacía la 019).
-- No activa cobros ni avisos: solo guarda qué días entró cada cuenta y lo que el administrador carga a mano.
-- Este archivo es público: NO lleva precios, costos ni supuestos del negocio. Esos datos van solo en la base.
-- Reglas: todo lo lee y lo cambia únicamente un administrador, por función; nunca se devuelve un correo ni una persona.
-- =====================================================================================

create or replace function public.hoy_ar() returns date language sql stable set search_path = public as $$
  select (now() at time zone 'America/Argentina/Buenos_Aires')::date;
$$;

-- ---------- 1. qué días entró cada cuenta (una fila por persona, día y plataforma, sin pantallas ni horarios) ----------
create table if not exists public.actividad_dia (
  user_id uuid not null references auth.users(id) on delete cascade,
  dia date not null default public.hoy_ar(),
  plataforma text not null default 'web' check (plataforma in ('web', 'android', 'ios')),
  primary key (user_id, dia, plataforma)
);
create index if not exists actividad_dia_dia on public.actividad_dia (dia);
alter table public.actividad_dia enable row level security;
drop policy if exists propio_ver on public.actividad_dia;
create policy propio_ver on public.actividad_dia for select to authenticated using (user_id = auth.uid());
revoke all on public.actividad_dia from anon, authenticated;
grant select on public.actividad_dia to authenticated;

create or replace function public.marcar_actividad(p_plataforma text default 'web') returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.actividad_dia (user_id, dia, plataforma) values (auth.uid(), public.hoy_ar(), case when p_plataforma in ('android', 'ios') then p_plataforma else 'web' end) on conflict do nothing;
  -- lo que tiene más de 13 meses ya no se usa en ninguna cuenta
  delete from public.actividad_dia where user_id = auth.uid() and dia < public.hoy_ar() - 400;
end $$;

-- ---------- 2. lo que se carga a mano: ingresos, gastos y datos de consolas externas ----------
-- Cada fila dice de dónde salió (fuente). El tipo de cambio queda guardado con la fila, así el pasado no cambia.
create table if not exists public.negocio_registro (
  id bigint generated always as identity primary key,
  mes date not null check (extract(day from mes) = 1),
  clave text not null check (clave in (
    'ing_suscripciones', 'ing_avisos', 'ing_otros',
    'gas_publicidad', 'gas_api', 'gas_infraestructura', 'gas_impuestos', 'gas_comisiones', 'gas_otros',
    'n_descargas', 'n_impresiones')),
  valor numeric not null check (valor >= 0 and valor < 1e13),
  moneda text check (moneda in ('ARS', 'USD', 'EUR')),
  pesos_por_unidad numeric check (pesos_por_unidad > 0),
  fuente text not null check (length(trim(fuente)) between 3 and 200),
  estado text not null default 'confirmado' check (estado in ('confirmado', 'estimado')),
  creado timestamptz not null default now(),
  actor uuid default auth.uid(),
  constraint dinero_o_cantidad check (
    (clave like 'n\_%' and moneda is null and pesos_por_unidad is null) or
    (clave not like 'n\_%' and moneda is not null and pesos_por_unidad is not null and (moneda <> 'ARS' or pesos_por_unidad = 1)))
);
create index if not exists negocio_registro_mes on public.negocio_registro (mes);
alter table public.negocio_registro enable row level security;      -- sin políticas: solo por función
revoke all on public.negocio_registro from anon, authenticated;

create table if not exists public.negocio_escenario (
  nombre text primary key check (nombre in ('base', 'guardado')),
  datos jsonb not null check (octet_length(datos::text) < 60000),
  actualizado timestamptz not null default now()
);
alter table public.negocio_escenario enable row level security;     -- sin políticas: solo por función
revoke all on public.negocio_escenario from anon, authenticated;

create or replace function public.admin_negocio_cargar(p_mes date, p_clave text, p_valor numeric, p_moneda text, p_cambio numeric, p_fuente text, p_estado text default 'confirmado') returns bigint
language plpgsql security definer set search_path = public as $$
declare i bigint; m date := date_trunc('month', p_mes)::date;
begin
  if not public.tiene_rol('admin') then raise exception 'solo admin' using errcode = '42501'; end if;
  if m > date_trunc('month', public.hoy_ar())::date then raise exception 'ese mes todavía no empezó'; end if;
  insert into public.negocio_registro (mes, clave, valor, moneda, pesos_por_unidad, fuente, estado)
    values (m, p_clave, p_valor, case when p_clave like 'n\_%' then null else p_moneda end,
            case when p_clave like 'n\_%' then null when p_moneda = 'ARS' then 1 else p_cambio end, trim(p_fuente), p_estado) returning id into i;
  insert into public.auditoria_admin (accion, objetivo, motivo) values ('negocio_cargar', p_clave || ' ' || to_char(m, 'YYYY-MM') || ' n.º ' || i, trim(p_fuente));
  return i;
end $$;

create or replace function public.admin_negocio_quitar(p_id bigint, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare r public.negocio_registro;
begin
  if not public.tiene_rol('admin') then raise exception 'solo admin' using errcode = '42501'; end if;
  if coalesce(length(trim(p_motivo)), 0) < 3 then raise exception 'falta el motivo'; end if;
  delete from public.negocio_registro where id = p_id returning * into r;
  if r.id is null then raise exception 'esa fila no existe'; end if;
  insert into public.auditoria_admin (accion, objetivo, motivo)
    values ('negocio_quitar', r.clave || ' ' || to_char(r.mes, 'YYYY-MM') || ' n.º ' || r.id || ': ' || r.valor || coalesce(' ' || r.moneda, ''), trim(p_motivo));
end $$;

create or replace function public.admin_negocio_escenario(p_nombre text, p_datos jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.tiene_rol('admin') then raise exception 'solo admin' using errcode = '42501'; end if;
  if jsonb_typeof(p_datos) <> 'object' then raise exception 'escenario no válido'; end if;
  insert into public.negocio_escenario (nombre, datos) values (p_nombre, p_datos)
    on conflict (nombre) do update set datos = excluded.datos, actualizado = now();
end $$;

-- ---------- 3. lectura del panel: solo cantidades y sumas ----------
create or replace function public.admin_negocio() returns json
language plpgsql stable security definer set search_path = public as $$
declare hoy date := public.hoy_ar(); ini date; r json;
begin
  if not public.tiene_rol('admin') then raise exception 'solo admin' using errcode = '42501'; end if;
  select min(dia) into ini from public.actividad_dia;
  with altas as (
    select id_privado u, (alta at time zone 'America/Argentina/Buenos_Aires')::date d from public.perfil_fan
  ), coh as (   -- solo cuentas creadas desde que se mide la actividad
    select a.u, a.d,
      exists (select 1 from public.actividad_dia x where x.user_id = a.u and x.dia = a.d + 7) s2,
      exists (select 1 from public.actividad_dia x where x.user_id = a.u and x.dia = a.d + 30) m2
    from altas a where ini is not null and a.d >= ini
  )
  select json_build_object(
    'generado', now(), 'hoy', hoy, 'mide_desde', ini,
    'registrados', (select count(*) from altas),
    'altas_mes', (select coalesce(json_agg(json_build_object('mes', to_char(m, 'YYYY-MM'), 'n', n) order by m), '[]'::json)
                  from (select date_trunc('month', d)::date m, count(*) n from altas where d >= date_trunc('month', hoy)::date - interval '11 months' group by 1) x),
    'activos_hoy', case when ini is null then null else (select count(distinct user_id) from public.actividad_dia where dia = hoy) end,
    'activos_mes', case when ini is null then null else (select count(distinct user_id) from public.actividad_dia where dia > hoy - 30) end,
    'plataformas', (select json_object_agg(plataforma, n) from (select plataforma, count(distinct user_id) n from public.actividad_dia where dia > hoy - 30 group by 1) x),
    'activos_dia', (select coalesce(json_agg(json_build_object('d', d::date, 'n', n) order by d), '[]'::json)
                    from (select g.d, (select count(distinct a.user_id) from public.actividad_dia a where a.dia = g.d::date) n
                          from generate_series(greatest(ini, hoy - 29), hoy, interval '1 day') g(d) where ini is not null) x),
    'retencion', json_build_object(
      'semana', (select json_build_object('n', count(*), 'vuelven', count(*) filter (where s2)) from coh where d <= hoy - 8),
      'mes',    (select json_build_object('n', count(*), 'vuelven', count(*) filter (where m2)) from coh where d <= hoy - 31)),
    'registro', (select coalesce(json_agg(json_build_object('id', id, 'mes', to_char(mes, 'YYYY-MM'), 'clave', clave, 'valor', valor, 'moneda', moneda,
                   'cambio', pesos_por_unidad, 'fuente', fuente, 'estado', estado, 'creado', creado) order by mes desc, id desc), '[]'::json)
                 from public.negocio_registro where mes >= date_trunc('month', hoy)::date - interval '11 months'),
    'suscriptores', null,      -- cobros apagados: se conecta recién cuando exista una pasarela aprobada
    'escenarios', (select coalesce(json_object_agg(nombre, json_build_object('datos', datos, 'actualizado', actualizado)), '{}'::json) from public.negocio_escenario)
  ) into r;
  return r;
end $$;

-- ---------- 4. "Borrar todos mis datos" también borra los días de actividad (resto igual que en la 019) ----------
create or replace function public.borrar_mis_datos() returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); b int; a int; p int; d int := 0; l int := 0; t int;
begin
  if u is null then raise exception 'sin sesion' using errcode = '42501'; end if;
  delete from public.banca_usuario where user_id = u; get diagnostics b = row_count;
  delete from public.analisis_usuario where user_id = u; get diagnostics a = row_count;
  delete from public.perfil_privado where user_id = u; get diagnostics p = row_count;
  if to_regclass('public.diario_usuario') is not null then delete from public.diario_usuario where user_id = u; get diagnostics d = row_count; end if;
  if to_regclass('public.lecturas_boleta') is not null then delete from public.lecturas_boleta where user_id = u; get diagnostics l = row_count; end if;
  delete from public.actividad_dia where user_id = u; get diagnostics t = row_count;
  return json_build_object('banca', b, 'analisis', a, 'perfil', p, 'diario', d, 'lecturas_boleta', l, 'actividad', t);
end $$;

-- ---------- 5. permisos ----------
revoke all on function public.hoy_ar() from public, anon;
revoke all on function public.marcar_actividad(text) from public, anon;
revoke all on function public.admin_negocio() from public, anon;
revoke all on function public.admin_negocio_cargar(date, text, numeric, text, numeric, text, text) from public, anon;
revoke all on function public.admin_negocio_quitar(bigint, text) from public, anon;
revoke all on function public.admin_negocio_escenario(text, jsonb) from public, anon;
revoke all on function public.borrar_mis_datos() from public, anon;
grant execute on function public.hoy_ar() to authenticated;
grant execute on function public.marcar_actividad(text) to authenticated;
grant execute on function public.admin_negocio() to authenticated;
grant execute on function public.admin_negocio_cargar(date, text, numeric, text, numeric, text, text) to authenticated;
grant execute on function public.admin_negocio_quitar(bigint, text) to authenticated;
grant execute on function public.admin_negocio_escenario(text, jsonb) to authenticated;
grant execute on function public.borrar_mis_datos() to authenticated;
