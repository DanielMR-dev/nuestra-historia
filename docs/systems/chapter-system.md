# Capítulos y checkpoints

El catálogo declara capítulos con ID, título, orden, escenario, vestuario, checkpoint inicial, objetivos, diálogos, fragmentos, eventos, condiciones y capítulo siguiente opcional. Los escenarios declaran sólidos e interactuables. Un interactuable lleva ID, radio, orientación y condiciones opcionales, y una acción. Las reglas seleccionan el candidato por distancia y desempate de ID. Los triggers se activan al entrar en el radio.

Un checkpoint asocia ID estable, capítulo, escenario, coordenadas, dirección, condiciones, vestuario opcional y acciones de entrada. El prototipo declara `prototype-start`, `prototype-fragment` y `prototype-annex`. Los puntos se comprueban contra los límites y el cuerpo lógico del personaje. El vestuario manual se captura en el siguiente checkpoint, y la dirección de restauración es la definida en los datos.

Fragmentos, eventos, objetos y objetivos son idempotentes. Al recoger el fragmento primero se aplican el evento y el objetivo y después se persiste el checkpoint correspondiente. Al cambiar de área el juego prepara los recursos y monta la escena antes de guardar. La reanudación lee las mismas definiciones y reconstruye la disponibilidad de los interactuables.

La cinemática provisional del anexo usa un diálogo modal y acciones al terminar. La duración y el guion de las cinemáticas de producción quedan para la fase narrativa. [Sistema de guardado](save-system.md) · [Diálogos](dialogue-system.md)
