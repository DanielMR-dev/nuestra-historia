# Desarrollo del capítulo I

| Fecha (Bogotá) | Incremento        | Estado | Archivos y decisiones                                                                                                                             | Verificación y pendientes                                                                                                                        |
| -------------- | ----------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-17     | Auditoría y guion | Tested | Base limpia `2350cc0`, versión 0.2.1. Se definieron el recorrido, la procedencia editorial y la separación entre las ranuras narrativa y técnica. | Línea base de 35 pruebas Vitest y 17 Playwright, validación de arte, comprobaciones estáticas y build. Siguiente incremento, catálogo narrativo. |

El build de referencia informa del tamaño del bundle de Phaser. Playwright requiere acceso local a los puertos de Vite y, en este entorno, las bibliotecas NSPR, NSS y ALSA extraídas en una carpeta temporal. Quedan pendientes el arte definitivo de Daniel, el gimnasio, la habitación de Colombia y el cristal, la aprobación editorial y las comprobaciones físicas.

## Catálogo narrativo

2026-12-17 · Tested · `story.ts`, catálogo de producción y pruebas unitarias. Se incorporaron títulos planificados y validación de referencias, condiciones y ciclos. Se verificó con `npm run check`. Siguiente incremento, compatibilidad de guardados.

## Compatibilidad de guardados

2026-12-17 · Tested · `save.ts` y catálogo. Un checkpoint histórico puede recuperarse en el punto seguro del primer mensaje sin modificar el respaldo. Fixtures sintéticos de ambas versiones en `npm run check`. Siguiente incremento, controlador cinematográfico.

## Cinemáticas

2026-12-17 · Tested · Controlador de secuencias, diálogo del Game Shell y catálogo. Pruebas de avance, omisión y cancelación con `npm run check`. Siguiente incremento, introducción.

## Introducción

2026-12-17 · Tested · Catálogo, Game Shell y arranque. La introducción se puede avanzar u omitir y el punto inicial se guarda después de cargar Brasil. Verificación estática, unitaria y Playwright en producción. Siguiente incremento, ambientación.

## Habitación nocturna

2026-12-17 · Tested · Luces y estrellas en coordenadas del mundo, ajuste de efectos y observaciones de cama, computador y armario. La geometría y el fondo de Brasil se conservan. Se verificaron catálogo y posiciones con `npm run check`. Siguiente incremento, notificación.

## Aviso del celular

2026-12-17 · Tested · Aviso en el HUD y junto al celular, disparado por exploración o primera interacción. El aviso se reconstruye al continuar y se limpia al leer el mensaje. Temporizador verificado con `npm run check`. Siguiente incremento, interfaz de chat.

## Presentación de chat

2026-12-17 · Tested · Encabezado, separadores, estilos configurables, procedencia y lectura del historial. `npm run check` verificó el contrato y la presentación existía en los recorridos de chat. Siguiente incremento, conversación iniciada por Daniel.

## Primer intercambio

2026-12-17 · Tested · Los seis mensajes recreados se guardan en `chapter-01-first-message` cuando termina el chat. El historial permite releerlos. Se verificaron la restauración y la reserva del fragmento mediante `npm run check` y los recorridos de chat. Siguiente incremento, recuerdo del gimnasio.

## Recuerdo del gimnasio

2026-12-17 · Tested · Biblioteca, escenario temporal, Sport y regreso seguro. El maestro PNG y el WebP sin pérdida son una representación provisional original de 640 × 384 px. El escenario comparte la instancia Phaser. Catálogo, carga y restauración comprobados con `npm run check` y Playwright. Siguiente incremento, interés mutuo.

## Interés mutuo

2026-12-17 · Tested · El celular desbloquea un segundo chat, iniciado por Paulina, después del recuerdo. El estilo WhatsApp es editorial y el separador marca el paso del tiempo. Condiciones y checkpoint probados con `npm run check`. Siguiente incremento, Colombia.

## Colombia

2026-12-17 · Tested · Planos sucesivos de Brasil y Colombia para conservar el encuadre en móvil. La habitación y la silueta son provisionales, con maestro PNG y fondo WebP sin pérdida de 640 × 384 px. La composición usa el Game Shell y deja a Paulina como personaje jugable. Se verificaron recursos y destino mediante `npm run check`. Siguiente incremento, videollamada.

## Videollamada

2026-12-17 · Tested · La propuesta recreada de Paulina abre la llamada simulada con nombre, retrato y silueta provisional. La interfaz usa únicamente recursos locales y confirma los acontecimientos juntos tras terminar. Se verificaron las condiciones del guardado con `npm run check`. Siguiente incremento, ceremonia.

## Ceremonia de Conexión

2026-12-17 · Tested · Cristal rosa y violeta, sonido y destellos independientes. Catálogo y pruebas protegen la entrega de Conexión hasta después de la llamada. Las partidas antiguas ven la ceremonia sin recibir una copia. Se verificaron el WebP con alfa, la idempotencia y el checkpoint con `npm run check`. Siguiente incremento, cierre.

## Cierre

2026-12-17 · Tested · La salida presenta la reflexión, registra `chapter-01-completed` y abre el resumen con el título del capítulo II. La restauración abre el resumen desde Brasil. Se verificó con `npm run check`. Siguiente incremento, audio.

## Audio procedural

2026-12-17 · Tested · Ocho perfiles narrativos y perfil de prototipo, motivo compartido, señales de mensajes y mezcla con tres buses. El planificador se detiene en pausa o pestaña oculta. La síntesis se considera provisional. Siguiente incremento, pulido y regresión integral.

## Controles y foco de las cinemáticas

2026-12-17 · Tested · Pausa sobre la cinemática, retorno de foco y Fullscreen API accesible desde los modales. La configuración de movimiento reducido se aplica al retomar. Se verificaron los controles con `npm run check` y Playwright. Siguiente incremento, recorrido completo.

## Regresión transversal

2026-12-17 · Tested · El recorrido automatizado prueba los ocho actos, la ausencia de permisos multimedia, la recarga en una llamada, la restauración final, la Fullscreen API con una cinemática y el respaldo narrativo de v0.2.1. Las capturas se escriben en los artefactos de Playwright. Siguiente incremento, documentación final y versión.

## Documentación de entrega

2026-12-17 · Tested · Se actualizaron la guía, los contratos de capítulos y diálogos, los pendientes y el inventario de arte. La aprobación editorial, el arte definitivo, la duración de lectura y las comprobaciones en dispositivos físicos siguen pendientes del propietario. Siguiente incremento, versión y verificación final.

## Verificación de v0.3.0

2026-12-17 · Completed · Versión local actualizada en el manifiesto y su lockfile. `npm run check` pasó con 53 pruebas Vitest, `npm run build` generó `dist` y `npm run test:e2e` pasó con 21 pruebas, incluido el build en `/prototipo/`. La comparación con la base confirmó que el arte aprobado permanece intacto. Los 50 archivos de recursos comparados coinciden byte a byte con el build.

Las capturas del recorrido se generan en `test-results/`. La Fullscreen API pasó en Chromium con diálogo, pausa y cinemática abiertos. La prueba separada de F11 quedó pendiente por el foco y el socket X11 en este entorno. Continúan pendientes las comprobaciones físicas, la aprobación editorial y artística y la medición de duración. El build mantiene el aviso de tamaño del bundle de Phaser.
