// vivo-apif · función de Supabase (Deno). La llama el reloj cada 1 minuto (SQL 008; FAVIO 8-dic: "¿puede ser cada 1 minuto?").
// Partidos en juego de las ligas principales con API-Football Pro (pedido de FAVIO del 8-dic-2026):
// minuto, marcador, rojas, remates, xG, córners, posesión y eventos -> tabla pública "vivo_af".
//
// Cupo (plan Pro: 7.500 por día). Demo (FAVIO 8-dic): solo ligas principales y tope propio de 1.000 por día.
// - Agenda del día: 1 consulta por hora.
// - Si ningún partido prioritario está por empezar o en juego: 0 consultas.
// - Con partidos en juego: 1 consulta (todos los en vivo, con eventos) + estadísticas completas: todos los de Champions y Europa cada 2 minutos, hasta 3 de las 5 grandes cada 4 minutos
//   destacados (Champions y Europa League primero, después las 5 grandes) cada 4 minutos + 1 consulta para cerrar los que terminaron.
// - Corte automático: tope propio del día (TOPE_DIA = 3.000), o si a la cuenta le quedan menos de 1.500 (12-dic, FAVIO: tope total 6.000 por día).
// Secreto que carga FAVIO en Supabase: API_FOOTBALL_KEY. La clave nunca sale a la web.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const BASE = "https://v3.football.api-sports.io";
const ZONA = "America/Argentina/Buenos_Aires";
// mismas ligas que build/api_football_ligas.py; nivel 1-2 = destacadas (reciben estadísticas)
const NIVEL: Record<number, number> = {   // demo (FAVIO 8-dic): Champions, Europa, 5 grandes, sus copas, Argentina y Brasil; 9-dic: + Copa Intercontinental (1168) y Mundial de Clubes (15) de la FIFA
  2: 1, 3: 1, 848: 1, 1168: 1, 15: 1, 39: 2, 140: 2, 135: 2, 78: 2, 61: 2, 45: 3, 48: 3, 143: 3, 137: 3, 81: 3, 66: 3, 128: 4, 130: 4, 71: 4, 73: 4,
  // FAVIO 12-dic: top 20 ligas del mundo (nivel 5) y, de segundas divisiones, solo la Championship (nivel 6)
  88: 5, 94: 5, 144: 5, 203: 5, 179: 5, 218: 5, 207: 5, 119: 5, 197: 5, 262: 5, 253: 5, 307: 5, 239: 5, 40: 6,
};
const EN_JUEGO = new Set(["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT", "SUSP"]);
const TERMINADO = new Set(["FT", "AET", "PEN", "PST", "CANC", "ABD", "AWD", "WO"]);
// Destacados elegidos para estadísticas cada 4 minutos (FAVIO 8-dic). Si no juegan, se toman los de mayor nivel.
const DESTACADOS = new Set([1635626, 1635618, 1635633, 1635610, 1635687, 1635650]);
// FAVIO 8-dic 12:24: "todas las estadísticas por partido". Champions y Europa: estadísticas completas de TODOS los partidos en juego cada 2 minutos;
// 5 grandes: todos los partidos cada 4 minutos (6 o 10 si el día viene cargado); copas nacionales, Argentina y Brasil cada 6 (9-dic). Tope propio 1.000 por día (+ 550 del servidor de datos = 1.550, 21 % del plan).
// Cuotas en vivo (FAVIO 8-dic 16:09 ART, aprobado): /odds/live de API-Football por liga, cada 2 min (Champions/Europa) o 3 min (5 grandes).
// Estimado: 1 consulta por liga en juego cada 2-3 minutos, unas 60 por noche de Champions, hasta ~250 un sábado cargado. Tope propio sube a 1.200.
// FAVIO 12-dic: tope total 6.000 por día = 2.500 de los scripts + 3.000 de esta función; la reserva de 1.500 deja libre el resto del plan (7.500).
const TOPE_DIA = 3000, RESERVA_CUENTA = 1500, MAX_STATS_LIGA = 12, MAX_STATS_RESTO = 20, CUOTAS_RESTO = 5, CADA_COPA = 2, CADA_LIGA = 4, CUOTAS_COPA = 2, CUOTAS_LIGA = 3, CADA_HT = 8;
const FUENTE = "API-Football v3 (plan Pro)";
// 19-dic: estadísticas en lotes de 20 partidos por consulta (true). false = vuelve al modo anterior (1 consulta por partido).
const LOTES = true;
// 19-dic (FAVIO: "ser como la referencia L1"): guardar TODOS los partidos en vivo del mundo (marcador, minuto y eventos salen de la
// misma consulta /fixtures?live=all, 0 consultas extra). Estadísticas en lotes para los que el proveedor cubre; a los que no
// tienen cobertura se los vuelve a mirar cada SIN_COB minutos. Cuotas en vivo solo para las ligas de NIVEL (no cambia).
const TODAS = true, SIN_COB = 10;
// Retención (19-dic): con todas las ligas, vivo_af_hist crece ~10 MB por día. La rutina de 3 h ya copia los partidos
// terminados a crudo/apifootball/hist/, así que una vez por hora se borran las fotos de más de HIST_DIAS días.
const HIST_DIAS = 14;

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
const diaAR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);

