/* AnalyticData · ALEMÁN (Deutsch) de En vivo, Prepartido y Fuentes (estado de los datos y comparador) · 19-dic-2026
   Usa el sistema común i18n.js: frases exactas + patrones para textos con números o nombres.
   Español = base; el inglés sale de T(es, en) en cada módulo. No se traducen nombres de equipos, ligas ni jugadores.
   Trato en alemán: "Sie". Lista medida con Playwright en las tres pantallas (pruebas/i18n_de_envivo_aceptacion.js). */
(function () {
  'use strict';
  const I = window.ADI18N; if (!I || !I.frases) return;
  const L = 'de';
  I.frases(L, {
    /* ---- En vivo: encabezado, barra y lista ---- */
    /* ---- Celular 21-dic: curva, línea de tiempo, córners vistos y modelo sellado ---- */
    'Curva': 'Kurve', 'Más datos: valla invicta, 1.er tiempo, córners, tarjetas, tramos y xG': 'Mehr: Zu-null-Spiele, 1. Halbzeit, Ecken, Karten, 15-Minuten-Abschnitte und xG', 'Comparar': 'Vergleichen', 'Comparando': 'Im Vergleich', 'Comparar en vivo': 'Live-Vergleich', 'Cerrar': 'Schließen', 'Quitar': 'Entfernen', 'Demoras del en vivo ahora': 'Verzögerungen der Live-Daten jetzt', 'Repetir el partido': 'Spiel nachspielen', 'Sin foto hasta este minuto.': 'Bis zu dieser Minute keine Aufnahme.', 'Modelo antes del partido': 'Modell vor dem Spiel', 'sellado': 'versiegelt',
    'Córners (vistos en las fotos)': 'Ecken (aus den Aufnahmen)', 'Minuto según la foto del proveedor': 'Minute laut Aufnahme des Anbieters',
    '⚑ Córners vistos en las fotos por minuto del proveedor; ≈ = entre dos fotos.': '⚑ Ecken aus den Minutenaufnahmen des Anbieters; ≈ = zwischen zwei Aufnahmen.',
    /* ---- V9: ficha del dato, huecos y correcciones ---- */
    'Ficha del dato': 'Datenblatt', 'Marcador y eventos': 'Spielstand und Ereignisse', 'Fotos por minuto': 'Minutenaufnahmen', 'Fuente': 'Quelle',
    'Demorado': 'Verzögert', 'Sin actualizar': 'Nicht aktualisiert', 'Sin dato': 'Keine Daten', 'Hora inválida': 'Ungültige Zeit', 'Marcador sin actualizar': 'Spielstand nicht aktualisiert',
    'Sin lectura': 'Keine Messung', 'Corrección': 'Korrektur', '· el marcador no se actualiza': '· Spielstand wird nicht aktualisiert',
    'horas de recepción en nuestro servidor, no la hora del evento': 'Empfangszeiten auf unserem Server, nicht die Ereigniszeit', 'el proveedor no las da para este partido': 'vom Anbieter für dieses Spiel nicht geliefert',
    'Estado de los datos': 'Datenstatus', 'Estado de los datos:': 'Datenstatus:', 'Al día': 'Aktuell', 'Atrasado': 'Verzögert', 'Frenado': 'Gestoppt',
    'Solo marcador y eventos': 'Nur Spielstand und Ereignisse', 'Sin datos todavía': 'Noch keine Daten', 'Se actualiza solo cada 1 minuto': 'Aktualisiert sich jede Minute von selbst',
    'Buscar equipo, liga o país': 'Team, Liga oder Land suchen', 'Liga': 'Liga', 'Más ataque ahora': 'Meiste Angriffe jetzt', 'Filtrar por país': 'Nach Land filtern',
    'Índice de ataque: juntando fotos…': 'Angriffsindex: Momentaufnahmen werden gesammelt …', 'Detalle del partido': 'Spieldetails', 'Ataque': 'Angriff', 'Estadísticas': 'Statistiken',
    'Eventos': 'Ereignisse', 'Lectura AD': 'AD-Analyse', 'Resumen': 'Zusammenfassung', 'Enfocar': 'Fokussieren', 'Enfoque': 'Fokus', 'Tarjetas': 'Karten', 'Ancho': 'Breit', 'Ancho 3': 'Breit 3', 'Compacta': 'Kompakt',
    'Índice AD de Ataque por minuto. Todavía no hay suficientes fotos por minuto.': 'AD-Angriffsindex pro Minute. Noch nicht genug Momentaufnahmen pro Minute.',
    'Ataque: remates, córners y xG': 'Angriff: Schüsse, Ecken und xG', 'Dominio: más pases en el minuto': 'Dominanz: mehr Pässe in der Minute', 'Centro del partido ›': 'Spielzentrum ›',
    'Estado de las estadísticas del proveedor': 'Status der Anbieterstatistiken', 'Sin estadísticas del proveedor': 'Keine Anbieterstatistiken', 'Sin eventos todavía.': 'Noch keine Ereignisse.',
    'Parcial: marcador y eventos': 'Teilweise: Spielstand und Ereignisse', 'Recién empezó': 'Gerade begonnen', 'Recién empezó: estadísticas en unos minutos': 'Gerade begonnen: Statistiken in wenigen Minuten',
    'sin stats': 'ohne Statistiken', 'Pausado (entretiempo)': 'Pausiert (Halbzeit)', 'Entretiempo': 'Halbzeit', 'Final': 'Ende', 'Ver la lista anterior': 'Vorherige Liste anzeigen',
    'Ataque = Índice AD de Ataque, propio: remates (más peso si van al arco o salen del área), córners y xG de cada minuto, en el gráfico local arriba y visitante abajo; ● gol, ▮ roja. Es descriptivo, no una probabilidad ni un pronóstico. Fuente de los datos: API-Football. Banderas: API-Football.':
      'Angriff = eigener AD-Angriffsindex: Schüsse (stärker gewichtet, wenn aufs Tor oder aus dem Strafraum), Ecken und xG jeder Minute; im Diagramm Heim oben, Gast unten; ● Tor, ▮ Rot. Er ist beschreibend, keine Wahrscheinlichkeit und keine Prognose. Datenquelle: API-Football. Flaggen: API-Football.',
    'Ataque = Índice AD de Ataque, propio: remates (más peso si van al arco o salen del área), córners y xG de cada minuto, en el gráfico los dos equipos salen de la misma base (promedio de los últimos 5\'); ● gol, ▮ roja. Es descriptivo, no una probabilidad ni un pronóstico. Fuente de los datos: API-Football. Banderas: API-Football.':
      'Angriff = eigener AD-Angriffsindex: Schüsse (stärker gewichtet, wenn aufs Tor oder aus dem Strafraum), Ecken und xG jeder Minute; im Diagramm starten beide Teams von derselben Grundlinie (Schnitt der letzten 5\'); ● Tor, ▮ Rot. Er ist beschreibend, keine Wahrscheinlichkeit und keine Prognose. Datenquelle: API-Football. Flaggen: API-Football.',
    'Expulsados': 'Platzverweise', 'Faltas': 'Fouls', 'En el área': 'Im Strafraum', 'Posesión': 'Ballbesitz', 'Remates': 'Schüsse', 'Al arco': 'Aufs Tor', 'Fuera de juego': 'Abseits', 'Amarillas': 'Gelbe Karten', 'Rojas': 'Rote Karten',
    /* ---- En vivo: ajustes y alertas ---- */
    'Ajustes del En vivo': 'Live-Einstellungen', 'Colores de los equipos': 'Teamfarben', 'Azul / ámbar': 'Blau / Bernstein', 'Azul / rojo': 'Blau / Rot', 'Verde / rojo': 'Grün / Rot', 'Cian / rosa': 'Cyan / Rosa',
    'Blanco / rojo': 'Weiß / Rot', 'Personalizado': 'Eigene Farben', 'Estilo del gráfico': 'Diagrammstil', 'Barras por minuto': 'Balken pro Minute', 'Área': 'Fläche', 'Suavizado': 'Geglättet',
    'Eventos en el gráfico': 'Ereignisse im Diagramm', 'Goles': 'Tore', 'Penales': 'Elfmeter',
    'Córners: el proveedor no da el minuto exacto de cada córner, así que no se marcan para no inventarlo.': 'Ecken: Der Anbieter liefert nicht die genaue Minute jeder Ecke, deshalb werden sie nicht markiert, statt sie zu erfinden.',
    'Gráfico': 'Diagramm', 'Carril de eventos debajo': 'Ereignisleiste darunter', 'Línea del total (gris)': 'Gesamtlinie (grau)', 'Vista de la lista': 'Listenansicht', 'Alertas': 'Hinweise',
    'Mostrar alertas': 'Hinweise anzeigen', 'Solo favoritos': 'Nur Favoriten', 'Solo con el filtro actual': 'Nur mit dem aktuellen Filter', 'Ataque AD mayor a 75 %': 'AD-Angriff über 75 %', 'Sonido': 'Ton',
    'Avisan solo mientras esta página está abierta. El ataque AD es descriptivo: una alerta no anticipa un gol.': 'Hinweise funktionieren nur, solange diese Seite geöffnet ist. Der AD-Angriff ist beschreibend: Ein Hinweis sagt kein Tor voraus.',
    'Restablecer ajustes': 'Einstellungen zurücksetzen', 'Cerrar': 'Schließen', '★ Favoritos': '★ Favoriten', '⚙ Ajustes': '⚙ Einstellungen', '⧩ Filtros': '⧩ Filter', 'Con estadísticas': 'Mit Statistiken', 'Orden': 'Sortierung',
    /* ---- En vivo: filtros con reglas ---- */
    'Filtros con reglas': 'Filter mit Regeln', 'Accesos rápidos': 'Schnellauswahl', 'Partido abierto': 'Offenes Spiel', 'Dominio claro': 'Klare Dominanz', 'Empate con ataque': 'Remis mit Angriff', 'Final caliente': 'Heiße Schlussphase',
    'Mis filtros': 'Meine Filter', 'Tiempo y marcador': 'Zeit und Spielstand', 'Desde el minuto': 'Ab Minute', 'Hasta el minuto': 'Bis Minute', 'Marcador': 'Spielstand', 'Cualquier marcador': 'Beliebiger Spielstand',
    'Empate': 'Unentschieden', 'Gana el local': 'Heim führt', 'Gana el visitante': 'Gast führt', 'Diferencia de goles hasta': 'Tordifferenz bis', 'Da igual': 'Egal', 'Con expulsados': 'Mit Platzverweisen', 'Sin expulsados': 'Ohne Platzverweise',
    'Estadísticas y ataque': 'Statistiken und Angriff', 'Remates (los dos) desde': 'Schüsse (beide) ab', 'Al arco (los dos) desde': 'Aufs Tor (beide) ab', 'Córners (los dos) desde': 'Ecken (beide) ab',
    'Posesión de un equipo desde (%)': 'Ballbesitz eines Teams ab (%)', "Ataque 10' de un equipo desde (%)": "10'-Angriff eines Teams ab (%)", "Volumen de ataque 10' desde (u)": "10'-Angriffsvolumen ab (E)",
    'Se cumplen todas las reglas a la vez. Un partido sin el dato que pide una regla no aparece (no se toma como cero).': 'Alle Regeln gelten gleichzeitig. Ein Spiel ohne die Angabe, die eine Regel braucht, erscheint nicht (sie wird nicht als null gewertet).',
    'Nombre del filtro': 'Name des Filters', 'Guardar filtro': 'Filter speichern', 'Limpiar': 'Leeren', 'Filtros activos': 'Aktive Filter',
    /* ---- En vivo: resumen de terminados ---- */
    'Qué pasó': 'Was passiert ist', 'Pronóstico sellado antes del partido': 'Vor dem Spiel versiegelte Prognose', 'Local': 'Heim', 'Visitante': 'Gast', 'resultado': 'Ergebnis',
    'acertó el más probable': 'wahrscheinlichster Ausgang getroffen', 'falló el más probable': 'wahrscheinlichster Ausgang verfehlt', '(0 es perfecto; el azar da 0,667)': '(0 ist perfekt; Zufall ergibt 0,667)',
    'Verificar en el registro ›': 'Im Register prüfen ›', 'Buscando el pronóstico sellado…': 'Versiegelte Prognose wird gesucht …',
    'Este partido no tenía pronóstico sellado antes del inicio en nuestro registro público (solo cubrimos algunas ligas).': 'Für dieses Spiel gab es vor Anpfiff keine versiegelte Prognose in unserem öffentlichen Register (wir decken nur einige Ligen ab).',
    'Texto automático armado solo con datos recibidos (API-Football). El pronóstico no se cambia después del partido.': 'Automatischer Text nur aus empfangenen Daten (API-Football). Die Prognose wird nach dem Spiel nicht geändert.',
    'Texto automático armado solo con datos recibidos (API-Football). Describe lo que pasó; no anticipa goles ni es una recomendación.': 'Automatischer Text nur aus empfangenen Daten (API-Football). Er beschreibt, was passiert ist; er sagt keine Tore voraus und ist keine Empfehlung.',
    'Todavía no hay fotos suficientes para el ataque de los últimos 10 minutos.': 'Noch nicht genug Momentaufnahmen für den Angriff der letzten 10 Minuten.',
    'Todavía no llegaron estadísticas del proveedor; suelen llegar entre el minuto 5 y el 15.': 'Noch keine Anbieterstatistiken; sie kommen meist zwischen Minute 5 und 15.',
    'El proveedor no da estadísticas de este partido, así que no hay datos de remates, posesión ni ataque.': 'Der Anbieter liefert für dieses Spiel keine Statistiken, daher gibt es keine Daten zu Schüssen, Ballbesitz oder Angriff.',
    'En los últimos 10 minutos hubo muy poca actividad registrada, así que el reparto del ataque todavía no dice mucho.': 'In den letzten 10 Minuten gab es sehr wenig erfasste Aktivität, die Angriffsverteilung sagt daher noch wenig aus.',
    /* ---- Prepartido ---- */
    'Cómo llega cada equipo: promedios, frecuencias y en qué minutos hace y recibe goles. Son datos históricos observados, no el pronóstico del modelo.': 'Wie jedes Team ins Spiel geht: Durchschnitte, Häufigkeiten und in welchen Minuten es trifft und Gegentore bekommt. Beobachtete historische Daten, nicht die Modellprognose.',
    'Día': 'Tag', 'local': 'Heim', 'visit.': 'Gast', 'Comparar': 'Vergleichen', 'Equipos': 'Teams', 'Promedios': 'Durchschnitte', 'Ligas': 'Ligen', 'Partidos': 'Spiele', 'Filtros': 'Filter', 'Vista': 'Ansicht',
    'Partidos de la muestra': 'Spiele der Stichprobe', 'Últ. 5': 'Letzte 5', 'Últ. 10': 'Letzte 10', 'Últ. 20': 'Letzte 20', 'Condición': 'Spielort', 'Local / visitante': 'Heim / auswärts', 'Todos': 'Alle',
    'Mínimo de partidos con el dato': 'Mindestanzahl Spiele mit der Angabe', 'Mín. –': 'Min. –', 'Excluir': 'Ausschließen', 'Sin juveniles': 'Ohne Jugend', 'Sin femenino': 'Ohne Frauen',
    'Forma': 'Form', 'Goles a favor': 'Erzielte Tore', 'Goles en contra': 'Gegentore', 'Goles por partido': 'Tore pro Spiel', 'Más de 2,5 goles': 'Über 2,5 Tore', 'Ambos marcan': 'Beide treffen', 'Valla invicta': 'Zu null',
    'Goles en el 1.er tiempo': 'Tore in der 1. Halbzeit', 'Córners propios': 'Eigene Ecken', 'Tarjetas propias': 'Eigene Karten', "Goles por tramo de 15' · lleno a favor, borde en contra": "Tore pro 15'-Abschnitt · gefüllt erzielt, Rand kassiert",
    'Goles esperados (xG) frente a goles reales, promedio por partido': 'Erwartete Tore (xG) gegenüber echten Toren, Durchschnitt pro Spiel', 'A favor': 'Erzielt', 'En contra': 'Kassiert',
    'xG = calidad de las ocasiones según el proveedor (API-Football). Si un equipo marcó menos de lo que generó, el resultado pudo ser peor que su juego. Solo partidos con xG de los dos equipos; cálculo propio.': 'xG = Qualität der Chancen laut Anbieter (API-Football). Hat ein Team weniger getroffen als es herausgespielt hat, waren die Ergebnisse womöglich schlechter als sein Spiel. Nur Spiele mit xG beider Teams; eigene Berechnung.',
    'Cara a cara:': 'Direkter Vergleich:', 'Cara a cara': 'Direkter Vergleich', 'muestra chica': 'kleine Stichprobe', ': pocos cruces no alcanzan para sacar conclusiones.': ': wenige Duelle reichen nicht für Schlussfolgerungen.',
    'Análisis completo ›': 'Vollständige Analyse ›', 'Cargando el historial de los dos equipos…': 'Historie beider Teams wird geladen …', 'Todavía no tenemos el historial de uno de los equipos.': 'Die Historie eines der Teams fehlt noch.',
    'No hay partidos terminados con ese filtro.': 'Keine beendeten Spiele mit diesem Filter.',
    'Cálculo propio de AnalyticData sobre partidos terminados (sin alargue para los minutos de gol). "–" = el proveedor no dio ese dato; no se cuenta como cero. Fuente: API-Football. Para la probabilidad del modelo, abrí el análisis completo.': 'Eigene Berechnung von AnalyticData über beendete Spiele (Torminuten ohne Verlängerung). "–" = der Anbieter lieferte diese Angabe nicht; sie wird nicht als null gezählt. Quelle: API-Football. Für die Modellwahrscheinlichkeit öffnen Sie die vollständige Analyse.',
    'Frecuencia': 'Häufigkeit', 'Frecuencias': 'Häufigkeiten', '+2,5 goles': 'Über 2,5 Tore', '+1,5 goles': 'Über 1,5 Tore', '+3,5 goles': 'Über 3,5 Tore', '+0,5 goles': 'Über 0,5 Tore', '−2,5 goles': 'Unter 2,5 Tore',
    '1.er tiempo +0,5': '1. Halbzeit über 0,5', '1.er tiempo +1,5': '1. Halbzeit über 1,5', '2.º tiempo +0,5': '2. Halbzeit über 0,5', '2.º tiempo +1,5': '2. Halbzeit über 1,5', 'Córners +9,5': 'Ecken über 9,5', 'Tarjetas +3,5': 'Karten über 3,5',
    'Córners (suma de los dos)': 'Ecken (beide zusammen)', 'Tarjetas (suma de los dos)': 'Karten (beide zusammen)',
    'Con muestra suficiente:': 'Mit ausreichender Stichprobe:', 'Con dato suficiente:': 'Mit ausreichenden Daten:', 'equipos.': 'Teams.', 'Partido': 'Spiel', 'Visit.': 'Gast', 'Combinado': 'Kombiniert', 'Comb.': 'Komb.',
    'Ranking de equipos': 'Team-Rangliste', 'Equipo': 'Team', 'Próximo': 'Nächstes', 'Ningún equipo con muestra suficiente.': 'Kein Team mit ausreichender Stichprobe.',
    'Promedio de': 'Durchschnitt von', 'Hace': 'Erzielt', 'Recibe': 'Kassiert', 'Total': 'Gesamt', 'Córners': 'Ecken', 'Remates': 'Schüsse',
    'partidos. "Combinado" es el promedio de los dos totales: un dato histórico, no un pronóstico.': 'Spiele. "Kombiniert" ist der Durchschnitt beider Summen: ein historischer Wert, keine Prognose.',
    'Ordenar por': 'Sortieren nach', 'Goles 1.er T': 'Tore 1. HZ', 'Gana local': 'Heimsieg', 'Qué ligas': 'Welche Ligen', 'Solo ese día': 'Nur dieser Tag', 'Temporada actual': 'Aktuelle Saison', 'Anterior': 'Vorherige',
    'ligas con 10 partidos o más en nuestro registro. Son frecuencias observadas, no probabilidades. Tocá una liga para ver en qué minutos se marcan los goles.': 'Ligen mit 10 oder mehr Spielen in unserem Register. Beobachtete Häufigkeiten, keine Wahrscheinlichkeiten. Tippen Sie auf eine Liga, um zu sehen, in welchen Minuten die Tore fallen.',
    'Rendimiento por liga': 'Leistung pro Liga', 'Rendimiento por liga: partidos, goles, resultados y frecuencias': 'Leistung pro Liga: Spiele, Tore, Ergebnisse und Häufigkeiten', 'L · E · V %': 'H · U · A %', 'Ambos': 'Beide', '1.er T': '1. HZ',
    'Córn.': 'Ecken', 'Tarj.': 'Karten', 'Dónde caen los goles (% del total, sin alargue)': 'Wann die Tore fallen (% der Gesamtzahl, ohne Verlängerung)', 'Cargando la tabla de ligas…': 'Ligentabelle wird geladen …',
    'No se pudo leer la tabla de ligas.': 'Die Ligentabelle konnte nicht gelesen werden.', 'Ninguna liga con datos suficientes para este filtro.': 'Keine Liga mit ausreichenden Daten für diesen Filter.', 'antes': 'vorher',
    /* ---- Fuentes: estado de los datos y comparador ---- */
    'Estado de los datos ahora': 'Datenstatus jetzt',
    'Cuándo se generó cada archivo que usa la web y cada cuánto debería renovarse. "Atrasado" es más de 1,5 veces ese tiempo; "Frenado", más de 3 veces. El en vivo se mide aparte, en la pantalla En vivo (se lee cada 1 minuto).': 'Wann jede von der Website genutzte Datei erzeugt wurde und wie oft sie erneuert werden sollte. "Verzögert" heißt mehr als das 1,5-Fache dieser Zeit; "Gestoppt" mehr als das 3-Fache. Live-Daten werden separat auf der Live-Seite gemessen (jede Minute gelesen).',
    'Dato': 'Angabe', 'Ritmo': 'Rhythmus', 'Generado': 'Erzeugt', 'Estado': 'Status', 'Leyendo…': 'Wird gelesen …', 'No se pudo leer': 'Konnte nicht gelesen werden',
    'Agenda de partidos y resultados (API-Football)': 'Spielplan und Ergebnisse (API-Football)', 'Historial de equipos para Prepartido': 'Team-Historie für Vor dem Spiel', 'Base de partidos del modelo (football-data.org)': 'Spielbasis des Modells (football-data.org)',
    'Registro sellado de pronósticos': 'Versiegeltes Prognoseregister', 'Comparador de fuentes': 'Quellenvergleich', 'Cruzados': 'Zugeordnet', 'Terminados en las dos': 'In beiden beendet', 'Mismo marcador': 'Gleicher Spielstand',
    'Horario distinto (+15 min)': 'Andere Anstoßzeit (15+ Min.)', 'Todos los marcadores coinciden.': 'Alle Spielstände stimmen überein.', 'Marcadores que no coinciden: se revisan a mano antes de usarlos en el modelo.': 'Abweichende Spielstände: Sie werden von Hand geprüft, bevor das Modell sie nutzt.',
    'Si las fuentes no coinciden, la web muestra el dato de API-Football en el en vivo y el de football-data.org en el modelo, y lo deja anotado acá. No se corrige ningún dato a mano sin revisarlo.': 'Wenn die Quellen abweichen, zeigt die Website live die Angabe von API-Football und im Modell die von football-data.org und vermerkt es hier. Keine Angabe wird ungeprüft von Hand korrigiert.',
    'Todavía no hay partidos terminados en las dos fuentes en este período.': 'In diesem Zeitraum gibt es noch keine in beiden Quellen beendeten Spiele.', 'Cargando la agenda de API-Football…': 'Spielplan von API-Football wird geladen …',
    'En vivo, estadísticas, xG, eventos, alineaciones e historial de equipos': 'Live, Statistiken, xG, Ereignisse, Aufstellungen und Team-Historie', 'API-Football (plan Pro, contratado el 8-dic-2026)': 'API-Football (Pro-Tarif, gebucht am 8.12.2026)',
    'Marcador y estadísticas en vivo cada 1 minuto, eventos, xG del proveedor, alineaciones, cuotas de la previa, y el historial de partidos de cada equipo que usa Prepartido (se renueva cada 3 horas).': 'Spielstand und Live-Statistiken jede Minute, Ereignisse, xG des Anbieters, Aufstellungen, Quoten vor dem Spiel und die Spielhistorie jedes Teams für Vor dem Spiel (alle 3 Stunden erneuert).',
    'Términos de API-Football. Los cálculos propios (Índice AD, frecuencias, promedios) son de AnalyticData.': 'Bedingungen von API-Football. Die eigenen Berechnungen (AD-Index, Häufigkeiten, Durchschnitte) gehören AnalyticData.',
    'Cuotas de casas por scraping o páginas de terceros:': 'Buchmacherquoten per Scraping oder von Drittseiten:', 'Solo se usan cuotas que entrega un proveedor contratado o autorizado.': 'Es werden nur Quoten eines gebuchten oder autorisierten Anbieters genutzt.',
  });
  const n = '(\\d+(?:[.,]\\d+)?)';
  I.patrones(L, [
    [/^Foto del (\d+)'\.$/, "Aufnahme der $1. Minute."], [/^Sin foto en el (\d+)': se muestra la del (\d+)'\.$/, "Keine Aufnahme in der $1. Minute: gezeigt wird die der $2."],
    [/^(\d+)\.º córner$/, '$1. Ecke'], [/^(\d+)\.º gol(?: · (.+))?$/, (m, k, j) => `${k}. Tor${j ? ' · ' + j : ''}`], [/^(\d+)\.ª amarilla(?: · (.+))?$/, (m, k, j) => `${k}. Gelbe Karte${j ? ' · ' + j : ''}`],
    [/^(\d+)\.ª roja(?: · (.+))?$/, (m, k, j) => `${k}. Rote Karte${j ? ' · ' + j : ''}`],
    [/^(\d+) partidos en juego en el mundo, (\d+) con estadísticas minuto a minuto\.$/, '$1 Spiele laufen weltweit, $2 mit Statistiken Minute für Minute.'],
    [/^Último dato: (.+)$/, 'Letzte Daten: $1'], [/^Próxima actualización en (\d+) s$/, 'Nächste Aktualisierung in $1 s'],
    [/^Al día · hace (\d+) min$/, 'Aktuell · vor $1 Min.'], [/^Atrasado · hace (\d+) min$/, 'Verzögert · vor $1 Min.'],
    [new RegExp(`^Ataque 10' · ${n} / ${n} u · (\\d+)/(\\d+) min · partido (\\d+)-(\\d+)$`), "Angriff 10' · $1 / $2 E · $3/$4 Min. · Spiel $5-$6"],
    [/^Ataque 10': (\d+)-(\d+)$/, "Angriff 10': $1-$2"],
    [/^Índice AD de Ataque por minuto\. Ataque de los últimos 10 minutos: (.+) (\d+) %, (.+) (\d+) %\.$/, 'AD-Angriffsindex pro Minute. Angriff der letzten 10 Minuten: $1 $2 %, $3 $4 %.'],
    [/^Sin actividad observada en los últimos 10 minutos \((\d+)\/(\d+) leídos\)$/, 'Keine beobachtete Aktivität in den letzten 10 Minuten ($1/$2 gelesen)'],
    [/^Datos incompletos en los últimos 10 minutos \((\d+)\/(\d+) leídos\)$/, 'Unvollständige Daten in den letzten 10 Minuten ($1/$2 gelesen)'],
    [/^Gol (\d+'(?:\+\d+)?) · (.+)$/, 'Tor $1 · $2'], [/^Roja (\d+'(?:\+\d+)?) · (.+)$/, 'Rot $1 · $2'], [/^Amarilla (\d+'(?:\+\d+)?) · (.+)$/, 'Gelb $1 · $2'],
    [/^Gol anulado \(VAR\) (\d+'(?:\+\d+)?) · (.+)$/, 'Aberkanntes Tor (VAR) $1 · $2'],
    [/^Agregar a favoritos: (.+)$/, 'Zu Favoriten hinzufügen: $1'], [/^Quitar de favoritos: (.+)$/, 'Aus Favoriten entfernen: $1'],
    [/^Resumen de (.+)$/, 'Zusammenfassung von $1'], [/^Análisis de (.+)$/, 'Analyse von $1'], [/^Enfocar (.+)$/, 'Fokussieren: $1'],
    [/^Terminados hace poco \((\d+)\)$/, 'Kürzlich beendet ($1)'], [/^Empiezan pronto \((\d+)\)$/, 'Beginnen bald ($1)'],
    [/^(\d+) de (\d+) partidos cumplen$/, '$1 von $2 Spielen erfüllen die Regeln'],
    /* Lectura AD, frase por frase */
    [/^Al minuto (\d+|\?), (.+) y (.+) empatan (\d+)-(\d+)\.$/, 'In Minute $1 steht es zwischen $2 und $3 $4-$5.'],
    [/^Al minuto (\d+|\?), (.+) gana (\d+)-(\d+)\.$/, 'In Minute $1 führt $2 mit $3-$4.'],
    [/^Terminó (.+) (\d+)-(\d+) (.+)\.$/, 'Endstand: $1 $2-$3 $4.'],
    [/^Expulsados: (.+) (\d+), (.+) (\d+)\.$/, 'Platzverweise: $1 $2, $3 $4.'],
    [/^Remates: (.+) (\d+) \((\d+|–) al arco\) y (.+) (\d+) \((\d+|–) al arco\)\.$/, 'Schüsse: $1 $2 ($3 aufs Tor) und $4 $5 ($6 aufs Tor).'],
    [/^Posesión (\d+) % - (\d+) %\.$/, 'Ballbesitz $1 % - $2 %.'], [new RegExp(`^xG del proveedor: ${n} contra ${n}\\.$`), 'xG des Anbieters: $1 gegen $2.'],
    [/^En los últimos 10 minutos el ataque observado está parejo \((\d+)-(\d+)\)\.$/, 'In den letzten 10 Minuten ist der beobachtete Angriff ausgeglichen ($1-$2).'],
    [/^En los últimos 10 minutos ataca más (.+) \((\d+)-(\d+) en el Índice AD\)\.$/, 'In den letzten 10 Minuten greift $1 mehr an ($2-$3 im AD-Index).'],
    [/^Último dato del proveedor: (.+)\.$/, 'Letzte Anbieterdaten: $1.'],
    /* resumen de terminados */
    [/^Ganó (.+) (\d+)-(\d+) de local\.$/, '$1 gewann $2-$3 zu Hause.'], [/^Ganó (.+) (\d+)-(\d+) de visitante\.$/, '$1 gewann $2-$3 auswärts.'], [/^Terminó empatado (\d+)-(\d+)\.$/, 'Endete unentschieden $1-$2.'],
    [/^El gol que lo definió llegó al (\d+'(?:\+\d+)?)(.*)\.$/, 'Das entscheidende Tor fiel in Minute $1$2.'],
    [new RegExp(`^(.+) ganó con menos ocasiones claras: xG ${n} a ${n}\\.$`), '$1 gewann mit weniger klaren Chancen: xG $2 zu $3.'],
    [new RegExp(`^(.+) generó bastante más y no lo pudo ganar: xG ${n} a ${n}\\.$`), '$1 hat deutlich mehr herausgespielt und nicht gewonnen: xG $2 zu $3.'],
    [new RegExp(`^Las ocasiones fueron acordes al resultado: xG ${n} a ${n}\\.$`), 'Die Chancen passten zum Ergebnis: xG $1 zu $2.'],
    [new RegExp(`^Ataque observado del partido \\(Índice AD\\): (\\d+) % (.+), (\\d+) % (.+)\\.$`), 'Beobachteter Angriff im Spiel (AD-Index): $1 % $2, $3 % $4.'],
    [/^Brier (.+)$/, 'Brier $1'], [/^Modelo (.+) · sellado el (.+) · huella$/, 'Modell $1 · versiegelt am $2 · Fingerabdruck'],
    /* Prepartido */
    [/^Forma, del más reciente al más viejo: (.+)$/, 'Form, neueste zuerst: $1'], [/^Últ\. (\d+) · local\/visit\.(.*)$/, 'Letzte $1 · Heim/ausw.$2'], [/^Últ\. (\d+) · todos(.*)$/, 'Letzte $1 · alle$2'],
    [/^\(con xG: (\d+)\)$/, '(mit xG: $1)'],
    [new RegExp(`^: marcó ${n} goles por partido menos de lo que generó; (.+)$`), (m, a, b) => `: erzielte ${a} Tore pro Spiel weniger, als es herausgespielt hat; ${deDef(b)}`],
    [new RegExp(`^: marcó ${n} goles por partido más de lo que generó; (.+)$`), (m, a, b) => `: erzielte ${a} Tore pro Spiel mehr, als es herausgespielt hat; ${deDef(b)}`],
    [/^: marcó más o menos lo que generó; (.+)$/, (m, b) => `: erzielte etwa so viel, wie es herausgespielt hat; ${deDef(b)}`],
    [/^\(n (\d+) · goles (.+)\)$/, '(n $1 · Tore $2)'], [/^· empates (\d+) ·$/, '· Remis $1 ·'],
    [/^Cara a cara: no hay partidos entre ellos en nuestro registro(.*)\.$/, (m, d) => `Direkter Vergleich: keine Duelle in unserem Register${d.replace(' (desde ', ' (seit ')}.`],
    [/^Promedio de la liga: (.+) goles · \+2,5 (.+) · ambos (.+) · gana local (.+)$/, 'Ligadurchschnitt: $1 Tore · über 2,5 $2 · beide treffen $3 · Heimsieg $4'],
    [/^Muestra: (\d+) y (\d+) partidos(.*)$/, (m, a, b, r) => `Stichprobe: ${a} und ${b} Spiele${r.replace(' (local en casa, visitante afuera)', ' (Heimteam zu Hause, Gastteam auswärts)').replace(' · córners y tarjetas: ', ' · Ecken und Karten: ').replace(/ y (\d+)/, ' und $1').replace(' · hasta el ', ' · bis ')}`],
    [/^Equipos que juegan este día, ordenados por (.+)$/, 'Teams, die an diesem Tag spielen, sortiert nach $1'],
    [/^en ([A-ZÀ-Ý0-9].*)$/, 'bei $1'], [/^Promedios de (.+) por partido$/, 'Durchschnitte von $1 pro Spiel'],
    [/^Rango probable \(95 %\): (\d+)–(\d+) %$/, 'Wahrscheinlicher Bereich (95 %): $1–$2 %'],
    [/^Local (\d+) %, empate (\d+) %, visitante (\d+) %$/, 'Heim $1 %, Unentschieden $2 %, Gast $3 %'],
    [/^Goles por tramo de 15 minutos en (\d+) partidos con minuto de gol\. (.+)$/, 'Tore pro 15-Minuten-Abschnitt in $1 Spielen mit Torminute. $2'],
    [/^Goles por tramo de 15 minutos\. Arriba el local, abajo el visitante\. Barra llena: a favor; barra con borde: en contra\. Muestra: (\d+) y (\d+) partidos con minuto de gol\. (.+)$/, 'Tore pro 15-Minuten-Abschnitt. Oben Heim, unten Gast. Gefüllter Balken: erzielt; Balken mit Rand: kassiert. Stichprobe: $1 und $2 Spiele mit Torminute. $3'],
    [/^Estadísticas \(córners, tarjetas, remates\) en (\d+) de (\d+) partidos; xG en (\d+)\. Fuente: API-Football, cálculo propio\.$/, 'Statistiken (Ecken, Karten, Schüsse) in $1 von $2 Spielen; xG in $3. Quelle: API-Football, eigene Berechnung.'],
    [/^temporada (\d+) · n (\d+)$/, 'Saison $1 · n $2'], [/^Comparado con la temporada (\d+) \(n (\d+)\)\.$/, 'Verglichen mit der Saison $1 (n $2).'],
    [/^(\d+) partidos sin muestra suficiente para este dato \(no se muestran como cero\)\.$/, '$1 Spiele ohne ausreichende Stichprobe für diese Angabe (nicht als null angezeigt).'],
    [/^(\d+) ligas no tienen este dato \(no se muestran como cero\)\.$/, '$1 Ligen haben diese Angabe nicht (nicht als null angezeigt).'],
    [/^hoy (\d+)$/, 'heute $1'], [/^(.+) · hoy (\d+)$/, '$1 · heute $2'],
    /* Fuentes */
    [/^cada (\d+) h$/, 'alle $1 Std.'], [/^\(hace (.+) h\)$/, '(vor $1 Std.)'], [/^\(hace (\d+) min\)$/, '(vor $1 Min.)'], [/^\(hace (\d+) días\)$/, '(vor $1 Tagen)'],
    [/^Partidos que están en las dos fuentes \(football-data\.org para el modelo y API-Football para el resto\), del (.+) al (.+)\. Se cruzan por liga, horario y nombres de los equipos\.$/, 'Spiele, die in beiden Quellen vorkommen (football-data.org für das Modell und API-Football für den Rest), vom $1 bis $2. Zugeordnet nach Liga, Anstoßzeit und Teamnamen.'],
  ]);
  function deDef(b) {
    if (/^recibió más o menos lo que le generaron$/.test(b)) return 'kassierte etwa so viel, wie es zugelassen hat';
    let m = b.match(/^recibió (\d+(?:[.,]\d+)?) menos de lo que le generaron$/); if (m) return `kassierte ${m[1]} weniger, als es zugelassen hat`;
    m = b.match(/^recibió (\d+(?:[.,]\d+)?) más de lo que le generaron$/); if (m) return `kassierte ${m[1]} mehr, als es zugelassen hat`;
    return b;
  }
})();
