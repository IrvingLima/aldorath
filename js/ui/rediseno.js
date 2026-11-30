// Rediseño (parte II): navegación de pulgar, técnicas, mercado, comercio, plaza viva y primer día.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P, juego: J, tiempo: T, mundo: W, legado: L, vida: V, arte: R, tecnicas: Q, mercado: M, guia: G } = A;
  const { esc, boton, linea, panel, lista, vistas } = U;
  const act = U.acciones;
  const p = () => U.estado.personaje;
  const ico = R.icono;
  const sinTildes = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  // ───── Páginas y navegación ─────
  U.paginas.tecnicas = ['Técnicas', 'estrella', 'Cuatro a la pelea. Lo que usas, mejora.'];
  U.paginas.maestros = ['Maestros', 'libro', 'Quien sabe más que tú tiene horario y carácter.'];
  U.paginas.mercado = ['Mercado', 'jarra', 'Puestos con nombre, horario y gustos.'];
  U.menu = [
    ['Ciudad', 'ciudad', ['ciudad', 'gente', 'cartas', 'mercado', 'comercio', 'templo']],
    ['Aventura', 'espada', ['gremio', 'maestros', 'mazmorras', 'arena', 'historias']],
    ['Oficios', 'yunque', ['recolectar', 'taller']],
    ['Vida', 'corazon', ['familia', 'casa', 'clan', 'corte', 'reino']],
    ['Mundo', 'mundo', ['mapa', 'calendario', 'codice', 'cronica']],
    ['Héroe', 'persona', ['ficha', 'tecnicas', 'inventario', 'partida']],
  ];
  // En el teléfono: cuatro destinos abajo y el resto en un segundo nivel.
  const PULGAR = [
    ['Mundo', 'ciudad', ['ciudad', 'gremio', 'gente', 'cartas', 'mapa', 'recolectar', 'mazmorras', 'arena', 'historias', 'calendario']],
    ['Personaje', 'persona', ['ficha', 'tecnicas', 'familia', 'casa', 'clan', 'corte', 'reino', 'codice', 'cronica', 'partida']],
    ['Mochila', 'mochila', ['inventario', 'taller']],
    ['Mercado', 'jarra', ['mercado', 'comercio', 'maestros', 'templo']],
  ];
  const marca = (id) => (id === 'cartas' && p().cartas.length ? `<span class="contador">${p().cartas.length}</span>` : id === 'ficha' && p().puntosLibres ? `<span class="contador">${p().puntosLibres}</span>` : '');
  U.menuMovil = function () {
    const actual = PULGAR.find(([, , ids]) => ids.includes(U.vista)) || PULGAR[0];
    return {
      sub: actual[2].length > 1 ? `<nav class="submenu" aria-label="${actual[0]}">${actual[2].map((id) => `<button type="button" data-accion="ir" data-valor="${id}" ${U.vista === id ? 'aria-current="page"' : ''}>${ico(U.paginas[id][1])}<span>${U.paginas[id][0]}</span>${marca(id)}</button>`).join('')}</nav>` : '',
      barra: `<nav class="barra-movil" aria-label="Secciones">${PULGAR.map((g) => `<button type="button" data-accion="ir" data-valor="${g[2][0]}" ${g === actual ? 'aria-current="true"' : ''}>${ico(g[1])}${g[0]}${g[0] === 'Mundo' && p().cartas.length ? '<span class="punto"></span>' : ''}</button>`).join('')}</nav>${U.barraRapida()}`,
    };
  };
  // Acciones de cada día, siempre a un toque.
  U.barraRapida = function () {
    const per = p();
    const posada = Math.round(J.COSTO_POSADA * P.rasgos(per.razas).precio);
    const donde = L.tieneCasaAqui(per) ? 'en casa' : per.cobre >= posada ? 'en la posada' : 'en la calle';
    const precio = donde === 'en la posada' ? P.dinero(posada) : 'gratis';
    return `<div class="rapidas" role="group" aria-label="Acciones rápidas">
      <button type="button" class="principal" data-accion="dormirYa" title="Dormir ${donde} hasta las 7:00">${ico('luna')}<span>Dormir<small>${precio}</small></span></button>
      <button type="button" data-accion="ir" data-valor="gremio">${ico('pergamino')}Contratos</button>
      <button type="button" data-accion="ir" data-valor="recolectar">${ico('hoja')}Recolectar</button>
      <button type="button" data-accion="ir" data-valor="maestros">${ico('estrella')}Entrenar</button></div>`;
  };
  act.dormirYa = async () => {
    const s = U.estado;
    const per = p();
    const posada = Math.round(J.COSTO_POSADA * P.rasgos(per.razas).precio);
    const enPosada = L.tieneCasaAqui(per) || per.cobre >= posada;
    const antes = G.activo(per);
    J.dormir(s, enPosada);
    await U.guardar();
    if (s.personaje) U.avisar(antes && !G.activo(s.personaje) ? 'Has terminado tu primer día: recibes una poción y una técnica nueva.' : `Amanece. Has dormido ${L.tieneCasaAqui(per) ? 'en casa' : enPosada ? 'en la posada' : 'en la calle'}.`);
    else U.vista = 'cronica';
  };

  // ───── Consejos justo a tiempo: una vez, cuando aparece cada sistema ─────
  const CONSEJOS = {
    gremio: 'Cada contrato muestra su peligro, ensayado con tu estado y tus técnicas actuales.', mercado: 'Cada puesto tiene gustos: compra mejor lo suyo. Si aprietas demasiado el precio, el tendero se planta.',
    comercio: 'Visita el comercio de varias ciudades: «¿Qué me conviene?» calcula la ganancia con el viaje descontado.', tecnicas: 'Llevas como mucho cuatro. Usarlas sube su rango, y en los rangos III y V cambian lo que hacen.',
    maestros: 'Un maestro da como mucho cinco lecciones por cada nivel tuyo. Algunas piden superar una prueba.', mapa: 'Lo que no has visitado sigue entre niebla. Toca una ciudad para ver el camino.',
    templo: 'Una bendición pide rezar, ofrendar y superar una prueba. Profanar da oro y trae desgracia.', clan: 'Jurar lealtad es para toda la vida del personaje.',
    inventario: 'Lo que vendes desde aquí se paga como en la plaza: si inundas el mercado, baja el precio.', taller: 'Cada receta marca lo que te falta. Los encargos enseñan recetas nuevas.',
    mazmorras: 'Los pisos que saqueas quedan vacíos un mes; después solo guardan restos.', arena: 'En la arena no se muere. En las cacerías de jefes, sí.',
    familia: 'La pareja necesita trato; los hijos, una casa en la ciudad donde estás.', casa: 'En tu casa duermes gratis y guardas cosas en el cofre.',
    ficha: 'Desde 20, cada punto de atributo cuesta dos.', recolectar: 'La primera emboscada de cada zona no mata. Las siguientes sí.', gente: 'La gente cambia de sitio según la hora, el día y el tiempo que haga.',
  };
  U.consejos = CONSEJOS;
  const contenido = U.contenido;
  U.contenido = function () {
    const per = p();
    const html = contenido();
    const consejo = CONSEJOS[U.vista];
    if (!consejo || per.vistas[U.vista]) return html;
    return html.replace('<div class="juego">', `<div class="juego"><aside class="pista ancho">${ico('estrella')}<p>${consejo}</p>${boton('entendido', U.vista, 'Entendido')}</aside>`);
  };
  act.entendido = async (v) => { p().vistas[v] = true; await U.guardar(); };

  // ───── Primer día guiado ─────
  const acto = (paso) => (paso < 3 ? 'Acto 1 · Despertar' : paso < 5 ? 'Acto 2 · Tu primera pelea' : 'Acto 3 · Tu primera decisión');
  function escenaTutorial() {
    const s = U.estado;
    const per = p();
    const t = per.tutorial;
    const m = G.mentor(s);
    const yo = esc(per.nombre);
    const paso = (valor, texto, clase = 'principal grande') => boton('tutorial', valor, texto, true, clase);
    const escenas = [
      [`El olor a pan sube por las tablas. Es el primer día de ${yo} en el que nadie va a decidir por ${per.genero === 'mujer' ? 'ella' : per.genero === 'hombre' ? 'él' : 'su persona'}.`, paso('', 'Levantarse')],
      [`En la puerta espera ${esc(L.nombreCompleto(m))}, ${esc((m.titulo || '').replace('Tu mentor, ', ''))} de ${esc(per.ciudad)}. «Así que tú eres ${yo}. Camina a mi lado».`, paso('', `Hablar con ${esc(m.nombre)}`)],
      [`«Antes de hablar de gloria, lleva este fardo a la puerta sur. Nadie te va a atacar. Quiero ver si cumples».`, paso('', 'Entregar el recado')],
      ['«Elige con qué vas a pelear. La pelea se juega sola: lo que decides es la preparación».', `<div class="tablon">${Q.conocidas(per).map((h) => `<article class="cartel"><h3>${h.nombre}</h3><p class="datos">${h.mana} maná · escuela de ${D.escuelas[h.escuela][0]}</p><p>${describirTecnica(h)}</p>${paso(h.id, `Elegir ${h.nombre}`, 'principal')}</article>`).join('')}</div>`],
      ['Una rata del tamaño de un gato guarda el granero. Mira cómo sale tu técnica. Mientras sea tu primer día, tu mentor no dejará que mueras.', paso('', 'Entrar al granero')],
      [`«Ya sabes lo justo. ¿Qué hacemos ahora, ${yo}?»`, `<div class="fila centro">${paso('gremio', 'Ir al gremio a por trabajo')}${paso('mercado', 'Ir al mercado a vender las colas')}</div>`],
    ];
    const [texto, controles] = escenas[t.paso];
    return `<main class="primer-dia">
      <div class="mini">${R.escudo(U.blasonPropio(s), { tam: 40 })}<strong>${yo}</strong>${t.paso > 1 ? U.barra('vida', per.pv, P.pvMax(per), `Vida ${per.pv}`) : ''}${t.paso > 2 ? R.dinero(per.cobre, { grande: true }) : ''}</div>
      <section class="panel">${t.paso ? R.escudo(R.persona(m), { tam: 56 }) : ''}<small>${acto(t.paso)} · paso ${t.paso + 1} de ${G.PASOS.length}</small><h2>${G.PASOS[t.paso]}</h2><p>${texto}</p>${controles}</section>
      ${boton('saltarTutorial', '', 'Saltar la guía', true, 'saltar')}</main>`;
  }
  // Mientras dura la guía solo se ve su escena; app.js pregunta aquí antes de dibujar.
  U.escenaDeGuia = function () {
    const per = U.estado && U.estado.personaje;
    return per && G.activo(per) && per.tutorial.paso <= 5 ? escenaTutorial() : null;
  };
  act.tutorial = async (v) => {
    const antes = p().tutorial.paso;
    const r = G.paso(U.estado, v);
    if (r === null) return undefined;
    await U.guardar();
    if (r.mision) return U.mostrarPelea(r);
    if (antes === 5) U.vista = v;
    U.avisar(r);
    return undefined;
  };
  act.saltarTutorial = async () => { G.saltar(U.estado); await U.guardar(); U.avisar('Puedes repetir el primer día desde Héroe, en Partida.'); };
  act.repetirTutorial = async () => { G.empezar(U.estado); U.vista = 'ciudad'; await U.guardar(); };
  const partida = vistas.partida;
  vistas.partida = () => `${partida()}${panel('El primer día', `<p>Vuelve a jugar la guía inicial con un mentor.</p>${boton('repetirTutorial', '', 'Repetir la guía')}`, true)}`;

  function listaTutorial() {
    const per = p();
    if (!G.activo(per)) return '';
    const paso = per.tutorial.paso;
    return `<section class="panel ancho guia"><h2>Tu primer día</h2><p class="tenue">${acto(paso)}</p><ol>${G.PASOS.map((n, i) => `<li class="${i < paso ? 'hecho' : i === paso ? 'ahora' : ''}">${n}</li>`).join('')}</ol>
      <p>${paso === 6 ? `Ve al ${per.tutorial.destino}.` : 'Cuando quieras, pulsa Dormir.'} Premio: una poción y una técnica nueva.</p>
      <div class="fila">${paso === 6 ? boton('ir', per.tutorial.destino, `Ir al ${per.tutorial.destino}`, true, 'principal') : boton('dormirYa', '', 'Dormir', true, 'principal')}${boton('saltarTutorial', '', 'Saltar la guía')}</div></section>`;
  }

  // ───── Plaza viva ─────
  const plaza = vistas.ciudad;
  vistas.ciudad = () => {
    const s = U.estado;
    const per = p();
    const [evento, detalle] = G.eventoHoy(s);
    const gente = G.enLaPlaza(s).map((x) => `<button type="button" class="persona" data-accion="acercarse" data-valor="${x.id}">${R.escudo(R.persona(x), { tam: 34 })}<span><strong>${esc(L.nombreCompleto(x))}</strong><small>${V.lugares[V.lugar(s, x)]}</small><q>${esc(V.saludo(s, x))}</q></span></button>`).join('');
    const hoy = panel(`Hoy en la plaza · ${evento}`, `<p class="tenue">${detalle}</p><div class="personas">${gente || '<p class="tenue">A estas horas las calles están vacías.</p>'}</div>`, true);
    let html = plaza();
    // La selección del día sustituye a la lista fija; lo secundario se pliega.
    html = html.replace(/<section class="panel"><h2>Quién está por aquí<\/h2>[\s\S]*?<\/section>/, '');
    html = html.replace(/<section class="panel ancho"><h2>Primeros pasos<\/h2>[\s\S]*?<\/section>/, G.activo(per) ? '' : primerosPasos(s, per));
    html = html.replace(/<section class="panel"><h2>(Descanso|Lo que se cuenta|Trabajos|Tu diario)<\/h2>([\s\S]*?)<\/section>/g, (m0, titulo, cuerpo) => `<details class="panel plegable" data-pliegue="${titulo}" ${abierto(per, titulo) ? 'open' : ''}><summary>${titulo}</summary>${cuerpo}</details>`);
    return `${listaTutorial()}${hoy}${html}`;
  };
  // En pantallas anchas se abren; en el teléfono empiezan plegadas. Lo que elijas se recuerda.
  const ancha = () => (globalThis.innerWidth || 1200) > 620;
  const abierto = (per, titulo) => (per.pliegues && titulo in per.pliegues ? per.pliegues[titulo] : ancha());
  document.addEventListener('toggle', (ev) => {
    const k = ev.target.dataset && ev.target.dataset.pliegue;
    const per = U.estado && U.estado.personaje;
    if (!k || !per || abierto(per, k) === ev.target.open) return;
    per.pliegues = { ...per.pliegues, [k]: ev.target.open };
    U.guardar();
  }, true);
  function primerosPasos(s, per) {
    if (per.victorias >= 2) return '';
    const pasos = [
      ['cartas', 'Responde tu primera carta', per.siguienteCarta > 1 && per.cartas.length < per.siguienteCarta - 1],
      ['gremio', 'Gana un contrato del gremio', per.victorias >= 1],
      ['mercado', 'Vende algo en la plaza', Object.keys(per.ventas).length > 0],
      ['gente', 'Habla con alguien', Object.keys(per.hablado).length > 0 || Object.keys(per.visto).length > 0],
      ['gremio', 'Gana tu segundo contrato', per.victorias >= 2],
    ];
    return `<section class="panel ancho guia"><h2>Primeros pasos · ${pasos.filter((x) => x[2]).length} de ${pasos.length}</h2><ul class="pasos">${pasos.map(([v, t, ok]) => `<li class="${ok ? 'hecho' : ''}"><span>${ok ? '✓' : '○'} ${t}</span>${ok ? '<small>Hecho</small>' : boton('ir', v, 'Ir')}</li>`).join('')}</ul></section>`;
  }

  const gente = vistas.gente;
  vistas.gente = () => {
    const html = gente();
    const s = U.estado;
    const x = U.persona && s.mundo.personas[U.persona];
    if (!x || (p().afinidad[x.id] || 0) < 35) return html;
    const puede = G.puedeDiaTranquilo(s, x.id);
    return `${html}${panel('Un día sin prisas', `<p>Pasar la jornada con ${esc(x.nombre)}: descansas, crece la afinidad y practicas tu primera técnica.</p>${boton('diaTranquilo', x.id, 'Pasar el día juntos (8 horas)', puede, 'principal', 'Antes de las 16:00 y como mucho cada tres días')}`, true)}`;
  };
  act.diaTranquilo = (v) => U.resolver(G.diaTranquilo(U.estado, v));

  // ───── Gremio: escena y técnicas ─────
  const gremio = vistas.gremio;
  vistas.gremio = () => {
    const s = U.estado;
    const per = p();
    let html = gremio();
    const equipadas = Q.equipadas(per);
    html = html.replace(/<label class="casilla"><input type="checkbox" data-cambio="habilidad"[\s\S]*?<\/label>/g, '');
    html = html.replace('</div></section>', `</div><p>Llevas: ${equipadas.map((h) => `<span class="vinculo">${h.nombre} ${romano(h.rango)}</span>`).join(' ') || '<strong>ninguna técnica</strong>'}</p>${boton('ir', 'tecnicas', 'Cambiar técnicas')}</section>`);
    J.misionesVisibles(s).forEach((m) => { html = html.replace(`<p>${m.texto}</p>`, `<p>${m.texto}</p><p class="escena">${G.escena(s, m)}</p>`); });
    return html;
  };
  const historias = vistas.historias;
  vistas.historias = () => {
    let html = historias().replace('<h2>Historias</h2>', '<h2>Asuntos abiertos</h2>');
    D.arcos.forEach((a) => {
      if (D.escenas[a.id] && !(p().arcos[a.id] > 0)) html = html.replace(`<h3>${a.titulo}</h3></header>`, `<h3>${a.titulo}</h3></header><p class="escena">${D.escenas[a.id]}</p>`);
    });
    return html;
  };

  // ───── Técnicas ─────
  const romano = (r) => ['I', 'II', 'III', 'IV', 'V'][r];
  function describirTecnica(h) {
    const que = { golpe: 'Golpe', magia: 'Hechizo', cura: 'Curación', guardia: 'Defensa', veneno: 'Golpe venenoso', invocar: 'Invocación', sombra: 'Evasión' }[h.tipo];
    const extras = ['area', 'aturde', 'salta', 'critico', 'infalible', 'drena', 'rompe', 'turnos', 'grupo', 'casteo', 'usos', 'esquivas'].filter((k) => h[k]).map((k) => Q.describirCambio({ [k]: h[k] }));
    return `${h.texto || que}${h.mult ? ` · potencia ×${Math.round(h.mult * 100) / 100}` : ''}${extras.length ? ` · ${extras.join(', ')}` : ''}`;
  }
  vistas.tecnicas = () => {
    const per = p();
    const puestas = Q.equipadas(per);
    const huecos = Array.from({ length: D.maxEquipadas }, (_, i) => (puestas[i] ? `<div class="hueco lleno"><small>${i + 1}ª</small><strong>${puestas[i].nombre}</strong></div>` : `<div class="hueco"><small>${i + 1}ª</small>Vacío</div>`)).join('');
    const cartas = Q.conocidas(per).map((h) => {
      const sig = Q.siguiente(per, h);
      const puesta = puestas.some((x) => x.id === h.id);
      const usos = (per.tecnicas[h.id] || {}).usos || 0;
      const [escuela, rangos] = D.escuelas[h.escuela];
      return `<article class="cartel${puesta ? ' unica' : ''}"><header><span class="sello">${romano(h.rango)}</span><div><h3>${h.nombre}</h3><small>${escuela}: ${rangos[h.rango]} · ${h.origen}</small></div></header>
        <p class="datos">${describirTecnica(h)} · ${h.mana} maná</p>
        ${sig ? `${U.barra('xp', usos, usos + sig.faltan, `Práctica ${usos} / ${usos + sig.faltan}`)}<small>Siguiente: ${sig.nombre}. Úsala ${sig.faltan} veces más: ${sig.efecto}.</small>` : '<small>Rango máximo.</small>'}
        ${boton('equipar', h.id, puesta ? 'Quitar' : 'Llevar a la pelea', puesta || puestas.length < D.maxEquipadas, puesta ? '' : 'principal', 'Ya llevas cuatro: quita una')}</article>`;
    }).join('');
    const pendientes = D.tecnicasNuevas.filter((t) => t.escuela === D.escuelaClase[per.clase] && !per.tecnicas[t.id]).map((t) => linea(t.nombre, `${t.texto} Nivel ${t.nivel}. La enseñan: ${D.maestros.filter((m) => m.escuelas.includes(t.escuela)).map((m) => `${m.nombre} (${m.ciudad})`).join(', ')}. También en tratados.`));
    const fuera = D.clases[per.clase].habilidades.filter((h) => !puestas.some((x) => x.id === h.id)).map((h) => h.nombre);
    const aviso = fuera.length ? `<p class="alerta">Te dejas fuera ${fuera.length > 1 ? 'las básicas de tu clase' : 'una básica de tu clase'}: <strong>${fuera.join(' y ')}</strong>.</p>` : '';
    return `<section class="panel ancho"><h2>Lo que llevas</h2><div class="huecos">${huecos}</div>${aviso}</section>
      <section class="panel ancho"><h2>Técnicas que conoces</h2><div class="tablon">${cartas}</div></section>
      ${panel('Por aprender', lista(pendientes, 'Conoces todas las de tu escuela.'), true)}`;
  };
  act.equipar = async (v) => { if (Q.equipar(p(), v)) await U.guardar(); };

  vistas.maestros = () => {
    const s = U.estado;
    const per = p();
    const aqui = Q.maestrosAqui(per).map((m) => {
      const presente = Q.presente(s, m);
      const ensena = D.tecnicasNuevas.filter((t) => m.escuelas.includes(t.escuela)).map((t) => {
        const motivo = Q.motivo(s, m, t);
        return linea(t.nombre, `${t.texto} ${t.prueba ? 'Pide superar una prueba.' : ''}`, boton('estudiar', `${m.nombre}|${t.id}`, P.dinero(Q.precio(per, t)), !motivo, '', motivo));
      });
      const sinAfinar = !presente ? 'Ahora no está' : Q.lecciones(per) >= Q.LECCIONES ? 'Sin lecciones en este nivel' : per.cobre < 30 + per.nivel * 8 ? 'No te alcanza' : '';
      const afinar = Q.conocidas(per).filter((h) => m.escuelas.includes(h.escuela)).map((h) => boton('entrenar', `${m.nombre}|${h.id}`, `Afinar ${h.nombre}`, !sinAfinar, '', sinAfinar)).join('');
      return `<section class="panel"><div class="con-icono">${R.escudo(R.de(m.nombre), { tam: 52 })}<div><h2>${m.nombre}, ${m.apodo}</h2><small>${m.escuelas.map((e) => D.escuelas[e][0]).join(' y ')} · de ${m.abre}:00 a ${m.cierra}:00 · ${presente ? 'te recibe ahora' : 'ahora no está'}</small></div></div>
        <p class="escena">${m.historia}</p>${lista(ensena)}
        ${afinar ? `<h4>Practicar con guía (${P.dinero(30 + per.nivel * 8)}, 3 horas, +5)</h4><div class="fila">${afinar}</div>` : ''}</section>`;
    }).join('');
    const libros = Object.keys(per.mochila).filter((id) => D.objetos[id].clase === 'libro').map((id) => {
      const t = D.tecnicasNuevas.find((x) => x.id === D.objetos[id].tecnica);
      if (!t) return '';
      return linea(D.objetos[id].nombre, `Escuela de ${D.escuelas[t.escuela][0]} · 4 horas de estudio`, boton('leer', id, 'Estudiar', t.escuela === D.escuelaClase[per.clase] && !per.tecnicas[t.id], '', 'No es tu escuela o ya la sabes'));
    });
    return `<section class="panel ancho"><p>Lecciones usadas en el nivel ${per.nivel}: <strong>${Q.lecciones(per)} de ${Q.LECCIONES}</strong>.</p></section>
      ${aqui || panel(`En ${esc(per.ciudad)} no enseña nadie`, '<p>Busca a un maestro en otra ciudad.</p>', true)}
      ${libros.length ? panel('Tus tratados', lista(libros), true) : ''}
      ${panel('Maestros de Aldorath', lista(D.maestros.map((m) => linea(`${m.nombre}, ${m.apodo}`, `${m.ciudad} · ${m.escuelas.map((e) => D.escuelas[e][0]).join(' y ')}`, boton('buscar', m.ciudad, 'Ver en el mapa', m.ciudad !== per.ciudad, '', 'Está aquí')))), true)}`;
  };
  act.estudiar = (v) => { const [m, t] = v.split('|'); return U.resolver(Q.estudiar(U.estado, m, t)); };
  act.entrenar = (v) => { const [m, t] = v.split('|'); return U.resolver(Q.entrenar(U.estado, m, t)); };
  act.leer = (v) => U.resolver(Q.leer(U.estado, v));
  act.buscar = (v) => { U.destino = v; U.vista = 'mapa'; };

  // ───── Mercado ─────
  U.filtroPuesto = '';
  vistas.mercado = () => {
    const s = U.estado;
    const per = p();
    const puestos = M.puestos(s);
    if (!puestos.some((x) => x.id === U.puesto && x.abierto)) U.puesto = (puestos.find((x) => x.abierto) || puestos[0]).id;
    const sel = puestos.find((x) => x.id === U.puesto);
    const demanda = M.demanda(s);
    const tarjetas = puestos.map((x) => `<button type="button" class="puesto${x.id === sel.id ? ' elegido' : ''}${x.abierto ? '' : ' cerrado'}" data-accion="puesto" data-valor="${x.id}" aria-pressed="${x.id === sel.id}"><strong>${x.nombre}</strong><small>${esc(x.tendero)}</small><small>${x.abierto ? 'Abierto' : x.aviso}</small></button>`).join('');
    let cuerpo;
    if (!sel.abierto) {
      cuerpo = panel(sel.nombre, `<p class="globo">«${esc(sel.aviso)}», avisa un letrero de ${esc(sel.tendero)}.</p><p>${boton('horas', 1, 'Esperar una hora')}</p>`, true);
    } else {
      const surtido = M.surtido(s, sel.id).map((o) => {
        const obj = D.objetos[o.id];
        const tiene = obj.clase === 'herramienta' && per.mochila[o.id];
        return `<div data-buscar="${sinTildes(obj.nombre)}" data-clase="${obj.clase}"><span><strong>${obj.nombre}</strong> ${U.rareza(obj.rareza)}${o.unico ? ' <span class="vinculo">Solo esta semana</span>' : ''}${o.propio ? ' <span class="vinculo">De la tierra · −10 %</span>' : ''}<small>${U.describir(obj) || (obj.clase === 'libro' ? 'Enseña una técnica' : obj.clase === 'material' ? 'Material' : 'Para recolectar')}</small></span>
          <span class="fila">${tiene ? '<small>Ya lo tienes</small>' : boton('adquirir', `${sel.id}|${o.id}`, P.dinero(o.precio), per.cobre >= o.precio, '', 'No te alcanza')}</span></div>`;
      }).join('');
      const costo = P.costoReparacion(per);
      const venta = Object.keys(per.mochila).map((id) => ({ id, o: M.oferta(s, sel.id, id) })).filter((x) => x.o && sel.gusta.concat(demanda).includes(x.id)).concat(
        Object.keys(per.mochila).map((id) => ({ id, o: M.oferta(s, sel.id, id) })).filter((x) => x.o && !sel.gusta.concat(demanda).includes(x.id))).map(({ id, o }) => {
        const botones = M.REGATEO.map((r, i) => boton('trato', `${sel.id}|${id}|${i}|1`, `${r.nombre} · ${P.dinero(Math.round(o.precio * (1 + r.extra)))}${i ? ` (${M.probabilidad(s, sel.id, i, o)} %)` : ''}`)).join('');
        return `<div data-buscar="${sinTildes(D.objetos[id].nombre)}" data-clase="${D.objetos[id].clase}"><span><strong>${D.objetos[id].nombre} ×${per.mochila[id]}</strong>${o.gusta ? ' <span class="vinculo">Le interesa</span>' : ''}${o.demanda ? ' <span class="vinculo">Muy buscado</span>' : ''}${o.saturado ? ' <span class="vinculo rival">Mercado saturado</span>' : ''}<small>Comprador ${o.cliente.nombre}. ${M.pista(per, id)}</small></span>
          <span class="fila">${botones}${per.mochila[id] > 1 ? boton('trato', `${sel.id}|${id}|0|99`, 'Vender todo') : ''}</span></div>`;
      }).join('');
      cuerpo = `<section class="panel ancho"><div class="con-icono">${R.escudo(R.de(sel.tendero), { tam: 48 })}<div><h2>${sel.nombre}</h2><small>${esc(sel.tendero)}</small></div></div><p class="globo ${U.respuesta && U.puestoRespuesta === sel.id ? U.reaccion || '' : ''}">${U.respuesta && U.puestoRespuesta === sel.id ? esc(U.respuesta) : sel.frase}</p>
          ${sel.id === 'armero' ? lista([linea(`Reparar: ${esc(P.nombreArma(per.arma))}`, `Durabilidad ${per.arma.durabilidad} / ${P.durabilidadMax(per.arma)}`, boton('reparar', '', costo ? P.dinero(costo) : 'Intacta', costo > 0 && per.cobre >= costo, '', costo ? 'No te alcanza' : 'No lo necesita'))]) : ''}
          <div class="fila filtros"><input type="search" id="buscar-puesto" placeholder="Buscar en este puesto…" aria-label="Buscar en este puesto" value="${esc(U.filtroPuesto)}">
          <select id="clase-puesto" aria-label="Filtrar por tipo">${Object.entries(CLASES_PUESTO).map(([v, t]) => `<option value="${v}" ${U.clasePuesto === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <p class="tenue" id="nada-puesto" hidden>Nada en este puesto coincide con tu búsqueda.</p></section>
        <section class="panel"><h2>Comprar</h2><div class="lista">${surtido || '<p class="tenue">«Hoy no me queda nada para ti. Vuelve la semana que viene».</p>'}</div></section>
        <section class="panel"><h2>Vender tu botín</h2><div class="lista">${venta || '<p class="tenue">No llevas nada que vender. Las bestias y la recolección llenan la mochila.</p>'}</div></section>`;
    }
    return `<section class="panel ancho"><p>Esta semana en ${esc(per.ciudad)} se busca <strong>${D.objetos[demanda].nombre.toLowerCase()}</strong>: se paga la mitad más.</p><div class="puestos">${tarjetas}</div></section>${cuerpo}`;
  };
  const CLASES_PUESTO = { '': 'Todo', arma: 'Armas', armadura: 'Armaduras', consumible: 'Consumibles', material: 'Materiales', herramienta: 'Herramientas', libro: 'Tratados', accesorio: 'Accesorios' };
  U.clasePuesto = '';
  U.filtrarPuesto = function () {
    const filas = [...document.querySelectorAll('[data-buscar]')];
    if (!document.getElementById('buscar-puesto')) return;
    filas.forEach((el) => { el.hidden = !el.dataset.buscar.includes(sinTildes(U.filtroPuesto)) || Boolean(U.clasePuesto && el.dataset.clase !== U.clasePuesto); });
    // Una sección sin resultados no deja su título colgando.
    const filtrando = Boolean(U.filtroPuesto || U.clasePuesto);
    new Set(filas.map((el) => el.closest('section'))).forEach((sec) => { sec.hidden = filtrando && !sec.querySelector('[data-buscar]:not([hidden])'); });
    document.getElementById('nada-puesto').hidden = !filtrando || filas.some((el) => !el.hidden);
  };
  document.addEventListener('input', (ev) => {
    if (ev.target.id === 'buscar-puesto') U.filtroPuesto = ev.target.value;
    else if (ev.target.id === 'clase-puesto') U.clasePuesto = ev.target.value;
    else return;
    U.filtrarPuesto();
  });
  act.puesto = (v) => { U.puesto = v; U.respuesta = ''; U.filtroPuesto = ''; U.clasePuesto = ''; };
  act.adquirir = async (v) => {
    const [puesto, id] = v.split('|');
    if (!M.comprar(U.estado, puesto, id)) { U.avisar('Ahora no es posible.'); return; }
    U.avisar(`Compras ${D.objetos[id].nombre}.`);
    await U.guardar();
  };
  act.trato = async (v) => {
    const [puesto, id, nivel, n] = v.split('|');
    const r = M.vender(U.estado, puesto, id, Number(nivel), Number(n));
    if (!r) { U.avisar('El puesto ya no atiende.'); return; }
    U.respuesta = r.texto;
    U.reaccion = r.hecho ? 'asiente' : 'niega';
    U.puestoRespuesta = puesto;
    U.avisar(r.texto);
    if (G.activo(p())) G.paso(U.estado, 'mercado');
    await U.guardar();
  };

  // ───── Comercio ─────
  vistas.comercio = () => {
    const s = U.estado;
    const per = p();
    M.anotarPrecios(s);
    const noCompra = (r) => (W.cargaActual(per) >= W.capacidad(per) ? 'Carga llena' : per.cobre < r.compra ? 'No te alcanza' : '');
    const filas = M.rutas(s).map((r) => {
      const m = r.mejor;
      return `<article class="ruta-comercio"><header><strong>${r.nombre}</strong>${r.tienes ? `<span class="vinculo">Llevas ${r.tienes}</span>` : ''}</header>
        <dl><div><dt>Aquí compras a</dt><dd>${P.dinero(r.compra)}</dd></div><div><dt>Aquí vendes a</dt><dd>${P.dinero(r.vende)}</dd></div>
        <div><dt>Mejor venta conocida</dt><dd>${m ? `${P.dinero(m.venta)} en ${esc(m.ciudad)}<small>${m.rumor ? 'de oídas, ' : 'visto '}hace ${s.mundo.dia - m.dia} días${s.mundo.dia - m.dia > 10 ? ' · desactualizado' : ''}</small>` : 'Sin datos'}</dd></div>
        <div><dt>Margen por unidad</dt><dd class="${m && m.margen > 0 ? 'gana' : 'pierde'}">${m ? `${m.margen >= 0 ? '+' : '−'}${P.dinero(Math.abs(m.margen))}` : '—'}</dd></div>
        <div><dt>Por día, con viaje</dt><dd class="${m && m.porDia > 0 ? 'gana' : 'pierde'}">${m ? (m.porDia > 0 ? `+${P.dinero(m.porDia)}` : 'No paga el viaje') : '—'}</dd></div></dl>
        <div class="fila">${boton('mercar', `${r.id}|1`, 'Probar con 1', !noCompra(r), '', noCompra(r))}${boton('mercar', `${r.id}|99`, 'Llenar', !noCompra(r), '', noCompra(r))}${boton('mercar', `${r.id}|-1`, 'Vender 1', r.tienes > 0, '', 'No llevas ninguna')}${boton('mercar', `${r.id}|-99`, 'Vender todo', r.tienes > 0, '', 'No llevas ninguna')}</div></article>`;
    }).join('');
    const vistasPrecios = Object.entries(per.precios).filter(([c]) => D.ciudades[c]).map(([c, d]) => linea(esc(c), `Anotado hace ${s.mundo.dia - d.dia} días · ${Object.entries(d.v).slice(0, 8).map(([id, v]) => `${D.mercancias[id].nombre} ${P.dinero(v)}`).join(' · ')}`));
    const caravanas = M.CARAVANAS.map((c) => {
      const activa = per.caravana && per.caravana.id === c.id;
      const mer = D.mercancias[c.mercancia].nombre.toLowerCase();
      return `<article class="cartel"><h3>De ${c.desde} a ${c.hasta}</h3><p class="escena">${c.escena}</p><p class="datos">${c.n} de ${mer} · depósito ${P.dinero(c.deposito)} · paga ${P.dinero(c.paga)} · ${c.dias} días</p>
        ${activa ? `<small>En marcha: quedan ${per.caravana.limite - s.mundo.dia} días. Llevas ${per.carga[c.mercancia] || 0} de ${c.n}.</small>${boton('entregarCaravana', c.id, 'Entregar', per.ciudad === c.hasta && (per.carga[c.mercancia] || 0) >= c.n, 'principal', `Entrega en ${c.hasta} con la carga completa`)}`
    : s.mundo.caravanas[c.id] ? '<small>Cumplida: esa carga ya llegó.</small>' : boton('caravana', c.id, 'Aceptar', !M.impedimento(s, c), 'principal', M.impedimento(s, c))}</article>`;
    }).join('');
    return `<section class="panel ancho"><h2>Carga ${W.cargaActual(per)} de ${W.capacidad(per)}</h2><p>Compra donde abunda, viaja y vende donde falta. Mover mucho género mueve el precio.</p>
        <p class="tenue">Ganancia acumulada comerciando: <strong>${(per.gananciaComercio || 0) < 0 ? '−' : ''}${P.dinero(Math.abs(per.gananciaComercio || 0))}</strong></p>${boton('conviene', '', '¿Qué me conviene?', true, 'principal')}
        ${U.sugerencia ? `<p class="globo">${esc(U.sugerencia.texto)}</p>${U.sugerencia.ciudad ? boton('buscar', U.sugerencia.ciudad, `Ver ${U.sugerencia.ciudad} en el mapa`) : ''}` : ''}
        ${per.resumenComercio ? `<p class="alerta">${esc(per.resumenComercio)}</p>` : ''}</section>
      <section class="panel ancho"><h2>Mercancías en ${esc(per.ciudad)}</h2><div class="rutas">${filas}</div></section>
      <section class="panel ancho"><h2>Caravanas con historia</h2><div class="tablon">${caravanas}</div></section>
      ${panel('Precios que conoces', lista(vistasPrecios), true)}`;
  };
  act.conviene = () => { U.sugerencia = M.consejo(U.estado); };
  const mercar = act.mercar;
  act.mercar = async (v) => { U.sugerencia = null; await mercar(v); await U.guardar(); };
  act.caravana = (v) => U.resolver(M.aceptarCaravana(U.estado, v), 'Caravana aceptada.');
  act.entregarCaravana = () => U.resolver(M.entregarCaravana(U.estado));

  // ───── Mapa y templos ─────
  const mapa = vistas.mapa;
  vistas.mapa = () => {
    let html = mapa();
    Object.entries(D.reinosInfo).forEach(([reino, r]) => { html = html.replace(`${r.continente} · ${r.gobernante}`, `${r.continente} · ${G.gobernante(U.estado, reino)}`); });
    return html;
  };
  const mapaBase = U.mapa;
  U.mapa = (s, o) => mapaBase(s, { ...o, zoom: o.accion === 'destino' });
  const templo = vistas.templo;
  vistas.templo = () => {
    const per = p();
    const aqui = G.dioses(per.ciudad);
    return `${templo()}${aqui.length ? panel('Lo que no se debe hacer', lista(aqui.map((d) => linea(`Profanar el altar de ${d.nombre}`, 'Te llevas las ofrendas. Pierdes su bendición, cargas un desfavor de 90 días y el reino no lo olvida.', boton('profanar', d.id, 'Profanar', per.maldicion <= 0, 'peligro', 'Ya cargas un desfavor')))), true) : ''}`;
  };
  act.profanar = async (v) => ((await U.confirmar('Profanar un altar', 'Es un acto que quedará en la Crónica y no se puede deshacer.', 'Profanar')) ? U.resolver(G.profanar(U.estado, v)) : undefined);

  // Al visitar el destino elegido se cumple el paso correspondiente de la guía.
  const ir = act.ir;
  act.ir = async (v, el) => {
    ir(v, el);
    const per = p();
    if (per && G.activo(per) && per.tutorial.paso === 6 && v === per.tutorial.destino) {
      G.paso(U.estado, v);
      await U.guardar();
    }
  };
})();
