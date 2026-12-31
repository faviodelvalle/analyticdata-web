#!/bin/bash
# Permisos y cuentas del SQL 020 (panel comercial) en un Postgres 16 LOCAL que imita a Supabase. No toca producción.
# Uso: bash pruebas/rls/negocio_local.sh <carpeta con los SQL 001…020>
set -u; D=${1:?carpeta de SQL}; PGB=/usr/lib/postgresql/16/bin; DIR=$(mktemp -d); PORT=5498
chown postgres "$DIR"; su postgres -c "$PGB/initdb -D $DIR -A trust >/dev/null" && su postgres -c "$PGB/pg_ctl -D $DIR -o '-p $PORT -k /tmp' -l $DIR/log start >/dev/null"
P="psql -h /tmp -p $PORT -U postgres -qAt"; $P -c "create database sb"; P="$P -d sb"
$P -f "$(dirname "$0")/supabase_simulado.sql" >/dev/null 2>&1; $P -c "alter table auth.users add column if not exists last_sign_in_at timestamptz"
for f in 001 003 004 005 007 009 012 017 019; do g=$(ls "$D"/${f}_*.sql 2>/dev/null | head -1); [ -n "$g" ] && $P -f "$g" >/dev/null 2>&1; done
OK=0; F=0; t(){ if [[ "$2" =~ $3 ]]; then OK=$((OK+1)); echo "OK    $1"; else F=$((F+1)); echo "FALLA $1 · $2"; fi; }
t "el SQL 020 corre sin errores" "[$($P -v ON_ERROR_STOP=1 -f "$D"/020_*.sql 2>&1 | grep -i error)]" '^\[\]$'
t "se puede correr dos veces" "[$($P -v ON_ERROR_STOP=1 -f "$D"/020_*.sql 2>&1 | grep -i error)]" '^\[\]$'
A=aaaaaaaa-0000-0000-0000-000000000001; B=bbbbbbbb-0000-0000-0000-000000000002; C=cccccccc-0000-0000-0000-000000000003; E=eeeeeeee-0000-0000-0000-000000000004
$P -c "insert into auth.users(id,email) values ('$A','a@ejemplo.com'),('$B','b@ejemplo.com'),('$C','c@ejemplo.com'),('$E','e@ejemplo.com'); insert into rol_usuario(user_id,rol) values ('$A','admin'),('$E','editor');"
q(){ local r; r=$($P -c "set role authenticated; set request.jwt.claim.sub='$1'; $2" 2>&1 | grep -v '^SET$'); grep -m1 ERROR <<<"$r" || tail -1 <<<"$r"; }
qa(){ $P -c "set role anon; $1" 2>&1 | grep -v '^CONTEXT' | tail -1; }
t "sin actividad: activos y retención son nulos, no cero" "$(q $A "select (admin_negocio()->>'activos_hoy') is null and (admin_negocio()->>'activos_mes') is null and (admin_negocio()->>'mide_desde') is null")" '^t$'
for fn in "admin_negocio()" "admin_negocio_cargar(current_date,'gas_api',1,'ARS',1,'prueba')" "admin_negocio_quitar(1,'prueba')" "admin_negocio_escenario('base','{}')"; do
  t "usuario común: $fn rechazada" "$(q $B "select $fn")" 'solo admin'; t "editor: $fn rechazada" "$(q $E "select $fn")" 'solo admin'; t "anónimo: $fn rechazada" "$(qa "select $fn")" 'permission denied'; done
