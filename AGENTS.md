# Instrucciones para desarrollo

## Arquitectura y convenciones

- Stack objetivo: Phaser 3, TypeScript y Vite. Guardar el progreso mediante checkpoints en LocalStorage. No añadir backend, cuentas ni almacenamiento remoto.
- Mantener código y nombres de archivos en inglés; textos de juego en español. Usar kebab-case en nuevas rutas de recursos. No renombrar recursos existentes sin actualizar referencias.
- Separar fuentes artísticas en art-source de recursos de ejecución en public/assets.
- Consultar docs/design/sprite-specification.md y los manifiestos de cada vestuario. Estos son contratos propios del proyecto, no formatos interpretados automáticamente por Phaser.
- Mantener el Game Shell como contenedor común del canvas, el HUD, los mandos y los diálogos. CSS asigna el espacio útil y Phaser FIT ajusta el tamaño visual. Reservar los cambios de resolución lógica para la carga del escenario.

## Arte y animaciones

- Usar sprites aprobados sin regenerarlos, recolorearlos o deformarlos sin autorización. Para nuevos turnarounds y walk cycles, tomar Casual Green Character Turnaround v2.0 (art-source/characters/paulina/turnaround/casual-green-approved.webp) y Sport Walk Cycle como referencias de identidad visual, proporciones y movimiento; preservar los atuendos aprobados. Para retratos, tomar Casual Green Portrait Set como referencia de estilo pixel art.
- Conservar las cuatro direcciones, 12 fotogramas, orden de filas y secuencias de animación definidos en sprite.json. Comprobar la alternancia real de brazos y piernas y el anclaje de los pies.
- Leer frameWidth, frameHeight, renderScale y origin del manifiesto, con los valores por defecto definidos en la especificación. No asumir que todas las texturas tienen 64 píxeles físicos por fotograma. Separar resolución física de tamaño lógico.
- Cargar retratos desde public/assets/characters/<characterId>/portraits/<outfitId>/ según portraits.json; usar las dimensiones lógicas para el diseño de interfaz.
- Conservar maestros y fidelidad visual; convertir realmente a WebP sin pérdida cuando se prepare arte de producción. Verificar formato, dimensiones, alfa y rutas; no basta renombrar extensiones.
- La colección de Paulina ya cuenta con los seis vestuarios: casual-green, sport, casual-brown, home-denim, travel y garden. Conservar todos sus recursos incorporados, incluido el turnaround v2.0 y el spritesheet técnico v3.0.0 de casual-green; no sustituir recursos ni cambiar sus manifiestos sin autorización. En v0.2.0 las partidas nuevas de producción comienzan en el capítulo I. El patio y el anexo siguen disponibles mediante el menú Prototipo técnico.
- Conservar los 30 retratos y los seis portraits.json aprobados sin modificaciones. No exigir igual resolución física: casual-green usa 96 × 96 px, sport 1254 × 1254 px y los otros cuatro vestuarios 512 × 512 px en producción; todos usan 96 × 96 px lógicos. Leer cada manifiesto y no reescalar ni regenerar archivos aprobados automáticamente. Usar logicalWidth/logicalHeight cuando existan; en casual-green usar width/height como valor por defecto.
- Evaluar consumo de memoria, escala, filtrado y colisiones en dispositivos reales. Evitar cargar todos los vestuarios y retratos de alta resolución si no son necesarios.

## Desarrollo y seguridad

- Probar teclado y controles táctiles, limpieza de entradas al perder foco y recuperación del último checkpoint al recargar.
- Verificar la pantalla completa del Game Shell, el resize y la rotación con un diálogo o la pausa abiertos. Comprobar F11 desde un navegador de escritorio y registrar por separado las comprobaciones emuladas.
- No incorporar fotografías originales, secretos ni documentos personales. No incluir contenido privado en logs, documentación pública o fixtures.
- No afirmar que existe una compilación, prueba o despliegue sin comprobarlo.
- Usar el prototipo técnico para las regresiones de los seis vestuarios, las cinco expresiones, el cambio de textura, las colisiones y los controles. Usar el catálogo de producción para los capítulos jugables. Usar rutas de ejecución relativas a la base de Vite, sin cargar art-source. Registrar discrepancias de accesorios, encuadre o pasos y pedir autorización antes de cambiar arte aprobado.

## Escenarios y progreso

- Declarar fondos, capas, colisiones e interacciones en el catálogo del escenario. Mantener la geometría separada de las imágenes. Usar los bocetos de art-source como referencia para adaptar la geometría al contrato de ejecución.
- Conservar las claves originales del prototipo y usar la ranura narrativa para producción. Validar cada guardado contra su catálogo, compartir preferencias y confirmar los reinicios en la ranura seleccionada.
- Marcar el texto narrativo provisional en la interfaz. Verificar que cada nuevo checkpoint se pueda restaurar y que los fragmentos se concedan una sola vez.

- En Chapter I: Narrative & Atmosphere, probar la lectura de guardados de v0.2.0 y v0.2.1 con Conexión mediante fixtures sintéticos. Conservar el respaldo hasta el siguiente guardado válido y conceder el fragmento una sola vez, incluso al presentar la ceremonia en una partida antigua.
- Documentar por incremento la verificación, los recursos provisionales y las decisiones. Verificar los cambios antes de confirmar cada responsabilidad con Conventional Commits. Registrar el hash después de crear el commit.
