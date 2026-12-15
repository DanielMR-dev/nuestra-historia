# Contrato de recursos gráficos

## Estado y referencias artísticas

Los seis vestuarios de Paulina están incorporados: casual-green, sport, casual-brown, home-denim, travel y garden. Los conceptos, turnarounds, ciclos y hojas técnicas están disponibles; los 30 retratos han sido aprobados por el usuario. La disponibilidad del arte no equivale a validación integral de coherencia visual ni de ejecución. Casual Green dispone de su [Character Turnaround v2.0](../../art-source/characters/paulina/turnaround/casual-green-approved.webp), Walk Cycle v2.0 y spritesheet técnico v3.0.0. Utilizar el nuevo turnaround y el [Sport Walk Cycle](../../art-source/characters/paulina/spritesheets/sport/walk-master.webp) como referencias de identidad visual, proporciones y movimiento; conservar el vestuario aprobado. Para retratos, tomar el [set maestro Casual Green](../../art-source/characters/paulina/portraits/casual-green) como referencia del estilo pixel art. Los retratos actuales y sus manifiestos se conservan sin cambios por decisión del proyecto. La revisión artística integral de las animaciones sigue pendiente. El prototipo carga las hojas y los retratos según los manifiestos.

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

| Vestuario    | Versión técnica | Manifiesto                                                                     |
| ------------ | --------------- | ------------------------------------------------------------------------------ |
| casual-green | 3.0.0           | [sprite.json](../../public/assets/characters/paulina/casual-green/sprite.json) |
| sport        | 1.1.0           | [sprite.json](../../public/assets/characters/paulina/sport/sprite.json)        |
| casual-brown | 1.0.0           | [sprite.json](../../public/assets/characters/paulina/casual-brown/sprite.json) |
| home-denim   | 1.0.0           | [sprite.json](../../public/assets/characters/paulina/home-denim/sprite.json)   |
| travel       | 1.0.0           | [sprite.json](../../public/assets/characters/paulina/travel/sprite.json)       |
| garden       | 1.0.0           | [sprite.json](../../public/assets/characters/paulina/garden/sprite.json)       |

Los seis manifiestos comparten el siguiente contrato:

| Propiedad          | Valor                         |
| ------------------ | ----------------------------- |
| Hoja física        | 1152 × 1536 px                |
| Celda física       | 384 × 384 px                  |
| Celda lógica       | 64 × 64 px                    |
| Escala de render   | 1/6                           |
| Cuadrícula         | 3 × 4                         |
| Fotogramas         | 12 por vestuario; 72 en total |
| FPS                | 8                             |
| Origen normalizado | (0.5, 0.9375)                 |
| Textura            | walk.webp                     |

| Dirección | Paso A | Reposo | Paso B | Secuencia     |
| --------- | -----: | -----: | -----: | ------------- |
| Abajo     |      0 |      1 |      2 | 0, 1, 2, 1    |
| Izquierda |      3 |      4 |      5 | 3, 4, 5, 4    |
| Derecha   |      6 |      7 |      8 | 6, 7, 8, 7    |
| Arriba    |      9 |     10 |     11 | 9, 10, 11, 10 |

Repetición -1, margen y separación 0. El reposo es el fotograma central de cada fila.

## Retratos vigentes

| Vestuario    | Versión | Resolución física de producción | Resolución lógica        | Manifiesto                                                                                     |
| ------------ | ------- | ------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------- |
| casual-green | 1.0.0   | 96 × 96 px                      | 96 × 96 px (por defecto) | [portraits.json](../../public/assets/characters/paulina/portraits/casual-green/portraits.json) |
| sport        | 1.1.0   | 1254 × 1254 px                  | 96 × 96 px               | [portraits.json](../../public/assets/characters/paulina/portraits/sport/portraits.json)        |
| casual-brown | 1.0.0   | 512 × 512 px                    | 96 × 96 px               | [portraits.json](../../public/assets/characters/paulina/portraits/casual-brown/portraits.json) |
| home-denim   | 1.0.0   | 512 × 512 px                    | 96 × 96 px               | [portraits.json](../../public/assets/characters/paulina/portraits/home-denim/portraits.json)   |
| travel       | 1.0.0   | 512 × 512 px                    | 96 × 96 px               | [portraits.json](../../public/assets/characters/paulina/portraits/travel/portraits.json)       |
| garden       | 1.0.0   | 512 × 512 px                    | 96 × 96 px               | [portraits.json](../../public/assets/characters/paulina/portraits/garden/portraits.json)       |

