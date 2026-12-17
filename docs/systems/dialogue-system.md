# Diálogos

El catálogo JSON define ID, hablante, nombre, texto, expresión, vestuario opcional, velocidad, nodo siguiente, condiciones, elecciones y acciones al terminar. El retrato se carga para el nodo activo desde el manifiesto del vestuario y se descarta al cambiar de nodo o cerrar.

El capítulo I presenta la notificación y el chat con dos modos del mismo controlador. La notificación muestra **Abrir mensaje** y **Ahora no**. El chat distingue los mensajes entrantes y salientes y conserva el historial visible mientras está abierto. La interfaz identifica recreaciones, originales autorizados, textos cinematográficos y placeholders. El **Historial** del celular ofrece los intercambios completados.

El diálogo modal bloquea el movimiento y admite teclado y toque. Una interacción revela el texto completo mientras se escribe. La siguiente avanza, permite elegir o cierra la conversación. El ajuste de velocidad modifica la escritura y el de movimiento reducido revela las líneas de inmediato. Al cerrar, el juego aplica las acciones y devuelve el foco al escenario.

Las elecciones, mensajes y acciones de un diálogo abierto viven en un contexto temporal. Una recarga recupera el checkpoint anterior. Al cerrar el primer chat se guardan juntos la lectura y el objetivo. La propuesta abre la videollamada en el Game Shell y sus dos eventos se confirman al terminar la llamada. El fragmento se concede en su ceremonia posterior. [Diseño narrativo](../design/narrative-design.md)

El chat admite `platform`, `messageSide`, `editorialSource` y `separator` por nodo. La plataforma selecciona la presentación y el separador sitúa el intercambio en el tiempo. La procedencia es visible en la interfaz. Al abrir en modo de lectura, se muestran los mensajes y retratos con sus condiciones sin confirmar acciones ni decisiones.
