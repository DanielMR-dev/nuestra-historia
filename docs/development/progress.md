# Seguimiento del desarrollo

- **Fecha** 2026-12-14, America/Bogota.
- **Versión** 0.2.0.
- **Fase actual** Habitación inicial del capítulo I integrada y verificada en Chromium de escritorio y móvil emulado.

| Hito                                                         | Estado     |
| ------------------------------------------------------------ | ---------- |
| Inventario y contratos de los recursos aprobados de Paulina  | Verificado |
| Prototipo v0.1.0 con patio, anexo, vestuarios y checkpoints  | Verificado |
| Fondo nocturno, sólidos e interacciones de la habitación     | Verificado |
| Notificación, chat provisional, retrato y fragmento Conexión | Verificado |
| Restauración y coexistencia de ranuras narrativa y de prueba | Verificado |
| Revisión en dispositivos físicos y capítulos siguientes      | Pendiente  |

## Verificación ejecutada

| Comando o comprobación           | Resultado local                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `npm run check`                  | Tipos, ESLint, Prettier, validación de arte y 35 pruebas de Vitest aprobados.                                            |
| `npm run build`                  | Build generado en `dist`. Vite mantiene el aviso de tamaño del bundle principal.                                         |
| `npm run test:e2e`               | 11 pruebas de Playwright aprobadas en Chromium de escritorio, Pixel 7 emulado y compilación en la subruta `/prototipo/`. |
| Comparación con Git y con `dist` | Se conservan el fondo, las 36 imágenes WebP de Paulina y sus 12 manifiestos. El arte maestro queda fuera del build.      |

Se usaron Node.js 24.18.0 y npm 11.16.0. En WSL, Playwright usó bibliotecas locales de Chromium mediante `LD_LIBRARY_PATH`. Las pruebas verifican el recorrido con teclado y entrada táctil, los checkpoints antes y después del chat, la restauración de un guardado de v0.1.0 y las regresiones del patio y el anexo.

## Pendientes

Probar el recorrido y medir memoria y fluidez en un dispositivo físico. Incorporar el texto definitivo y las escenas siguientes cuando estén aprobados. La verificación corresponde al entorno local. [Backlog técnico](technical-backlog.md) · [Roadmap](roadmap.md)
