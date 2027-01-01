'use strict';
// El caballero: armadura gastada, capa negra simulada y una espada demasiado grande que arrastra por el suelo.
function crearCaballero(escena) {
  const plata = '#d3d7de', gris = '#8d9096', cuero = '#3a2a22', malla = '#3c3d44', negro = '#08080b';
  const G = new THREE.Group(), torso = new THREE.Group(); escena.add(G); G.add(torso); G.rotation.order = 'YXZ'; torso.position.y = .92;
  const pieza = (padre, x, y, z, f) => { const T = new Taller(1.1); f(T); const g = T.grupo(); g.position.set(x, y, z); padre.add(g); return g; };
  const cil = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
  const abollar = (g, k, s) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = 1 + (ruido(p.getX(i) * 7 + s, p.getY(i) * 7 + p.getZ(i) * 5 + s) - .5) * k; p.setXYZ(i, p.getX(i) * q, p.getY(i), p.getZ(i) * q); } return g; };

  pieza(torso, 0, 0, 0, T => {
    T.pon('liso', cil(.2, .23, .3), malla, 0, .08, 0);
    T.pon('metal', abollar(cil(.33, .22, .42, 8), .3, 3).scale(1, 1, .78), plata, 0, .37, 0); T.pon('metal', cil(.17, .32, .13, 8).scale(1, 1, .8), gris, 0, .64, 0);
    T.pon('liso', cil(.245, .245, .08, 8), cuero, 0, .13, 0);
    [[0, .3], [.9, .26], [-.9, .16], [2.2, .28], [-2.2, .24], [3.14, .27]].forEach(([a, h]) => T.caja('metal', .2, h, .035, a === -.9 ? gris : plata, Math.sin(a) * .25, .1 - h, Math.cos(a) * .22, a, -.2)); // faldar con una lámina partida
    T.pon('metal', new THREE.SphereGeometry(.21, 6, 3, 0, PI2, 0, 1.75).scale(1.15, .9, 1), plata, .41, .52, 0, 0, 0, -.25); T.pon('metal', cil(.2, .24, .1, 6), gris, .45, .45, 0, 0, 0, -.35); // hombrera entera
    T.pon('metal', new THREE.SphereGeometry(.17, 5, 2, .6, 4.2, 0, 1.5), gris, -.38, .53, 0, 0, 0, .3);   // hombrera rota
    T.caja('liso', .09, .02, .02, negro, .1, .42, .25, 0, 0, .7); T.caja('liso', .16, .02, .02, negro, .06, .36, .25, 0, 0, .9);  // tajo en el peto
  });
  const cabeza = pieza(torso, 0, .7, .02, T => {
    T.pon('metal', abollar(cil(.165, .185, .3, 8), .22, 9), plata, 0, .15, 0); T.pon('metal', new THREE.ConeGeometry(.17, .15, 8), gris, 0, .37, -.01);
    T.caja('liso', .25, .035, .06, negro, 0, .17, .145); T.caja('metal', .035, .3, .05, gris, 0, .01, .165);
    for (const [x, y] of [[.06, .07], [.1, .05], [.06, .02], [-.07, .06]]) T.caja('liso', .02, .02, .04, negro, x, y, .155);
    T.caja('metal', .03, .1, .22, gris, .01, .38, -.03, 0, .15);                   // resto de una cresta partida
  });
  const brazo = (x, roto) => pieza(torso, x, .5, 0, T => {
    T.pon('liso', cil(.075, .07, .32, 6), malla, 0, -.16, 0); if (!roto) T.pon('metal', cil(.095, .085, .2, 6), plata, 0, -.16, 0);
    T.pon('metal', cil(.1, .09, .1, 6), gris, 0, -.33, 0); T.pon('metal', cil(.095, .07, .24, 6), plata, 0, -.47, 0); T.caja('metal', .12, .13, .14, gris, 0, -.7, .01);
  });
  const izq = brazo(.42), der = brazo(-.42, true);
  const pierna = (x, roto) => {
    const m = pieza(G, x, .92, 0, T => { T.pon('liso', cil(.09, .08, .42, 6), malla, 0, -.2, 0); T.pon('metal', cil(.125, .095, .32, 6), plata, 0, -.2, .01); });
    m.r = pieza(m, 0, -.42, 0, T => { T.pon('metal', cil(.1, .1, .12, 6), gris, 0, 0, .02); T.pon(roto ? 'liso' : 'metal', cil(.09, .07, .36, 6), roto ? malla : plata, 0, -.21, 0); if (roto) T.caja('metal', .13, .2, .05, plata, 0, -.3, .07, 0, 0, .1);
      T.caja('metal', .14, .1, .29, gris, 0, -.5, .05); });
    return m;
  };
  const pi = pierna(.14), pd = pierna(-.14, true);

  // Espada: +z va de la mano a la punta. Losa de hierro mellada, de un solo filo y con la punta truncada
  const LARGO = 2.3, espada = new THREE.Group(), hoja = (() => {
    const T = new Taller(.9), s = new THREE.Shape([[-.13, .3], [.15, .3], [.17, .9], [.12, .97], [.175, 1.05], [.19, 1.6], [.15, 1.66], [.2, 1.75], [.19, 2.02], [.02, 2.34], [-.06, 2.24], [-.15, 2.2], [-.155, 1.3], [-.12, 1.24], [-.15, 1.17]].map(p => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelThickness: .012, bevelSize: .02, bevelSegments: 1 }).translate(0, 0, -.03);
    T.pon('metal', g, x => x > .13 ? [.5, .52, .57] : [.23, .235, .27], 0, 0, 0, 0, Math.PI / 2);
    T.caja('liso', .035, .1, 1.35, '#17171c', 0, -.05, 1.05);                      // acanaladura
    T.caja('metal', .4, .09, .09, '#6b6660', .03, -.045, .26, .12); T.pon('liso', cil(.032, .036, .58, 6), cuero, 0, 0, -.02, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) T.pon('liso', cil(.041, .041, .03, 6), '#6a5a48', 0, 0, -.2 + i * .11, 0, Math.PI / 2); T.pon('metal', cil(.06, .05, .09, 5), '#6b6660', 0, 0, -.34, 0, Math.PI / 2);
    return T.grupo();
  })();
  hoja.rotation.z = .3; espada.add(hoja); escena.add(espada);
  const espada2 = new THREE.Group(), hoja2 = hoja.clone(), mano2 = new THREE.Vector3(), punta2 = new THREE.Vector3(); hoja2.rotation.z = -.3; espada2.add(hoja2); espada2.visible = false; escena.add(espada2);
  // Armadura nueva: blanca, entera y sin óxido
  const nueva = [pieza(torso, 0, 0, 0, T => {
    for (const s of [-1, 1]) { T.pon('metal', new THREE.SphereGeometry(.24, 6, 3, 0, PI2, 0, 1.75).scale(1.15, .95, 1), plata, s * .42, .53, 0, 0, 0, -s * .25); T.pon('metal', new THREE.ConeGeometry(.07, .26, 4), plata, s * .5, .8, 0, 0, 0, -s * .35); }
    T.pon('brillo', new THREE.OctahedronGeometry(.07), '#9fe4ff', 0, .42, .3);
  }), pieza(cabeza, 0, 0, 0, T => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) T.pon('metal', new THREE.ConeGeometry(.05, .36 - i * .07, 3), plata, s * (.2 + i * .03), .36 - i * .1, -.06, 0, -.5, -s * (.35 + i * .3)); })];
  nueva.forEach(g => { g.visible = false; });
  function renace() {
    const blanco = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(1.3, 1.34, 1.42), emissive: '#4a5264', specular: 0xdfe8ff, shininess: 40 });
    nueva.forEach(g => { g.visible = true; }); for (const g of [G, espada, espada2]) g.traverse(o => { if (o.material === MAT.metal) o.material = blanco; });
  }

  // Capa: tela de verlet de pocos polígonos, sujeta a los hombros
  const CO = 7, FI = 9, n = CO * FI, pos = new Float32Array(n * 3), ant = new Float32Array(n * 3), LAR = 1.38, uniones = [], ix = [], id = (f, c) => f * CO + c;
  const ancho = f => mezcla(.62, 1.12, f / (FI - 1)), largoFila = LAR / (FI - 1), v = new THREE.Vector3(), az = azar(14);
  for (let f = 0; f < FI; f++) for (let c = 0; c < CO; c++) {
    if (c < CO - 1) uniones.push([id(f, c), id(f, c + 1), ancho(f) / (CO - 1)]); if (f) uniones.push([id(f - 1, c), id(f, c), largoFila]);
    if (f && c) uniones.push([id(f - 1, c - 1), id(f, c), Math.hypot(largoFila, ancho(f) / (CO - 1))]); if (f && c < CO - 1) uniones.push([id(f - 1, c + 1), id(f, c), Math.hypot(largoFila, ancho(f) / (CO - 1))]);
    if (f < FI - 1 && c < CO - 1) { const a = id(f, c), b = a + 1, d = a + CO, e = d + 1, bajo = f === FI - 2; if (!(bajo && az() < .45)) ix.push(a, d, b); if (!(bajo && az() < .5) && !(f === 5 && c === 4)) ix.push(b, d, e); } // bajo y centro desgarrados
  }
  const gc = new THREE.BufferGeometry(); gc.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); gc.setIndex(ix); gc.computeVertexNormals();
  const capa = new THREE.Mesh(gc, new THREE.MeshLambertMaterial({ color: '#24212c', flatShading: true, side: THREE.DoubleSide })); capa.castShadow = true; capa.frustumCulled = false; escena.add(capa);
  const anclar = c => { const t = c / (CO - 1) * 2 - 1; return torso.localToWorld(v.set(t * .33, .62 - Math.abs(t) * .05, -.2 + Math.abs(t) * .06)); };
  let lista = false, resto = 0; const punta = new THREE.Vector3(), mano = new THREE.Vector3(), suelta = new THREE.Vector3(), huella = new THREE.Vector2(1e4, 0);

  function tela(J, t, andar) {
    const h = 1 / 60, s = Math.sin(J.dir + (J.giro || 0)), c = Math.cos(J.dir + (J.giro || 0)), racha = .55 + .45 * Math.sin(t * .7) + .3 * Math.sin(t * 2.3);
    for (let i = CO; i < n; i++) {
      const k = i * 3, f = Math.floor(i / CO) / (FI - 1), onda = Math.sin(t * 3.1 + f * 4 + (i % CO) * .7);
      const wx = (1.5 + onda * 1.3) * racha * f, wz = (.9 + Math.sin(t * 2.2 + i) * 1.4) * racha * f, wa = -(.8 + onda * .8) * f;   // viento del mundo y soplo hacia atrás
      const ac = [wx + s * wa, -9.8, wz + c * wa];
      for (let e = 0; e < 3; e++) { const q = pos[k + e]; pos[k + e] = q + (q - ant[k + e]) * .965 + ac[e] * h * h; ant[k + e] = q; }
    }
    for (let v2 = 0; v2 < 6; v2++) {
      for (let a = 0; a < CO; a++) { anclar(a); pos[a * 3] = v.x; pos[a * 3 + 1] = v.y; pos[a * 3 + 2] = v.z; }
      for (const [a, b, d] of uniones) {
        const A = a * 3, B = b * 3, x = pos[B] - pos[A], y = pos[B + 1] - pos[A + 1], z = pos[B + 2] - pos[A + 2], l = Math.hypot(x, y, z) || 1e-4, fa = a < CO ? 0 : b < CO ? 1 : .5, fb = b < CO ? 0 : 1 - fa, m = (l - d) / l;
        pos[A] += x * m * fa; pos[A + 1] += y * m * fa; pos[A + 2] += z * m * fa; pos[B] -= x * m * fb; pos[B + 1] -= y * m * fb; pos[B + 2] -= z * m * fb;
      }
      for (let i = CO; i < n; i++) {                 // no atraviesa el cuerpo ni el suelo
        const k = i * 3, x = pos[k] - J.x, z = pos[k + 2] - J.z, y = pos[k + 1] - J.y, atras = x * s + z * c, lim = y > .85 ? -.25 + (y - .92) * Math.sin(torso.rotation.x) : -.25 - .16 * andar;
        if (atras > lim) { pos[k] += s * (lim - atras); pos[k + 2] += c * (lim - atras); }
        const g = suelo(pos[k], pos[k + 2]) + .05; if (pos[k + 1] < g) pos[k + 1] = g;
      }
    }
  }
  function animar(J, dt, t) {
    const giro = J.giro || 0, alza = J.alza || 0, esc = J.escala || 1, L = LARGO * esc, k = J.rinde || 0, cae = J.cae || 0, mira = J.dir + giro;
    const andar = Math.min(1, J.vel / 1.6), a = Math.sin(J.paso), b = Math.cos(J.paso), resp = Math.sin(t * 1.7) * (1 - andar);
    G.position.set(J.x, J.y - .035 - .03 * andar + Math.abs(b) * .05 * andar, J.z); G.rotation.y = mira;
    pi.rotation.x = a * .46 * andar - .05; pd.rotation.x = -a * .46 * andar - .05;   // la rodilla se dobla al adelantar la pierna
    pi.r.rotation.x = .1 + Math.max(0, -b) * .8 * andar; pd.r.rotation.x = .1 + Math.max(0, b) * .8 * andar;
    torso.rotation.set(.1 + .2 * andar + a * a * .09 * andar + resp * .015, -.14 - a * .1 * andar, -.07 + a * .05 * andar);
    cabeza.rotation.set(.06 - .1 * andar + resp * .03, .08, .03 - a * .04 * andar);
    izq.rotation.set(-.16 + a * -.38 * andar, 0, .17 + resp * .02); der.rotation.set(.3 + .22 * andar + a * a * .12 * andar, 0, -.34);
    der.rotation.x = mezcla(der.rotation.x, .75, alza); der.rotation.z = mezcla(der.rotation.z, -.75, alza); izq.rotation.z += alza * .7;
    if (J.rueda) {                                   // intento de rodar: se agacha, se lanza, la espada tira de él y la mira
      const u = J.rueda, baja = suave(0, .18, u) * (1 - suave(.76, 1, u)), lanza = suave(.16, .34, u) * (1 - suave(.38, .52, u)), tira = suave(.34, .42, u) * (1 - suave(.66, .9, u)), ve = suave(.5, .62, u) * (1 - suave(.84, .98, u)), a2 = (o, x, w) => { o.rotation.x = mezcla(o.rotation.x, x, w); };
      G.position.y -= .42 * baja + .1 * lanza; a2(pi, -1.4, baja); a2(pi.r, 1.4, baja); a2(pd, .1, baja); a2(pd.r, 1.45, baja);
      a2(torso, .45, baja); torso.rotation.x += .7 * lanza - .2 * tira; torso.rotation.y -= .45 * tira;
      a2(izq, -1.5, lanza); a2(izq, -.75, baja * (1 - lanza)); a2(der, 1.45, Math.max(lanza, tira) * .9); cabeza.rotation.y -= 1.05 * ve; cabeza.rotation.x += .25 * ve;
    }
    if (k) {                                         // se rinde: rodilla en tierra, cabeza baja y suelta la espada
      const e = suave(0, 1, k), a2 = (o, x) => { o.rotation.x = mezcla(o.rotation.x, x, e); };
      G.position.y -= .44 * e + .12 * cae; a2(pi, -1.45); a2(pi.r, 1.4); a2(pd, .05); a2(pd.r, 1.5); a2(torso, .42 + cae * .75); a2(cabeza, .55); a2(izq, -.45 - cae * .7); a2(der, -.35 - cae * .8);
    }
    G.rotation.x = 0; if (J.gira) {                  // voltereta: se hace un ovillo y gira sobre su centro
      const u = J.gira, o = suave(0, .2, u) * (1 - suave(.8, 1, u)), g = suave(0, 1, u) * PI2, r = mezcla(.92, .55, o), a2 = (m, x) => { m.rotation.x = mezcla(m.rotation.x, x, o); };
      a2(pi, -2); a2(pi.r, 2.1); a2(pd, -1.8); a2(pd.r, 2.1); a2(torso, .9); a2(cabeza, .6); a2(izq, -1.2); a2(der, -.6);
      G.rotation.x = g; G.position.y += r - Math.cos(g) * r; const q = -Math.sin(g) * r; G.position.x += Math.sin(mira) * q; G.position.z += Math.cos(mira) * q;
    }
    G.updateMatrixWorld(true); der.localToWorld(mano.set(0, -.72, .02));

    // la punta va a remolque de la mano, como un carro, y siempre toca el suelo
    const atras = mira + Math.PI; if (!lista) punta.set(mano.x + Math.sin(atras) * 2, 0, mano.z + Math.cos(atras) * 2);
    let ang = Math.atan2(punta.x - mano.x, punta.z - mano.z), d = Math.atan2(Math.sin(ang - atras), Math.cos(ang - atras)); ang = atras + Math.max(-.55, Math.min(1.15, d)) * (1 - alza);
    let hz = L * .94; for (let i = 0; i < 3; i++) { punta.x = mano.x + Math.sin(ang) * hz; punta.z = mano.z + Math.cos(ang) * hz; punta.y = mezcla(suelo(punta.x, punta.z) + .06, mano.y + .12, alza); const y = Math.min(L * .8, Math.abs(punta.y - mano.y)); hz = Math.sqrt(L * L - y * y); }
    if (k && J.levanta) { const q = Math.min(1, dt * 5); espada.position.lerp(mano, q); suelta.lerp(punta, q); espada.lookAt(suelta); }   // la recoge
    else if (k) { const g = suelo(espada.position.x, espada.position.z) + .07; espada.position.y += (g - espada.position.y) * Math.min(1, dt * 5); espada.lookAt(suelta); }
    else { espada.position.copy(mano); espada.lookAt(punta); suelta.copy(punta); espada.scale.set(1 + (esc - 1) * .6, 1 + (esc - 1) * .6, esc); } hoja.rotation.z = .3 + a * .05 * andar;
    espada2.visible = !!J.doble; if (J.doble) {       // la segunda va en la otra mano y barre el lado contrario
      izq.localToWorld(mano2.set(0, -.72, .02)); const g = atras - .5 * (1 - alza) + Math.PI * alza, h = L * .92; punta2.set(mano2.x + Math.sin(g) * h, 0, mano2.z + Math.cos(g) * h); punta2.y = mezcla(suelo(punta2.x, punta2.z) + .06, mano2.y + .12, alza);
      if (k) espada2.position.y += (suelo(espada2.position.x, espada2.position.z) + .07 - espada2.position.y) * Math.min(1, dt * 5); else { espada2.position.copy(mano2); espada2.lookAt(punta2); espada2.scale.copy(espada.scale); }
    }
    if (!J.foto && Math.hypot(punta.x - huella.x, punta.z - huella.y) > .75) { const S = uH.uSurco.value; S.unshift(S.pop().clone()); S[0].set(punta.x, punta.z); huella.copy(S[0]); }

    if (!lista) { for (let f = 0; f < FI; f++) for (let c = 0; c < CO; c++) { anclar(c); const k = id(f, c) * 3; pos[k] = ant[k] = v.x - Math.sin(J.dir) * f * .03; pos[k + 1] = ant[k + 1] = v.y - f * largoFila; pos[k + 2] = ant[k + 2] = v.z - Math.cos(J.dir) * f * .03; } lista = true; }
    resto = Math.min(.05, resto + dt); while (resto >= 1 / 60) { tela(J, t, andar); resto -= 1 / 60; }
    for (let c = 0; c < CO; c++) { anclar(c); pos[c * 3] = v.x; pos[c * 3 + 1] = v.y; pos[c * 3 + 2] = v.z; }
    gc.attributes.position.needsUpdate = true;
  }
  return { partes: { G, torso, cabeza, izq, der, pi, pd, espada, hoja, capa }, renace, reinicia() { lista = false; resto = 0; }, animar, punta, espada, capa: pos };
}
