// El mundo vivo (§10, §11): viajes, calendario, guerras, fama, comercio, mazmorras, arena y jefes.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const W = (A.mundo = {});

  const elegir = (rng, lista) => lista[Math.floor(rng() * lista.length)];
  const reinoDe = (c) => D.ciudades[c].reino;
  W.reinoDe = reinoDe;
  W.diaDelAnio = (dia) => ((dia - 1) % 120) + 1;

  A.ganchos.mundo.push((s) => {
    const m = s.mundo;
    m.noticias = m.noticias || [];
    m.guerras = m.guerras || [];
    m.plagas = m.plagas || {};
    m.dueños = m.dueños || {}; // ciudades conquistadas: ciudad → reino
    m.migracion = m.migracion || null;
  });
  A.ganchos.completar.push((p) => {
    p.fama = p.fama || {};
    p.visitadas = p.visitadas || [p.ciudad];
    p.carga = p.carga || {};
    p.arena = p.arena || { victorias: 0, torneos: 0, ultimoTorneo: 0 };
    p.expedicion = p.expedicion || null;
    p.superadas = p.superadas || [];
  });
  A.ganchos.nacer.push((s) => {
    const p = s.personaje;
    const reino = reinoDe(p.ciudad);
    if (p.fama[reino] === undefined) p.fama[reino] = 5;
  });

  // ───── Noticias y fama ─────
  W.noticia = function (s, texto, importante = false) {
    s.mundo.noticias.unshift({ dia: s.mundo.dia, texto });
    s.mundo.noticias.length = Math.min(s.mundo.noticias.length, 80);
    if (importante) J.cronica(s, 'mundo', texto);
  };

  // La fama arranca según cómo trata cada reino a tu raza (§3).
  W.fama = function (p, reino) {
    const trato = p.razas.reduce((t, r) => t + (D.reinosInfo[reino].raza[r] || 0), 0) / p.razas.length;
    return Math.round((p.fama[reino] || 0) + trato);
  };
  W.ganarFama = function (s, reino, n) {
    const p = s.personaje;
    p.fama[reino] = Math.max(-100, Math.min(1000, (p.fama[reino] || 0) + n));
  };
  W.famaMaxima = (p) => Math.max(...Object.keys(D.reinosInfo).map((r) => W.fama(p, r)));
  A.ganchos.bonos.push((p) => {
    const f = W.fama(p, reinoDe(p.ciudad));
    return [{ precio: Math.max(-0.15, Math.min(0.12, f / 1000)) }];
  });

  // ───── Viajes ─────
  W.distancia = (a, b) => Math.round(Math.hypot(D.ciudades[a].x - D.ciudades[b].x, D.ciudades[a].y - D.ciudades[b].y) * 2);
  W.porMar = (a, b) => D.reinosInfo[reinoDe(a)].continente !== D.reinosInfo[reinoDe(b)].continente
    || (reinoDe(a) === 'Veylar' && a !== b);

  W.ruta = function (p, destino) {
    const km = W.distancia(p.ciudad, destino);
    const mar = W.porMar(p.ciudad, destino);
    let dias = mar ? Math.max(2, Math.min(4, Math.ceil(km / 250))) : Math.max(1, Math.round(km / 120));
    // El viaje rápido a ciudades conocidas ahorra un día.
    if (p.visitadas.includes(destino) && dias > 1) dias -= 1;
    dias = Math.max(1, Math.round(dias * (1 - Math.min(0.5, P.bonos(p).viaje))));
    const pasaje = mar ? 120 : 0;
    const peligro = Math.max(0, (p.visitadas.includes(destino) ? 18 : 30) - P.bonos(p).emboscada);
    return { km, mar, dias, pasaje, peligro };
  };

  // Enemigos de camino: nunca por encima de tu propio rango.
  function asaltantes(p, destino, mar, rng) {
    const orden = D.rangos.map((r) => r.id);
    const tope = Math.max(0, orden.indexOf(P.rango(p)) - 1);
    const reino = reinoDe(destino);
    const candidatas = D.misiones.filter((m) => !m.unica && (mar ? m.reino === 'Veylar' : m.reino === reino)
      && m.enemigos.length && orden.indexOf(m.rango) <= tope);
    return candidatas.length ? elegir(rng, candidatas) : D.misiones.find((m) => m.id === 'jauria');
  }

  W.viajar = function (s, destino, rng = Math.random) {
    const p = s.personaje;
    if (!D.ciudades[destino] || destino === p.ciudad || p.expedicion) return null;
    const ruta = W.ruta(p, destino);
    if (p.cobre < ruta.pasaje) return null;
    p.cobre -= ruta.pasaje;
    const informe = J.informe({ nombre: `Camino a ${destino}` });
    informe.notas = [];

    if (rng() * 100 < ruta.peligro) {
      const m = asaltantes(p, destino, ruta.mar, rng);
      informe.mision = { nombre: `Emboscada camino a ${destino}` };
      // La primera emboscada de cada ruta avisa, no mata; después huir funciona si tu táctica lo contempla.
      const clave = `ruta:${[p.ciudad, destino].sort().join('-')}`;
      p.emboscadas = p.emboscadas || {};
      const primera = !p.emboscadas[clave];
      p.emboscadas[clave] = true;
      informe.pelea = J.pelear(s, m.enemigos, m.peligro || D.rangos.find((r) => r.id === m.rango).peligro, rng, [], { huidaSegura: true, seguro: primera });
      if (primera) informe.notas.push('Era tu primera emboscada en esta ruta: ahora sabes lo que acecha.');
      informe.resultado = informe.pelea.resultado;
      if (informe.resultado === 'derrota') {
        J.morir(s, { nombre: informe.mision.nombre });
        return informe;
      }
      J.darXP(s, informe, J.cobrarCaidos(s, informe, rng));
      if (informe.resultado === 'huida') informe.notas.push('Escapas por un sendero y sigues el viaje.');
    }

    const cielo = A.tiempo.clima(s, p.ciudad);
    if (['tormenta', 'nieve', 'arena'].includes(cielo)) {
      ruta.dias += 1;
      informe.notas.push(`El mal tiempo retrasa la marcha un día.`);
    }
    for (let i = 0; i < ruta.dias; i += 1) {
      J.pasarHoras(s, 10);
      J.pasarHoras(s, 14, { descanso: true });
      // Viajar también recolecta (§13).
      if (rng() < 0.35) {
        const hallazgo = elegir(rng, ruta.mar ? ['pescado'] : ['hierba', 'carne', 'madera', 'hierro']);
        if (D.objetos[hallazgo]) {
          P.agregar(p, hallazgo, 1);
          informe.notas.push(`En el camino recoges ${D.objetos[hallazgo].nombre.toLowerCase()}.`);
        }
      }
    }
    p.ciudad = destino;
    p.acompanante = null;
    if (!p.visitadas.includes(destino)) p.visitadas.push(destino);
    p.pv = Math.min(P.pvMax(p), p.pv + Math.ceil(P.pvMax(p) * 0.25 * ruta.dias));
    p.mana = Math.min(P.manaMax(p), p.mana + Math.ceil(P.manaMax(p) * 0.3 * ruta.dias));
    informe.notas.unshift(`Llegas a ${destino} tras ${ruta.dias} ${ruta.dias === 1 ? 'día' : 'días'}.`);
    J.diario(s, `Llegas a ${destino}.`);
    return informe;
  };

  // ───── Calendario ─────
  D.festivales = [
    { dia: 10, nombre: 'Fiesta de la Siembra', texto: 'Todo el mundo estrena ropa y deudas.' },
    { dia: 40, nombre: 'Noche de las Linternas', texto: 'Los ríos se llenan de luces.' },
    { dia: 70, nombre: 'Feria de las Cosechas', texto: 'Los precios caen y la cerveza sube.' },
    { dia: 100, nombre: 'Noche de los Ancestros', texto: 'Los enanos nombran a sus muertos.' },
  ];
  W.festivalHoy = (dia) => D.festivales.find((f) => { const d = W.diaDelAnio(dia); return d >= f.dia && d < f.dia + 3; });
  W.jefesPresentes = (s) => D.jefesMundo.filter((j) => {
    const d = W.diaDelAnio(s.mundo.dia);
    return !s.mundo.jefesMuertos[j.id] && d >= j.dia && d < j.dia + j.dura;
  });
  W.proximos = function (s, cuantos = 6) {
    const hoy = W.diaDelAnio(s.mundo.dia);
    const faltan = (d) => (d - hoy + 120) % 120;
    return [
      ...D.festivales.map((f) => ({ en: faltan(f.dia), texto: f.nombre })),
      ...D.jefesMundo.filter((j) => !s.mundo.jefesMuertos[j.id]).map((j) => ({ en: faltan(j.dia), texto: `${j.nombre} en ${j.ciudad}` })),
      { en: (7 - (s.mundo.dia % 7)) % 7, texto: 'Torneo semanal en las capitales' },
      { en: faltan(85), texto: 'Gran migración de bestias hacia el sur' },
    ].sort((a, b) => a.en - b.en).slice(0, cuantos);
  };

  const sucesosMenores = [
    'Una caravana fue asaltada cerca de $C.', 'Boda política en $C: dos casas sellan una alianza.', 'En $C nacen niños con magia y nadie sabe por qué.',
    'Un incendio arrasa el barrio bajo de $C.', 'Un caballero sin nombre fue visto en $C.', 'La guardia de $C desmantela una estafa piramidal disfrazada de secta.',
    'Llegan cartas vacías con sello real a $C.', 'Cosecha récord en los alrededores de $C.', 'Desaparece gente de ojos azules en $C.', 'El ciervo blanco fue visto junto a $C. Los viejos temen por un rey.',
  ];

  W.dueño = (s, c) => s.mundo.dueños[c] || reinoDe(c);

  function terminarGuerra(s, g, rng) {
    const poder = (lado, reino) => D.reinosInfo[reino].fuerza * (0.7 + rng() * 0.6) + g.apoyo[lado];
    const ganaA = poder(0, g.a) >= poder(1, g.b);
    const [vence, cae] = ganaA ? [g.a, g.b] : [g.b, g.a];
    const botin = Object.keys(D.ciudades).filter((c) => W.dueño(s, c) === cae && !D.capitales.includes(c));
    let texto = `Termina la guerra: ${vence} vence a ${cae}`;
    if (botin.length) {
      const c = elegir(rng, botin);
      s.mundo.dueños[c] = vence;
      texto += ` y se queda con ${c}`;
    }
    W.noticia(s, `${texto}.`, true);
    if (g.heroe && g.apoyo[ganaA ? 0 : 1] >= 3) J.cronica(s, 'hazana', `La guerra entre ${g.a} y ${g.b} la decidió ${g.heroe}.`);
  }

  W.declarar = function (s, a, b, dura, rng = Math.random) {
    s.mundo.guerras.push({ a, b, desde: s.mundo.dia, hasta: s.mundo.dia + (dura || 20 + Math.floor(rng() * 40)), apoyo: [0, 0], heroe: null });
    W.noticia(s, `${a} declara la guerra a ${b}.`, true);
    const per = s.personaje;
    if (per && A.vida && [a, b].includes(reinoDe(per.ciudad))) {
      const quien = Object.values(s.mundo.personas).find((x) => !x.muerto && !x.jugador && x.ciudad === per.ciudad && x.nacido < s.mundo.dia - 2400);
      if (quien) A.vida.escribir(s, quien.id, 'felicitacion', `Ha estallado la guerra entre ${a} y ${b}. Buscan brazos en el frente. Ten cuidado con lo que decides.`, {});
    }
  };

  A.ganchos.dia.push((s, ctx) => {
    const { rng } = ctx;
    const m = s.mundo;
    m.guerras = m.guerras.filter((g) => {
      if (m.dia < g.hasta) return true;
      terminarGuerra(s, g, rng);
      return false;
    });
    if (m.guerras.length < 2 && rng() < 0.025) {
      const reinos = Object.keys(D.reinosInfo);
      const ocupados = m.guerras.flatMap((g) => [g.a, g.b]);
      const a = rng() < 0.4 ? 'Varkhan' : elegir(rng, reinos);
      const vecinos = reinos.filter((r) => r !== a && !ocupados.includes(r) && D.reinosInfo[r].continente === D.reinosInfo[a].continente);
      if (vecinos.length && !ocupados.includes(a)) W.declarar(s, a, elegir(rng, vecinos), 0, rng);
    }
    Object.entries(m.plagas).forEach(([c, hasta]) => { if (m.dia >= hasta) delete m.plagas[c]; });
    if (rng() < 0.006) {
      const c = elegir(rng, Object.keys(D.ciudades));
      m.plagas[c] = m.dia + 15;
      W.noticia(s, `Una plaga cierra los mercados de ${c}.`, true);
    }
    if (rng() < 0.08) W.noticia(s, elegir(rng, sucesosMenores).replace('$C', elegir(rng, Object.keys(D.ciudades))));
    const hoy = W.diaDelAnio(m.dia);
    D.festivales.filter((f) => f.dia === hoy).forEach((f) => W.noticia(s, `Empieza la ${f.nombre}. ${f.texto}`));
    D.jefesMundo.filter((j) => j.dia === hoy && !m.jefesMuertos[j.id]).forEach((j) => W.noticia(s, `${j.nombre} ha aparecido cerca de ${j.ciudad}.`, true));
    if (hoy === 85) W.noticia(s, 'La gran migración del norte baja hacia el sur.', true);
    // Los reinos conquistados a veces se rebelan.
    Object.keys(m.dueños).forEach((c) => {
      if (D.reinosInfo[m.dueños[c]] && rng() < 0.004) {
        W.noticia(s, `${c} se rebela y vuelve con ${reinoDe(c)}.`, true);
        delete m.dueños[c];
      }
    });
  });

  // ───── Guerra: puedes tomar partido ─────
  W.guerrasAqui = (s) => s.mundo.guerras.filter((g) => [g.a, g.b].includes(reinoDe(s.personaje.ciudad)));
  W.combatirGuerra = function (s, indice, rng = Math.random) {
    const p = s.personaje;
    const g = s.mundo.guerras[indice];
    const reino = reinoDe(p.ciudad);
    if (!g || ![g.a, g.b].includes(reino)) return null;
    const enemigo = g.a === reino ? g.b : g.a;
    const lado = g.a === reino ? 0 : 1;
    const orden = D.rangos.map((r) => r.id);
    const mio = Math.min(orden.indexOf(P.rango(p)), 5);
    const tropas = [['recluta'], ['recluta'], ['desertor', 'recluta'], ['mercenario', 'desertor'], ['hechicero_guerra'], ['campeon_negro']][mio];
    const informe = J.informe({ nombre: `Batalla contra ${enemigo}` });
    const k = D.escalaRango[orden[mio]] * 0.8;
    const g2 = D.escalaGrupo[tropas.length];
    informe.pelea = J.pelear(s, tropas, { pv: g2.pv * k, dano: g2.dano * k }, rng);
    informe.resultado = informe.pelea.resultado;
    J.avanzar(s, 2);
    if (informe.resultado === 'derrota') {
      J.morir(s, { nombre: informe.mision.nombre });
      return informe;
    }
    const xp = J.cobrarCaidos(s, informe, rng);
    if (informe.resultado === 'victoria') {
      g.apoyo[lado] += 1;
      g.heroe = p.nombre;
      informe.paga = 150 * (mio + 1) ** 2;
      p.cobre += informe.paga;
      p.repGremio += 8 * (mio + 1);
      W.ganarFama(s, reino, 15);
      W.ganarFama(s, enemigo, -15);
      p.guerra = (p.guerra || 0) + 1;
    }
    J.darXP(s, informe, xp);
    return informe;
  };

  // ───── Forjas de élite: el equipo no se queda estancado (§14) ─────
  W.enForja = function (p) {
    if (!['forja', 'armas', 'armaduras'].includes(D.ciudades[p.ciudad].especialidad)) return [];
    const orden = D.rangos.findIndex((r) => r.id === P.rango(p));
    const arma = D.clases[p.clase].arma;
    const pesada = ['guerrero', 'clerigo'].includes(p.clase);
    const grados = [[4, 4, 'runica'], [6, 5, 'dragon'], [7, 6, 'celestial']];
    return grados.filter(([minimo]) => orden >= minimo).flatMap(([, n, nombre]) => {
      const sufijo = nombre === 'runica' && !pesada ? 'runico' : nombre;
      return [`${arma}${n}`, `${pesada ? 'coraza' : 'manto'}_${sufijo}`];
    });
  };

  // ───── Comercio ─────
  W.capacidad = (p) => 12 + (p.oficios.includes('Mercader') ? 36 : 0) + P.bonos(p).carga;
  W.cargaActual = (p) => Object.values(p.carga).reduce((a, b) => a + b, 0);
  W.precioBase = function (s, id, c) {
    const g = D.mercancias[id];
    const esp = D.ciudades[c].especialidad;
    let f = g.abunda.includes(esp) ? 0.8 : g.falta.includes(esp) ? 1.25 : 1;
    // Oscilación determinista: cambia cada diez días.
    const semilla = [...(id + c)].reduce((t, x) => t + x.charCodeAt(0), 0) + Math.floor(s.mundo.dia / 10) * 7;
    f *= 0.92 + (semilla % 17) / 100;
    if (s.mundo.plagas[c]) f *= 1.5;
    const enGuerra = s.mundo.guerras.some((gu) => [gu.a, gu.b].includes(reinoDe(c)));
    if (enGuerra && (id === 'armas' || id === 'grano')) f *= id === 'armas' ? 1.2 : 1.35;
    if (W.festivalHoy(s.mundo.dia)) f *= 0.95;
    return Math.round(g.base * f);
  };
  W.precios = function (s, id) {
    const p = s.personaje;
    const mercader = p.oficios.includes('Mercader');
    const nivel = mercader && A.oficios ? A.oficios.nivel(p, 'Mercader') : 0;
    const margen = mercader ? Math.max(0.04, 0.09 - nivel * 0.0125) : 0.14;
    const base = W.precioBase(s, id, p.ciudad) * W.presion(s, id);
    return { compra: Math.round(base * (1 + margen)), venta: Math.round(base * (1 - margen)) };
  };
  // Cada unidad comprada encarece la plaza y cada unidad vendida la abarata; se recupera en unos días.
  W.PRESION = 0.004;
  W.presion = (s, id, extra = 0) => {
    const n = ((s.mundo.presion || {})[`${s.personaje.ciudad}:${id}`] || 0) + extra;
    return 1 + Math.max(-0.2, Math.min(0.2, n * W.PRESION));
  };
  A.ganchos.mundo.push((s) => { s.mundo.presion = s.mundo.presion || {}; s.mundo.saqueo = s.mundo.saqueo || {}; });
  A.ganchos.dia.push((s) => {
    const p = s.mundo.presion;
    Object.keys(p).forEach((k) => {
      p[k] = Math.sign(p[k]) * Math.max(0, Math.abs(p[k]) - 6);
      if (!p[k]) delete p[k];
    });
  });
  W.comerciar = function (s, id, cantidad) {
    const p = s.personaje;
    const g = D.mercancias[id];
    if (!g || (g.soloMercader && !p.oficios.includes('Mercader'))) return 0;
    const clave = `${p.ciudad}:${id}`;
    const mover = (d) => { s.mundo.presion[clave] = Math.max(-50, Math.min(50, (s.mundo.presion[clave] || 0) + d)); };
    let n = 0;
    if (cantidad > 0) {
      const tope = Math.min(cantidad, W.capacidad(p) - W.cargaActual(p));
      let total = 0;
      while (n < tope) {
        const precio = W.precios(s, id).compra;
        if (p.cobre < precio) break;
        p.cobre -= precio;
        total += precio;
        n += 1;
        mover(1);
      }
      if (n <= 0) return 0;
      const antes = p.carga[id] || 0;
      p.costes = p.costes || {};
      p.costes[id] = ((p.costes[id] || 0) * antes + total) / (antes + n);
      p.carga[id] = antes + n;
    } else {
      n = Math.min(-cantidad, p.carga[id] || 0);
      if (n <= 0) return 0;
      const referencia = W.precios(s, id).venta;
      let total = 0;
      for (let i = 0; i < n; i += 1) {
        total += W.precios(s, id).venta;
        mover(-1);
      }
      p.cobre += total;
      p.carga[id] -= n;
      const ganancia = Math.round(total - n * (p.costes?.[id] || referencia));
      p.gananciaComercio = (p.gananciaComercio || 0) + ganancia;
      if (p.oficios.includes('Mercader') && ganancia > 0 && A.oficios) A.oficios.practicar(s, 'Mercader', Math.min(80, Math.ceil(ganancia / 40)));
      if (!p.carga[id]) delete p.carga[id];
      n = -n;
    }
    return n;
  };

  // ───── Mazmorras ─────
  W.mazmorrasAqui = (p) => D.mazmorras.filter((m) => m.ciudad === p.ciudad);
  const salaPeligro = (m, grupo) => {
    // Las salas son algo más débiles que una misión del mismo rango: se encadenan.
    const g = D.escalaGrupo[grupo.length] || D.escalaGrupo[3];
    const f = D.escalaRango[m.rango] * 0.8;
    return { pv: g.pv * f, dano: g.dano * f };
  };
  W.entrar = function (s, id) {
    const p = s.personaje;
    const m = D.mazmorras.find((x) => x.id === id);
    if (!m || m.ciudad !== p.ciudad || p.expedicion) return false;
    if (D.rangos.findIndex((r) => r.id === P.rango(p)) < D.rangos.findIndex((r) => r.id === m.rango) - 1) return false;
    p.expedicion = { id, piso: 0 };
    J.diario(s, `Entras en ${m.nombre}.`);
    return true;
  };
  W.RESTOS = 0.1;
  W.ENFRIAMIENTO = 30;
  W.restos = function (s, m, piso) {
    const visto = ((s.mundo.saqueo || {})[m.id] || [])[piso];
    if (Number.isFinite(visto)) return s.mundo.dia - visto < W.ENFRIAMIENTO ? 0 : W.RESTOS;
    // Partidas anteriores: una mazmorra ya conquistada solo guarda restos.
    return s.personaje.superadas.includes(m.id) || s.mundo.jefesMuertos[`mazmorra:${m.id}`] ? W.RESTOS : 1;
  };
  W.salir = function (s) {
    if (!s.personaje.expedicion) return false;
    s.personaje.expedicion = null;
    J.avanzar(s, 1);
    return true;
  };
  W.bajar = function (s, rng = Math.random) {
    const p = s.personaje;
    if (!p.expedicion) return null;
    const m = D.mazmorras.find((x) => x.id === p.expedicion.id);
    if (!m) { p.expedicion = null; return null; }
    const piso = p.expedicion.piso;
    const esJefe = piso >= m.salas.length;
    const grupo = esJefe ? [m.jefe] : m.salas[piso];
    const informe = J.informe({ nombre: `${m.nombre}: ${esJefe ? 'sala final' : `piso ${piso + 1}`}` });
    informe.notas = [];
    const kJefe = D.escalaRango[D.enemigos[m.jefe].rango || m.rango] * 0.85;
    informe.pelea = J.pelear(s, grupo, esJefe ? { pv: kJefe, dano: kJefe } : salaPeligro(m, grupo), rng);
    informe.resultado = informe.pelea.resultado;
    J.avanzar(s, 1);
    if (informe.resultado === 'derrota') {
      J.morir(s, { nombre: m.nombre });
      return informe;
    }
    const restos = W.restos(s, m, piso);
    // Pisos ya saqueados enseñan poco.
    const llevaba = { ...p.mochila };
    const ensena = J.cobrarCaidos(s, informe, rng);
    if (restos < 1) {
      // En un piso saqueado el botín y la experiencia se reducen igual que el oro.
      informe.botin = informe.botin.filter((id) => {
        if (rng() < restos) return true;
        P.agregar(p, id, -Math.min(1, (p.mochila[id] || 0) - (llevaba[id] || 0)));
        return false;
      });
    }
    J.darXP(s, informe, Math.round(ensena * restos));
    if (informe.resultado === 'huida') {
      p.expedicion = null;
      informe.notas.push('Sales de la mazmorra a la carrera.');
      return informe;
    }
    const orden = D.rangos.findIndex((r) => r.id === m.rango);
    // Lo saqueado queda saqueado en el mundo: nada durante treinta días y después solo restos.
    if (restos) (s.mundo.saqueo[m.id] = s.mundo.saqueo[m.id] || [])[piso] = s.mundo.dia;
    const oro = Math.round(40 * (orden + 1) ** 2.4 * (piso + 1) * (0.8 + rng() * 0.4) * restos);
    p.cobre += oro;
    informe.paga = oro;
    if (!restos) informe.notas.push('Aquí no queda nada que llevarse: vuelve cuando pase un mes.');
    if (restos === 1 && rng() < 0.15 + piso * 0.1) {
      P.agregar(p, 'cristal', 1);
      informe.notas.push('Encuentras un cristal de maná.');
    }
    if (esJefe) {
      p.expedicion = null;
      // La gloria solo se gana la primera vez.
      if (!p.superadas.includes(m.id)) {
        p.repGremio += 40 * (orden + 1);
        W.ganarFama(s, reinoDe(p.ciudad), 10 * (orden + 1));
      }
      // En la última sala suele quedar un tratado de tu escuela.
      const libro = (D.tecnicasNuevas || []).find((t) => t.escuela === D.escuelaClase[p.clase] && !p.tecnicas[t.id] && !p.mochila[`libro_${t.id}`]);
      if (libro && restos === 1 && rng() < 0.5) {
        P.agregar(p, `libro_${libro.id}`);
        informe.notas.push(`Encuentras: ${D.objetos[`libro_${libro.id}`].nombre}.`);
      }
      if (!p.superadas.includes(m.id)) p.superadas.push(m.id);
      const clave = `mazmorra:${m.id}`;
      if (!s.mundo.jefesMuertos[clave]) {
        // El tesoro es único: quien llega primero se lo lleva para siempre.
        s.mundo.jefesMuertos[clave] = { por: p.nombre, dia: s.mundo.dia };
        const o = D.objetos[m.premio];
        if (o.clase === 'arma') p.armasGuardadas.push({ id: m.premio, durabilidad: o.durabilidad });
        else p.armadurasGuardadas.push(m.premio);
        informe.notas.push(`Tesoro: ${o.nombre}.`);
        p.hazanas.push(`vaciar ${m.nombre}`);
        J.cronica(s, 'hazana', `${p.nombre} conquista ${m.nombre} y se lleva ${o.nombre}.`);
      } else informe.notas.push(`El tesoro ya se lo llevó ${s.mundo.jefesMuertos[clave].por}.`);
    } else {
      p.expedicion.piso += 1;
      informe.notas.push(p.expedicion.piso >= m.salas.length ? 'Queda la sala final.' : 'Puedes seguir bajando o salir con lo que llevas.');
    }
    return informe;
  };

  // ───── Jefes de mundo: acuden otros cazadores ─────
  W.cazarJefe = function (s, id, rng = Math.random) {
    const p = s.personaje;
    const j = W.jefesPresentes(s).find((x) => x.id === id);
    if (!j || j.ciudad !== p.ciudad || p.expedicion) return null;
    const f = D.fuerzaRango.A;
    const aliados = ['Lanza de la guardia', 'Cazadora errante', 'Mago del gremio'].map((nombre) => ({
      nombre, pv: Math.round(f.pv * 1.3), dano: f.dano.map((x) => x * 1.2), armadura: 24,
    }));
    const informe = J.informe({ nombre: j.nombre });
    informe.pelea = J.pelear(s, [id], 1, rng, aliados, { rondas: 60 });
    informe.resultado = informe.pelea.resultado;
    J.avanzar(s, 3);
    if (informe.resultado === 'derrota') {
      J.morir(s, { nombre: `la cacería de ${j.nombre}` });
      return informe;
    }
    J.darXP(s, informe, J.cobrarCaidos(s, informe, rng));
    if (informe.resultado === 'victoria') {
      informe.paga = 25000;
      p.cobre += informe.paga;
      p.repGremio += 1200;
      Object.keys(D.reinosInfo).forEach((r) => W.ganarFama(s, r, 40));
      p.jefesMundo = (p.jefesMundo || 0) + 1;
      W.noticia(s, `${p.nombre} abate a ${j.nombre}. El mundo entero lo sabe.`, true);
    }
    return informe;
  };

  // ───── Arena y torneos: no son a muerte ─────
  const rivales = ['Bruna la Zurda', 'El Joven Castell', 'Orsk Dientes', 'Mireia de Velmir', 'Ser Tadeo', 'La Garza', 'Hakim el Paciente', 'Ylva Nieve', 'El Sin Nombre'];
  function rival(p, ronda, rng) {
    const orden = D.rangos.findIndex((r) => r.id === P.rango(p));
    const f = D.fuerzaRango[D.rangos[orden].id];
    const k = (0.8 + ronda * 0.15 + Math.min(0.4, p.arena.victorias * 0.01));
    const nombre = elegir(rng, rivales);
    D.enemigos.rival = {
      nombre, pv: Math.round(f.pv * k), dano: f.dano.map((x) => Math.round(x * k)), armadura: f.armadura, agilidad: f.agilidad,
      xp: Math.round(f.xp * 0.6), botin: [], arquetipo: elegir(rng, ['guerrero', 'picaro', 'mago']),
    };
    return { orden, nombre };
  }
  function duelo(s, ronda, rng) {
    const p = s.personaje;
    const r = rival(p, ronda, rng);
    const k = D.escalaRango[D.rangos[r.orden].id] * 0.75;
    const pelea = J.pelear(s, ['rival'], { pv: k, dano: k }, rng);
    if (pelea.resultado !== 'victoria') p.pv = Math.max(1, p.pv);
    return { ...r, pelea };
  }
  // La arena es campo de pruebas, no mina: un duelo al día en cada capital.
  W.puedeDuelo = (s) => ((s.personaje.arena.duelos || {})[s.personaje.ciudad] !== s.mundo.dia);
  W.arena = function (s, rng = Math.random) {
    const p = s.personaje;
    if (!D.capitales.includes(p.ciudad) || p.expedicion || p.pv < P.pvMax(p) * 0.3 || !W.puedeDuelo(s)) return null;
    p.arena.duelos = { ...(p.arena.duelos || {}), [p.ciudad]: s.mundo.dia };
    const { orden, nombre, pelea } = duelo(s, 0, rng);
    const informe = J.informe({ nombre: `Duelo contra ${nombre}` });
    Object.assign(informe, { pelea, resultado: pelea.resultado, prueba: true, amistoso: true, notas: [] });
    J.avanzar(s, 1);
    if (pelea.resultado === 'victoria') {
      p.arena.victorias += 1;
      informe.paga = 15 * (orden + 1) ** 2;
      p.cobre += informe.paga;
      J.darXP(s, informe, D.enemigos.rival.xp);
    } else informe.notas.push('El árbitro detiene el duelo.');
    return informe;
  };
  W.hayTorneo = (s) => s.mundo.dia % 7 === 0 && D.capitales.includes(s.personaje.ciudad) && s.personaje.arena.ultimoTorneo !== s.mundo.dia;
  W.torneo = function (s, rng = Math.random) {
    const p = s.personaje;
    if (!W.hayTorneo(s) || p.expedicion || p.pv < P.pvMax(p) * 0.5) return null;
    p.arena.ultimoTorneo = s.mundo.dia;
    let ganadas = 0;
    let ultimo;
    for (let ronda = 1; ronda <= 3; ronda += 1) {
      ultimo = duelo(s, ronda, rng);
      if (ultimo.pelea.resultado !== 'victoria') break;
      ganadas += 1;
      p.pv = Math.min(P.pvMax(p), p.pv + Math.round(P.pvMax(p) * 0.35));
      p.mana = Math.min(P.manaMax(p), p.mana + Math.round(P.manaMax(p) * 0.35));
    }
    const informe = J.informe({ nombre: `Torneo de ${p.ciudad}: ${ganadas === 3 ? 'final' : `ronda ${ganadas + 1}`}` });
    Object.assign(informe, { pelea: ultimo.pelea, resultado: ultimo.pelea.resultado, prueba: true, amistoso: true, notas: [`Rondas ganadas: ${ganadas} de 3.`] });
    J.avanzar(s, 2);
    if (ganadas === 3) {
      const orden = ultimo.orden;
      p.arena.torneos += 1;
      informe.paga = 120 * (orden + 1) ** 2;
      p.cobre += informe.paga;
      p.repGremio += 15 * (orden + 1);
      W.ganarFama(s, reinoDe(p.ciudad), 25);
      J.darXP(s, informe, D.fuerzaRango[D.rangos[orden].id].xp * 2);
      if (p.arena.torneos === 1) p.hazanas.push(`ganar el torneo de ${p.ciudad}`);
      J.cronica(s, 'hazana', `${p.nombre} gana el torneo de ${p.ciudad}.`);
    }
    return informe;
  };

  // ───── Repetir misiones (§24): se detiene si bajas del 50 % de vida ─────
  W.repetir = function (s, id, veces = 5, rng = Math.random) {
    const total = { hechas: 0, paga: 0, motivo: '' };
    for (let i = 0; i < veces; i += 1) {
      const p = s.personaje;
      if (p.pv < P.pvMax(p) * 0.5) { total.motivo = 'Te detienes: te queda menos de la mitad de la vida.'; break; }
      const informe = J.hacerMision(s, id, rng);
      if (!informe) break;
      if (informe.resultado === 'derrota') return { ...total, informe };
      if (informe.resultado !== 'victoria') { total.motivo = 'Te detienes tras una retirada.'; break; }
      total.hechas += 1;
      total.paga += informe.paga;
    }
    return total;
  };

  // ───── Adelantar el tiempo (§10) ─────
  W.pasarDias = function (s, dias, rng = Math.random) {
    const p = s.personaje;
    const enCasa = A.legado && A.legado.tieneCasaAqui(p);
    const costoDia = enCasa ? 0 : Math.round(J.COSTO_POSADA * P.rasgos(p.razas).precio);
    let pasados = 0;
    const inicio = s.mundo.dia;
    while (s.mundo.dia < inicio + dias && s.personaje && p.cobre >= costoDia && !p.expedicion) {
      p.cobre -= costoDia;
      J.dormir(s, false, true);
    }
    pasados = s.mundo.dia - inicio;
    if (s.personaje) {
      p.fatiga = 0;
      p.pv = P.pvMax(p);
      p.mana = P.manaMax(p);
      if (pasados) J.diario(s, `Pasan ${pasados} días tranquilos.`);
    }
    return pasados;
  };

  // ───── Progresión sin conexión (§10) ─────
  // Un día de juego por cada dos horas fuera, con un tope de ocho horas (cuatro días). Nunca se pelea.
  W.alVolver = function (s, ahora = Date.now(), rng = Math.random) {
    const antes = s.mundo.ultimaVez;
    s.mundo.ultimaVez = ahora;
    if (!antes) return null;
    const dias = Math.min(4, Math.floor((ahora - antes) / 7200000));
    if (dias < 1) return null;
    const tesoro = s.personaje ? s.personaje.cobre : 0;
    for (let i = 0; i < dias; i += 1) {
      s.mundo.dia += 1;
      J.nuevoDia(s, { rng, ausente: true });
    }
    // Tus oficios siguen dando algo: el 60 % de una jornada.
    const recogido = {};
    const p = s.personaje;
    if (p) {
      D.nodos.filter((n) => n.nivel === 0 && p.oficios.includes(n.oficio) && n.herramienta && p.mochila[n.herramienta]).forEach((n) => {
        n.botin.forEach(([objeto, min, max, pct, deNoche]) => {
          const cantidad = Math.floor(dias * ((min + max) / 2) * (pct / 100) * 0.6 * 3);
          if (!deNoche && cantidad > 0) { P.agregar(p, objeto, cantidad); recogido[objeto] = (recogido[objeto] || 0) + cantidad; }
        });
      });
      if (p.sentencia) J.morir(s, null, p.sentencia);
    }
    return { dias, ganado: s.personaje ? s.personaje.cobre - tesoro : 0, recogido };
  };
})();
