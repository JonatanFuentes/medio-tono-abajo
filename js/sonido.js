'use strict';
// Música en dos capas (día y noche) y efectos con posición.
const Sonido = (() => {
  const VOL = { musica: .5, efectos: .85, viento: .3 }, DURA = 24 * 3 * 60 / 69;       // duración exacta del bucle musical
  const GRUPOS = { paso: 4, trigo: 4, caida: 4, arrastre: 5, golpe: 3, hierro: 3, tierra: 3, maullido: 3, grunido: 2, cadena: 1, campana: 1, capa: 1, carta: 3, mandoble: 1, ronroneo: 1, viento: 1 };
  const PIEZAS = { tarot: 12 * 3 * 60 / 63, adelante: 16 * 4 * 60 / 104, rendirse: 8 * 3 * 60 / 52 }, cargadas = {};   // duración exacta de cada bucle
  const $ = id => document.getElementById(id), B = {}, ultimo = {}, vivos = {};
  let ctx, maestro, efectos, sala, gDia, gNoche, pieza = null, sonando = null, noche = 0, listo = false, oyente = { x: 0, z: 0, giro: 0 };
  const lee = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, guarda = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
  let activo = lee('noitra-sonido', '1') === '1';

  async function carga(n) { try { const r = await fetch(`audio/${n}.mp3`); if (!r.ok) throw 0; return await ctx.decodeAudioData(await r.arrayBuffer()); } catch { return null; } }
  const gan = (v, a) => { const g = ctx.createGain(); g.gain.value = v; g.connect(a); return g; };
  const lleva = (p, v, s = .5) => { if (ctx) p.setTargetAtTime(v, ctx.currentTime, s); };
  function bucle(b, destino, dura) { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; if (dura) { s.loopStart = 0; s.loopEnd = Math.min(dura, b.duration); } s.connect(destino); return s; }

  async function arranca() {                         // el navegador solo deja sonar tras un gesto
    if (ctx) { if (activo && !document.hidden) ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
    maestro = gan(activo ? 1 : 0, comp); efectos = gan(VOL.efectos, maestro);
    const n = ctx.sampleRate * 2.6 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .35; d[i] = y * Math.exp(-i / n * 6.5); } }
    sala = ctx.createConvolver(); sala.buffer = ir; sala.connect(gan(.5, efectos));     // eco de piedra
    gDia = gan(0, maestro); gNoche = gan(0, maestro);
    carga('viento-1').then(b => { if (b) bucle(b, gan(VOL.viento, maestro), 20).start(); });
    Promise.all([carga('musica-dia'), carga('musica-noche')]).then(([d, o]) => { if (d && o) { const t = ctx.currentTime + .1; bucle(d, gDia, DURA).start(t); bucle(o, gNoche, DURA).start(t); } mezclaMusica(1.2); });
    for (const g in GRUPOS) if (g !== 'viento') for (let i = 1; i <= GRUPOS[g]; i++) carga(`${g}-${i}`).then(b => { if (b) (B[g] ??= []).push(b); });
    listo = true; if (pieza) musica(pieza);
  }
  function mezclaMusica(s = .8) { if (!ctx) return; const p = sonando ? 0 : VOL.musica; lleva(gDia.gain, p * (1 - .45 * noche), s); lleva(gNoche.gain, p * noche * .9, s); }

  const pide = n => cargadas[n] ??= carga('musica-' + n);
  async function musica(n) {                         // pieza del tarot, o null para volver a la del mundo
    pieza = n; if (!ctx) return; const b = n && await pide(n); if (pieza !== n || (n && !b) || sonando?.n === n) return;
    if (sonando) { const v = sonando; lleva(v.g.gain, 0, .5); v.s.stop(ctx.currentTime + 4); } sonando = null;
    if (n) { const g = gan(0, maestro), s = bucle(b, g, PIEZAS[n]); s.start(); lleva(g.gain, VOL.musica, n === 'adelante' ? .15 : .7); sonando = { n, g, s }; } mezclaMusica(.5);
  }

  // toca('paso', { v: volumen, t: tono, x, z: posición, eco: 0-1, cada: segundos mínimos entre repeticiones })
  function toca(g, { v = 1, t = 1, x, z, eco = .12, cada = 0, tras = 0 } = {}) {
    if (!listo || !activo || !B[g]?.length || ctx.state !== 'running') return; const ya = ctx.currentTime; if (cada && ya - (ultimo[g] ?? -9) < cada) return; ultimo[g] = ya;
    const s = ctx.createBufferSource(); s.buffer = B[g][Math.random() * B[g].length | 0]; s.playbackRate.value = t * (.93 + Math.random() * .14); let pan = 0;
    if (x !== undefined) { const dx = x - oyente.x, dz = z - oyente.z, d = Math.hypot(dx, dz); v *= 1 / (1 + Math.max(0, d - 3) * .16); if (d > .5) pan = Math.max(-.8, Math.min(.8, (-dx * Math.cos(oyente.giro) + dz * Math.sin(oyente.giro)) / d * Math.min(1, d / 5))); }
    const a = gan(v, efectos); let f = a; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(a); f = p; } s.connect(f); if (eco) { const e = ctx.createGain(); e.gain.value = eco; a.connect(e); e.connect(sala); } s.start(ya + tras); s.onended = () => a.disconnect(); toca.n++;
  }
  toca.n = 0;
  function fondo(g, v, t = 1) {                      // sonido continuo con volumen variable
    if (!listo || !B[g]) return; let o = vivos[g]; if (!o) { if (!v) return; o = vivos[g] = { g: gan(0, efectos) }; o.s = bucle(B[g][0], o.g); o.s.playbackRate.value = t; o.s.start(); } if (o.v !== v) { o.v = v; lleva(o.g.gain, v, .6); }
  }
  function ascuas() {                                // chisporroteo de brasas, sintetizado
    if (!listo || ctx.state !== 'running') return; const n = ctx.sampleRate * .03 | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 9);
    const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = .5 + Math.random() * 1.2; s.connect(gan(.05 + Math.random() * .16, efectos)); s.start();
  }

  const pinta = () => { $('ajustes').classList.toggle('mudo', !activo); $('ajustes').setAttribute('aria-label', activo ? 'Silenciar' : 'Activar sonido'); };
  $('ajustes').addEventListener('click', () => { activo = !activo; guarda('noitra-sonido', activo ? '1' : '0'); if (ctx) lleva(maestro.gain, activo ? 1 : 0, .05); pinta(); $('vista').focus(); }); pinta();
  try { indexedDB.deleteDatabase('noitra'); } catch { /* limpia canciones guardadas por versiones anteriores */ }
  for (const e of ['pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, arranca, { passive: true });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

  return {
    toca, fondo, ascuas, musica, escucha(x, z, giro) { oyente = { x, z, giro }; },
    noche(v) { if (ctx && v > .5) for (const n in PIEZAS) pide(n); if (Math.abs(v - noche) > .02 || (v === 1 && noche !== 1)) { noche = v; mezclaMusica(); } },
    apaga(s) { if (ctx) lleva(maestro.gain, 0, s); },
    estado: () => ({ ctx: ctx?.state, buffers: Object.values(B).flat().length, tocados: toca.n, dia: gDia?.gain.value, noche: gNoche?.gain.value, maestro: maestro?.gain.value, pieza: sonando?.n, nivel: sonando?.g.gain.value, vivos: Object.keys(vivos).join() }),
  };
})();
