'use strict';
// Relieve, senderos, mapa de color y hierba.
THREE.ColorManagement.enabled = false;            // colores "crudos", como en las consolas de los 90
const MUNDO = 640, SEG = 200, CELDA = MUNDO / SEG, PI2 = Math.PI * 2, BORDE = 250;
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const LUGAR = { x: 214, z: 0 }, INICIO = 70, FIN = 212;   // castillo; el sendero principal va por el eje x
const COLOR = {}; for (const k of ['suelo', 'suelo2', 'camino', 'roca']) COLOR[k] = rgb(TRIGAL[k]);
const radioAnillo = a => 146 + 6 * Math.sin(a * 3 + 1) + 3 * Math.sin(a * 5);
function curvaSendero(x) { const u = Math.min(1, Math.max(0, (x - INICIO) / (FIN - INICIO))); return TRIGAL.curva * Math.sin(u * PI2 * 1.5) * (1 - u); }
function distSendero(x, z) {                        // distancia al sendero más cercano: el del castillo o el anillo
  const anillo = Math.abs(Math.hypot(x, z) - radioAnillo(Math.atan2(z, x)));
  return Math.min(anillo, Math.hypot(z - curvaSendero(x), Math.max(0, INICIO - x, x - FIN)));
}
function altura0(x, z) {
  const o = suave(238, 306, Math.hypot(x, z));
  return (fbm(x * .013 + 40, z * .013 + 40) - .5) * 13 + ruido(x * .09 + 80, z * .09 + 80) * .9
    + (o ? o * TRIGAL.muro * (.15 + 1.05 * cresta(x * .021 + 90, z * .021 + 90)) : 0) + TRIGAL.colina * suave(46, 9, Math.hypot(x - LUGAR.x, z - LUGAR.z));
}
LUGAR.y = altura0(LUGAR.x, LUGAR.z);
const ALTURAS = new Float32Array((SEG + 1) ** 2);
for (let j = 0; j <= SEG; j++) for (let i = 0; i <= SEG; i++) {
  const x = i * CELDA - MUNDO / 2, z = j * CELDA - MUNDO / 2;
  ALTURAS[j * (SEG + 1) + i] = mezcla(altura0(x, z), LUGAR.y, suave(24, 13, Math.hypot(x - LUGAR.x, z - LUGAR.z)));
}
function suelo(x, z) {                              // altura exacta sobre los triángulos del terreno
  const u = Math.min(SEG - .001, Math.max(0, (x + MUNDO / 2) / CELDA)), v = Math.min(SEG - .001, Math.max(0, (z + MUNDO / 2) / CELDA));
  const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * (SEG + 1) + i;
  const a = ALTURAS[k], b = ALTURAS[k + 1], c = ALTURAS[k + SEG + 1], d = ALTURAS[k + SEG + 2];
  return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
}

// Mapa de color: rgb = suelo ya pintado, a = sendero
const TM = 768, mapa = (() => {
  const d = new Uint8Array(TM * TM * 4);
  for (let j = 0; j < TM; j++) for (let i = 0; i < TM; i++) {
    const x = (i + .5) / TM * MUNDO - MUNDO / 2, z = (j + .5) / TM * MUNDO - MUNDO / 2, r = Math.hypot(x, z);
    const n = ruido(x * .06 + 20, z * .06 + 20), m = ruido(x * .31 + 60, z * .31 + 60), roca = suave(256, 274, r + n * 10);
    const s = r < 262 ? suave(2.7, 1.3, distSendero(x, z) + (m - .5) * 1.5) : 0, g = suave(.25, .75, n * .6 + m * .4), luz = .82 + .36 * m;
    for (let k = 0; k < 3; k++) {
      const v = mezcla(mezcla(COLOR.suelo[k], COLOR.suelo2[k], g), COLOR.roca[k] * (.75 + .5 * n), roca);
      d[(j * TM + i) * 4 + k] = Math.min(255, mezcla(v, COLOR.camino[k], s) * luz * 255);
    }
    d[(j * TM + i) * 4 + 3] = s * 255;
  }
  const t = new THREE.DataTexture(d, TM, TM); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();

function crearTerreno() {
  const g = new THREE.BufferGeometry(), p = [], uv = [], ix = [], W = SEG + 1;
  for (let j = 0; j <= SEG; j++) for (let i = 0; i <= SEG; i++) { p.push(i * CELDA - MUNDO / 2, ALTURAS[j * W + i], j * CELDA - MUNDO / 2); uv.push(i / SEG, j / SEG); }
  for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const a = j * W + i; ix.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ map: mapa, flatShading: true });
  m.onBeforeCompile = s => {
    s.uniforms.uHierba = { value: TEX.hierba }; s.uniforms.uCamino = { value: TEX.camino };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vM; uniform sampler2D uHierba, uCamino;')
      .replace('#include <map_fragment>', `
        vec4 c = texture2D(map, vMapUv);
        float h1 = texture2D(uHierba, vM / 7.).r, h2 = texture2D(uHierba, vM.yx / 31.).r;
        float st = texture2D(uCamino, vM / 4.5).r;
        float s = smoothstep(.4, .6, c.a + (h1 - .8) * .5);
        diffuseColor.rgb = c.rgb * mix(h1 * (.5 + .65 * h2), .3 + st * 1.1, s);`);
  };
  const t = new THREE.Mesh(g, m); t.receiveShadow = true; return t;
}

