# ADR 0001 · Checkpoints locales

**Estado** Aceptada desde v0.1.0 y ampliada en v0.2.0.

**Contexto** La partida se recupera tras recargar, cerrar y volver al mismo origen web. Las ranuras de progreso y las preferencias son estructuras JSON pequeñas. El juego se publica como un sitio estático.

**Decisión** Usar LocalStorage detrás de `SaveStorage`. Su API síncrona es suficiente para el volumen previsto y los checkpoints son operaciones puntuales. Guardar capítulo, escena, checkpoint, vestuario, dirección e hitos narrativos. Un número independiente de la versión del juego gobierna la migración. Una copia válida permite recuperación y la sesión funciona en memoria si se bloquea la escritura. Desde v0.2.0, cada catálogo tiene su ranura principal y su respaldo. El prototipo conserva las claves originales y las preferencias se comparten.

**Alternativas** IndexedDB ofrece transacciones, asíncronía y capacidad para volúmenes mayores. Es una opción si el juego incorpora varias ranuras o datos que sobrepasen el uso actual. El almacenamiento remoto exigiría un servicio y una política de identidad, y queda fuera de la arquitectura estática.

**Consecuencias** El origen, el perfil del navegador, las cuotas y las políticas del dispositivo delimitan la disponibilidad. El respaldo y el principal requieren escrituras independientes. Web Locks serializa escrituras donde está disponible. La comparación de instantáneas detecta cambios externos y protege contra la sustitución accidental en otra pestaña. La futura sustitución del adaptador debe preservar ese manejo de conflictos y validar la migración antes de retirar las claves existentes.

[Contrato de guardado](../../systems/save-system.md)
