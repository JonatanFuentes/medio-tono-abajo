'use strict';
{
const $ = id => document.getElementById(id), lienzo = $('vista'), ayuda = $('ayuda'), titulo = $('lugar');
const LADO = 270;                                    // píxeles del lado corto: menos = más retro
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches, tactil = matchMedia('(pointer: coarse)').matches;

let R; try { R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { ayuda.textContent = 'Tu navegador no tiene WebGL activado, y este mundo lo necesita.'; throw e; }
R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.BasicShadowMap;

const E = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .15, 700); E.fog = new THREE.Fog(0, 1, 100);
const sol = new THREE.DirectionalLight(0xffffff, 1), amb = new THREE.AmbientLight(0xffffff, 1); E.add(sol, sol.target, amb);
sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.002; sol.shadow.normalBias = .12;
Object.assign(sol.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 220 });

const uC = { arriba: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, n1: { value: new THREE.Color() }, n2: { value: new THREE.Color() }, k: { value: new THREE.Vector2() }, t: { value: 0 } };
const cielo = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ uniforms: uC, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 arriba, hor, n1, n2; uniform vec2 k; uniform float t;
    float h(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    float fb(vec2 p){ float s = 0., a = .52; for (int i = 0; i < 5; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return s; }
    void main(){ vec3 v = normalize(d); float y = max(v.y, 0.);
      vec3 c = mix(hor, arriba, pow(smoothstep(0., .62, y), .7));
      vec2 p = v.xz / (y + .16) * k.y * 1.5 + vec2(t * .012, t * .005) + 20.;
      float f = fb(p + fb(p * .6) * .7), g = fb(p * 1.4 + 7.), m = 1. - k.x;
      float nube = smoothstep(m, m + .22, f) * smoothstep(.0, .13, y);
      c = mix(c, mix(n1, n2, smoothstep(.36, .62, g + (f - m) * .35)), nube * .92);
      gl_FragColor = vec4(c, 1.); }` }));
cielo.renderOrder = -1; cielo.frustumCulled = false; E.add(cielo);

E.add(crearTerreno()); const hierba = crearHierba(tactil ? 13000 : 20000); E.add(hierba); construir(E); vegetacion(E);
const P = crearPersonaje(); E.add(P.G);

// Paso final: grano, sangrado de color y pocos tonos, como una cinta vieja
const lienzoRT = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const uP = { img: { value: lienzoRT.texture }, res: { value: new THREE.Vector2() }, t: { value: 0 } };
const post = new THREE.Scene(), camP = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
post.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: uP, depthTest: false, vertexShader: 'void main(){ gl_Position = vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D img; uniform vec2 res; uniform float t;
    float h(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    void main(){ vec2 f = gl_FragCoord.xy, u = f / res, px = 1. / res;
      vec3 c = texture2D(img, u).rgb, i = texture2D(img, u - vec2(1.6 * px.x, 0.)).rgb, d = texture2D(img, u + vec2(1.6 * px.x, 0.)).rgb;
      const vec3 L = vec3(.3, .59, .11); vec3 b = (c + i + d) / 3.; c = b + dot(c - b, L) * 1.35;
      vec2 q = floor(vec2(f.x, f.y / 3.));
      vec3 g = vec3(h(vec3(q, t)), h(vec3(q, t + 17.)), h(vec3(q, t + 41.))) - .5; float g1 = h(vec3(floor(f), t + 5.)) - .5;
      float l = dot(c, L); c = mix(vec3(l), c, 1.14); c += (g * .085 + g1 * .06) * (.55 + l);
      c *= 1. - .3 * dot(u - .5, u - .5) * 1.6;
      gl_FragColor = vec4(floor(clamp(c, 0., 1.) * 40. + .5) / 40., 1.); }` })));

function medir() {
  const w = innerWidth || 1, h = innerHeight || 1, k = LADO / Math.min(w, h), a = Math.round(w * k), b = Math.round(h * k);
  R.setPixelRatio(1); R.setSize(a, b, false); lienzoRT.setSize(a, b); uP.res.value.set(a, b);
  cam.aspect = w / h; cam.fov = w < h ? 66 : 54; cam.updateProjectionMatrix();
}
addEventListener('resize', medir); medir();

