// Religiones (§18) y clanes (§22).
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const W = A.mundo;
  const S = (A.sociedad = {});

  A.ganchos.completar.push((p) => {
    p.bendiciones = p.bendiciones || [];
    p.menores = p.menores || [];
    p.devocion = p.devocion || {}; // dios → { paso, base }
    p.creencia = p.creencia || null;
    p.maldicion = p.maldicion || 0;
    p.cordura = p.cordura ?? 100;
    p.protector = p.protector || null; // dios local: { ciudad, dias }
    p.clan = p.clan || null; // { id, puntos }
  });
  A.ganchos.mundo.push((s) => { s.mundo.clanes = s.mundo.clanes || []; });

  const mayor = (id) => D.diosesMayores.find((d) => d.id === id);
  const menor = (id) => D.diosesMenores.find((d) => d.id === id);

  A.ganchos.bonos.push((p) => {
    const lista = [
      ...p.bendiciones.map((id) => mayor(id)?.bono).filter(Boolean),
      ...p.menores.map((id) => menor(id)?.bono).filter(Boolean),
    ];
    const fe = D.creencias.find((c) => c.id === p.creencia);
    if (fe) lista.push(fe.bono);
    if (p.maldicion > 0) lista.push({ dano: -0.1, paga: -0.1, botin: -10 });
    if (p.protector) lista.push({ botin: 4, precio: 0.03 });
    if (p.clan) {
      const c = S.clanDe(p);
      const veces = 1 + Math.floor(S.gradoClan(p) / 2);
      if (c.bono) lista.push(escalar(c.bono, veces));
    }
    return lista;
  });
  function escalar(bono, veces) {
    const r = {};
    Object.entries(bono).forEach(([k, v]) => {
      r[k] = k === 'stats' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, b * veces])) : v * veces;
    });
    return r;
  }
  A.ganchos.habilidades.push((p) => (p.clan && S.gradoClan(p) >= 1 && S.clanDe(p).tecnica ? [S.clanDe(p).tecnica] : []));

  // ───── Religiones ─────
  function medir(s, tipo) {
    const p = s.personaje;
    if (tipo === 'victorias') return p.victorias + p.arena.victorias;
    if (tipo === 'ciudades') return p.visitadas.length;
    if (tipo === 'mazmorras') return p.superadas.length;
    if (tipo === 'fama') return W.famaMaxima(p);
    return 0;
  }
  S.progresoPrueba = function (s, d) {
    const [tipo, meta, objeto] = d.prueba;
    const p = s.personaje;
    const actual = tipo === 'entrega' ? p.mochila[objeto] || 0 : medir(s, tipo);
    return { tipo, meta, objeto, actual: Math.min(actual, meta), lista: actual >= meta };
  };

  // Tres pasos: rezar en su templo, hacer la ofrenda y superar la prueba.
  S.devocion = function (s, id) {
    const p = s.personaje;
    const d = mayor(id);
    if (!d || p.ciudad !== d.templo || p.bendiciones.includes(id)) return null;
    const dev = p.devocion[id] || { paso: 0 };
    if (dev.paso === 0) {
      p.devocion[id] = { paso: 1 };
      J.pasarHoras(s, 2);
      return `Rezas ante ${d.nombre}. Ahora espera tu ofrenda.`;
    }
    if (dev.paso === 1) {
      if (p.cobre < d.ofrenda) return null;
      p.cobre -= d.ofrenda;
      dev.paso = 2;
      p.devocion[id] = dev;
      return 'La ofrenda es aceptada. Queda la prueba.';
    }
    const prueba = S.progresoPrueba(s, d);
    if (!prueba.lista) return null;
    if (p.bendiciones.length >= 3) return 'Ya cargas con tres bendiciones mayores. Renuncia a una primero.';
    if (prueba.tipo === 'entrega') P.agregar(p, prueba.objeto, -prueba.meta);
    p.bendiciones.push(id);
    delete p.devocion[id];
    if (id === 'devorador') {
      Object.keys(D.reinosInfo).forEach((r) => W.ganarFama(s, r, -20));
      J.cronica(s, 'mundo', `${p.nombre} se entrega al culto prohibido del Devorador.`);
    }
    J.diario(s, `Recibes la bendición de ${d.nombre}.`);
    return `Recibes la bendición de ${d.nombre}.`;
  };

  S.renunciar = function (s, id) {
    const p = s.personaje;
    if (!p.bendiciones.includes(id)) return false;
    p.bendiciones = p.bendiciones.filter((x) => x !== id);
    p.maldicion = 60;
    p.pv = Math.min(p.pv, P.pvMax(p));
    J.diario(s, `Renuncias a ${mayor(id)?.nombre || id}. Cae sobre ti su desfavor.`);
    return true;
  };

  S.ofrendaMenor = function (s, id) {
    const p = s.personaje;
    const d = menor(id);
    if (!d || p.ciudad !== d.templo || p.menores.includes(id) || p.cobre < d.ofrenda) return false;
    p.cobre -= d.ofrenda;
    p.menores.push(id);
    J.diario(s, `${d.nombre} acepta tu ofrenda.`);
    return true;
  };

  S.protectorLocal = function (s) {
    const p = s.personaje;
    const costo = 40;
    if (p.cobre < costo) return false;
    p.cobre -= costo;
    p.protector = { ciudad: p.ciudad, dias: 10 };
    // Rezar a un poder pequeño devuelve algo de juicio.
    p.cordura = Math.min(100, p.cordura + 15);
    J.pasarHoras(s, 2);
    return true;
  };

  S.abrazar = function (s, id) {
    const p = s.personaje;
    if (!D.creencias.some((c) => c.id === id) || p.creencia === id) return false;
    // Cambiar de fe tiene consecuencias (§18.3).
    if (p.creencia) Object.keys(D.reinosInfo).forEach((r) => W.ganarFama(s, r, -10));
    p.creencia = id;
    J.diario(s, `Abrazas la fe: ${D.creencias.find((c) => c.id === id).nombre}.`);
    return true;
  };

  A.ganchos.dia.push((s) => {
    const p = s.personaje;
    if (!p) return;
    if (p.maldicion > 0) p.maldicion -= 1;
    if (p.protector) {
      p.protector.dias -= 1;
      if (p.protector.dias <= 0) p.protector = null;
    }
    if (p.bendiciones.includes('devorador')) {
      p.cordura = Math.max(0, p.cordura - 1);
      if (p.cordura === 0) p.sentencia = 'perdió la razón ante el Devorador';
    } else p.cordura = Math.min(100, p.cordura + 0.5);
  });

  // ───── Clanes ─────
  S.clanDe = (p) => (p.clan ? D.clanes.find((c) => c.id === p.clan.id) || { id: p.clan.id, nombre: p.clan.nombre, bono: { paga: 0.05 } } : null);
  S.gradoClan = (p) => (p.clan ? D.gradosClan.filter((g) => p.clan.puntos >= g.puntos).length - 1 : -1);
  S.propio = (s) => (s.personaje && s.mundo.clanes.find((c) => c.lider === s.personaje.nombre && !c.npc)) || null;

  S.clanesAqui = (s) => {
    const c = s.personaje.ciudad;
    return [...D.clanes.filter((x) => x.ciudades.includes(c)), ...s.mundo.clanes.filter((x) => x.npc && x.sede === c)];
  };

  // La pertenencia es permanente.
  S.unirse = function (s, id) {
    const p = s.personaje;
    const c = S.clanesAqui(s).find((x) => x.id === id);
    if (!c || p.clan || p.repGremio < 70) return false;
    p.clan = { id, nombre: c.nombre, puntos: 0 };
    J.diario(s, `Juras lealtad a ${c.nombre}.`);
    J.cronica(s, 'rango', `${p.nombre} se une a ${c.nombre}.`);
    return true;
  };

  S.misionClan = function (s, rng = Math.random) {
    const p = s.personaje;
    const c = S.clanDe(p);
    if (!c || p.expedicion || !S.clanesAqui(s).some((x) => x.id === c.id)) return null;
    const orden = D.rangos.map((r) => r.id);
    const tope = orden.indexOf(P.rango(p));
    const opciones = J.misionesVisibles(s).filter((m) => !m.unica && m.enemigos.length && orden.indexOf(m.rango) >= Math.max(0, tope - 1));
    if (!opciones.length) return null;
    const m = opciones[Math.floor(rng() * opciones.length)];
    const informe = J.informe({ nombre: `Encargo de ${c.nombre}: ${m.nombre}` });
    informe.notas = [];
    informe.pelea = J.pelear(s, m.enemigos, m.peligro || D.rangos.find((r) => r.id === m.rango).peligro, rng);
    informe.resultado = informe.pelea.resultado;
    J.avanzar(s, m.tiempo);
    if (informe.resultado === 'derrota') {
      J.morir(s, { nombre: informe.mision.nombre });
      return informe;
    }
    J.darXP(s, informe, J.cobrarCaidos(s, informe, rng));
    if (informe.resultado === 'victoria') {
      const puntos = 12 + orden.indexOf(m.rango) * 8;
      const antes = S.gradoClan(p);
      p.clan.puntos += puntos;
      informe.paga = Math.round(J.pagaMision(p, m) * 0.7);
      p.cobre += informe.paga;
      informe.notas.push(`Ganas ${puntos} puntos de clan.`);
      if (S.gradoClan(p) > antes) informe.notas.push(`Asciendes a ${D.gradosClan[S.gradoClan(p)].nombre}.`);
    }
    return informe;
  };

  // ───── Tu propio clan ─────
  S.COSTO_CLAN = 5000;
  S.fundar = function (s, nombre, color) {
    const p = s.personaje;
    const limpio = (nombre || '').trim().slice(0, 40);
    if (!limpio || p.clan || (p.estatus || 0) < 3 || p.cobre < S.COSTO_CLAN) return false;
    p.cobre -= S.COSTO_CLAN;
    const id = `propio${s.mundo.clanes.length + 1}`;
    s.mundo.clanes.push({
      id, nombre: limpio, color: /^#[0-9a-f]{6}$/i.test(color) ? color : '#8f1d2c', sede: p.ciudad, fundador: p.nombre, lider: p.nombre,
      miembros: [], base: 0, tesoro: 0, territorios: [], npc: false,
    });
    p.clan = { id, nombre: limpio, puntos: 600 };
    p.hazanas.push(`fundar ${limpio}`);
    J.cronica(s, 'hazana', `${p.nombre} funda el clan ${limpio} en ${p.ciudad}.`);
    return true;
  };

  const oficiosRecluta = ['Herrero', 'Cocinero', 'Peletero', 'Carpintero', 'Alquimista', 'Mercader', 'Minero', 'Joyero'];
  S.cupo = (c) => 5 + c.base * 5;
  S.costoRecluta = (c) => 400 + c.miembros.length * 120;
  S.reclutar = function (s, rng = Math.random) {
    const p = s.personaje;
    const c = S.propio(s);
    if (!c || p.ciudad !== c.sede || c.miembros.length >= S.cupo(c) || p.cobre < S.costoRecluta(c)) return null;
    p.cobre -= S.costoRecluta(c);
    const raza = Object.keys(D.nombres)[Math.floor(rng() * 7)];
    // Nadie del clan ni de la ciudad responde ya por ese nombre.
    let nombre = A.legado.bautizo(s, c.sede, raza, rng).nombre;
    for (let i = 0; i < 20 && c.miembros.some((m) => m.nombre === nombre); i += 1) nombre = A.legado.bautizo(s, c.sede, raza, rng).nombre;
    const m = { nombre, raza, oficio: oficiosRecluta[Math.floor(rng() * oficiosRecluta.length)], poder: 3 + Math.floor(rng() * 8) + c.base * 2 };
    c.miembros.push(m);
    J.pasarHoras(s, 2);
    return m;
  };
  S.costoBase = (c) => [3000, 10000, 30000][c.base];
  S.mejorarBase = function (s) {
    const p = s.personaje;
    const c = S.propio(s);
    if (!c || c.base >= 3 || p.cobre < S.costoBase(c)) return false;
    p.cobre -= S.costoBase(c);
    c.base += 1;
    return true;
  };
  S.retirar = function (s) {
    const c = S.propio(s);
    if (!c || s.personaje.ciudad !== c.sede || c.tesoro < 1) return 0;
    const n = Math.floor(c.tesoro);
    s.personaje.cobre += n;
    c.tesoro -= n;
    return n;
  };
  S.poder = (c) => c.miembros.reduce((t, m) => t + m.poder, 0);
  S.defensa = (ciudad) => (D.capitales.includes(ciudad) ? 90 : 40);

  // Guerra de territorio: tus reclutas empujan y tú peleas contra el defensor.
  S.conquistar = function (s, rng = Math.random) {
    const p = s.personaje;
    const c = S.propio(s);
    if (!c || c.territorios.includes(p.ciudad) || c.miembros.length < 3 || p.expedicion) return null;
    const informe = J.informe({ nombre: `Guerra de territorio por ${p.ciudad}` });
    informe.notas = [];
    informe.pelea = J.pelear(s, [D.capitales.includes(p.ciudad) ? 'campeon_negro' : 'capitan'], 1.6, rng);
    informe.resultado = informe.pelea.resultado;
    J.avanzar(s, 3);
    if (informe.resultado === 'derrota') {
      J.morir(s, { nombre: informe.mision.nombre });
      return informe;
    }
    J.darXP(s, informe, J.cobrarCaidos(s, informe, rng));
    const fuerza = S.poder(c) * (0.8 + rng() * 0.4);
    if (informe.resultado === 'victoria' && fuerza >= S.defensa(p.ciudad)) {
      c.territorios.push(p.ciudad);
      informe.notas.push(`${c.nombre} controla ahora ${p.ciudad}.`);
      W.noticia(s, `${c.nombre} toma el control de ${p.ciudad}.`, true);
      W.ganarFama(s, W.reinoDe(p.ciudad), -10);
    } else if (c.miembros.length) {
      const baja = c.miembros.splice(Math.floor(rng() * c.miembros.length), 1)[0];
      informe.notas.push(`El asalto fracasa. Pierdes a ${baja.nombre}.`);
    }
    return informe;
  };

  A.ganchos.dia.push((s, { rng }) => {
    s.mundo.clanes.forEach((c) => {
      const produccion = c.miembros.reduce((t, m) => t + m.poder * (m.oficio === 'Mercader' ? 3 : 2), 0);
      const sueldos = c.miembros.reduce((t, m) => t + m.poder, 0);
      const tributo = c.territorios.length * 60 * (c.base + 1);
      c.tesoro = Math.max(0, c.tesoro + produccion - sueldos + tributo);
      if (rng() < 0.03) c.miembros.forEach((m) => { if (rng() < 0.3) m.poder = Math.min(40, m.poder + 1); });
      // Un clan sin su fundador sigue su camino.
      if (c.npc && rng() < 0.004 && c.miembros.length < 15) {
        c.miembros.push({ nombre: D.nombres.humano[Math.floor(rng() * 16)], raza: 'humano', oficio: 'Herrero', poder: 4 });
      }
    });
  });

  A.ganchos.muerte.push((s, p) => {
    const c = s.mundo.clanes.find((x) => x.lider === p.nombre && !x.npc);
    if (!c) return;
    c.npc = true;
    const heredero = [...c.miembros].sort((a, b) => b.poder - a.poder)[0];
    c.lider = (p.herederoNombre) || (heredero ? heredero.nombre : 'un consejo de veteranos');
    J.cronica(s, 'mundo', `${c.nombre} queda en manos de ${c.lider}.`);
  });
})();
