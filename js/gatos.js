'use strict';
// La noche: gatos con antenas que salen de la tierra, dos rondas cortas y una tirada de tarot que decide si sigue.
// Si sigue, renace: armadura blanca, rueda de verdad, y la luz que sueltan los gatos trae gatos amigos, otra espada y más.
const COMBATE = {
  empieza: .6,                 // cuánto ha anochecido (0-1) cuando sale el primero
  rondas: [                    // duración (s), segundos entre gatos, máximo a la vez, vida y velocidad
    { dura: 20, cada: 1.7, tope: 8, vida: 2, vel: 1.9 },
    { dura: 20, cada: 1.25, tope: 12, vida: 3, vel: 2.2 },
  ],
  vida: 100, dano: 2, ritmo: 2, zarpazo: 3,
  publico: 16,                 // gatos que rodean al caballero al final
  // Modo libre. Cada regalo cuesta un poco más de luz; al acabar la lista se repite el final
  regalos: ['amigo', 'doble', 'amigo', 'amigo', 'paso', 'amigo', 'filo', 'amigo', 'amigo', 'vida', 'amigo', 'paso', 'amigo', 'filo', 'amigo', 'amigo'], repite: ['filo', 'vida', 'paso'],
  precio: n => 4 + n * 3,
  horda: t => ({ cada: Math.max(.17, .95 - t / 190), tope: Math.min(54, 12 + t / 4), vida: 3 + Math.floor(t / 40 + (t / 90) ** 2), vel: Math.min(4.1, 2.7 + t / 110) }),   // t: segundos
  gigante: 45,                 // cada cuántos segundos sale uno enorme
};
const AVISO = { amigo: 'Un gato se pone de tu lado', doble: 'Doble espada', paso: 'Tus pasos pesan menos', filo: 'Las hojas crecen', vida: 'La armadura te cura' };
const PELAJES = [
  { pelo: '#4fbe47', raya: '#1f6a2a', claro: '#e2e9b8', antena: '#5cff5a' },   // verde
  { pelo: '#474754', raya: '#1b1b22', claro: '#b4b4c4', antena: '#b7a8ff' },   // negro
  { pelo: '#f48fbd', raya: '#b8437d', claro: '#ffe4ec', antena: '#ff7ac0' },   // rosado
  { pelo: '#f4d23e', raya: '#b57d18', claro: '#fff4c6', antena: '#fff04a' },   // amarillo
  { pelo: '#f6f7fb', raya: '#b9c4dc', claro: '#ffffff', antena: '#9fe4ff' },   // blanco: los amigos
];

