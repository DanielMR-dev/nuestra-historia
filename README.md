# Nuestra Historia

Prototipo técnico v0.1.0 de un videojuego narrativo 2D. El patio y el anexo permiten explorar con Paulina, hablar con una guía provisional, recoger un objeto y un fragmento, guardar el avance y continuar desde el último recuerdo.

## Ejecutar en WSL

Desde la raíz del repositorio, con Node.js 24 LTS y npm. Si usas nvm, `nvm install` y `nvm use` leen la versión de `.nvmrc`.

```bash
npm ci
npm run dev -- --host 0.0.0.0
```

Abre en el navegador la URL que imprime Vite. Usa WASD o flechas para moverte, E para interactuar, Enter o Espacio para continuar un diálogo y Escape para pausar. En móviles aparece una cruceta con botón de interacción. Los ajustes permiten mostrarla también con ratón. Pulsa F2 o el botón Depuración en desarrollo para cambiar entre los seis vestuarios e inspeccionar los 30 retratos.

Para comprobar el recorrido, habla con la guía, rodea el muro, recoge el fragmento y entra al anexo. Selecciona **Continuar** después de recargar. **Nueva partida** pide confirmación cuando hay progreso reemplazable. Los ajustes se guardan aparte.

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

`public/assets` contiene las seis hojas de producción, los 30 retratos y sus 12 manifiestos. Las fuentes y versiones alternativas están en `art-source`. Todos los vestuarios usan celdas lógicas de 64 × 64 y retratos lógicos de 96 × 96. Las resoluciones físicas se leen de los manifiestos. Conserva las imágenes aprobadas y consulta el contrato antes de incorporar recursos. [Especificación gráfica](docs/design/sprite-specification.md)

## Publicación estática en Render

Crea un **Static Site** en Render a partir del repositorio y selecciona la rama que se quiera publicar. Configura Node 24 LTS, **Build Command** con `npm ci && npm run build` y **Publish Directory** con `dist`. Verifica la URL publicada con una partida de prueba. El guardado pertenece al origen web. El progreso de localhost sigue en localhost y el dominio de Render tendrá su propio guardado. El bundle incluye los recursos públicos de producción. Mantén fotos originales, secretos y documentos privados fuera del sitio y del repositorio.

## Seguimiento

[Progreso](docs/development/progress.md) · [Roadmap](docs/development/roadmap.md) · [Backlog](docs/development/technical-backlog.md) · [Diseño](docs/design/game-design.md)
