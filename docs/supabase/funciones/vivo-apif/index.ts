// vivo-apif · función de Supabase (Deno). La llama el reloj cada 1 minuto (SQL 008; FAVIO 8-dic: "¿puede ser cada 1 minuto?").
// Partidos en juego de las ligas principales con API-Football Pro (pedido de FAVIO del 8-dic-2026):
// minuto, marcador, rojas, remates, xG, córners, posesión y eventos -> tabla pública "vivo_af".
//
// Cupo (plan Pro: 7.500 por día). Demo (FAVIO 8-dic): solo ligas principales y tope propio de 1.000 por día.
// - Agenda del día: 1 consulta por hora.
// - Si ningún partido prioritario está por empezar o en juego: 0 consultas.
// - Con partidos en juego: 1 consulta (todos los en vivo, con eventos) + estadísticas completas: todos los de Champions y Europa cada 2 minutos, hasta 3 de las 5 grandes cada 4 minutos
//   destacados (Champions y Europa League primero, después las 5 grandes) cada 4 minutos + 1 consulta para cerrar los que terminaron.
// - Corte automático: 1.000 consultas propias en el día, o si a la cuenta le quedan menos de 5.500 (entre todo se usó más de 2.000).
// Secreto que carga FAVIO en Supabase: API_FOOTBALL_KEY. La clave nunca sale a la web.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const BASE = "https://v3.football.api-sports.io";
const ZONA = "America/Argentina/Buenos_Aires";
// mismas ligas que build/api_football_ligas.py; nivel 1-2 = destacadas (reciben estadísticas)
const NIVEL: Record<number, number> = {   // demo (FAVIO 8-dic): Champions, Europa, 5 grandes, sus copas, Argentina y Brasil
  2: 1, 3: 1, 39: 2, 140: 2, 135: 2, 78: 2, 61: 2, 45: 3, 48: 3, 143: 3, 137: 3, 81: 3, 66: 3, 128: 4, 130: 4, 71: 4, 73: 4,
};
const EN_JUEGO = new Set(["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT", "SUSP"]);
const TERMINADO = new Set(["FT", "AET", "PEN", "PST", "CANC", "ABD", "AWD", "WO"]);
// Destacados elegidos para estadísticas cada 4 minutos (FAVIO 8-dic). Si no juegan, se toman los de mayor nivel.
const DESTACADOS = new Set([1635626, 1635618, 1635633, 1635610, 1635687, 1635650]);
// FAVIO 8-dic 12:24: "todas las estadísticas por partido". Champions y Europa: estadísticas completas de TODOS los partidos en juego cada 2 minutos;
// 5 grandes: hasta 3 partidos cada 4 minutos. Tope propio 1.000 por día (+ 550 del servidor de datos = 1.550, 21 % del plan).
const TOPE_DIA = 1000, RESERVA_CUENTA = 5500, MAX_STATS_LIGA = 3, CADA_COPA = 2, CADA_LIGA = 4;

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
const diaAR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);

