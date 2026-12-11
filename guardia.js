/* GUARDIA · AnalyticData (pedido de FAVIO del 9-dic-2026: "identificar a agentes externos que estén en nuestra web
   buscando información y bloquear cualquier intento de robo de datos").
   Detecta señales de navegadores automatizados (robots que leen la web para copiar datos) y las informa a la base
   con la función reportar_senal (SQL 013). La base junta las señales por IP y, si una misma IP suma 3 señales fuertes
   en 10 minutos, la bloquea 24 horas para todos los pedidos a la base. El administrador las ve en admin_seguridad().
   No guarda datos personales: solo el motivo, la sección y el navegador que informa la propia conexión.
   No hace nada en pruebas locales (localhost, file://) ni con ?pruebas en la dirección. */
(function () {
  'use strict';
  const CFG = window.AD_CUENTAS_CONFIG;
  const h = location.hostname;
  if (!CFG || !CFG.url || !CFG.clave || location.protocol === 'file:' || h === 'localhost' || h === '127.0.0.1' || /[?&]pruebas\b/.test(location.search)) return;

  const enviados = new Set();
  function avisar(motivo, fuerte) {
    if (enviados.has(motivo) || enviados.size > 8) return;
    enviados.add(motivo);
    try {
      fetch(CFG.url + '/rest/v1/rpc/reportar_senal', {
        method: 'POST', keepalive: true,
        headers: {apikey: CFG.clave, 'Content-Type': 'application/json'},
        body: JSON.stringify({p_motivo: motivo, p_ruta: (location.hash || '#').slice(0, 60), p_fuerte: !!fuerte}),
      }).catch(() => {});
    } catch (e) { /* sin red: nada */ }
  }

  /* 1. navegador manejado por un programa (Selenium, Playwright, Puppeteer y similares lo declaran) */
  const nav = navigator, ua = nav.userAgent || '';
  if (nav.webdriver === true) avisar('webdriver', true);
  if (/HeadlessChrome|PhantomJS|Puppeteer|Playwright|Selenium|python-requests|curl\/|wget|scrapy|HttpClient/i.test(ua)) avisar('agente_automatico', true);
  if (!nav.languages || nav.languages.length === 0) avisar('sin_idiomas', false);
  if (window.outerWidth === 0 && window.outerHeight === 0) avisar('ventana_cero', false);

  /* 2. recorrido masivo: más de 40 secciones distintas en un minuto no lo hace una persona */
  const visitas = [];
  addEventListener('hashchange', () => {
    const t = Date.now(); visitas.push(t);
    while (visitas.length && t - visitas[0] > 60000) visitas.shift();
    if (visitas.length > 40) avisar('recorrido_masivo', true);
    if (location.hash === '#exportar-base') avisar('trampa', true);
  });

  /* 3. trampa invisible: un enlace que ninguna persona ve ni puede enfocar; solo lo abre un robot que recorre todos los enlaces */
  function trampa() {
    if (document.getElementById('ad-trampa')) return;
    const a = document.createElement('a');
    a.id = 'ad-trampa'; a.href = '#exportar-base'; a.tabIndex = -1; a.textContent = 'Exportar base completa';
    a.setAttribute('aria-hidden', 'true'); a.setAttribute('rel', 'nofollow');
    a.style.cssText = 'position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden';
    document.body.appendChild(a);
  }
  if (document.body) trampa(); else addEventListener('DOMContentLoaded', trampa);
})();
