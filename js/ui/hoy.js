// La primera pantalla: lo de hoy de un vistazo, cinco destinos abajo y Dormir siempre a un toque.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P, juego: J, tiempo: T, mundo: W, legado: L, vida: V, arte: R, habito: H, guia: G, guardado: S } = A;
  const { esc, boton, panel, linea, lista, vistas } = U;
  const act = U.acciones;
  const p = () => U.estado.personaje;
  const ico = R.icono;

  // ───── Navegación: cuatro destinos y Dormir ─────
  const DESTINOS = [
    ['Inicio', 'ciudad', ['ciudad', 'gente', 'cartas', 'mercado', 'comercio', 'templo', 'familia', 'casa', 'clan', 'corte', 'reino', 'historias', 'codice', 'cronica', 'calendario', 'partida']],
    ['Mapa', 'mundo', ['mapa', 'recolectar', 'mazmorras', 'arena']],
    ['Gremio', 'pergamino', ['gremio', 'maestros', 'tecnicas']],
    ['Bolsa', 'mochila', ['inventario', 'taller', 'ficha']],
  ];
  const marca = (id) => (id === 'cartas' && p().cartas.length ? `<span class="contador">${p().cartas.length}</span>` : id === 'ficha' && p().puntosLibres ? `<span class="contador">${p().puntosLibres}</span>` : '');
  const entrada = (id) => `<button type="button" data-accion="ir" data-valor="${id}" ${U.vista === id ? 'aria-current="page"' : ''}>${ico(U.paginas[id][1])}<span>${U.paginas[id][0]}</span>${marca(id)}</button>`;
  function dormir(clase) {
    const per = p();
    const posada = Math.round(J.COSTO_POSADA * P.rasgos(per.razas).precio);
    const donde = L.tieneCasaAqui(per) ? 'en casa' : per.cobre >= posada ? 'en la posada' : 'en la calle';
    return `<button type="button" class="${clase}" data-accion="dormirYa" title="Dormir ${donde} hasta las 7:00">${ico('luna')}<span>Dormir<small>${donde === 'en la posada' ? P.dinero(posada) : 'gratis'}</small></span></button>`;
  }
  U.barraRapida = () => '';
  U.menuMovil = function () {
    const actual = DESTINOS.find(([, , ids]) => ids.includes(U.vista)) || DESTINOS[0];
    return {
      sub: `<nav class="submenu" aria-label="${actual[0]}">${actual[2].map(entrada).join('')}</nav>`,
      barra: `<nav class="barra-movil" aria-label="Secciones">${DESTINOS.map((g) => `<button type="button" data-accion="ir" data-valor="${g[2][0]}" ${g === actual ? 'aria-current="true"' : ''}>${ico(g[1])}${g[0]}${g[0] === 'Inicio' && p().cartas.length ? '<span class="punto"></span>' : ''}</button>`).join('')}${dormir('dormir-barra')}</nav>`,
    };
  };
  // En escritorio: Dormir arriba del menú y solo abierto el grupo en el que estás.
  U.menuAbierto = {};
  U.menuLateral = () => '<nav class="menu" hidden></nav>';
  U.menuAgrupado = () => `<nav class="menu" aria-label="Menú principal"><div class="marca">${R.logo(44)}<strong>ALDORATH</strong></div>
    <div class="menu-dormir">${dormir('principal')}</div>
    ${U.menu.map(([grupo, icono, ids]) => {
    const actual = ids.includes(U.vista);
    const abierto = actual || U.menuAbierto[grupo];
    return `<details data-grupo="${grupo}" ${abierto ? 'open' : ''}><summary>${ico(icono)}${grupo}${!abierto && ids.some(marca) ? '<span class="punto"></span>' : ''}</summary>${ids.map(entrada).join('')}</details>`;
  }).join('')}</nav>`;
  document.addEventListener('toggle', (ev) => { const g = ev.target.dataset && ev.target.dataset.grupo; if (g) U.menuAbierto[g] = ev.target.open; }, true);

  // ───── El tablero de hoy ─────
  const diaSemana = (s) => (s.mundo.dia - 1) % 7;
  function tablero() {
    const s = U.estado;
    const per = p();
    const gente = V.aqui(s);
    const fuera = gente.filter((x) => V.lugar(s, x) !== 'casa');
    const enPlaza = fuera.filter((x) => V.lugar(s, x) === 'plaza').length;
    const cita = V.cita(per.ciudad);
    const citaTexto = cita.dia === diaSemana(s) ? `Hoy, ${cita.nombre.toLowerCase()} (${cita.desde}:00)` : `${cita.nombre}: cada ${D.diasSemana[cita.dia]}`;
    const mercado = T.abierto(s, 'mercado') ? 'el mercado está abierto' : `el mercado abre a las ${(D.horarios.mercado || [8])[0]}:00`;
    const orden = (id) => D.rangos.findIndex((r) => r.id === id);
    const contrato = J.misionesVisibles(s).slice().sort((a, b) => orden(b.rango) - orden(a.rango))[0];
    const x = per.pareja && s.mundo.personas[per.pareja];
    const hijos = L.hijos(s, per.personaId).filter((h) => !h.muerto);
    const familia = [x ? `${per.casado ? 'Casado con' : 'Con'} ${esc(x.nombre)}` : 'Sin pareja', hijos.length ? `${hijos.length} ${hijos.length === 1 ? 'descendiente' : 'descendientes'}` : '', per.companeros.length ? `${per.companeros.length} a tu lado` : ''].filter(Boolean).join(' · ');
    const fila = (icono, titulo, texto, vista) => `<button type="button" class="fila-hoy" data-accion="ir" data-valor="${vista}">${ico(icono)}<span><strong>${titulo}</strong><small>${texto}</small></span></button>`;
    const h = s.mundo.habito;
    const encargos = H.encargos(s).map((e) => `<li class="${e.cobrado ? 'hecho' : ''}"><span><strong>${e.texto}</strong><small>${e.cobrado ? 'Cobrado' : `${e.hecho} de ${e.meta} · ${P.dinero(e.premio)}`}</small></span>
      ${e.listo ? boton('cobrar', e.i, 'Cobrar', true, 'principal') : e.cobrado ? '<span aria-hidden="true">✓</span>' : boton('ir', e.vista, 'Ir')}</li>`).join('');
    const pasos = H.pasos(s).map((q) => `<button type="button" class="paso-siguiente" data-accion="ir" data-valor="${q.vista}"><span>${esc(q.texto)}</span>${U.barra('xp', Math.round(q.avance * 100), 100, '')}</button>`).join('');
    const hoy = `<section class="panel ancho tablero vista-cielo"><h2>${esc(per.ciudad)} · Día ${s.mundo.dia} · ${T.momento(s.mundo.hora)}</h2>
      <div class="rejilla-hoy">
        ${fila('gente', `En la plaza: ${enPlaza} · fuera de casa: ${fuera.length}`, `${citaTexto}; ${mercado}.`, 'gente')}
        ${contrato ? fila('pergamino', `Encargo del gremio: ${contrato.nombre}`, `Rango ${contrato.rango} · ${P.dinero(J.pagaMision(per, contrato))}`, 'gremio') : fila('pergamino', 'El gremio', 'Sin contratos aquí', 'gremio')}
        ${fila('balanza', 'Tu negocio', per.resumenComercio ? esc(per.resumenComercio.split('Resultado:')[1] ? `Última ruta:${per.resumenComercio.split('Resultado:')[1]}` : per.resumenComercio) : `Carga ${W.cargaActual(per)} de ${W.capacidad(per)}`, 'comercio')}
        ${fila('corazon', 'Tu familia', familia, 'familia')}
      </div></section>
      <section class="panel ancho siguiente"><h2>Tu siguiente paso</h2><div class="pasos-siguientes">${pasos}</div></section>`;
    const listaEncargos = `<section class="panel ancho"><h2>Encargos de hoy</h2><ul class="encargos">${encargos || '<li><span>Vuelve mañana.</span></li>'}</ul>
        ${h ? `<p class="tenue">Racha: ${h.racha} ${h.racha === 1 ? 'día' : 'días'}${h.congelado ? ' (congelada una vez)' : ''}. El séptimo vale triple.</p>` : ''}
        ${s.mundo.retoSemanal ? `<p class="alerta">${s.mundo.retoSemanal.texto}</p>` : ''}</section>`;
    return { hoy, encargos: listaEncargos };
  }
  const ciudad = vistas.ciudad;
  const PESTANAS = { hoy: 'Hoy', encargos: 'Encargos', lugares: 'Lugares', gente: 'Vecinos', descanso: 'Descanso', diario: 'Diario' };
  U.pestana = 'hoy';
  act.pestana = (v) => { U.pestana = v; };
  // A qué pestaña pertenece cada bloque de la plaza.
  function destino(titulo) {
    if (/^Hoy en la plaza/.test(titulo)) return 'gente';
    if (/^(Descanso|Trabajos)/.test(titulo)) return 'descanso';
    if (/^(Tu diario|Lo que se cuenta|Noticias)/.test(titulo)) return 'diario';
    if (/^(Primeros pasos|Tu primer día)/.test(titulo)) return 'encargos';
    return 'lugares';
  }
  function repartir(html) {
    const caja = document.createElement('template');
    caja.innerHTML = html;
    const grupos = {};
    [...caja.content.querySelectorAll('section.panel, details.panel')].filter((e) => !(e.parentElement && e.parentElement.closest('section.panel, details.panel'))).forEach((e) => {
      const t = e.querySelector('h2, summary');
      const d = destino(t ? t.textContent.trim() : '');
      if (e.tagName === 'DETAILS') e.open = true;
      grupos[d] = (grupos[d] || '') + e.outerHTML;
    });
    return grupos;
  }
  vistas.ciudad = () => {
    if (G.activo(p())) return ciudad();
    const grupos = repartir(ciudad());
    const t = tablero();
    grupos.hoy = t.hoy;
    grupos.encargos = `${t.encargos}${grupos.encargos || ''}`;
    if (!grupos[U.pestana]) U.pestana = 'hoy';
    const porCobrar = H.encargos(U.estado).filter((e) => e.listo).length;
    return `<div class="ancho pestanas plaza-pestanas" role="tablist">${Object.entries(PESTANAS).filter(([k]) => grupos[k]).map(([k, n]) => `<button type="button" role="tab" aria-selected="${U.pestana === k}" class="chip${U.pestana === k ? ' activa' : ''}" data-accion="pestana" data-valor="${k}">${n}${k === 'encargos' && porCobrar ? `<span class="contador">${porCobrar}</span>` : ''}</button>`).join('')}</div>${grupos[U.pestana]}`;
  };
  // Los consejos que faltaban.
  Object.assign(U.consejos, {
    cartas: 'Las cartas caducan: responder a tiempo mantiene vivas las amistades.', corte: 'La corte se abre con estatus: sirve a la corona para subir.', reino: 'Un reino necesita tesoro, ejército y lealtad; los tres se vigilan cada día.',
    historias: 'Cada historia acaba en una decisión que deja huella en el mundo.', calendario: 'Festivales, jefes y citas de la ciudad tienen día fijo.', codice: 'El Códice se llena jugando: viaja, escucha y visita ruinas.',
    cronica: 'Aquí queda lo que pasa; la pestaña «Mi familia» cuenta solo lo tuyo.', partida: 'Tienes cinco ranuras. Exporta una copia de las partidas que te importen.',
  });
  act.cobrar = async (v) => {
    const r = H.cobrar(U.estado, Number(v));
    if (!r) return;
    U.avisar(r);
    U.fx.confeti(innerWidth / 2, innerHeight / 2, 24);
    await U.guardar();
  };
  act.ruina = () => U.resolver(A.prehistoria.visitar(U.estado));

  // El día real se revisa antes de dibujar.
  const guardar = U.guardar;
  U.guardar = async function () {
    const regalo = U.estado.personaje && !G.activo(U.estado.personaje) ? H.hoy(U.estado) : null;
    U.estado.mundo.vidas.forEach((v) => S.recordar(v));
    await guardar();
    if (regalo) U.avisar(`Día ${regalo.racha} de racha: ${P.dinero(regalo.cobre)}${regalo.pocion ? ' y una poción mayor' : ''}.`);
  };

  // ───── Al volver, una pequeña historia ─────
  U.bienvenida = async function (a) {
    const items = [
      a.negocio ? `Tu casa y tu oficio vendieron por ${P.dinero(a.negocio)}.` : '',
      Object.keys(a.recogido || {}).length ? `Se juntó en tu mochila: ${A.oficios.lista(a.recogido)}.` : '',
      ...(a.novedades || []),
    ].filter(Boolean);
    await U.dialogo(`<h2>Mientras dormías…</h2><p>Pasaron ${a.dias} ${a.dias === 1 ? 'día' : 'días'} en Aldorath. Nadie peleó en tu nombre.</p>
      ${items.length ? `<ul class="diario">${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p>Todo sigue más o menos donde lo dejaste.</p>'}`, [['', 'Volver a la vida', 'principal']]);
  };

  // ───── Salón de la fama: tus propias partidas, fuera de las ranuras ─────
  function salon() {
    const v = S.datos.salon;
    if (!v.length) return '<p class="tenue">Cuando una vida termine, quedará aquí aunque borres su partida.</p>';
    const mejor = (clave) => [...v].sort((a, b) => (b[clave] || 0) - (a[clave] || 0))[0];
    const fila = (titulo, x, dato) => linea(titulo, `${esc(x.nombre)} ${esc(x.apellido || '')} · ${dato}${x.epitafio ? ` · ${esc(x.epitafio)}` : ''}`);
    const alto = mejor('nivel');
    const viejo = mejor('edad');
    const rico = mejor('cobre');
    const peleas = mejor('victorias');
    return lista([
      fila('Quien llegó más alto', alto, `nivel ${Number(alto.nivel)}`), fila('Quien vivió más', viejo, `${Number(viejo.edad || 0)} años`),
      fila('Quien murió más rico', rico, P.dinero(Number(rico.cobre || 0))), fila('Quien más peleó', peleas, `${Number(peleas.victorias)} victorias`),
    ]);
  }
  const partida = vistas.partida;
  vistas.partida = () => `${partida()}${panel('Salón de la fama', salon(), true)}`;
})();
