// El mundo, el calendario, las acciones del día, la muerte y la Crónica.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = (A.juego = {});

  J.VERSION = 5;
  J.ESTACIONES = ['Primavera', 'Verano', 'Otoño', 'Invierno'];
  J.COSTO_POSADA = 15;

  J.nuevaPartida = () => {
    const s = {
      version: J.VERSION,
      mundo: { dia: 1, tramo: 0, jefesMuertos: {}, cronica: [], vidas: [] },
      personaje: null,
    };
    A.ganchos.mundo.forEach((f) => f(s));
    return s;
  };

  // Todo lo que el mundo hace cuando amanece, contigo o sin ti.
  J.nuevoDia = function (s, contexto = {}) {
    A.ganchos.dia.forEach((f) => f(s, { rng: Math.random, ...contexto }));
  };

  // Año de 120 días: 4 estaciones de 30 (propuesta provisional).
  J.fecha = function (dia) {
    const d = dia - 1;
    return {
      anio: Math.floor(d / 120) + 1,
      estacion: J.ESTACIONES[Math.floor((d % 120) / 30)],
      dia: (d % 30) + 1,
    };
  };
  J.textoFecha = function (dia) {
    const f = J.fecha(dia);
    return `${f.dia} de ${f.estacion}, año ${f.anio}`;
  };

  J.cronica = cronica;
  J.diario = diario;
  function cronica(s, tipo, texto) {
    s.mundo.cronica.push({ dia: s.mundo.dia, tipo, texto });
  }
  function diario(s, texto) {
    const p = s.personaje;
    p.diario.unshift({ dia: s.mundo.dia, texto });
    p.diario.length = Math.min(p.diario.length, 60);
  }

  J.nacer = function (s, opciones) {
    if (s.personaje) throw new Error('Ya hay un personaje vivo.');
    if (!D.ciudades[opciones.ciudad]) throw new Error('Esa ciudad no existe.');
    s.personaje = P.crear(opciones, s.mundo.dia);
    const p = s.personaje;
    A.ganchos.nacer.forEach((f) => f(s));
    cronica(s, 'nacimiento', `${p.nombre}, ${P.nombreRaza(p.razas).toLowerCase()} ${D.clases[p.clase].nombre.toLowerCase()}, empieza su historia en ${p.ciudad}.`);
    diario(s, `Despiertas en ${p.ciudad} sin nada que contar todavía.`);
  };

  J.avanzar = function (s, tramos) {
    for (let i = 0; i < tramos; i += 1) {
      s.mundo.tramo += 1;
      if (s.mundo.tramo > 2) {
        s.mundo.tramo = 0;
        s.mundo.dia += 1;
        J.nuevoDia(s);
      }
    }
  };

  // Dormir lleva a la mañana siguiente. En la posada se recupera todo; en la calle, la mitad.
  J.dormir = function (s, posada) {
    const p = s.personaje;
    if (posada) {
      const costo = Math.round(J.COSTO_POSADA * P.rasgos(p.razas).precio);
      if (p.cobre < costo) return false;
      p.cobre -= costo;
    }
    s.mundo.dia += 1;
    s.mundo.tramo = 0;
    J.nuevoDia(s);
    const parte = posada ? 1 : 0.5;
    p.pv = Math.min(P.pvMax(p), p.pv + Math.ceil(P.pvMax(p) * parte));
    p.mana = Math.min(P.manaMax(p), p.mana + Math.ceil(P.manaMax(p) * parte));
    diario(s, posada ? 'Duermes en la posada y amaneces como nuevo.' : 'Duermes en un portal. El frío no perdona.');
    return true;
  };

  J.esperar = (s) => J.avanzar(s, 1);

  J.pagaTrabajo = function (p, t) {
    return Math.round((t.paga + p.stats[t.stat] * 2) * P.rasgos(p.razas).paga);
  };

  J.trabajar = function (s, id) {
    const p = s.personaje;
    const t = D.trabajos.find((x) => x.id === id);
    if (!t || s.mundo.tramo === 2 && id !== 'taberna' && id !== 'guardia') return null;
    const paga = J.pagaTrabajo(p, t);
    p.cobre += paga;
    const r = P.ganarXP(p, t.xp);
    J.avanzar(s, 1);
    diario(s, `${t.nombre}: ganas ${P.dinero(paga)}.`);
    if (r.subidas) diario(s, `Subes a nivel ${p.nivel}.`);
    return { paga, ...r };
  };

  J.misionesVisibles = function (s) {
    const orden = D.rangos.map((r) => r.id);
    const mio = orden.indexOf(P.rango(s.personaje));
    const reino = D.ciudades[s.personaje.ciudad].reino;
    return D.misiones.filter((m) => orden.indexOf(m.rango) <= mio && (m.reino || 'Aldenmar') === reino
      && !(m.unica && s.mundo.jefesMuertos[m.unica]));
  };

  J.pagaMision = function (p, m) {
    return Math.round(m.paga * P.rasgos(p.razas).paga * (1 + Math.min(0.3, p.stats.carisma * 0.02)) * (1 + P.bonos(p).paga));
  };

  // Pelea y gasta lo que la pelea gasta: vida, maná, pociones, filo y elixires.
  J.pelear = function (s, enemigos, peligro, rng, aliados, opciones) {
    const p = s.personaje;
    const pelea = A.combate.simular(p, enemigos, rng, peligro, aliados, opciones);
    p.pv = pelea.pv;
    p.mana = Math.min(pelea.mana, P.manaMax(p));
    Object.entries(pelea.usadas).forEach(([id, n]) => { if (n) P.agregar(p, id, -n); });
    if (!P.bonos(p).irrompible) p.arma.durabilidad = Math.max(0, p.arma.durabilidad - 1);
    A.ganchos.pelea.forEach((f) => f(s, pelea));
    p.efectos = p.efectos.map((e) => ({ ...e, combates: e.combates - 1 })).filter((e) => e.combates > 0);
    return pelea;
  };

  // Lo que matas queda muerto, aunque luego huyas. Devuelve la experiencia.
  J.cobrarCaidos = function (s, informe, rng) {
    const p = s.personaje;
    let xp = 0;
    informe.pelea.caidos.forEach((tipo) => {
      const e = D.enemigos[tipo];
      xp += e.xp;
      if (e.unico && !s.mundo.jefesMuertos[tipo]) {
        s.mundo.jefesMuertos[tipo] = { por: p.nombre, dia: s.mundo.dia };
        p.hazanas.push(`dar muerte a ${e.nombre}`);
        cronica(s, 'hazana', `${p.nombre} da muerte a ${e.nombre}.`);
      }
      e.botin.forEach(([objeto, pct]) => {
        if (rng() * 100 < pct + p.stats.suerte + P.bonos(p).botin) {
          P.agregar(p, objeto);
          informe.botin.push(objeto);
        }
      });
    });
    return xp;
  };

  J.darXP = function (s, informe, xp) {
    if (!xp) return;
    const r = P.ganarXP(s.personaje, xp);
    informe.xp = r.xp;
    informe.subidas = r.subidas;
    if (r.subidas) diario(s, `Subes a nivel ${s.personaje.nivel}.`);
  };

  J.informe = (mision) => ({ mision, resultado: 'victoria', paga: 0, xp: 0, subidas: 0, botin: [], pelea: null, ascenso: null });

  // Qué especialización toca ahora y qué falta para intentarla.
  J.etapa = function (p) {
    const n = Math.min(3, p.ramas.length + (p.maestria ? 1 : 0));
    const etapa = D.etapas[n];
    if (!etapa) return null;
    const falta = [];
    if (p.nivel < etapa.nivel) falta.push(`nivel ${etapa.nivel}`);
    if (p.repGremio < etapa.rep) falta.push(`${etapa.rep} de reputación`);
    // En la tercera etapa se elige: dominar una senda propia o abrir la tercera.
    const opciones = n === 2 ? D.ramas[p.clase].map((r) => r.id) : D.ramas[p.clase].map((r) => r.id).filter((id) => !p.ramas.includes(id));
    return { ...etapa, indice: n, falta, opciones };
  };

  // La prueba del maestro no mata: si pierdes, sales con un hilo de vida.
  J.prueba = function (s, ramaId, rng = Math.random) {
    const p = s.personaje;
    const etapa = J.etapa(p);
    if (!etapa || etapa.falta.length || !etapa.opciones.includes(ramaId)) return null;
    const rama = D.ramas[p.clase].find((r) => r.id === ramaId);
    const informe = J.informe({ nombre: `Prueba: ${rama.nombre}` });
    informe.prueba = true;
    informe.pelea = J.pelear(s, [etapa.maestro], 1, rng);
    informe.resultado = informe.pelea.resultado;
    J.avanzar(s, 2);
    if (informe.resultado !== 'victoria') {
      p.pv = Math.max(1, p.pv);
      informe.notas = ['El maestro detiene la prueba. Descansa, prepárate y vuelve.'];
      diario(s, `No superas la prueba de ${rama.nombre}.`);
      return informe;
    }
    const antesPV = P.pvMax(p);
    const antesMana = P.manaMax(p);
    const maestria = etapa.indice === 2 && p.ramas.includes(ramaId);
    if (maestria) p.maestria = ramaId;
    else p.ramas.push(ramaId);
    p.pv += P.pvMax(p) - antesPV;
    p.mana += P.manaMax(p) - antesMana;
    const logro = maestria ? `alcanzar la maestría de ${rama.nombre}` : `completar la senda de ${rama.nombre}`;
    p.hazanas.push(logro);
    cronica(s, 'rango', `${p.nombre} logra ${logro}.`);
    diario(s, `Superas la prueba de ${rama.nombre}.`);
    informe.notas = [maestria ? `Ya dominas la senda de ${rama.nombre}.` : `Aprendes ${rama.habilidad.nombre}.`];
    return informe;
  };

  // Resuelve la misión entera. La interfaz guarda ANTES de mostrar la pelea:
  // cerrar la pestaña no salva a nadie.
  J.hacerMision = function (s, id, rng = Math.random) {
    const p = s.personaje;
    const m = J.misionesVisibles(s).find((x) => x.id === id);
    if (!m) return null;
    if (m.soloNoche && s.mundo.tramo !== 2) return null;

    const informe = J.informe(m);
    const rangoAntes = P.rango(p);

    if (m.enemigos.length) {
      informe.pelea = J.pelear(s, m.enemigos, m.peligro || D.rangos.find((r) => r.id === m.rango).peligro, rng);
      informe.resultado = informe.pelea.resultado;
    }

    J.avanzar(s, m.tiempo);

    if (informe.resultado === 'derrota') {
      J.morir(s, m);
      return informe;
    }

    let xp = informe.pelea ? J.cobrarCaidos(s, informe, rng) : 0;

    if (informe.resultado === 'victoria') {
      informe.paga = J.pagaMision(p, m);
      p.cobre += informe.paga;
      p.repGremio += m.rep;
      p.victorias += 1;
      xp += m.xp;
      diario(s, `Misión cumplida: ${m.nombre} (${P.dinero(informe.paga)}).`);
      if (A.mundo) A.mundo.ganarFama(s, D.ciudades[p.ciudad].reino, Math.ceil(m.rep / 2));
    } else {
      p.repGremio = Math.max(0, p.repGremio - Math.ceil(m.rep / 4));
      diario(s, `Te retiras de «${m.nombre}».`);
    }

    J.darXP(s, informe, xp);

    const rangoAhora = P.rango(p);
    if (rangoAhora !== rangoAntes && informe.resultado === 'victoria') {
      informe.ascenso = rangoAhora;
      cronica(s, 'rango', `${p.nombre} asciende a aventurero de rango ${rangoAhora}.`);
      diario(s, `El gremio te asciende a rango ${rangoAhora}.`);
    }
    return informe;
  };

  // Muerte real (§16): el personaje se acaba, el mundo sigue.
  J.morir = morir;
  function morir(s, m, motivo) {
    const p = s.personaje;
    const causa = motivo || (m ? `cayó en «${m.nombre}»` : 'murió');
    cronica(s, 'muerte', `${p.nombre} ${causa}. Tenía nivel ${p.nivel}.`);
    s.mundo.vidas.push({
      nombre: p.nombre, raza: P.nombreRaza(p.razas), clase: D.clases[p.clase].nombre,
      nivel: p.nivel, rango: P.rango(p), nacimiento: p.nacimiento, muerte: s.mundo.dia,
      causa, victorias: p.victorias, hazanas: p.hazanas.slice(),
    });
    A.ganchos.muerte.forEach((f) => f(s, p, causa));
    s.personaje = null;
  }

  // Completa campo por campo cualquier partida, también las de la versión actual.
  J.migrar = function (s) {
    if (!s || typeof s !== 'object' || !s.mundo || !Number.isInteger(s.version) || s.version < 1 || s.version > J.VERSION) return s;
    try {
      if (!s.mundo.jefesMuertos || typeof s.mundo.jefesMuertos !== 'object') s.mundo.jefesMuertos = {};
      (A.ganchos.antes || []).forEach((f) => f(s));
      A.ganchos.mundo.forEach((f) => f(s));
      sanearMundo(s.mundo);
      if (s.personaje) {
        P.completar(s.personaje);
        sanearPersonaje(s);
        A.ganchos.nacer.forEach((f) => f(s, true));
      }
      s.version = J.VERSION;
    } catch (e) {
      s.version = 0; // ilegible: validar la rechazará sin tocar nada más
    }
    return s;
  };

  const objeto = (x) => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
  const guerraSana = (g) => objeto(g) && D.reinosInfo[g.a] && D.reinosInfo[g.b] && Number.isInteger(g.hasta) && Array.isArray(g.apoyo);
  const personaSana = (x) => objeto(x) && Array.isArray(x.padres) && Number.isInteger(x.nacido) && Array.isArray(x.razas) && x.razas.length > 0 && x.razas.every((r) => D.razas[r]);
  const expedicionSana = (e) => {
    const m = objeto(e) && D.mazmorras.find((x) => x.id === e.id);
    return Boolean(m) && Number.isInteger(e.piso) && e.piso >= 0 && e.piso <= m.salas.length;
  };
  const armaSana = (a) => objeto(a) && D.objetos[a.id] && D.objetos[a.id].clase === 'arma' && Array.isArray(D.objetos[a.id].dano) && Number.isFinite(a.durabilidad);
  const armaduraSana = (id) => Boolean(D.objetos[id]) && D.objetos[id].clase === 'armadura';
  const acompananteSano = (m, a) => objeto(a) && Boolean(m.personas[a.id]) && Number.isFinite(a.factor);
  function sanearMundo(m) {
    if (Array.isArray(m.guerras)) m.guerras = m.guerras.filter(guerraSana);
    if (!objeto(m.personas)) return;
    Object.keys(m.personas).forEach((id) => {
      const x = m.personas[id];
      if (!objeto(x)) { delete m.personas[id]; return; }
      x.id = id;
      if (!Array.isArray(x.padres)) x.padres = [];
      if (!Number.isInteger(x.nacido)) x.nacido = m.dia - 30 * 120;
      if (!Array.isArray(x.razas) || !x.razas.length || !x.razas.every((r) => D.razas[r])) x.razas = ['humano'];
      if (!D.clases[x.clase]) x.clase = 'guerrero';
      if (!D.ciudades[x.ciudad]) x.ciudad = Object.keys(D.ciudades)[0];
      if (x.vinculos !== undefined && !objeto(x.vinculos)) x.vinculos = {};
      if (x.recuerdos !== undefined && !Array.isArray(x.recuerdos)) x.recuerdos = [];
    });
  }
  function sanearPersonaje(s) {
    const p = s.personaje;
    const m = s.mundo;
    if (p.expedicion && !expedicionSana(p.expedicion)) p.expedicion = null;
    if (p.expedicion && !(m.saqueo || {})[p.expedicion.id]) {
      m.saqueo = { ...(m.saqueo || {}), [p.expedicion.id]: Array(p.expedicion.piso).fill(m.dia) };
    }
    if (p.acompanante && !acompananteSano(m, p.acompanante)) p.acompanante = null;
    if (p.embarazo && !(objeto(p.embarazo) && m.personas[p.embarazo.con] && Number.isFinite(p.embarazo.dias))) p.embarazo = null;
    if (p.pareja && !m.personas[p.pareja]) { p.pareja = null; p.casado = false; }
    if (Array.isArray(p.companeros)) p.companeros = p.companeros.filter((c) => c && m.personas[c.id]);
    if (!armaSana(p.arma) && D.clases[p.clase]) p.arma = { id: `${D.clases[p.clase].arma}1`, durabilidad: D.objetos[`${D.clases[p.clase].arma}1`].durabilidad };
    if (!armaduraSana(p.armadura)) p.armadura = 'ropa';
  }
  const numeros = (o, claves) => claves.every((k) => Number.isFinite(o[k]));
  function comprobar(s) {
    if (!objeto(s) || s.version !== J.VERSION) return false;
    const m = s.mundo;
    if (!objeto(m) || !Number.isInteger(m.dia) || m.dia < 1 || ![0, 1, 2].includes(m.tramo)) return false;
    if (!Number.isInteger(m.hora) || m.hora < 0 || m.hora > 23) return false;
    if (!['cronica', 'vidas', 'noticias', 'guerras', 'reinos', 'historias', 'clanes'].every((k) => Array.isArray(m[k]))) return false;
    if (!['jefesMuertos', 'personas', 'dueños', 'codice', 'logros', 'arcos', 'plagas'].every((k) => objeto(m[k]))) return false;
    if (!A.ganchos.validar.every((f) => f(s))) return false;
    const p = s.personaje;
    if (p === null) return true;
    if (!objeto(p) || !D.ciudades[p.ciudad] || !D.clases[p.clase] || !D.origenes[p.origen]) return false;
    if (!Array.isArray(p.razas) || !p.razas.length || !p.razas.every((r) => D.razas[r])) return false;
    if (!objeto(p.stats) || !numeros(p.stats, D.stats.map(([id]) => id))) return false;
    if (!numeros(p, ['nivel', 'xp', 'pv', 'mana', 'cobre', 'repGremio', 'fatiga', 'estatus', 'favor', 'ejercito', 'cordura'])) return false;
    if (p.nivel < 1 || p.cobre < 0 || p.repGremio < 0 || !D.estatus[p.estatus]) return false;
    if (!armaSana(p.arma) || !armaduraSana(p.armadura)) return false;
    if (!m.guerras.every(guerraSana) || !Object.values(m.personas).every(personaSana)) return false;
    if (p.expedicion && !expedicionSana(p.expedicion)) return false;
    if (p.acompanante && !acompananteSano(m, p.acompanante)) return false;
    if (p.pareja && !m.personas[p.pareja]) return false;
    if (p.embarazo && !(m.personas[p.embarazo.con] && Number.isFinite(p.embarazo.dias))) return false;
    const listas = ['diario', 'hazanas', 'armasGuardadas', 'armadurasGuardadas', 'recetas', 'oficios', 'cartas', 'ramas', 'efectos', 'tierras', 'companeros', 'bendiciones', 'menores', 'bestias', 'deudas', 'rivales', 'visitadas'];
    if (!listas.every((k) => Array.isArray(p[k]))) return false;
    if (!['mochila', 'oficioXP', 'fama', 'afinidad', 'casas', 'cofre', 'devocion', 'arcos', 'tactica', 'carga'].every((k) => objeto(p[k]))) return false;
    if (!Array.isArray(p.tactica.apagadas) || !numeros(p.tactica, ['pocion', 'retirada'])) return false;
    if (!Object.keys(p.mochila).every((id) => D.objetos[id])) return false;
    if (!p.armasGuardadas.every((a) => a && D.objetos[a.id]) || !p.armadurasGuardadas.every((id) => D.objetos[id])) return false;
    if (!p.ramas.every((id) => D.ramas[p.clase].some((r) => r.id === id))) return false;
    if (!p.efectos.every((e) => e && D.objetos[e.id] && D.objetos[e.id].efecto)) return false;
    if (!p.bendiciones.every((id) => D.diosesMayores.some((d) => d.id === id)) || !p.menores.every((id) => D.diosesMenores.some((d) => d.id === id))) return false;
    if (p.creencia && !D.creencias.some((c) => c.id === p.creencia)) return false;
    if (!m.personas[p.personaId] || !p.companeros.every((c) => c && m.personas[c.id])) return false;
    // Prueba de humo: lo que se calcula en cada pantalla no puede lanzar.
    return Number.isFinite(P.pvMax(p)) && Number.isFinite(P.manaMax(p)) && Boolean(P.rango(p));
  }
  J.validar = function (s) {
    try {
      return comprobar(s);
    } catch (e) {
      return false;
    }
  };
})();
