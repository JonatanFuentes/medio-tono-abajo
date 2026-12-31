# Mundo lowpoly

Un mundo 3D para pasear, con aire de videojuego de los 90. Siete lugares unidos por un sendero circular.
HTML, CSS y JavaScript con [three.js](https://threejs.org) incluido en `lib/`. Sin compilación: abre `index.html`.

**Controles:** WASD o flechas para caminar, arrastrar para mirar, rueda para acercar, Mayús para correr, Espacio para saltar. En móvil: mitad izquierda para caminar, mitad derecha para mirar.

**Ir directo a un lugar:** `index.html#casa`, `#trigal`, `#valle`, `#capilla`, `#rojo`, `#castillo`, `#cabana`.

## Publicar en GitHub Pages

Sube estos archivos a la raíz de un repositorio y activa *Settings → Pages → Deploy from a branch → main / (root)*.

## Dónde cambiar cosas

- `js/zonas.js`: colores, cielo, niebla, hierba y montañas de cada lugar
- `js/objetos.js`: edificios, árboles, rocas y personaje
- `js/juego.js`: controles, cámara y filtro retro (`LADO` es la resolución)

Estética inspirada en los paisajes low-poly de Glacey (@5lacier). Todas las texturas se generan por código.
