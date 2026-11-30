// Las escenas principales: plaza, gremio, gente, cartas, ficha, calendario, mapa, familia, Crónica y partida.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P, juego: J, tiempo: T, mundo: W, legado: L, vida: V, arte: R, sociedad: S } = A;
  const { esc, boton, linea, panel, lista, vistas } = U;
  const act = U.acciones;
  const ico = R.icono;
  const p = () => U.estado.personaje;
  const nombre = (x) => esc(L.nombreCompleto(x));
  const blasonDe = (x, tam = 34) => R.escudo(R.persona(x), { tam, titulo: `${/^de /.test(x.apellido || '') ? 'Armas' : 'Armas de'} ${x.apellido || x.nombre}` });
  const oficio = (s, x) => (L.edad(s, x) < L.MAYORIA ? 'Aún en la niñez' : D.clases[x.clase].nombre);
  const rasgo = (s, x) => `${P.nombreRaza(x.razas)} · ${L.edad(s, x) < L.MAYORIA ? oficio(s, x) : `${oficio(s, x)} nivel ${x.nivel}`} · ${L.edad(s, x)} años`;
  const vinculo = (s, x) => {
    const r = V.relacion(s, x);
    return `<span class="vinculo ${r}">${V.nombreRelacion[r]}</span>`;
  };

  // ───── Plaza ─────
  vistas.ciudad = () => {
    const s = U.estado;
    const per = p();
    const c = D.ciudades[per.ciudad];
    const reino = D.reinosInfo[c.reino];
    const clima = D.climas[T.clima(s, per.ciudad)];
    const avisos = [
      W.festivalHoy(s.mundo.dia) && `Hoy es la ${W.festivalHoy(s.mundo.dia).nombre}.`,
      s.mundo.plagas[per.ciudad] && 'Una plaga encarece el mercado.',
      ...W.guerrasAqui(s).map((g) => `${g.a} y ${g.b} están en guerra.`),
      ...W.jefesPresentes(s).filter((j) => j.ciudad === per.ciudad).map((j) => `¡${j.nombre} está aquí! Búscalo en Arena y guerra.`),
      per.pv < P.pvMax(per) * 0.5 && 'Te queda poca vida. Descansa antes de pelear.',
      per.fatiga >= 70 && `${T.estado(per)}: peleas peor hasta que duermas.`,
      per.arma.durabilidad < 10 && `Tu arma está a punto de romperse (${per.arma.durabilidad}). Repárala en el mercado.`,
      per.cartas.length && `Tienes ${per.cartas.length} ${per.cartas.length === 1 ? 'carta' : 'cartas'} sin responder.`,
    ].filter(Boolean);
    const lugares = [
      ['gremio', 'Gremio'], ['gente', 'La gente'], ['mercado', 'Mercado'], ['comercio', 'Comercio'], ['templo', 'Templos'], ['taller', 'Talleres'],
      D.capitales.includes(per.ciudad) && ['arena', 'Arena'], D.capitales.includes(per.ciudad) && ['corte', 'Corte'],
      W.mazmorrasAqui(per).length && ['mazmorras', 'Mazmorra'], ['recolectar', 'Salir a recolectar'], ['mapa', 'Viajar'],
    ].filter(Boolean).map(([id, titulo]) => {
      const lugar = U.paginas[id][3];
      const abierto = !lugar || T.abierto(s, lugar);
      return `<button type="button" class="lugar${abierto ? '' : ' cerrado'}" data-accion="ir" data-valor="${id}">${ico(U.paginas[id][1])}<strong>${titulo}</strong><small>${abierto ? (lugar ? 'Abierto' : U.paginas[id][2]) : `Cerrado hasta las ${D.horarios[lugar][0]}:00`}</small></button>`;
    }).join('');
    const posada = Math.round(J.COSTO_POSADA * P.rasgos(per.razas).precio);
    const casa = L.tieneCasaAqui(per);
    const trabajos = D.trabajos.map((t) => {
      const cerrado = s.mundo.tramo === 2 && t.id === 'forja';
      return linea(t.nombre, `${t.texto} 4 horas · ${cerrado ? 'cerrada de noche' : P.dinero(J.pagaTrabajo(per, t))}`, `${boton('trabajar', t.id, 'Un turno', !cerrado && per.fatiga < 95)}${boton('turnos', t.id, '×5', !cerrado && per.fatiga < 95)}`);
    });
    const presentes = V.aqui(s).filter((x) => V.lugar(s, x) !== 'casa')
      .sort((a, b) => (per.afinidad[b.id] || 0) - (per.afinidad[a.id] || 0)).slice(0, 6).map((x) => `
      <button type="button" class="persona" data-accion="acercarse" data-valor="${x.id}">${blasonDe(x)}<span><strong>${nombre(x)}</strong><small>${V.lugares[V.lugar(s, x)]}</small><q>${esc(V.saludo(s, x))}</q></span></button>`);
    const cuentos = s.mundo.historias.filter((h) => h.ciudad === per.ciudad).slice(0, 5);
    const guia = per.victorias < 2 ? panel('Primeros pasos', `<ol>
      <li>Responde tus <b>cartas</b>: alguien te espera.</li><li>En el <b>Gremio</b>, mira el peligro antes de aceptar un contrato.</li>
      <li>Cuando te falte vida o energía, duerme.</li><li>Habla con la gente: la afinidad abre puertas, compañeros y familia.</li></ol>`, true) : '';
    return `<section class="panel ancho vista-cielo"><div class="vista-ciudad">${R.escudo(R.ciudad(per.ciudad), { tam: 84, titulo: `Escudo de ${per.ciudad}` })}<div>
        <h2>${esc(per.ciudad)}</h2><p>${c.texto} ${reino.texto}</p>
        <small>${c.reino} · ${reino.continente} · Domina ${esc(W.dueño(s, per.ciudad))} · Gobierna ${reino.gobernante} · Tu fama aquí: ${W.fama(per, c.reino)}</small>
        <p>${ico(clima.icono)} ${clima.nombre}. ${J.fecha(s.mundo.dia).semana}, ${T.momento(s.mundo.hora).toLowerCase()}.</p></div></div>
        ${avisos.map((a) => `<p class="alerta">${esc(a)}</p>`).join('')}</section>
      <section class="panel ancho"><h2>Lugares</h2><div class="lugares">${lugares}</div></section>
      ${guia}
      <div class="columna">
        ${panel('Quién está por aquí', `<div class="personas">${presentes.join('') || '<p class="tenue">A estas horas las calles están vacías.</p>'}</div>`)}
        ${panel('Lo que se cuenta', `<ul class="diario">${cuentos.map((h) => `<li><time>${s.mundo.dia - h.dia ? `hace ${s.mundo.dia - h.dia} días` : 'hoy'}</time>${esc(h.texto)}</li>`).join('') || '<li>Nadie cuenta nada nuevo.</li>'}</ul>
          <h2>Noticias del mundo</h2><ul class="diario">${s.mundo.noticias.slice(0, 5).map((n) => `<li><time>${J.textoFecha(n.dia)}</time>${esc(n.texto)}</li>`).join('')}</ul>`)}
      </div>
      <div class="columna">
        ${panel('Descanso', lista([
    linea(casa ? 'Dormir en casa' : 'Cama en la posada', `Hasta las 7:00. Recuperas todo.`, boton('dormir', 'posada', casa ? 'Dormir' : P.dinero(posada), casa || per.cobre >= posada, 'principal')),
    casa ? '' : linea('Dormir en la calle', 'Hasta las 7:00. Recuperas la mitad y descansas mal.', boton('dormir', 'calle', 'Dormir')),
    linea('Esperar', 'Deja correr el reloj.', `${boton('horas', 1, '1 hora')}${boton('horas', 4, '4 horas')}`),
    linea('Dejar pasar los días', casa ? 'En tu casa no pagas.' : 'Pagas la posada cada noche.', `${boton('pasar', 7, 'Semana')}${boton('pasar', 30, 'Estación')}${boton('pasar', 120, 'Año')}`),
    linea('Una ronda en la taberna', T.abierto(s, 'taberna') ? 'Dos horas de rumores y leyendas.' : 'La taberna abre a las 12:00.', boton('taberna', '', '12 cobres', T.abierto(s, 'taberna') && per.cobre >= 12)),
  ].filter(Boolean)))}
        ${panel('Trabajos', lista(trabajos))}
        ${panel('Tu diario', `<ul class="diario">${per.diario.slice(0, 7).map((d) => `<li><time>Día ${d.dia}</time>${esc(d.texto)}</li>`).join('')}</ul>`)}
      </div>`;
  };
  act.horas = async (v) => { J.pasarHoras(U.estado, Number(v)); await U.guardar(); };
  act.acercarse = (v) => { U.persona = v; U.respuesta = ''; U.vista = 'gente'; window.scrollTo(0, 0); };

  // ───── Gremio ─────
  vistas.gremio = () => {
    const s = U.estado;
    const per = p();
    const rango = P.rango(per);
    const siguiente = D.rangos[D.rangos.findIndex((r) => r.id === rango) + 1];
    const t = per.tactica;
    const select = (campo, valores) => `<select data-cambio="tactica" data-valor="${campo}">${valores.map(([v, texto]) => `<option value="${v}" ${t[campo] === v ? 'selected' : ''}>${texto}</option>`).join('')}</select>`;
    const orden = (id) => D.rangos.findIndex((r) => r.id === id);
    const contratos = J.misionesVisibles(s).slice().sort((a, b) => orden(a.rango) - orden(b.rango)).map((m) => {
      const cerrada = m.soloNoche && s.mundo.tramo !== 2;
      const escala = m.peligro || D.rangos.find((r) => r.id === m.rango).peligro;
      return `<article class="cartel${m.unica ? ' unica' : ''}"><header><span class="sello">${m.rango}</span><h3>${m.nombre}</h3></header>
        <p>${m.texto}</p><p class="datos">${m.enemigos.length ? m.enemigos.map((e) => D.enemigos[e].nombre).join(', ') : 'Sin combate'}${m.unica ? ' · Única en el mundo' : ''}</p>
        <p class="datos">Paga <strong>${P.dinero(J.pagaMision(per, m))}</strong> · ${m.tiempo * 4} horas · +${m.rep} reputación</p>
        ${m.enemigos.length ? U.peligro(m.enemigos, escala) : ''}
        <div class="fila">${boton('mision', m.id, cerrada ? 'Solo de noche' : 'Aceptar', !cerrada, 'principal')}${m.unica ? '' : boton('repetir', m.id, 'Repetir ×5', !cerrada)}</div></article>`;
    });
    const tabla = V.clasificacion(s);
    const yo = tabla.find((x) => x.yo);
    const visibles = [...tabla.slice(0, 8), ...(yo.puesto > 8 ? [yo] : [])];
    return `<section class="panel ancho"><h2>Antes de salir</h2><p class="tenue">La pelea se juega sola. Lo que decides es la preparación.</p>
        <div class="fila"><label class="casilla">Beber poción (${per.mochila.pocion || 0}) ${select('pocion', [[0, 'Nunca'], [25, 'Al 25 % de vida'], [35, 'Al 35 % de vida'], [55, 'Al 55 % de vida']])}</label>
        <label class="casilla">Retirarse ${select('retirada', [[0, 'Nunca'], [15, 'Al 15 % de vida'], [30, 'Al 30 % de vida'], [50, 'Al 50 % de vida']])}</label>
        ${[...P.ramasDe(per).map((r) => r.habilidad), ...D.clases[per.clase].habilidades].map((h) => `<label class="casilla"><input type="checkbox" data-cambio="habilidad" data-valor="${h.id}" ${t.apagadas.includes(h.id) ? '' : 'checked'}> ${h.nombre} <small>(${h.mana} maná)</small></label>`).join('')}</div></section>
      <section class="panel ancho"><h2>Contratos de ${esc(D.ciudades[per.ciudad].reino)} · eres rango ${rango}</h2>
        ${siguiente ? `${U.barra('xp', per.repGremio, siguiente.rep, `Reputación ${per.repGremio} de ${siguiente.rep} para el rango ${siguiente.id}`)}
          <small class="${per.nivel >= siguiente.nivel ? 'hay' : 'falta'}">El rango ${siguiente.id} pide además nivel ${siguiente.nivel} (eres ${per.nivel}).</small>` : '<p>Ya tienes el rango más alto.</p>'}
        <p></p><div class="tablon">${contratos.join('')}</div></section>
      <section class="panel ancho"><h2>Clasificación del gremio · vas en el puesto ${yo.puesto} de ${tabla.length}</h2>
        <table class="podio"><thead><tr><th>Puesto</th><th>Aventurero</th><th>Rango</th><th>Reputación</th><th>Dónde</th></tr></thead><tbody>
        ${visibles.map((x) => `<tr class="${x.yo ? 'yo' : ''}"><td>${x.puesto}</td><td>${esc(x.nombre)}${x.yo ? ' (tú)' : ''}${x.rival ? ' <span class="vinculo rival">Rival</span>' : x.quinta && !x.yo ? ' <span class="vinculo">Tu quinta</span>' : ''}</td><td>${x.rango}</td><td>${x.rep}</td><td>${esc(x.ciudad)}</td></tr>`).join('')}</tbody></table></section>`;
  };

  // ───── Gente ─────
  vistas.gente = () => {
    const s = U.estado;
    const per = p();
    const gente = V.aqui(s).sort((a, b) => (per.afinidad[b.id] || 0) - (per.afinidad[a.id] || 0));
    if (!gente.some((x) => x.id === U.persona)) U.persona = (gente.find((x) => V.lugar(s, x) !== 'casa') || gente[0] || {}).id;
    const x = gente.find((g) => g.id === U.persona);
    const grupos = {};
    gente.forEach((g) => { (grupos[V.lugar(s, g)] = grupos[V.lugar(s, g)] || []).push(g); });
    const listado = Object.keys(V.lugares).filter((l) => grupos[l]).map((l) => `<h4>${V.lugares[l]}</h4><div class="personas">${grupos[l].map((g) => `
      <button type="button" class="persona${g.id === U.persona ? ' elegida' : ''}" data-accion="elegirPersona" data-valor="${g.id}" aria-pressed="${g.id === U.persona}">${blasonDe(g)}<span><strong>${nombre(g)}</strong><small>${V.nombreRelacion[V.relacion(s, g)]} · ${L.edad(s, g)} años${g.herido > 0 ? ' · convaleciente' : ''}</small></span></button>`).join('')}</div>`).join('');
    let charla = '<p class="tenue">No hay nadie con quien hablar.</p>';
    if (x) {
      V.animar(x);
      const af = per.afinidad[x.id] || 0;
      const edad = L.edad(s, x);
      const familia = ['familia', 'hermano'].includes(V.relacion(s, x));
      const companero = per.companeros.some((c) => c.id === x.id);
      const noble = x.realeza && per.estatus < 6;
      const libre = L.puedeTratar(s, x.id) && !noble;
      const pareja = x.pareja && s.mundo.personas[x.pareja];
      const amigos = Object.entries(x.vinculos || {}).filter(([id, v]) => s.mundo.personas[id] && !s.mundo.personas[id].muerto && Math.abs(v) >= 30).slice(0, 4)
        .map(([id, v]) => `${v > 0 ? 'se lleva bien con' : 'no soporta a'} ${nombre(s.mundo.personas[id])}`);
      const metas = !V.puedeHablar(s, x.id, 'metas') || af >= 30;
      const trato = (id, texto) => {
        const t = L.TRATOS[id];
        return boton('tratar', `${x.id}|${id}`, `${texto}${t.costo ? ` · ${P.dinero(t.costo)}` : ''}`, libre && per.cobre >= t.costo && af >= t.minimo);
      };
      const tema = (id, texto, puede = true) => boton('hablar', `${x.id}|${id}`, texto, puede && V.puedeHablar(s, x.id, id));
      charla = `<div class="con-icono">${blasonDe(x, 64)}<div><h2>${nombre(x)}</h2><small>${x.titulo ? `${x.titulo} · ` : ''}${rasgo(s, x)}</small><small>${esc(x.oficio)} · carácter ${x.caracter} ${vinculo(s, x)}</small></div></div>
        <div class="globo">${esc(U.respuesta || V.saludo(s, x))}</div>
        ${U.barra('xp', Math.max(0, af), 100, `Afinidad ${af}`)}
        <p></p><dl><dt>Quiere</dt><dd>${metas ? D.ambiciones[x.ambicion].texto.replace(/^quiere /, '') : 'Aún no te lo ha contado'}</dd>
          <dt>Pareja</dt><dd>${pareja ? nombre(pareja) : 'Nadie'}</dd>
          ${x.herencia ? `<dt>En la sangre</dt><dd>${Object.entries(x.herencia).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${D.stats.find((q) => q[0] === k)[1]} ${v}`).join(' · ')}</dd>` : ''}
          <dt>Gremio</dt><dd>Rango ${V.rangoDe(x)}${x.taller ? ' · tiene taller propio' : ''}</dd>
          ${amigos.length ? `<dt>Vínculos</dt><dd>${amigos.join('; ')}</dd>` : ''}
          ${x.recuerdos && x.recuerdos.length ? `<dt>Recuerda</dt><dd>${x.recuerdos.slice(0, 3).map((r) => r.texto).join(' ')}</dd>` : ''}</dl>
        ${A.historias.de(x) ? `<div class="historia-propia"><h4>Su historia</h4><p>${A.historias.de(x).historia}</p>${per.peticiones[x.historia] ? `<p class="escena">${A.historias.de(x).final}</p>`
    : `${boton('peticion', x.id, `Entregar ${A.historias.de(x).n} de ${D.objetos[A.historias.de(x).objeto].nombre.toLowerCase()} · ${P.dinero(A.historias.premio(A.historias.de(x)))}`, A.historias.puedeCumplir(s, x.id), 'principal', `Tienes ${per.mochila[A.historias.de(x).objeto] || 0}`)}`}</div>` : ''}
        <p class="pista-rutina">${ico('luna')} ${V.pista(x)}</p>
        ${V.rumoresDe(s, x.id).length ? `<h4>Lo que se cuenta</h4><ul class="diario">${V.rumoresDe(s, x.id).slice(-3).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        ${noble ? '<p class="alerta">Solo recibe a barones o más.</p>' : ''}
        ${edad < 14 ? '<p class="tenue">Es una criatura todavía.</p>' : `<h4>Conversar (1 hora)</h4><div class="fila">${tema('metas', 'Sus sueños', !noble)}${tema('rumores', 'Rumores', !noble)}${tema('consejo', 'Pedir consejo', !noble)}</div>
        <h4>Estrechar lazos</h4><div class="fila">${trato('charlar', 'Charlar')}${trato('regalar', 'Regalar')}${trato('cita', 'Cita')}
          ${!per.pareja && !x.pareja && !L.sonParientes(s, s.mundo.personas[per.personaId], x) && edad >= 18 ? boton('emparejar', x.id, 'Pedir ser pareja', af >= 60 && !noble, '', noble ? 'Pide ser barón o más' : 'Pide afinidad 60') : ''}</div>
        <h4>Aventura</h4><div class="fila">${boton('retar', x.id, 'Duelo amistoso', !noble && V.puedeHablar(s, x.id, 'duelo') && edad >= 16 && per.pv >= P.pvMax(per) * 0.3)}
          ${tema('acompanar', 'Pedir que te acompañe hoy', af >= 35 && !companero)}
          ${companero ? boton('despedir', x.id, 'Despedir') : x.realeza ? '' : boton('companero', x.id, familia ? 'Viajar juntos' : `Contratar · ${P.dinero(L.sueldo(x) * 20)}`, af >= 20 && per.companeros.length < 2 && (familia || per.cobre >= L.sueldo(x) * 20))}</div>`}`;
    }
    return `<section class="panel"><h2>Gente de ${esc(per.ciudad)} · ${T.momento(s.mundo.hora).toLowerCase()}</h2><p class="tenue">Cada cual tiene su rutina: vuelve a otra hora y encontrarás a otros.</p>${listado}</section>
      <section class="panel">${charla}</section>`;
  };
  act.elegirPersona = (v) => { U.persona = v; U.respuesta = ''; if (window.innerWidth <= 620) setTimeout(() => document.querySelector('.globo')?.scrollIntoView({ block: 'center' }), 0); };
  act.hablar = async (v) => {
    const [id, tema] = v.split('|');
    const texto = V.hablar(U.estado, id, tema);
    if (texto) { U.respuesta = texto; await U.guardar(); }
  };
  act.retar = (v) => U.resolver(V.retar(U.estado, v));

  // ───── Cartas ─────
  vistas.cartas = () => {
    const s = U.estado;
    const per = p();
    const cartas = per.cartas.map((c) => {
      const x = s.mundo.personas[c.de];
      const dias = c.vence - s.mundo.dia;
      const opciones = V.opciones(s, c);
      const porque = opciones.find((o) => !o.puede && o.porque);
      return `<article class="cartel"><header>${x ? blasonDe(x) : ico('carta')}<div><h3>${x ? nombre(x) : 'Remitente desconocido'}</h3><small>${x ? `${V.nombreRelacion[V.relacion(s, x)]} · escribe desde ${esc(x.ciudad)}` : ''}</small></div></header>
        <p>«${esc(c.texto)}»</p><p class="firma">${J.textoFecha(c.dia)}</p>
        <small>${dias > 0 ? `Espera respuesta ${dias} ${dias === 1 ? 'día' : 'días'} más.` : 'Último día para responder.'}${porque ? ` ${esc(porque.porque)}.` : ''}</small>
        <div class="fila">${opciones.map((o, i) => boton('responder', `${c.id}|${o.id}`, o.texto, o.puede, i === 0 ? 'principal' : '')).join('')}</div></article>`;
    });
    const deudas = per.deudas.map((d) => linea(s.mundo.personas[d.de] ? nombre(s.mundo.personas[d.de]) : 'Alguien', `Te debe ${P.dinero(d.cobre)}. Vence el día ${d.dia}.`));
    return `<section class="panel ancho"><h2>${cartas.length ? 'Sin responder' : 'No hay cartas'}</h2>
        ${cartas.length ? `<div class="tablon">${cartas.join('')}</div>` : '<p class="tenue">Cuanta más gente conozcas, más te buscarán. Deja pasar el tiempo.</p>'}</section>
      ${deudas.length ? panel('Dinero prestado', lista(deudas), true) : ''}`;
  };
  act.responder = (v) => {
    const [id, op] = v.split('|');
    return U.resolver(V.responder(U.estado, Number(id), op));
  };

  // ───── Ficha ─────
  vistas.ficha = () => {
    const s = U.estado;
    const per = p();
    const yo = s.mundo.personas[per.personaId];
    const cumple = J.fecha(yo.nacido + 120 * 100);
    const faltan = T.diasParaCumple(s);
    const parientes = [
      ...yo.padres.map((id) => s.mundo.personas[id]).filter(Boolean),
      ...Object.values(s.mundo.personas).filter((x) => x.id !== yo.id && x.padres.some((i) => yo.padres.includes(i))),
      ...L.hijos(s, yo.id),
    ];
    const maximo = Math.max(14, ...Object.values(per.stats));
    return `<section class="panel"><div class="con-icono">${R.escudo(U.blasonPropio(s), { tam: 96, titulo: 'Tu blasón' })}<div><h2>${esc(per.nombre)} ${esc(per.apellido)}</h2>
        <small>${D.estatus[per.estatus].nombre} · rango ${P.rango(per)}</small>${R.dinero(per.cobre, { grande: true })}</div></div><p></p>
        <dl><dt>Edad</dt><dd><strong>${T.edad(s)} años</strong></dd><dt>Cumpleaños</dt><dd>${cumple.dia} de ${cumple.estacion} · ${faltan ? `faltan ${faltan} días` : '¡es hoy!'}</dd>
        <dt>Raza</dt><dd>${P.nombreRaza(per.razas)} (viven unos ${L.esperanza(per.razas)} años)</dd><dt>Clase</dt><dd>${D.clases[per.clase].nombre}, nivel ${per.nivel}</dd>
        <dt>Origen</dt><dd>${D.origenes[per.origen].nombre}</dd>
        <dt>Oficios</dt><dd>${per.oficios.map((o) => `${esc(o)} (${A.oficios.nombreNivel(per, o)})`).join(', ')}</dd>
        <dt>Especialidad</dt><dd>${per.ramas.length ? P.ramasDe(per).map((r) => `${r.nombre}${per.maestria === r.id ? ' (maestría)' : ''}`).join(', ') : 'Ninguna todavía'}</dd>
        <dt>Apariencia</dt><dd>${esc(per.apariencia) || 'Sin describir'}</dd>
        <dt>Familia</dt><dd>${parientes.map((x) => `${nombre(x)} (${x.muerto ? 'falleció' : `${L.edad(s, x)} años`})`).join(', ') || 'Nadie'}</dd>
        <dt>Bendiciones</dt><dd>${per.bendiciones.map((id) => D.diosesMayores.find((d) => d.id === id)?.nombre).filter(Boolean).join('; ') || 'Ninguna'}</dd>
        <dt>Hazañas</dt><dd>${per.hazanas.map(esc).join('; ') || 'Ninguna todavía'}</dd><dt>Misiones</dt><dd>${per.victorias} cumplidas</dd></dl></section>
      <div class="columna">
        <section class="panel"><h2>Atributos</h2><small>Desde ${P.TOPE_SUAVE}, cada punto cuesta dos.</small>${per.puntosLibres ? `<p class="alerta">Tienes ${per.puntosLibres} puntos por repartir.</p>` : ''}
          ${D.stats.map(([id, n, ayuda]) => `<div class="atributo" title="${ayuda}"><span>${n}</span>${U.barra('xp', per.stats[id], maximo, '')}<b>${per.stats[id]}</b>${per.puntosLibres >= P.costoStat(per, id) ? `<button type="button" data-accion="stat" data-valor="${id}" aria-label="Subir ${n}" title="Cuesta ${P.costoStat(per, id)} ${P.costoStat(per, id) === 1 ? 'punto' : 'puntos'}">${ico('mas')}</button>` : '<span></span>'}</div>`).join('')}</section>
        <section class="panel"><h2>Fama en los reinos</h2>${Object.keys(D.reinosInfo).map((r) => {
      const f = W.fama(per, r);
      return `<div class="atributo">${R.escudo(R.reinos[r], { tam: 20 })}<span>${r}</span><b>${f}</b><span></span></div>`;
    }).join('')}</section></div>
      ${U.panelRamas(per)}
      <section class="panel ancho"><h2>Texto para tu retrato</h2><textarea id="prompt" rows="4" readonly>${esc(P.prompt(per))}</textarea>${boton('copiar', '', 'Copiar')}</section>`;
  };

  // ───── Calendario ─────
  vistas.calendario = () => {
    const s = U.estado;
    const hoy = W.diaDelAnio(s.mundo.dia);
    const yo = s.mundo.personas[p().personaId];
    const cumple = W.diaDelAnio(yo.nacido + 120 * 100);
    const inicioAnio = s.mundo.dia - hoy;
    const estaciones = J.ESTACIONES.map((e, i) => `<div><h3>${e}</h3><div class="estacion">${Array.from({ length: 30 }, (_, n) => {
      const d = i * 30 + n + 1;
      const fest = D.festivales.find((f) => d >= f.dia && d < f.dia + 3);
      const jefe = D.jefesMundo.find((j) => !s.mundo.jefesMuertos[j.id] && d >= j.dia && d < j.dia + j.dura);
      const torneo = (inicioAnio + d) % 7 === 0;
      const titulo = [fest && fest.nombre, jefe && `${jefe.nombre} en ${jefe.ciudad}`, d === cumple && 'Tu cumpleaños', torneo && 'Torneo semanal', d === hoy && 'Hoy'].filter(Boolean).join(' · ');
      const clase = [fest && 'festival', jefe && 'jefe', d === cumple && 'cumple', torneo && 'torneo', d === hoy && 'hoy'].filter(Boolean).join(' ');
      return `<span class="${clase}" ${titulo ? `title="${esc(titulo)}"` : ''}>${n + 1}</span>`;
    }).join('')}</div></div>`).join('');
    return `<section class="panel ancho"><h2>Año ${J.fecha(s.mundo.dia).anio} tras la Caída</h2><div class="estaciones">${estaciones}</div><p></p>
        <div class="fila claves"><span><i></i>Hoy</span><span><i class="festival"></i>Festival</span><span><i class="jefe"></i>Jefe de mundo</span><span><i class="cumple"></i>Tu cumpleaños</span><span><i class="torneo"></i>Torneo</span></div></section>
      ${panel('Lo que viene', lista([
    linea('Tu cumpleaños', T.diasParaCumple(s) ? `Dentro de ${T.diasParaCumple(s)} días` : 'Hoy'),
    ...W.proximos(s, 10).map((x) => linea(esc(x.texto), x.en ? `Dentro de ${x.en} ${x.en === 1 ? 'día' : 'días'}` : 'Hoy')),
  ]))}
      ${panel('Guerras en curso', lista(s.mundo.guerras.map((g) => linea(`<span class="con-icono">${R.escudo(R.reinos[g.a], { tam: 24 })}${g.a} contra ${g.b}${R.escudo(R.reinos[g.b], { tam: 24 })}</span>`, `Desde el ${J.textoFecha(g.desde)}`)), 'Los reinos están en paz.'))}
      ${panel('Noticias', `<ul class="diario">${s.mundo.noticias.map((n) => `<li><time>${J.textoFecha(n.dia)}</time>${esc(n.texto)}</li>`).join('') || '<li>Nada que contar.</li>'}</ul>`, true)}`;
  };

  // ───── Mapa ─────
  vistas.mapa = () => {
    const s = U.estado;
    const per = p();
    const destino = D.ciudades[U.destino] && U.destino !== per.ciudad ? U.destino : null;
    const ruta = destino && W.ruta(per, destino);
    const detalle = destino ? `<div class="vista-ciudad">${R.escudo(R.ciudad(destino), { tam: 64, titulo: `Escudo de ${destino}` })}<div><h3>${esc(destino)} · ${D.ciudades[destino].reino}</h3><p>${D.ciudades[destino].texto}</p>
      <p>${ruta.km} km · ${ruta.dias} ${ruta.dias === 1 ? 'día' : 'días'} ${ruta.mar ? `en barco, pasaje ${P.dinero(ruta.pasaje)}` : 'por tierra'} · emboscada ${ruta.peligro} %</p>
      ${boton('viajar', esc(destino), `Viajar a ${esc(destino)}`, per.cobre >= ruta.pasaje && !per.expedicion, 'principal')}</div></div>`
      : `<p class="tenue">Estás en ${esc(per.ciudad)}. Toca una ciudad para ver el camino.</p>`;
    return `<section class="panel ancho">${U.mapa(s, { accion: 'destino', elegida: destino, aqui: per.ciudad, visitadas: per.visitadas })}<p></p>${detalle}</section>
      ${Object.entries(D.reinosInfo).map(([reino, r]) => `<section class="panel"><div class="con-icono">${R.escudo(R.reinos[reino], { tam: 40, titulo: reino })}<div><h2>${reino}</h2><small>${r.continente} · ${r.gobernante}</small></div></div><p>${r.texto}</p>
        <div class="fila">${Object.keys(D.ciudades).filter((c) => D.ciudades[c].reino === reino).map((c) => `<button type="button" class="chip" data-accion="destino" data-valor="${esc(c)}" aria-pressed="${c === destino}">${esc(c)}${c === per.ciudad ? ' (aquí)' : ''}</button>`).join('')}</div></section>`).join('')}`;
  };

  // ───── Árbol familiar con armas ─────
  U.arbol = function (s) {
    const todos = Object.values(s.mundo.personas);
    const visto = new Set();
    const nodo = (x) => {
      if (visto.has(x.id)) return '';
      visto.add(x.id);
      const pareja = x.pareja && s.mundo.personas[x.pareja];
      const hijos = L.hijos(s, x.id);
      return `<li><div class="nodo">${blasonDe(x, 28)}<div><strong class="${x.muerto ? 'difunto' : ''}">${nombre(x)}</strong>${x.jugador ? ' ★' : ''}
        <small>${P.nombreRaza(x.razas)} · ${oficio(s, x)} · ${x.muerto ? `falleció ${esc(x.causa)}` : `${L.edad(s, x)} años, en ${esc(x.ciudad)}`}${pareja ? ` · con ${nombre(pareja)}` : ''}</small></div></div>
        ${hijos.length ? `<ul>${hijos.map(nodo).join('')}</ul>` : ''}</li>`;
    };
    // Cada linaje empieza en el primer progenitor conocido de cada vida jugada.
    const raices = todos.filter((x) => x.jugador).map((x) => {
      let r = x;
      while (r.padres.length && s.mundo.personas[r.padres[0]]) r = s.mundo.personas[r.padres[0]];
      return r;
    });
    const html = raices.map(nodo).join('');
    return html ? `<ul class="arbol">${html}</ul><p class="tenue">★ Vidas que has jugado.</p>` : '<p class="tenue">Aún no hay linaje.</p>';
  };

  // ───── Crónica ─────
  vistas.cronica = () => {
    const m = U.estado.mundo;
    const tipos = { nacimiento: 'Nace', muerte: 'Muere', hazana: 'Hazaña', rango: 'Ascenso', mundo: 'Mundo' };
    return `${panel('La Crónica del mundo', `<p class="tenue">Los personajes pasan; la historia queda.</p>${m.cronica.length ? `<ul class="diario cronica">${m.cronica.slice().reverse().map((c) => `<li class="${esc(c.tipo)}"><time>${J.textoFecha(c.dia)}</time><b>${tipos[c.tipo] || ''}</b> ${esc(c.texto)}</li>`).join('')}</ul>` : '<p>Todavía no hay nada escrito.</p>'}`, true)}
      ${panel('Vidas anteriores', m.vidas.length ? `<div class="tablon">${m.vidas.slice().reverse().map((v) => `<article class="cartel"><header>${R.escudo(v.blason || R.de(v.apellido || v.nombre), { tam: 34 })}<h3>${esc(v.nombre)} ${esc(v.apellido || '')}</h3></header>
        <p>${esc(v.raza)} · ${esc(v.clase)} · Nivel ${Number(v.nivel)} · Rango ${esc(v.rango)}</p><p class="datos">${J.textoFecha(Number(v.nacimiento))} a ${J.textoFecha(Number(v.muerte))} · ${Number(v.victorias)} ${v.victorias === 1 ? 'misión' : 'misiones'}<br>${esc(v.causa)}</p>
        ${v.hazanas.length ? `<p>Logró ${v.hazanas.map(esc).join('; ')}.</p>` : ''}</article>`).join('')}</div>` : '<p class="tenue">Ninguna. Que dure.</p>', true)}
      ${panel('Antes de ti', `<ol class="linea-tiempo">${D.historia.slice().reverse().map(([a, t]) => `<li><b>${a < 0 ? `${-a} antes de la Caída` : `Año ${a}`}</b>${t}</li>`).join('')}</ol>`, true)}`;
  };

  // ───── Partida ─────
  vistas.partida = () => `${panel('Tus partidas', `<p>Se guardan solas después de cada acción. Tienes cinco ranuras.</p>${U.panelRanuras()}`, true)}
    ${panel('Empezar de cero', `<p>Borra el mundo entero de esta ranura: tu personaje, la Crónica y las vidas anteriores.</p>${boton('borrar', '', 'Borrar el mundo', true, 'peligro')}`, true)}`;
})();
