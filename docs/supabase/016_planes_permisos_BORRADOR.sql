-- =====================================================================================
-- AnalyticData · Supabase · 016 planes y permisos (V8 CH-054/CH-055) · BORRADOR · 19-dic-2026
-- NO EJECUTAR TODAVÍA: primero se prueba en un proyecto de staging. Producción solo con OK escrito de FAVIO.
-- Es aditivo: no borra ni reescribe tablas. Reusa las que ya existen (rol_usuario, suscripcion, auditoria_admin)
-- y solo les agrega columnas. Ninguna clave ni contraseña va en este archivo.
-- Nombres visibles: free = AD Gratis, plus = AD Plus, pro = AD Pro, api = AD API para empresas (31-dic-2026). Precios sin definir: null.
-- Regla central: los permisos se deciden en el servidor (función puede()), nunca en el JavaScript del navegador.
-- Durante la beta toda persona con cuenta tiene las funciones Pro, sin tarjeta y sin vencimiento comercial.
-- Los cobros quedan APAGADOS por una restricción de la base: encenderlos exige una migración nueva y aprobada.
-- =====================================================================================

-- ---------- 1. catálogo de planes en borrador (precio por mercado, nunca conversión automática de moneda) ----------
create table if not exists public.plan_catalogo (
  id bigint generated always as identity primary key,
  version int not null,
  codigo text not null check (codigo in ('free', 'plus', 'pro', 'api')),
  mercado text not null,                                 -- GLOBAL, AR, BR, PY, US...: lo elige un admin, no la IP ni el idioma
  moneda char(3) not null check (moneda ~ '^[A-Z]{3}$'),  -- ISO 4217
  monto_menor bigint check (monto_menor is null or monto_menor >= 0),  -- en unidades menores; null = precio por definir
  meses int not null check (meses in (1, 3, 6, 12)),
  estado text not null default 'borrador' check (estado in ('borrador', 'aprobado', 'retirado')),
  valido_desde timestamptz, valido_hasta timestamptz,
  creado_en timestamptz not null default now(),
  unique (version, codigo, mercado, moneda, meses)
);
-- un precio aprobado no se cambia: los cambios son una versión nueva
create or replace function public.plan_catalogo_inmutable() returns trigger
language plpgsql as $$
begin
  if old.estado = 'aprobado' and (new.monto_menor is distinct from old.monto_menor or new.moneda <> old.moneda or new.meses <> old.meses) then
    raise exception 'Un precio aprobado no se edita: cree una versión nueva';
  end if;
  return new;
end $$;
drop trigger if exists plan_catalogo_inmutable on public.plan_catalogo;
create trigger plan_catalogo_inmutable before update on public.plan_catalogo for each row execute function public.plan_catalogo_inmutable();
alter table public.plan_catalogo enable row level security;
drop policy if exists ver_aprobado on public.plan_catalogo;
create policy ver_aprobado on public.plan_catalogo for select to anon, authenticated using (estado = 'aprobado' or public.tiene_rol('admin'));
drop policy if exists admin_borrador on public.plan_catalogo;
create policy admin_borrador on public.plan_catalogo for insert to authenticated with check (public.tiene_rol('admin') and estado = 'borrador');
drop policy if exists admin_edita on public.plan_catalogo;
create policy admin_edita on public.plan_catalogo for update to authenticated using (public.tiene_rol('admin')) with check (public.tiene_rol('admin') and estado in ('borrador', 'retirado'));
-- aprobar un precio (estado 'aprobado') no se hace desde la web: es una decisión del director, por migración.

insert into public.plan_catalogo (version, codigo, mercado, moneda, monto_menor, meses, estado) values (1, 'free', 'GLOBAL', 'USD', 0, 1, 'borrador') on conflict do nothing;
insert into public.plan_catalogo (version, codigo, mercado, moneda, monto_menor, meses, estado)
  select 1, p, m.mercado, m.moneda, null, d, 'borrador'
  from unnest(array['plus', 'pro']) p, unnest(array[1, 3, 6, 12]) d,
    (values ('GLOBAL', 'USD'), ('AR', 'ARS'), ('BR', 'BRL'), ('PY', 'PYG'), ('MX', 'MXN'), ('UY', 'UYU'), ('CL', 'CLP'), ('CO', 'COP'), ('PE', 'PEN'), ('ES', 'EUR')) m(mercado, moneda)
