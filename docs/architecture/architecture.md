# Arquitectura

La aplicación estática inicia en `src/main.ts`. `GameApp` coordina Phaser, la sesión, la navegación y la persistencia. BootScene inicia el menú HTML y PreloadScene prepara los recursos bajo demanda. WorldScene monta el escenario declarado y el jugador. Arcade Physics mueve un cuerpo lógico de 20 × 10 y sincroniza el sprite desde el apoyo en los pies.

- **Recursos.** El gestor de assets valida dimensiones, deduplica solicitudes y registra texturas por ruta o vestuario. Carga fondos y capas según el escenario y retratos por expresión bajo demanda. Al desmontar un escenario se liberan las texturas sin uso. Las rutas se resuelven desde `BASE_URL` y el navegador puede reutilizar las descargas de la caché HTTP.
- **Escenarios.** WorldScene dibuja el fondo gráfico y las capas con filtrado nearest. GameApp establece la resolución lógica al cargar cada escenario. La habitación usa 640 × 384 y el prototipo 480 × 270. Los sólidos y los puntos interactivos proceden de rectángulos y coordenadas independientes de la imagen. El patio y el anexo conservan su geometría visible y su cámara de prueba.
- **Dominio.** Los catálogos de producción y prototipo se cargan de forma independiente. Cada sesión valida y aplica acciones contra su propio catálogo. Las reglas agrupan los efectos de un fragmento y su checkpoint en un estado serializable.
- **Guardado.** `SaveService` usa LocalStorage y separa las claves de progreso por catálogo. El formato, la recuperación y la comprobación de conflictos son comunes. Las preferencias se guardan en una clave compartida.
- **Interfaz.** HTML implementa menú, pausa, ajustes, diálogos, notificación del celular, chat y mandos táctiles. El input usa el mismo controlador de acciones para teclado y punteros y limpia las direcciones al cambiar de modalidad o perder el foco.

## Game Shell

CSS Grid reparte la altura dinámica con respaldo en `vh` y reserva los insets del dispositivo. El contenedor del canvas toma el espacio libre entre el HUD y los controles. Scale Manager usa `FIT` y `CENTER_BOTH` para calcular el tamaño visible en píxeles CSS. `ResizeObserver` agrupa cambios del contenedor en un frame y actualiza los límites de Phaser cuando hace falta. El canvas usa `image-rendering: pixelated`. La escala visual puede ser fraccionaria y es independiente del DPR y del tamaño físico de las texturas. El resize opera sobre la instancia de Phaser que ya está ejecutándose.

La Fullscreen API aplica al Game Shell completo. El botón refleja `document.fullscreenElement` vía `fullscreenchange`. F11 cambia el viewport desde el navegador y CSS responde a sus dimensiones. La sugerencia se registra en `nuestra-historia:ui:fullscreen-hint-seen` al mostrarse y se recuerda en memoria si LocalStorage falla. La preferencia se guarda por separado de las ranuras narrativas y de prueba. Los navegadores sin fullscreen para elementos muestran el layout responsive y omiten el botón.

[Guardado local](../systems/save-system.md) · [Capítulos y checkpoints](../systems/chapter-system.md)
