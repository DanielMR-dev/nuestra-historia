# Nuestra Historia

Videojuego narrativo 2D de estética pixel art para navegadores de escritorio y móviles.

**Estado:** colección artística de Paulina completa e incorporada (6/6 vestuarios); preproducción del juego y preparación del prototipo técnico. Todavía no existe una aplicación ejecutable ni un despliegue verificado.

## Arquitectura prevista
Phaser 3, TypeScript y Vite; publicación como sitio estático en Render. Partida exclusivamente en memoria, sin registro, servidor de juego ni base de datos.

- `art-source/`: arte maestro y versiones alternativas, fuera de la distribución estática salvo importación explícita.
- `public/assets/`: recursos gráficos y sonoros de ejecución.
- `docs/design/`: especificaciones de recursos.
- `src/` y `tests/`: se incorporarán al desarrollar el prototipo.

## Estado de recursos de Paulina
| Vestuario | Concepto | Turnaround | Walk cycle técnico | Retratos |
|---|---|---|---|---|
| casual-green | Aprobado | v2.0 aprobado | v3.0.0 | v1.0.0 (conservar) |
| sport | Aprobado | Aprobado | v1.1.0 | v1.1.0 |
| casual-brown | Aprobado | Incorporado | v1.0.0 | v1.0.0 aprobado |
| home-denim | Aprobado | Incorporado | v1.0.0 | v1.0.0 aprobado |
| travel | Aprobado | Incorporado | v1.0.0 | v1.0.0 aprobado |
| garden | Aprobado | Incorporado | v1.0.0 | v1.0.0 aprobado |

La colección contiene seis conceptos, seis turnarounds, seis hojas maestras de caminata, seis spritesheets de producción (72 fotogramas declarados), 30 retratos maestros, 30 retratos de producción y 12 manifiestos JSON. Los 30 hitos de producción artística de Paulina cuentan con recursos incorporados. Los seis spritesheets comparten celdas físicas de 384 × 384 px y lógicas de 64 × 64 px. Los retratos de producción conservan sus resoluciones aprobadas: casual-green 96 × 96 px, sport 1254 × 1254 px y casual-brown, home-denim, travel y garden 512 × 512 px; todos se muestran inicialmente a 96 × 96 px lógicos. No regenerar ni sustituir los retratos aprobados. La coherencia de accesorios entre conceptos, turnarounds, caminata y retratos, así como la fluidez y el rendimiento en Phaser, quedan sujetos a validación; disponer de los recursos no equivale a tener un juego funcional.

## Contrato de recursos
Consultar [la especificación gráfica](docs/design/sprite-specification.md). Los sprites de cada vestuario se cargan según su propio sprite.json; no se debe asumir una resolución física fija. Los retratos están agrupados por vestuario en public/assets/characters/paulina/portraits/.

## Próximos hitos
1. Construir un prototipo técnico con Phaser, TypeScript y Vite para validar escalas, las cuatro direcciones, los seis cambios de vestuario, las cinco expresiones por vestuario, diálogos, colisiones, teclado y controles táctiles. Comprobar anclajes, alternancia de pasos y coherencia de accesorios.
2. Producir los recursos de Daniel y los escenarios, tilesets y objetos interactivos, a partir del contrato gráfico validado.
3. Implementar el sistema narrativo, completar las pruebas de escritorio y móvil y preparar el despliegue estático en Render.

## Privacidad
No incluir fotografías personales originales ni documentos privados. El sitio estático no proporciona control de acceso a sus recursos. Revisar la visibilidad pública del repositorio antes de añadir contenido personal.
