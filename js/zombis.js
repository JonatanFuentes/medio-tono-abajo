'use strict';
// La noche: zombis que salen de la tierra, oleadas, almas, mejoras y el final.
const COMBATE = {
  empieza: .6,                 // cuánto ha anochecido (0-1) cuando sale el primero
  oleadas: [                   // la última es la del final: no se puede ganar
    { dura: 40, cada: .62, tope: 45, vida: 2, vel: 1.75 },
    { dura: 45, cada: .46, tope: 65, vida: 3.5, vel: 1.8, brutos: .1 },
    { horda: 60, vida: 99, vel: 1.9 },
  ],
  espera: 5.5,                 // segundos de oleada final antes de rendirse
  vida: 100, dano: 2, ritmo: 2.1, alcance: 1, iman: 3.2, mordisco: 4, alivio: 30,   // alivio: vida que recuperas al cambiar de oleada
 
};
const MEJORAS = [
  { n: 'Filo recordado', d: 'La espada hace más daño', f: m => m.dano += 1.5 },
  { n: 'Brazo terco', d: 'Golpea un 20 % más seguido', f: m => m.ritmo *= .8 },
  { n: 'Hierro sin fin', d: 'La espada crece un 18 %', f: m => m.alcance *= 1.18 },
  { n: 'Paso obstinado', d: 'Caminas un 18 % más rápido', f: m => m.paso *= 1.18 },
  { n: 'Armadura remendada', d: '+25 de vida y curas la mitad', f: m => { m.max += 25; m.vida = Math.min(m.max, m.vida + m.max / 2); } },
  { n: 'Hambre de almas', d: 'Atraes las almas desde más lejos', f: m => m.iman *= 1.6 },
  { n: 'Fuego fatuo', d: 'Una llama más gira a tu alrededor y quema', f: m => m.fuegos++, tope: 5 },
];

