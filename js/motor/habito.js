// Motivos para volver: encargos del día real, racha, reto de la semana, siguiente paso,
// legado entre generaciones y logros que pagan.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const W = A.mundo;
  const L = A.legado;
  const V = A.vida;
  const M = A.mercado;
  const O = A.oficios;
  const X = A.extras;
  const H = (A.habito = {});

  const ordenRango = (p) => D.rangos.findIndex((r) => r.id === P.rango(p));

  A.ganchos.completar.push((p) => {
    p.contadores = { charlas: 0, recolectas: 0, viajes: 0, ...(p.contadores || {}) };
    p.legado = p.legado || null;
    p.reto = p.reto || null;
  });
  A.ganchos.mundo.push((s) => { s.mundo.habito = s.mundo.habito || null; });

  // Se cuenta lo que haces, sin cambiar cómo se hace.
  const contar = (objeto, metodo, clave, vale = (r) => r !== null && r !== false) => {
    const base = objeto[metodo];
    objeto[metodo] = function (s, ...resto) {
      const r = base.call(this, s, ...resto);
      if (vale(r) && s.personaje && s.personaje.contadores) s.personaje.contadores[clave] += 1;
      return r;
    };
  };
  contar(V, 'hablar', 'charlas');
  contar(L, 'tratar', 'charlas');
  contar(O, 'recolectar', 'recolectas');
  contar(W, 'viajar', 'viajes');

  // ───── El día de verdad ─────
  const vendidos = (p) => Object.values(p.ventas || {}).reduce((a, b) => a + b, 0);
  H.TAREAS = {
    contrato: { texto: (n) => `Gana ${n} ${n === 1 ? 'pelea o contrato' : 'contratos'}`, meta: 2, valor: (p) => p.victorias, vista: 'gremio' },
    venta: { texto: (n) => `Vende ${n} objetos en la plaza`, meta: 4, valor: vendidos, vista: 'mercado' },
    charla: { texto: (n) => `Conversa ${n} veces con la gente`, meta: 3, valor: (p) => p.contadores.charlas, vista: 'gente' },
    recolecta: { texto: (n) => `Sal ${n} veces a recolectar`, meta: 2, valor: (p) => p.contadores.recolectas, vista: 'recolectar' },
    viaje: { texto: () => 'Viaja a otra ciudad', meta: 1, valor: (p) => p.contadores.viajes, vista: 'mapa' },
    practica: { texto: (n) => `Usa tus técnicas ${n} veces`, meta: 8, valor: (p) => Object.values(p.tecnicas || {}).reduce((t, x) => t + (x.usos || 0), 0), vista: 'gremio' },
  };
  H.fecha = (ahora = Date.now()) => {
    const d = new Date(ahora);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const entre = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
  H.semanaDe = (ahora = Date.now()) => Math.floor((Date.parse(`${H.fecha(ahora)}T00:00:00Z`) / 86400000 + 3) / 7);
  H.reto = function (semana) {
    const mercancias = Object.keys(D.mercancias).filter((id) => !D.mercancias[id].soloMercader);
    const mercancia = mercancias[(semana * 7) % mercancias.length];
    const ciudad = D.capitales[(semana * 5) % D.capitales.length];
    return { semana, mercancia, ciudad, texto: `Reto de la semana: ${D.mercancias[mercancia].nombre} se paga un cuarto más en ${ciudad}.` };
  };

  // Pone al día los encargos. Devuelve el regalo de la racha si hoy es un día nuevo.
  H.hoy = function (s, ahora = Date.now()) {
    const p = s.personaje;
    if (!p) return null;
    const fecha = H.fecha(ahora);
    s.mundo.retoSemanal = H.reto(H.semanaDe(ahora));
    const h = s.mundo.habito;
    if (h && h.fecha === fecha && h.quien === p.personaId) return null;
    const hueco = h ? entre(h.fecha, fecha) : null;
    // Cambiar de heredero el mismo día no reparte encargos ni regalo otra vez.
    if (h && hueco <= 0) {
      h.quien = p.personaId;
      h.encargos = repartir(p, fecha);
      return null;
    }
    let racha = 1;
    let congelado = false;
    if (h && hueco === 1) { racha = h.racha + 1; congelado = h.congelado; }
    // Un día suelto no rompe la racha: se congela una vez.
    else if (h && hueco === 2 && !h.congelado) { racha = h.racha + 1; congelado = true; }
    if (racha % 7 === 1) congelado = false;
    const dia = ((racha - 1) % 7) + 1;
    const cobre = (1 + ordenRango(p)) * 15 * dia * (dia === 7 ? 3 : 1);
    p.cobre += cobre;
    if (dia === 7) P.agregar(p, 'pocion_mayor', 1);
    s.mundo.habito = { fecha, quien: p.personaId, racha, congelado, mejor: Math.max(racha, h ? h.mejor || 0 : 0), encargos: repartir(p, fecha) };
    return { cobre, racha, dia, pocion: dia === 7 };
  };
  function repartir(p, fecha) {
    const ids = Object.keys(H.TAREAS);
    let n = [...`${fecha}${p.personaId}`].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 100003, 7);
    const salida = [];
    while (salida.length < 3) {
      n = (n * 31 + 17) % 100003;
      const id = ids.splice(n % ids.length, 1)[0];
      salida.push({ id, base: H.TAREAS[id].valor(p), cobrado: false });
    }
    return salida;
  }
  H.encargos = (s) => {
    const p = s.personaje;
    const h = s.mundo.habito;
    if (!p || !h || h.quien !== p.personaId) return [];
    return h.encargos.map((e, i) => {
      const t = H.TAREAS[e.id];
      const hecho = Math.max(0, Math.min(t.meta, t.valor(p) - e.base));
      return { i, texto: t.texto(t.meta), vista: t.vista, hecho, meta: t.meta, listo: hecho >= t.meta && !e.cobrado, cobrado: e.cobrado, premio: (1 + ordenRango(p)) * 60 };
    });
  };
  H.cobrar = function (s, i) {
    const e = H.encargos(s)[i];
    if (!e || !e.listo) return null;
    s.mundo.habito.encargos[i].cobrado = true;
    s.personaje.cobre += e.premio;
    s.personaje.repGremio += 3;
    return `Encargo cumplido: ${P.dinero(e.premio)}.`;
  };
  const precioBase = W.precioBase;
  W.precioBase = function (s, id, c) {
    const v = precioBase(s, id, c);
    const r = s.mundo.retoSemanal;
    return r && r.mercancia === id && r.ciudad === c ? Math.round(v * 1.25) : v;
  };

  // ───── El siguiente paso, siempre a la vista ─────
  H.pasos = function (s) {
    const p = s.personaje;
    const lista = [];
    if (p.puntosLibres) lista.push({ texto: `Reparte ${p.puntosLibres} ${p.puntosLibres === 1 ? 'punto' : 'puntos'} de atributo`, vista: 'ficha', avance: 1 });
    if (p.cartas.length) lista.push({ texto: `Responde ${p.cartas.length === 1 ? 'una carta' : `${p.cartas.length} cartas`}`, vista: 'cartas', avance: 0.95 });
    lista.push({ texto: `Nivel ${p.nivel + 1}: faltan ${P.xpParaSubir(p.nivel) - p.xp} de experiencia`, vista: 'gremio', avance: p.xp / P.xpParaSubir(p.nivel) });
    const siguiente = D.rangos[ordenRango(p) + 1];
    if (siguiente) lista.push({ texto: `Rango ${siguiente.id}: ${siguiente.rep} de reputación y nivel ${siguiente.nivel}`, vista: 'gremio', avance: Math.min(1, p.repGremio / siguiente.rep, p.nivel / siguiente.nivel) });
    const amigo = Object.entries(p.afinidad).map(([id, n]) => ({ x: s.mundo.personas[id], n }))
      .filter((a) => a.x && !a.x.muerto && !a.x.jugador && a.n >= 20 && a.n < 80).sort((a, b) => b.n - a.n)[0];
    if (amigo) {
      const meta = [35, 60, 80].find((m) => m > amigo.n);
      lista.push({ texto: `${amigo.x.nombre}: afinidad ${amigo.n} de ${meta} (${meta === 35 ? 'te acompañará' : meta === 60 ? 'podrá ser tu pareja' : 'habrá boda'})`, vista: 'gente', avance: amigo.n / meta });
    }
    const ruina = A.prehistoria.puedeVisitar(s);
    if (ruina) lista.push({ texto: `En ${p.ciudad} queda un rastro del pasado sin visitar`, vista: 'codice', avance: 0.5 });
    return lista.sort((a, b) => b.avance - a.avance).slice(0, 3);
  };

  // ───── Mientras no estabas ─────
  H.novedades = function (s, desde) {
    const p = s.personaje;
    if (!p) return s.mundo.noticias.filter((n) => n.dia > desde).slice(0, 4).map((n) => n.texto);
    const yo = s.mundo.personas[p.personaId];
    const mios = s.mundo.historias.filter((h) => h.dia > desde && h.ids.some((id) => {
      const x = s.mundo.personas[id];
      return x && ((p.afinidad[id] || 0) >= 20 || L.sonParientes(s, yo, x));
    })).slice(0, 4);
    const mundo = s.mundo.noticias.filter((n) => n.dia > desde).slice(0, 3);
    const vecinos = s.mundo.historias.filter((h) => h.dia > desde && h.ciudad === p.ciudad && !mios.includes(h)).slice(0, Math.max(0, 3 - mios.length));
    return [...mios, ...vecinos, ...mundo].map((n) => n.texto);
  };
  // La casa y el oficio trabajan contigo fuera: algo más de la mitad de lo que harías.
  H.negocio = function (s, dias) {
    const p = s.personaje;
    if (!p || !Object.keys(p.casas).length) return 0;
    const total = Math.round(p.oficios.reduce((t, o) => t + (O.nivel(p, o) + 1) * 14, 0) * Math.min(4, dias) * 0.6);
    p.cobre += total;
    return total;
  };
  const volver = W.alVolver;
  W.alVolver = function (s, ahora, rng) {
    const desde = s.mundo.dia;
    const r = volver(s, ahora, rng);
    if (!r) return r;
    r.negocio = H.negocio(s, r.dias);
    r.ganado += r.negocio;
    r.novedades = H.novedades(s, desde);
    return r;
  };

  // ───── Legado: morir hace un poco más fuerte a la casa ─────
  const EPITAFIOS = [
    (v) => `Vivió ${v.edad} años y ${v.causa}.`, (v) => `Aquí descansa ${v.nombre}, ${v.clase.toLowerCase()} de rango ${v.rango}: ${v.causa}.`,
    (v) => `${v.edad} años le bastaron para ${v.hazanas.length ? v.hazanas[v.hazanas.length - 1].toLowerCase() : 'dejar quien le recuerde'}.`,
  ];
  A.ganchos.muerte.unshift((s, p) => {
    const v = s.mundo.vidas[s.mundo.vidas.length - 1];
    if (!v) return;
    const yo = s.mundo.personas[p.personaId];
    v.edad = yo ? Math.floor((s.mundo.dia - yo.nacido) / 120) : p.edadInicial;
    v.apellido = p.apellido;
    v.cobre = p.cobre;
    v.dias = s.mundo.dia - p.nacimiento;
    const stat = Object.entries(p.stats).sort((a, b) => b[1] - a[1])[0][0];
    v.legado = { renombre: Math.max(0, D.rangos.findIndex((r) => r.id === v.rango)), arma: { id: p.arma.id, bono: p.arma.bono || 0, nombre: P.nombreArma(p.arma) }, stat, mercader: p.oficios.includes('Mercader') };
    v.epitafio = EPITAFIOS[s.mundo.vidas.length % EPITAFIOS.length](v);
  });
  H.herencias = function (s) {
    const v = [...s.mundo.vidas].reverse().find((x) => x.legado);
    if (!v) return [];
    const stat = D.stats.find((x) => x[0] === v.legado.stat)[1];
    return [
      { id: 'renombre', nombre: 'El nombre', texto: `El renombre de ${v.nombre} te abre puertas: +${10 + v.legado.renombre * 10} de fama en todos los reinos.` },
      { id: 'reliquia', nombre: 'El arma', texto: `Recibes ${v.legado.arma.nombre}, aunque quizá aún no sepas usarla.` },
      { id: 'sangre', nombre: 'La sangre', texto: `Heredas su don: ${stat} +2.` },
    ];
  };
  H.RETOS = { hierro: { nombre: 'Dinastía de hierro', texto: 'No podrás comprar armas. Si llegas a rango C, la casa recibe 30 lunas.', premio: 3000 } };
  H.heredar = function (s, eleccion, reto) {
    const p = s.personaje;
    const v = [...s.mundo.vidas].reverse().find((x) => x.legado);
    if (reto && H.RETOS[reto] && !p.reto) p.reto = { id: reto, cumplido: false };
    // El legado se recibe una sola vez, al nacer.
    if (p.legado || !v || !H.herencias(s).some((h) => h.id === eleccion)) return false;
    const conLegado = s.mundo.vidas.filter((x) => x.legado);
    p.legado = { tipo: eleccion, de: v.nombre, generaciones: Math.min(5, conLegado.length), mercaderes: Math.min(3, conLegado.filter((x) => x.legado.mercader).length) };
    if (eleccion === 'renombre') Object.keys(D.reinosInfo).forEach((r) => W.ganarFama(s, r, 10 + v.legado.renombre * 10));
    if (eleccion === 'sangre') p.stats[v.legado.stat] += 2;
    if (eleccion === 'reliquia') {
      const o = D.objetos[v.legado.arma.id];
      if (o) p.armasGuardadas.push({ id: v.legado.arma.id, durabilidad: o.durabilidad, bono: v.legado.arma.bono || undefined, nombre: v.legado.arma.nombre });
    }
    J.diario(s, `Cargas con el legado de ${v.nombre}.`);
    return true;
  };
  A.ganchos.bonos.push((p) => {
    if (!p.legado) return [];
    return [{ xp: 0.02 * p.legado.generaciones, precio: -0.03 * p.legado.mercaderes }];
  });
  const esArma = (id) => D.objetos[id] && D.objetos[id].clase === 'arma';
  H.vetado = (p, id) => Boolean(p.reto && p.reto.id === 'hierro' && esArma(id));
  const comprar = P.comprar;
  P.comprar = (p, id, ...r) => (H.vetado(p, id) ? false : comprar(p, id, ...r));
  const enPuesto = M.comprar;
  M.comprar = (s, puesto, id) => (H.vetado(s.personaje, id) ? false : enPuesto(s, puesto, id));
  A.ganchos.dia.push((s) => {
    const p = s.personaje;
    if (!p || !p.reto || p.reto.cumplido || ordenRango(p) < 3) return;
    p.reto.cumplido = true;
    p.cobre += H.RETOS[p.reto.id].premio;
    J.cronica(s, 'hazana', `${p.nombre} cumple el reto «${H.RETOS[p.reto.id].nombre}».`);
    p.reto.id = 'cumplido';
  });

  // Al amanecer, ningún cambio de bonos deja la vida o el maná por encima de su tope.
  A.ganchos.dia.push((s) => {
    const p = s.personaje;
    if (!p) return;
    p.pv = Math.min(p.pv, P.pvMax(p));
    p.mana = Math.min(p.mana, P.manaMax(p));
  });

  // ───── Logros que pagan ─────
  const revisar = X.revisar;
  X.revisar = function (s) {
    const nuevos = revisar(s);
    if (s.personaje) nuevos.forEach((l) => { s.personaje.cobre += l.premio || 100; });
    return nuevos;
  };
})();
