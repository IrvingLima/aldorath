// El Códice en cuatro pestañas enlazadas y la Crónica con la saga de tu casa.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P, juego: J, legado: L, vida: V, arte: R, prehistoria: H, mundo: W } = A;
  const { esc, boton, panel, vistas } = U;
  const act = U.acciones;
  const llano = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const anio = (a) => (a < 0 ? `${-a} antes de la Caída` : `Año ${a}`);

  U.codiceTab = 'eventos';
  U.codiceBusca = '';
  const TABS = { personas: 'Personas', lugares: 'Lugares', eventos: 'Eventos', historia: 'Historia', objetos: 'Objetos y leyendas' };
  act.peticion = (v) => U.resolver(A.historias.cumplir(U.estado, v));
  // La memoria larga: dinastías, guerras, ciudades, clanes, mazmorras y lo que tú has cambiado.
  function historia(s) {
    const huellas = (s.mundo.huellas || []).slice().reverse().map((h) => ficha(`Tu huella · ${J.textoFecha(h.dia)}`, h.texto));
    const casas = Object.entries(D.dinastias).map(([reino, [casa, reyes]]) => ficha(`${reino} · ${casa}`, `Quienes gobernaron antes. Hoy: ${A.guia.gobernante(s, reino)}.`, [],
      `<ol class="reyes">${reyes.map((x) => `<li><b>${esc(x.nombre)}</b> (${x.desde}–${x.hasta}). ${esc(x.hecho)}</li>`).join('')}</ol>`));
    const guerras = D.guerrasPasadas.map((g) => ficha(`${g.nombre} (${g.desde}–${g.hasta})`, `${g.bandos}. ${g.causa}`, [],
      `<ul>${g.batallas.map((b) => `<li>${esc(b)}</li>`).join('')}</ul><p class="resto">${esc(g.consecuencia)}</p>`));
    const ciudades = Object.entries(D.historiaCiudad).map(([c, t]) => ficha(c, t, [['lugares', c]]));
    const clanes = D.clanes.map((c) => { const h = D.historiaClan[c.id]; return h ? ficha(c.nombre, `Fundado ${h.anio < 0 ? `${-h.anio} antes de la Caída` : `en el año ${h.anio}`} por ${h.fundador}. ${h.hecho}`, c.ciudades.map((x) => ['lugares', x])) : ''; });
    const mazmorras = D.mazmorras.map((m) => ficha(m.nombre, D.historiaMazmorra[m.id] || m.texto, [['lugares', m.ciudad]]));
    const bloque = (titulo, fichas) => (fichas.length ? `<h3>${titulo}</h3>${fichas.join('')}` : '');
    return `${bloque('Lo que has cambiado', huellas)}${bloque('Dinastías', casas)}${bloque('Guerras antiguas', guerras)}${bloque('Las ciudades', ciudades)}${bloque('Los clanes', clanes)}${bloque('Bajo tierra', mazmorras)}`;
  }
  const enlace = (tab, texto) => `<button type="button" class="enlace" data-accion="codiceIr" data-valor="${tab}|${esc(texto)}">${esc(texto)}</button>`;
  // Cada ficha: título, un par de líneas y con qué se relaciona.
  const ficha = (titulo, texto, relacion = [], extra = '') => `<article class="ficha" data-ficha="${esc(llano(`${titulo} ${texto} ${relacion.map((r) => r[1]).join(' ')}`))}"><h4>${esc(titulo)}</h4><p>${esc(texto)}</p>${extra}
    ${relacion.length ? `<p class="relaciones">Relacionado con: ${relacion.map(([t, n]) => enlace(t, n)).join(' ')}</p>` : ''}</article>`;
  const oculta = (pista) => `<article class="ficha oculta" data-ficha="${esc(llano(pista))}"><h4>???</h4><p>${esc(pista)}</p></article>`;

  function personas(s) {
    const p = s.personaje;
    const yo = p && s.mundo.personas[p.personaId];
    const gente = Object.values(s.mundo.personas).filter((x) => x.jugador || (p && ((p.afinidad[x.id] || 0) > 0 || (yo && L.sonParientes(s, yo, x)) || x.realeza)))
      .sort((a, b) => Number(b.jugador) - Number(a.jugador) || ((p && p.afinidad[b.id]) || 0) - ((p && p.afinidad[a.id]) || 0)).slice(0, 80);
    const vivos = gente.map((x) => ficha(L.nombreCompleto(x),
      `${P.nombreRaza(x.razas)} · ${x.muerto ? `murió ${x.causa}` : `${L.edad(s, x)} años`}${x.titulo ? ` · ${x.titulo}` : ''}${x.jugador ? ' · una de tus vidas' : ''}`,
      [['lugares', x.ciudad], ...(x.pareja && s.mundo.personas[x.pareja] ? [['personas', L.nombreCompleto(s.mundo.personas[x.pareja])]] : []),
        ...x.padres.map((i) => s.mundo.personas[i]).filter(Boolean).map((q) => ['personas', L.nombreCompleto(q)])]));
    const figuras = H.de(s).filter((e) => H.conocido(s, e.id)).map((e) => ficha(e.figura, `Figura de ${e.era.toLowerCase()}.`, [['eventos', e.titulo], ['lugares', e.ciudad]]));
    return [...vivos, ...figuras].join('') || '<p class="tenue">Aún no conoces a nadie.</p>';
  }
  function lugares(s) {
    const c = s.mundo.codice.ciudades;
    return Object.entries(D.ciudades).map(([n, x]) => {
      if (!c[n]) return oculta(`Una ciudad de ${x.reino} que aún no has pisado.`);
      const sucesos = H.de(s).filter((e) => e.ciudad === n && H.conocido(s, e.id));
      const resto = H.restoEn(s, n);
      const visitar = s.personaje && s.personaje.ciudad === n && H.puedeVisitar(s) ? boton('ruina', '', 'Seguir el rastro del pasado (3 horas)', true, 'principal') : '';
      return ficha(n, `${x.reino}. ${x.texto} Especialidad: ${x.especialidad}.${resto && !H.conocido(s, resto.id) ? ' Algo antiguo sigue aquí.' : ''}`,
        sucesos.map((e) => ['eventos', e.titulo]), visitar);
    }).join('');
  }
  function eventos(s) {
    const antiguos = H.de(s).map((e) => (H.conocido(s, e.id)
      ? ficha(e.titulo, `${anio(e.anio)} · ${e.tipo}. ${e.texto}`, [['lugares', e.ciudad], ['personas', e.figura]],
        `${e.otra ? `<details><summary>Otra versión</summary><p>${esc(e.otra)}</p></details>` : ''}<p class="resto">Queda hoy: ${esc(e.resto.nombre)}.</p>`)
      : oculta(`${e.era}: algo que pasó en tierras de ${e.reino}. Se oye en tabernas y entre ruinas.`)));
    const pilares = D.historia.map(([a, t]) => ficha(anio(a), t));
    const hoy = s.mundo.cronica.slice(-15).reverse().map((c) => ficha(J.textoFecha(c.dia), c.texto));
    return `<h3>Prehistoria · ${Object.keys(s.mundo.codice.eventos).length} de ${H.de(s).length}</h3>${antiguos.join('')}
      <h3>Lo que todos saben</h3>${pilares.join('')}<h3>Lo último</h3>${hoy.join('') || '<p class="tenue">Todavía nada.</p>'}`;
  }
  // Colecciones con su porcentaje.
  function colecciones(s) {
    const c = s.mundo.codice;
    const antiguas = H.de(s).filter((e) => e.resto.tipo === 'reliquia');
    const fam = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'].map((r) => {
      const todas = Object.keys(D.enemigos).filter((id) => D.enemigos[id].rango === r && id !== 'rival' && !id.startsWith('maestro'));
      return [`Bestiario ${r}`, todas.filter((id) => c.bestias[id]).length, todas.length];
    }).filter((x) => x[2]);
    const filas = [...fam, ['Reliquias antiguas', antiguas.filter((e) => c.reliquias[e.id]).length, antiguas.length]];
    return `<h3>Colecciones</h3><div class="colecciones">${filas.map(([n, a, b]) => `<div><span>${n}</span>${U.barra('xp', a, b || 1, `${a} / ${b}`)}</div>`).join('')}</div>`;
  }
  const anterior = vistas.codice;
  vistas.codice = () => {
    const s = U.estado;
    let cuerpo;
    if (U.codiceTab === 'personas') cuerpo = personas(s);
    else if (U.codiceTab === 'lugares') cuerpo = lugares(s);
    else if (U.codiceTab === 'eventos') cuerpo = eventos(s);
    else if (U.codiceTab === 'historia') cuerpo = historia(s);
    else cuerpo = `${colecciones(s)}${anterior()}`;
    return `<section class="panel ancho"><div class="pestanas" role="tablist">${Object.entries(TABS).map(([v, n]) => `<button type="button" role="tab" aria-selected="${U.codiceTab === v}" class="chip${U.codiceTab === v ? ' activa' : ''}" data-accion="codiceTab" data-valor="${v}">${n}</button>`).join('')}</div>
      <input type="search" id="buscar-codice" placeholder="Buscar en esta pestaña…" aria-label="Buscar en el Códice" value="${esc(U.codiceBusca)}"><p class="tenue" id="nada-codice" hidden>Nada coincide con tu búsqueda.</p></section>
      <div class="ancho fichas" id="fichas">${cuerpo}</div>`;
  };
  U.filtrarCodice = function () {
    const caja = document.getElementById('fichas');
    if (!caja) return;
    const q = llano(U.codiceBusca);
    const fichas = [...caja.querySelectorAll('[data-ficha], .lista > div, .linea-tiempo > li')];
    fichas.forEach((f) => { f.hidden = Boolean(q) && !(f.dataset.ficha || llano(f.textContent)).includes(q); });
    caja.querySelectorAll(':scope > h3, :scope > .colecciones').forEach((h) => { h.hidden = Boolean(q); });
    document.getElementById('nada-codice').hidden = !q || fichas.some((f) => !f.hidden);
  };
  document.addEventListener('input', (ev) => {
    if (ev.target.id !== 'buscar-codice') return;
    U.codiceBusca = ev.target.value;
    U.filtrarCodice();
  });
  act.codiceTab = (v) => { U.codiceTab = v; U.codiceBusca = ''; };
  // Al entrar desde el menú se empieza sin filtro.
  const ir = act.ir;
  act.ir = (v, el) => { if (v === 'codice') U.codiceBusca = ''; return ir(v, el); };
  act.codiceIr = (v) => { const [tab, q] = v.split('|'); U.codiceTab = tab; U.codiceBusca = q; };

  // ───── La Crónica: el mundo entero o solo tu casa ─────
  U.cronicaDe = 'todo';
  const cronica = vistas.cronica;
  function saga(s) {
    const gente = Object.values(s.mundo.personas);
    const jugadas = gente.filter((x) => x.jugador);
    const casa = gente.filter((x) => x.jugador || jugadas.some((j) => L.sonParientes(s, j, x) || x.pareja === j.id));
    const nombres = [...new Set(casa.map((x) => L.nombreCompleto(x)))];
    const mias = s.mundo.cronica.filter((c) => nombres.some((n) => c.texto.includes(n)));
    const vidas = s.mundo.vidas.slice().reverse().map((v) => `<li><b>${esc(v.nombre)} ${esc(v.apellido || '')}</b> ${esc(v.epitafio || v.causa)}</li>`).join('');
    return `${panel('La saga de tu casa', mias.length ? `<ul class="diario cronica">${mias.slice().reverse().map((c) => `<li class="${esc(c.tipo)}"><time>${J.textoFecha(c.dia)}</time> ${esc(c.texto)}</li>`).join('')}</ul>` : '<p class="tenue">Tu casa aún no ha escrito nada.</p>', true)}
      ${vidas ? panel('Epitafios', `<ul class="diario">${vidas}</ul>`, true) : ''}`;
  }
  vistas.cronica = () => `<section class="panel ancho"><div class="pestanas">${[['todo', 'El mundo'], ['casa', 'Mi familia']].map(([v, n]) => `<button type="button" class="chip${U.cronicaDe === v ? ' activa' : ''}" aria-pressed="${U.cronicaDe === v}" data-accion="cronicaDe" data-valor="${v}">${n}</button>`).join('')}</div></section>${U.cronicaDe === 'casa' ? saga(U.estado) : cronica()}`;
  act.cronicaDe = (v) => { U.cronicaDe = v; };

  // En la taberna también se aprende historia.
  const taberna = A.extras.taberna;
  A.extras.taberna = function (s, rng = Math.random) {
    const r = taberna(s, rng);
    if (r === null || rng() >= 0.35) return r;
    const nuevos = H.de(s).filter((e) => !H.conocido(s, e.id));
    if (!nuevos.length) return r;
    const e = nuevos[Math.floor(rng() * nuevos.length)];
    H.descubrir(s, e);
    return `${r} Alguien recuerda además «${e.titulo}»: queda en el Códice.`;
  };

  // ───── Logros por familias ─────
  const logros = vistas.codice;
  vistas.codice = () => {
    let html = logros();
    if (U.codiceTab !== 'objetos' || U.seccion !== 'logros') return html;
    const s = U.estado;
    const grupos = Object.entries(D.familiasLogro).map(([id, nombre]) => {
      const l = D.logros.filter((x) => x.familia === id);
      const hechos = l.filter((x) => s.mundo.logros[x.id]).length;
      return `<h4>${nombre} · ${hechos} de ${l.length}</h4><div class="lista">${l.map((x) => U.linea(`${s.mundo.logros[x.id] ? '★' : '☆'} ${x.nombre}`, `${x.texto} Premio: ${P.dinero(x.premio)}.${s.mundo.logros[x.id] ? ` Conseguido por ${esc(s.mundo.logros[x.id].por)}.` : ''}`)).join('')}</div>`;
    }).join('');
    html = html.replace(/(<h3>Logros[^<]*<\/h3>)[\s\S]*?<\/section>/, (m, h) => `${h}${grupos}</section>`);
    return html;
  };
})();
