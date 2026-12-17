# Guardado local

La sesión tiene un estado serializable con capítulo, área, checkpoint, vestuario, dirección, fragmentos, objetivos, eventos, objetos, flags, decisiones y finalización. La posición de restauración proviene de la definición del checkpoint. Entradas, animación, movimiento, diálogos abiertos, temporizadores y referencias de Phaser se reconstruyen al arrancar.

| Uso                      | Clave principal               | Respaldo                             |
| ------------------------ | ----------------------------- | ------------------------------------ |
| Capítulos de producción  | `nuestra-historia:story:save` | `nuestra-historia:story:save:backup` |
| Prototipo técnico v0.1.0 | `nuestra-historia:save`       | `nuestra-historia:save:backup`       |

`nuestra-historia:settings` contiene las preferencias compartidas y sobrevive a los reinicios. Las claves pertenecen al origen del sitio.

En v0.2.0, el menú principal abre la ranura narrativa. Para retomar un guardado de v0.1.0, abre **Prototipo técnico** y elige **Continuar**. La transición es reversible desde el menú y conserva las claves del prototipo en su formato original. Una reinstalación de v0.1.0 en el mismo origen puede volver a leerlas. Cada reinicio confirmado afecta a la ranura seleccionada.

El sobre contiene `schemaVersion`, `gameVersion`, `savedAt` y `progress`. El esquema publicado es 1. La migración desde 0 se prueba con datos sintéticos que omiten colecciones de objetivos, eventos, objetos, flags y decisiones. Los campos se completan y se valida el progreso contra el catálogo de la ranura antes de restaurar. Una versión futura se conserva y protege las escrituras de la sesión. Los guardados dañados permiten continuar desde un respaldo válido o confirmar una nueva partida.

Un checkpoint en memoria primero completa sus efectos narrativos. La escritura valida ese estado y copia al respaldo el principal válido antes de reemplazarlo. Si la escritura falla, se informa en el HUD y se puede seguir jugando. La recuperación desde respaldo conserva esa copia hasta el siguiente guardado exitoso. Al confirmar Nueva partida, el principal se escribe primero y luego se retira el respaldo. Un fallo en la retirada se comunica por separado.

La sesión compara las claves actuales con la instantánea observada y escucha cambios de otras pestañas. Cuando hay conflicto, puede seguirse jugando en memoria o volver al menú para cargar el guardado actualizado. Web Locks coordina las escrituras por ranura cuando el navegador lo admite. El respaldo sigue sujeto a la disponibilidad y cuota del navegador. [ADR 0001](../architecture/decisions/0001-local-checkpoints.md)

La compatibilidad de Conexión reconoce el evento, objetivo y fragmento originales junto al antiguo checkpoint de Brasil. Cuando el catálogo exige hitos nuevos en ese checkpoint, la lectura recupera el punto del primer mensaje con las mismas coordenadas seguras, el vestido y la dirección guardados. Se conserva el fragmento. La lectura valida el resultado y deja los datos originales en disco hasta la siguiente escritura confirmada. El esquema sigue siendo 1.
