'use strict';
{
const $ = id => document.getElementById(id), lienzo = $('vista'), ayuda = $('ayuda'), titulo = $('titulo'), frase = $('frase');
const LADO = 270;                                    // píxeles del lado corto: menos = más retro
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches, tactil = matchMedia('(pointer: coarse)').matches;

let R; try { R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { ayuda.textContent = 'Tu navegador no tiene WebGL activado, y este mundo lo necesita.'; throw e; }
R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.BasicShadowMap;

const E = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .15, 700); E.fog = new THREE.Fog(0, 1, 100);
const sol = new THREE.DirectionalLight(0xffffff, 1), amb = new THREE.AmbientLight(0xffffff, 1); E.add(sol, sol.target, amb);
sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.002; sol.shadow.normalBias = .12;
Object.assign(sol.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 220 });

const uC = { arriba: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, n1: { value: new THREE.Color() }, n2: { value: new THREE.Color() }, k: { value: 0 }, t: { value: 0 }, noche: { value: 0 }, luna: { value: new THREE.Vector3(1, .34, -.3).normalize() } };
const cielo = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ uniforms: uC, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 arriba, hor, n1, n2; uniform vec3 luna; uniform float k, t, noche;
    float h(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    float fb(vec2 p){ float s = 0., a = .52; for (int i = 0; i < 5; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return s; }
    void main(){ vec3 v = normalize(d); float y = max(v.y, 0.);
      vec3 c = mix(hor, arriba, pow(smoothstep(0., .62, y), .7));
      vec2 p = v.xz / (y + .16) * 1.95 + vec2(t * .012, t * .005) + 20.;
      float f = fb(p + fb(p * .6) * .7), g = fb(p * 1.4 + 7.), m = 1. - k;
      float nube = smoothstep(m, m + .22, f) * smoothstep(.0, .13, y);
      vec2 e = v.xz / (v.y + .5) * 70.; vec2 ei = floor(e); float es = h(ei + 3.);
      float estrella = step(.955, es) * smoothstep(.45, .1, length(fract(e) - .5)) * smoothstep(.04, .3, y) * (.6 + .4 * sin(t * 2. + es * 900.));
      float dl = distance(v, luna), disco = smoothstep(.078, .072, dl);
      c += noche * (estrella * vec3(.8, .85, 1.) * (1. - disco) + vec3(.2, .26, .45) * exp(-dl * 5.));
      c = mix(c, vec3(.9, .92, .98) * (.72 + .4 * n(v.yz * 34.)), disco * noche);
      c = mix(c, mix(n1, n2, smoothstep(.36, .62, g + (f - m) * .35)), nube * mix(.92, .7, noche));
      gl_FragColor = vec4(c, 1.); }` }));
cielo.renderOrder = -1; cielo.frustumCulled = false; E.add(cielo);

E.add(crearTerreno()); const hierba = crearHierba(tactil ? 13000 : 20000); E.add(hierba); construir(E); vegetacion(E);
const fijos = E.children.length, K = crearCaballero(E);

// Paso final: grano, sangrado de color y pocos tonos, como una cinta vieja
const lienzoRT = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const uP = { img: { value: lienzoRT.texture }, res: { value: new THREE.Vector2() }, t: { value: 0 }, dolor: { value: 0 } };
const post = new THREE.Scene(), camP = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
post.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: uP, depthTest: false, vertexShader: 'void main(){ gl_Position = vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D img; uniform vec2 res; uniform float t, dolor;
    float h(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    void main(){ vec2 f = gl_FragCoord.xy, u = f / res, px = 1. / res;
      vec3 c = texture2D(img, u).rgb, i = texture2D(img, u - vec2(1.6 * px.x, 0.)).rgb, d = texture2D(img, u + vec2(1.6 * px.x, 0.)).rgb;
      const vec3 L = vec3(.3, .59, .11); vec3 b = (c + i + d) / 3.; c = b + dot(c - b, L) * 1.35;
      vec2 q = floor(vec2(f.x, f.y / 3.));
      vec3 g = vec3(h(vec3(q, t)), h(vec3(q, t + 17.)), h(vec3(q, t + 41.))) - .5; float g1 = h(vec3(floor(f), t + 5.)) - .5;
      float l = dot(c, L); c = mix(vec3(l), c, 1.14); c += (g * .085 + g1 * .06) * (.55 + l);
      c *= 1. - .3 * dot(u - .5, u - .5) * 1.6;
      c = mix(c, vec3(.75, .04, .02) * (.4 + l), dolor * smoothstep(.12, .75, length(u - .5)));
      gl_FragColor = vec4(floor(clamp(c, 0., 1.) * 40. + .5) / 40., 1.); }` })));