for T in negocio_registro negocio_escenario; do t "$T: ni el admin lo lee directo, solo por función" "$(q $A "select count(*) from $T")" 'permission denied'; t "$T: anónimo" "$(qa "select count(*) from $T")" 'permission denied'; done
t "el usuario marca su día" "$(q $B "select marcar_actividad(); select marcar_actividad(); select count(*) from actividad_dia")" '^1$'
t "otro usuario no ve ese día" "$(q $C "select count(*) from actividad_dia")" '^0$'
t "nadie escribe un día a mano" "$(q $B "insert into actividad_dia(user_id,dia) values ('$B','2020-01-01')")" 'permission denied'
t "anónimo no marca" "$(qa "select marcar_actividad()")" 'permission denied'
# B y C se crearon hace 40 días; B volvió a la semana y al mes, C no volvió
$P -c "update perfil_fan set alta=now()-interval '40 days' where id_privado in ('$B','$C'); insert into actividad_dia select '$B', hoy_ar()-x from unnest(array[40,33,10]) x; insert into actividad_dia values ('$C',hoy_ar()-40)"
t "activos hoy = 1 y activos en 30 días = 1" "$(q $A "select (admin_negocio()->>'activos_hoy')||'/'||(admin_negocio()->>'activos_mes')")" '^1/1$'
t "retención a la semana y al mes = 1 de 2" "$(q $A "select admin_negocio()->'retencion'->'semana'->>'vuelven'||'/'||(admin_negocio()->'retencion'->'semana'->>'n')||' '||(admin_negocio()->'retencion'->'mes'->>'vuelven')||'/'||(admin_negocio()->'retencion'->'mes'->>'n')")" '^1/2 1/2$'
t "carga un gasto en dólares" "$(q $A "select admin_negocio_cargar(hoy_ar(),'gas_api',10,'USD',1000,'factura de prueba')")" '^[0-9]+$'
t "una cantidad va sin moneda" "$(q $A "select admin_negocio_cargar(hoy_ar(),'n_descargas',5,'USD',9,'consola')")" '^[0-9]+$'
t "una persona en web y Android cuenta una sola vez" "$(q $C "select marcar_actividad('android'); select marcar_actividad('otra'); set request.jwt.claim.sub='$A'; select (admin_negocio()->>'activos_hoy')||' '||(admin_negocio()->'plataformas'->>'android')||' '||(admin_negocio()->'plataformas'->>'web')")" '^2 1 2$'
t "marca un gasto como estimado" "$(q $A "select admin_negocio_cargar(hoy_ar(),'gas_otros',10,'ARS',1,'cálculo propio','estimado'); select admin_negocio()->'registro'->0->>'estado'")" '^estimado$'
t "rechaza negativo" "$(q $A "select admin_negocio_cargar(hoy_ar(),'gas_api',-1,'ARS',1,'xxx')")" 'violates check|DETAIL'
t "rechaza sin fuente" "$(q $A "select admin_negocio_cargar(hoy_ar(),'gas_api',1,'ARS',1,'')")" 'violates check|DETAIL'
t "rechaza dólares sin cambio" "$(q $A "select admin_negocio_cargar(hoy_ar(),'gas_api',1,'USD',null,'factura')")" 'violates check|DETAIL'
t "rechaza un mes futuro" "$(q $A "select admin_negocio_cargar(hoy_ar()+40,'gas_api',1,'ARS',1,'factura')")" 'todavía no empezó'
t "el panel devuelve lo cargado" "$(q $A "select json_array_length(admin_negocio()->'registro')")" '^3$'
t "no devuelve correos ni ids de personas" "$(q $A "select admin_negocio()::text ~ '@|aaaaaaaa|bbbbbbbb|FAN #'")" '^f$'
t "guarda y lee el escenario" "$(q $A "select admin_negocio_escenario('guardado','{\"iva\":21}'); select admin_negocio()->'escenarios'->'guardado'->'datos'->>'iva'")" '^21$'
t "quita con motivo y queda en la auditoría" "$(q $A "select admin_negocio_quitar(1,'error de carga'); select count(*) from auditoria_admin where accion like 'negocio%'")" '^4$'
t "borrar mis datos también borra los días" "$(q $B "select borrar_mis_datos(); select count(*) from actividad_dia")" '^0$'
su postgres -c "$PGB/pg_ctl -D $DIR stop -m fast >/dev/null"; rm -rf "$DIR"; echo; echo "$OK/$((OK+F)) controles OK"; [ $F -eq 0 ]
