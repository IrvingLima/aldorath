// Gente que es persona (tenderos, maestros y quienes tienen historia), huellas de tus decisiones,
// reencuentros y la regla de que una sentencia se cumple en cuanto acabas lo que hacías.
// Se carga el último: envuelve las acciones de los demás sistemas.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const T = A.tiempo;
  const W = A.mundo;
  const L = A.legado;
  const V = A.vida;
  const M = A.mercado;
  const H = (A.historias = {});
  const ANIO = 120;

  A.ganchos.completar.push((p) => { p.peticiones = p.peticiones || {}; p.reencuentros = p.reencuentros || {}; });
  A.ganchos.mundo.push((s) => { s.mundo.huellas = s.mundo.huellas || []; });

  // ───── Personas que no cambian de oficio ni de ciudad ─────
  const OFICIO_PUESTO = { armero: 'Herrero', peletero: 'Peletero', botica: 'Alquimista', cacharrero: 'Mercader', librero: 'Mercader', ambulante: 'Mercader' };
  // Si alguien ya respondía por ese nombre allí, es el vecino anónimo quien se rebautiza.
  function liberar(s, ciudad, nombre) {
    Object.values(s.mundo.personas).filter((x) => !x.muerto && !x.jugador && !x.fijo && x.ciudad === ciudad && x.nombre === nombre).forEach((x) => {
      const p = s.personaje;
      if (p && p.afinidad[x.id]) return;
      x.nombre = L.bautizo(s, ciudad, x.razas[0], Math.random, x.genero).nombre;
    });
  }
  function fija(s, ciudad, datos) {
    liberar(s, ciudad, datos.nombre);
    const n = T.mezcla(`${ciudad}${datos.nombre}${datos.apellido}`);
    const raza = n % 3 ? 'humano' : Object.keys(D.razas)[n % Object.keys(D.razas).length];
    const edad = datos.edad || 24 + (n % 34);
    const x = L.crearPersona(s, {
      razas: [raza], clase: Object.keys(D.clases)[n % 8], oficio: datos.oficio || D.oficios[n % D.oficios.length], caracter: D.caracteres[n % D.caracteres.length],
      talento: D.talentos[n % D.talentos.length].id, ciudad, nivel: 3 + (n % 12), fijo: true, ...datos, nacido: s.mundo.dia - edad * ANIO - (n % ANIO),
    });
    delete x.edad;
    return V.animar(x);
  }
  H.poblar = function (s) {
    if (s.mundo.conHistoria) return;
    s.mundo.conHistoria = true;
    Object.keys(D.ciudades).forEach((c) => {
      M.TIPOS.forEach((t) => {
        const [nombre, ...resto] = M.tendero(c, t.id).split(' ');
        fija(s, c, { nombre, apellido: resto.join(' '), puesto: t.id, titulo: `Atiende ${t.nombre.toLowerCase()}`, oficio: OFICIO_PUESTO[t.id] });
      });
    });
    D.maestros.forEach((m) => {
      const [nombre, ...resto] = m.nombre.split(' ');
      fija(s, m.ciudad, { nombre, apellido: resto.join(' '), maestro: m.nombre, titulo: `Maestro, ${m.apodo}`, nivel: 30 });
    });
    D.conHistoria.forEach((h) => {
      fija(s, h.ciudad, { nombre: h.nombre, apellido: h.apellido, genero: h.genero, edad: h.edad, titulo: h.titulo, historia: h.id });
    });
  };
  const poblar = V.poblar;
  V.poblar = function (s, rng) {
    poblar(s, rng);
    H.poblar(s);
  };
  // Cada cual en su puesto a sus horas.
  const lugar = V.lugar;
  V.lugar = function (s, x) {
    const h = s.mundo.hora;
    if (x.puesto) {
      const t = M.TIPOS.find((q) => q.id === x.puesto);
      if (t && h >= t.abre && h < t.cierra) return 'mercado';
    }
    if (x.maestro) {
      const m = D.maestros.find((q) => q.nombre === x.maestro);
      if (m && A.tecnicas.presente(s, m)) return 'gremio';
    }
    return lugar(s, x);
  };

  // ───── Peticiones de quienes tienen historia ─────
  H.de = (x) => x && x.historia && D.conHistoria.find((h) => h.id === x.historia);
  H.premio = (h) => Math.round(D.objetos[h.objeto].precio * h.n * 2.5 + 120);
  H.puedeCumplir = (s, id) => {
    const p = s.personaje;
    const x = s.mundo.personas[id];
    const h = H.de(x);
    return Boolean(p && h && !x.muerto && x.ciudad === p.ciudad && !p.peticiones[h.id] && (p.mochila[h.objeto] || 0) >= h.n);
  };
  H.cumplir = function (s, id) {
    if (!H.puedeCumplir(s, id)) return null;
    const p = s.personaje;
    const x = s.mundo.personas[id];
    const h = H.de(x);
    P.agregar(p, h.objeto, -h.n);
    p.cobre += H.premio(h);
    p.peticiones[h.id] = s.mundo.dia;
    p.afinidad[id] = Math.min(100, (p.afinidad[id] || 0) + 30);
    p.contacto[id] = s.mundo.dia;
    p.repGremio += 8;
    W.ganarFama(s, W.reinoDe(p.ciudad), 12);
    V.recordar(s, x, 'Le echaste una mano cuando importaba.');
    V.contar(s, x.ciudad, `${L.nombreCompleto(x)}: ${h.final}`, [id]);
    J.cronica(s, 'hazana', `${p.nombre} ayuda a ${L.nombreCompleto(x)} en ${x.ciudad}.`);
    J.pasarHoras(s, 1);
    return `${h.final} (${P.dinero(H.premio(h))})`;
  };

  // ───── Huellas: lo que decides se queda en el mundo ─────
  const decidir = A.extras.decidir;
  A.extras.decidir = function (s, id, opcion) {
    const r = decidir(s, id, opcion);
    const efecto = r && D.huellas[id] && D.huellas[id][opcion];
    if (!efecto) return r;
    if (efecto.fama) W.ganarFama(s, efecto.fama[0], efecto.fama[1]);
    if (efecto.gobernante) s.mundo.gobernantes[efecto.gobernante[0]] = efecto.gobernante[1];
    s.mundo.huellas.push({ dia: s.mundo.dia, arco: id, texto: efecto.noticia, precio: efecto.precio || null });
    W.noticia(s, efecto.noticia, true);
    return r;
  };
  const precio = W.precioBase;
  W.precioBase = function (s, id, c) {
    const v = precio(s, id, c);
    const f = (s.mundo.huellas || []).reduce((t, h) => (h.precio && h.precio.ciudad === c && h.precio.mercancia === id ? t * h.precio.factor : t), 1);
    return f === 1 ? v : Math.round(v * f);
  };

  // ───── Reencuentros con tu propia sangre ─────
  H.reencuentro = function (s) {
    const p = s.personaje;
    if (!p) return null;
    const m = s.mundo.personas;
    const anterior = (x) => x.padres.map((i) => m[i]).find((q) => q && q.jugador && q.id !== p.personaId);
    const x = Object.values(m).find((q) => !q.muerto && !q.jugador && q.ciudad === p.ciudad && !p.reencuentros[q.id] && anterior(q));
    if (!x) return null;
    p.reencuentros[x.id] = s.mundo.dia;
    p.afinidad[x.id] = Math.max(p.afinidad[x.id] || 0, 15);
    return `En ${p.ciudad} vive ${L.nombreCompleto(x)}, descendiente de ${anterior(x).nombre}.`;
  };
  const viajar = W.viajar;
  W.viajar = function (s, destino, rng) {
    const informe = viajar(s, destino, rng);
    if (informe && s.personaje) {
      const nota = H.reencuentro(s);
      if (nota) {
        informe.notas.push(nota);
        J.diario(s, nota);
        W.noticia(s, nota);
      }
    }
    return informe;
  };

  // ───── La sentencia no espera a que te acuestes ─────
  // Se cumple al terminar la acción más externa que haya hecho pasar el tiempo.
  let hondo = 0;
  // Solo las acciones: consultar algo para pintarlo nunca mata a nadie.
  const ACCIONES = [
    [J, 'pasarHoras avanzar nuevoDia dormir esperar trabajar hacerMision prueba'], [W, 'viajar salir bajar cazarJefe arena torneo repetir pasarDias alVolver'],
    [L, 'tratar casar buscarHijo accionReino misionCorona asistirCorte'], [A.sociedad, 'devocion ofrendaMenor protectorLocal misionClan reclutar conquistar'],
    [A.oficios, 'recolectar fabricar'], [A.extras, 'avanzarHistoria decidir taberna'], [V, 'hablar retar responder'], [A.tecnicas, 'estudiar entrenar leer'],
    [M, 'vender'], [A.guia, 'paso diaTranquilo'], [T, 'esperarApertura'], [A.prehistoria, 'visitar'], [H, 'cumplir'],
  ];
  ACCIONES.forEach(([sistema, nombres]) => nombres.split(' ').forEach((nombre) => {
    const f = sistema[nombre];
    if (typeof f !== 'function') return;
    sistema[nombre] = function (...args) {
      const s = args[0];
      hondo += 1;
      try {
        return f.apply(this, args);
      } finally {
        hondo -= 1;
        if (!hondo && s && s.personaje && s.personaje.sentencia) J.cumplirSentencia(s);
      }
    };
  }));
})();