// ---------- Controles ----------
const T = {}, FL = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD' }, pal = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, mira = { id: null, x: 0, y: 0, libre: 0 };
let giro = 0, inclina = .2, zoom = 7.2, salta = false, usado = false;
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = FL[e.code] || e.code; T[k] = true; if (k === 'Space') salta = true; if (FL[e.code] || k === 'Space') e.preventDefault(); });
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
$('saltar').addEventListener('pointerdown', e => { e.preventDefault(); salta = true; });
if (tactil) { document.body.classList.add('tactil'); $('saltar').hidden = false; }
ayuda.textContent = tactil ? 'Desliza a la izquierda para caminar, a la derecha para mirar' : 'WASD o flechas para caminar · arrastra para mirar · Mayús corre · Espacio salta';

// ---------- Jugador ----------
const J = { x: 0, z: 0, y: 0, vy: 0, dir: 0, vel: 0, paso: 0 };
function irA(id) {                                   // también sirve con la URL: index.html#castillo
  const z = ZONAS.find(q => q.id === id) || ZONAS[0], s = radioAnillo(z.ang) + 9, p = z.curva * Math.sin((s - radioAnillo(z.ang)) / (finSendero(z) - radioAnillo(z.ang)) * PI2);
  J.x = s * z.cos - p * z.sin; J.z = s * z.sin + p * z.cos; J.y = suelo(J.x, J.z); J.vy = 0; J.dir = giro = Math.atan2(z.cos, z.sin); inclina = .12; camD = zoom;
}
let camD = zoom; irA(location.hash.slice(1)); addEventListener('hashchange', () => irA(location.hash.slice(1)));

function chocar() {
  for (let v = 0; v < 2; v++) for (const [ax, az, bx, bz, r] of CHOQUES) {
    if (Math.abs(ax - J.x) > 30 || Math.abs(az - J.z) > 30) continue;
    const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.min(1, Math.max(0, ((J.x - ax) * dx + (J.z - az) * dz) / l)) : 0;
    const ex = J.x - ax - dx * t, ez = J.z - az - dz * t, d = Math.hypot(ex, ez) || .001, m = r + .32; if (d < m) { J.x += ex / d * (m - d); J.z += ez / d * (m - d); }
  }
  const r = Math.hypot(J.x, J.z), q = Math.min(255, Math.max(98, r)); if (r !== q) { J.x *= q / r; J.z *= q / r; }
}
function muroEntre(x1, z1, x2, z2) {                 // fracción libre entre jugador y cámara
  let m = 1; for (const [ax, az, bx, bz, , w] of CHOQUES) { if (!w) continue;
    const rx = x2 - x1, rz = z2 - z1, sx = bx - ax, sz = bz - az, k = rx * sz - rz * sx; if (Math.abs(k) < 1e-6) continue;
    const t = ((ax - x1) * sz - (az - z1) * sx) / k, u = ((ax - x1) * rz - (az - z1) * rx) / k; if (t > 0 && t < m && u > -.05 && u < 1.05) m = t; }
  return m;
}
const difAng = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function mover(dt) {
  let x = (T.KeyD ? 1 : 0) - (T.KeyA ? 1 : 0) + pal.x, y = (T.KeyW ? 1 : 0) - (T.KeyS ? 1 : 0) - pal.y; const l = Math.hypot(x, y), anda = l > .12, corre = T.ShiftLeft || T.ShiftRight || Math.hypot(pal.x, pal.y) > .97;
  J.vel += ((anda ? Math.min(1, l) * (corre ? 10.5 : 5.6) : 0) - J.vel) * Math.min(1, dt * 10);
  if (anda) { const obj = giro + Math.atan2(-x, y); J.dir += difAng(obj, J.dir) * Math.min(1, dt * 11);
    if (!usado) { usado = true; setTimeout(() => ayuda.classList.add('fuera'), 2500); }
    if (mira.id === null && mira.libre <= 0) giro += Math.sin(difAng(J.dir, giro)) * dt * 1.1 * Math.min(1, l); }
  if (mira.id === null) mira.libre -= dt;
  J.x += Math.sin(J.dir) * J.vel * dt; J.z += Math.cos(J.dir) * J.vel * dt; chocar();
  const s = suelo(J.x, J.z), enSuelo = J.y <= s + .02 || (J.vy <= 0 && J.y < s + .35);
  if (enSuelo) { J.y = s; J.vy = 0; if (salta) J.vy = 6.4; } salta = false;
  if (J.vy || !enSuelo) { J.vy -= 17 * dt; J.y = Math.max(s, J.y + J.vy * dt); }
  J.paso += J.vel * dt * (J.vel > 7 ? 1.55 : 1.95);
  const f = Math.min(1, J.vel / 5) * (J.vel > 7 ? .95 : .62), a = Math.sin(J.paso) * f, aire = J.y > s + .1;
  P.G.position.set(J.x, J.y + Math.abs(Math.cos(J.paso)) * f * .07, J.z); P.G.rotation.y = J.dir;
  P.pi.rotation.x = aire ? .6 : a; P.pd.rotation.x = aire ? -.5 : -a; P.bi.rotation.set(aire ? -1 : -a * .9, 0, -.16); P.bd.rotation.set(aire ? -1 : a * .9, 0, .16);
  P.cuerpo.rotation.x = f * .12; P.cabeza.rotation.z = a * .06; P.cabeza.position.z = f * .08;
}

