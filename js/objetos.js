'use strict';
// Árboles, rocas, edificios y personaje. Cada muro o tronco añade un colisionador (segmento con grosor).
const CHOQUES = [];
const lamb = (map, extra) => new THREE.MeshLambertMaterial({ map, vertexColors: true, ...extra });
const MAT = {
  piedra: lamb(TEX.muro, { side: THREE.DoubleSide }), madera: lamb(TEX.madera, { side: THREE.DoubleSide }), teja: lamb(TEX.tejas, { side: THREE.DoubleSide }),
  hojas: lamb(TEX.hojas, { side: THREE.DoubleSide }), liso: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  sombra: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }),  // oscuridad de las puertas, solo desde fuera
  brillo: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }),
};
class Taller {                                       // junta piezas en una malla por material
  constructor(escala = .25) { this.l = {}; this.e = escala; }
  pon(mat, geo, color, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); g.computeVertexNormals();
    const L = this.l[mat] ??= { p: [], n: [], u: [], c: [] }, P = g.attributes.position.array, M = g.attributes.normal.array, c = typeof color === 'function' ? null : rgb(color);
    for (let i = 0; i < P.length; i += 3) {
      const a = Math.abs(M[i]), b = Math.abs(M[i + 1]), d = Math.abs(M[i + 2]), e = this.e;
      L.p.push(P[i], P[i + 1], P[i + 2]); L.n.push(M[i], M[i + 1], M[i + 2]);
      if (b > a && b > d) L.u.push(P[i] * e, P[i + 2] * e); else if (a > d) L.u.push(P[i + 2] * e, P[i + 1] * e); else L.u.push(P[i] * e, P[i + 1] * e);
      L.c.push(...(c || color(P[i], P[i + 1], P[i + 2])));
    }
    return this;
  }
  caja(mat, w, h, d, color, x, y, z, ...r) { return this.pon(mat, new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, ...r); }
  geo(mat) { const L = this.l[mat], g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', 'p', 3], ['normal', 'n', 3], ['uv', 'u', 2], ['color', 'c', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(L[a], n)); return g; }
  grupo() { const G = new THREE.Group(); for (const k in this.l) { const m = new THREE.Mesh(this.geo(k), MAT[k]); m.castShadow = k !== 'brillo' && k !== 'sombra'; m.receiveShadow = true; G.add(m); } return G; }
}

function abeto(alto, radio, capas, desde, semilla) { // conos con borde dentado
  const r = azar(semilla), T = new Taller(.4);
  T.pon('hojas', new THREE.CylinderGeometry(radio * .05, radio * .13, alto * .92, 5), '#4a382c', 0, alto * .46, 0);
  for (let k = 0; k < capas; k++) {
    const f = k / capas, y = mezcla(desde, alto, f), R = radio * (1 - f * .86) * (.85 + r() * .3), h = (alto - desde) / capas * 1.75, p = [], n = 11, giro = r() * 6;
    const q = i => { const a = giro + i / n * PI2 * 1, R2 = R * (i % 2 ? .52 : 1); return [Math.cos(a) * R2, i % 2 ? h * .1 : -h * .12, Math.sin(a) * R2]; };
    for (let i = 0; i < n; i++) p.push(0, h, 0, ...q((i + 1) % n), ...q(i));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    T.pon('hojas', g, (x, yy, z) => { const l = .5 + .5 * Math.hypot(x, z) / R; return [l, l, l]; }, 0, y, 0);
  }
  return T.geo('hojas');
}
function bola(det, aplasta, rug, semilla) {
  const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (ruido(x * 1.7 + semilla, y * 1.7 + z * 1.3 + semilla) - .5) * rug; p.setXYZ(i, x * k, y * k * aplasta, z * k); }
  return g;
}
function arbolRedondo() {
  const T = new Taller(.3); T.pon('hojas', new THREE.CylinderGeometry(.16, .32, 3, 6), '#5a4434', 0, 1.4, 0);
  const c = (x, y) => { const l = .55 + .12 * (y - 2); return [l, l, l]; };
  for (const [x, y, z, s] of [[0, 4, 0, 1.9], [1.1, 3.5, .4, 1.3], [-1.1, 3.6, -.3, 1.35], [.1, 3.5, -1.1, 1.2], [.2, 5, .2, 1.3]]) { const b = bola(1, .85, .6, x * 9 + 20); b.scale(s, s, s); T.pon('hojas', b, c, x, y, z); }
  return T.geo('hojas');
}
const GEO = {
  abeto: abeto(9, 2.5, 8, 1.1, 1), alto: abeto(21, 3.1, 8, 9, 4), redondo: arbolRedondo(),
  roca: new Taller(.45).pon('piedra', bola(1, .68, 1, 12), '#ffffff').geo('piedra'),
  losa: new Taller(.45).pon('piedra', bola(1, .3, .5, 33), '#ffffff').geo('piedra'),
};

