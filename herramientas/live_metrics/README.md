# Contrato neutral de métricas en vivo (ZIP Maestro V3, V3-02 y V3-04)

- `contrato.py`: MetricPoint y validación. Un nulo nunca pasa a cero, no se deduce período ni tiempo añadido, las revisiones en conflicto se sacan de la serie y quedan registradas. Basado en el laboratorio 02_LAB_TECNICO de la orden V3.
- `adaptador_apifootball.py`: fuente actual. Lee las fotos de `vivo_af_hist` (formato compacto `[tipo, local, visitante]`). Unidad `acumulado`, sin período (`periodo_no_informado`). Probado el 19-dic con un partido real: 15 fotos, 30 puntos, 0 rechazos.
- `adaptador_sportmonks.py`: Pressure Index. `HABILITADO = False`, no hace consultas. Solo se activa con OK escrito de FAVIO.

Pruebas (datos sintéticos, sin red): desde la raíz del repo
`python3 -I -c "import sys; sys.path.insert(0,'.'); import unittest; unittest.main(module='herramientas.live_metrics.test_live_metrics')"`
