# Arquitectura

La aplicación estática inicia en `src/main.ts`. `PrototypeApp` coordina la composición de Phaser, la sesión, la navegación y la persistencia. BootScene prepara el ciclo, MainMenuScene cede el menú a HTML y PreloadScene prepara texturas bajo demanda. PrototypeScene dibuja el escenario configurado, coordina Arcade Physics y consulta al controlador del jugador. El controlador mueve un cuerpo lógico de 20 × 10 y sincroniza el sprite por el punto de apoyo en los pies.

- **Recursos.** El gestor de arte valida manifiestos, deduplica solicitudes, registra hojas y animaciones por vestuario y libera la textura previa tras cambiar el sprite o terminar la escena. Los retratos se decodifican bajo demanda. Cada vista libera su elemento al cerrarse. La caché HTTP del navegador puede reutilizar las descargas. La ruta se resuelve desde `BASE_URL`.
- **Dominio.** El catálogo narrativo conoce capítulos, escenarios, checkpoints, diálogos, fragmentos y escenas narradas. Las reglas de progreso operan sobre estructuras serializables con funciones de selección, validación y aplicación de acciones. Phaser recibe el estado por la sesión.
- **Guardado.** `SaveService` acepta un adaptador de almacenamiento. Se utiliza LocalStorage en el juego y memoria en las pruebas. La sesión espera la preparación del escenario y la aplicación del acontecimiento antes de persistir. Las preferencias tienen su propia clave.
- **Interfaz.** HTML implementa menú, pausa, ajustes, diálogos y controles táctiles. El mapa, cámara y depuración espacial se dibujan en Phaser. El input traduce teclas y punteros a acciones. Al cambiar de modalidad o perder foco se limpian las direcciones.
- **Ciclo.** Phaser mantiene una sola instancia del escenario activo. Antes de montar un área se resuelve un punto seguro y se valida el vestuario. Al parar una escena se desmontan cuerpos, gráficos e interacciones y se retira el listener de sincronización del jugador.

[Decisión de almacenamiento](decisions/0001-local-checkpoints.md) · [Capítulos y checkpoints](../systems/chapter-system.md)
