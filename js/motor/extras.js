// Encantar, reforjar, accesorios, armas legado, doma, historias, Códice y logros.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const W = A.mundo;
  const O = A.oficios;
  const X = (A.extras = {});
  const K = (A.codex = {});

  A.ganchos.completar.push((p) => {
    p.accesorio = p.accesorio || null;
    p.bestias = p.bestias || [];
    p.bestia = p.bestia || null;
    p.arcos = p.arcos || {};
  });
  A.ganchos.mundo.push((s) => {
    const m = s.mundo;
    m.codice = m.codice || { bestias: {}, objetos: {}, ciudades: {}, leyendas: {} };
    m.logros = m.logros || {};
    m.arcos = m.arcos || {};
  });
  A.ganchos.validar.push((s) => {
    const p = s.personaje;
    return !p || !p.accesorio || Boolean(D.objetos[p.accesorio]);
  });

  A.ganchos.bonos.push((p) => {
    const r = [];
    if (p.accesorio) r.push(D.objetos[p.accesorio].bono);
    if (p.bestia && D.enemigos[p.bestia]) {
      const e = D.enemigos[p.bestia];
      const orden = Math.max(0, D.rangos.findIndex((x) => x.id === (e.rango || 'D')));
      r.push({ companero: { nombre: `${e.nombre} (domado)`, factor: 0.5 + orden * 0.08 } });
      if (p.bestia === 'grifo' || p.bestia === 'grifo_viejo') r.push({ viaje: 0.3 });
      else r.push({ emboscada: 4, botin: 3 });
    }
    return r;
  });

  // ───── Accesorios ─────
  X.equiparAccesorio = function (p, id) {
    if (!p.mochila[id] || D.objetos[id].clase !== 'accesorio') return false;
    if (p.accesorio) P.agregar(p, p.accesorio);
    P.agregar(p, id, -1);
    p.accesorio = id;
    ajustarTopes(p);
    return true;
  };
  X.quitarAccesorio = function (p) {
    if (!p.accesorio) return false;
    P.agregar(p, p.accesorio);
    p.accesorio = null;
    ajustarTopes(p);
    return true;
  };
  function ajustarTopes(p) {
    p.pv = Math.min(p.pv, P.pvMax(p));
    p.mana = Math.min(p.mana, P.manaMax(p));
  }

  // ───── Encantamientos y reforja ─────
  const alcanza = (p, pide) => Object.entries(pide).every(([id, n]) => (p.mochila[id] || 0) >= n);
  const gastar = (p, pide) => Object.entries(pide).forEach(([id, n]) => P.agregar(p, id, -n));
  X.encantar = function (s, id) {
    const p = s.personaje;
    const e = D.encantamientos.find((x) => x.id === id);
    if (!e || !O.tiene(p, 'Encantador') || O.nivel(p, 'Encantador') < e.nivel || !alcanza(p, e.pide)) return false;
    gastar(p, e.pide);
    p.arma.encanto = { ...e.efecto, nombre: e.nombre };
    J.avanzar(s, 1);
    O.practicar(s, 'Encantador', e.xp);
    J.diario(s, `Imbuyes tu arma: ${e.nombre}.`);
    return true;
  };
  X.COSTO_REFORJA = { lingote_plata: 2, cristal: 1 };
  X.reforjar = function (s, rng = Math.random) {
    const p = s.personaje;
    if (!O.tiene(p, 'Herrero') || O.nivel(p, 'Herrero') < 2 || !alcanza(p, X.COSTO_REFORJA)) return null;
    gastar(p, X.COSTO_REFORJA);
    const techo = 0.5 + O.nivel(p, 'Herrero') * 0.125;
    p.arma.reforja = rng() < 0.5 ? { dano: Math.round((0.03 + rng() * 0.12 * techo) * 100) / 100 }
      : { critico: Math.max(2, Math.round(3 + rng() * 10 * techo)) };
    J.avanzar(s, 1);
    O.practicar(s, 'Herrero', 40);
    return p.arma.reforja;
  };

  // ───── Armas legado y doma ─────
  A.ganchos.pelea.push((s, pelea) => {
    pelea.caidos.forEach((tipo) => { s.mundo.codice.bestias[tipo] = (s.mundo.codice.bestias[tipo] || 0) + 1; });
    const p = s.personaje;
    if (pelea.resultado !== 'victoria') return;
    p.arma.victorias = (p.arma.victorias || 0) + 1;
    const nivel = Math.min(10, Math.floor(p.arma.victorias / 12));
    if (nivel > (p.arma.nivel || 0)) {
      p.arma.nivel = nivel;
      J.diario(s, `${P.nombreArma(p.arma)} alcanza el nivel ${nivel}.`);
    }
    pelea.caidos.forEach((tipo) => {
      const e = D.enemigos[tipo];
      if (!e || !e.domable || p.bestias.includes(tipo)) return;
      const don = ['cazador', 'invocador'].includes(p.clase) ? 0.15 : 0.02;
      if (Math.random() < don) {
        p.bestias.push(tipo);
        if (!p.bestia) p.bestia = tipo;
        J.diario(s, `Domas un ${e.nombre.toLowerCase()}.`);
      }
    });
  });
  X.elegirBestia = (p, tipo) => {
    if (tipo && !p.bestias.includes(tipo)) return false;
    p.bestia = tipo || null;
    ajustarTopes(p);
    return true;
  };

  // ───── Historias ─────
  const orden = (r) => D.rangos.findIndex((x) => x.id === r);
  // Se ofrecen las que empiezan aquí y las que ya tienes en marcha.
  X.historias = function (s) {
    const p = s.personaje;
    const secretos = P.bonos(p).secretos > 0;
    return D.arcos.filter((a) => {
      if (s.mundo.arcos[a.id]) return false;
      if (p.arcos[a.id] !== undefined) return true;
      return a.pasos[0].ciudad === p.ciudad && orden(P.rango(p)) >= orden(a.rango) - 1 && (!a.secreto || secretos);
    });
  };

  X.avanzarHistoria = function (s, id, rng = Math.random) {
    const p = s.personaje;
    const a = X.historias(s).find((x) => x.id === id);
    if (!a || p.expedicion) return null;
    const i = p.arcos[id] || 0;
    const paso = a.pasos[i];
    if (!paso || paso.ciudad !== p.ciudad) return null;
    const informe = J.informe({ nombre: `${a.titulo}` });
    informe.notas = [paso.texto];
    if (paso.tipo === 'e') {
      if (!alcanza(p, paso.pide)) return null;
      gastar(p, paso.pide);
    }
    if (paso.tipo === 'c') {
      const g = D.escalaGrupo[Math.min(3, paso.enemigos.length)];
      const k = D.escalaRango[a.rango] * 0.8;
      informe.pelea = J.pelear(s, paso.enemigos, { pv: g.pv * k, dano: g.dano * k }, rng);
      informe.resultado = informe.pelea.resultado;
      if (informe.resultado === 'derrota') {
        J.avanzar(s, 1);
        J.morir(s, { nombre: a.titulo });
        return informe;
      }
      J.darXP(s, informe, J.cobrarCaidos(s, informe, rng));
    }
    J.avanzar(s, 1);
    if (informe.resultado === 'victoria') p.arcos[id] = i + 1;
    else informe.notas = ['Te retiras. Podrás volver a intentarlo.'];
    return informe;
  };

  X.decidir = function (s, id, opcion) {
    const p = s.personaje;
    const a = D.arcos.find((x) => x.id === id);
    if (!a || s.mundo.arcos[id] || (p.arcos[id] || 0) < a.pasos.length) return null;
    const f = a.finales[opcion];
    if (!f || p.ciudad !== a.pasos[a.pasos.length - 1].ciudad) return null;
    const ef = f.efecto;
    const premio = [900, 2000, 5000, 12000][Math.min(3, Math.max(0, orden(a.rango) - 2))];
    p.cobre += ef.cobre || premio / 3;
    p.repGremio += ef.rep || Math.round(premio / 100);
    p.favor += ef.favor || 0;
    if (ef.fama) W.ganarFama(s, W.reinoDe(p.ciudad), ef.fama);
    if (ef.objeto) P.agregar(p, ef.objeto, 2);
    if (ef.cordura) p.cordura = Math.max(1, p.cordura + ef.cordura);
    const r = P.ganarXP(p, ef.xp || Math.round(premio / 8));
    s.mundo.arcos[id] = { por: p.nombre, opcion, dia: s.mundo.dia };
    p.hazanas.push(`resolver «${a.titulo}»`);
    J.cronica(s, 'hazana', `${a.titulo}: ${p.nombre} decide. ${f.resultado}`);
    return { texto: f.resultado, subidas: r.subidas };
  };

  // ───── Rumores y Códice (§23) ─────
  X.taberna = function (s, rng = Math.random) {
    const p = s.personaje;
    if (p.cobre < 12) return null;
    p.cobre -= 12;
    J.pasarHoras(s, 2);
    const nuevas = D.leyendas.map((_, i) => i).filter((i) => !s.mundo.codice.leyendas[i]);
    if (nuevas.length && rng() < 0.45) {
      const i = nuevas[Math.floor(rng() * nuevas.length)];
      s.mundo.codice.leyendas[i] = true;
      return `Un viejo cuenta una leyenda: «${D.leyendas[i][0]}». Queda anotada en el Códice.`;
    }
    const pendientes = D.arcos.filter((a) => !a.secreto && !s.mundo.arcos[a.id] && p.arcos[a.id] === undefined);
    if (pendientes.length && rng() < 0.7) {
      const a = pendientes[Math.floor(rng() * pendientes.length)];
      return `Dicen que en ${a.pasos[0].ciudad} pasa algo: «${a.pasos[0].texto}»`;
    }
    const n = s.mundo.noticias[Math.floor(rng() * s.mundo.noticias.length)];
    return n ? `Se comenta: ${n.texto}` : 'Esta noche solo hay canciones.';
  };

  K.revisar = function (s) {
    const c = s.mundo.codice;
    const p = s.personaje;
    if (!p) return;
    p.visitadas.forEach((x) => { c.ciudades[x] = true; });
    const objetos = [...Object.keys(p.mochila), p.arma.id, p.armadura, p.accesorio, ...p.armasGuardadas.map((a) => a.id), ...p.armadurasGuardadas];
    objetos.filter(Boolean).forEach((id) => { c.objetos[id] = true; });
  };
  K.secciones = (s) => {
    const c = s.mundo.codice;
    return {
      ciudades: [Object.keys(c.ciudades).length, Object.keys(D.ciudades).length],
      bestias: [Object.keys(c.bestias).filter((id) => id !== 'rival' && !id.startsWith('maestro')).length,
        Object.keys(D.enemigos).filter((id) => id !== 'rival' && !id.startsWith('maestro')).length],
      objetos: [Object.keys(c.objetos).length, Object.keys(D.objetos).length],
      leyendas: [Object.keys(c.leyendas).length, D.leyendas.length],
      historias: [Object.keys(s.mundo.arcos).length, D.arcos.length],
    };
  };
  K.total = (s) => {
    const lista = Object.values(K.secciones(s));
    const porcentaje = Math.floor((lista.reduce((t, [a, b]) => t + a / b, 0) / lista.length) * 100);
    return { porcentaje };
  };

  // Devuelve los logros recién conseguidos.
  X.revisar = function (s) {
    K.revisar(s);
    const nuevos = D.logros.filter((l) => !s.mundo.logros[l.id] && l.cumple(s));
    nuevos.forEach((l) => { s.mundo.logros[l.id] = { dia: s.mundo.dia, por: s.personaje ? s.personaje.nombre : '' }; });
    return nuevos;
  };
})();