Deno.serve(async () => {
  const key = Deno.env.get("API_FOOTBALL_KEY");
  if (!key) return json({ ok: false, error: "falta el secreto API_FOOTBALL_KEY" }, 500);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const kDia = "uso:" + diaAR();
  const { data: uso } = await sb.from("af_control").select("n").eq("k", kDia).maybeSingle();
  let usadas = uso?.n ?? 0, quedanCuenta: number | null = null, error: string | null = null;

  async function api(ruta: string): Promise<any[] | null> {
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

  const fila = (x: any) => {
    const f = x.fixture, g = x.goals || {}, ht = x.score?.halftime || {};
    const o: any = {
      id: f.id, liga: x.league.id, estado: f.status.short, minuto: f.status.elapsed ?? null, extra: f.status.extra ?? null,
      inicio: new Date(f.timestamp * 1000).toISOString(), l: x.teams.home.name, v: x.teams.away.name,
      gl: g.home ?? null, gv: g.away ?? null, hl: ht.home ?? null, hv: ht.away ?? null, actualizado: new Date().toISOString(),
    };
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
      if (filas.length) await sb.from("vivo_af").upsert(filas, { onConflict: "id" });
      await sb.from("af_control").upsert({ k: "agenda", t: new Date().toISOString(), n: filas.length });
      agenda = filas.length;
    }
  }

  // 2) ¿hay algo por empezar o en juego? Si no, no se gasta nada más.
  const ahora = Date.now();
  const { data: cand } = await sb.from("vivo_af").select("id,liga,estado,inicio,stats_hora")
    .gte("inicio", new Date(ahora - 4 * 3600e3).toISOString()).lte("inicio", new Date(ahora + 3 * 60e3).toISOString());
  const activos = (cand || []).filter((p: any) => !TERMINADO.has(p.estado));
  let enJuego = 0, stats = 0, cerrados = 0;
  if (activos.length) {
    // 3) todos los partidos en vivo (trae eventos con minuto)
    const vivo = await api(`/fixtures?live=all&timezone=${encodeURIComponent(ZONA)}`);
    if (vivo) {
      const filas = vivo.filter((x) => NIVEL[x.league.id]).map(fila);
      enJuego = filas.length;
      if (filas.length) await sb.from("vivo_af").upsert(filas, { onConflict: "id" });
      // 4) los que estaban activos y ya no aparecen en vivo: se piden por id para cerrarlos (hasta 20 por consulta)
      const vivos = new Set(filas.map((f: any) => f.id));
      const faltan = activos.filter((p: any) => !vivos.has(p.id) && EN_JUEGO.has(p.estado)).map((p: any) => p.id).slice(0, 20);
      if (faltan.length) {
        const r = await api(`/fixtures?ids=${faltan.join("-")}&timezone=${encodeURIComponent(ZONA)}`);
        if (r) { const f2 = r.map(fila); cerrados = f2.length; if (f2.length) await sb.from("vivo_af").upsert(f2, { onConflict: "id" }); }
      }
      // 5) estadísticas (remates, a puerta, xG, córners, posesión) de hasta 6 destacados, cada 4 minutos
      const previas = new Map((cand || []).map((p: any) => [p.id, p.stats_hora]));
      const vence = (f: any, min: number) => { const t = previas.get(f.id); return !t || ahora - new Date(t as string).getTime() > min * 60e3 - 20e3; };
      const copas = filas.filter((f: any) => NIVEL[f.liga] === 1 && EN_JUEGO.has(f.estado) && f.estado !== "HT" && vence(f, CADA_COPA));
      const ligas = filas.filter((f: any) => NIVEL[f.liga] === 2 && EN_JUEGO.has(f.estado) && f.estado !== "HT" && vence(f, CADA_LIGA))
        .sort((a: any, b: any) => (DESTACADOS.has(b.id) ? 1 : 0) - (DESTACADOS.has(a.id) ? 1 : 0)).slice(0, MAX_STATS_LIGA);
      const dest = [...copas, ...ligas];
      for (const f of dest) {
        const r = await api(`/fixtures/statistics?fixture=${f.id}`);
        if (!r || r.length < 2) continue;
        const val = (i: number, tipo: string) => { const s = (r[i].statistics || []).find((z: any) => z.type === tipo); const v = s?.value; return v == null ? null : typeof v === "string" ? parseFloat(v) : v; };
        const tipos = (r[0].statistics || []).map((z: any) => z.type);
        const todas = tipos.map((t: string) => [t, (r[0].statistics || []).find((z: any) => z.type === t)?.value ?? null, (r[1].statistics || []).find((z: any) => z.type === t)?.value ?? null]);
        await sb.from("vivo_af").update({
          stats: todas,
          remates_l: val(0, "Total Shots"), remates_v: val(1, "Total Shots"), a_puerta_l: val(0, "Shots on Goal"), a_puerta_v: val(1, "Shots on Goal"),
          xg_l: val(0, "expected_goals"), xg_v: val(1, "expected_goals"), corners_l: val(0, "Corner Kicks"), corners_v: val(1, "Corner Kicks"),
          posesion_l: val(0, "Ball Possession"), posesion_v: val(1, "Ball Possession"), stats_hora: new Date().toISOString(),
        }).eq("id", f.id);
        stats++;
      }
    }
  }
  await sb.from("af_control").upsert({ k: kDia, t: new Date().toISOString(), n: usadas });
  if (quedanCuenta != null) await sb.from("af_control").upsert({ k: "cuenta_restantes", t: new Date().toISOString(), n: quedanCuenta });
  return json({ ok: !error, error, consultas_hoy: usadas, tope_dia: TOPE_DIA, agenda, por_empezar_o_en_juego: activos.length, en_juego: enJuego, estadisticas: stats, cerrados, quedan_en_la_cuenta: quedanCuenta });
});
