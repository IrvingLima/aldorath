// La portada y el nacimiento: todo se elige desde cero (§4).
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P, juego: J, arte: R } = A;
  const esc = U.esc;
  const ico = (n) => R.icono(n);
  const act = U.acciones;

  const PASOS = ['Sangre', 'Cuna', 'Crianza', 'Vocación', 'Oficios', 'Nombre', 'Rostro', 'Blasón', 'Atributos', 'Nacimiento'];
  const ROSTRO = {
    complexion: ['Complexión', ['menuda', 'delgada', 'atlética', 'robusta', 'corpulenta', 'imponente']],
    pelo: ['Peinado', ['rapado', 'corto', 'melena suelta', 'trenzas', 'recogido', 'rizos salvajes']],
    colorPelo: ['Color del pelo', ['negro', 'castaño', 'rubio', 'cobrizo', 'blanco', 'azul noche']],
    ojos: ['Ojos', ['oscuros', 'castaños', 'verdes', 'azules', 'grises', 'ámbar']],
    piel: ['Piel', ['pálida', 'clara', 'tostada', 'morena', 'oscura', 'cenicienta']],
    marca: ['Marca que te distingue', ['ninguna', 'cicatriz en la ceja', 'cicatriz en la mejilla', 'tatuaje tribal', 'pecas', 'mechón blanco']],
  };
  const NOMBRES_ORIGEN = { herrero: 'yunque', huerfano: 'pergamino', noble: 'corona', mercader: 'balanza', esclavo: 'puerta', cazadores: 'huella' };
  const ICONO_CLASE = { guerrero: 'espada', mago: 'estrella', picaro: 'huella', clerigo: 'sol', cazador: 'brujula', alquimista: 'gota', monje: 'escudo', invocador: 'calavera' };

  const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];
  const nuevo = () => ({
    empezado: false, paso: 0, razas: ['humano'], mixta: false, ciudad: 'Aldenmar', origen: 'herrero', clase: 'guerrero', oficios: [],
    nombre: '', apellido: '', genero: 'hombre', edad: 18, estacion: 0, diaCumple: 15,
    rostro: Object.fromEntries(Object.entries(ROSTRO).map(([k, [, v]]) => [k, v[1]])), detalle: '',
    blason: { forma: 'clasico', c1: 'gules', c2: 'sable', division: 'cortado', figura: 'espada', cf: 'oro' }, guia: true,
    puntos: { fuerza: 1, agilidad: 1, inteligencia: 1, resistencia: 1, carisma: 1, suerte: 1 },
  });
  let b = nuevo();
  U.borrador = () => b;

  const libres = () => P.PUNTOS - Object.values(b.puntos).reduce((s, v) => s + v, 0);
  const apariencia = () => {
    const r = b.rostro;
    const base = `complexión ${r.complexion}, pelo ${r.colorPelo} (${r.pelo}), ojos ${r.ojos}, piel ${r.piel}${r.marca === 'ninguna' ? '' : `, ${r.marca}`}`;
    const texto = `${b.genero === 'sin decir' ? '' : `${b.genero}, `}${base}${b.detalle.trim() ? `. ${b.detalle.trim()}` : ''}`;
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  };
  // Qué falta en cada paso; null si está completo.
  function falta(i) {
    if (i === 0 && b.razas.length < (b.mixta ? 2 : 1)) return 'Elige la segunda raza.';
    if (i === 4 && b.oficios.length < 2) return `Elige ${2 - b.oficios.length} ${b.oficios.length === 1 ? 'oficio más' : 'oficios'}.`;
    if (i === 5 && !b.nombre.trim()) return 'Escribe tu nombre.';
    if (i === 8 && libres() > 0) return `Te quedan ${libres()} puntos por repartir.`;
    return null;
  }
  const pendientes = () => PASOS.map((_, i) => falta(i)).filter(Boolean);

  const opcion = (accion, valor, activa, titulo, texto, icono, extra = '') => `
    <button type="button" class="opcion${activa ? ' activa' : ''}" data-accion="${accion}" data-valor="${esc(valor)}" aria-pressed="${activa}">
      <strong>${icono ? ico(icono) : ''}${titulo}</strong>${texto ? `<span>${texto}</span>` : ''}${extra}</button>`;
  const chips = (accion, lista, activo) => `<div class="fila">${lista.map(([v, t]) => `<button type="button" class="chip" data-accion="${accion}" data-valor="${esc(v)}" aria-pressed="${activo(v)}">${t}</button>`).join('')}</div>`;

  const cuerpos = [
    () => ({ titulo: 'La sangre que te toca', texto: 'La raza es para toda la vida y cambia cómo te trata cada reino.', html: `
      <label class="casilla"><input type="checkbox" data-cambio="mixta" ${b.mixta ? 'checked' : ''}> Sangre mixta (elige dos)</label>
      <div class="rejilla">${Object.entries(D.razas).map(([id, r]) => opcion('raza', id, b.razas.includes(id), r.nombre, r.ventaja, null, `<em>${r.coste}</em>`)).join('')}</div>
      ${b.razas.length === 2 ? `<p>Serás <strong>${P.nombreRaza(b.razas)}</strong>.</p>` : ''}` }),
    () => {
      const c = D.ciudades[b.ciudad];
      const mundo = U.estado;
      return { titulo: 'Dónde abres los ojos', texto: 'Toca una ciudad del mapa. Allí vive tu familia y allí empieza todo.', html: `
        ${U.mapa(mundo, { accion: 'cuna', elegida: b.ciudad })}
        <div class="vista-ciudad">${R.escudo(R.ciudad(b.ciudad), { tam: 64, titulo: `Escudo de ${b.ciudad}` })}<div><h3>${esc(b.ciudad)} · ${c.reino}</h3>
        <p>${c.texto} ${D.reinosInfo[c.reino].texto}</p><small>${D.reinosInfo[c.reino].continente} · Gobierna ${D.reinosInfo[c.reino].gobernante} · Destaca en ${c.especialidad}</small></div></div>
        <details><summary>Elegir de una lista</summary>${Object.keys(D.reinosInfo).map((reino) => `<h4>${reino}</h4>${chips('cuna', Object.keys(D.ciudades).filter((x) => D.ciudades[x].reino === reino).map((x) => [x, x]), (v) => v === b.ciudad)}`).join('')}</details>` };
    },
    () => ({ titulo: 'Cómo creciste', texto: 'Tu origen decide con qué empiezas y quién te espera en casa.', html: `<div class="rejilla">${Object.entries(D.origenes).map(([id, o]) =>
      opcion('origen', id, b.origen === id, o.nombre, o.texto, NOMBRES_ORIGEN[id], `<em>Empiezas con ${P.dinero(o.cobre)}.</em>`)).join('')}</div>` }),
    () => ({ titulo: 'Tu vocación', texto: 'La clase define tu arma, tus técnicas y las tres sendas que podrás seguir.', html: `<div class="rejilla">${Object.entries(D.clases).map(([id, c]) =>
      opcion('clase', id, b.clase === id, c.nombre, c.habilidades.map((h) => h.nombre).join(' · '), ICONO_CLASE[id], `<em>Sendas: ${c.ramas.join(', ')}.</em><em>Atributo clave: ${D.stats.find((x) => x[0] === c.statArma)[1]}.</em>`)).join('')}</div>` }),
    () => ({ titulo: 'Dos oficios para tus manos', texto: 'Se complementan: Minero con Herrero, Herborista con Alquimista, Peletero con Cocinero.', html: `<div class="rejilla">${D.oficios.map((o) =>
      opcion('oficio', o, b.oficios.includes(o), o, {
        Herrero: 'Forja armas y armaduras.', Minero: 'Extrae mineral y gemas.', Alquimista: 'Pociones, venenos y elixires.', Herborista: 'Recoge hierbas raras.', Cocinero: 'Platos que fortalecen.',
        Peletero: 'Cueros, capas y alforjas.', Carpintero: 'Arcos y escudos.', Joyero: 'Anillos y amuletos.', Encantador: 'Imbuye magia en armas.', Mercader: 'Mejor margen y más carga.',
      }[o], R.oficioFigura[o] === 'yunque' ? 'yunque' : { Minero: 'pico', Alquimista: 'gota', Herborista: 'hoja', Cocinero: 'jarra', Peletero: 'huella', Carpintero: 'casa', Joyero: 'anillo', Encantador: 'estrella', Mercader: 'balanza' }[o])).join('')}</div>` }),
    () => ({ titulo: 'Tu nombre y tus años', texto: 'El apellido es el de tu familia y el que heredarán los tuyos.', html: `
      <div class="campos"><label>Nombre<input type="text" maxlength="30" data-texto="nombre" value="${esc(b.nombre)}" autocomplete="off"></label>
      <label>Apellido o apodo de la casa<input type="text" maxlength="30" data-texto="apellido" value="${esc(b.apellido)}" placeholder="Se elegirá uno si lo dejas vacío" autocomplete="off"></label></div>
      <div class="fila"><button type="button" data-accion="sugerirNombre">${ico('dado')}Sugerir nombre y apellido</button></div>
      <h4>Te llaman</h4>${chips('genero', [['hombre', 'Hombre'], ['mujer', 'Mujer'], ['sin decir', 'Prefiero no decirlo']], (v) => v === b.genero)}
      <h4>Edad: <span id="edad-valor">${b.edad}</span> años</h4>
      <input type="range" min="16" max="40" data-texto="edad" value="${b.edad}" aria-label="Edad inicial">
      <p class="tenue">Hasta los 19 aprendes algo más rápido. Desde los 30 tienes más cabeza y labia, pero aprendes más despacio.</p>
      <h4>Cumpleaños</h4><div class="fila"><label class="casilla">Día <select data-cambio="diaCumple">${Array.from({ length: 30 }, (_, i) => `<option ${b.diaCumple === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
      <label class="casilla">de <select data-cambio="estacion">${J.ESTACIONES.map((e, i) => `<option value="${i}" ${b.estacion === i ? 'selected' : ''}>${e}</option>`).join('')}</select></label></div>` }),
    () => ({ titulo: 'Tu rostro', texto: 'El juego no te dibuja: con esto escribe el texto para que generes tu retrato donde quieras.', html: `
      ${Object.entries(ROSTRO).map(([k, [titulo, lista]]) => `<h4>${titulo}</h4>${chips('rostro', lista.map((v) => [`${k}|${v}`, v]), (v) => v === `${k}|${b.rostro[k]}`)}`).join('')}
      <label>Algo más<textarea maxlength="200" rows="2" data-texto="detalle" placeholder="Porte, ropa, manías…">${esc(b.detalle)}</textarea></label>` }),
    () => ({ titulo: 'Tu blasón', texto: 'Las armas de tu casa. Aparecerán junto a tu nombre, en tu árbol familiar y en la Crónica.', html: `
      <div class="taller-blason"><div>${R.escudo(b.blason, { tam: 150, titulo: 'Vista previa de tu blasón' })}<button type="button" data-accion="sugerirBlason">${ico('dado')}Al azar</button></div><div>
        <h4>Forma</h4><div class="muestras">${Object.entries(R.formas).map(([k, [t]]) => muestra('forma', k, t)).join('')}</div>
        <h4>Partición</h4><div class="muestras">${Object.entries(R.divisiones).map(([k, [t]]) => muestra('division', k, t)).join('')}</div>
        ${[['c1', 'Campo'], ['c2', 'Segundo esmalte'], ['cf', 'Color de la figura']].map(([k, t]) => `<h4>${t}</h4><div class="muestras">${Object.entries(R.esmaltes).map(([id, [n, color]]) =>
          `<button type="button" class="color" style="background:${color}" data-accion="blason" data-valor="${k}|${id}" aria-pressed="${b.blason[k] === id}" aria-label="${t}: ${n}" title="${n}"></button>`).join('')}</div>`).join('')}
        <h4>Figura</h4><div class="muestras">${Object.entries(R.figuras).map(([k, [t]]) => muestra('figura', k, t)).join('')}</div></div></div>` }),
    () => ({ titulo: 'Tus atributos', texto: `Reparte los puntos: entre ${P.MIN} y ${P.MAX} cada uno. Raza, clase y origen se suman después.`, html: `
      <p>Son ${P.PUNTOS} puntos: 6 ya están puestos (uno en cada atributo). Te ${libres() === 1 ? 'queda' : 'quedan'} <strong>${libres()}</strong> por repartir.</p>
      <div class="fila"><button type="button" data-accion="sugerirPuntos">${ico('estrella')}Repartir según mi clase</button></div>
      <table class="stats"><thead><tr><th>Atributo</th><th>Tus puntos</th><th>Total</th></tr></thead><tbody>${D.stats.map(([id, nombre, ayuda]) => {
        const total = P.statsIniciales(b.puntos, b.razas, b.clase, b.origen)[id];
        return `<tr><th scope="row">${nombre}<small>${ayuda}</small></th><td><button type="button" data-accion="punto" data-valor="${id}" data-delta="-1" aria-label="Quitar ${nombre}" ${b.puntos[id] <= P.MIN ? 'disabled' : ''}>${ico('menos')}</button>
          <b>${b.puntos[id]}</b><button type="button" data-accion="punto" data-valor="${id}" data-delta="1" aria-label="Sumar ${nombre}" ${b.puntos[id] >= P.MAX || !libres() ? 'disabled' : ''}>${ico('mas')}</button></td><td class="total">${total}</td></tr>`;
      }).join('')}</tbody></table>` }),
    () => {
      const c = D.ciudades[b.ciudad];
      const lista = pendientes();
      const cielo = U.estado.mundo.guerras[0];
      return { titulo: 'Antes de nacer', texto: 'Última mirada. Después solo queda vivir.', html: `
        <div class="cartel"><h2>Registro de nacimiento</h2>
        <p><strong>${esc(b.nombre || '—')} ${esc(b.apellido)}</strong>, ${P.nombreRaza(b.razas).toLowerCase()} de ${b.edad} años, ${D.clases[b.clase].nombre.toLowerCase()} de vocación y ${D.oficios.length && b.oficios.length ? b.oficios.join(' y ').toLowerCase() : '—'} de oficio.</p>
        <p>${D.origenes[b.origen].nombre} en ${esc(b.ciudad)}, reino de ${c.reino}. ${esc(apariencia())}.</p>
        <p>Corre el año ${J.fecha(U.estado.mundo.dia).anio} tras la Caída. ${cielo ? `${cielo.a} y ${cielo.b} están en guerra.` : 'Los reinos contienen el aliento.'}</p></div>
        ${legado()}
        <label class="casilla"><input type="checkbox" data-cambio="guia" ${b.guia ? 'checked' : ''}> Jugar el primer día guiado por un mentor</label>
        ${lista.length ? `<p class="alerta">${lista.join(' ')}</p>` : '<p class="alerta">La muerte es definitiva. El mundo seguirá sin ti.</p>'}` };
    },
  ];
  function muestra(campo, k, titulo) {
    return `<button type="button" class="muestra" data-accion="blason" data-valor="${campo}|${k}" aria-pressed="${b.blason[campo] === k}" aria-label="${titulo}" title="${titulo}">${R.escudo({ ...b.blason, [campo]: k }, { tam: 30 })}</button>`;
  }

  function retrato() {
    const stats = P.statsIniciales(b.puntos, b.razas, b.clase, b.origen);
    return `${R.escudo(b.blason, { tam: 96, titulo: 'Tu blasón' })}<h2>${esc(b.nombre || 'Sin nombre')} ${esc(b.apellido)}</h2>
      <dl><dt>Edad</dt><dd>${b.edad} años · cumple el ${b.diaCumple} de ${J.ESTACIONES[b.estacion]}</dd><dt>Raza</dt><dd>${P.nombreRaza(b.razas)}</dd>
      <dt>Clase</dt><dd>${D.clases[b.clase].nombre}</dd><dt>Cuna</dt><dd>${esc(b.ciudad)}</dd><dt>Origen</dt><dd>${D.origenes[b.origen].nombre}</dd>
      <dt>Oficios</dt><dd>${b.oficios.join(', ') || '—'}</dd><dt>Bolsa</dt><dd>${R.dinero(D.origenes[b.origen].cobre, { grande: true })}</dd></dl>
      ${D.stats.map(([id, n]) => `<div class="atributo"><span>${n}</span>${U.barra('xp', stats[id], 14, '')}<b>${stats[id]}</b></div>`).join('')}`;
  }

  U.portada = function () {
    const m = U.estado.mundo;
    return `<main class="portada">
      <div class="heraldo">${R.logo(190)}<h1>ALDORATH</h1>
        <p>Despiertas en un mundo que ya existe, sin nada, y asciendes desde lo más bajo hasta la leyenda. El mundo sigue sin ti.</p>
        <div class="fila centro"><button type="button" class="principal grande" data-accion="comenzar">Nacer en Aldorath</button></div>
        <div class="fila centro">${m.vidas.length ? '<button type="button" data-accion="verCronica">Leer la Crónica</button>' : ''}
          <label class="boton">${ico('pergamino')}Importar una partida<input type="file" accept=".aldorath,.json" data-cambio="importar" hidden></label></div>
        ${A.guardado.datos.slots.some(Boolean) ? `<details class="partidas-portada" ${A.guardado.datos.slots.filter(Boolean).length > 1 ? 'open' : ''}><summary>Tus partidas</summary>${U.panelRanuras()}</details>` : ''}
        <div class="estandartes">${Object.keys(D.reinosInfo).map((r) => R.escudo(R.reinos[r], { tam: 40, titulo: r })).join('')}</div></div>
      <section class="panel antes"><h2>${J.textoFecha(m.dia)}</h2>
        <p class="tenue">${m.vidas.length ? `${m.vidas.length} ${m.vidas.length === 1 ? 'vida ha' : 'vidas han'} pasado antes que esta. El mundo recuerda.` : 'Han pasado más de ocho siglos desde la Caída de Aldor. Esto ocurrió antes de que nacieras.'}</p>
        <ol class="linea-tiempo">${D.historia.slice().reverse().map(([a, t]) => `<li><b>${a < 0 ? `${-a} antes` : a}</b>${t}</li>`).join('')}</ol></section></main>`;
  };

  U.reiniciarCreacion = () => { b = nuevo(); };
  // Con vidas anteriores, se puede cargar con algo suyo o empezar de cero.
  function legado() {
    const H = A.habito;
    const herencias = H.herencias(U.estado);
    if (!herencias.length) return '';
    const opcion = (campo, v, nombre, texto) => `<label class="casilla"><input type="radio" name="${campo}" data-cambio="${campo}" data-valor="${v}" ${(b[campo] || '') === v ? 'checked' : ''}><span><strong>${nombre}</strong> ${esc(texto)}</span></label>`;
    return `<fieldset class="legado"><legend>El legado de tu casa</legend>${opcion('legado', '', 'Desde cero.', 'Nada heredado, como la primera vez.')}${herencias.map((h) => opcion('legado', h.id, `${h.nombre}.`, h.texto)).join('')}</fieldset>
      <fieldset class="legado"><legend>Reto</legend>${opcion('reto', '', 'Ninguno.', '')}${Object.entries(H.RETOS).map(([id, r]) => opcion('reto', id, `${r.nombre}.`, r.texto)).join('')}</fieldset>`;
  }
  act.legado = (v, el) => { b.legado = el.dataset.valor || ''; };
  act.reto = (v, el) => { b.reto = el.dataset.valor || ''; };
  U.vistaCreacion = function () {
    if (!b.empezado) return U.portada();
    const paso = cuerpos[b.paso]();
    const aviso = falta(b.paso);
    const ultimo = b.paso === PASOS.length - 1;
    return `<main class="creacion">
      <ol class="pasos" aria-label="Pasos de creación">${PASOS.map((n, i) => `<li><button type="button" data-accion="paso" data-valor="${i}" class="${i < b.paso && !falta(i) ? 'hecho' : ''}" ${i === b.paso ? 'aria-current="step"' : ''}><b>${i + 1}</b>${n}</button></li>`).join('')}</ol>
      <section class="panel"><h2>${paso.titulo}</h2><p class="tenue">${paso.texto}</p>${paso.html}
        <div class="pie-paso"><button type="button" data-accion="paso" data-valor="${b.paso - 1}">${ico('atras')}${b.paso ? 'Atrás' : 'Portada'}</button>
          <small id="falta">${ultimo ? '' : aviso || ''}</small>
          ${ultimo ? `<button type="button" class="principal grande" data-accion="nacer" ${pendientes().length ? 'disabled' : ''}>Nacer</button>`
    : `<button type="button" class="principal" data-accion="paso" data-valor="${b.paso + 1}" ${aviso ? 'disabled' : ''}>Siguiente ${ico('flecha')}</button>`}</div></section>
      <aside class="panel retrato" id="retrato" aria-label="Tu personaje">${retrato()}</aside></main>`;
  };

  act.comenzar = () => { b.empezado = true; b.paso = 0; window.scrollTo(0, 0); };
  act.paso = (v) => {
    const n = Number(v);
    if (n < 0) b.empezado = false;
    else b.paso = Math.min(PASOS.length - 1, n);
    window.scrollTo(0, 0);
  };
  act.raza = (v) => {
    if (!b.mixta) b.razas = [v];
    else if (b.razas.includes(v)) b.razas = b.razas.filter((r) => r !== v);
    else b.razas = [...b.razas, v].slice(-2);
    if (!b.razas.length) b.razas = [v];
  };
  act.mixta = (v, el) => { b.mixta = el.checked; if (!b.mixta) b.razas = b.razas.slice(0, 1); };
  act.cuna = (v) => { b.ciudad = v; };
  act.origen = (v) => { b.origen = v; };
  act.clase = (v) => { b.clase = v; };
  act.oficio = (v) => {
    if (b.oficios.includes(v)) b.oficios = b.oficios.filter((o) => o !== v);
    else b.oficios = [...b.oficios, v].slice(-2);
  };
  act.genero = (v) => { b.genero = v; };
  act.guia = (v, el) => { b.guia = el.checked; };
  act.diaCumple = (v, el) => { b.diaCumple = Number(el.value); };
  act.estacion = (v, el) => { b.estacion = Number(el.value); };
  act.sugerirNombre = () => {
    const n = A.bautizar(D.ciudades[b.ciudad].reino, Math.random, D.nombres[b.razas[0]]);
    b.nombre = n.nombre;
    b.apellido = n.apellido;
  };
  act.rostro = (v) => { const [k, x] = v.split('|'); b.rostro[k] = x; };
  act.blason = (v) => { const [k, x] = v.split('|'); b.blason = { ...b.blason, [k]: x }; };
  act.sugerirBlason = () => { b.blason = R.de(String(Math.random())); };
  act.punto = (v, el) => {
    const delta = Number(el.dataset.delta);
    const nuevoValor = b.puntos[v] + delta;
    if (nuevoValor >= P.MIN && nuevoValor <= P.MAX && delta <= libres()) b.puntos[v] = nuevoValor;
  };
  act.sugerirPuntos = () => {
    const clave = D.clases[b.clase].statArma;
    b.puntos = { fuerza: 1, agilidad: 1, inteligencia: 1, resistencia: 3, carisma: 1, suerte: 1 };
    b.puntos[clave] = 3;
  };

  // El texto se guarda sin redibujar el paso para no perder el cursor.
  U.escribir = function (campo, valor) {
    b[campo] = campo === 'edad' ? Number(valor) : valor;
    if (campo === 'edad') document.getElementById('edad-valor').textContent = valor;
    const r = document.getElementById('retrato');
    if (r) r.innerHTML = retrato();
    const aviso = falta(b.paso);
    const siguiente = document.querySelector('.pie-paso .principal');
    if (siguiente && b.paso < PASOS.length - 1) siguiente.disabled = Boolean(aviso);
    const nota = document.getElementById('falta');
    if (nota) nota.textContent = aviso || '';
  };

  act.nacer = async () => {
    if (pendientes().length) return undefined;
    J.nacer(U.estado, {
      ...b, apariencia: apariencia(), cumple: b.estacion * 30 + b.diaCumple, rasgosFisicos: { ...b.rostro }, blason: { ...b.blason },
    });
    A.habito.heredar(U.estado, b.legado, b.reto);
    const conGuia = b.guia;
    if (conGuia) A.guia.empezar(U.estado);
    b = nuevo();
    U.vista = 'ciudad';
    await U.guardar();
    U.dibujar();
    window.scrollTo(0, 0);
    // Con guía no hay discursos: se empieza jugando.
    if (conGuia) return 'sin-dibujar';
    const s = U.estado;
    const p = s.personaje;
    const yo = s.mundo.personas[p.personaId];
    const padres = yo.padres.map((id) => s.mundo.personas[id]);
    const familia = padres.every((x) => x.muerto) ? 'No te queda familia: el gremio es lo más parecido que tienes.'
      : `En casa están ${padres.filter((x) => !x.muerto).map((x) => `${x.nombre} (${A.legado.edad(s, x)} años)`).join(' y ')}.`;
    const respuesta = await U.dialogo(`<div class="fila centro">${R.escudo(p.blason, { tam: 80 })}</div><h2>${esc(p.nombre)} ${esc(p.apellido)}</h2>
      <p>${J.textoFecha(s.mundo.dia)}, ${A.tiempo.reloj(s)}. Tienes ${p.edadInicial} años y ${P.dinero(p.cobre)} en la bolsa. ${esc(familia)}</p>
      <p>Te espera una carta. En la plaza verás los lugares de la ciudad y a su gente.</p>`, [['cartas', 'Abrir la carta', 'principal'], ['', 'Ir a la plaza']]);
    if (respuesta === 'cartas') U.vista = 'cartas';
    return undefined;
  };
})();
