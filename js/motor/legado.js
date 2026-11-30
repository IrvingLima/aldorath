// Legado: gente del mundo, familia, casa, estatus, herencia y reinos propios (§15–§17).
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const T = A.tiempo;
  const W = A.mundo;
  const L = (A.legado = {});

  const ANIO = 120;
  L.MAYORIA = 14;
  L.VIDA = { humano: 70, elfo: 400, enano: 200, bestia: 60, demonio: 150, draconiano: 180, goblin: 50 };
  const APELLIDOS = ['del Vado', 'Piedrablanca', 'Sotorojo', 'de la Marca', 'Hierroviejo', 'Lunaclara', 'Torrealta', 'Cardenal', 'Brezal', 'Salmuera'];
  const elegir = (rng, lista) => lista[Math.floor(rng() * lista.length)];
  const clases = () => Object.keys(D.clases);

  A.ganchos.mundo.push((s) => {
    const m = s.mundo;
    m.personas = m.personas || {};
    m.siguienteId = m.siguienteId || 1;
    m.reinos = m.reinos || [];
  });
  A.ganchos.completar.push((p) => {
    p.afinidad = p.afinidad || {};
    p.visto = p.visto || {};
    p.pareja = p.pareja || null;
    p.casado = p.casado || false;
    p.embarazo = p.embarazo || null;
    p.casas = p.casas || {};
    p.cofre = p.cofre || {};
    p.estatus = p.estatus || 0;
    p.favor = p.favor || 0;
    p.tierras = p.tierras || [];
    p.ejercito = p.ejercito || 0;
    p.companeros = p.companeros || [];
    p.corte = p.corte || 0;
    p.sentencia = p.sentencia || null;
    p.contacto = p.contacto || {};
    p.intentoHijo = p.intentoHijo || 0;
  });

  L.edad = (s, x) => Math.floor(((x.muerto || s.mundo.dia) - x.nacido) / ANIO);
  L.persona = (s, id) => s.mundo.personas[id];
  L.nombreCompleto = (x) => `${x.nombre}${x.apellido ? ` ${x.apellido}` : ''}`;
  L.esperanza = (razas) => Math.round(razas.reduce((t, r) => t + L.VIDA[r], 0) / razas.length);

  function crearPersona(s, datos) {
    const id = `n${s.mundo.siguienteId}`;
    s.mundo.siguienteId += 1;
    s.mundo.personas[id] = {
      id, apellido: '', padres: [], pareja: null, muerto: null, jugador: false, nivel: 1, estatus: 0, causa: '', ...datos,
    };
    return s.mundo.personas[id];
  }
  L.crearPersona = crearPersona;

  // Un nombre que nadie lleve ya en esa ciudad ni en tu familia, y un nombre completo único en el mundo.
  L.bautizo = function (s, ciudad, raza, rng, genero = null) {
    const gente = Object.values(s.mundo.personas);
    const p = s.personaje;
    const yo = p && s.mundo.personas[p.personaId];
    const ocupados = new Set(gente.filter((q) => q.jugador || (!q.muerto && q.ciudad === ciudad) || (yo && L.sonParientes(s, yo, q))).map((q) => q.nombre));
    const vetados = new Set(gente.filter((q) => q.jugador).map((q) => q.apellido));
    const completos = new Set(gente.map((q) => `${q.nombre} ${q.apellido}`));
    let b;
    for (let i = 0; i < 20; i += 1) {
      b = A.bautizar(D.ciudades[ciudad].reino, rng, D.nombres[raza], ocupados, vetados, genero);
      if (!completos.has(`${b.nombre} ${b.apellido}`)) break;
      ocupados.add(b.nombre);
    }
    return b;
  };

  // ───── Parentesco: hasta los abuelos de cada lado ─────
  function antepasados(s, x) {
    const r = new Set();
    (x.padres || []).forEach((i) => {
      r.add(i);
      const q = s.mundo.personas[i];
      if (q) (q.padres || []).forEach((j) => r.add(j));
    });
    return r;
  }
  L.sonParientes = function (s, a, b) {
    const x = antepasados(s, a);
    const y = antepasados(s, b);
    return x.has(b.id) || y.has(a.id) || [...x].some((i) => y.has(i));
  };
  // Familia, pareja o compañía de quien juegas.
  L.esCercano = function (s, x) {
    const p = s.personaje;
    const yo = p && s.mundo.personas[p.personaId];
    if (!yo) return false;
    return p.pareja === x.id || p.companeros.some((c) => c.id === x.id) || L.sonParientes(s, yo, x);
  };
  L.esNotable = (s, x) => Boolean(x.realeza || (x.rep || 0) >= 1500 || (s.personaje && (s.personaje.afinidad[x.id] || 0) >= 35) || L.esCercano(s, x));

  // La única puerta por la que muere la gente del mundo.
  L.morirNPC = function (s, x, causa) {
    if (!x || x.muerto || x.jugador) return false;
    const p = s.personaje;
    const cercano = L.esCercano(s, x);
    const notable = cercano || L.esNotable(s, x);
    x.muerto = s.mundo.dia;
    x.causa = causa;
    const viudo = x.pareja && s.mundo.personas[x.pareja];
    if (viudo && viudo.pareja === x.id) viudo.pareja = null;
    if (p) {
      if (p.pareja === x.id) {
        p.pareja = null;
        p.casado = false;
        const yo = s.mundo.personas[p.personaId];
        if (yo) yo.pareja = null;
      }
      p.companeros = p.companeros.filter((c) => c.id !== x.id);
      if (p.acompanante && p.acompanante.id === x.id) p.acompanante = null;
      // Sin esa persona puede bajar el tope: la vida no queda por encima.
      p.pv = Math.min(p.pv, P.pvMax(p));
      p.mana = Math.min(p.mana, P.manaMax(p));
    }
    if (cercano) {
      J.cronica(s, 'muerte', `${L.nombreCompleto(x)} muere ${causa}.`);
      J.diario(s, `${x.nombre} ha muerto ${causa}.`);
    } else if (notable && p) J.cronica(s, 'mundo', `Muere ${L.nombreCompleto(x)} ${causa}.`);
    return true;
  };

  function azar(s, ciudad, rng, extra = {}) {
    const raza = rng() < 0.45 ? 'humano' : elegir(rng, Object.keys(D.razas));
    const genero = rng() < 0.5 ? 'mujer' : 'hombre';
    const b = L.bautizo(s, ciudad, raza, rng, genero);
    return crearPersona(s, {
      nombre: b.nombre, apellido: b.apellido, genero, razas: [raza], clase: elegir(rng, clases()),
      oficio: elegir(rng, D.oficios), caracter: elegir(rng, D.caracteres), talento: elegir(rng, D.talentos).id, ciudad,
      nacido: s.mundo.dia - (18 + Math.floor(rng() * 17)) * ANIO, nivel: 1 + Math.floor(rng() * 8), ...extra,
    });
  }

  A.ganchos.nacer.push((s) => {
    const p = s.personaje;
    if (p.personaId) return;
    p.apellido = p.apellido || elegir(Math.random, APELLIDOS);
    p.personaId = crearPersona(s, {
      nombre: p.nombre, apellido: p.apellido, razas: p.razas.slice(), clase: p.clase, ciudad: p.ciudad, blason: p.blason,
      // El cumpleaños elegido es un día del año; si no se elige, queda a media vida del último.
      nacido: s.mundo.dia - (p.edadInicial || 18) * ANIO - (p.cumple ? (((s.mundo.dia - p.cumple) % ANIO) + ANIO) % ANIO : 47),
      jugador: true,
    }).id;
  });

  // Las seis caras conocidas de cada ciudad, más quien viva allí de tu familia.
  L.vecinos = function (s, rng = Math.random) {
    const c = s.personaje.ciudad;
    const aqui = () => Object.values(s.mundo.personas).filter((x) => !x.muerto && !x.jugador && x.ciudad === c && L.edad(s, x) >= L.MAYORIA);
    for (let n = aqui().filter((x) => !x.realeza).length; n < 6; n += 1) azar(s, c, rng);
    if (D.capitales.includes(c) && !aqui().some((x) => x.realeza)) {
      const titulo = c === 'Veylmar' ? 'Heredero pirata' : 'Heredero de la corona';
      azar(s, c, rng, { realeza: true, caracter: 'orgulloso', apellido: `de ${D.ciudades[c].reino}`, titulo, nacido: s.mundo.dia - (18 + Math.floor(rng() * 8)) * ANIO });
    }
    return aqui();
  };

  // ───── Afinidad, pareja y matrimonio ─────
  L.puedeTratar = (s, id) => s.personaje.visto[id] !== s.mundo.dia;
  L.TRATOS = { charlar: { costo: 0, base: 5, minimo: 0 }, regalar: { costo: 80, base: 10, minimo: 0 }, cita: { costo: 200, base: 15, minimo: 30 } };

  L.tratar = function (s, id, trato, rng = Math.random) {
    const p = s.personaje;
    const x = L.persona(s, id);
    const t = L.TRATOS[trato];
    if (!x || x.muerto || x.ciudad !== p.ciudad || !t || !L.puedeTratar(s, id)) return null;
    const actual = p.afinidad[id] || 0;
    if (p.cobre < t.costo || actual < t.minimo) return null;
    if (x.realeza && p.estatus < 6) return null;
    p.cobre -= t.costo;
    p.visto[id] = s.mundo.dia;
    const sube = Math.max(1, Math.round(t.base * (0.7 + p.stats.carisma * 0.03 + rng() * 0.4)));
    p.afinidad[id] = Math.min(100, actual + sube);
    p.contacto[id] = s.mundo.dia;
    const comp = p.companeros.find((c) => c.id === id);
    if (comp && trato !== 'charlar') comp.lealtad = Math.min(100, comp.lealtad + (trato === 'regalar' ? 4 : 6));
    J.pasarHoras(s, trato === 'cita' ? 3 : 1);
    return sube;
  };

  const esFamilia = (p, x) => x.padres.includes(p.personaId);
  L.ESTATUS_REAL = 6;
  // Quién vendría a tu boda: tu gente en la ciudad.
  L.invitados = (s) => {
    const p = s.personaje;
    const yo = L.persona(s, p.personaId);
    return Object.values(s.mundo.personas).filter((q) => !q.muerto && !q.jugador && q.id !== p.pareja && q.ciudad === p.ciudad && L.edad(s, q) >= L.MAYORIA
      && ((p.afinidad[q.id] || 0) >= 35 || L.sonParientes(s, yo, q))).slice(0, 8);
  };
  L.emparejar = function (s, id) {
    const p = s.personaje;
    const x = L.persona(s, id);
    if (!x || x.muerto || p.pareja || x.pareja || (p.afinidad[id] || 0) < 60) return false;
    const yo = L.persona(s, p.personaId);
    if (!yo || L.sonParientes(s, yo, x) || L.edad(s, x) < 18 || (x.realeza && p.estatus < L.ESTATUS_REAL)) return false;
    p.pareja = id;
    x.pareja = p.personaId;
    L.persona(s, p.personaId).pareja = id;
    J.diario(s, `${x.nombre} y tú ahora sois pareja.`);
    return true;
  };

  L.COSTO_BODA = 600;
  L.casar = function (s) {
    const p = s.personaje;
    const x = p.pareja && L.persona(s, p.pareja);
    if (!x || !L.persona(s, p.personaId) || x.muerto || p.casado || (p.afinidad[x.id] || 0) < 80 || p.cobre < L.COSTO_BODA || x.ciudad !== p.ciudad) return false;
    if (x.realeza && p.estatus < L.ESTATUS_REAL) return false;
    const invitados = L.invitados(s);
    const regalos = invitados.length * 30;
    p.cobre += regalos - L.COSTO_BODA;
    p.casado = true;
    invitados.forEach((q) => { p.afinidad[q.id] = Math.min(100, (p.afinidad[q.id] || 0) + 5); p.contacto[q.id] = s.mundo.dia; });
    W.ganarFama(s, W.reinoDe(p.ciudad), (x.realeza ? 150 : 25) + invitados.length * 3);
    const lista = invitados.map((q) => q.nombre).join(', ');
    const sitio = ['bajo los faroles de la plaza', 'en la capilla, con las velas encendidas', 'junto al pozo, al caer la tarde', 'en el patio del gremio'][s.mundo.dia % 4];
    p.boda = `Os dais la mano ${sitio} de ${p.ciudad}. ${invitados.length ? `Acuden ${lista}; alguien llora y alguien brinda antes de tiempo. Entre sus regalos reunís ${P.dinero(regalos)}.` : 'Os casáis con dos testigos y nadie más.'}`;
    J.diario(s, `Te casas con ${x.nombre}. ${p.boda}`);
    s.mundo.historias.unshift({ dia: s.mundo.dia, ciudad: p.ciudad, texto: `${p.nombre} y ${x.nombre} celebran su boda con ${invitados.length} invitados.`, ids: [x.id, ...invitados.map((q) => q.id)] });
    if (x.realeza) {
      p.estatus = 8;
      p.hazanas.push('entrar en la realeza por matrimonio');
    }
    J.avanzar(s, 3);
    J.cronica(s, 'rango', `${p.nombre} se casa con ${L.nombreCompleto(x)} en ${p.ciudad}.`);
    return true;
  };

  L.puedeTenerHijo = (s) => {
    const p = s.personaje;
    const x = p.pareja && L.persona(s, p.pareja);
    return Boolean(x && !x.muerto && p.casado && !p.embarazo && p.casas[p.ciudad] && x.ciudad === p.ciudad && p.intentoHijo !== s.mundo.dia);
  };
  // Cada sangre lleva su tiempo.
  L.GESTACION = { humano: 90, elfo: 180, enano: 130, bestia: 75, demonio: 110, draconiano: 150, goblin: 60 };
  L.buscarHijo = function (s, rng = Math.random) {
    if (!L.puedeTenerHijo(s)) return null;
    const p = s.personaje;
    const razas = [...p.razas, ...L.persona(s, p.pareja).razas];
    p.intentoHijo = s.mundo.dia;
    J.avanzar(s, 1);
    if (!s.personaje.pareja) return false;
    if (rng() < 0.6) {
      s.personaje.embarazo = { dias: Math.round(razas.reduce((t, r) => t + L.GESTACION[r], 0) / razas.length), con: s.personaje.pareja };
      J.diario(s, 'Esperáis descendencia.');
      return true;
    }
    return false;
  };

  // Lo que un hijo trae en la sangre: los dos progenitores pesan igual.
  L.herencia = function (p, otro, razas, rng) {
    const deOtro = P.rasgos(otro.razas);
    const mias = P.rasgos(razas);
    const talento = D.talentos.find((t) => t.id === otro.talento);
    return Object.fromEntries(D.stats.map(([k]) => {
      const suyo = 8 + ((deOtro.mods || {})[k] || 0) + ((talento && talento.stats && talento.stats[k]) || 0);
      return [k, Math.max(1, Math.round((p.stats[k] + suyo) / 6 + ((mias.mods || {})[k] || 0) / 2 + rng() * 2))];
    }));
  };
  // Al hacerse mayor, cada cual elige según lo que trae, o sigue a su casa.
  L.vocacion = function (s, x, rng) {
    const padres = x.padres.map((i) => s.mundo.personas[i]).filter(Boolean);
    if (padres.length && rng() < 0.4) return elegir(rng, padres).clase;
    const mejor = x.herencia && Object.entries(x.herencia).sort((a, b) => b[1] - a[1])[0][0];
    const afines = clases().filter((c) => D.clases[c].statArma === mejor);
    return elegir(rng, afines.length ? afines : clases());
  };

  function nacerHijo(s, rng) {
    const p = s.personaje;
    const otro = L.persona(s, p.embarazo.con);
    if (!otro) {
      p.embarazo = null;
      J.diario(s, 'La espera no llega a término.');
      return;
    }
    // Mestizaje: la mitad de las veces se juntan las dos sangres; si no, domina una.
    const mia = elegir(rng, p.razas);
    const suya = elegir(rng, otro.razas);
    const dado = rng();
    const razas = dado < 0.5 ? [...new Set([mia, suya])] : [dado < 0.75 ? mia : suya];
    const talentos = [otro.talento, elegir(rng, D.talentos).id].filter(Boolean);
    const genero = rng() < 0.5 ? 'mujer' : 'hombre';
    const hijo = crearPersona(s, {
      nombre: L.bautizo(s, p.ciudad, razas[0], rng, genero).nombre, apellido: p.apellido, genero, razas, clase: p.clase,
      oficio: rng() < 0.5 ? elegir(rng, p.oficios) : otro.oficio, caracter: elegir(rng, D.caracteres), talento: elegir(rng, talentos),
      ciudad: p.ciudad, nacido: s.mundo.dia, padres: [p.personaId, otro.id],
      herencia: L.herencia(p, otro, razas, rng),
    });
    p.afinidad[hijo.id] = 60;
    p.embarazo = null;
    J.cronica(s, 'nacimiento', `Nace ${L.nombreCompleto(hijo)}, descendiente de ${p.nombre}.`);
    J.diario(s, otro.muerto ? `Ha nacido ${hijo.nombre}. No llegará a conocer a ${otro.nombre}.` : `Ha nacido ${hijo.nombre}.`);
    if (otro.muerto) J.cronica(s, 'nacimiento', `${L.nombreCompleto(hijo)} nace tras la muerte de ${L.nombreCompleto(otro)}.`);
  }

  L.hijos = (s, personaId) => Object.values(s.mundo.personas).filter((x) => x.padres.includes(personaId)).sort((a, b) => a.nacido - b.nacido);

  // ───── Compañeros ─────
  L.sueldo = (x) => 6 + x.nivel * 4;
  L.reclutarCompanero = function (s, id) {
    const p = s.personaje;
    const x = L.persona(s, id);
    if (!x || x.muerto || x.fijo || x.ciudad !== p.ciudad || x.realeza || p.companeros.length >= 2) return false;
    if (p.companeros.some((c) => c.id === id) || L.edad(s, x) < L.MAYORIA) return false;
    const familia = esFamilia(p, x);
    const precio = familia || p.pareja === id ? 0 : L.sueldo(x) * 20;
    if ((p.afinidad[id] || 0) < 20 || p.cobre < precio) return false;
    p.cobre -= precio;
    p.companeros.push({ id, lealtad: familia ? 60 : p.pareja === id ? 50 : 10, desde: s.mundo.dia });
    return true;
  };
  L.despedir = function (s, id) {
    s.personaje.companeros = s.personaje.companeros.filter((c) => c.id !== id);
    return true;
  };

  // ───── Casa ─────
  L.tieneCasaAqui = (p) => Boolean(p.casas && p.casas[p.ciudad]);
  L.costoCasa = (p) => (L.tieneCasaAqui(p) ? 2500 * 3 ** p.casas[p.ciudad] : D.capitales.includes(p.ciudad) ? 1500 : 900);
  L.comprarCasa = function (s) {
    const p = s.personaje;
    const nivel = p.casas[p.ciudad] || 0;
    if (p.estatus < 1 || nivel >= 3 || p.cobre < L.costoCasa(p)) return false;
    p.cobre -= L.costoCasa(p);
    p.casas[p.ciudad] = nivel + 1;
    J.diario(s, nivel ? 'Amplías tu casa.' : `Ya tienes casa en ${p.ciudad}.`);
    return true;
  };
  L.cofre = function (s, id, sacar) {
    const p = s.personaje;
    if (!L.tieneCasaAqui(p)) return false;
    const origen = sacar ? p.cofre : p.mochila;
    const destino = sacar ? p.mochila : p.cofre;
    if (!origen[id]) return false;
    destino[id] = (destino[id] || 0) + origen[id];
    delete origen[id];
    return true;
  };

  A.ganchos.bonos.push((p) => {
    const r = [];
    const nivel = Math.max(0, ...Object.values(p.casas || {}));
    if (nivel) r.push({ xp: 0.02 * nivel, pv: 0.01 * nivel });
    if (p.casado) r.push({ pv: 0.04, xp: 0.03 });
    (p.companeros || []).forEach((c) => {
      if (c.nombre) r.push({ companero: { nombre: c.nombre, factor: c.factor } });
    });
    if (p.estatus >= 2) r.push({ precio: 0.01 * Math.min(6, p.estatus) });
    return r;
  });
  function actualizarCompaneros(s) {
    const p = s.personaje;
    p.companeros.forEach((c) => {
      const x = L.persona(s, c.id);
      c.nombre = x.nombre;
      c.factor = Math.round((0.45 + Math.min(0.55, x.nivel / (p.nivel * 2)) + c.lealtad / 400) * 100) / 100;
    });
  }
  const reclutarBase = L.reclutarCompanero;
  L.reclutarCompanero = (s, id) => {
    const ok = reclutarBase(s, id);
    if (ok) actualizarCompaneros(s);
    return ok;
  };

  // ───── Estatus ─────
  const ordenRango = (r) => D.rangos.findIndex((x) => x.id === r);
  L.requisitos = function (s) {
    const p = s.personaje;
    const sig = D.estatus[p.estatus + 1];
    if (!sig || p.estatus >= 7) return null;
    const r = sig.req;
    const lista = [
      r.fama && [`Fama ${r.fama} en algún reino`, W.famaMaxima(p) >= r.fama],
      r.cobre && [`Tener ${P.dinero(r.cobre)} (la ceremonia cuesta la quinta parte)`, p.cobre >= r.cobre],
      r.rango && [`Rango de aventurero ${r.rango}`, ordenRango(P.rango(p)) >= ordenRango(r.rango)],
      r.favor && [`Favor real ${r.favor} (tienes ${p.favor})`, p.favor >= r.favor],
      r.tierras && [`Tierras: ${r.tierras}`, p.tierras.length >= r.tierras],
      r.ejercito && [`Ejército de ${r.ejercito} soldados`, p.ejercito >= r.ejercito],
    ].filter(Boolean);
    return { nombre: sig.nombre, abre: sig.abre, lista, cumple: lista.every((x) => x[1]) };
  };
  L.ascender = function (s) {
    const p = s.personaje;
    const r = L.requisitos(s);
    if (!r || !r.cumple || !D.capitales.includes(p.ciudad)) return false;
    p.cobre -= Math.round((D.estatus[p.estatus + 1].req.cobre || 0) / 5);
    p.estatus += 1;
    J.cronica(s, 'rango', `${p.nombre} es reconocido como ${r.nombre}.`);
    J.diario(s, `Ahora eres ${r.nombre}.`);
    return true;
  };

  L.misionCorona = function (s, rng = Math.random) {
    const p = s.personaje;
    if (!D.capitales.includes(p.ciudad) || p.estatus < 3 || p.expedicion) return null;
    const tope = ordenRango(P.rango(p));
    const opciones = J.misionesVisibles(s).filter((m) => !m.unica && m.enemigos.length && ordenRango(m.rango) >= Math.max(0, tope - 1));
    if (!opciones.length) return null;
    const m = elegir(rng, opciones);
    const informe = J.informe({ nombre: `Por la corona: ${m.nombre}` });
    informe.notas = [];
    informe.pelea = J.pelear(s, m.enemigos, m.peligro || D.rangos.find((r) => r.id === m.rango).peligro, rng);
    informe.resultado = informe.pelea.resultado;
    J.avanzar(s, 3);
    if (informe.resultado === 'derrota') {
      J.morir(s, { nombre: informe.mision.nombre });
      return informe;
    }
    J.darXP(s, informe, J.cobrarCaidos(s, informe, rng));
    if (informe.resultado === 'victoria') {
      const favor = 1 + (P.bonos(p).favor > 0 ? 1 : 0);
      p.favor += favor;
      informe.paga = J.pagaMision(p, m);
      p.cobre += informe.paga;
      W.ganarFama(s, W.reinoDe(p.ciudad), 12 + tope * 4);
      informe.notas.push(`Favor real +${favor}.`);
    }
    return informe;
  };

  L.asistirCorte = function (s, rng = Math.random) {
    const p = s.personaje;
    if (!D.capitales.includes(p.ciudad) || p.estatus < 3 || s.mundo.dia - p.corte < 7) return null;
    p.corte = s.mundo.dia;
    J.avanzar(s, 1);
    const fama = 5 + Math.floor(p.stats.carisma / 2);
    W.ganarFama(s, W.reinoDe(p.ciudad), fama);
    const gana = rng() < 0.2 + p.stats.carisma * 0.01;
    if (gana) p.favor += 1 + (P.bonos(p).favor > 0 ? 1 : 0);
    return `Asistes a la corte: fama +${fama}${gana ? ' y te ganas el favor de alguien poderoso' : ''}.`;
  };

  // ───── Tierras y ejército ─────
  L.costoTierra = (p) => 15000 * (p.tierras.length + 1);
  L.renta = (p, t) => 110 * (t.mejora + 1) * (P.bonos(p).cosecha > 0 ? 2 : 1);
  L.comprarTierra = function (s) {
    const p = s.personaje;
    if (p.estatus < 4 || p.tierras.some((t) => t.ciudad === p.ciudad) || p.cobre < L.costoTierra(p)) return false;
    p.cobre -= L.costoTierra(p);
    p.tierras.push({ ciudad: p.ciudad, mejora: 0 });
    J.cronica(s, 'rango', `${p.nombre} compra tierras junto a ${p.ciudad}.`);
    return true;
  };
  L.mejorarTierra = function (s, i) {
    const p = s.personaje;
    const t = p.tierras[i];
    if (!t || t.mejora >= 3 || p.cobre < 8000 * (t.mejora + 1)) return false;
    p.cobre -= 8000 * (t.mejora + 1);
    t.mejora += 1;
    return true;
  };
  L.reclutarSoldados = function (s) {
    const p = s.personaje;
    if (p.estatus < 5 || p.cobre < 800) return false;
    p.cobre -= 800;
    p.ejercito += 10;
    return true;
  };

  // ───── Reino propio ─────
  L.COSTO_REINO = 400000;
  L.miReino = (s) => (s.personaje && s.mundo.reinos.find((r) => r.monarcaId === s.personaje.personaId && !r.caido)) || null;
  L.requisitosReino = function (s) {
    const p = s.personaje;
    const clan = A.sociedad.propio(s);
    const aliados = Object.keys(D.reinosInfo).filter((r) => W.fama(p, r) >= 300).length;
    const conquistas = clan ? clan.territorios.length : 0;
    const lista = [
      ['Ser Duque', p.estatus >= 7],
      ['Tres tierras propias', p.tierras.length >= 3],
      [`Fortuna de ${P.dinero(L.COSTO_REINO)}`, p.cobre >= L.COSTO_REINO],
      ['Ejército de 80 soldados o un clan propio con poder 80', p.ejercito >= 80 || (clan && A.sociedad.poder(clan) >= 80)],
      ['Reconocimiento: fama 300 en dos reinos, o dos territorios de tu clan', aliados >= 2 || conquistas >= 2],
    ];
    return { lista, cumple: lista.every((x) => x[1]) && !L.miReino(s) && p.tierras.some((t) => t.ciudad === p.ciudad) };
  };
  L.fundarReino = function (s, nombre, color) {
    const p = s.personaje;
    const limpio = (nombre || '').trim().slice(0, 40);
    const req = L.requisitosReino(s);
    if (!limpio || !req.cumple || D.reinosInfo[limpio] || s.mundo.reinos.some((r) => r.nombre === limpio)) return false;
    p.cobre -= L.COSTO_REINO;
    p.estatus = 8;
    const reino = {
      nombre: limpio, color: /^#[0-9a-f]{6}$/i.test(color) ? color : '#c9a227', capital: p.ciudad, monarca: L.nombreCompleto(L.persona(s, p.personaId)),
      monarcaId: p.personaId, impuestos: 1, leyes: { levas: false, fiestas: false, fronteras: true }, tesoro: 5000, ejercito: p.ejercito,
      lealtad: 70, relaciones: Object.fromEntries(Object.keys(D.reinosInfo).map((r) => [r, Math.round(W.fama(p, r) / 20) - 10])),
      territorios: [...new Set([p.ciudad, ...p.tierras.map((t) => t.ciudad)])], fundado: s.mundo.dia, npc: false, caido: false,
    };
    p.ejercito = 0;
    s.mundo.reinos.push(reino);
    reino.territorios.forEach((c) => { s.mundo.dueños[c] = limpio; });
    p.hazanas.push(`fundar el reino de ${limpio}`);
    W.noticia(s, `${p.nombre} funda el reino de ${limpio} con capital en ${p.ciudad}.`, true);
    return true;
  };

  L.accionReino = function (s, accion, valor, rng = Math.random) {
    const p = s.personaje;
    const r = L.miReino(s);
    if (!r) return null;
    if (accion === 'impuestos') {
      if (!Number.isInteger(Number(valor))) return null;
      r.impuestos = Math.max(0, Math.min(3, Number(valor)));
      return true;
    }
    if (accion === 'ley') {
      if (!(valor in r.leyes)) return null;
      r.leyes[valor] = !r.leyes[valor];
      return true;
    }
    if (accion === 'tropas') {
      const costo = r.leyes.levas ? 500 : 800;
      if (r.tesoro < costo) return null;
      r.tesoro -= costo;
      r.ejercito += 10;
      return true;
    }
    if (accion === 'aportar') {
      const n = Math.min(p.cobre, 5000);
      p.cobre -= n;
      r.tesoro += n;
      return n > 0 ? true : null;
    }
    if (accion === 'retirar') {
      const n = Math.min(Math.floor(r.tesoro), 5000);
      r.tesoro -= n;
      p.cobre += n;
      return n > 0 ? true : null;
    }
    if (accion === 'embajada') {
      if (r.relaciones[valor] === undefined || r.tesoro < 2000) return null;
      r.tesoro -= 2000;
      r.relaciones[valor] = Math.min(100, r.relaciones[valor] + 12 + (P.bonos(p).favor > 0 ? 6 : 0));
      J.avanzar(s, 3);
      return true;
    }
    if (accion === 'boda') {
      // Casar a un hijo con otra casa real.
      const hijo = L.hijos(s, p.personaId).find((h) => !h.muerto && !h.pareja && L.edad(s, h) >= L.MAYORIA);
      if (!hijo || r.relaciones[valor] === undefined || r.relaciones[valor] < 10) return null;
      const novio = azar(s, hijo.ciudad, rng, { realeza: true, apellido: `de ${valor}`, nacido: s.mundo.dia - (18 + Math.floor(rng() * 10)) * ANIO });
      novio.pareja = hijo.id;
      hijo.pareja = novio.id;
      r.relaciones[valor] = Math.min(100, r.relaciones[valor] + 40);
      W.noticia(s, `Boda real: ${L.nombreCompleto(hijo)} se une a la casa de ${valor}.`, true);
      return true;
    }
    if (accion === 'guerra') {
      const objetivo = Object.keys(D.ciudades).find((c) => W.dueño(s, c) === valor && !D.capitales.includes(c));
      if (!objetivo || r.ejercito < 30) return null;
      r.relaciones[valor] = -80;
      const informe = J.informe({ nombre: `Asalto a ${objetivo}` });
      informe.notas = [];
      informe.pelea = J.pelear(s, ['campeon_negro'], 1.1, rng);
      informe.resultado = informe.pelea.resultado;
      J.avanzar(s, 3);
      if (informe.resultado === 'derrota') {
        J.morir(s, { nombre: informe.mision.nombre });
        return informe;
      }
      J.darXP(s, informe, J.cobrarCaidos(s, informe, rng));
      const mio = r.ejercito * (0.7 + rng() * 0.6) * (informe.resultado === 'victoria' ? 1.25 : 0.8);
      const suyo = D.reinosInfo[valor].fuerza * 10 * (0.7 + rng() * 0.6);
      const bajas = Math.min(r.ejercito, Math.round(suyo * 0.25));
      r.ejercito -= bajas;
      if (mio > suyo) {
        r.territorios.push(objetivo);
        s.mundo.dueños[objetivo] = r.nombre;
        W.noticia(s, `${r.nombre} conquista ${objetivo} a ${valor}.`, true);
        informe.notas.push(`Conquistas ${objetivo}. Bajas: ${bajas}.`);
      } else informe.notas.push(`El asalto fracasa. Bajas: ${bajas}.`);
      return informe;
    }
    return null;
  };

  function diaDeReino(s, r, rng) {
    const heredero = r.regente && s.mundo.personas[r.monarcaId];
    if (heredero && !heredero.muerto && L.edad(s, heredero) >= L.MAYORIA) {
      delete r.regente;
      r.monarca = L.nombreCompleto(heredero);
      W.noticia(s, `${r.monarca} alcanza la mayoría de edad y toma la corona de ${r.nombre}.`, true);
    }
    const comercio = r.leyes.fronteras ? 1.2 : 1;
    const ingreso = r.territorios.length * 90 * r.impuestos * comercio;
    const gasto = r.ejercito * (r.leyes.levas ? 1.5 : 2.5) + (r.leyes.fiestas ? r.territorios.length * 40 : 0);
    r.tesoro += ingreso - gasto;
    if (r.tesoro < 0) {
      r.tesoro = 0;
      r.ejercito = Math.max(0, r.ejercito - 5);
      r.lealtad -= 1;
    }
    r.lealtad += [0.4, 0.1, -0.2, -0.7][r.impuestos] + (r.leyes.fiestas ? 0.4 : 0) - (r.leyes.levas ? 0.2 : 0);
    r.lealtad = Math.max(0, Math.min(100, r.lealtad));
    if (r.npc) {
      if (r.tesoro > 4000) { r.tesoro -= 800; r.ejercito += 10; }
      r.impuestos = r.lealtad < 40 ? 0 : 1;
    }
    const hostiles = Object.keys(r.relaciones).filter((k) => r.relaciones[k] < -20);
    const riesgo = hostiles.length * 0.004 + (r.leyes.fronteras ? 0.001 : 0);
    if (rng() < riesgo) {
      const atacante = hostiles.length ? elegir(rng, hostiles) : 'una horda sin bandera';
      const fuerza = (D.reinosInfo[atacante] ? D.reinosInfo[atacante].fuerza * 8 : 40) * (0.5 + rng());
      if (r.ejercito * (0.8 + rng() * 0.6) >= fuerza) {
        r.ejercito = Math.max(0, r.ejercito - Math.round(fuerza * 0.15));
        W.noticia(s, `${r.nombre} rechaza un ataque de ${atacante}.`);
      } else {
        perder(s, r, rng, `${atacante} arrebata`);
        r.ejercito = Math.round(r.ejercito * 0.7);
      }
    }
    if (r.lealtad <= 0 && rng() < 0.1) {
      perder(s, r, rng, 'Una rebelión arrebata');
      r.lealtad = 30;
    }
  }
  function perder(s, r, rng, causa) {
    const otras = r.territorios.filter((c) => c !== r.capital);
    const c = otras.length ? elegir(rng, otras) : r.capital;
    r.territorios = r.territorios.filter((x) => x !== c);
    delete s.mundo.dueños[c];
    W.noticia(s, `${causa} ${c} a ${r.nombre}.`, true);
    if (c === r.capital) {
      r.caido = true;
      r.territorios.forEach((x) => delete s.mundo.dueños[x]);
      W.noticia(s, `Cae el reino de ${r.nombre}.`, true);
    }
  }

  // ───── El paso de los días ─────
  A.ganchos.dia.push((s, { rng, ausente }) => {
    const m = s.mundo;
    const p = s.personaje;
    let vivos = Object.values(m.personas).filter((x) => !x.muerto).length;
    Object.values(m.personas).forEach((x) => {
      if (x.muerto || x.jugador || x.fijo) return;
      const edad = L.edad(s, x);
      const protegido = p && x.padres.includes(p.personaId) && (p.menores.includes('thessa') || p.bendiciones.includes('sylvara'));
      const familia = x.padres.some((id) => m.personas[id] && m.personas[id].jugador);
      if (edad > L.esperanza(x.razas) && rng() < 0.01) L.morirNPC(s, x, 'de vejez');
      else if (edad < L.MAYORIA) {
        if (!protegido && x.padres.length && rng() < 0.00004) L.morirNPC(s, x, 'de unas fiebres');
        else if (edad >= 10 && !x.aprendiz) {
          // De los 10 a los 13 se aprende un oficio.
          x.aprendiz = true;
          x.nivel = Math.max(x.nivel, 2);
          // El oficio se elige al empezar a aprenderlo, mirando a los de casa.
          const mayores = x.padres.map((i) => m.personas[i]).filter(Boolean).map((q) => q.oficio).filter(Boolean);
          x.oficio = mayores.length && rng() < 0.6 ? elegir(rng, mayores) : elegir(rng, D.oficios);
          if (familia) W.noticia(s, `${L.nombreCompleto(x)} empieza a aprender el oficio de ${x.oficio.toLowerCase()}.`, true);
        } else if (edad >= 12) x.nivel = Math.max(x.nivel, 3);
      } else {
        // Quien nació en el mundo decide por sí mismo al hacerse mayor, sea de la casa que sea.
        if (x.padres.length && !x.independiente && edad < L.MAYORIA + 3) {
          x.independiente = true;
          x.clase = L.vocacion(s, x, rng);
          x.nivel = Math.max(x.nivel, 3);
          const tuyo = Boolean(p && L.esCercano(s, x));
          if (familia && rng() < 0.5) x.ciudad = elegir(rng, Object.keys(D.ciudades));
          if (familia || tuyo) W.noticia(s, `${L.nombreCompleto(x)} cumple la mayoría de edad y elige el camino de ${D.clases[x.clase].nombre.toLowerCase()}.`, true);
          if (x.tutor) { J.cronica(s, 'rango', `${L.nombreCompleto(x)} deja la tutela de ${x.tutor} y toma su herencia.`); delete x.tutor; }
        }
        // N-V5: cada cual tiene su techo; no todos acaban siendo leyendas.
        const techo = 12 + (T.mezcla(`${x.id}techo`) % 34);
        if (rng() < 0.015 * Math.max(0.1, 1 - x.nivel / 50) && x.nivel < techo) x.nivel += 1;
        // N-V3: las tierras y casas heredadas rinden a quien las tiene.
        if (!x.tutor && Array.isArray(x.tierras) && x.tierras.length) x.oro = (x.oro || 0) + x.tierras.reduce((t, q) => t + 110 * ((q.mejora || 0) + 1), 0);
        if (!x.tutor && x.casas) x.oro = (x.oro || 0) + Object.values(x.casas).reduce((t, n) => t + 4 * n, 0);
        if (familia && !x.pareja && rng() < 0.001) {
          const boda = azar(s, x.ciudad, rng, { pareja: x.id });
          x.pareja = boda.id;
          W.noticia(s, `${L.nombreCompleto(x)} se casa con ${L.nombreCompleto(boda)}.`);
        } else if (familia && x.pareja && m.personas[x.pareja] && rng() < 0.0008) {
          const otro = m.personas[x.pareja];
          if (!otro.muerto) {
            const nieto = hijoDe(s, x, otro, rng);
            J.cronica(s, 'nacimiento', `Nace ${L.nombreCompleto(nieto)}, de ${L.nombreCompleto(x)}.`);
          }
        }
        if (familia && !p?.companeros.some((c) => c.id === x.id) && rng() < 0.00005) L.morirNPC(s, x, 'en una aventura');
        // El resto del mundo también tiene hijos.
        const otro = x.pareja && m.personas[x.pareja];
        if (!familia && otro && !otro.muerto && !otro.jugador && x.id < otro.id && edad <= 45 && L.edad(s, otro) >= 18 && rng() < 0.0022 && vivos < 640) {
          const bebe = hijoDe(s, x, otro, rng);
          vivos += 1;
          s.mundo.historias.unshift({ dia: m.dia, ciudad: x.ciudad, texto: `${L.nombreCompleto(x)} y ${L.nombreCompleto(otro)} celebran el nacimiento de ${bebe.nombre}.`, ids: [x.id, otro.id] });
          if (p && (x.ciudad === p.ciudad || L.esNotable(s, x) || L.esNotable(s, otro))) J.cronica(s, 'nacimiento', `Nace ${L.nombreCompleto(bebe)}, de ${L.nombreCompleto(x)} y ${L.nombreCompleto(otro)}.`);
        }
      }
    });
    m.reinos.filter((r) => !r.caido).forEach((r) => diaDeReino(s, r, rng));
    if (!p) return;
    if (p.embarazo) {
      p.embarazo.dias -= 1;
      if (p.embarazo.dias <= 0) nacerHijo(s, rng);
    }
    p.tierras.forEach((t) => { p.cobre += L.renta(p, t); });
    // Comer cuesta, también cuando no miras. Nadie se queda en números rojos por ello.
    p.cobre -= Math.min(p.cobre, L.COMIDA);
    p.cobre -= Math.min(p.cobre, p.ejercito * 2);
    if (p.ejercito && p.cobre === 0) p.ejercito = Math.max(0, p.ejercito - 5);
    p.companeros = p.companeros.filter((c) => {
      const x = m.personas[c.id];
      if (x.muerto) return false;
      if (c.lealtad <= 8 && c.id !== p.pareja && !x.padres.includes(p.personaId) && rng() < 0.03) {
        const robo = Math.round(p.cobre * 0.15);
        p.cobre -= robo;
        p.afinidad[c.id] = -40;
        J.diario(s, `${x.nombre} te traiciona: huye de noche con ${P.dinero(robo)}.`);
        J.cronica(s, 'mundo', `${L.nombreCompleto(x)} traiciona a ${p.nombre} y huye con su bolsa.`);
        return false;
      }
      if (c.lealtad <= 0) {
        J.diario(s, `${x.nombre} ya no confía en ti y se marcha.`);
        return false;
      }
      const sueldo = x.padres.includes(p.personaId) || c.id === p.pareja ? 0 : L.sueldo(x);
      if (p.cobre < sueldo) {
        J.diario(s, `${x.nombre} se marcha: no puedes pagarle.`);
        return false;
      }
      p.cobre -= sueldo;
      c.lealtad = Math.min(100, c.lealtad + 0.5);
      return true;
    });
    actualizarCompaneros(s);
    const yo = m.personas[p.personaId];
    if (yo && L.edad(s, yo) > L.esperanza(p.razas) && rng() < 0.005) p.sentencia = ausente ? 'murió de vejez durante tu ausencia' : 'murió de viejo, mientras dormía';
  });

  L.COMIDA = 12;
  function hijoDe(s, x, otro, rng) {
    const raza = [...new Set([x.razas[0], otro.razas[0]])];
    const genero = rng() < 0.5 ? 'mujer' : 'hombre';
    return crearPersona(s, {
      nombre: L.bautizo(s, x.ciudad, raza[0], rng, genero).nombre, apellido: x.apellido, genero, razas: raza, clase: elegir(rng, clases()),
      oficio: elegir(rng, [x.oficio, otro.oficio]), caracter: elegir(rng, D.caracteres), talento: elegir(rng, [x.talento, otro.talento]), ciudad: x.ciudad, nacido: s.mundo.dia, padres: [x.id, otro.id],
    });
  }
  // Lo que se gana o se pierde peleando juntos.
  A.ganchos.pelea.push((s, pelea) => {
    const d = pelea.resultado === 'victoria' ? 1.5 : -3;
    s.personaje.companeros.forEach((c) => { c.lealtad = Math.max(0, Math.min(100, c.lealtad + d)); });
  });

  // Sentencia de vejez o de locura: se cumple en cuanto termina lo que estabas haciendo.
  J.cumplirSentencia = function (s) {
    if (!s.personaje || !s.personaje.sentencia) return false;
    const motivo = s.personaje.sentencia;
    s.personaje.sentencia = null; // una sola muerte, aunque algo vuelva a preguntar
    J.morir(s, null, motivo);
    return true;
  };
  const dormir = J.dormir;
  J.dormir = function (s, posada, enRacha) {
    const casa = L.tieneCasaAqui(s.personaje);
    const ok = dormir(s, enRacha || casa ? false : posada);
    if (ok && s.personaje && casa) {
      s.personaje.diario[0].texto = 'Duermes en tu casa.';
      s.personaje.fatiga = 0;
      s.personaje.pv = P.pvMax(s.personaje);
      s.personaje.mana = P.manaMax(s.personaje);
    }
    J.cumplirSentencia(s);
    return ok;
  };

  // ───── Herencia (§17.2): el hijo mayor; sin hijos, el compañero más leal ─────
  L.heredero = function (s, p) {
    const hijo = L.hijos(s, p.personaId).find((h) => !h.muerto);
    if (hijo) return hijo;
    const vivo = (id) => { const x = L.persona(s, id); return x && !x.muerto ? x : null; };
    // A igual lealtad gana quien lleva más tiempo contigo y, después, quien sabe más.
    const leal = p.companeros.filter((c) => vivo(c.id))
      .sort((a, b) => b.lealtad - a.lealtad || (a.desde || 0) - (b.desde || 0) || vivo(b.id).nivel - vivo(a.id).nivel)[0];
    if (leal) return vivo(leal.id);
    return (p.pareja && vivo(p.pareja)) || null;
  };
  A.ganchos.muerte.unshift((s, p, causa) => {
    const yo = s.mundo.personas[p.personaId];
    if (!yo) return;
    yo.muerto = s.mundo.dia;
    yo.causa = causa;
    yo.nivel = p.nivel;
    yo.estatus = p.estatus;
    if (yo.pareja && s.mundo.personas[yo.pareja]) s.mundo.personas[yo.pareja].pareja = null;
    const h = L.heredero(s, p);
    const reino = s.mundo.reinos.find((r) => r.monarcaId === p.personaId && !r.caido);
    const hayAlgo = reino || p.tierras.length || p.estatus >= 4 || Object.keys(p.casas).length;
    if (!h) {
      if (reino) { perder(s, { ...reino, territorios: [reino.capital] }, Math.random, 'La falta de heredero arrebata'); reino.caido = true; reino.territorios.forEach((c) => delete s.mundo.dueños[c]); }
      return;
    }
    if (!hayAlgo) return;
    h.estatus = p.estatus;
    h.apellido = p.apellido;
    p.herederoNombre = L.nombreCompleto(h);
    h.tierras = [...(h.tierras || []), ...p.tierras.map((t) => ({ ...t }))];
    h.casas = { ...(h.casas || {}), ...p.casas };
    h.cofre = { ...(h.cofre || {}) };
    Object.entries(p.cofre).forEach(([id, n]) => { h.cofre[id] = (h.cofre[id] || 0) + n; });
    if (reino) {
      reino.npc = true;
      reino.monarcaId = h.id;
      reino.monarca = L.nombreCompleto(h);
      reino.ejercito += p.ejercito;
      delete reino.regente;
      if (L.edad(s, h) < L.MAYORIA) {
        const tutores = [p.pareja, ...p.companeros.map((c) => c.id), ...h.padres].map((id) => id && s.mundo.personas[id])
          .filter((q) => q && !q.muerto && !q.jugador && L.edad(s, q) >= L.MAYORIA);
        reino.regente = tutores.length ? L.nombreCompleto(tutores[0]) : 'un consejo de regencia';
        reino.monarca = `${L.nombreCompleto(h)}, bajo la regencia de ${reino.regente}`;
      }
    }
    delete h.tutor;
    if (L.edad(s, h) < L.MAYORIA) {
      const t = [p.pareja, ...p.companeros.map((c) => c.id), ...h.padres].map((id) => id && s.mundo.personas[id])
        .find((q) => q && !q.muerto && !q.jugador && L.edad(s, q) >= L.MAYORIA);
      h.tutor = t ? L.nombreCompleto(t) : 'un consejo de regencia';
      J.cronica(s, 'mundo', `${h.tutor} administra la herencia de ${L.nombreCompleto(h)} hasta su mayoría.`);
    }
    J.cronica(s, 'mundo', `${L.nombreCompleto(h)} hereda ${reino ? `la corona de ${reino.nombre}` : 'el título y las tierras'} de ${p.nombre}.`);
  });
})();
