'use strict';
// Ruido y texturas pequeñas generadas por código (no se usa ninguna imagen externa).
function azar(semilla) {
  return () => { semilla = semilla + 0x6D2B79F5 | 0; let t = Math.imul(semilla ^ semilla >>> 15, 1 | semilla);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const mezcla = (a, b, t) => a + (b - a) * t;
const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

const TABLA = new Float32Array(65536); { const r = azar(7); for (let i = 0; i < 65536; i++) TABLA[i] = r(); }
function ruido(x, y, per = 256) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy);
  const m = v => ((v % per) + per) % per, x0 = m(xi), x1 = m(xi + 1), y0 = m(yi) * 256, y1 = m(yi + 1) * 256;
  return mezcla(mezcla(TABLA[y0 + x0], TABLA[y0 + x1], fx), mezcla(TABLA[y1 + x0], TABLA[y1 + x1], fx), fy);
}
const fbm = (x, y) => ruido(x, y) * .55 + ruido(x * 2.1 + 9, y * 2.1) * .28 + ruido(x * 4.3, y * 4.3 + 5) * .17;
function cresta(x, y) {
  let s = 0, a = .55; for (let i = 0; i < 4; i++) { s += a * (1 - Math.abs(ruido(x, y) * 2 - 1)); x = x * 2.1 + 13; y = y * 2.1 + 7; a *= .5; }
  return s;
}

function textura(n, fn) {
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const c = fn(x / n, y / n, x, y), i = (y * n + x) * 4;
    for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, (c.length ? c[k] : c) * 255));
    d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
function piedras(n, celdas, aplasta, junta) {      // Voronoi periódico: mampostería y adoquines
  const r = azar(celdas * 31), p = [];
  for (let j = 0; j < celdas; j++) for (let i = 0; i < celdas; i++)
    p.push([(i + .15 + r() * .7 + (j % 2) * .4) / celdas, (j + .2 + r() * .6) / celdas, .6 + r() * .4]);
  return textura(n, (u, v) => {
    let a = 9, b = 9, id = 1;
    for (const q of p) {
      let dx = Math.abs(u - q[0]) % 1, dy = Math.abs(v - q[1]) % 1; dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy) * aplasta;
      const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; id = q[2]; } else if (d < b) b = d;
    }
    const borde = suave(0, junta / celdas, b - a);
    return (.28 + .72 * borde) * id * (.75 + .5 * ruido(u * 32, v * 32, 32));
  });
}
const TEX = {
  hierba: textura(128, (u, v) => .55 + .55 * ruido(u * 64, v * 16, 64) * ruido(u * 16, v * 16, 16) + .35 * ruido(u * 8, v * 8, 8)),
  muro: piedras(128, 8, 1.7, .35),
  camino: piedras(128, 6, 1.3, .45),
  madera: textura(64, (u, v) => { const f = v * 8 % 1; return (.35 + .65 * Math.sin(Math.PI * f)) * (.7 + .5 * ruido(u * 8, v * 64, 64)); }),
  tejas: textura(64, (u, v) => { const j = Math.floor(v * 8), f = v * 8 % 1, i = (u * 8 + (j % 2) * .5) % 1;
    return (f < .15 || i < .1 ? .4 : .75 + .35 * f) * (.7 + .5 * ruido(u * 32, v * 32, 32)); }),
  metal: textura(64, (u, v) => {                     // plata mate con manchas de óxido y arañazos
    const n = ruido(u * 6, v * 6, 6) * .6 + ruido(u * 16, v * 16, 16) * .4, o = suave(.52, .68, n), raya = ruido(u * 64, v * 6, 64) > .9 ? .16 : 0, g = .72 + .3 * ruido(u * 32, v * 32, 32) + raya;
    return [mezcla(g, .5 * g + .08, o), mezcla(g, .27 * g + .03, o), mezcla(g * 1.03, .15 * g, o)]; }),
  hojas: textura(64, (u, v) => .45 + .9 * ruido(u * 32, v * 32, 32) * (.4 + ruido(u * 8, v * 8, 8))),
};
TEX.briznas = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = azar(5);
  g.lineCap = 'round';
  for (let i = 0; i < 17; i++) {
    const x = 6 + r() * 52, alto = 26 + r() * 36, inc = (r() - .5) * 34, t = 120 + r() * 135 | 0;
    g.strokeStyle = `rgb(${t},${t},${t})`; g.lineWidth = 1.6 + r() * 1.6;
    g.beginPath(); g.moveTo(x, 65); g.quadraticCurveTo(x + inc * .15, 64 - alto * .8, Math.max(2, Math.min(62, x + inc)), 64 - alto); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t;
})();