function sembrar(escena, geo, mat, puntos) {         // puntos: [x, z, escala, color, radioChoque, hundido, escalaY]
  if (!puntos.length) return; const m = new THREE.InstancedMesh(geo, mat, puntos.length), o = new THREE.Object3D(), r = azar(puntos.length), c = new THREE.Color();
  puntos.forEach(([x, z, s, col, rc, hundido = 0, sy = 1], i) => {
    o.position.set(x, suelo(x, z) - hundido, z); o.rotation.set((r() - .5) * .08, r() * 6.3, (r() - .5) * .08); o.scale.set(s, s * sy, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.set(col).multiplyScalar(.8 + r() * .4)); if (rc) CHOQUES.push([x, z, x, z, rc]);
  });
  m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); escena.add(m);
}

const BOSQUE = { // zona: [geometría, cantidad, escala mín, máx, color, distancia mín. al sendero]
  casa: ['redondo', 7, .8, 1.3, '#3f7434', 14], trigal: ['redondo', 3, .9, 1.3, '#6a6a2a', 24], valle: ['abeto', 170, .8, 1.7, '#2f4a3a', 5],
  capilla: ['abeto', 5, .5, .8, '#2a1c38', 22], rojo: ['alto', 330, .75, 1.15, '#38211c', 3.2], castillo: ['redondo', 70, .9, 1.9, '#2f5058', 12], cabana: ['abeto', 230, .8, 1.8, '#26442a', 5.5],
};
const ROCAS = { casa: [18, .4, 1.3, '#9a968c'], trigal: [8, .5, 1.4, '#8a8468'], valle: [22, .4, 1.6, '#9a988c'], capilla: [55, .5, 2.6, '#8a7a96'], rojo: [14, .4, 1.1, '#5a2a22'], castillo: [26, .4, 1.4, '#6f7898'], cabana: [55, .6, 3, '#a4a6b0'] };
function vegetacion(escena) {
  const r = azar(21);
  const punto = (z, min) => {                       // la mitad cerca del sendero para enmarcar el paseo
    for (let k = 0; k < 60; k++) {
      const a = z.ang + (r() - .5) * PI2 / N, R = 104 + r() * 152, x = Math.cos(a) * R, y = Math.sin(a) * R, d = distSendero(x, y);
      if (d < min || (k < 30 && d > min + 16 && r() < .6) || Math.hypot(x - z.x, y - z.z) < 17) continue;
      const s = x * z.cos + y * z.sin, p = -x * z.sin + y * z.cos; if (z.id === 'cabana' && s > 150 && s < 216 && p > -3 && p < 13) continue; // claro para ver la cabaña
      return [x, y];
    }
  };
  for (const z of ZONAS) {
    const [g, n, a, b, c, d] = BOSQUE[z.id], P = [];
    for (let i = 0; i < n; i++) { const p = punto(z, d); if (p) { const s = mezcla(a, b, r()); P.push([...p, s, c, .45 * s, .15, .85 + r() * .4]); } }
    sembrar(escena, GEO[g], MAT.hojas, P);
    const [m, ra, rb, rc] = ROCAS[z.id], Q = [];
    for (let i = 0; i < m; i++) { const s = mezcla(ra, rb, r() ** 2), p = punto(z, 2.4 + s); if (p) Q.push([...p, s, rc, s * .85, s * .15]); }
    sembrar(escena, GEO.roca, MAT.hojas, Q);
  }
  const Z = ZONAS.find(z => z.id === 'cabana'), L = [], ini = radioAnillo(Z.ang), fin = finSendero(Z); // losas del sendero
  for (let s = ini; s < fin; s += 1.25) for (const l of [-.75, .75]) {
    const u = (s - ini) / (fin - ini), p = Z.curva * Math.sin(u * PI2) * (1 - u * .4) + l + (r() - .5) * .5, t = s + (r() - .5) * .5 + l * .4;
    L.push([t * Z.cos - p * Z.sin, t * Z.sin + p * Z.cos, .5 + r() * .22, '#b8b4a8', 0, .03]);
  }
  sembrar(escena, GEO.losa, MAT.hojas, L);
}

