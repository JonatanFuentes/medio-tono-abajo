'use strict';
// La tirada: un abanico boca abajo, tres cartas (pasado, presente, futuro) y un veredicto.
const Tarot = (() => {
  const $ = id => document.getElementById(id), CUANDO = ['Pasado', 'Presente', 'Futuro'], ABANICO = 7;
  const espera = ms => new Promise(s => setTimeout(s, ms));
  // ancho en píxeles enteros de pantalla, para que el pixel art no se deforme
  const ancho = px => { const d = devicePixelRatio || 1; return Math.max(1, Math.floor(px * d / 64 + .1)) * 64 / d; };
  function mide() {
    const w = innerWidth, h = innerHeight, bajo = h < 500, raiz = $('tarot').style;
    raiz.setProperty('--carta', ancho(Math.min(w * .29, h * (bajo ? .2 : .19), 192)) + 'px'); raiz.setProperty('--mini', ancho(Math.min(w * .2, h * (bajo ? .15 : .13), 128)) + 'px');
  }
  addEventListener('resize', mide);

  const T = {
    baraja() { const m = ARCANOS.map((_, i) => i); for (let i = m.length; i-- > 1;) { const j = Math.random() * (i + 1) | 0; [m[i], m[j]] = [m[j], m[i]]; } return m; },
    // Abre la tirada y devuelve true (seguir) o false (rendirse)
    abre: () => new Promise(fin => {
      const mazo = T.baraja(), caja = $('tarot'), mesa = $('mesa'), abanico = $('abanico'), fallo = $('fallo'), boton = $('sigue'), reverso = Cartas.dibuja(-1), elegidas = []; let ocupado = false;
      const copia = c => { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); return n; };
      mide(); mesa.replaceChildren(); abanico.replaceChildren(); abanico.hidden = false; fallo.hidden = true; $('pide').textContent = 'Elige tres cartas'; $('pide').hidden = false;
      const huecos = CUANDO.map(q => { const d = document.createElement('div'); d.innerHTML = `<small>${q}</small><span class="hueco"></span><b></b><p></p>`; mesa.append(d); return d; });
      for (let i = 0; i < ABANICO; i++) {
        const b = document.createElement('button'), a = i - (ABANICO - 1) / 2; b.type = 'button'; b.setAttribute('aria-label', `Carta ${i + 1} boca abajo`); b.style.setProperty('--r', a * 5 + 'deg'); b.style.setProperty('--y', a * a * 3 + 'px'); b.style.setProperty('--i', i); b.append(copia(reverso)); abanico.append(b);
        b.addEventListener('click', async () => {
          if (ocupado || b.disabled || elegidas.length > 2) return; ocupado = true; b.disabled = true; const k = elegidas.length, id = mazo[i], A = ARCANOS[id], h = huecos[k], lugar = h.querySelector('.hueco'); elegidas.push(id);
          const dorso = copia(reverso); lugar.append(dorso); Sonido.toca('carta', { v: .9 }); await espera(380);
          dorso.classList.add('gira'); await espera(190); const cara = Cartas.dibuja(id); cara.className = 'abre'; lugar.replaceChildren(cara); Sonido.toca('carta', { v: .7, t: 1.25 }); Sonido.toca('campana', { v: .28, t: 1.1 + k * .2, eco: 1 });
          h.querySelector('b').textContent = A.n; h.querySelector('p').textContent = A.dice[k]; h.classList.add('leida');
          if (k < 2) { $('pide').textContent = k ? 'Elige una más' : 'Elige dos más'; ocupado = false; return; }
          abanico.classList.add('fuera'); $('pide').hidden = true; await espera(1900);
          const { sigue, clave } = Cartas.lee(elegidas); abanico.hidden = true; abanico.classList.remove('fuera'); $('veredicto').textContent = sigue ? 'Sigue adelante' : 'Ríndete'; $('razon').textContent = ARCANOS[clave].fallo; boton.textContent = sigue ? 'Levantarse' : 'Soltar la espada'; fallo.hidden = false;
          Sonido.toca('campana', { v: .9, t: sigue ? .75 : .42, eco: 1 }); Sonido.musica(sigue ? 'adelante' : 'rendirse'); boton.focus({ preventScroll: true });
          boton.onclick = () => { boton.onclick = null; caja.classList.remove('ver'); setTimeout(() => { caja.hidden = true; }, 700); $('vista').focus(); fin(sigue); };
        });
      }
      caja.hidden = false; void caja.offsetWidth; caja.classList.add('ver');
    }),
  };
  return T;
})();
