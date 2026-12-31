'use strict';
// Árboles, rocas, edificios y personaje. Cada muro o tronco añade un colisionador (segmento con grosor).
const CHOQUES = [];
// Saca a un personaje de muros, troncos y rocas
function empujar(o, radio) {
  for (let v = 0; v < 2; v++) for (const [ax, az, bx, bz, r] of CHOQUES) {
    if (Math.abs(ax - o.x) > 16 || Math.abs(az - o.z) > 16) continue;
    const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.min(1, Math.max(0, ((o.x - ax) * dx + (o.z - az) * dz) / l)) : 0;
    const ex = o.x - ax - dx * t, ez = o.z - az - dz * t, d = Math.hypot(ex, ez) || .001, m = r + radio; if (d < m) { o.x += ex / d * (m - d); o.z += ez / d * (m - d); }
  }
  const r = Math.hypot(o.x, o.z); if (r > BORDE) { o.x *= BORDE / r; o.z *= BORDE / r; }
}
const lamb = (map, extra) => new THREE.MeshLambertMaterial({ map, vertexColors: true, ...extra });
const MAT = {
  piedra: lamb(TEX.muro, { side: THREE.DoubleSide }), madera: lamb(TEX.madera, { side: THREE.DoubleSide }), teja: lamb(TEX.tejas, { side: THREE.DoubleSide }),
  hojas: lamb(TEX.hojas, { side: THREE.DoubleSide }), liso: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  metal: new THREE.MeshPhongMaterial({ map: TEX.metal, vertexColors: true, side: THREE.DoubleSide, specular: 0x8a8f98, shininess: 22 }),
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
      L.c.push(...(c || color(P[i], P[i + 1], P[i + 2], i / 3)));
    }
    return this;
  }
  caja(mat, w, h, d, color, x, y, z, ...r) { return this.pon(mat, new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, ...r); }
  geo(mat) { const L = this.l[mat], g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', 'p', 3], ['normal', 'n', 3], ['uv', 'u', 2], ['color', 'c', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(L[a], n)); return g; }
  grupo() { const G = new THREE.Group(); for (const k in this.l) { const m = new THREE.Mesh(this.geo(k), MAT[k]); m.castShadow = k !== 'brillo' && k !== 'sombra'; m.receiveShadow = true; G.add(m); } return G; }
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
  redondo: arbolRedondo(),
  roca: new Taller(.45).pon('piedra', bola(1, .68, 1, 12), '#ffffff').geo('piedra'),
};

function sembrar(escena, geo, mat, puntos) {         // puntos: [x, z, escala, color, radioChoque, hundido, escalaY]
  if (!puntos.length) return; const m = new THREE.InstancedMesh(geo, mat, puntos.length), o = new THREE.Object3D(), r = azar(puntos.length), c = new THREE.Color();
  puntos.forEach(([x, z, s, col, rc, hundido = 0, sy = 1], i) => {
    o.position.set(x, suelo(x, z) - hundido, z); o.rotation.set((r() - .5) * .08, r() * 6.3, (r() - .5) * .08); o.scale.set(s, s * sy, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.set(col).multiplyScalar(.8 + r() * .4)); if (rc) CHOQUES.push([x, z, x, z, rc]);
  });
  m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); escena.add(m);
}

function vegetacion(escena) {
  const r = azar(21), arboles = [], rocas = [];
  const punto = min => { for (let k = 0; k < 40; k++) { const a = r() * PI2, R = Math.sqrt(r()) * 246, x = Math.cos(a) * R, z = Math.sin(a) * R; if (distSendero(x, z) > min && Math.hypot(x - LUGAR.x, z - LUGAR.z) > 34) return [x, z]; } return [0, 200]; };
  for (let i = 0; i < 16; i++) { const s = .9 + r() * .7; arboles.push([...punto(20), s, '#6a6a2a', .45 * s, .15, .85 + r() * .4]); }
  for (let i = 0; i < 46; i++) { const s = .5 + r() ** 2 * 1.3; rocas.push([...punto(2.4 + s), s, '#8a8468', s * .85, s * .15]); }
  sembrar(escena, GEO.redondo, MAT.hojas, arboles); sembrar(escena, GEO.roca, MAT.hojas, rocas);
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
function construir(escena) {
  const T = new Taller(), C = []; castillo(T, C, [[-6, 6, 1.7, 14], [6, 6, 1.7, 14], [6, -6, 1.7, 17], [-6, -6, 1.7, 14]], 11, '#77736a', true);
  const f = -Math.PI / 2 + .3, s = Math.sin(f), c = Math.cos(f), G = T.grupo(), w = (x, z) => [LUGAR.x + x * c + z * s, LUGAR.z - x * s + z * c];
  G.position.set(LUGAR.x, suelo(LUGAR.x, LUGAR.z), LUGAR.z); G.rotation.y = f; escena.add(G);
  for (const [a, b, d, e, r, m] of C) CHOQUES.push([...w(a, b), ...w(d, e), r, m]);
}