// Hierba: un solo dibujo instanciado que se recoloca alrededor del jugador en el vertex shader
const uH = { uC: { value: new THREE.Vector2() }, uT: { value: 0 }, uJ: { value: new THREE.Vector3() }, uFlor: { value: new THREE.Color() },
  uSurco: { value: Array.from({ length: 18 }, () => new THREE.Vector2(999, 999)) } };   // trigo aplastado por la espada
function crearHierba(cantidad) {
  const alto = new Float32Array((SEG + 1) ** 2 * 4);
  for (let k = 0; k < ALTURAS.length; k++) {
    const x = (k % (SEG + 1)) * CELDA - MUNDO / 2, z = Math.floor(k / (SEG + 1)) * CELDA - MUNDO / 2;
    const h = TRIGAL.hierba * suave(268, 254, Math.hypot(x, z)) * suave(9, 13, Math.hypot(x - LUGAR.x, z - LUGAR.z));
    alto[k * 4] = ALTURAS[k]; alto[k * 4 + 1] = h;
  }
  const half = new Uint16Array(alto.length); for (let i = 0; i < alto.length; i++) half[i] = THREE.DataUtils.toHalfFloat(alto[i]);
  const T = new THREE.DataTexture(half, SEG + 1, SEG + 1, THREE.RGBAFormat, THREE.HalfFloatType); T.magFilter = T.minFilter = THREE.LinearFilter; T.needsUpdate = true;
  const g = new THREE.InstancedBufferGeometry(), p = [], uv = [], n = [], ix = [];
  [[1, 0], [0, 1]].forEach(([a, b], q) => { for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { p.push((u - .5) * a, v, (u - .5) * b); uv.push(u, v); n.push(0, 1, 0); } ix.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 2, q * 4 + 1, q * 4 + 3); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix);
  const r = azar(3), o = new Float32Array(cantidad * 4); for (let i = 0; i < o.length; i++) o[i] = r();
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = cantidad;
  const m = new THREE.MeshLambertMaterial({ map: TEX.briznas, alphaTest: .5, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uH, { uMapa: { value: mapa }, uAlto: { value: T } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aO; uniform vec2 uC; uniform float uT; uniform vec3 uJ, uFlor; uniform sampler2D uMapa, uAlto; uniform vec2 uSurco[18]; varying vec3 vG;`)
      .replace('#include <begin_vertex>', `
      const float P = 84.;
      vec2 w = mod(aO.xy * P - uC, P) - P * .5 + uC;
      vec2 q = w / ${MUNDO}. + .5;
      vec4 col = textureLod(uMapa, q, 0.);
      vec2 al = textureLod(uAlto, (q * ${SEG}. + .5) / ${SEG + 1}., 0.).rg;
      float esc = al.y * (.6 + .7 * aO.z) * (1. - smoothstep(.15, .5, col.a)) * smoothstep(P * .5, P * .34, distance(w, uC));
      float g = aO.w * 6.283; vec2 b = mat2(cos(g), sin(g), -sin(g), cos(g)) * position.xz * (.9 + al.y * .5) * step(.03, esc);
      float y = position.y;
      b += y * esc * .22 * vec2(sin(uT * 1.4 + w.x * .25 + w.y * .1), cos(uT * 1.1 + w.y * .22));
      vec2 e = w - uJ.xz; float cerca = smoothstep(1.3, .2, length(e)); b += normalize(e + .001) * cerca * y * .7; esc *= 1. - cerca * .55;
      float ap = 0.; for (int i = 0; i < 18; i++) ap = max(ap, smoothstep(1.05, .35, distance(w, uSurco[i])) * (1. - float(i) / 18.)); esc *= 1. - ap * .8;
      vec3 transformed = vec3(w.x + b.x, al.x + y * esc - .04, w.y + b.y);
      vG = mix(col.rgb, uFlor, step(.955, aO.z) * smoothstep(.45, .7, y)) * (.62 + .95 * y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;')
      .replace('#include <map_fragment>', 'vec4 b = texture2D(map, vMapUv); diffuseColor = vec4(vG * (.35 + b.r * .8), b.a);')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  const h = new THREE.Mesh(g, m); h.frustumCulled = false; h.receiveShadow = true; return h;
}
