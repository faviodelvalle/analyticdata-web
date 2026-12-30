-- 019 · V18 tarea 2 (30-dic-2026): "Borrar todos mis datos" también borra el diario de análisis y las lecturas de boletas.
-- Antes borrar_mis_datos() (SQL 012) borraba banca, análisis y perfil, pero no diario_usuario (SQL 017) ni lecturas_boleta (SQL 007).
-- Es aditivo: reemplaza solo esa función, no toca tablas ni datos de nadie hasta que el propio usuario la llama.
-- Además quita a los visitantes sin sesión (anon) los permisos de escritura que no usan en las tablas de pronósticos y destacados
-- (hoy los frena un disparador; así quedan cerrados también por permiso).

create or replace function public.borrar_mis_datos() returns json
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); b int; a int; p int; d int := 0; l int := 0;
begin
  if u is null then raise exception 'sin sesion' using errcode = '42501'; end if;
  delete from public.banca_usuario where user_id = u; get diagnostics b = row_count;
  delete from public.analisis_usuario where user_id = u; get diagnostics a = row_count;
  delete from public.perfil_privado where user_id = u; get diagnostics p = row_count;
  if to_regclass('public.diario_usuario') is not null then delete from public.diario_usuario where user_id = u; get diagnostics d = row_count; end if;
  if to_regclass('public.lecturas_boleta') is not null then delete from public.lecturas_boleta where user_id = u; get diagnostics l = row_count; end if;
  return json_build_object('banca', b, 'analisis', a, 'perfil', p, 'diario', d, 'lecturas_boleta', l);
end $$;
revoke all on function public.borrar_mis_datos() from public, anon;
grant execute on function public.borrar_mis_datos() to authenticated;

revoke insert, update, delete, truncate on public.pronostico from anon;
revoke insert, update, delete, truncate on public.destacado from anon;
