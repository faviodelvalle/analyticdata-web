#!/bin/bash
# Prueba A/B de permisos (RLS) en un Postgres 16 LOCAL que imita a Supabase. No toca la base de producción.
# Uso: bash pruebas/rls/ab_local.sh <carpeta con los SQL 001…019>
# Crea dos usuarios ficticios (A es admin, B es común) y comprueba que B no lee, cambia ni borra lo de A,
# que el anónimo no lee nada personal y que las funciones de administración rechazan a B.
set -u; D=${1:?carpeta de SQL}; PGB=/usr/lib/postgresql/16/bin; DIR=$(mktemp -d); PORT=5499
chown postgres "$DIR" 2>/dev/null; su postgres -c "$PGB/initdb -D $DIR -A trust >/dev/null" && su postgres -c "$PGB/pg_ctl -D $DIR -o '-p $PORT -k /tmp' -l $DIR/log start >/dev/null"
P="psql -h /tmp -p $PORT -U postgres -qAt"; $P -c "create database sb"; P="$P -d sb"
$P -f "$(dirname "$0")/supabase_simulado.sql" >/dev/null 2>&1
for f in 001 003 004 005 007 009 012 017 019; do g=$(ls "$D"/${f}_*.sql 2>/dev/null | head -1); [ -n "$g" ] && $P -f "$g" >/dev/null 2>&1; done
A=aaaaaaaa-0000-0000-0000-000000000001; B=bbbbbbbb-0000-0000-0000-000000000002
$P -c "insert into auth.users(id,email) values ('$A','a@ejemplo.com'),('$B','b@ejemplo.com'); insert into rol_usuario(user_id,rol) values ('$A','admin');"
q(){ $P -c "set role authenticated; set request.jwt.claim.sub='$1'; $2" 2>&1 | grep -v '^SET$' | tail -1; }
qa(){ $P -c "set role anon; $1" 2>&1 | tail -1; }
OK=0; F=0; t(){ if [[ "$2" =~ $3 ]]; then OK=$((OK+1)); echo "OK    $1"; else F=$((F+1)); echo "FALLA $1 · $2"; fi; }
for T in banca_usuario diario_usuario analisis_usuario; do
  q $A "insert into $T(user_id,datos) values ('$A','{\"privado\":1}')" >/dev/null
  t "$T: B no lee lo de A" "$(q $B "select count(*) from $T where user_id='$A'")" '^0$'
  t "$T: B no cambia lo de A" "$(q $B "with u as (update $T set datos='{}' where user_id='$A' returning 1) select count(*) from u")" '^0$'
  t "$T: B no borra lo de A" "$(q $B "with u as (delete from $T where user_id='$A' returning 1) select count(*) from u")" '^0$'
  q $B "insert into $T(user_id,datos) values ('$A','{\"pisado\":1}') on conflict do nothing" >/dev/null
  t "$T: B no escribe a nombre de A" "$(q $A "select datos::text from $T where user_id='$A'")" 'privado'
  t "$T: el anónimo no lee" "$(qa "select count(*) from $T")" 'permission denied'
  t "$T: el admin no lee lo de B" "$(q $A "select count(*) from $T where user_id='$B'")" '^0$'
done
t "correo: B no lee el de A" "$(q $B "select count(*) from identidad_privada where id_privado='$A'")" '^0$'
t "correo: el admin no lee el de B" "$(q $A "select count(*) from identidad_privada where id_privado='$B'")" '^0$'
t "roles: B no se asigna admin" "$(q $B "insert into rol_usuario(user_id,rol) values ('$B','admin')")" 'row-level security|permission denied'
t "roles: B no reclama admin si ya hay uno" "$(q $B "select admin_reclamar_inicial()")" '^f$'
for fn in "admin_resumen()" "admin_usuarios()" "admin_auditoria()" "admin_portal_resumen()" "admin_juego()" "mis_permisos()"; do t "admin: B no usa $fn" "$(q $B "select $fn")" 'ERROR|CONTEXT|permission'; done
t "admin: el listado de usuarios no trae correos" "$(q $A "select string_agg(column_name,',') from information_schema.columns where table_name='admin_usuarios'")$( $P -c "select pg_get_function_result('public.admin_usuarios(text,integer)'::regprocedure)")" '^[^@]*$'
t "borrar mis datos: B borra solo lo suyo" "$(q $B "select borrar_mis_datos()")$(q $A "select count(*) from diario_usuario where user_id='$A'")" '1$'
t "borrar mis datos: el anónimo no puede" "$(qa "select borrar_mis_datos()")" 'permission denied'
su postgres -c "$PGB/pg_ctl -D $DIR stop >/dev/null"; rm -rf "$DIR"
echo; echo "$OK/$((OK+F)) controles OK"; [ $F -eq 0 ]
