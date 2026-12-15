# Guardado local

La sesión tiene un estado serializable con capítulo, área, checkpoint, vestuario, dirección, fragmentos, objetivos, eventos, objetos, flags, decisiones y finalización. La posición de restauración proviene de la definición del checkpoint. Entradas, animación, movimiento, diálogos abiertos, temporizadores y referencias de Phaser se reconstruyen al arrancar.

- `nuestra-historia:save` contiene el guardado actual.
- `nuestra-historia:save:backup` contiene el guardado válido anterior, si existe.
- `nuestra-historia:settings` contiene las preferencias y sobrevive a Nueva partida.

El sobre contiene `schemaVersion`, `gameVersion`, `savedAt` y `progress`. El esquema publicado es 1. La migración desde 0 se prueba con datos sintéticos que omiten colecciones de objetivos, eventos, objetos, flags y decisiones. Los campos se completan y se valida el catálogo antes de restaurar. Una versión futura se conserva y protege las escrituras de la sesión. Los guardados dañados permiten continuar desde un respaldo válido o confirmar una nueva partida.

Un checkpoint en memoria primero completa sus efectos narrativos. La escritura valida ese estado y copia al respaldo el principal válido antes de reemplazarlo. Si la escritura falla, se informa en el HUD y se puede seguir jugando. La recuperación desde respaldo conserva esa copia hasta el siguiente guardado exitoso. Al confirmar Nueva partida, el principal se escribe primero y luego se retira el respaldo. Un fallo en la retirada se comunica por separado.

La sesión compara las claves actuales con la instantánea observada y escucha cambios de otras pestañas. Cuando hay conflicto, puede seguirse jugando en memoria o volver al menú para cargar el guardado actualizado. Web Locks coordina las escrituras cuando el navegador lo admite. El respaldo sigue sujeto a la disponibilidad y cuota del navegador. [ADR 0001](../architecture/decisions/0001-local-checkpoints.md)
