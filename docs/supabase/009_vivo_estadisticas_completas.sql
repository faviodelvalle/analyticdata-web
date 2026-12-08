-- 009 · EN VIVO: TODAS LAS ESTADÍSTICAS Y TODOS LOS EVENTOS POR PARTIDO (FAVIO 8-dic-2026 12:24 ART)
-- Suma dos columnas a vivo_af. Se puede correr más de una vez sin romper nada.
alter table public.vivo_af add column if not exists stats jsonb;   -- [[tipo, local, visitante], ...] todo lo que da API-Football
alter table public.vivo_af add column if not exists ev jsonb;      -- [[min, extra, equipo, tipo, detalle, jugador, asistencia], ...]
