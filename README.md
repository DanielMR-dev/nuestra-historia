# Nuestra Historia

Proyecto de videojuego narrativo 2D de estética pixel art para navegadores de escritorio y móviles.

**Estado:** preproducción artística. Todavía no hay aplicación ejecutable ni despliegue.

## Arquitectura prevista
Phaser 3, TypeScript y Vite; publicación como sitio estático en Render. Partida exclusivamente en memoria, sin registro, servidor de juego ni base de datos.

- `art-source/`: arte maestro y versiones alternativas, fuera de la distribución estática salvo importación explícita.
- `public/assets/`: recursos gráficos y sonoros de ejecución.
- `docs/design/`: especificaciones de recursos.
- `src/` y `tests/`: se incorporarán al desarrollar el prototipo.

Consulta [el contrato de sprites](docs/design/sprite-specification.md) y [los metadatos](public/assets/characters/paulina/casual-green/sprite.json). Los archivos WebP todavía deben incorporarse en las rutas documentadas. No se incluyen sustitutos ficticios.

## Próximos hitos
Completar la incorporación del arte, preparar retratos y personajes restantes, construir un prototipo jugable y verificar controles y compatibilidad móvil.

## Privacidad
No incluir fotografías personales originales ni documentos privados. El sitio estático no proporciona control de acceso a sus recursos.