// Tubo de pocos lados por anillos [x, y, z, radio]; tinte(anillo, cx, cy, cz) da el color de cada cara
function tubo(T, anillos, lados, tinte) {
  const p = [], col = [], P = anillos.map(a => new THREE.Vector3(a[0], a[1], a[2])), eje = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3();
  const R = anillos.map((a, i) => { eje.subVectors(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)]).normalize(); u.set(1, 0, 0).addScaledVector(eje, -eje.x).normalize(); w.crossVectors(eje, u); return Array.from({ length: lados }, (_, k) => { const g = (k + .5) / lados * PI2; return P[i].clone().addScaledVector(u, Math.cos(g) * a[3]).addScaledVector(w, Math.sin(g) * a[3]); }); });
  const cara = (a, b, c, i) => { p.push(...a, ...b, ...c); col.push(rgb(tinte(i, (a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3))); };
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < lados; k++) { const q = (k + 1) % lados, a = R[i][k], b = R[i][q], c = R[i + 1][k], d = R[i + 1][q]; cara(a, b, c, i); cara(b, d, c, i); }
  for (let k = 1; k < lados - 1; k++) { cara(R[0][0], R[0][k + 1], R[0][k], 0); const Z = R[R.length - 1]; cara(Z[0], Z[k], Z[k + 1], R.length - 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); T.pon('liso', g, (x, y, z, v) => col[v / 3 | 0]);
}
function piezasGato(c) {                              // +z hacia delante; cada pieza con su articulación en el origen
  const pieza = f => { const T = new Taller(); f(T); return T; }, bola2 = (x, y, z) => new THREE.IcosahedronGeometry(1, 1).scale(x, y, z);
  const lomo = [-.26, -.2, -.08, -.01, .12, .19, .32, .39, .52, .59, .72, .8, .9], grueso = z => .33 * Math.sqrt(Math.max(.12, 1 - ((z - .3) / .72) ** 2)) + .02 * Math.cos(z * 7);
  const cuerpo = pieza(T => tubo(T, lomo.map(z => [0, .02 + .05 * z, z, grueso(z)]), 8, (i, x, y, z) => y < -.12 || (z > .62 && y < .12) ? c.claro : i % 2 ? c.pelo : i ? c.raya : c.pelo));
  const cabeza = pieza(T => {
    const g = bola2(.35, .3, .3).translate(0, .16, .12), col = [], p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) { const m = k => (p[k](i) + p[k](i + 1) + p[k](i + 2)) / 3, x = m('getX'), y = m('getY'), z = m('getZ'); col.push(rgb(y < .06 && z > .1 ? c.claro : (y > .33 && Math.abs(x) < .12) || (Math.abs(x) > .24 && y < .2) ? c.raya : c.pelo)); }
    T.pon('liso', g, (x, y, z, v) => col[v / 3 | 0]);
    T.pon('liso', bola2(.17, .105, .12), c.claro, 0, .045, .36); T.pon('liso', new THREE.ConeGeometry(.05, .05, 3), c.raya, 0, .12, .465, 0, Math.PI);
    T.caja('liso', .1, .014, .02, '#a8442e', .02, .19, .425, 0, -.3, .75);          // rasguño en la nariz
    for (const s of [-1, 1]) {
      T.pon('liso', bola2(.125, .115, .05), c.claro, s * .165, .2, .345, s * .35); T.pon('liso', bola2(.098, .092, .06), '#050508', s * .168, .2, .368, s * .35);
      T.pon('liso', new THREE.ConeGeometry(.14, .3, 4), c.pelo, s * .23, .5, .06, .3 * s, 0, -s * .3); T.pon('liso', new THREE.ConeGeometry(.085, .21, 3), c.claro, s * .225, .475, .13, 0, 0, -s * .3);
      tubo(T, [[s * .08, .4, .12, .03], [s * .1, .56, .13, .024], [s * .15, .7, .13, .02], [s * .23, .82, .13, .018]], 5, () => c.antena);
    }
  });
  const luces = pieza(T => { for (const s of [-1, 1]) { T.pon('brillo', bola2(.062, .062, .062), c.antena, s * .24, .86, .13); T.caja('brillo', .028, .028, .02, '#ffffff', s * .14, .225, .42); } });
  const pata = pieza(T => { tubo(T, [[0, .06, 0, .13], [0, -.14, 0, .115], [0, -.2, 0, .11], [0, -.32, 0, .095], [0, -.38, 0, .09], [0, -.5, 0, .082], [0, -.62, .01, .08]], 6, i => i === 1 || i === 3 ? c.raya : i > 4 ? c.claro : c.pelo); T.pon('liso', bola2(.11, .07, .15), c.claro, 0, -.65, .05); });
  const cola = pieza(T => tubo(T, [[0, 0, 0, .075], [0, .04, -.16, .085], [0, .1, -.26, .088], [0, .22, -.38, .09], [0, .32, -.44, .09], [0, .5, -.48, .09], [0, .6, -.47, .088], [0, .74, -.4, .085], [0, .84, -.3, .06]], 6, i => i === 1 || i === 3 || i === 5 || i > 6 ? c.raya : c.pelo));
  return { cuerpo, cabeza, luces, pata, cola };
}

