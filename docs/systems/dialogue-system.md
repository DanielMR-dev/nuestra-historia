# Diálogos

El catálogo JSON define ID, hablante, nombre visible, texto, expresión, vestuario opcional, velocidad de texto, nodo siguiente, condiciones, elecciones y acciones al terminar. El diálogo de prueba usa Paulina y una guía geométrica provisional. El retrato se solicita al mostrar el nodo y se descarta al cambiar de nodo o cerrar.

La interfaz HTML modal bloquea el movimiento y admite teclado y toque. Durante la escritura, una interacción muestra la línea completa. La siguiente avanza o permite elegir una respuesta. El ajuste de velocidad modifica el intervalo de escritura y el de movimiento reducido revela inmediatamente la línea. Tras acabar, la sesión aplica las acciones y decisiones y devuelve el foco al escenario. Un checkpoint declarado en las acciones se guarda al terminar el diálogo.

Las elecciones y acciones de un diálogo abierto viven en el contexto temporal. Una recarga reconstruye la sesión desde el checkpoint anterior. [Diseño narrativo](../design/narrative-design.md)