function crearCombate(escena, J, alPausar) {
  const $ = id => document.getElementById(id), MAX = 110, r = Math.random, M4 = () => new THREE.Matrix4();
  const m = { vida: COMBATE.vida, max: COMBATE.vida, dano: COMBATE.dano, ritmo: COMBATE.ritmo, alcance: COMBATE.alcance, iman: COMBATE.iman, paso: 1, fuegos: 0 };
  const Z = { m, fase: 'calma', pausa: false, oleada: 0, t: 0, caidos: 0, nivel: 1, xp: 0, dolor: 0, zombis: [], almas: [] };
  const cuesta = () => 3 + Z.nivel * 2;

  // ---- Modelos (todo instanciado) ----
  const malla = (f, n, mat = MAT.liso) => { const T = new Taller(); f(T); const k = Object.keys(T.l)[0], i = new THREE.InstancedMesh(T.geo(k), mat, n); i.count = 0; i.frustumCulled = false; i.castShadow = mat === MAT.liso; i.receiveShadow = i.castShadow; escena.add(i); return i; };
  const carne = '#b4c896', carne2 = '#8c9e74', trapo = '#86695a', trapo2 = '#5c6680', hueso = '#cfc8b0', sangre = '#5c1a18';
  const cuerpo = malla(T => {
    T.pon('liso', new THREE.CylinderGeometry(.25, .19, .56, 6), trapo, 0, .3, 0, 0, .12); T.caja('liso', .16, .2, .06, sangre, .06, .22, .19, 0, .1); for (let i = 0; i < 3; i++) T.caja('liso', .2, .025, .05, hueso, -.08, .3 + i * .07, .21);
    T.pon('liso', new THREE.CylinderGeometry(.07, .08, .14, 5), carne2, .01, .62, .06); T.caja('liso', .25, .25, .25, carne, .03, .68, .1, .15, 0, .16); T.caja('liso', .17, .07, .2, carne2, .02, .61, .15, .15, .2, .16); T.caja('liso', .27, .06, .2, '#2b2620', .01, .91, .05, .15, 0, .16);
    T.caja('liso', .24, .2, .05, trapo, .1, -.16, .14, .2, .1); T.caja('liso', .2, .26, .05, trapo, -.08, -.2, -.14, 0, -.1);
  }, MAX);
  const brazo = malla(T => { T.caja('liso', .11, .3, .11, trapo, 0, -.28, 0); T.caja('liso', .085, .32, .085, carne, 0, -.58, .01); T.caja('liso', .12, .1, .05, carne2, 0, -.68, .02); }, MAX * 2);
  const pierna = malla(T => { T.caja('liso', .15, .42, .16, trapo2, 0, -.42, 0); T.caja('liso', .11, .36, .11, carne2, 0, -.76, 0); T.caja('liso', .13, .08, .24, '#2b2620', 0, -.84, .05); }, MAX * 2);
  const ojos = malla(T => { for (const x of [-.03, .09]) T.caja('brillo', .045, .04, .03, '#e8ff9a', x, .8, .235, .15); }, MAX, MAT.brillo);
  const gemas = malla(T => T.pon('brillo', new THREE.OctahedronGeometry(.11).scale(1, 1.5, 1), '#a8d8ff'), 260, MAT.brillo);
  const fuegos = malla(T => T.pon('brillo', new THREE.IcosahedronGeometry(.17, 0).scale(1, 1.35, 1), '#ffb45a'), 5, MAT.brillo);
  const motas = malla(T => T.caja('liso', .1, .1, .1, '#ffffff', 0, -.05, 0), 260), polvo = [];
  const tierra = new THREE.Color('#5a4630'), rojo = new THREE.Color('#6a1512');
  const salpica = (x, y, z, n, c, f = 2.4) => { while (n--) { if (polvo.length >= 260) polvo.shift(); const a = r() * PI2, v = f * (.3 + r()); polvo.push({ x, y, z, vx: Math.cos(a) * v, vy: 1.5 + r() * f, vz: Math.sin(a) * v, t: .6 + r() * .5, s: .5 + r(), c }); } };

  // ---- Oleadas ----
  const anuncia = (txt, ms) => { const f = $('frase'); f.textContent = txt; f.classList.add('ver'); clearTimeout(anuncia.t); if (ms) anuncia.t = setTimeout(() => f.classList.remove('ver'), ms); };
  function nace(cerca, lejos, op) {
    const dentro = Math.hypot(J.x - LUGAR.x, J.z - LUGAR.z) < 11; let x, z;
    for (let k = 0; k < 20; k++) {
      const a = r() * PI2, d = dentro ? 2 + r() * 3 : cerca + r() * (lejos - cerca); x = (dentro ? LUGAR.x : J.x) + Math.cos(a) * d; z = (dentro ? LUGAR.z : J.z) + Math.sin(a) * d;
      if (Math.hypot(x, z) < BORDE - 2 && (dentro || Math.hypot(x - LUGAR.x, z - LUGAR.z) > 15)) break;
    }
    const bruto = r() < (op.brutos || 0), esc = bruto ? 1.45 : .92 + r() * .2;
    Z.zombis.push({ x, z, dir: Math.atan2(J.x - x, J.z - z), sale: -r() * .3, vida: op.vida * (bruto ? 3.5 : 1), v: op.vel * (bruto ? .8 : .75 + r() * .5), esc, bruto, muere: 0, luz: 0, ataca: 0, kx: 0, kz: 0, ciclo: r() * 6, giro: -1, quema: 0, tono: .75 + r() * .4 });
    salpica(x, suelo(x, z), z, 7, tierra);
  }
  function empieza(n) {
    Z.oleada = n; Z.t = 0; Z.sig = 0; const o = COMBATE.oleadas[n - 1]; anuncia('Oleada ' + n, o.horda ? 3200 : 2600);
    if (o.horda) { Z.fase = 'horda'; for (let i = 0; i < o.horda && Z.zombis.length < MAX; i++) nace(6, 15, o); }
    else { Z.fase = 'lucha'; if (n > 1) m.vida = Math.min(m.max, m.vida + COMBATE.alivio); for (let i = 0; i < 5; i++) nace(6, 10, o); }
  }
  function termina(conFrase) {                       // se rinde y la página vuelve a empezar
    if (Z.fase === 'fin') return; Z.fase = 'fin'; Z.t = 0; $('hud').hidden = $('saltar').hidden = true; Z.almas = [];
    if (conFrase) anuncia(HISTORIA.final); else { clearTimeout(anuncia.t); $('frase').classList.remove('ver'); }
    const s = conFrase ? COMBATE_FIN : COMBATE_FIN - 3; Z.cierra = s;
  }
  const COMBATE_FIN = 9;

  function hiere(z, d, ax, az, f) {
    if (z.muere) return; z.vida -= d; z.luz = 1; const l = Math.hypot(ax, az) || 1; f /= z.bruto ? 2.5 : 1; z.kx = ax / l * f; z.kz = az / l * f;
    salpica(z.x, suelo(z.x, z.z) + 1.1, z.z, 5, rojo);
    if (z.vida <= 0) { z.muere = .01; Z.caidos++; for (let i = z.bruto ? 4 : 1; i--;) if (Z.almas.length < 260) Z.almas.push({ x: z.x + (r() - .5) * (z.bruto ? 1.4 : .2), z: z.z + (r() - .5) * (z.bruto ? 1.4 : .2), t: 0, va: false }); }
  }
  let espera = 1.2, giroN = 0, tGiro = -1; const DUR = .85;
  function espadazo(dt) {
    espera -= dt; const R = .95 + 2.3 * m.alcance; J.escala = m.alcance;
    if (tGiro < 0) { if (espera <= 0 && Z.zombis.some(z => !z.muere && z.sale > .5 && Math.hypot(z.x - J.x, z.z - J.z) < R + .3)) { tGiro = 0; giroN++; } else { J.giro = 0; J.alza = 0; return; } }
    const antes = J.giro; tGiro += dt / DUR; const u = Math.min(1, tGiro), e = u * u * (3 - 2 * u); J.giro = e * PI2; J.alza = Math.sin(Math.PI * Math.min(1, u * 1.05)) ** .6 || 0;
    for (const z of Z.zombis) {                      // la hoja sale de la espalda y barre el círculo entero
      if (z.muere || z.giro === giroN || z.sale < .35) continue; const dx = z.x - J.x, dz = z.z - J.z, d = Math.hypot(dx, dz); if (d > R + .25 * z.esc) continue;
      const a = ((Math.atan2(dx, dz) - J.dir - Math.PI) % PI2 + PI2 * 2) % PI2; if (a <= J.giro && a >= antes - .5) { z.giro = giroN; hiere(z, m.dano, dx, dz, 6.5); }
    }
    if (u >= 1) { tGiro = -1; J.giro = 0; J.alza = 0; espera = m.ritmo - DUR; }
  }

  // ---- Mejoras ----
  let opciones = [];
  function subeNivel() {
    Z.xp -= cuesta(); Z.nivel++; Z.pausa = true; alPausar();
    opciones = MEJORAS.filter(u => !(u.tope && m.fuegos >= u.tope)).map(u => [r(), u]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(a => a[1]);
    $('nivelNuevo').textContent = 'Nivel ' + Z.nivel; $('opciones').replaceChildren(...opciones.map((u, i) => { const b = document.createElement('button'), s = document.createElement('strong'), p = document.createElement('span'); b.type = 'button'; s.textContent = u.n; p.textContent = u.d; b.append(s, p); b.onclick = () => elige(i); return b; }));
    $('mejoras').hidden = false;
  }
  function elige(i) { const u = opciones[i]; if (!u || !Z.pausa) return; opciones = []; u.f(m); Z.pausa = false; $('mejoras').hidden = true; if (Z.xp >= cuesta()) subeNivel(); else $('vista').focus(); }
  addEventListener('keydown', e => { if (Z.pausa && /^(Digit|Numpad)[1-3]$/.test(e.code)) elige(e.code.slice(-1) - 1); });

  // ---- Un paso de simulación ----
  let tFuego = 0;
  Z.paso = (dt, noche) => {
    Z.t += dt; Z.dolor = Math.max(0, Z.dolor - dt * 1.8);
    if (Z.fase === 'calma') { if (noche < COMBATE.empieza) return; $('hud').hidden = false; $('titulo').classList.add('fuera'); $('ayuda').classList.add('fuera'); empieza(1); }
    const o = COMBATE.oleadas[Z.oleada - 1], fin = Z.fase === 'fin';
    if (Z.fase === 'lucha') {
      Z.sig -= dt; const vivos = Z.zombis.length; if (Z.sig <= 0 && vivos < o.tope) { Z.sig = o.cada * (1.15 - .5 * Z.t / o.dura); nace(8, 14, o); }
      if (Z.t >= o.dura) empieza(Z.oleada + 1);
    } else if (Z.fase === 'horda' && Z.t >= COMBATE.espera) termina(true);
    if (fin) {
      J.rinde = Math.min(1, Z.t / 2.2); J.cae = suave(4, 7, Z.t); J.giro = 0; J.alza = 0;
      if (Z.t > 3 && r() < dt * 14) salpica(J.x, J.y + .7, J.z, 2, rojo, 1.6);
      if (Z.t > Z.cierra - 2.6) $('velo').classList.add('ver'); if (Z.t > Z.cierra + 1 && !Z.fuera) { Z.fuera = true; location.reload(); }
    } else espadazo(dt);

    // fuegos fatuos
    tFuego += dt * 2.3; const F = []; if (!fin) for (let i = 0; i < m.fuegos; i++) { const a = tFuego + i / m.fuegos * PI2; F.push([J.x + Math.cos(a) * 2.7, J.z + Math.sin(a) * 2.7]); }
    for (const z of Z.zombis) {
      z.luz = Math.max(0, z.luz - dt * 5); z.sale += dt / 1.7; z.quema -= dt; if (z.muere) { z.muere += dt / .7; continue; }
      const dx = J.x - z.x, dz = J.z - z.z, d = Math.hypot(dx, dz) || .01, q = Math.min(1, dt * 7); z.x += z.kx * dt; z.z += z.kz * dt; z.kx -= z.kx * q; z.kz -= z.kz * q;
      if (z.sale < 1) continue;
      const da = Math.atan2(dx, dz) - z.dir; z.dir += Math.atan2(Math.sin(da), Math.cos(da)) * Math.min(1, dt * 4);
      const cerca = fin ? .75 : .8 * z.esc; z.come = fin && d < 1.7;
      if (d > cerca) { const v = z.v * (fin ? 1.25 : 1) * Math.min(1, (d - cerca) * 3) * (.65 + .5 * Math.abs(Math.sin(z.ciclo))); z.x += Math.sin(z.dir) * v * dt; z.z += Math.cos(z.dir) * v * dt; z.ciclo += (v * 2.6 + .4) * dt; } else z.ciclo += dt * 3;
      if (d > 34 && Z.fase === 'lucha') { const a = r() * PI2; z.x = J.x + Math.cos(a) * 14; z.z = J.z + Math.sin(a) * 14; z.sale = 0; }
      z.ataca -= dt; if (!fin && Z.fase !== 'horda' && d < 1.15 * z.esc && z.ataca <= 0) { z.ataca = 1.1; m.vida -= COMBATE.mordisco * (z.bruto ? 2 : 1); Z.dolor = 1; if (m.vida <= 0) { m.vida = 0; termina(false); } }
      if (z.quema <= 0) for (const [x, y] of F) if (Math.hypot(z.x - x, z.z - y) < .75 + .2 * z.esc) { z.quema = .55; hiere(z, 1 + m.dano * .3, z.x - J.x, z.z - J.z, 3); break; }
    }
    const L = Z.zombis, sep = fin ? .42 : .78;       // no se amontonan
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.muere || b.muere) continue; const x = b.x - a.x, z = b.z - a.z; if (Math.abs(x) > 1.2 || Math.abs(z) > 1.2) continue; const d = Math.hypot(x, z) || .01, k = sep * (a.esc + b.esc) / 2; if (d < k) { const p = (k - d) / d * .25; a.x -= x * p; a.z -= z * p; b.x += x * p; b.z += z * p; } }
    for (const z of L) if (!z.muere) empujar(z, .25);
    Z.zombis = L.filter(z => z.muere < 1);

    if (!fin) { for (const a of Z.almas) { a.t += dt; const x = J.x - a.x, z = J.z - a.z, d = Math.hypot(x, z) || .01; if (d < m.iman) a.va = true; if (a.va) { const v = (5 + a.t * 2) * dt; a.x += x / d * Math.min(v, d); a.z += z / d * Math.min(v, d); if (d < .6) { a.fin = true; Z.xp++; } } }
      Z.almas = Z.almas.filter(a => !a.fin); if (Z.xp >= cuesta() && Z.fase === 'lucha') subeNivel(); }
    for (const p of polvo) { p.t -= dt; p.vy -= 11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } for (let i = polvo.length; i--;) if (polvo[i].t <= 0) polvo.splice(i, 1);
    Z.F = F;
  };

  // ---- Dibujo ----
  const B = M4(), P = M4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), c = new THREE.Color(), blanco = new THREE.Color(1, 1, 1); let viejo = '';
  const mat = (o, x, y, z, rx, ry, rz, s = 1) => o.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(s, s, s));
  Z.dibuja = t => {
    if (Z.fase === 'calma') return; let i = 0;
    for (const z of Z.zombis) {
      const e = Math.min(1, Math.max(0, z.sale)), sube = e * e * (3 - 2 * e), a = Math.sin(z.ciclo), mu = z.muere, y = suelo(z.x, z.z) - (1 - sube) * 1.95 * z.esc - (z.come ? .3 : 0) - mu * mu * .7;
      mat(B, z.x, y, z.z, -mu * 1.5, z.dir, a * .07 + (1 - e) * Math.sin(t * 9 + z.ciclo) * .12, z.esc); c.setScalar(z.tono); if (z.luz) c.lerp(blanco, z.luz * .5).multiplyScalar(1 + z.luz * 2.4); if (z.bruto) c.r *= 1.35;
      const inc = z.come ? .75 + Math.sin(t * 7 + z.ciclo) * .15 : .18, pon = (I, k, ...q) => { I.setMatrixAt(k, mat(P, ...q).premultiply(B)); I.setColorAt(k, c); };
      pon(cuerpo, i, 0, .86, 0, inc, a * .12, 0); ojos.setMatrixAt(i, P);
      const al = e < 1 ? -2.7 + Math.sin(t * 8 + z.ciclo) * .4 : -1.25 + a * .22, hx = Math.sin(inc) * .5, hy = .86 + Math.cos(inc) * .5;
      pon(brazo, i * 2, .29, hy, hx, z.come ? -1.1 + Math.sin(t * 11 + z.ciclo) * .5 : al, 0, .1); pon(brazo, i * 2 + 1, -.29, hy, hx, z.come ? -1.1 - Math.sin(t * 11 + z.ciclo) * .5 : al * .8 - .1, 0, -.12);
      pon(pierna, i * 2, .11, .88, 0, a * .5, 0, 0); pon(pierna, i * 2 + 1, -.11, .88, 0, -a * .38, 0, 0); i++;
    }
    cuerpo.count = ojos.count = i; brazo.count = pierna.count = i * 2;
    Z.almas.forEach((a, k) => gemas.setMatrixAt(k, mat(P, a.x, suelo(a.x, a.z) + 1.15 + Math.sin(t * 3 + k) * .12, a.z, 0, t * 2 + k, 0))); gemas.count = Z.almas.length;
    Z.F.forEach(([x, z], k) => fuegos.setMatrixAt(k, mat(P, x, suelo(x, z) + 1.25 + Math.sin(t * 5 + k * 2) * .1, z, 0, t * 6, 0, 1 + Math.sin(t * 17 + k) * .18))); fuegos.count = Z.F.length;
    polvo.forEach((p, k) => { motas.setMatrixAt(k, mat(P, p.x, p.y, p.z, p.t * 9, p.t * 7, 0, p.s)); motas.setColorAt(k, p.c); }); motas.count = polvo.length;
    for (const I of [cuerpo, ojos, brazo, pierna, gemas, fuegos, motas]) { I.instanceMatrix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true; }
    const o = COMBATE.oleadas[Z.oleada - 1], q = o.dura ? Math.max(0, Math.ceil(o.dura - Z.t)) : 0, h = [Math.ceil(m.vida), m.max, Z.xp, Z.nivel, Z.caidos, Z.oleada, q].join();
    if (h !== viejo) { viejo = h; $('vida').style.width = m.vida / m.max * 100 + '%'; $('alma').style.width = Math.min(1, Z.xp / cuesta()) * 100 + '%'; $('datoNivel').textContent = 'Nivel ' + Z.nivel; $('datoOleada').textContent = 'Oleada ' + Z.oleada + (q ? ` · 0:${String(q).padStart(2, '0')}` : ''); $('datoCaidos').textContent = Z.caidos + (Z.caidos === 1 ? ' caído' : ' caídos'); }
  };
  Z.elige = elige; return Z;
}
