# Nuestra Historia

Videojuego narrativo 2D. **v0.3.0 — Chapter I: Narrative & Atmosphere** recorre el comienzo de la relación entre Daniel y Paulina en **CAPÍTULO I — Dos países, una conexión.**

## Ejecutar en WSL

Desde la raíz del repositorio, con Node.js 24 LTS y npm. Si usas nvm, `nvm install` y `nvm use` leen la versión de `.nvmrc`.

```bash
npm ci
npm run dev -- --host 0.0.0.0
```

Abre en el navegador la URL que imprime Vite. Usa WASD o flechas para moverte, E para interactuar, Enter o Espacio para continuar un diálogo y Escape para pausar. En móviles aparece una cruceta con botón de interacción. Los ajustes permiten mostrarla también con ratón. Pulsa F2 o el botón **Depuración** en desarrollo para inspeccionar los sólidos e interactuables, cambiar entre los seis vestuarios y previsualizar los 30 retratos.

## Presentación y pantalla completa

El escenario conserva su proporción y aprovecha el espacio que dejan el HUD y los mandos. La habitación usa un lienzo de 640 × 384 unidades lógicas. El navegador amplía o reduce su presentación con filtrado para pixel art. Los mandos táctiles aparecen debajo del escenario en vertical y al lado en pantallas horizontales con suficiente ancho.

**Pantalla completa** amplía el contenedor del juego junto con el HUD, los mandos y los diálogos. El botón aparece si el navegador admite la Fullscreen API para elementos. **F11** activa el modo de pantalla completa del navegador en escritorios compatibles. La sugerencia inicial se puede cerrar o esperar a que desaparezca. El juego recuerda que ya se mostró mediante una preferencia de interfaz independiente de la partida. En móvil la sugerencia menciona la orientación horizontal y el juego admite ambas orientaciones. La disponibilidad de la API depende del navegador y del dispositivo.

Elige **Nueva partida** para ver u omitir la introducción. Explora la habitación, revisa el celular y sigue las indicaciones del HUD. Los chats son recreaciones identificadas en la interfaz. Conexión se obtiene después de la videollamada simulada. **Continuar** vuelve al último checkpoint y abre el resumen si el capítulo ya terminó. El capítulo II se anticipa en el cierre. [Diseño del capítulo I](docs/design/chapters/chapter-01.md)

El menú **Prototipo técnico** conserva el patio y el anexo para pruebas. Si ya jugaste v0.1.0 en el mismo origen web, selecciona **Prototipo técnico** y luego **Continuar**. Puedes volver al menú principal para jugar el capítulo en su propia ranura. Cada opción de nueva partida confirma antes de reemplazar su propio progreso. Las preferencias se comparten. [Guardado](docs/systems/save-system.md)

## Comandos

| Comando                           | Función                                                                              |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| `npm run dev`                     | Servidor de desarrollo con herramientas de depuración                                |
| `npm run build`                   | Comprueba tipos y genera el sitio en `dist`                                          |
| `npm run preview`                 | Sirve localmente el contenido de `dist`                                              |
| `npm run typecheck`               | Comprueba tipos TypeScript                                                           |
| `npm run lint`                    | Ejecuta ESLint                                                                       |
| `npm run format`                  | Aplica Prettier al código y la documentación                                         |
| `npm run format:check`            | Comprueba el formato                                                                 |
| `npm test` / `npm run test:watch` | Ejecuta Vitest una vez o en modo continuo                                            |
| `npm run validate:assets`         | Verifica los manifiestos y decodifica los recursos aprobados en modo de solo lectura |
| `npm run check`                   | Ejecuta tipos, lint, formato, assets y Vitest                                        |
| `npm run test:e2e`                | Ejecuta Playwright con el servidor dev y un build aislado en subruta                 |

Para preparar Chromium en WSL ejecuta `npx playwright install --with-deps chromium`. La instalación de bibliotecas de Ubuntu requiere permisos del sistema. El workflow usa los mismos comandos con un runner de GitHub Actions.

## Arquitectura y recursos

Phaser 3, TypeScript estricto y Vite sirven una aplicación estática. Arcade Physics usa unidades lógicas. LocalStorage guarda checkpoints versionados, una copia de respaldo y las preferencias. La aplicación funciona en memoria cuando el almacenamiento está bloqueado. [Arquitectura](docs/architecture/architecture.md) · [Guardado](docs/systems/save-system.md)

`public/assets` contiene el fondo aprobado de Brasil, las seis hojas de producción, los 30 retratos, sus 12 manifiestos y tres recursos provisionales para el gimnasio, Colombia y Conexión. [Inventario del capítulo](docs/design/chapters/chapter-01-asset-checklist.md) Las fuentes y versiones alternativas están en `art-source`. Todos los vestuarios usan celdas lógicas de 64 × 64 y retratos lógicos de 96 × 96. Las resoluciones físicas se leen de los manifiestos. Conserva las imágenes aprobadas y consulta el contrato antes de incorporar recursos. [Especificación gráfica](docs/design/sprite-specification.md)

## Publicación estática en Render

Crea un **Static Site** en Render a partir del repositorio y selecciona la rama que se quiera publicar. Configura Node 24 LTS, **Build Command** con `npm ci && npm run build` y **Publish Directory** con `dist`. Verifica la URL publicada con una partida de prueba. El guardado pertenece al origen web. El progreso de localhost sigue en localhost y el dominio de Render tendrá su propio guardado. El bundle incluye los recursos públicos de producción. Mantén fotos originales, secretos y documentos privados fuera del sitio y del repositorio.

## Seguimiento

[Registro por incremento](docs/development/chapter-01-development-log.md) · [Progreso](docs/development/progress.md) · [Roadmap](docs/development/roadmap.md) · [Backlog](docs/development/technical-backlog.md) · [Diseño](docs/design/game-design.md)
