# Contrato de recursos gráficos

## Paulina — casual-green (v2.0.0)
La hoja de producción prevista es `public/assets/characters/paulina/casual-green/walk.webp`, WebP RGBA, 192 × 256 px, 3 columnas por 4 filas, 64 × 64 px por frame, sin margen ni separación. La versión alternativa de 32 px y los maestros se conservan en art-source.

| Dirección | Paso A | Reposo | Paso B |
|---|---:|---:|---:|
| Abajo | 0 | 1 | 2 |
| Izquierda | 3 | 4 | 5 |
| Derecha | 6 | 7 | 8 |
| Arriba | 9 | 10 | 11 |

Ciclo A, reposo, B, reposo; 8 FPS. El JSON contiguo describe el contrato de datos propio del proyecto; Phaser no lo interpreta automáticamente.

## Inventario de imágenes pendientes de incorporar
| Ruta relativa al repositorio | Dimensiones | SHA-256 del archivo original |
|---|---|---|
| art-source/characters/paulina/concepts/master-approved.webp | 1086 × 1448 | 91d8eee4cd4b598de1c62836ee12f1c2f12dfb18de3a81fe2de0b599f2bf1767 |
| art-source/characters/paulina/turnaround/turnaround-approved.webp | 2048 × 682 | 909028f7f45d1f215253e79472aea621f893eea36e9531d6d6a81957c3426951 |
| art-source/characters/paulina/spritesheets/casual-green/walk-master.webp | 1086 × 1448 | 92780d08c6cbc3fb9ac300ac1f504c536ade44beb9221ab3641584e75543c721 |
| art-source/characters/paulina/spritesheets/casual-green/walk-32.webp | 96 × 128 | 8948787c4ced08885cd4f18a82f8a2dd1456c15a3bcfa81ac95137dbbd99c71a |
| public/assets/characters/paulina/casual-green/walk.webp | 192 × 256 | 597af758d94b00a63d5384fdc60cc55e17879f3cb452fa4b6a891bc95c7fb89e |

Las cinco imágenes de referencia se verificaron localmente con transparencia RGBA. La hoja de producción contiene 12 celdas no vacías. Falta incorporar los archivos binarios y verificar su animación y colisiones en Phaser. No sustituir ni regenerar el arte aprobado sin autorización.

## Integración
Cargar walk.webp con frameWidth y frameHeight de 64, margin y spacing de 0. Habilitar pixelArt y evitar filtrado suavizado. Validar escala visual, anclaje y colisiones en el juego antes de fijar estos valores.

## Privacidad
Mantener fotografías originales y documentos personales fuera del repositorio y del sitio estático. Revisar la visibilidad del repositorio antes de incorporar material personal.