// ---------- Ambiente ----------
const col = {}; ZONAS.forEach(z => col[z.id] = { a: new THREE.Color(z.cielo[0]), h: new THREE.Color(z.cielo[1]), n1: new THREE.Color(z.nube[0]), n2: new THREE.Color(z.nube[1]), s: new THREE.Color(z.luz[0]), m: new THREE.Color(z.luz[1]), f: new THREE.Color(z.flor) });
let actual = -1, reloj;
function ambiente() {
  const [i, j, t, k] = zonaEn(angulo(J.x, J.z), .34), A = ZONAS[i], B = ZONAS[j], a = col[A.id], b = col[B.id];
  uC.arriba.value.lerpColors(a.a, b.a, t); uC.hor.value.lerpColors(a.h, b.h, t); uC.n1.value.lerpColors(a.n1, b.n1, t); uC.n2.value.lerpColors(a.n2, b.n2, t);
  uC.k.value.set(mezcla(A.nubes[0], B.nubes[0], t), mezcla(A.nubes[1], B.nubes[1], t));
  E.fog.color.copy(uC.hor.value); E.fog.near = mezcla(A.niebla[0], B.niebla[0], t); E.fog.far = mezcla(A.niebla[1], B.niebla[1], t);
  sol.color.lerpColors(a.s, b.s, t); amb.color.lerpColors(a.m, b.m, t); sol.intensity = Math.PI * mezcla(A.luz[2], B.luz[2], t); amb.intensity = Math.PI * mezcla(A.luz[3], B.luz[3], t);
  uH.uFlor.value.lerpColors(a.f, b.f, t);
  const g = (Math.floor(k) + t) / N * PI2 + Math.PI + .95;  // el sol gira con la zona: siempre ilumina las fachadas
  const q = 92 / 1024, sx = Math.round(J.x / q) * q, sz = Math.round(J.z / q) * q;
  sol.target.position.set(sx, J.y, sz); sol.position.set(sx + Math.cos(g) * 70, J.y + 62, sz + Math.sin(g) * 70);
  const z = t < .5 ? i : j; if (z !== actual) { actual = z; titulo.textContent = ZONAS[z].nombre; titulo.classList.add('ver'); clearTimeout(reloj); reloj = setTimeout(() => titulo.classList.remove('ver'), 4200); }
}
function camara(dt) {
  const cx = J.x, cy = J.y + 1.75, cz = J.z, h = Math.cos(inclina), dx = -Math.sin(giro) * h, dz = -Math.cos(giro) * h, lib = muroEntre(cx, cz, cx + dx * (zoom + .5), cz + dz * (zoom + .5));
  const obj = Math.max(1.1, lib < 1 ? lib * (zoom + .5) - .5 : zoom); camD += (obj - camD) * Math.min(1, dt * (obj < camD ? 18 : 4));
  const x = cx + dx * camD, z = cz + dz * camD, y = Math.max(cy + Math.sin(inclina) * camD, suelo(x, z) + .7);
  cam.position.set(x, y, z); cam.lookAt(cx, cy + .35, cz); cielo.position.copy(cam.position);
  const Z = ZONAS[actual]; MAT.sombra.opacity = Z ? suave(10, 17, Math.hypot(J.x - Z.x, J.z - Z.z)) : 1;
  uH.uC.value.set(cx - dx / h * 26, cz - dz / h * 26); uH.uJ.value.set(J.x, J.y, J.z);
}

let antes = performance.now();
function cuadro(ahora) {
  const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora; const t = ahora / 1000;
  mover(dt); ambiente(); camara(dt); if (!calma) { uH.uT.value = uC.t.value = t; uP.t.value = Math.floor(t * 14) % 97; }
  R.setRenderTarget(lienzoRT); R.render(E, cam); R.setRenderTarget(null); R.render(post, camP);
}
R.setAnimationLoop(cuadro);
window.MUNDO3D = { J, irA, R };                      // para trastear desde la consola
}
