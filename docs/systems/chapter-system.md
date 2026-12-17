# Capítulos y checkpoints

Cada catálogo declara capítulos con ID, título, escenario inicial, vestuario, objetivos, diálogos, fragmentos, eventos y condiciones. El capítulo puede declarar cinemáticas de inicio y resumen, checkpoints inicial y final y un capítulo siguiente. El patio y el anexo se mantienen en el catálogo del prototipo.

La escena declara dimensiones lógicas, fondo, capas, sólidos, interactuables y ambiente. Los datos de luces, teléfono, objetivos del HUD y rutas condicionadas se evalúan sobre el progreso. Las interacciones se seleccionan por distancia y desempate de ID. Los puntos de restauración y las visitas temporales usan coordenadas seguras separadas del arte.

| Checkpoint                   | Momento de confirmación                           |
| ---------------------------- | ------------------------------------------------- |
| `chapter-01-bedroom-start`   | Habitación inicial cargada tras la introducción.  |
| `chapter-01-first-message`   | Primera conversación y objetivo de lectura.       |
| `chapter-01-boxing-memory`   | Regreso del recuerdo con vestuario previo.        |
| `chapter-01-mutual-interest` | Conversación iniciada por Paulina.                |
| `chapter-01-colombia`        | Fin de los planos nocturnos y regreso a Brasil.   |
| `chapter-01-video-call`      | Propuesta y llamada simulada completadas.         |
| `chapter-01-connection`      | Ceremonia completada y Conexión en el inventario. |
| `chapter-01-completed`       | Reflexión final y finalización del capítulo I.    |

Una cinemática declara pasos y acciones finales. Estas acciones se confirman cuando termina la secuencia. La omisión visual mantiene las acciones necesarias. Cancelar o recargar conserva el checkpoint anterior en disco. La entrada con Sport y la salida del gimnasio son temporales. La habitación de Brasil se restaura antes de guardar ese recuerdo. El vestuario manual se captura en el siguiente checkpoint, y la posición de recarga proviene de su definición.

Los títulos en `plannedChapters` pueden aparecer en el cierre. Los destinos jugables requieren una definición de capítulo, una escena y un checkpoint de entrada seguros. Para incorporar el capítulo II, trasladar su ID de `plannedChapters` a los capítulos jugables, condicionarlo a `completed-chapter` del capítulo I y ofrecer el avance desde el resumen con `advance-chapter`. Las partidas en `chapter-01-completed` abrirán ese resumen y conservarán el inventario y los hitos previos.

El catálogo valida referencias, condiciones y ciclos en diálogos, capítulos y efectos encadenados de fragmentos. El prototipo conserva `prototype-start`, `prototype-fragment` y `prototype-annex`. [Guardado local](save-system.md) · [Diálogos](dialogue-system.md)
