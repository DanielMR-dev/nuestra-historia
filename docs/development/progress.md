# Seguimiento del prototipo

- **Fecha** 2026-12-14, America/Bogota.
- **Versión** 0.1.0.
- **Fase actual** Technical Prototype v0.1.0 verificado en WSL y listo para validación en dispositivos físicos.

| Fase e hito                                                      | Estado    |
| ---------------------------------------------------------------- | --------- |
| 0 · Inventario, auditoría técnica de producción y decisiones     | Completed |
| 1 · Mundo jugable, cámara, hitbox, seis vestuarios y 30 retratos | Tested    |
| 1 · Diálogos, objeto, fragmento y cinemática provisional         | Tested    |
| 1 · Checkpoints, recuperación, conflictos y preferencias         | Tested    |
| 1 · Validación de assets, build y flujo completo en navegador    | Completed |
| 2–8 · Producción, QA física y publicación                        | Planned   |

## Verificación ejecutada

| Comando                                                          | Resultado local                                                                                                                                                                      |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm ci --offline --cache /tmp/nuestra-npm --no-audit --no-fund` | Instalación reproducible desde el lockfile tras poblar la caché.                                                                                                                     |
| `npm run check`                                                  | Tipos, ESLint, Prettier y validación de arte correctos. Vitest con 31 aprobadas, 0 fallidas y 0 omitidas.                                                                            |
| `npm run build`                                                  | Build en `dist`. El JS principal mide 1 241,23 kB minificado y 334,05 kB gzip. Vite advierte sobre el tamaño del chunk.                                                              |
| `npm run test:e2e`                                               | Playwright con 7 aprobadas, 0 fallidas y 0 omitidas. Chromium de escritorio, Pixel 7 emulado con entrada táctil, perfil persistente de Chromium y build estático bajo `/prototipo/`. |
| Comparación de recursos con Git y con `dist`                     | Se conservan los 36 WebP y los 12 manifiestos de producción. El arte maestro se mantiene en el repositorio y queda fuera de `dist`.                                                  |

WSL requirió suministrar bibliotecas de Chromium desde un directorio temporal mediante `LD_LIBRARY_PATH`. Se comprobó visualmente en Chromium que el contorno de la hitbox rodea los pies. El workflow de GitHub Actions configura sus propias bibliotecas con Playwright. El pipeline remoto y el dominio de Render están pendientes de ejecución.

## Dependencias y decisiones

Se ejecutó con Node.js 24.18.0 y npm 11.16.0. El juego usa Phaser 3.90.0, TypeScript 6.0.3 y Vite 8.4.3. Las herramientas de verificación incluyen Vitest 5.1.2, Playwright 1.65.1, ESLint 10.17.0, typescript-eslint 8.76.0, Prettier 3.10.3 y sharp 0.35.6. Las dependencias exactas están en el lockfile de npm.

El progreso serializable tiene su propio esquema y se restaura desde puntos de aparición definidos por el catálogo. El renderizado, los retratos y el movimiento se reconstruyen al cargar. [ADR de almacenamiento](../architecture/decisions/0001-local-checkpoints.md)

## Pendientes y próximo hito

Validar el recorrido en un móvil físico y medir memoria y fluidez al cambiar vestuarios. Completar la revisión de poses laterales y accesorios antes de ampliar el arte. El resto de las fases conserva su planificación. [Backlog técnico](technical-backlog.md) · [Roadmap](roadmap.md)