function crearCombate(escena, J) {
  const $ = id => document.getElementById(id), MAX = 60, r = Math.random;
  const Z = { salpica: (...a) => salpica(...a), fase: 'calma', ronda: 0, t: 0, caidos: 0, vida: COMBATE.vida, dolor: 0, gatos: [], amigos: [], chispas: [], luz: 0, regalos: 0, renace: null };
  const inst = (T, k, n) => { const i = new THREE.InstancedMesh(T.geo(k), MAT[k], n); i.count = 0; i.frustumCulled = false; i.castShadow = i.receiveShadow = k === 'liso'; escena.add(i); return i; };
  const juegos = PELAJES.map(c => { const p = piezasGato(c); return { cuerpo: inst(p.cuerpo, 'liso', MAX), cabeza: inst(p.cabeza, 'liso', MAX), luces: inst(p.luces, 'brillo', MAX), pata: inst(p.pata, 'liso', MAX * 4), cola: inst(p.cola, 'liso', MAX) }; });
  const cubo = k => { const T = new Taller(); T.caja(k, .1, .1, .1, '#ffffff', 0, -.05, 0); return inst(T, k, 200); };
  const motas = { liso: cubo('liso'), brillo: cubo('brillo') }, polvo = { liso: [], brillo: [] };   // tierra y pelusa / ascuas
  const tierra = new THREE.Color('#6a5238'), pelusa = PELAJES.map(c => new THREE.Color(c.pelo)), ceniza = new THREE.Color('#f4f2ee'), ascuas = ['#ff7a20', '#ffc04a', '#ff4a18'].map(c => new THREE.Color(c));
  const salpica = (x, y, z, n, c = tierra, f = 2.4) => { while (n--) { if (polvo.liso.length >= 200) polvo.liso.shift(); const a = r() * PI2, v = f * (.3 + r()); polvo.liso.push({ x, y, z, vx: Math.cos(a) * v, vy: 1.5 + r() * f, vz: Math.sin(a) * v, g: 10, t: .6 + r() * .5, s: .5 + r(), c }); } };
  const ascua = () => { if (polvo.brillo.length >= 200) return; const a = r() * PI2, d = r() ** .6 * 5; polvo.brillo.push({ x: J.x + Math.cos(a) * d, y: J.y + r() * .6, z: J.z + Math.sin(a) * d, vx: r() - .5, vy: .7 + r() * 1.3, vz: r() - .5, g: -.5, t: 1.6 + r() * 1.6, s: .3 + r() * .5, c: r() < suave(2, 6, Z.t) ? ceniza : ascuas[r() * 3 | 0] }); };   // las brasas acaban en ceniza blanca

  // Luz que sueltan los gatos, y los amigos que llegan con ella
  const luces = (() => { const T = new Taller(); T.pon('brillo', new THREE.OctahedronGeometry(.17), '#ffffff'); return inst(T, 'brillo', 200); })(), tonoLuz = new THREE.Color('#9fe4ff');
  function llegaAmigo() {
    const n = Z.amigos.length, a = J.dir + Math.PI + (r() - .5) * 2.4, x = J.x + Math.sin(a) * 2.2, z = J.z + Math.cos(a) * 2.2;
    Z.amigos.push({ x, z, c: 4, dir: J.dir, sale: 0, esc: 1 + r() * .15, muere: 0, luz: 0, salto: 0, kx: 0, kz: 0, ciclo: r() * 6, sienta: 0, n, espera: 0, presa: null });
    salpica(x, suelo(x, z), z, 14); Sonido.toca('tierra', { x, z, v: .9, t: .8 }); Sonido.toca('maullido', { x, z, v: .8, t: 1.15, tras: .5, eco: .4 }); Sonido.toca('campana', { v: .35, t: 1.4, eco: 1 });
  }
  function regalo() {
    const n = Z.regalos++, L = COMBATE.regalos, q = L[n] || COMBATE.repite[(n - L.length) % COMBATE.repite.length]; frase(AVISO[q], 1900);
    if (q === 'amigo') return llegaAmigo(); if (q === 'doble') J.doble = true; if (q === 'paso') J.rapido = Math.min(1.45, (J.rapido || 1) + .12); if (q === 'filo') { J.escala = Math.min(1.7, (J.escala || 1) + .18); Z.dano++; } if (q === 'vida') Z.vida = Math.min(COMBATE.vida, Z.vida + 45);
    destello(26); Sonido.toca('hierro', { v: .8, t: 1.3, eco: .8 }); Sonido.toca('campana', { v: .35, t: 1.5, eco: 1 });
  }
  const destello = n => { while (n-- && polvo.brillo.length < 200) { const a = r() * PI2, v = 2 + r() * 4; polvo.brillo.push({ x: J.x, y: J.y + .4 + r() * 1.3, z: J.z, vx: Math.cos(a) * v, vy: 1 + r() * 3, vz: Math.sin(a) * v, g: 2, t: .7 + r() * .7, s: .6 + r() * .7, c: r() < .5 ? ceniza : tonoLuz }); } };
  function hiere(z, n, fuerza, dx, dz, d) {
    z.vida -= n; z.luz = 1; const f = fuerza / (z.esc > 2 ? 4 : 1); z.kx = dx / d * f; z.kz = dz / d * f; const cae = z.vida <= 0; salpica(z.x, suelo(z.x, z.z) + 1, z.z, cae ? 14 : 5, pelusa[z.c]);
    if (!cae) return; z.muere = .01; Z.caidos++; Sonido.toca('maullido', { x: z.x, z: z.z, v: .5, t: z.esc > 2 ? .6 : 1.45, cada: .5 });
    if (Z.libre) for (let i = z.esc > 2 ? 10 : 1; i--;) if (Z.chispas.length < 200) Z.chispas.push({ x: z.x + (i ? r() * 3 - 1.5 : 0), z: z.z + (i ? r() * 3 - 1.5 : 0), t: r() * 6, v: 0 });
  }
  function pasoLibre(dt) {                             // horda y luz
    const o = COMBATE.horda(Z.t); Z.sig -= dt; if (Z.sig <= 0 && Z.gatos.length < o.tope) { Z.sig = o.cada; nace(11, 16, o); }
    if (Z.t > Z.grande) { Z.grande += COMBATE.gigante; nace(11, 14, { vida: o.vida * 7, vel: 1.9 }, 2.7); Sonido.toca('grunido', { v: 1, t: .5, eco: .8 }); }
    for (let i = Z.chispas.length; i--;) { const c = Z.chispas[i], dx = J.x - c.x, dz = J.z - c.z, d = Math.hypot(dx, dz) || .01; c.t += dt; if (d < 4 || c.v) { c.v = Math.min(14, c.v + dt * 26); c.x += dx / d * Math.min(d, c.v * dt); c.z += dz / d * Math.min(d, c.v * dt); }
      if (d < .6) { Z.chispas.splice(i, 1); Sonido.toca('campana', { v: .1, t: 2.4 + Z.luz / COMBATE.precio(Z.regalos), cada: .05, eco: .4 }); if (++Z.luz >= COMBATE.precio(Z.regalos)) { Z.luz = 0; regalo(); } } }
  }
  // Los amigos van en corro con el caballero, saltan sobre el enemigo más cercano y vuelven; al final se sientan a su lado
  function pasoAmigos(dt) {
    const A = Z.amigos, lucha = Z.fase === 'lucha'; for (const a of A) {
      a.sale = Math.min(1.2, a.sale + dt / 1.1); a.salto = Math.max(0, a.salto - dt / .4); a.espera -= dt; if (a.sale < 1) continue;
      if (!lucha || a.presa?.muere || (a.presa && Math.hypot(a.presa.x - J.x, a.presa.z - J.z) > 11)) a.presa = null;
      if (lucha && !a.presa && a.espera <= 0) { let m = 10; for (const z of Z.gatos) { if (z.muere || z.sale < .7) continue; const d = Math.hypot(z.x - a.x, z.z - a.z) + (A.some(o => o.presa === z) ? 3 : 0); if (d < m && Math.hypot(z.x - J.x, z.z - J.z) < 9) { m = d; a.presa = z; } } }
      const g = a.n * 2.4 + .6, R = lucha ? 1.9 + a.n % 3 * .7 : 1.7, p = a.presa, tx = p ? p.x : J.x + Math.sin(g) * R, tz = p ? p.z : J.z + Math.cos(g) * R, dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz) || .01, cerca = p ? .9 + Math.max(0, p.esc - 1.3) * .6 : .35;
      if (d > 26) { a.x = J.x + Math.sin(g) * 3; a.z = J.z + Math.cos(g) * 3; a.sale = .3; continue; }
      if (p && d < cerca + .5 && a.espera <= 0) { a.espera = .75; a.salto = 1; hiere(p, 2 + Math.floor(Z.dano / 3), 4, dx, dz, d); Sonido.toca('grunido', { x: a.x, z: a.z, v: .3, t: 1.5, cada: .8 }); Sonido.toca('golpe', { x: p.x, z: p.z, v: .5, t: 1.3, cada: .08 }); a.presa = null; }
      const va = d > cerca && !(d < .9 && !p && J.vel < .3), v = va ? Math.min(p ? 7 : 6.5, 1.5 + d * 3) : 0; a.x += dx / d * v * dt; a.z += dz / d * v * dt; a.anda = Math.min(1, v); a.ciclo += v * 3 * dt;
      const mira = va || p ? Math.atan2(dx, dz) : lucha ? J.dir : Math.atan2(J.x - a.x, J.z - a.z), q = mira - a.dir; a.dir += Math.atan2(Math.sin(q), Math.cos(q)) * Math.min(1, dt * 9); a.sienta += ((va || p ? 0 : 1) - a.sienta) * Math.min(1, dt * 4); empujar(a, .3);
    }
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const x = A[j].x - A[i].x, z = A[j].z - A[i].z, d = Math.hypot(x, z) || .01; if (d < .9) { const k = (.9 - d) / d * .15; A[i].x -= x * k; A[i].z -= z * k; A[j].x += x * k; A[j].z += z * k; } }
  }

  const frase = (txt, ms) => { const f = $('frase'); f.textContent = txt; f.classList.add('ver'); clearTimeout(frase.t); if (ms) frase.t = setTimeout(() => f.classList.remove('ver'), ms); };
  let color = r() * 4 | 0;
  function nace(cerca, lejos, op, esc) {
    if (Z.gatos.length >= MAX) return; const dentro = Math.hypot(J.x - LUGAR.x, J.z - LUGAR.z) < 11; let x, z;
    for (let k = 0; k < 20; k++) {
      const a = r() * PI2, d = dentro ? 2 + r() * 3 : cerca + r() * (lejos - cerca); x = (dentro ? LUGAR.x : J.x) + Math.cos(a) * d; z = (dentro ? LUGAR.z : J.z) + Math.sin(a) * d;
      if (Math.hypot(x, z) < BORDE - 2 && (dentro || Math.hypot(x - LUGAR.x, z - LUGAR.z) > 15)) break;
    }
    Z.gatos.push({ x, z, c: color++ % 4, dir: Math.atan2(J.x - x, J.z - z), sale: -r() * .3, vida: op.vida, v: op.vel * (.85 + r() * .3), g2: -1, esc: esc || 1.12 + r() * .22, muere: 0, luz: 0, ataca: 0, salto: 0, kx: 0, kz: 0, ciclo: r() * 6, giro: -1, sienta: 0 });
    salpica(x, suelo(x, z), z, 8, tierra); Sonido.toca('tierra', { x, z, v: .8, t: .75, cada: .05 }); if (r() < .6) Sonido.toca('maullido', { x, z, v: .5, t: 1 + r() * .3, tras: .8, cada: 1.3, eco: .4 });
  }
  function empieza(n) { Z.ronda = n; Z.t = 0; Z.sig = 1; Z.fase = 'lucha'; frase('Ronda ' + n, 2400); Sonido.toca('campana', { v: .9, t: .5, eco: .8 }); for (let i = 0; i < 3; i++) nace(6, 10, COMBATE.rondas[n - 1]); }
  function libera() { Z.fase = 'lucha'; Z.libre = true; Z.t = 0; Z.sig = 3.2; Z.grande = COMBATE.gigante; Z.dano = 3; $('hudLuz').hidden = false; }
  const calla = () => { Z.t = 0; $('hud').hidden = $('rodar').hidden = true; clearTimeout(frase.t); $('frase').classList.remove('ver'); };
  // Se arrodilla, duda, y los gatos se sientan a mirar la tirada
  function duda() { calla(); Z.fase = 'tarot'; Z.suelta = Z.abierto = Z.dicho = false; Sonido.musica('tarot'); while (Z.gatos.filter(z => !z.muere).length < COMBATE.publico && Z.gatos.length < MAX) nace(4.5, 8, { vida: 99, vel: 2.1 }); }
  function sigue(si) {
    Sonido.fondo('ronroneo', 0); if (!si) return termina(true);
    Z.fase = 'alza'; Z.t = 0; J.levanta = true; Sonido.toca('hierro', { v: 1, t: .6, eco: .6 }); Sonido.toca('cadena', { v: .7 });
  }
  function espanta() {                                 // al ponerse en pie, la espada barre a los que miraban
    Z.barrido = true; J.renacido = true; Z.renace?.(); destello(90); Sonido.toca('mandoble', { v: 1, t: .9 }); Sonido.toca('golpe', { v: .8, t: .7, tras: .15 }); Sonido.toca('maullido', { v: .6, t: 1.4, tras: .25 });
    for (const z of Z.gatos) if (!z.muere) { const dx = z.x - J.x, dz = z.z - J.z, d = Math.hypot(dx, dz) || 1; z.muere = .01; z.kx = dx / d * 9; z.kz = dz / d * 9; z.luz = 1; salpica(z.x, suelo(z.x, z.z) + 1, z.z, 6, pelusa[z.c]); }
  }
  // Final: se queda de rodillas y se deja vencer
  let F = null;
  function termina(aProposito) {
    if (Z.fase === 'fin') return; Z.aguante = Math.floor(Z.t); Z.dicho = aProposito ? Z.dicho : false; Z.fase = 'fin'; calla(); Sonido.musica('rendirse');
    F = aProposito ? { arder: .8, rinde: -2.2, cierra: 11 } : { arder: 99, rinde: 0, cierra: Z.libre ? 10 : 7 };   // tras las cartas ya está de rodillas
  }

  let espera = 1.2, giroN = 0, tGiro = -1;
  function espadazo(dt) {
    const DUR = J.renacido ? .5 : .85, ALCANCE = 3.35 * (1 + ((J.escala || 1) - 1) * .8), hojas = J.doble ? [0, Math.PI] : [0]; espera -= dt; if (J.gira) { tGiro = -1; J.giro = J.alza = 0; return; }
    if (tGiro < 0) { if (espera <= 0 && !J.rueda && Z.gatos.some(z => !z.muere && z.sale > .5 && Math.hypot(z.x - J.x, z.z - J.z) < ALCANCE + .3 * z.esc)) { tGiro = 0; giroN++; Sonido.toca('mandoble', { v: 1, t: .95 }); Sonido.toca('capa', { v: .35 }); } else { J.giro = 0; J.alza = 0; return; } }
    const antes = J.giro; tGiro += dt / DUR; const u = Math.min(1, tGiro); J.giro = u * u * (3 - 2 * u) * PI2; J.alza = Math.max(0, Math.sin(Math.PI * Math.min(1, u * 1.05))) ** .6;
    for (const lado of hojas) for (const z of Z.gatos) {   // la hoja sale de la espalda y barre el círculo entero
      const marca = lado ? 'g2' : 'giro'; if (z.muere || z[marca] === giroN || z.sale < .35) continue; const dx = z.x - J.x, dz = z.z - J.z, d = Math.hypot(dx, dz) || .01; if (d > ALCANCE + .3 * z.esc) continue;
      const a = ((Math.atan2(dx, dz) - J.dir - Math.PI - lado) % PI2 + PI2 * 2) % PI2; if (a > J.giro || a < antes - .5) continue;
      z[marca] = giroN; hiere(z, Z.dano || COMBATE.dano, 7.5, dx, dz, d);
      Sonido.toca('golpe', { x: z.x, z: z.z, v: .9, t: .8, cada: .04 }); Sonido.toca('hierro', { x: z.x, z: z.z, v: .35, t: .7, cada: .15 });
    }
    if (u >= 1) { tGiro = -1; J.giro = 0; J.alza = 0; espera = (J.renacido ? 1.05 : COMBATE.ritmo) - DUR; }
  }

  const suelta = () => { if (Z.suelta) return; Z.suelta = true; Sonido.toca('hierro', { v: 1, t: .5, eco: .7 }); Sonido.toca('cadena', { v: .6, t: .8 }); Sonido.toca('caida', { v: 1, t: .8, tras: .7, eco: .4 }); };
  Z.paso = (dt, noche) => {
    Z.t += dt; Z.dolor = Math.max(0, Z.dolor - dt * 1.8);
    for (const l of [polvo.liso, polvo.brillo]) for (let i = l.length; i--;) { const p = l[i]; p.t -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.t <= 0) l.splice(i, 1); }
    if (Z.fase === 'calma') { if (noche < COMBATE.empieza) return; $('hud').hidden = false; $('titulo').classList.add('fuera'); $('ayuda').classList.add('fuera'); empieza(1); }
    pasoAmigos(dt); if (Z.fase === 'lucha' && Z.libre) pasoLibre(dt);
    else if (Z.fase === 'lucha') {
      const o = COMBATE.rondas[Z.ronda - 1]; Z.sig -= dt; if (Z.sig <= 0 && Z.gatos.length < o.tope) { Z.sig = o.cada; nace(7, 12, o); }
      if (Z.t >= o.dura) Z.ronda < COMBATE.rondas.length ? empieza(Z.ronda + 1) : duda();
    }
    const fin = Z.fase === 'fin', mira = Z.fase === 'tarot';   // durante las cartas los gatos esperan sentados
    if (mira) {
      J.giro = J.alza = 0; J.rinde = Math.min(1, Math.max(0, (Z.t - .5) / 2)); if (J.rinde > 0) suelta();
      if (Z.t > 1.2 && !Z.dicho) { Z.dicho = 1; frase(HISTORIA.duda, 3400); } if (Z.t > 7 && Z.dicho === 1) { Z.dicho = 2; frase(HISTORIA.azar, 4400); Sonido.toca('campana', { v: .5, t: .5, eco: 1 }); } Sonido.fondo('ronroneo', Z.t > 2 ? .4 : 0, .8);
      if (Z.t > 13.8 && !Z.abierto) { Z.abierto = true; Tarot.abre().then(sigue); }
    }
    if (Z.fase === 'alza') {
      J.rinde = Math.max(0, 1 - Z.t / 1.8); if (Z.t > 1.1 && !Z.barrido) espanta();
      if (Z.t > 2.4) { J.levanta = Z.barrido = false; tGiro = -1; espera = .6; Z.vida = COMBATE.vida; $('hud').hidden = false; $('rodar').hidden = !document.body.classList.contains('tactil'); libera(); frase(HISTORIA.renace, 4200); if (!document.body.classList.contains('tactil')) { const q = $('queja'); q.textContent = 'Espacio'; q.classList.add('ver'); setTimeout(() => q.classList.remove('ver'), 4200); } }
    }
    if (fin) {
      if (Z.t > F.arder && !Z.dicho) { Z.dicho = true; frase(HISTORIA.final); }
      J.rinde = Math.min(1, Math.max(0, (Z.t - F.rinde) / 2.2)); J.cae = suave(F.rinde + 2.6, F.rinde + 5, Z.t); J.giro = 0; J.alza = 0;
      if (Z.t > F.arder && r() < dt * 45) { ascua(); if (r() < .35) Sonido.ascuas(); }
      if (Z.libre && Z.t > 1.6 && !Z.dicho) {        // cuánto resistió, con su mejor marca
        Z.dicho = true; const m = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; let mejor = 0; try { mejor = +localStorage.getItem('noitra-marca') || 0; if (Z.aguante > mejor) localStorage.setItem('noitra-marca', Z.aguante); } catch { /* sin almacenamiento */ }
        frase(`Resististe ${m(Z.aguante)}` + (Z.aguante > mejor ? (mejor ? '. Nunca habías llegado tan lejos' : '') : `. Tu mejor noche: ${m(mejor)}`));
      }
      if (J.rinde > 0) suelta();
      if (J.cae > .4 && !Z.vencido) { Z.vencido = true; Sonido.toca('caida', { v: 1, t: .65, eco: .5 }); }
      Sonido.fondo('ronroneo', Z.t > 2 ? .55 : 0, .8); if (Z.t > F.rinde + 2 && r() < dt * 1.6) Sonido.toca('maullido', { x: J.x + r() * 6 - 3, z: J.z + r() * 6 - 3, v: .4, t: .85 + r() * .4, cada: .7, eco: .4 });
      if (Z.t > F.cierra - 2 && !Z.calla) { Z.calla = true; Sonido.apaga(.8); }
      if (Z.t > F.cierra - 2.6) $('velo').classList.add('ver'); if (Z.t > F.cierra + 1 && !Z.fuera) { Z.fuera = true; location.reload(); }
    } else if (Z.fase === 'lucha') espadazo(dt);

    for (const z of Z.gatos) {
      z.luz = Math.max(0, z.luz - dt * 5); z.sale += dt / 1.4; z.salto = Math.max(0, z.salto - dt / .45); if (z.muere) { z.muere += dt / .55; z.x += z.kx * dt; z.z += z.kz * dt; continue; }
      const dx = J.x - z.x, dz = J.z - z.z, d = Math.hypot(dx, dz) || .01, q = Math.min(1, dt * 7); z.x += z.kx * dt; z.z += z.kz * dt; z.kx -= z.kx * q; z.kz -= z.kz * q;
      if (z.sale < 1) continue;
      const da = Math.atan2(dx, dz) - z.dir; z.dir += Math.atan2(Math.sin(da), Math.cos(da)) * Math.min(1, dt * 5);
      const cerca = mira ? 3.1 : fin ? .95 : 1.15, tarde = fin && Z.t > 3.4 && d > 1.9 && d < 4.5, quieto = (mira && d < cerca + 1.2 && Z.t > 2.5) || tarde; z.come = fin && d < 1.9;
      z.sienta += ((quieto ? 1 : 0) - z.sienta) * Math.min(1, dt * 4);
      if (d > cerca && !quieto) { const v = z.v * Math.min(1, (d - cerca) * 3); z.x += Math.sin(z.dir) * v * dt; z.z += Math.cos(z.dir) * v * dt; z.ciclo += v * 4 * dt; z.anda = Math.min(1, v); } else { z.anda = 0; if (mira && d < cerca) { z.x -= dx / d * dt * 2; z.z -= dz / d * dt * 2; } }
      if (d > 30 && !fin) { const a = r() * PI2, l = Z.libre ? 15 : 11; z.x = J.x + Math.cos(a) * l; z.z = J.z + Math.sin(a) * l; z.sale = 0; }
      z.ataca -= dt; if (Z.fase === 'lucha' && !J.gira && d < 1.6 + Math.max(0, z.esc - 1.5) && z.ataca <= 0) { z.ataca = 1.2; z.salto = 1; Sonido.toca('grunido', { x: z.x, z: z.z, v: .6, t: 1.15, cada: 1.1 }); Sonido.toca('hierro', { v: .5, t: 1.2, cada: .1 }); Z.vida -= COMBATE.zarpazo * (z.esc > 2 ? 3 : 1) * (Z.libre ? 1 + Z.t / 260 : 1); Z.dolor = 1; if (Z.vida <= 0) { Z.vida = 0; termina(false); break; } }
    }
    const L = Z.gatos, sep0 = mira ? 1.25 : fin ? .75 : 1.1;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.muere || b.muere) continue; const x = b.x - a.x; if (x > 3 || x < -3) continue; const z = b.z - a.z, d = Math.hypot(x, z) || .01, sep = sep0 * (a.esc > 2 || b.esc > 2 ? 1.7 : 1); if (d < sep) { const p = (sep - d) / d * .2; a.x -= x * p; a.z -= z * p; b.x += x * p; b.z += z * p; } }
    for (const z of L) if (!z.muere) empujar(z, .35);
    Z.gatos = L.filter(z => z.muere < 1);
  };

  // ---- Dibujo ----
  const B = new THREE.Matrix4(), H = new THREE.Matrix4(), P = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), c = new THREE.Color(); let viejo = '';
  const mat = (o, x, y, z, rx, ry, rz, s = 1) => o.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(s, s, s));
  Z.dibuja = t => {
    for (const k in motas) { const I = motas[k]; polvo[k].forEach((p, i) => { I.setMatrixAt(i, mat(P, p.x, p.y, p.z, p.t * 9, p.t * 7, 0, p.s)); I.setColorAt(i, p.c); }); I.count = polvo[k].length; I.instanceMatrix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true; }
    luces.count = Z.chispas.length; Z.chispas.forEach((p, i) => { luces.setMatrixAt(i, mat(P, p.x, suelo(p.x, p.z) + .55 + Math.sin(t * 3 + p.t) * .12, p.z, 0, t * 2 + p.t, 0)); luces.setColorAt(i, tonoLuz); }); luces.instanceMatrix.needsUpdate = true; if (luces.instanceColor) luces.instanceColor.needsUpdate = true;
    if (Z.fase === 'calma') return; const n = PELAJES.map(() => 0);
    for (const z of [...Z.gatos, ...Z.amigos]) {
      const I = juegos[z.c], i = n[z.c]++, e = Math.min(1, Math.max(0, z.sale)), a = Math.sin(z.ciclo) * (z.anda || 0), s = z.sienta, brinco = Math.sin(z.salto * Math.PI), saca = (1 - e) * Math.sin(t * 10 + z.ciclo);
      mat(B, z.x, suelo(z.x, z.z) - (1 - e * e * (3 - 2 * e)) * 2.1 * z.esc + brinco * .45 + Math.abs(a) * .04, z.z, -(1 - e) * .9 - brinco * .3, z.dir, saca * .15, z.esc * (z.muere ? 1 - z.muere : 1));
      c.setScalar(1 + z.luz * 2);
      const pon = (o, k, base, ...q) => { o.setMatrixAt(k, mat(P, ...q).premultiply(base)); if (o.material !== MAT.brillo) o.setColorAt(k, c); };
      const come = z.come ? .35 + Math.sin(t * 8 + z.ciclo) * .22 : 0, inc = -.78 * s + come * .5, hy = mezcla(.72, .42, s);   // sentado: cadera baja y lomo erguido
      pon(I.cuerpo, i, B, 0, hy, -.42, inc, 0, a * .05); H.copy(P);
      const cx = .02 + Math.sin(-inc) * .8 + Math.cos(inc) * .24, cz = -.42 + Math.cos(inc) * .84 - Math.sin(-inc) * .16;
      pon(I.cabeza, i, B, 0, hy + cx, cz, come * 1.6 + a * .05, Math.sin(t * .8 + z.ciclo) * .12 * s, Math.sin(t * 1.1 + z.ciclo) * .16 * s + saca * .1); I.luces.setMatrixAt(i, P);
      const brazos = saca * .9 - (1 - e) * 1.2 - brinco * 1.1, zd = mezcla(.24, .08, s), ad = z.come ? Math.sin(t * 11 + z.ciclo) * .6 - .5 : 0;
      pon(I.pata, i * 4, B, .16, .72, zd, a * .55 + brazos + ad, 0, 0); pon(I.pata, i * 4 + 1, B, -.16, .72, zd, -a * .55 + brazos - ad * .8, 0, 0);
      pon(I.pata, i * 4 + 2, B, .19, mezcla(.72, .3, s), -.42, -a * .55 - 1.25 * s, .25 * s, 0); pon(I.pata, i * 4 + 3, B, -.19, mezcla(.72, .3, s), -.42, a * .55 - 1.25 * s, -.25 * s, 0);
      pon(I.cola, i, B, 0, hy + .1, -.62, .15 + .35 * s + Math.sin(t * 2.4 + z.ciclo) * .12, Math.sin(t * 1.9 + z.ciclo) * .45, 0);
    }
    juegos.forEach((I, k) => { for (const q in I) { I[q].count = n[k] * (q === 'pata' ? 4 : 1); I[q].instanceMatrix.needsUpdate = true; if (I[q].instanceColor) I[q].instanceColor.needsUpdate = true; } });
    const q = Math.max(0, Z.libre ? Math.floor(Z.t) : Math.ceil(COMBATE.rondas[Z.ronda - 1].dura - Z.t)), h = [Z.vida | 0, Z.caidos, Z.ronda, q, Z.luz, Z.regalos].join();
    if (h !== viejo) { viejo = h; $('vida').style.width = Z.vida / COMBATE.vida * 100 + '%'; $('datoRonda').textContent = (Z.libre ? '' : `Ronda ${Z.ronda} · `) + `${q / 60 | 0}:${String(q % 60).padStart(2, '0')}`; $('luz').style.width = Z.luz / COMBATE.precio(Z.regalos) * 100 + '%'; $('datoCaidos').textContent = Z.caidos + (Z.caidos === 1 ? ' gato' : ' gatos'); }
  };
  return Z;
}
