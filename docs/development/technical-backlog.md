# Backlog técnico

- **Arte.** Confirmar en movimiento la alternancia lateral de brazos y piernas. En la hoja de contacto los apoyos cambian, pero el brazo del fondo se oculta con frecuencia, especialmente en garden. Con alfa de al menos 128, el último píxel de cada una de las 72 celdas queda entre 0,17 y 0,50 unidades lógicas por encima del origen de render. Revisar además la coherencia de accesorios entre turnaround, hoja y retratos. La especificación registra diferencias observadas de diadema, chaqueta, top y flores. Cualquier ajuste al arte aprobado requiere autorización.
- **Escala y dispositivos.** Validar la legibilidad en móvil físico, el filtrado y el contacto en colisiones. Medir FPS, consumo de heap y texturas en dispositivos objetivo para los vestuarios y retratos de mayor resolución.
- **Bundle.** Medir coste de carga de Phaser antes de decidir si conviene un build especializado. Vite informa del tamaño del chunk principal en v0.1.0.
- **Contenido.** Incorporar diseño aprobado de Daniel, mapas y guion cuando estén disponibles. Añadir pruebas del flujo narrativo completo conforme se integren sus datos.
- **Publicación.** Probar accesibilidad en navegadores objetivo y verificar el dominio real cuando se autorice el despliegue.