on conflict do nothing;
insert into public.plan_catalogo (version, codigo, mercado, moneda, monto_menor, meses, estado) values (1, 'api', 'GLOBAL', 'USD', null, 1, 'borrador') on conflict do nothing;

-- descuento por duración, para calcular el precio de un plazo que no tiene uno propio. null = sin definir. Solo lo ve y lo cambia un admin.
create table if not exists public.plan_descuento (
  meses int primary key check (meses in (3, 6, 12)),
  porcentaje numeric check (porcentaje is null or (porcentaje >= 0 and porcentaje < 100)),
  cambiado_en timestamptz not null default now()
);
insert into public.plan_descuento (meses) values (3), (6), (12) on conflict do nothing;
alter table public.plan_descuento enable row level security;
drop policy if exists admin_ve on public.plan_descuento;
create policy admin_ve on public.plan_descuento for select to authenticated using (public.tiene_rol('admin'));
drop policy if exists admin_cambia on public.plan_descuento;
create policy admin_cambia on public.plan_descuento for update to authenticated using (public.tiene_rol('admin')) with check (public.tiene_rol('admin'));

-- ---------- 2. capacidades por función y qué plan las incluye ----------
create table if not exists public.capacidad (
  codigo text primary key,
  descripcion text not null,
  privada boolean not null default false     -- true: datos propios de la persona (necesita cuenta)
);
insert into public.capacidad (codigo, descripcion, privada) values
  ('marcador', 'Marcador y datos básicos', false), ('transparencia', 'Registro público y fuentes', false),
  ('lectura', 'Lectura AD automática', false), ('favoritos', 'Favoritos propios', true),
  ('monitor', 'Monitor en vivo completo', false), ('filtros_guardados', 'Varios filtros guardados', true),
  ('alertas', 'Alertas personalizadas', true), ('historial_profundo', 'Historial y comparadores avanzados', false),
  ('comparador', 'Comparador avanzado', false), ('sin_avisos', 'Sin anuncios', false),
  ('api_indicadores', 'Indicadores propios por API', true)
on conflict (codigo) do nothing;
create table if not exists public.plan_capacidad (
  codigo_plan text not null check (codigo_plan in ('free', 'plus', 'pro', 'api')),
  capacidad text not null references public.capacidad(codigo),
  primary key (codigo_plan, capacidad)
);
insert into public.plan_capacidad (codigo_plan, capacidad) values
  ('free', 'marcador'), ('free', 'transparencia'), ('free', 'lectura'), ('free', 'favoritos'),
  ('plus', 'marcador'), ('plus', 'transparencia'), ('plus', 'lectura'), ('plus', 'favoritos'), ('plus', 'monitor'), ('plus', 'alertas'), ('plus', 'sin_avisos'),
  ('api', 'api_indicadores'),
  ('pro', 'marcador'), ('pro', 'transparencia'), ('pro', 'lectura'), ('pro', 'favoritos'), ('pro', 'monitor'),
  ('pro', 'filtros_guardados'), ('pro', 'alertas'), ('pro', 'historial_profundo'), ('pro', 'comparador'), ('pro', 'sin_avisos')
on conflict do nothing;
alter table public.capacidad enable row level security;
alter table public.plan_capacidad enable row level security;
drop policy if exists leer on public.capacidad;
create policy leer on public.capacidad for select to anon, authenticated using (true);
drop policy if exists leer on public.plan_capacidad;
create policy leer on public.plan_capacidad for select to anon, authenticated using (true);

-- ---------- 3. interruptores (flags) y beta ----------
create table if not exists public.interruptor (
  clave text primary key,
  encendido boolean not null default false,
  cambiado_en timestamptz not null default now(),
  -- los cobros y la publicidad no se pueden encender desde ningún panel: hace falta una migración nueva aprobada por el director
  constraint cobros_apagados check (clave not in ('cobros', 'publicidad') or encendido = false)
);
insert into public.interruptor (clave, encendido) values ('beta', true), ('cobros', false), ('publicidad', false), ('planes_visibles', true)
on conflict (clave) do nothing;
alter table public.interruptor enable row level security;
drop policy if exists leer on public.interruptor;
create policy leer on public.interruptor for select to anon, authenticated using (true);
drop policy if exists admin_cambia on public.interruptor;
create policy admin_cambia on public.interruptor for update to authenticated using (public.tiene_rol('admin')) with check (public.tiene_rol('admin'));

