# UX global, performance móvil, descubrimiento
Objetivo no medido: cumplir umbrales Core Web Vitals de Google p75 por móvil/escritorio: LCP <= 2.5s, INP <= 200ms, CLS <= 0.1. Fuente web.dev. Medir laboratorio y campo por separado.
- Ficha móvil con marcador y estado arriba, una métrica principal y origen visible, detalle progresivo. Skeleton con dimensiones reservadas. No bloquear vista si falta gráfica.
- Navegación de países por bandera + nombre, agrupación estable; lista grande virtualizada cuando convenga, filtros con persistencia y selector de fecha accesible.
- Charts: render solo visibles, agrupar series sin falsificar puntos, reducir animaciones, pausa accesible, no refrescar layout entero.
- Cache público por fixture/locale si licencia, no datos personales, validación y TTL por entidad. Actualizar exclusivamente panel cambiado. Evitar requests al proveedor por cada cliente.
- Presupuesto técnico interno propuesto: bundle inicial comprimido <= 250 KiB si el stack lo permite, medir antes de imponer; fuentes de sistema, activos de tamaño reservado y lazy loading. No prometer cifras de producción.
- PWA opcional: cache de shell únicamente; datos en vivo antigüos con estado explícito; actualizar con consentimiento, no esconder fecha.
## SEO internacional
Google recomienda URLs distintas por idioma, anotaciones hreflang recíprocas y selector explícito. Proponer /es/, /pt-br/, /en/ bajo el mismo dominio; preservar rutas actuales con canonical/redirecciones solo después de auditoría. zh-Hans no publicar hasta autorizar China. Sitemap solo URLs 200 indexables, auto referencia/alternativas completas, canonical coherente, x-default apropiado, no crear traducciones vacías ni indexar combinaciones de filtros.
Páginas por país, competición, equipo y fixture solo si aportan contenido útil real, licenciable y actualizado. Título, descripción y fecha de actualización veraces, sin abundar en páginas duplicadas. No afirmar rich results automáticos ni añadir schema de eventos sin cumplir directrices. No usar tráfico falso ni reseñas inventadas.
## Descubrimiento y negocio
Páginas públicas de metodología, datos y cobertura como prueba de transparencia. Contenido original en español sobre lectura de estadísticas, incertidumbre, ligas regionales y análisis futbolístico; localización humana en portugués e inglés. Piloto de usuarios por región V2 con análisis de uso consentido; retención real, no volumen ficticio. 