function muroPuerta(w, h, pw, ph, gablete = 0, punta = false) { // muro con vano; base en y=0, centrado
  const s = new THREE.Shape(), a = pw / 2, v = ph * .6; s.moveTo(-w / 2, 0); s.lineTo(-a, 0); s.lineTo(-a, v);
  s.quadraticCurveTo(-a, punta ? ph * .82 : ph, 0, ph); s.quadraticCurveTo(a, punta ? ph * .82 : ph, a, v);
  s.lineTo(a, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); if (gablete) s.lineTo(0, h + gablete); s.lineTo(-w / 2, h);
  return new THREE.ExtrudeGeometry(s, { depth: .8, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -.4);
}
const vano = (w, h) => new THREE.PlaneGeometry(w + .1, h).translate(0, h / 2, 0);
function castillo(T, C, torres, alto, color, agujas) {  // torres: [x, z, radio, altura] en orden; la puerta va entre las dos primeras
  torres.forEach(([x, z, r, h]) => {
    T.pon('piedra', new THREE.CylinderGeometry(r, r * 1.08, h + 2, 9), color, x, h / 2 - 1, z); C.push([x, z, x, z, r]);
    T.pon('piedra', new THREE.CylinderGeometry(r * 1.2, r, 1, 9), color, x, h + .2, z);
    if (agujas) T.pon('teja', new THREE.ConeGeometry(r * 1.3, r * 3.6, 9), '#4a4450', x, h + .7 + r * 1.8, z);
    else { T.pon('piedra', new THREE.CylinderGeometry(r * 1.2, r * 1.2, 1.1, 9), color, x, h + 1.2, z);
      for (let i = 0; i < 9; i += 1) { const a = i / 9 * PI2; if (i !== 4) T.caja('piedra', r * .42, 1.1, .6, color, x + Math.sin(a) * r * 1.08, h + 1.7, z + Math.cos(a) * r * 1.08, a); } }
  });
  torres.forEach(([x, z], i) => {
    const [x2, z2] = torres[(i + 1) % torres.length], L = Math.hypot(x2 - x, z2 - z), a = Math.atan2(-(z2 - z), x2 - x), mx = (x + x2) / 2, mz = (z + z2) / 2, h = i ? alto : alto * .72;
    if (i) { T.caja('piedra', L, h + 1, .9, color, mx, -1, mz, a); C.push([x, z, x2, z2, .5, 1]); }
    else { T.pon('piedra', muroPuerta(L, h, 2.8, 4.8), color, mx, 0, mz, a); T.pon('sombra', vano(2.8, 4.8), '#0b0a12', mx, 0, mz, a); for (const [p, q] of [[0, .5 - 1.5 / L], [.5 + 1.5 / L, 1]]) C.push([mezcla(x, x2, p), mezcla(z, z2, p), mezcla(x, x2, q), mezcla(z, z2, q), .5, 1]); }
    for (let k = 1; k < L / 1.7 - .5; k++) { const f = k * 1.7 / L; T.caja('piedra', .85, 1, .9, color, mezcla(x, x2, f), h, mezcla(z, z2, f), a); }
  });
}
const LUGARES = {                                    // en coordenadas locales: +z mira hacia el sendero
  casa(T, C) {
    const c = '#b4ae9e', r = azar(9);
    T.pon('piedra', muroPuerta(8, 7.4, 1.9, 3.9).translate(0, 0, 0), c, 0, 0, 4.5); T.pon('sombra', vano(1.9, 3.9), '#0d0c0e', 0, 0, 4.5);
    T.caja('piedra', 8, 9, .8, c, 0, -1, -4.5); T.caja('piedra', .8, 9, 9.8, c, -3.61, -1, 0); T.caja('piedra', .8, 9, 9.8, c, 3.61, -1, 0);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { T.caja('piedra', .9, .2 + r() * .6, .78, c, i * .9 - 3.6, 7.35, s * 4.5); T.caja('piedra', .78, .2 + r() * .6, 1, c, s * 3.61, 7.9, i - 4); }
    C.push([-4, 4.5, -1.1, 4.5, .5, 1], [1.1, 4.5, 4, 4.5, .5, 1], [-4, -4.5, 4, -4.5, .5, 1], [-3.6, -4.5, -3.6, 4.5, .5, 1], [3.6, -4.5, 3.6, 4.5, .5, 1]);
  },
  trigal(T, C) { castillo(T, C, [[-6, 6, 1.7, 14], [6, 6, 1.7, 14], [6, -6, 1.7, 17], [-6, -6, 1.7, 14]], 11, '#77736a', true); },
  valle(T, C) {                                      // hito de piedras y banco
    [1.3, 1.05, .8, .55, .32].reduce((y, s, i) => { const b = bola(1, .5, .6, i * 7 + 3); b.scale(s, s, s); T.pon('piedra', b, '#b5b2a8', 0, y + s * .4, 0, i); return y + s * .78; }, 0); C.push([0, 0, 0, 0, 1.2]);
    T.caja('madera', 2.6, .15, .7, '#8a6a48', 4, .55, 1, -.5); T.caja('madera', .2, .6, .6, '#6a5038', 3.1, 0, .5, -.5); T.caja('madera', .2, .6, .6, '#6a5038', 4.9, 0, 1.5, -.5); C.push([3, .5, 5, 1.5, .4]);
  },
  capilla(T, C) {
    const c = '#8d8796', t = '#3a3044';
    T.pon('piedra', muroPuerta(8, 6, 3, 5.4, 5.2, true), c, 0, 0, 7); T.pon('sombra', vano(3, 5.4), '#0a0410', 0, 0, 7); T.pon('piedra', muroPuerta(8, 6, .01, .02, 5.2), c, 0, 0, -7);
    for (const s of [-1, 1]) {
      T.caja('piedra', .8, 7, 14, c, s * 3.61, -1, 0); C.push([s * 3.6, -7, s * 3.6, 7, .5, 1], [s * 1.7, 7, s * 4, 7, .5, 1]);
      T.caja('teja', .35, 7.3, 15.4, t, s * 2.5, 4.95, 0, 0, 0, s * .915); T.caja('piedra', .9, 6.6, 1.2, c, s * 4.2, -.4, 7.1);
      for (const k of [-1, 1]) T.pon('piedra', new THREE.ConeGeometry(.42, 2.6, 4), t, s * 1.75, 16.2, 5 + k * 1.75, .785);
    }
    C.push([-4, -7, 4, -7, .5, 1]);
    T.caja('piedra', 4, 6.4, 4, c, 0, 8.6, 5); T.caja('piedra', 4.4, .4, 4.4, t, 0, 14.8, 5); T.pon('piedra', new THREE.ConeGeometry(2.3, 8, 4), c, 0, 19, 5, .785);
    T.caja('liso', 1.3, 2.4, .1, '#0c0612', 0, 11.6, 7.02); T.caja('piedra', 2.6, 1.1, 1.1, c, 0, 0, -4.8);
    T.caja('brillo', 1.1, 3, .1, '#ff9cf4', 0, 3.6, -6.55); C.push([-1, -4.8, 1, -4.8, .7]);
  },
  rojo(T, C) {                                       // una puerta sola en medio del bosque
    for (const s of [-1, 1]) { T.caja('madera', .35, 3.7, .45, '#5a2c22', s * 1.05, 0, 0); C.push([s * 1.05, 0, s * 1.05, 0, .3]); }
    T.caja('madera', 2.7, .4, .5, '#5a2c22', 0, 3.6, 0); T.caja('brillo', 1.8, 3.6, .05, '#ff7a30', 0, 0, 0); T.caja('piedra', 3.4, .3, 1.6, '#6a3a30', 0, -.12, 0);
  },
  castillo(T, C) { castillo(T, C, [[-5.5, 8, 2.5, 14], [5.5, 9, 3, 18], [14, -8, 2.5, 13], [-10, -10, 2.5, 13]], 11, '#8f98bc', false); },
  cabana(T, C) {
    const m = '#b09a80';
    for (const s of [-1, 1]) T.pon('madera', muroPuerta(6, 3.2, s > 0 ? 1.3 : .01, s > 0 ? 2.4 : .02, 2.6), m, 0, 0, s * 3);
    for (const s of [-1, 1]) { T.caja('madera', .6, 4.2, 6, m, s * 2.7, -1, 0); T.caja('teja', .28, 4.9, 8.4, '#a85a3c', s * 1.75, 2.5, .5, 0, 0, s * .857); T.caja('madera', .25, 3.4, .25, '#6a4a34', s * 2.9, -.4, 4.4); }
    T.caja('liso', 1.4, 2.4, .1, '#130d0a', 0, 0, 2.7); T.caja('piedra', 1, 3, 1, '#a4a0a0', 1.6, 4, -1.6);
    C.push([-3, 3, 3, 3, .4, 1], [-3, -3, 3, -3, .4, 1], [-3, -3, -3, 3, .4, 1], [3, -3, 3, 3, .4, 1], [-2.9, 4.4, -2.9, 4.4, .2], [2.9, 4.4, 2.9, 4.4, .2]);
  },
};
function construir(escena) {
  for (const Z of ZONAS) {
    const T = new Taller(), C = []; LUGARES[Z.id](T, C);
    const x0 = Z.id === 'cabana' ? 5 : 0, f = Math.atan2(-Z.cos, -Z.sin) + (Z.id === 'cabana' ? .45 : Z.id === 'casa' ? .25 : Z.id === 'trigal' ? .3 : 0), s = Math.sin(f), c = Math.cos(f), G = T.grupo();
    const gx = Z.x - x0 * Z.sin, gz = Z.z + x0 * Z.cos; G.position.set(gx, suelo(gx, gz), gz); G.rotation.y = f; escena.add(G);
    const w = (x, z) => [gx + x * c + z * s, gz - x * s + z * c];
    for (const [a, b, d, e, r, m] of C) CHOQUES.push([...w(a, b), ...w(d, e), r, m]);
    if (Z.id === 'casa') {
      sembrar(escena, GEO.redondo, MAT.hojas, [[...w(-10, 3), 1.15, '#3f7434', .5]]);
      sembrar(escena, GEO.roca, MAT.hojas, [[-5.5, 4, 1], [-6.6, 5, .8], [-7.8, 4.6, 1.1], [-9, 6.5, .9], [-5.2, 6, .6], [-12, 8, 1.3]].map(([x, z, k]) => [...w(x, z), k, '#8f8a80', k * .8, .2]));
    }
  }
}

function crearPersonaje() {
  const G = new THREE.Group(), pieza = (f, x, y, z) => { const T = new Taller(); f(T); const g = T.grupo(); g.position.set(x, y, z); G.add(g); return g; };
  const tela = '#e9dfc8', piel = '#d9a17c', pant = '#34406e', cuero = '#5a3a28', rojo = '#cf3a30';
  const cuerpo = pieza(T => {
    T.pon('liso', new THREE.CylinderGeometry(.19, .34, .72, 7), tela, 0, .3, 0); T.pon('liso', new THREE.CylinderGeometry(.24, .2, .14, 7), rojo, 0, .68, 0);
    T.caja('liso', .36, .44, .2, cuero, 0, .14, -.32); T.pon('liso', new THREE.CylinderGeometry(.09, .09, .44, 6), rojo, 0, .64, -.32, 0, 0, Math.PI / 2); T.caja('liso', .12, .42, .04, rojo, .1, .26, -.45, 0, .1);
  }, 0, .72, 0);
  const cabeza = pieza(T => {
    T.pon('liso', new THREE.IcosahedronGeometry(.24, 1), piel, 0, .2, .02); T.pon('liso', new THREE.ConeGeometry(.33, .58, 7), tela, 0, .36, -.06, 0, -.22);
    for (const s of [-1, 1]) T.caja('liso', .045, .07, .03, '#1c1a24', s * .09, .15, .235);
  }, 0, 1.42, 0);
  const miembro = (x, y, w, h, a, b) => pieza(T => { T.caja('liso', w, h, w, a, 0, -h, 0); T.caja('liso', w * 1.1, .12, w * 1.5, b, 0, -h - .08, w * .2); }, x, y, 0);
  return { G, cuerpo, cabeza, pi: miembro(-.13, .76, .17, .66, pant, cuero), pd: miembro(.13, .76, .17, .66, pant, cuero), bi: miembro(-.3, 1.32, .12, .46, tela, piel), bd: miembro(.3, 1.32, .12, .46, tela, piel) };
}