function medir() {
  const w = innerWidth || 1, h = innerHeight || 1, k = LADO / Math.min(w, h), a = Math.round(w * k), b = Math.round(h * k);
  R.setPixelRatio(1); R.setSize(a, b, false); lienzoRT.setSize(a, b); uP.res.value.set(a, b);
  cam.aspect = w / h; cam.fov = w < h ? 66 : 54; cam.updateProjectionMatrix();
}
addEventListener('resize', medir); medir();

// ---------- Controles ----------
const T = {}, FL = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD' }, pal = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, mira = { id: null, x: 0, y: 0, libre: 0 };
let giro = 0, inclina = .2, zoom = 6.6, intenta = false, usado = false;
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = FL[e.code] || e.code; T[k] = true; if (k === 'Space') intenta = true; if ((FL[e.code] || k === 'Space') && e.target.tagName !== 'BUTTON') e.preventDefault(); });
addEventListener('keyup', e => T[FL[e.code] || e.code] = false);
const soltar = () => { for (const k in T) T[k] = false; }; addEventListener('blur', soltar);
lienzo.addEventListener('pointerdown', e => {
  lienzo.focus(); lienzo.setPointerCapture(e.pointerId);
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .5 && pal.id === null) { Object.assign(pal, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); const p = $('palanca'); p.hidden = false; p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px'; p.firstChild.style.transform = ''; }
  else if (mira.id === null) Object.assign(mira, { id: e.pointerId, x: e.clientX, y: e.clientY });
});
lienzo.addEventListener('pointermove', e => {
  if (e.pointerId === pal.id) { let x = (e.clientX - pal.ox) / 50, y = (e.clientY - pal.oy) / 50; const l = Math.max(1, Math.hypot(x, y)); pal.x = x / l; pal.y = y / l; $('palanca').firstChild.style.transform = `translate(${pal.x * 46}px,${pal.y * 46}px)`; }
  if (e.pointerId === mira.id) { giro -= (e.clientX - mira.x) * .006; inclina = Math.min(1.1, Math.max(-.25, inclina + (e.clientY - mira.y) * .004)); mira.x = e.clientX; mira.y = e.clientY; mira.libre = 2.5; }
});
const fin = e => { if (e.pointerId === pal.id) { pal.id = null; pal.x = pal.y = 0; $('palanca').hidden = true; } if (e.pointerId === mira.id) mira.id = null; };
lienzo.addEventListener('pointerup', fin); lienzo.addEventListener('pointercancel', fin);
lienzo.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.min(14, Math.max(3, zoom * (1 + e.deltaY * .001))); }, { passive: false });
$('rodar').addEventListener('pointerdown', e => { e.preventDefault(); intenta = true; });
if (tactil) { document.body.classList.add('tactil'); $('rodar').hidden = false; }
ayuda.textContent = tactil ? 'Desliza a la izquierda para caminar, a la derecha para mirar' : 'WASD o flechas para caminar · arrastra para mirar · Espacio intenta rodar';

