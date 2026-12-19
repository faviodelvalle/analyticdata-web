-- 015 · ids de los equipos en vivo_af para mostrar los escudos de TODOS los partidos en vivo (19-dic-2026).
-- Seguro de correr más de una vez. La función vivo-apif funciona igual con o sin esta columna.
alter table public.vivo_af add column if not exists eq jsonb;
