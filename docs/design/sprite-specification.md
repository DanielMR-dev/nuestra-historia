# Contrato de recursos gráficos

## Estado y referencias artísticas
Los recursos de casual-green y sport están incorporados. Casual Green requiere una actualización visual autorizada, aún pendiente: tomar [Sport Walk Cycle](../../art-source/characters/paulina/spritesheets/sport/walk-master.webp) como referencia para rostro, proporciones y movimiento; mantener el top verde, pantalón beige y calzado blanco aprobados. Para retratos, tomar el [set maestro Casual Green](../../art-source/characters/paulina/portraits/casual-green) como referencia del estilo pixel art. No cambiar los recursos vigentes hasta aprobar sus sustitutos.

## Rutas y fuentes de verdad
Para cada personaje y vestuario:
- Arte conceptual: art-source/characters/<characterId>/concepts/.
- Turnaround: art-source/characters/<characterId>/turnaround/.
- Hojas maestras y alternativas: art-source/characters/<characterId>/spritesheets/<outfitId>/.
- Retratos maestros: art-source/characters/<characterId>/portraits/<outfitId>/.
- Hoja de ejecución y manifiesto: public/assets/characters/<characterId>/<outfitId>/walk.webp y sprite.json.
- Retratos y manifiesto: public/assets/characters/<characterId>/portraits/<outfitId>/.

Los JSON son contratos propios del proyecto. Los valores actuales prevalecen sobre los objetivos de futuras revisiones.

## Spritesheets vigentes
| Propiedad | Casual Green | Sport |
|---|---|---|
| Versión | 2.0.0 | 1.1.0 |
| Hoja física | 192 × 256 | 1152 × 1536 |
| Celda física | 64 × 64 | 384 × 384 |
| Celda lógica | 64 × 64 (valor por defecto) | 64 × 64 |
| Escala de render | 1 (valor por defecto) | 1/6 |
| Cuadrícula | 3 × 4 | 3 × 4 |
| Fotogramas | 12 | 12 |
| FPS | 8 | 8 |
| Origen normalizado propuesto | (0.5, 0.9375), no declarado aún | (0.5, 0.9375), declarado |
| Textura | walk.webp | walk.webp |

Manifiestos: [casual-green](../../public/assets/characters/paulina/casual-green/sprite.json) y [sport](../../public/assets/characters/paulina/sport/sprite.json).

| Dirección | Paso A | Reposo | Paso B | Secuencia |
|---|---:|---:|---:|---|
| Abajo | 0 | 1 | 2 | 0, 1, 2, 1 |
| Izquierda | 3 | 4 | 5 | 3, 4, 5, 4 |
| Derecha | 6 | 7 | 8 | 6, 7, 8, 7 |
| Arriba | 9 | 10 | 11 | 9, 10, 11, 10 |

Repetición -1, margen y separación 0. El reposo es el fotograma central de cada fila.

## Retratos vigentes
| Propiedad | Casual Green | Sport |
|---|---|---|
| Versión | 1.0.0 | 1.1.0 |
| Resolución de producción | 96 × 96 | 1254 × 1254 |
| Resolución lógica | 96 × 96 (valor por defecto) | 96 × 96 |
| Expresión por defecto | neutral | neutral |

Expresiones: neutral, happy, curious, thoughtful, surprised. Los nombres y tamaños se leen de [portraits.json de casual-green](../../public/assets/characters/paulina/portraits/casual-green/portraits.json) y [portraits.json de sport](../../public/assets/characters/paulina/portraits/sport/portraits.json). Los cinco retratos maestros de cada vestuario se conservan en art-source; no deben regenerarse ni reducirse innecesariamente.

## Estándar objetivo para próximos recursos
- Preferir celdas físicas de 384 × 384 (hoja 1152 × 1536) y tamaño lógico 64 × 64; conservar detalle nativo sin deformación. Este estándar es objetivo, no reemplaza automáticamente el manifiesto de casual-green.
- Conservar retratos maestros a 1254 × 1254 y usar 96 × 96 como tamaño lógico inicial; validar encuadre y legibilidad en la interfaz. La actualización de los retratos de producción de casual-green está pendiente.
- Usar WebP real, preferiblemente sin pérdida, con transparencia alfa; conservar originales. No renombrar PNG como WebP. La corrección de cinco conceptos y el turnaround sport se entregará separadamente y debe incorporarse antes de darla por completada.
- Las versiones de 32 y 64 píxeles de art-source son alternativas, no texturas de producción de sport.

## Integración en Phaser (pendiente)
1. Leer sprite.json; cargar la textura con frameWidth y frameHeight físicos, margin=0 y spacing=0. Validar sheetWidth=columns*frameWidth y sheetHeight=rows*frameHeight.
2. Si no existen logicalFrameWidth y logicalFrameHeight, usar las dimensiones físicas. Si no existe renderScale, calcular logicalFrameWidth/frameWidth (exigir escala uniforme). Para origin ausente, usar como valor inicial (0.5, 0.9375), sujeto a prueba de anclaje.
3. Aplicar la escala y crear las animaciones declaradas. Mantener colisiones y movimiento en unidades lógicas; ajustar hitboxes y anclajes tras pruebas.
4. Cargar retratos por expresión con sus dimensiones físicas y mostrar a tamaño lógico (logicalWidth/logicalHeight o, si faltan, width/height). No confundir tamaño de textura con tamaño visible.
5. Usar pixelArt y evaluar filtrado nearest, legibilidad, densidad de píxeles y escala de cámara en escritorio y móvil. Una textura grande no garantiza más detalle cuando se muestra a tamaño reducido.
6. Cargar recursos por escena o vestuario y liberar los que no se usen: la compresión WebP no reduce el coste RGBA de una textura decodificada. Validar rendimiento y memoria, especialmente en móvil.

## Validación y privacidad
Verificar formato real, dimensiones, alfa, celdas no vacías, alternancia de pasos, alineación, coherencia de los manifiestos y apariencia en ejecución. No se han realizado todavía pruebas en Phaser. Mantener fotografías originales y documentos personales fuera del repositorio y del sitio estático.
