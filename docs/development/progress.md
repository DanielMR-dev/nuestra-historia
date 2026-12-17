# Seguimiento del desarrollo

## Capítulo I · Narrative & Atmosphere v0.3.0

- **Fecha** 2026-12-17, America/Bogota.
- **Estado funcional** ocho actos jugables y restauración de principio a fin.
- **Verificado** 53 pruebas Vitest y 21 Playwright en la versión 0.3.0. Incluyen el flujo completo, la restauración del cierre y la recuperación de guardados antiguos. La Fullscreen API se comprobó en Chromium y la orientación móvil mediante emulación. Verificaciones y capturas por incremento en el [registro de desarrollo](chapter-01-development-log.md).
- **Pendiente de aprobación** recreaciones, gimnasio y habitación de Colombia, representación de Daniel, cristal y audio provisional.
- **F11 en escritorio** pendiente. La ventana de Chromium con interfaz no pudo recibir el foco X11 de forma comprobable y la pantalla aislada no pudo abrir un socket local. La comprobación de Fullscreen API se ejecutó aparte.
- **Pendiente en dispositivos físicos** Safari, zonas seguras, barras dinámicas, mezcla, memoria y fluidez. La duración de 8 a 12 minutos sigue como objetivo orientativo.

## Línea base de v0.2.1

- **Fecha** 2026-12-14, America/Bogota.
- **Versión** 0.2.1.
- **Fase actual** Immersive Viewport Update sobre la habitación inicial del capítulo I y el prototipo técnico.

| Hito                                                         | Estado     |
| ------------------------------------------------------------ | ---------- |
| Inventario y contratos de los recursos aprobados de Paulina  | Verificado |
| Prototipo v0.1.0 con patio, anexo, vestuarios y checkpoints  | Verificado |
| Fondo nocturno, sólidos e interacciones de la habitación     | Verificado |
| Notificación, chat provisional, retrato y fragmento Conexión | Verificado |
| Restauración y coexistencia de ranuras narrativa y de prueba | Verificado |
| Game Shell responsive, pantalla completa y sugerencia F11    | Verificado |
| Revisión en dispositivos físicos y capítulos siguientes      | Pendiente  |

## Verificación ejecutada

| Comando o comprobación           | Resultado local                                                                                                                        |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`                  | Tipos, ESLint, Prettier, validación de arte y 35 pruebas de Vitest aprobados.                                                          |
| `npm run build`                  | Build generado en `dist`. Vite mantiene el aviso de tamaño del bundle principal.                                                       |
| `npm run test:e2e`               | 17 pruebas de Playwright aprobadas en Chromium, incluidos teléfonos y tabletas con entrada táctil emulada y el build en `/prototipo/`. |
| Comparación con Git y con `dist` | Se conservan el fondo, las 36 imágenes WebP de Paulina y sus 12 manifiestos. El arte maestro queda fuera del build.                    |

Se usaron Node.js 24.18.0 y npm 11.16.0. Playwright usó bibliotecas locales de Chromium mediante `LD_LIBRARY_PATH`. Se verificaron los tamaños hasta 3840 × 2160 y ultrawide, los mandos en ambas orientaciones, la conservación de instancia, posición y guardados durante el resize y la persistencia de la sugerencia. Se probó la Fullscreen API real con pausa y diálogo en Chromium. El rechazo de la solicitud y la ausencia de soporte se probaron mediante simulaciones. También se cubrieron los checkpoints del chat, la restauración de un guardado de v0.1.0 y las regresiones del patio y el anexo.

En Chromium, la habitación pasó de 961 × 577 a 1053 × 632 px CSS en un viewport de 1280 × 720 y a 1653 × 992 px CSS en 1920 × 1080. En móvil horizontal de 844 × 390 se ve la habitación completa junto a los mandos, con una altura total ajustada de 390 px frente a los 748 px de la versión anterior.

El panel registró entre 59 y 60 FPS antes y después en una muestra corta de Chromium sin interfaz. En seis cambios de altura a 1920 px de ancho, Playwright observó el ajuste en 8–24 ms, incluido el tiempo de automatización. Se revisaron capturas de la habitación y los seis vestuarios en el prototipo. La captura adicional de fullscreen en móvil emulado confirmó que los mandos permanecen dentro del viewport.

## Pendientes

Probar F11 en un navegador de escritorio con interfaz y verificar Safari, zonas seguras, barras dinámicas, memoria y fluidez en dispositivos físicos. Validar visualmente los pasos y accesorios según el backlog de arte. [Backlog técnico](technical-backlog.md) · [Roadmap](roadmap.md)