// Seguridad (FAVIO 9-dic-2026): solo el reloj de Supabase puede dispararla. pg_cron manda el encabezado "x-reloj" con la
// contraseña guardada en la bóveda (SQL 013) y la base la comprueba con reloj_ok(). Si el SQL 013 todavía no se corrió,
// la función sigue funcionando como antes para no cortar el en vivo.
async function puedeEntrar(req: Request, sb: any): Promise<boolean> {
  const { data, error } = await sb.rpc("reloj_ok", { s: req.headers.get("x-reloj") ?? "" });
  if (error) return error.code === "PGRST202";
  return data === true;
}

Deno.serve(async (req: Request) => {
  const key = Deno.env.get("API_FOOTBALL_KEY");
  if (!key) return json({ ok: false, error: "falta el secreto API_FOOTBALL_KEY" }, 500);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  if (!(await puedeEntrar(req, sb))) return new Response(JSON.stringify({ ok: false, error: "no autorizado" }), { status: 401, headers: { "Content-Type": "application/json" } });
  const kDia = "uso:" + diaAR();
  const { data: uso } = await sb.from("af_control").select("n").eq("k", kDia).maybeSingle();
  let usadas = uso?.n ?? 0, quedanCuenta: number | null = null, error: string | null = null;

  // V9 CH-059 (20-dic): el domingo 20-dic se llegó al tope propio a las 18:29 ART y el marcador quedó congelado 6 h y media.
  // Ahora las consultas de DETALLE (estadísticas por lote y cuotas en vivo) dejan siempre una reserva para el marcador
  // (/fixtures?live=all y los cierres) hasta las 24:00 ART: si no alcanza, se espacian o se pausan las estadísticas, nunca el marcador.
  // No cambia el plan, el tope propio ni el costo. Reserva = minutos que faltan del día × 1,25 consultas.
  const minRestantes = () => { const d = new Date(Date.now() - 3 * 3600e3); return 1440 - (d.getUTCHours() * 60 + d.getUTCMinutes()); };
  const reservaMarcador = () => Math.ceil(minRestantes() * 1.25);
  const libreDetalle = () => TOPE_DIA - usadas - reservaMarcador();
  let detallePausado = false;
  async function api(ruta: string, detalle = false): Promise<any[] | null> {
    if (detalle && libreDetalle() <= 0) { detallePausado = true; return null; }
    if (usadas >= TOPE_DIA) { error = `tope diario propio (${TOPE_DIA})`; return null; }
    if (quedanCuenta != null && quedanCuenta < RESERVA_CUENTA) { error = "la cuenta llegó a la reserva"; return null; }
    const r = await fetch(BASE + ruta, { headers: { "x-apisports-key": key! } });
    usadas++;
    const q = Number(r.headers.get("x-ratelimit-requests-remaining") ?? NaN);
    if (!Number.isNaN(q)) quedanCuenta = q;
    if (!r.ok) { error = "API-Football " + r.status; return null; }
    const d = await r.json();
    const e = d.errors && (Array.isArray(d.errors) ? d.errors.length : Object.keys(d.errors).length);
    if (e) { error = "API-Football: " + JSON.stringify(d.errors).slice(0, 200); return null; }
    return d.response || [];
  }

  const sube = async (filas: any[]) => {
    const { error: e1 } = await sb.from("vivo_af").upsert(filas, { onConflict: "id" });
    if (e1) await sb.from("vivo_af").upsert(filas.map(({ periodos, desfase_s, eq, ...r }: any) => r), { onConflict: "id" });
  };
  const fila = (x: any) => {
    const f = x.fixture, g = x.goals || {}, ht = x.score?.halftime || {};
    const o: any = {
      id: f.id, liga: x.league.id, estado: f.status.short, minuto: f.status.elapsed ?? null, extra: f.status.extra ?? null,
      inicio: new Date(f.timestamp * 1000).toISOString(), l: x.teams.home.name, v: x.teams.away.name,
      gl: g.home ?? null, gv: g.away ?? null, hl: ht.home ?? null, hv: ht.away ?? null, actualizado: new Date().toISOString(),
      periodos: f.periods ?? null,
      eq: [x.teams.home.id ?? null, x.teams.away.id ?? null],   // ids de equipo para los escudos del En vivo (SQL 015)
    };
    // desfase aproximado (±1 min) entre el reloj real y el minuto que informa el proveedor (orden Live Analysis Builder, punto 12)
    const el = f.status.elapsed, p1 = f.periods?.first, p2 = f.periods?.second, ahoraS = Date.now() / 1000;
    if (el != null && !f.status.extra && (f.status.short === "1H" || f.status.short === "2H")) {
      const real = f.status.short === "1H" && p1 ? (ahoraS - p1) / 60 : p2 ? 45 + (ahoraS - p2) / 60 : null;
      if (real != null) o.desfase_s = Math.round((real - (el + 0.5)) * 60);
    }
    if (Array.isArray(x.events)) {
      // todos los eventos (goles, tarjetas, cambios, VAR), mismo formato que data/fichas_af.json
      o.ev = x.events.map((ev: any) => [ev.time?.elapsed ?? null, ev.time?.extra ?? null, ev.team?.name ?? null, ev.type, ev.detail ?? null, ev.player?.name ?? null, ev.assist?.name ?? null]);
      const lado = (ev: any) => (ev.team?.id === x.teams.home.id ? "l" : "v");
      const rojas = x.events.filter((ev: any) => ev.type === "Card" && /red|second yellow/i.test(ev.detail || ""));
      o.rojas_l = rojas.filter((ev: any) => lado(ev) === "l").length;
      o.rojas_v = rojas.filter((ev: any) => lado(ev) === "v").length;
      o.eventos = x.events.filter((ev: any) => ev.type === "Goal" || (ev.type === "Card" && /red|second yellow/i.test(ev.detail || "")) || ev.type === "Var")
        .map((ev: any) => ({ m: ev.time?.elapsed, ex: ev.time?.extra ?? null, lado: lado(ev), tipo: ev.type, det: ev.detail, jug: ev.player?.name ?? null }));
    }
    return o;
  };

  // 1) agenda del día de las ligas prioritarias: una vez por hora
  const { data: ag } = await sb.from("af_control").select("t").eq("k", "agenda").maybeSingle();
  let agenda = 0;
  if (!ag?.t || Date.now() - new Date(ag.t).getTime() > 60 * 60e3) {
    const r = await api(`/fixtures?date=${diaAR()}&timezone=${encodeURIComponent(ZONA)}`);
    if (r) {
      const filas = r.filter((x) => NIVEL[x.league.id]).map(fila);
      if (filas.length) await sube(filas);
      await sb.from("af_control").upsert({ k: "agenda", t: new Date().toISOString(), n: filas.length });
      agenda = filas.length;
    }
  }

  // 2) ¿hay algo por empezar o en juego? Si no, no se gasta nada más.
  const ahora = Date.now();
  const desde = new Date(ahora - 4 * 3600e3).toISOString(), hasta = new Date(ahora + 3 * 60e3).toISOString();
  let { data: cand, error: eCand } = await sb.from("vivo_af").select("id,liga,estado,inicio,stats_hora,cuotas_hora,gl,gv,ev,stats").gte("inicio", desde).lte("inicio", hasta);
  if (eCand) cand = (await sb.from("vivo_af").select("id,liga,estado,inicio,stats_hora,gl,gv,ev,stats").gte("inicio", desde).lte("inicio", hasta)).data;   // sin SQL 011
  const activos = (cand || []).filter((p: any) => !TERMINADO.has(p.estado));
  let enJuego = 0, stats = 0, cerrados = 0, cuotas = 0;
  // 2b) partidos que quedaron "en juego" de días anteriores (por ejemplo, si el corte por reserva frenó el cierre): se cierran por id (12-dic)
  const { data: viejos } = await sb.from("vivo_af").select("id").in("estado", [...EN_JUEGO]).lt("inicio", desde).limit(20);
  if (viejos && viejos.length) {
    const r = await api(`/fixtures?ids=${viejos.map((v: any) => v.id).join("-")}&timezone=${encodeURIComponent(ZONA)}`);
    if (r) { const f2 = r.map(fila); cerrados += f2.length; if (f2.length) await sube(f2); }
  }
  if (activos.length) {
    // 3) todos los partidos en vivo (trae eventos con minuto)
    const vivo = await api(`/fixtures?live=all&timezone=${encodeURIComponent(ZONA)}`);
    if (vivo) {
      const filas = vivo.filter((x) => TODAS || NIVEL[x.league.id]).map(fila);
      enJuego = filas.length;
      if (filas.length) await sube(filas);
      // auditoría del proveedor (punto 12): versiones y correcciones. Si las tablas de SQL 011 no existen, no pasa nada.
      const antes = new Map((cand || []).map((p: any) => [p.id, p]));
      const recibido = new Date().toISOString(), corr: any[] = [], vers: any[] = [];
      for (const f of filas) {
        const a: any = antes.get(f.id);
        if (a) {
          if (a.gl != null && f.gl != null && (f.gl < a.gl || f.gv < a.gv)) corr.push({ id: f.id, recibido, minuto: f.minuto, tipo: "marcador", campo: "marcador", antes: [a.gl, a.gv], despues: [f.gl, f.gv] });
          const nuevo = new Set((f.ev || []).map((e: any) => JSON.stringify(e)));
          (a.ev || []).forEach((e: any, i: number) => { if (!nuevo.has(JSON.stringify(e))) corr.push({ id: f.id, recibido, minuto: f.minuto, tipo: "evento", campo: "ev:" + i + ":" + (e[3] || ""), antes: e, despues: (f.ev || [])[i] ?? null }); });
        }
        if (!a || a.gl !== f.gl || a.gv !== f.gv || a.estado !== f.estado || (a.ev || []).length !== (f.ev || []).length)
          vers.push({ id: f.id, recibido, minuto: f.minuto, extra: f.extra, estado: f.estado, gl: f.gl, gv: f.gv, ev: f.ev ?? null, fuente: FUENTE, desfase_s: f.desfase_s ?? null });
      }
      if (corr.length) await sb.from("vivo_af_correccion").upsert(corr, { onConflict: "id,recibido,campo" });
      if (vers.length) await sb.from("vivo_af_version").insert(vers);
      // 4) los que estaban activos y ya no aparecen en vivo: se piden por id para cerrarlos (hasta 20 por consulta)
      const vivos = new Set(filas.map((f: any) => f.id));
      const faltan = activos.filter((p: any) => !vivos.has(p.id) && EN_JUEGO.has(p.estado)).map((p: any) => p.id).slice(0, 20);
      if (faltan.length) {
        const r = await api(`/fixtures?ids=${faltan.join("-")}&timezone=${encodeURIComponent(ZONA)}`);
        if (r) { const f2 = r.map(fila); cerrados = f2.length; if (f2.length) await sube(f2); }
      }
      // 5) estadísticas (remates, a puerta, xG, córners, posesión) de hasta 6 destacados, cada 4 minutos
      const previas = new Map((cand || []).map((p: any) => [p.id, p.stats_hora]));
      const vence = (f: any, min: number) => { const t = previas.get(f.id); return !t || ahora - new Date(t as string).getTime() > min * 60e3 - 20e3; };
      // en el entretiempo, una foto más (cierre del 1.er tiempo para el filtro por período), no cada 2 minutos
      const toca = (f: any, min: number) => (f.estado === "HT" ? vence(f, CADA_HT) : vence(f, min));
      const copas = filas.filter((f: any) => NIVEL[f.liga] === 1 && EN_JUEGO.has(f.estado) && toca(f, CADA_COPA));
      // FAVIO 9-dic ("usemos las consultas, no todas, solo ligas activas, no quiero pagar más"): estadísticas de TODOS los
      // partidos en juego de las 5 grandes, y también de sus copas, Argentina y Brasil. Ritmo según lo gastado en el día,
      // para no pasar nunca el tope propio (TOPE_DIA) ni tocar la reserva de la cuenta. No cambia el plan ni el costo.
      const u1 = TOPE_DIA * 0.6, u2 = TOPE_DIA * 0.8;   // ritmo relativo al tope (antes 700/950 con tope 1.200)
      const cadaLiga = usadas < u1 ? CADA_LIGA : usadas < u2 ? 6 : 10;
      const cadaResto = usadas < u1 ? 6 : usadas < u2 ? 10 : 0;   // 0 = en pausa (copas nacionales, Argentina y Brasil)
      const prio = (a: any, b: any) => (DESTACADOS.has(b.id) ? 1 : 0) - (DESTACADOS.has(a.id) ? 1 : 0);
      const ligas = filas.filter((f: any) => NIVEL[f.liga] === 2 && EN_JUEGO.has(f.estado) && toca(f, cadaLiga)).sort(prio).slice(0, MAX_STATS_LIGA);
      const resto = cadaResto ? filas.filter((f: any) => NIVEL[f.liga] >= 3 && EN_JUEGO.has(f.estado) && toca(f, cadaResto)).slice(0, MAX_STATS_RESTO) : [];
      // 19-dic (competir con la referencia L1 en vivo): /fixtures?ids= trae estadísticas + eventos de hasta 20 partidos en UNA consulta
      // (probado el 19-dic con la clave Pro). Antes era 1 consulta por partido. Así todos los partidos en juego de las ligas
      // del alcance tienen una foto por minuto (curva de actividad minuto a minuto) y el gasto baja.
      // Ritmo por lote: cada 1 minuto hasta el 60 % del tope propio, cada 2 hasta el 80 %, cada 4 después.
      const cadaLote = usadas < u1 ? 1 : usadas < u2 ? 2 : 4;
      // stats = [] en vivo_af quiere decir "el proveedor no cubre estadísticas de este partido" (distinto de null = todavía no se pidió)
      const sinCob = (f: any) => { const a: any = antes.get(f.id); return (f.minuto ?? 0) > 15 && !!a && Array.isArray(a.stats) && a.stats.length === 0; };   // en los primeros 15' se insiste cada minuto: el proveedor suele mandar las primeras estadísticas al minuto 2-5
      const dest = LOTES
        ? filas.filter((f: any) => EN_JUEGO.has(f.estado) && toca(f, sinCob(f) ? Math.max(SIN_COB, cadaLote) : cadaLote))
            .sort((a: any, b: any) => (NIVEL[a.liga] || 9) - (NIVEL[b.liga] || 9) || prio(a, b))
        : [...copas, ...ligas, ...resto];
      const statsDe = new Map<number, any[]>();
      if (LOTES) {
        for (let i = 0; i < dest.length; i += 20) {
          const r = await api(`/fixtures?ids=${dest.slice(i, i + 20).map((f: any) => f.id).join("-")}&timezone=${encodeURIComponent(ZONA)}`, true);
          if (!r) break;
          // el local primero, igual que /fixtures/statistics (en la prueba del 19-dic vino así en 31 de 31)
          for (const x of r) if (Array.isArray(x.statistics)) statsDe.set(x.fixture.id, [...x.statistics].sort((a: any, b: any) => (b.team?.id === x.teams?.home?.id ? 1 : 0) - (a.team?.id === x.teams?.home?.id ? 1 : 0)));
        }
      }
      for (const f of dest) {
        const r = LOTES ? statsDe.get(f.id) : await api(`/fixtures/statistics?fixture=${f.id}`, true);
        // sin cobertura de estadísticas: el proveedor devuelve listas vacías; no se guarda nada (null ≠ 0)
        if (LOTES && r && !(r[0]?.statistics || []).length) { await sb.from("vivo_af").update({ stats: [], stats_hora: new Date().toISOString() }).eq("id", f.id); continue; }
        if (!r || r.length < 2 || !(r[0].statistics || []).length) continue;
        const val = (i: number, tipo: string) => { const s = (r[i].statistics || []).find((z: any) => z.type === tipo); const v = s?.value; return v == null ? null : typeof v === "string" ? parseFloat(v) : v; };
        const tipos = (r[0].statistics || []).map((z: any) => z.type);
        const todas = tipos.map((t: string) => [t, (r[0].statistics || []).find((z: any) => z.type === t)?.value ?? null, (r[1].statistics || []).find((z: any) => z.type === t)?.value ?? null]);
        // correcciones de estadísticas acumuladas: si un valor baja respecto de la lectura anterior, se registra (no se pisa en silencio)
        const prev: any = antes.get(f.id), rec2 = new Date().toISOString(), cst: any[] = [];
        const num = (v: any) => (v == null ? null : typeof v === "string" ? parseFloat(v) : v);
        if (prev && Array.isArray(prev.stats)) for (const [t, a1, b1] of prev.stats) {
          if (/%|Possession/.test(t)) continue;
          const n = todas.find((z: any) => z[0] === t); if (!n) continue;
          if ((num(n[1]) ?? 0) < (num(a1) ?? 0) || (num(n[2]) ?? 0) < (num(b1) ?? 0)) cst.push({ id: f.id, recibido: rec2, minuto: f.minuto, tipo: "estadistica", campo: t, antes: [a1, b1], despues: [n[1], n[2]] });
        }
        if (cst.length) await sb.from("vivo_af_correccion").upsert(cst, { onConflict: "id,recibido,campo" });
        await sb.from("vivo_af_version").insert({ id: f.id, recibido: rec2, minuto: f.minuto, extra: f.extra, estado: f.estado, gl: f.gl, gv: f.gv, stats: todas, fuente: FUENTE, desfase_s: f.desfase_s ?? null });
        await sb.from("vivo_af").update({
          stats: todas,
          remates_l: val(0, "Total Shots"), remates_v: val(1, "Total Shots"), a_puerta_l: val(0, "Shots on Goal"), a_puerta_v: val(1, "Shots on Goal"),
          xg_l: val(0, "expected_goals"), xg_v: val(1, "expected_goals"), corners_l: val(0, "Corner Kicks"), corners_v: val(1, "Corner Kicks"),
          posesion_l: val(0, "Ball Possession"), posesion_v: val(1, "Ball Possession"), stats_hora: new Date().toISOString(),
        }).eq("id", f.id);
        // historial por minuto para filtrar por período en el Live Match Center (SQL 010; si la tabla no existe, no pasa nada)
        await sb.from("vivo_af_hist").upsert({ id: f.id, minuto: f.minuto ?? 0, gl: f.gl, gv: f.gv, stats: todas, t: new Date().toISOString() }, { onConflict: "id,minuto" });
        stats++;
      }
      // 6) cuotas en vivo por liga (una consulta trae todos los partidos de esa liga). Casa: el proveedor no la identifica en /odds/live.
      const cuotaPrev = new Map((cand || []).map((p: any) => [p.id, p.cuotas_hora]));
      const venceC = (f: any) => { const t = cuotaPrev.get(f.id); const min = NIVEL[f.liga] === 1 ? CUOTAS_COPA : NIVEL[f.liga] === 2 ? CUOTAS_LIGA : CUOTAS_RESTO; return !t || ahora - new Date(t as string).getTime() > min * 60e3 - 20e3; };
      const ligasC = [...new Set(filas.filter((f: any) => NIVEL[f.liga] && (NIVEL[f.liga] <= 2 || usadas < TOPE_DIA * 0.6) && EN_JUEGO.has(f.estado) && venceC(f)).map((f: any) => f.liga))];
      const ids = new Set(filas.map((f: any) => f.id));
      for (const lg of ligasC) {
        const r = await api(`/odds/live?league=${lg}`, true);
        if (!r) continue;
        const rc = new Date().toISOString();
        for (const x of r) {
          const id = x.fixture?.id; if (!ids.has(id)) continue;
          const m: Record<string, any[]> = {};
          for (const b of x.odds || []) m[b.name] = (b.values || []).map((v: any) => [v.value, v.handicap ?? null, v.odd, !!v.suspended, v.main ?? null]);
          await sb.from("vivo_af").update({
            cuotas_vivo: { act: x.update ?? null, min: x.fixture?.status?.elapsed ?? null, seg: x.fixture?.status?.seconds ?? null, parado: !!x.status?.stopped, bloqueado: !!x.status?.blocked, casa: null, fuente: FUENTE + " /odds/live", m },
            cuotas_act: x.update ?? null, cuotas_hora: rc,
          }).eq("id", id);
          cuotas++;
        }
      }
    }
  }
  await sb.from("af_control").upsert({ k: kDia, t: new Date().toISOString(), n: usadas });
  if (new Date().getUTCMinutes() === 7) await sb.from("vivo_af_hist").delete().lt("t", new Date(Date.now() - HIST_DIAS * 864e5).toISOString());
  if (quedanCuenta != null) await sb.from("af_control").upsert({ k: "cuenta_restantes", t: new Date().toISOString(), n: quedanCuenta });
  return json({ ok: !error, error, detalle_pausado: detallePausado, reserva_marcador: reservaMarcador(), consultas_hoy: usadas, tope_dia: TOPE_DIA, agenda, por_empezar_o_en_juego: activos.length, en_juego: enJuego, estadisticas: stats, cuotas_en_vivo: cuotas, cerrados, quedan_en_la_cuenta: quedanCuenta });
});