create table if not exists public.acceso_beta (
  user_id uuid primary key references auth.users(id) on delete cascade,
  otorgado_por uuid,
  otorgado_en timestamptz not null default now(),
  revocado_en timestamptz
);
alter table public.acceso_beta enable row level security;
drop policy if exists propio on public.acceso_beta;
create policy propio on public.acceso_beta for select to authenticated using (user_id = auth.uid() or public.tiene_rol('admin'));
-- altas y bajas de beta solo por función de servidor auditada (sin policy de insert/update para authenticated)

-- ---------- 4. suscripción existente: columnas para el futuro (no se usan mientras los cobros estén apagados) ----------
alter table public.suscripcion add column if not exists version_precio bigint references public.plan_catalogo(id);
alter table public.suscripcion add column if not exists pagado_hasta timestamptz;
alter table public.suscripcion add column if not exists proveedor text;
alter table public.suscripcion add column if not exists id_externo text;
create unique index if not exists suscripcion_externo_unico on public.suscripcion (proveedor, id_externo) where id_externo is not null;
-- estados futuros válidos: none, pending, active, cancel_at_period_end, past_due, paused, expired, refunded (otro = Free)

-- bandeja de avisos de pasarelas futuras: deduplicada, sin datos de tarjeta. Nadie la puede leer desde la web.
create table if not exists privado.cobro_bandeja (
  proveedor text not null, id_evento text not null, huella text not null,
  firma_ok boolean not null default false, recibido_en timestamptz not null default now(),
  estado text not null default 'recibido', primary key (proveedor, id_evento)
);

-- ---------- 5. la decisión: puede(capacidad) en el servidor ----------
-- orden: interruptor de la función → cuenta para lo privado → beta → plan pagado vigente (solo si los cobros estuvieran encendidos).
-- Cada suscripción da solo lo de su plan (Plus no abre lo de Pro). Ser admin NO da Pro. Un estado o un plan desconocido da Free. Lo que no se conoce se niega.
create or replace function public.puede(cap text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare c record; beta_on boolean; cobros_on boolean; uid uuid := auth.uid();
begin
  select * into c from public.capacidad where codigo = cap;
  if not found then return false; end if;
  if c.privada and uid is null then return false; end if;
  if exists (select 1 from public.plan_capacidad where codigo_plan = 'free' and capacidad = cap) then return true; end if;
  if uid is null then return false; end if;
  select encendido into beta_on from public.interruptor where clave = 'beta';
  if coalesce(beta_on, false) and exists (select 1 from public.acceso_beta where user_id = uid and revocado_en is null)
     and exists (select 1 from public.plan_capacidad where codigo_plan = 'pro' and capacidad = cap) then return true; end if;   -- la beta da Pro, no la API
  select encendido into cobros_on from public.interruptor where clave = 'cobros';
  if not coalesce(cobros_on, false) then return false; end if;
  return exists (select 1 from public.suscripcion s join public.plan_capacidad k on k.codigo_plan = s.plan and k.capacidad = cap where s.id_privado = uid and s.estado in ('active', 'cancel_at_period_end')
                 and s.pagado_hasta > now());
end $$;
revoke all on function public.puede(text) from public;
grant execute on function public.puede(text) to anon, authenticated;

-- alta en beta de quien ya tiene cuenta (la usa un admin; queda en la auditoría encadenada)
create or replace function public.beta_otorgar(destino uuid, motivo text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.tiene_rol('admin') then raise exception 'Solo un admin'; end if;
  insert into public.acceso_beta (user_id, otorgado_por) values (destino, auth.uid())
    on conflict (user_id) do update set revocado_en = null, otorgado_por = auth.uid(), otorgado_en = now();
  insert into public.auditoria_admin (accion, objetivo, motivo) values ('beta_otorgar', destino::text, coalesce(motivo, 'sin motivo'));
end $$;
revoke all on function public.beta_otorgar(uuid, text) from public, anon;
grant execute on function public.beta_otorgar(uuid, text) to authenticated;

-- Para volver atrás sin perder datos: update public.interruptor set encendido = false where clave = 'planes_visibles';
-- Nunca DROP de datos existentes.