// ---------- Jugador ----------
const J = { x: 0, z: 0, y: 0, dir: 0, vel: 0, paso: 0, marcha: 0, rueda: 0 };   // marcha: segundos caminados
let camD = zoom; J.x = 112; J.z = curvaSendero(J.x); J.y = suelo(J.x, J.z); J.dir = giro = Math.PI / 2; inclina = .2;

function muroEntre(x1, z1, x2, z2) {                 // fracción libre entre jugador y cámara
  let m = 1; for (const [ax, az, bx, bz, , w] of CHOQUES) { if (!w) continue;
    const rx = x2 - x1, rz = z2 - z1, sx = bx - ax, sz = bz - az, k = rx * sz - rz * sx; if (Math.abs(k) < 1e-6) continue;
    const t = ((ax - x1) * sz - (az - z1) * sx) / k, u = ((ax - x1) * rz - (az - z1) * rx) / k; if (t > 0 && t < m && u > -.05 && u < 1.05) m = t; }
  return m;
}
const C = crearCombate(E, J); C.renace = K.renace; const quieto = () => C.fase !== 'calma' && C.fase !== 'lucha';   // de rodillas no manda el jugador
const difAng = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
// Quiere rodar, pero la espada no lo deja. J.rueda va de 0 a 1 durante el intento
const queja = $('queja'); let deseo = null, nQueja = 0, relojQueja, temblor = 0;
function intentarRodar(dt) {
  if (J.renacido && !quieto()) {                     // ahora sí: voltereta que esquiva los zarpazos
    J.rueda = 0; J.pausa = Math.max(0, (J.pausa || 0) - dt);
    if (intenta && !J.gira && !J.pausa) { J.gira = .001; if (deseo !== null) J.dir = deseo; Sonido.toca('capa', { v: .8, t: 1.3 }); Sonido.toca('hierro', { v: .25, t: 1.7 }); C.salpica(J.x, J.y, J.z, 8); } intenta = false; if (!J.gira) return 0;
    J.gira += dt / LIBRE.dura; if (J.gira >= 1) { J.gira = 0; J.pausa = LIBRE.descanso; Sonido.toca('paso', { v: .7, t: .9 }); return 0; } return LIBRE.rodar * Math.sin(Math.PI * Math.min(1, J.gira + .12));
  }
  J.gira = 0;
  if (intenta && !J.rueda && !J.alza && !quieto()) { intenta = false; J.rueda = .001; J.vel = 0; Sonido.toca('capa', { v: .6, t: 1.2 }); const b = $('rodar'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
  if (quieto()) { J.rueda = 0; intenta = false; } if (!J.rueda) return 0;
  const antes = J.rueda, u = J.rueda = antes + dt / 1.35;
  if (antes < .37 && u >= .37) {                     // el tirón
    temblor = 1; Sonido.toca('hierro', { v: .9, t: .6, eco: .5 }); Sonido.toca('cadena', { v: .7, t: .9 }); Sonido.toca('caida', { v: .8, t: .85, tras: .08 }); const p = K.punta; C.salpica(p.x, p.y, p.z, 12); C.salpica(J.x, J.y, J.z, 6);
    queja.textContent = PESO.quejas[nQueja++ % PESO.quejas.length]; queja.classList.add('ver'); clearTimeout(relojQueja); relojQueja = setTimeout(() => queja.classList.remove('ver'), 1500);
  }
  if (u >= 1) J.rueda = 0;
  return u > .18 && u < .37 ? 3.6 : u > .37 && u < .48 ? -2.4 : 0;   // se lanza y el hierro lo devuelve
}
function mover(dt) {
  const libre = quieto() || J.rueda ? 0 : 1, x = (T.KeyD ? 1 : 0) - (T.KeyA ? 1 : 0) + pal.x, y = (T.KeyW ? 1 : 0) - (T.KeyS ? 1 : 0) - pal.y, l = Math.hypot(x, y) * libre, anda = l > .12; deseo = anda ? giro + Math.atan2(-x, y) : null; const impulso = intentarRodar(dt), N = J.renacido;
  // cada zancada es un tirón: avanza cuando empuja la pierna y casi se frena entre pasos
  const tiron = N ? 1 : .4 + 1.2 * Math.sin(J.paso) ** 2, paso = N ? LIBRE.paso * (J.rapido || 1) : PESO.paso;
  J.vel += ((anda ? Math.min(1, l) * paso * tiron : 0) - J.vel) * Math.min(1, dt * PESO.arranque * (N ? 4 : anda ? 1.6 : 2));
  if (anda) {
    J.dir += difAng(giro + Math.atan2(-x, y), J.dir) * Math.min(1, dt * PESO.giro * (N ? 3.5 : 1)); J.marcha += dt;
    if (!usado) { usado = true; setTimeout(() => { ayuda.classList.add('fuera'); titulo.classList.add('fuera'); }, 3500); }
    if (mira.id === null && mira.libre <= 0) giro += Math.sin(difAng(J.dir, giro)) * dt * (C.fase === 'calma' ? .8 : .45) * Math.min(1, l);
  }
  if (mira.id === null) mira.libre -= dt;
  const ax = J.x, az = J.z; J.x += Math.sin(J.dir) * (J.vel + impulso) * dt; J.z += Math.cos(J.dir) * (J.vel + impulso) * dt; empujar(J, .32);
  J.y = suelo(J.x, J.z);
  const zancada = Math.floor(J.paso / Math.PI);
  if (!J.rueda && !J.gira) J.paso += Math.min(J.vel * dt, Math.hypot(J.x - ax, J.z - az) + .004) * (N ? 2.5 : 4.1);
  if (Math.floor(J.paso / Math.PI) !== zancada) {    // pisada, roce del trigo y hierro contra la piedra
    const camino = distSendero(J.x, J.z) < 2; Sonido.toca('paso', { v: .55, t: .85 }); if (!camino) Sonido.toca('trigo', { v: .3 });
    Sonido.toca('arrastre', { x: K.punta.x, z: K.punta.z, v: camino ? .32 : .16, t: camino ? .6 : .45, tras: .12, eco: .2 });
  }
  K.animar(J, dt, calma ? 0 : performance.now() / 1000);
}

// ---------- Del día a la noche ----------
const C3 = h => new THREE.Color(h), MOM = MOMENTOS.map(m => ({ ...m, c: [...m.cielo, ...m.nube, m.luz[0], m.luz[1], m.flor].map(C3) }));
let noche = 0, dicho = false;
function ambiente(dt) {
  if (J.marcha >= HISTORIA.segundos) {
    if (!dicho) { dicho = true; Sonido.toca('campana', { v: 1, t: .42, eco: 1 }); frase.textContent = HISTORIA.frase; frase.classList.add('ver'); setTimeout(() => { if (C.fase === 'calma') frase.classList.remove('ver'); }, 8500); }
    noche = Math.min(1, noche + dt / HISTORIA.anochecer);
  }
  luz(noche, J); Sonido.noche(suave(.2, .8, noche)); Sonido.escucha(J.x, J.z, giro);
}
function luz(noche, J) {                             // cielo, niebla y astro para una hora y un lugar
  const p = noche * 2, i = Math.min(1, Math.floor(p)), t = suave(0, 1, p - i), A = MOM[i], B = MOM[i + 1], m = (a, b) => mezcla(a, b, t);
  [uC.arriba.value, uC.hor.value, uC.n1.value, uC.n2.value, sol.color, amb.color, uH.uFlor.value].forEach((c, k) => c.lerpColors(A.c[k], B.c[k], t));
  uC.k.value = m(A.nubes, B.nubes); uC.noche.value = suave(.55, 1, noche);
  E.fog.color.copy(uC.hor.value); E.fog.near = m(A.niebla[0], B.niebla[0]); E.fog.far = m(A.niebla[1], B.niebla[1]);
  // el sol baja y se apaga; después sale la luna sobre el castillo
  const relevo = suave(0, .06, Math.abs(noche - .5)), dia = noche < .5, g = dia ? Math.PI + .95 - noche * .5 : -1.75, alto = dia ? mezcla(62, 24, suave(0, .5, noche)) : mezcla(26, 52, suave(.5, 1, noche));
  sol.intensity = Math.PI * m(A.luz[2], B.luz[2]) * relevo; amb.intensity = Math.PI * m(A.luz[3], B.luz[3]);
  const q = 92 / 1024, sx = Math.round(J.x / q) * q, sz = Math.round(J.z / q) * q;
  sol.target.position.set(sx, J.y, sz); sol.position.set(sx + Math.cos(g) * 70, J.y + alto, sz + Math.sin(g) * 70);
}
let plano = 0;                                       // al empezar la lucha la cámara se aleja y sube
function camara(dt) {
  if (C.fase === 'tarot') { plano = 0; const k = Math.min(1, dt * .8); zoom += (6.4 - zoom) * k; inclina += (.3 - inclina) * k; giro += calma ? 0 : dt * .06; }
  else if (C.fase !== 'calma' && plano < 3) { plano += dt; const k = Math.min(1, dt * 1.6); zoom += ((J.renacido ? 12 : 9) - zoom) * k; if (mira.id === null) inclina += ((J.renacido ? .66 : .42) - inclina) * k; }
  if (C.fase === 'fin') { const k = Math.min(1, dt * .7); zoom += (8.5 - zoom) * k; inclina += (.68 - inclina) * k; giro += calma ? 0 : dt * .13; }
  const vaiven = calma ? 0 : Math.sin(J.paso * 2) * Math.min(1, J.vel / 2) * .035 + (calma ? 0 : Math.sin(temblor * 26) * temblor * .07); temblor = Math.max(0, temblor - dt * 3);
  const cx = J.x, cy = J.y + 1.75 + vaiven, cz = J.z, h = Math.cos(inclina), dx = -Math.sin(giro) * h, dz = -Math.cos(giro) * h, lib = muroEntre(cx, cz, cx + dx * (zoom + .5), cz + dz * (zoom + .5));
  const obj = Math.max(1.1, lib < 1 ? lib * (zoom + .5) - .5 : zoom); camD += (obj - camD) * Math.min(1, dt * (obj < camD ? 18 : 4));
  const x = cx + dx * camD, z = cz + dz * camD, y = Math.max(cy + Math.sin(inclina) * camD, suelo(x, z) + .7);
  cam.position.set(x, y, z); cam.lookAt(cx, cy + .35, cz); cielo.position.copy(cam.position);
  MAT.sombra.opacity = suave(10, 17, Math.hypot(J.x - LUGAR.x, J.z - LUGAR.z));
  uH.uC.value.set(cx - dx / h * 26, cz - dz / h * 26); uH.uJ.value.set(J.x, J.y, J.z);
}

function avanza(dt) { mover(dt); ambiente(dt); C.paso(dt, noche); }
Cartas.monta({ R, E, uC, uP, post, camP, sol, amb, cielo, luz, actores: E.children.slice(fijos) });
let antes = performance.now();
function cuadro(ahora) {
  const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora; const t = ahora / 1000;
  avanza(dt); C.dibuja(t); uP.dolor.value = C.dolor; camara(dt); if (!calma) { uH.uT.value = uC.t.value = t; uP.t.value = Math.floor(t * 14) % 97; }
  R.setRenderTarget(lienzoRT); R.render(E, cam); R.setRenderTarget(null); R.render(post, camP);
}
R.setAnimationLoop(cuadro);
window.MUNDO3D = { J, R, C, T, avanza, cuadro, giro: () => giro, noche: v => { noche = v; } };                      // para trastear desde la consola
}
