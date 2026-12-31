#!/bin/bash
# Permisos por plan del SQL 016 (Free, Plus, Pro, API) en un Postgres 16 LOCAL que imita a Supabase. No toca producción.
# Uso: bash pruebas/rls/planes_local.sh <carpeta con los SQL 001…020>
set -u; D=${1:?carpeta de SQL}; R=$(cd "$(dirname "$0")/../.." && pwd); PGB=/usr/lib/postgresql/16/bin; DIR=$(mktemp -d); PORT=5497
chown postgres "$DIR"; su postgres -c "$PGB/initdb -D $DIR -A trust >/dev/null" && su postgres -c "$PGB/pg_ctl -D $DIR -o '-p $PORT -k /tmp' -l $DIR/log start >/dev/null"
P="psql -h /tmp -p $PORT -U postgres -qAt"; $P -c "create database sb"; P="$P -d sb"
$P -f "$R/pruebas/rls/supabase_simulado.sql" >/dev/null 2>&1; $P -c "alter table auth.users add column if not exists last_sign_in_at timestamptz"
for f in 001 003 004 005 007 009 012 017 019; do g=$(ls "$D"/${f}_*.sql 2>/dev/null | head -1); [ -n "$g" ] && $P -f "$g" >/dev/null 2>&1; done
$P -c "create schema if not exists privado"      # en la base real lo crea la 013
OK=0; F=0; t(){ if [[ "$2" =~ $3 ]]; then OK=$((OK+1)); echo "OK    $1"; else F=$((F+1)); echo "FALLA $1 · $2"; fi; }
S="$R/docs/supabase/016_planes_permisos_BORRADOR.sql"
t "el SQL 016 corre sin errores" "[$($P -v ON_ERROR_STOP=1 -f "$S" 2>&1 | grep -i error)]" '^\[\]$'
t "se puede correr dos veces" "[$($P -v ON_ERROR_STOP=1 -f "$S" 2>&1 | grep -i error)]" '^\[\]$'
A=aaaaaaaa-0000-0000-0000-000000000001; L=bbbbbbbb-0000-0000-0000-000000000002; O=cccccccc-0000-0000-0000-000000000003; I=dddddddd-0000-0000-0000-000000000004; G=eeeeeeee-0000-0000-0000-000000000005
$P -c "insert into auth.users(id,email) values ('$A','a@ejemplo.com'),('$L','l@ejemplo.com'),('$O','o@ejemplo.com'),('$I','i@ejemplo.com'),('$G','g@ejemplo.com'); insert into rol_usuario(user_id,rol) values ('$A','admin');
 insert into suscripcion(id_privado,plan,estado,pagado_hasta) values ('$L','plus','active',now()+interval '9 days'),('$O','pro','active',now()+interval '9 days'),('$I','api','active',now()+interval '9 days');"
q(){ local r; r=$($P -c "set role authenticated; set request.jwt.claim.sub='$1'; $2" 2>&1 | grep -v '^SET$'); grep -m1 ERROR <<<"$r" || tail -1 <<<"$r"; }
qa(){ $P -c "set role anon; $1" 2>&1 | grep -v '^CONTEXT' | tail -1; }
V="select concat_ws(' ',puede('marcador'),puede('monitor'),puede('comparador'),puede('api_indicadores'))"
t "todos los precios pagos están sin definir y en borrador" "$($P -c "select count(*) filter (where monto_menor is not null or estado<>'borrador')||' '||count(*) from plan_catalogo where codigo<>'free'")" '^0 81$'
t "cobros apagados: con suscripción cargada tampoco se abre nada" "$(q $O "$V")" '^t f f f$'
t "ni el admin enciende los cobros" "$(q $A "update interruptor set encendido=true where clave='cobros'")" 'cobros_apagados'
t "el público no ve precios en borrador ni descuentos" "$(qa "select (select count(*) from plan_catalogo)||' '||(select count(*) from plan_descuento)")" '^0 0$|permission denied'
t "el admin sí ve los borradores" "$(q $A "select count(*)>0 from plan_catalogo")" '^t$'
t "un usuario no cambia descuentos" "$(q $G "update plan_descuento set porcentaje=99; reset role; select count(*) from plan_descuento where porcentaje is not null")" '^0$|permission denied'
# solo en esta base de prueba se saca la traba para comprobar qué abriría cada plan
$P -c "alter table interruptor drop constraint cobros_apagados; update interruptor set encendido=true where clave='cobros'"
t "Free: solo lo básico" "$(q $G "$V")" '^t f f f$'
t "Plus: En vivo sí, comparador no" "$(q $L "$V")" '^t t f f$'
t "Pro: todo lo de la web, sin la API" "$(q $O "$V")" '^t t t f$'
t "API: indicadores sí, web Pro no" "$(q $I "$V")" '^t f f t$'
t "admin sin suscripción: Free" "$(q $A "$V")" '^t f f f$'
$P -c "update suscripcion set pagado_hasta=now()-interval '1 day' where id_privado='$O'"
t "vencida: vuelve a Free" "$(q $O "$V")" '^t f f f$'
q $A "select beta_otorgar('$G','prueba')" >/dev/null
t "beta: Pro completo, sin la API" "$(q $G "$V")" '^t t t f$'
su postgres -c "$PGB/pg_ctl -D $DIR stop -m fast >/dev/null"; rm -rf "$DIR"; echo; echo "$OK/$((OK+F)) controles OK"; [ $F -eq 0 ]
