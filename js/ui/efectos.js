// Que el juego se sienta: la simulación no cambia, cambia cómo se enseña.
// Tres niveles: completos, reducidos (sin sacudidas ni partículas) y sin movimiento.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P, tiempo: T, guardado: G } = A;
  const FX = (U.fx = {});
  const act = U.acciones;
  const raiz = document.documentElement;
  const quieto = () => Boolean(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  FX.NIVELES = { completos: 'Completos', reducidos: 'Reducidos', nada: 'Sin movimiento' };
  FX.modo = () => G.datos.ajustes.efectos || (quieto() ? 'reducidos' : 'completos');
  FX.completo = () => FX.modo() === 'completos';
  FX.mueve = () => FX.modo() !== 'nada';
  FX.aplicar = () => { raiz.dataset.efectos = FX.modo(); };
  act.efectos = async (v) => { await G.ajuste('efectos', v); FX.aplicar(); };

  const animar = (el, clase, ms) => {
    if (!el || !FX.mueve()) return;
    el.classList.remove(clase);
    void el.offsetWidth;
    el.classList.add(clase);
    setTimeout(() => el.classList.remove(clase), ms);
  };
  FX.animar = animar;
  // Sacudida solo del contenedor, nunca de la página entera.
  FX.sacudir = (el, px = 3) => {
    if (!el || !FX.completo()) return;
    el.style.setProperty('--sacudida', `${px}px`);
    animar(el, 'sacudida', 160);
  };
  FX.negar = (boton) => animar(boton, 'negado', 420);

  // ───── Partículas: un lienzo propio con piezas reutilizadas ─────
  let lienzo = null;
  const piezas = [];
  let cuadro = 0;
  let antes = 0;
  function preparar() {
    if (lienzo) return lienzo;
    lienzo = document.createElement('canvas');
    lienzo.id = 'chispas';
    lienzo.setAttribute('aria-hidden', 'true');
    document.body.appendChild(lienzo);
    return lienzo;
  }
  function paso(t) {
    const dt = Math.min(0.05, (t - antes) / 1000 || 0.016);
    antes = t;
    const k = Math.min(globalThis.devicePixelRatio || 1, 2);
    const w = innerWidth;
    const h = innerHeight;
    if (lienzo.width !== Math.round(w * k)) lienzo.width = Math.round(w * k);
    if (lienzo.height !== Math.round(h * k)) lienzo.height = Math.round(h * k);
    const g = lienzo.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, w, h);
    let vivas = 0;
    piezas.forEach((q) => {
      if (q.vida <= 0) return;
      vivas += 1;
      q.vida -= dt;
      q.vy += q.peso * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.giro += q.vg * dt;
      g.save();
      g.globalAlpha = Math.max(0, Math.min(1, q.vida * 2));
      g.translate(q.x, q.y);
      g.rotate(q.giro);
      g.fillStyle = q.color;
      g.fillRect(-q.tam / 2, -q.tam / 4, q.tam, q.tam / 2);
      g.restore();
    });
    cuadro = vivas && !document.hidden ? requestAnimationFrame(paso) : 0;
    if (!cuadro) g.clearRect(0, 0, w, h);
  }
  const COLORES = ['#e8c35a', '#f4e3a8', '#c2415a', '#6fa86a', '#6c93c9'];
  FX.confeti = function (x = innerWidth / 2, y = innerHeight / 3, n = 40, { colores = COLORES, fuerza = 320, vida = 1.2 } = {}) {
    if (!FX.completo()) return;
    preparar();
    const cuantas = innerWidth < 480 ? Math.ceil(n / 2) : n;
    for (let i = 0; i < cuantas; i += 1) {
      let q = piezas.find((z) => z.vida <= 0);
      if (!q) {
        if (piezas.length >= 300) break;
        q = {};
        piezas.push(q);
      }
      const ang = Math.random() * Math.PI * 2;
      const v = fuerza * (0.35 + Math.random() * 0.65);
      Object.assign(q, {
        x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - fuerza * 0.45, peso: 520, vida: vida * (0.6 + Math.random() * 0.6),
        giro: ang, vg: (Math.random() - 0.5) * 14, tam: 5 + Math.random() * 6, color: colores[i % colores.length],
      });
    }
    if (!cuadro) { antes = performance.now(); cuadro = requestAnimationFrame(paso); }
  };
  FX.chispas = (el, color, n = 12) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    FX.confeti(r.left + r.width / 2, r.top + r.height / 2, n, { colores: [color, '#fff4d0'], fuerza: 190, vida: 0.35 });
  };

  // Un número que cuenta hasta su valor.
  FX.contar = function (el, hasta, formato = String, ms = 700) {
    if (!el) return;
    if (!FX.mueve()) { el.textContent = formato(hasta); return; }
    const inicio = performance.now();
    const tic = (t) => {
      const k = Math.min(1, (t - inicio) / ms);
      el.textContent = formato(Math.round(hasta * (1 - (1 - k) ** 3)));
      if (k < 1) requestAnimationFrame(tic);
    };
    el.textContent = formato(0);
    requestAnimationFrame(tic);
    // Si la pestaña está oculta no hay fotogramas: el valor final llega igual.
    setTimeout(() => { el.textContent = formato(hasta); }, ms + 120);
  };

  // ───── El cielo: tinte por franja y clima ─────
  FX.franja = (h) => (h >= 5 && h < 9 ? 'amanecer' : h >= 9 && h < 17 ? 'dia' : h >= 17 && h < 21 ? 'atardecer' : 'noche');
  FX.cielo = function () {
    const s = U.estado;
    const p = s && s.personaje;
    raiz.dataset.franja = p ? FX.franja(s.mundo.hora) : 'dia';
    raiz.dataset.clima = p ? T.clima(s, p.ciudad) : 'despejado';
  };

  // Dormir no es un salto: cae la noche, corre el reloj y amanece.
  FX.dormir = function (desde, hasta) {
    if (!FX.mueve()) return;
    const velo = document.createElement('div');
    velo.id = 'velo-noche';
    velo.setAttribute('aria-hidden', 'true');
    velo.innerHTML = '<span class="luna-velo"></span><strong></strong><small>Descansas…</small>';
    document.body.appendChild(velo);
    const reloj = velo.querySelector('strong');
    const horas = ((hasta - desde + 24) % 24) || 24;
    const total = FX.completo() ? 900 : 200;
    const pasos = FX.completo() ? Math.min(horas, 12) : 1;
    for (let i = 0; i <= pasos; i += 1) {
      setTimeout(() => { reloj.textContent = `${String((desde + Math.round((horas * i) / pasos)) % 24).padStart(2, '0')}:00`; }, (total * i) / (pasos + 1));
    }
    setTimeout(() => velo.classList.add('fuera'), total);
    setTimeout(() => velo.remove(), total + 450);
  };

  // ───── Celebraciones: grandes solo para lo grande ─────
  // Subir de nivel en tres tiempos: destello, números que suben y «Continuar».
  FX.nivel = async function (antes2, ahora) {
    const p = U.estado.personaje;
    const dif = (a, b) => `<div><dt>${a}</dt><dd><span data-cuenta="${b[1]}">${b[0]}</span></dd></div>`;
    FX.confeti(innerWidth / 2, innerHeight * 0.3, ahora.nivel % 10 === 0 ? 120 : 45);
    const promesa = U.dialogo(`<div class="celebra"><p class="sobre">Subes de nivel</p><h2>Nivel ${ahora.nivel}</h2><dl>
      ${dif('Vida', [antes2.pvMax, ahora.pvMax])}${dif('Maná', [antes2.manaMax, ahora.manaMax])}${dif('Puntos libres', [0, p.puntosLibres])}</dl></div>`,
    [['', 'Continuar', 'principal tarda']]);
    document.querySelectorAll('[data-cuenta]').forEach((el) => FX.contar(el, Number(el.dataset.cuenta)));
    await promesa;
  };
  FX.hito = async function (sobre, titulo, texto) {
    FX.confeti(innerWidth * 0.3, innerHeight * 0.35, 70);
    FX.confeti(innerWidth * 0.7, innerHeight * 0.35, 70);
    // En una boda los dos blasones se juntan.
    const s = U.estado;
    const pareja = sobre === 'Boda' && s.personaje.pareja && s.mundo.personas[s.personaje.pareja];
    const blasones = pareja ? `<div class="union">${A.arte.escudo(U.blasonPropio(s), { tam: 64 })}${A.arte.escudo(A.arte.persona(pareja), { tam: 64 })}</div>` : '';
    await U.dialogo(`<div class="celebra">${blasones}<p class="sobre">${U.esc(sobre)}</p><h2>${U.esc(titulo)}</h2><p>${U.esc(texto)}</p></div>`, [['', 'Continuar', 'principal tarda']]);
  };

  const panelAjustes = () => `<p>Cuánto se mueve el juego. Vale para todas tus partidas.</p><div class="fila" role="group" aria-label="Efectos">${Object.entries(FX.NIVELES)
    .map(([v, n]) => `<button type="button" data-accion="efectos" data-valor="${v}" aria-pressed="${FX.modo() === v}" class="${FX.modo() === v ? 'principal' : ''}">${n}</button>`).join('')}</div>`;
  const partida = U.vistas.partida;
  U.vistas.partida = () => `${partida()}${U.panel('Efectos', panelAjustes(), true)}`;
  U.alCargar = () => FX.aplicar();
  FX.aplicar();
})();
