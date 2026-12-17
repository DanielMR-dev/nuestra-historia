# Capítulos y checkpoints

Cada catálogo declara capítulos con ID, título, orden, escenario, vestuario, checkpoint inicial, objetivos, diálogos, fragmentos, eventos, condiciones y capítulo siguiente opcional. `production.json` abre el capítulo I y `prototype.json` conserva el patio y el anexo. Los dos catálogos usan los mismos tipos y motor narrativo.

Un escenario declara dimensiones lógicas, sólidos e interactuables. Puede declarar un fondo con ruta pública y dimensiones, además de capas opcionales con coordenadas y profundidad. La configuración ambiental permite seleccionar el color de cámara y la música. En la habitación, la noche forma parte del fondo, la música queda apagada y el celular usa un sonido breve de la aplicación. La geometría del borrador se trasladó al catálogo. El modo de depuración muestra los cuerpos invisibles y los radios de interacción.

Un interactuable lleva ID, radio, orientación y condiciones opcionales, y una acción. Se selecciona por distancia y desempate de ID. Los triggers se activan al entrar en su radio.

Un checkpoint asocia un ID estable con capítulo, escenario, coordenadas de los pies, dirección, condiciones, vestuario opcional y acciones de entrada. El vestuario manual se captura en el siguiente checkpoint. La posición y orientación de restauración provienen de la definición del checkpoint.

| Checkpoint de producción   | Cuándo se guarda                     | Aparición                |
| -------------------------- | ------------------------------------ | ------------------------ |
| `chapter-01-bedroom-start` | Después de preparar la habitación    | (320, 290), hacia abajo  |
| `chapter-01-connection`    | Al cerrar el chat y obtener Conexión | (526, 224), hacia arriba |

Al conceder `connection`, sus acciones registran el evento `first-conversation-read` y el objetivo `read-first-conversation` antes de escribir el checkpoint. Los tres hitos son condiciones de restauración de ese checkpoint. Los fragmentos, eventos, objetos y objetivos son idempotentes.

El prototipo conserva sus puntos `prototype-start`, `prototype-fragment` y `prototype-annex`, incluidos sus objetivos y cinemática de prueba. [Guardado local](save-system.md) · [Diálogos](dialogue-system.md)

Los títulos en `plannedChapters` pueden aparecer en el cierre. Para habilitar un destino, trasladar su ID a un capítulo jugable con escena y checkpoint inicial válidos. El catálogo valida los destinos de acciones, las condiciones y los ciclos en diálogos, capítulos y efectos encadenados de fragmentos.

Una cinemática puede declarar pasos de pantalla y acciones finales. El controlador devuelve esas acciones al terminar o al omitir una secuencia que lo permite. Cancelar descarta el resultado. Las cinemáticas antiguas que solo declaran un diálogo siguen usando su presentación original.
