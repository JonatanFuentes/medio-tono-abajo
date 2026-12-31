# Noitra

Un paseo 3D lowpoly con aire de videojuego de los 90. Un caballero de armadura oxidada arrastra una espada demasiado grande por un trigal, hacia un castillo. Al caer la noche salen zombis de la tierra: tres oleadas, almas y mejoras. La tercera no se gana.
HTML, CSS y JavaScript con [three.js](https://threejs.org) incluido en `lib/`. Sin compilación: abre `index.html`.

**Controles:** WASD o flechas para caminar, arrastrar para mirar, rueda para acercar, Mayús para esforzarse más, Espacio para saltar (apenas). En móvil: mitad izquierda para caminar, mitad derecha para mirar. La espada ataca sola; al subir de nivel se elige con clic o con 1, 2 y 3.

## Dónde cambiar cosas

- `js/mundo.js`: la frase, los segundos hasta que aparece, cuánto tarda en anochecer, el peso al andar y los colores
- `js/caballero.js`: armadura, capa y espada
- `js/zombis.js`: oleadas, dificultad, mejoras y final
- `js/objetos.js`: castillo, árboles y rocas
- `js/juego.js`: controles, cámara y filtro retro (`LADO` es la resolución)

Estética inspirada en los paisajes low-poly de Glacey (@5lacier). Todas las texturas se generan por código.