Expresiones: neutral, happy, curious, thoughtful, surprised. Expresión por defecto: neutral. Hay cinco retratos maestros y cinco de producción por vestuario (30 retratos distintos y 60 archivos). Los 20 retratos de casual-brown, home-denim, travel y garden tienen copias idénticas entre art-source y public, WebP sin pérdida con alfa y dimensiones de 512 × 512 px. Sport conserva sus copias idénticas de alta resolución y Casual Green conserva su versión de producción de 96 × 96 px. No regenerar ni reescalar automáticamente el arte aprobado.

## Estándar para próximos recursos

- Preferir celdas físicas de 384 × 384 (hoja 1152 × 1536) y tamaño lógico 64 × 64; conservar detalle nativo sin deformación. Los seis manifiestos vigentes declaran este contrato. Leer siempre el manifiesto correspondiente.
- Conservar los retratos maestros y de producción aprobados, sin regeneración, ampliación ni reducción automática. Las resoluciones físicas vigentes de casual-green (96 × 96), sport (1254 × 1254) y los cuatro vestuarios restantes (512 × 512) son válidas; todos comparten tamaño lógico de 96 × 96. Para futuros vestuarios, definir resolución física según el arte aprobado, legibilidad y rendimiento; no exigir uniformidad física.
- Usar WebP real, preferiblemente sin pérdida, con transparencia alfa; conservar originales. No renombrar PNG como WebP. La corrección de las seis fuentes y del nuevo turnaround de casual-green ya está incorporada.
- Las versiones walk-32.webp y walk-64.webp de art-source son alternativas de los seis vestuarios, no sus texturas de producción.
- Validar en el prototipo la alternancia de brazos y piernas, en especial las poses laterales, y la altura visual entre vestuarios antes de ampliar la producción. Revisar coherencia de prendas y accesorios entre conceptos, turnarounds, ciclos y retratos (incluidas las diferencias previamente observadas de diadema, chaqueta, top y flores); no cambiar el arte sin autorización.

## Integración en Phaser

1. Leer sprite.json; cargar la textura con frameWidth y frameHeight físicos, margin=0 y spacing=0. Validar sheetWidth=columns*frameWidth y sheetHeight=rows*frameHeight.
2. Si no existen logicalFrameWidth y logicalFrameHeight, usar las dimensiones físicas. Si no existe renderScale, calcular logicalFrameWidth/frameWidth (exigir escala uniforme). Para origin ausente, usar como valor inicial (0.5, 0.9375), sujeto a prueba de anclaje.
3. Aplicar la escala y crear las animaciones declaradas. Utilizar identificadores de textura y animación únicos por personaje y vestuario; al cambiar de vestuario, mantener posición, dirección y estado de movimiento. Mantener colisiones y movimiento en unidades lógicas; ajustar hitboxes y anclajes tras pruebas.
4. Cargar retratos por expresión con sus dimensiones físicas y mostrar a tamaño lógico (logicalWidth/logicalHeight o, si faltan, width/height). No confundir tamaño de textura con tamaño visible.
5. Usar pixelArt y evaluar filtrado nearest, legibilidad, densidad de píxeles y escala de cámara en escritorio y móvil. Una textura grande no garantiza más detalle cuando se muestra a tamaño reducido.
6. Cargar recursos por escena o vestuario y liberar los que no se usen: la compresión WebP no reduce el coste RGBA de una textura decodificada. Validar rendimiento y memoria, especialmente en móvil.

## Validación y privacidad

Verificar formato real, dimensiones, alfa, celdas no vacías, alternancia de pasos, alineación, coherencia de los manifiestos y apariencia en ejecución. El prototipo debe cubrir los seis vestuarios, las cuatro direcciones y las cinco expresiones; validar carga de recursos, alternancia de pasos, cambio de vestuario, diálogos, colisiones, teclado y controles táctiles. El comando `npm run validate:assets` comprueba dimensiones, transparencia, secuencias declaradas y celdas con contenido. La observación de las poses y las pruebas en dispositivos físicos se registran en el backlog. Mantener fotografías originales y documentos personales fuera del repositorio y del sitio estático.
