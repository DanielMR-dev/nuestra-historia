# Instrucciones para desarrollo

## Arquitectura y convenciones
- Stack objetivo: Phaser 3, TypeScript y Vite. No añadir backend, cuentas ni persistencia de la partida.
- Mantener código y nombres de archivos en inglés; textos de juego en español. Usar kebab-case en nuevas rutas de recursos. No renombrar recursos existentes sin actualizar referencias.
- Separar fuentes artísticas en art-source de recursos de ejecución en public/assets.
- Consultar docs/design/sprite-specification.md y los manifiestos de cada vestuario. Estos son contratos propios del proyecto, no formatos interpretados automáticamente por Phaser.

## Arte y animaciones
- Usar sprites aprobados sin regenerarlos, recolorearlos o deformarlos sin autorización. Para nuevos turnarounds y walk cycles, tomar Sport Walk Cycle como referencia de identidad visual; preservar los atuendos aprobados. Para retratos, tomar Casual Green Portrait Set como referencia de estilo pixel art.
- Conservar las cuatro direcciones, 12 fotogramas, orden de filas y secuencias de animación definidos en sprite.json. Comprobar la alternancia real de brazos y piernas y el anclaje de los pies.
- Leer frameWidth, frameHeight, renderScale y origin del manifiesto, con los valores por defecto definidos en la especificación. No asumir que todas las texturas tienen 64 píxeles físicos por fotograma. Separar resolución física de tamaño lógico.
- Cargar retratos desde public/assets/characters/<characterId>/portraits/<outfitId>/ según portraits.json; usar las dimensiones lógicas para el diseño de interfaz.
- Conservar maestros y fidelidad visual; convertir realmente a WebP sin pérdida cuando se prepare arte de producción. Verificar formato, dimensiones, alfa y rutas; no basta renombrar extensiones.
- No sustituir la versión de casual-green vigente ni cambiar sus manifiestos hasta aprobar y empaquetar los nuevos recursos.
- Evaluar consumo de memoria, escala, filtrado y colisiones en dispositivos reales. Evitar cargar todos los vestuarios y retratos de alta resolución si no son necesarios.

## Desarrollo y seguridad
- Probar teclado y controles táctiles, limpieza de entradas al perder foco y reinicio al recargar.
- No incorporar fotografías originales, secretos ni documentos personales. No incluir contenido privado en logs, documentación pública o fixtures.
- No afirmar que existe una compilación, prueba o despliegue sin comprobarlo.
- Introducir el código en un prototipo pequeño antes de ampliar escenarios.
