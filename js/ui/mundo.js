// Pantallas del mundo: ciudad, mapa, calendario, comercio, templos, mazmorras, arena, historias y Códice.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P, juego: J, mundo: W, sociedad: S, extras: X, legado: L, vistas } = { ...globalThis.A, vistas: globalThis.A.ui.vistas };
  const { esc, boton } = U;
  const act = U.acciones;
  const p = () => U.estado.personaje;

  // Fila de lista: título, detalle y botones.
  U.linea = (titulo, detalle, control = '') => `<div><span><strong>${titulo}</strong>${detalle ? `<small>${detalle}</small>` : ''}</span><span class="fila">${control}</span></div>`;
  U.panel = (titulo, cuerpo, ancho = false) => `<section class="panel${ancho ? ' ancho' : ''}"><h2>${titulo}</h2>${cuerpo}</section>`;
  U.lista = (filas, vacio = 'Nada por ahora.') => (filas.length ? `<div class="lista">${filas.join('')}</div>` : `<p class="tenue">${vacio}</p>`);
  const { linea, panel, lista } = U;

  // Aplica el resultado de cualquier acción del motor: pelea, mensaje o aviso.
  U.resolver = async function (r, exito) {
    if (r === null || r === false || r === undefined || r === 0) {
      U.avisar('Ahora no es posible. Revisa los requisitos, el dinero o tu vida.');
      U.fallo = true;
      return undefined;
    }
    await U.guardar();
    if (r.mision) {
      if (r.pelea) return U.mostrarPelea(r);
      if (r.notas) U.avisar(r.notas.join(' '));
      return undefined;
    }
    if (typeof r === 'string') U.avisar(r);
    else if (r.texto) U.avisar(r.texto);
    else if (exito) U.avisar(exito);
    return undefined;
  };

  act.taberna = () => U.resolver(X.taberna(U.estado));
  act.pasar = async (v) => {
    const n = W.pasarDias(U.estado, Number(v));
    await U.guardar();
    U.avisar(U.estado.personaje ? `Pasan ${n} días.` : 'Tu vida termina mientras duermes.');
    if (!U.estado.personaje) U.vista = 'cronica';
  };

  act.destino = (v) => { U.destino = v; window.scrollTo(0, 0); };
  act.viajar = (v) => { U.destino = null; return U.resolver(W.viajar(U.estado, v)); };

  // ───── Comercio ─────
  vistas.comercio = () => {
    const s = U.estado;
    const per = p();
    const filas = Object.entries(D.mercancias).filter(([, g]) => !g.soloMercader || per.oficios.includes('Mercader')).map(([id, g]) => {
      const pr = W.precios(s, id);
      const n = per.carga[id] || 0;
      return linea(`${g.nombre}${n ? ` ×${n}` : ''}`, `Compras a ${P.dinero(pr.compra)} · Vendes a ${P.dinero(pr.venta)}${n && per.costes ? ` · Pagaste ${P.dinero(per.costes[id])}` : ''}`,
        `${boton('mercar', `${id}|1`, 'Comprar 1', per.cobre >= pr.compra)}${boton('mercar', `${id}|99`, 'Llenar', per.cobre >= pr.compra)}${boton('mercar', `${id}|-99`, 'Vender todo', n > 0)}`);
    });
    return panel(`Comercio · carga ${W.cargaActual(per)} / ${W.capacidad(per)}`, `<p class="tenue">Compra donde abunda y vende donde falta. Los precios cambian cada diez días y con guerras y plagas.${per.oficios.includes('Mercader') ? ' Como mercader obtienes mejor margen.' : ''}</p>${lista(filas)}`, true);
  };
  act.mercar = async (v) => {
    const [id, n] = v.split('|');
    const hecho = W.comerciar(U.estado, id, Number(n));
    if (!hecho) U.avisar('No te alcanza el dinero o la carga.');
    else await U.guardar();
  };

  // ───── Templos ─────
  vistas.templo = () => {
    const s = U.estado;
    const per = p();
    const textoPrueba = (d) => {
      const r = S.progresoPrueba(s, d);
      const que = { fama: 'Fama en un reino', victorias: 'Victorias', ciudades: 'Ciudades visitadas', mazmorras: 'Mazmorras vaciadas', entrega: r.objeto ? `Entregar ${D.objetos[r.objeto].nombre.toLowerCase()}` : '' }[r.tipo];
      return `${que}: ${r.actual} / ${r.meta}`;
    };
    const mayores = D.diosesMayores.map((d) => {
      const tiene = per.bendiciones.includes(d.id);
      const paso = (per.devocion[d.id] || { paso: 0 }).paso;
      const aqui = per.ciudad === d.templo;
      const etiqueta = ['Rezar', `Ofrendar ${P.dinero(d.ofrenda)}`, 'Superar la prueba'][paso];
      const puede = aqui && (paso === 0 || (paso === 1 && per.cobre >= d.ofrenda) || (paso === 2 && S.progresoPrueba(s, d).lista));
      return `<article class="cartel${tiene ? ' unica' : ''}"><header>${A.arte.escudo(A.arte.dioses[d.id], { tam: 38, titulo: d.nombre })}<h3>${d.nombre}</h3></header><p>${d.dominio}. ${d.texto}</p>
        <p class="datos">Templo en ${d.templo}<br>${tiene ? 'Bendición activa' : paso === 2 ? textoPrueba(d) : 'Peregrinar, ofrendar y superar una prueba'}</p>
        ${tiene ? boton('renunciar', d.id, 'Renunciar') : boton('devocion', d.id, aqui ? etiqueta : 'Debes ir al templo', puede, 'principal')}</article>`;
    }).join('');
    return `${panel(`Dioses mayores · ${per.bendiciones.length} de 3 bendiciones`, `${per.maldicion > 0 ? `<p class="alerta">Cargas con un desfavor durante ${Math.ceil(per.maldicion)} días.</p>` : ''}${per.bendiciones.includes('devorador') ? `<p class="alerta">Cordura: ${Math.ceil(per.cordura)} / 100. Si llega a cero, pierdes este personaje. Rezar a un protector local la recupera.</p>` : ''}<div class="tablon">${mayores}</div>`, true)}
    ${panel('Dioses menores', lista(D.diosesMenores.map((d) => linea(d.nombre, `${d.texto} Altar en ${d.templo}.`,
      per.menores.includes(d.id) ? '<small>Contigo</small>' : boton('ofrendaMenor', d.id, P.dinero(d.ofrenda), per.ciudad === d.templo && per.cobre >= d.ofrenda, '', per.ciudad !== d.templo ? `Su altar está en ${d.templo}` : 'No te alcanza')))))}
    ${panel('Otras creencias', lista([
      linea(`Protector de ${esc(per.ciudad)}`, per.protector ? `Te protege ${per.protector.dias} días más.` : 'Suerte durante diez días y algo de cordura.', boton('protector', '', '40 cobres', per.cobre >= 40)),
      ...D.creencias.map((c) => linea(c.nombre, c.texto, per.creencia === c.id ? '<small>Tu fe</small>' : boton('creencia', c.id, per.creencia ? 'Convertirte' : 'Abrazar'))),
    ]))}`;
  };
  act.devocion = (v) => U.resolver(S.devocion(U.estado, v));
  act.renunciar = async (v) => ((await U.confirmar('Renunciar a un dios', 'Caerá sobre ti un desfavor de 60 días.', 'Renunciar')) ? U.resolver(S.renunciar(U.estado, v)) : undefined);
  act.ofrendaMenor = (v) => U.resolver(S.ofrendaMenor(U.estado, v), 'Ofrenda aceptada.');
  act.protector = () => U.resolver(S.protectorLocal(U.estado), 'Dejas tu ofrenda.');
  act.creencia = (v) => U.resolver(S.abrazar(U.estado, v), 'Has cambiado de fe.');

  // ───── Mazmorras ─────
  vistas.mazmorras = () => {
    const s = U.estado;
    const per = p();
    const m = per.expedicion && D.mazmorras.find((x) => x.id === per.expedicion.id);
    if (m) {
      const final = per.expedicion.piso >= m.salas.length;
      const grupo = final ? [m.jefe] : m.salas[per.expedicion.piso];
      return panel(m.nombre, `<p>${m.texto}</p><p><strong>${final ? 'Sala final' : `Piso ${per.expedicion.piso + 1} de ${m.salas.length}`}</strong>: te esperan ${grupo.map((e) => D.enemigos[e].nombre).join(', ')}.</p>
        <p class="tenue">La vida y el maná no se recuperan entre pisos. Puedes usar pociones desde el inventario.</p>
        ${W.restos(s, m, per.expedicion.piso) === 1 ? '' : `<p class="alerta">${W.restos(s, m, per.expedicion.piso) ? 'Este piso ya fue saqueado: solo quedan restos.' : 'Piso saqueado hace menos de un mes: aquí no queda oro.'}</p>`}
        <div class="fila">${boton('bajar', '', final ? 'Entrar en la sala final' : 'Bajar', true, 'principal')}${boton('salir', '', 'Salir de la mazmorra')}</div>`, true);
    }
    return panel('Mazmorras de Aldorath', `<div class="tablon">${D.mazmorras.map((m) => {
      const aqui = m.ciudad === per.ciudad;
      const tesoro = s.mundo.jefesMuertos[`mazmorra:${m.id}`];
      return `<article class="cartel"><header><span class="sello">${m.rango}</span><h3>${m.nombre}</h3></header><p>${m.texto}</p>
        <p class="datos">${m.ciudad} · ${m.salas.length} pisos y sala final<br>${tesoro ? `Tesoro tomado por ${esc(tesoro.por)}` : `Tesoro: ${D.objetos[m.premio].nombre}`}${(s.mundo.saqueo[m.id] || []).some((d) => s.mundo.dia - d < W.ENFRIAMIENTO) ? '<br>Saqueada hace poco' : ''}</p>
        ${boton('entrar', m.id, aqui ? 'Entrar' : 'Lejos de aquí', aqui, 'principal')}</article>`;
    }).join('')}</div><p class="tenue">Requisito para entrar: tu rango puede ser, como mucho, uno inferior al de la mazmorra.</p>`, true);
  };
  act.entrar = (v) => U.resolver(W.entrar(U.estado, v));
  act.salir = () => U.resolver(W.salir(U.estado), 'Sales con lo que llevas.');
  act.bajar = () => U.resolver(W.bajar(U.estado));

  // ───── Arena, torneos, jefes de mundo y guerra ─────
  vistas.arena = () => {
    const s = U.estado;
    const per = p();
    const capital = D.capitales.includes(per.ciudad);
    const jefes = D.jefesMundo.map((j) => {
      const muerto = s.mundo.jefesMuertos[j.id];
      const presente = W.jefesPresentes(s).some((x) => x.id === j.id);
      return linea(j.nombre, muerto ? `Abatido por ${esc(muerto.por)}` : `${j.ciudad} · cada año del día ${j.dia} al ${j.dia + j.dura - 1} · hoy es el ${W.diaDelAnio(s.mundo.dia)}`,
        muerto ? '' : boton('jefeMundo', j.id, presente ? (per.ciudad === j.ciudad ? 'Ir a la cacería' : 'Está lejos') : 'Aún no', presente && per.ciudad === j.ciudad, 'principal'));
    });
    return `${panel('Arena', `<p class="tenue">Los duelos no son a muerte. Solo en las capitales.</p>${lista([
      linea('Duelo', `Victorias: ${per.arena.victorias}`, boton('duelo', '', 'Pelear', capital && per.pv >= P.pvMax(per) * 0.3 && W.puedeDuelo(s), '', !capital ? 'Solo en capitales' : !W.puedeDuelo(s) ? 'Ya peleaste hoy aquí' : 'Estás demasiado herido')),
      linea('Torneo semanal', `Cada 7 días (hoy es el día ${s.mundo.dia}). Tres rondas. Ganados: ${per.arena.torneos}`, boton('torneo', '', 'Inscribirse', W.hayTorneo(s) && per.pv >= P.pvMax(per) * 0.5, '', !capital ? 'Solo en capitales' : !W.hayTorneo(s) ? 'Hoy no hay torneo' : 'Pide media vida')),
    ])}`)}
    ${panel('Guerra', lista(s.mundo.guerras.map((g, i) => ({ g, i })).filter(({ g }) => W.guerrasAqui(s).includes(g)).map(({ g, i }) => linea(`${g.a} contra ${g.b}`, `Combatirás por ${D.ciudades[per.ciudad].reino}.`, boton('guerra', i, 'Ir al frente'))), 'Aquí no hay guerra.'))}
    ${panel('Jefes de mundo', `<p class="tenue">Otros tres cazadores pelean a tu lado, pero la muerte es real.</p>${lista(jefes)}`, true)}`;
  };
  act.duelo = () => U.resolver(W.arena(U.estado));
  act.torneo = () => U.resolver(W.torneo(U.estado));
  act.guerra = (v) => U.resolver(W.combatirGuerra(U.estado, Number(v)));
  act.jefeMundo = async (v) => ((await U.confirmar('Cacería de un coloso', 'Es la pelea más peligrosa que existe y la muerte es real.', 'Ir')) ? U.resolver(W.cazarJefe(U.estado, v)) : undefined);

  // ───── Historias ─────
  vistas.historias = () => {
    const s = U.estado;
    const per = p();
    const abiertas = X.historias(s).map((a) => {
      const i = per.arcos[a.id] || 0;
      const paso = a.pasos[i];
      let control = '';
      let texto = '';
      if (paso) {
        const aqui = paso.ciudad === per.ciudad;
        const pide = paso.pide ? ` Pide: ${Object.entries(paso.pide).map(([id, n]) => `${D.objetos[id].nombre.toLowerCase()} ${per.mochila[id] || 0}/${n}`).join(', ')}.` : '';
        const enemigos = paso.enemigos ? ` Combate: ${paso.enemigos.map((e) => D.enemigos[e].nombre).join(', ')}.` : '';
        texto = `${i ? paso.texto : a.pasos[0].texto} (${paso.ciudad}).${pide}${enemigos}`;
        control = boton('historia', a.id, aqui ? 'Seguir' : `Viaja a ${paso.ciudad}`, aqui, 'principal');
      } else {
        const ultima = a.pasos[a.pasos.length - 1].ciudad;
        texto = `Toca decidir (en ${ultima}).`;
        control = a.finales.map((f, n) => boton('decidir', `${a.id}|${n}`, f.texto, per.ciudad === ultima)).join('');
      }
      return `<article class="cartel"><header><span class="sello">${a.rango}</span><h3>${a.titulo}</h3></header><p class="datos">${a.tipo} · paso ${Math.min(i + 1, a.pasos.length)} de ${a.pasos.length}</p><p>${texto}</p><div class="fila">${control}</div></article>`;
    }).join('');
    const cerradas = Object.entries(s.mundo.arcos).map(([id, r]) => {
      const a = D.arcos.find((x) => x.id === id);
      return linea(a.titulo, `${a.finales[r.opcion].resultado} (${esc(r.por)}, día ${r.dia})`);
    });
    return `${panel('Historias', abiertas ? `<div class="tablon">${abiertas}</div>` : '<p class="tenue">Aquí no empieza ninguna historia para tu rango. Viaja o escucha rumores en la taberna.</p>', true)}
    ${panel(`Cerradas · ${cerradas.length} de ${D.arcos.length}`, lista(cerradas, 'Ninguna todavía.'), true)}`;
  };
  act.historia = (v) => U.resolver(X.avanzarHistoria(U.estado, v));
  act.decidir = (v) => {
    const [id, n] = v.split('|');
    return U.resolver(X.decidir(U.estado, id, Number(n)));
  };

  // ───── Códice y logros ─────
  U.seccion = 'bestias';
  vistas.codice = () => {
    const s = U.estado;
    const c = s.mundo.codice;
    const sec = A.codex.secciones(s);
    const nombres = { historia: 'Historia', reinos: 'Reinos', gente: 'Gente', ciudades: 'Lugares', bestias: 'Bestias', objetos: 'Objetos', leyendas: 'Leyendas', dioses: 'Dioses y clanes', logros: 'Logros', arbol: 'Árbol familiar' };
    let cuerpo = '';
    if (U.seccion === 'historia') cuerpo = `<ol class="linea-tiempo">${D.historia.map(([a, t]) => `<li><b>${a < 0 ? `${-a} antes de la Caída` : `Año ${a}`}</b>${t}</li>`).join('')}</ol>`;
    if (U.seccion === 'reinos') cuerpo = lista(Object.entries(D.reinosInfo).filter(([n]) => Object.keys(c.ciudades).some((x) => D.ciudades[x] && D.ciudades[x].reino === n)).map(([n, r]) => linea(`<span class="con-icono">${A.arte.escudo(A.arte.reinos[n], { tam: 30 })}${n}</span>`, `${r.continente} · ${A.guia.gobernante(s, n)}. ${r.texto}`)), 'Aún no conoces ningún reino.');
    if (U.seccion === 'gente') cuerpo = lista(Object.keys(p().afinidad).map((id) => s.mundo.personas[id]).filter(Boolean).map((x) => linea(`<span class="con-icono">${A.arte.escudo(A.arte.persona(x), { tam: 28 })}${esc(A.legado.nombreCompleto(x))}</span>`, `${x.titulo ? `${x.titulo}. ` : ''}${x.muerto ? `Falleció ${esc(x.causa)}` : `${A.legado.edad(s, x)} años, en ${esc(x.ciudad)}`} · afinidad ${p().afinidad[x.id]}`)), 'Todavía no conoces a nadie.');
    if (U.seccion === 'ciudades') cuerpo = lista(Object.keys(c.ciudades).map((n) => linea(esc(n), `${D.ciudades[n].reino}. ${D.ciudades[n].texto} Especialidad: ${D.ciudades[n].especialidad}.`)));
    if (U.seccion === 'bestias') cuerpo = lista(Object.entries(c.bestias).filter(([id]) => D.enemigos[id] && id !== 'rival' && !id.startsWith('maestro')).map(([id, n]) => {
      const e = D.enemigos[id];
      return linea(e.nombre, `${e.region || 'Aldorath'} · Debilidad: ${(e.debilidad || 'desconocida').toLowerCase()}${e.domable ? ' · Domable' : ''} · Suelta: ${e.botin.map((b) => D.objetos[b[0]].nombre.toLowerCase()).join(', ') || 'nada'} · Abatidas: ${n}`);
    }), 'Aún no has derrotado a ninguna bestia.');
    if (U.seccion === 'objetos') cuerpo = lista(Object.keys(c.objetos).filter((id) => D.objetos[id]).map((id) => {
      const o = D.objetos[id];
      return linea(`${o.nombre} ${U.rareza(o.rareza)}`, o.historia || U.describir(o) || o.clase);
    }));
    if (U.seccion === 'leyendas') cuerpo = lista(D.leyendas.map((l, i) => (c.leyendas[i] ? linea(l[0], l[1]) : linea('Leyenda sin descubrir', 'Pregunta en las tabernas.'))));
    if (U.seccion === 'dioses') {
      cuerpo = lista([
        ...D.diosesMayores.filter((d) => c.ciudades[d.templo]).map((d) => linea(d.nombre, `${d.dominio}. ${d.texto}`)),
        ...D.clanes.filter((k) => k.ciudades.some((x) => c.ciudades[x])).map((k) => linea(k.nombre, `${k.ciudades.join(', ')}. «${k.filosofia}»`)),
      ]);
    }
    if (U.seccion === 'logros') cuerpo = lista(D.logros.map((l) => linea(`${s.mundo.logros[l.id] ? '★' : '☆'} ${l.nombre}`, `${l.texto}${s.mundo.logros[l.id] ? ` Conseguido por ${esc(s.mundo.logros[l.id].por)}, día ${s.mundo.logros[l.id].dia}.` : ''}`)));
    if (U.seccion === 'arbol') cuerpo = U.arbol(s);
    const conteo = sec[U.seccion] ? ` · ${sec[U.seccion][0]} de ${sec[U.seccion][1]}` : '';
    return panel(`El Códice · ${A.codex.total(s).porcentaje} % descubierto`, `<div class="fila">${Object.entries(nombres).map(([id, t]) =>
      `<button type="button" class="chip${U.seccion === id ? ' activa' : ''}" data-accion="seccion" data-valor="${id}">${t}</button>`).join('')}</div><h3>${nombres[U.seccion]}${conteo}</h3>${cuerpo}`, true);
  };
  act.seccion = (v) => { U.seccion = v; };

  // ───── Gremio: repetir y guerra ─────
  act.repetir = async (v) => {
    const r = W.repetir(U.estado, v, 5);
    await U.guardar();
    if (r.informe) return U.mostrarPelea(r.informe);
    U.avisar(`${r.hechas} misiones cumplidas: ${P.dinero(r.paga)}. ${r.motivo}`);
    return undefined;
  };
})();
