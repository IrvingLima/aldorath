// Legado: gente del mundo, familia, casa, estatus, herencia y reinos propios (§15–§17).
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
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

  function azar(s, ciudad, rng, extra = {}) {
    const raza = rng() < 0.45 ? 'humano' : elegir(rng, Object.keys(D.razas));
    return crearPersona(s, {
      nombre: elegir(rng, D.nombres[raza]), apellido: elegir(rng, APELLIDOS), razas: [raza], clase: elegir(rng, clases()),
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
    J.pasarHoras(s, trato === 'cita' ? 3 : 1);
    return sube;
  };

  const esFamilia = (p, x) => x.padres.includes(p.personaId);
  L.emparejar = function (s, id) {
    const p = s.personaje;
    const x = L.persona(s, id);
    if (!x || p.pareja || x.pareja || esFamilia(p, x) || (p.afinidad[id] || 0) < 60) return false;
    const yo = L.persona(s, p.personaId);
    if (yo.padres.includes(id) || x.padres.some((i) => yo.padres.includes(i)) || L.edad(s, x) < 18) return false;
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
    if (!x || p.casado || (p.afinidad[x.id] || 0) < 80 || p.cobre < L.COSTO_BODA || x.ciudad !== p.ciudad) return false;
    p.cobre -= L.COSTO_BODA;
    p.casado = true;
    W.ganarFama(s, W.reinoDe(p.ciudad), x.realeza ? 150 : 25);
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
    return Boolean(x && p.casado && !p.embarazo && Object.keys(p.casas).length && x.ciudad === p.ciudad);
  };
  L.buscarHijo = function (s, rng = Math.random) {
    if (!L.puedeTenerHijo(s)) return null;
    J.avanzar(s, 1);
    if (rng() < 0.6) {
      s.personaje.embarazo = { dias: 90, con: s.personaje.pareja };
      J.diario(s, 'Esperáis descendencia.');
      return true;
    }
    return false;
  };

  function nacerHijo(s, rng) {
    const p = s.personaje;
    const otro = L.persona(s, p.embarazo.con);
    // Mestizaje: una sangre de cada lado.
    const razas = [...new Set([elegir(rng, p.razas), elegir(rng, otro.razas)])];
    const talentos = [otro.talento, elegir(rng, D.talentos).id].filter(Boolean);
    const hijo = crearPersona(s, {
      nombre: elegir(rng, D.nombres[razas[0]]), apellido: p.apellido, razas, clase: rng() < 0.4 ? p.clase : elegir(rng, [otro.clase, ...clases()]),
      oficio: rng() < 0.5 ? elegir(rng, p.oficios) : otro.oficio, caracter: elegir(rng, D.caracteres), talento: elegir(rng, talentos),
      ciudad: otro.ciudad, nacido: s.mundo.dia, padres: [p.personaId, otro.id],
      herencia: Object.fromEntries(D.stats.map(([k]) => [k, Math.max(1, Math.round(p.stats[k] / 3 + rng() * 2))])),
    });
    p.afinidad[hijo.id] = 60;
    p.embarazo = null;
    J.cronica(s, 'nacimiento', `Nace ${L.nombreCompleto(hijo)}, descendiente de ${p.nombre}.`);
    J.diario(s, `Ha nacido ${hijo.nombre}.`);
  }

  L.hijos = (s, personaId) => Object.values(s.mundo.personas).filter((x) => x.padres.includes(personaId)).sort((a, b) => a.nacido - b.nacido);

  // ───── Compañeros ─────
  L.sueldo = (x) => 6 + x.nivel * 4;
  L.reclutarCompanero = function (s, id) {
    const p = s.personaje;
    const x = L.persona(s, id);
    if (!x || x.muerto || x.ciudad !== p.ciudad || x.realeza || p.companeros.length >= 2) return false;
    if (p.companeros.some((c) => c.id === id) || L.edad(s, x) < L.MAYORIA) return false;
    const familia = esFamilia(p, x);
    const precio = familia ? 0 : L.sueldo(x) * 20;
    if ((p.afinidad[id] || 0) < 20 || p.cobre < precio) return false;
    p.cobre -= precio;
    p.companeros.push({ id, lealtad: familia ? 60 : 10 });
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
      c.factor = Math.round((0.45 + Math.min(0.55, x.nivel / (p.nivel * 2)) + c.lealtad / 500) * 100) / 100;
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
      const novio = azar(s, hijo.ciudad, rng, { realeza: true, apellido: `de ${valor}` });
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
    Object.values(m.personas).forEach((x) => {
      if (x.muerto || x.jugador) return;
      const edad = L.edad(s, x);
      const protegido = p && x.padres.includes(p.personaId) && (p.menores.includes('thessa') || p.bendiciones.includes('sylvara'));
      if (edad > L.esperanza(x.razas) && rng() < 0.01) morirNPC(s, x, 'de vejez');
      else if (edad < L.MAYORIA) {
        if (!protegido && x.padres.length && rng() < 0.00004) morirNPC(s, x, 'de unas fiebres');
      } else {
        const familia = x.padres.some((id) => m.personas[id] && m.personas[id].jugador);
        if (familia && !x.independiente) {
          // Al crecer, deciden por sí mismos.
          x.independiente = true;
          if (rng() < 0.5) x.ciudad = elegir(rng, Object.keys(D.ciudades));
          W.noticia(s, `${L.nombreCompleto(x)} cumple la mayoría de edad y elige el camino de ${D.clases[x.clase].nombre.toLowerCase()}.`, true);
        }
        if (rng() < 0.015 && x.nivel < 45) x.nivel += 1;
        if (familia && !x.pareja && rng() < 0.001) {
          const boda = azar(s, x.ciudad, rng, { pareja: x.id });
          x.pareja = boda.id;
          W.noticia(s, `${L.nombreCompleto(x)} se casa con ${L.nombreCompleto(boda)}.`);
        } else if (familia && x.pareja && m.personas[x.pareja] && rng() < 0.0008) {
          const otro = m.personas[x.pareja];
          crearPersona(s, {
            nombre: elegir(rng, D.nombres[x.razas[0]]), apellido: x.apellido, razas: [...new Set([x.razas[0], otro.razas[0]])], clase: elegir(rng, clases()),
            oficio: elegir(rng, D.oficios), caracter: elegir(rng, D.caracteres), talento: x.talento, ciudad: x.ciudad, nacido: m.dia, padres: [x.id, otro.id],
          });
        }
        if (familia && !p?.companeros.some((c) => c.id === x.id) && rng() < 0.0002) morirNPC(s, x, 'en una aventura');
      }
    });
    m.reinos.filter((r) => !r.caido).forEach((r) => diaDeReino(s, r, rng));
    if (!p) return;
    if (p.embarazo) {
      p.embarazo.dias -= 1;
      if (p.embarazo.dias <= 0) nacerHijo(s, rng);
    }
    p.tierras.forEach((t) => { p.cobre += L.renta(p, t); });
    // A12: comer cuesta. Nadie se queda en números rojos por ello.
    if (!ausente) p.cobre -= Math.min(p.cobre, 5);
    p.cobre -= Math.min(p.cobre, p.ejercito * 2);
    if (p.ejercito && p.cobre === 0) p.ejercito = Math.max(0, p.ejercito - 5);
    p.companeros = p.companeros.filter((c) => {
      const x = m.personas[c.id];
      if (x.muerto) return false;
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

  function morirNPC(s, x, causa) {
    x.muerto = s.mundo.dia;
    x.causa = causa;
    const p = s.personaje;
    if (p && (x.padres.includes(p.personaId) || p.pareja === x.id)) {
      J.cronica(s, 'muerte', `${L.nombreCompleto(x)} muere ${causa}.`);
      J.diario(s, `${x.nombre} ha muerto ${causa}.`);
      if (p.pareja === x.id) { p.pareja = null; p.casado = false; }
    }
  }

  // Las sentencias (vejez, locura) se cumplen al dormir.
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
    if (s.personaje && s.personaje.sentencia) J.morir(s, null, s.personaje.sentencia);
    return ok;
  };

  // ───── Herencia (§17.2): el hijo mayor; sin hijos, el compañero más leal ─────
  L.heredero = function (s, p) {
    const hijo = L.hijos(s, p.personaId).find((h) => !h.muerto);
    if (hijo) return hijo;
    const leal = [...p.companeros].sort((a, b) => b.lealtad - a.lealtad)[0];
    if (leal) return L.persona(s, leal.id);
    return (p.pareja && L.persona(s, p.pareja)) || null;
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
    const hayAlgo = reino || p.tierras.length || p.estatus >= 4;
    if (!h) {
      if (reino) { perder(s, { ...reino, territorios: [reino.capital] }, Math.random, 'La falta de heredero arrebata'); reino.caido = true; reino.territorios.forEach((c) => delete s.mundo.dueños[c]); }
      return;
    }
    p.herederoNombre = L.nombreCompleto(h);
    if (!hayAlgo) return;
    h.estatus = p.estatus;
    h.apellido = p.apellido;
    h.tierras = p.tierras.map((t) => t.ciudad);
    if (reino) {
      reino.npc = true;
      reino.monarcaId = h.id;
      reino.monarca = L.nombreCompleto(h);
      reino.ejercito += p.ejercito;
    }
    J.cronica(s, 'mundo', `${L.nombreCompleto(h)} hereda ${reino ? `la corona de ${reino.nombre}` : 'el título y las tierras'} de ${p.nombre}.`);
  });
})();
