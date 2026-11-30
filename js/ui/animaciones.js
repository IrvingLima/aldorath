// Fuera de la pelea el juego también responde: lo que cambia entre un dibujo y el siguiente se anima.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P, tiempo: T, tecnicas: Q, arte: R } = A;
  const FX = U.fx;
  let antes = null;
  let origen = null; // el último botón pulsado: de ahí salen las monedas
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('button, [data-accion]');
    if (b) { const r = b.getBoundingClientRect(); origen = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  }, true);

  function foto() {
    const s = U.estado;
    const p = s && s.personaje;
    if (!p) return null;
    return {
      quien: p.personaId, cobre: p.cobre, dia: s.mundo.dia, ciudad: p.ciudad, casado: p.casado,
      barras: { vida: p.pv / P.pvMax(p), mana: p.mana / P.manaMax(p), xp: p.xp / P.xpParaSubir(p.nivel), energia: (100 - p.fatiga) / 100 },
      tecnicas: Q.conocidas(p).map((h) => h.id), paso: p.tutorial ? p.tutorial.paso : -1,
      pasos: [...document.querySelectorAll('.pasos li.hecho')].map((li) => li.textContent.trim().slice(0, 30)),
    };
  }
  const efimero = (clase, html, ms) => {
    const el = document.createElement('div');
    el.className = clase;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = html;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), ms);
    return el;
  };

  // El oro sube o baja contando.
  function contarBolsa(de, hasta) {
    const caja = document.querySelector('.estado .bolsa');
    if (!caja || !FX.mueve()) return;
    const pintar = (v) => { const m = caja.querySelector('.monedas'); if (m) m.outerHTML = R.dinero(v, { grande: true }); };
    const pasos = 12;
    for (let i = 0; i <= pasos; i += 1) setTimeout(() => pintar(Math.round(de + ((hasta - de) * i) / pasos)), i * 45);
  }
  function monedas(n) {
    const caja = document.querySelector('.estado .bolsa');
    if (!caja || !origen || !FX.completo()) return;
    const r = caja.getBoundingClientRect();
    for (let i = 0; i < n; i += 1) {
      const m = efimero('moneda-vuela', '', 900);
      m.style.left = `${origen.x}px`;
      m.style.top = `${origen.y}px`;
      m.style.setProperty('--dx', `${r.left + r.width / 2 - origen.x + (i - n / 2) * 6}px`);
      m.style.setProperty('--dy', `${r.top + r.height / 2 - origen.y}px`);
      m.style.animationDelay = `${i * 55}ms`;
    }
  }
  // De una ciudad a otra: el marcador recorre el camino y aparece el día.
  function viaje(de, a) {
    if (!FX.mueve()) return;
    const o = D.ciudades[de];
    const d = D.ciudades[a];
    if (!o || !d) return;
    const x = (v) => 30 + (v === Math.min(o.x, d.x) ? 0 : 240);
    const izquierda = o.x <= d.x;
    efimero('velo-viaje', `<div><svg viewBox="0 0 300 80"><path d="M30 55Q150 5 270 55"/><circle class="viajero" r="7" style="offset-path:path('${izquierda ? 'M30 55Q150 5 270 55' : 'M270 55Q150 5 30 55'}')"/>
      <text x="${izquierda ? x(o.x) : 270}" y="75">${U.esc(de)}</text><text x="${izquierda ? 270 : 30}" y="75">${U.esc(a)}</text></svg><strong>Día ${U.estado.mundo.dia}</strong></div>`, FX.completo() ? 1500 : 500);
  }

  FX.despues = function () {
    const ahora = foto();
    const de = antes;
    antes = ahora;
    if (!ahora || !de || de.quien !== ahora.quien) {
      if (de && !ahora && U.estado && U.estado.mundo.vidas.length) efimero('velo-muerte', '<span>†</span>', 1600);
      return;
    }
    if (!FX.mueve()) return;
    if (ahora.cobre !== de.cobre) {
      contarBolsa(de.cobre, ahora.cobre);
      if (ahora.cobre > de.cobre) monedas(Math.min(7, 2 + Math.floor(Math.log10(ahora.cobre - de.cobre + 1))));
    }
    Object.entries(ahora.barras).forEach(([tipo, v]) => {
      if (Math.abs(v - de.barras[tipo]) < 0.005) return;
      const i = document.querySelector(`.estado .barra.${tipo} i`);
      if (!i) return;
      const destino = i.style.width;
      i.style.transition = 'none';
      i.style.width = `${Math.max(0, Math.min(100, de.barras[tipo] * 100))}%`;
      void i.offsetWidth;
      i.style.transition = 'width .6s ease-out';
      i.style.width = destino;
    });
    if (ahora.dia !== de.dia) FX.animar(document.querySelector('.reloj strong'), 'desliza', 500);
    if (ahora.ciudad !== de.ciudad) viaje(de.ciudad, ahora.ciudad);
    ahora.tecnicas.filter((id) => !de.tecnicas.includes(id)).forEach((id) => {
      const b = document.querySelector(`[data-accion="equipar"][data-valor="${id}"]`);
      FX.animar(b && b.closest('.cartel'), 'recien', 700);
    });
    if (ahora.paso !== de.paso) FX.animar(document.querySelector('.primer-dia .panel, .panel.guia'), 'entra', 300);
    document.querySelectorAll('.pasos li.hecho').forEach((li) => {
      if (!de.pasos.includes(li.textContent.trim().slice(0, 30))) FX.animar(li, 'recien', 700);
    });
  };
})();
