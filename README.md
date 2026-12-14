# Nuestra Historia

Videojuego narrativo 2D de estética pixel art para navegadores de escritorio y móviles.

**Estado:** preproducción artística. Todavía no existe una aplicación ejecutable ni un despliegue verificado.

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
| casual-brown | Aprobado | Pendiente | Pendiente | Pendiente |
| home-denim | Aprobado | Pendiente | Pendiente | Pendiente |
| travel | Aprobado | Pendiente | Pendiente | Pendiente |
| garden | Aprobado | Pendiente | Pendiente | Pendiente |

Los recursos de producción de casual-green y sport ya están incorporados. Los seis conceptos están presentes. Las seis fuentes con extensión incorrecta y el nuevo turnaround de casual-green ya se convirtieron a WebP. Los retratos aprobados se conservan sin cambios: casual-green usa 96 × 96 px en producción y sport 1254 × 1254 px; ambos tienen tamaño lógico de 96 × 96 px. No confundir aprobación artística con validación en el motor.

## Contrato de recursos
Consultar [la especificación gráfica](docs/design/sprite-specification.md). Los sprites de cada vestuario se cargan según su propio sprite.json; no se debe asumir una resolución física fija. Los retratos están agrupados por vestuario en public/assets/characters/paulina/portraits/.

## Próximos hitos
1. Construir un prototipo técnico con Phaser, TypeScript y Vite para validar escalas, animaciones, cambio de vestuario, retratos, diálogos, colisiones, teclado y controles táctiles.
2. Completar los cuatro vestuarios restantes de Paulina, empezando por casual-brown, y producir los recursos de Daniel y los escenarios.
3. Implementar el sistema narrativo, completar las pruebas y preparar el despliegue estático en Render.

## Privacidad
No incluir fotografías personales originales ni documentos privados. El sitio estático no proporciona control de acceso a sus recursos. Revisar la visibilidad pública del repositorio antes de añadir contenido personal.
