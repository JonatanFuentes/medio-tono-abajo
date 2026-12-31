# Noitra

Un paseo 3D lowpoly con aire de videojuego de los 90. Un caballero de armadura oxidada arrastra una espada demasiado grande por un trigal, hacia un castillo. Al caer la noche salen de la tierra gatos con antenas: dos rondas de 20 segundos y una duda.
HTML, CSS y JavaScript con [three.js](https://threejs.org) incluido en `lib/`. Sin compilación: abre `index.html`.

**Controles:** WASD o flechas para caminar, arrastrar para mirar, rueda para acercar, Mayús para esforzarse más, Espacio para saltar (apenas). En móvil: mitad izquierda para caminar, mitad derecha para mirar. La espada ataca sola.

## Dónde cambiar cosas

- `js/mundo.js`: las frases, los segundos hasta la primera, cuánto tarda en anochecer, el peso al andar y los colores
- `js/caballero.js`: armadura, capa y espada
- `js/gatos.js`: rondas, dificultad, colores de los gatos y final
- `js/objetos.js`: castillo, árboles y rocas
- `js/juego.js`: controles, cámara y filtro retro (`LADO` es la resolución)

Estética inspirada en los paisajes low-poly de Glacey (@5lacier). Todas las texturas se generan por código.
