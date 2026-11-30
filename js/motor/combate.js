// Combate automático (§9). Simula la pelea completa y devuelve los sucesos para el visor.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const C = (A.combate = {});

  const VENCE = { guerrero: 'picaro', picaro: 'mago', mago: 'guerrero' };
  const MAX_RONDAS = 40;
  // M9: las ocho clases entran en el triángulo.
  const ARQUETIPO = C.ARQUETIPO = { guerrero: 'guerrero', clerigo: 'guerrero', monje: 'guerrero', picaro: 'picaro', cazador: 'picaro', mago: 'mago', alquimista: 'mago', invocador: 'mago' };

  C.reducirPorArmadura = (dano, armadura) => dano * (1 - armadura / (armadura + 30));

  function entre(rng, [min, max]) { return min + rng() * (max - min); }
  function prob(rng, pct) { return rng() * 100 < pct; }

  function triangulo(atacante, defensor) {
    if (!atacante.arquetipo || !defensor.arquetipo) return 1;
    if (VENCE[atacante.arquetipo] === defensor.arquetipo) return 1.25;
    if (VENCE[defensor.arquetipo] === atacante.arquetipo) return 0.8;
    return 1;
  }

  function crearJugador(p) {
    const clase = D.clases[p.clase];
    const arma = D.objetos[p.arma.id];
    const rasgos = A.personaje.rasgos(p.razas);
    const bonos = A.personaje.bonos(p);
    const roto = p.arma.durabilidad <= 0;
    const stats = { ...p.stats };
    Object.entries(bonos.stats).forEach(([k, v]) => { stats[k] += v; });
    let venenoArma = 0;
    p.efectos.forEach((e) => {
      const efecto = D.objetos[e.id].efecto;
      Object.entries(efecto.stats || {}).forEach(([k, v]) => { stats[k] += v; });
      venenoArma = Math.max(venenoArma, efecto.veneno || 0);
    });
    const ramas = A.personaje.ramasDe(p).map((r) => (p.maestria === r.id && r.habilidad.mult
      ? { ...r.habilidad, mult: r.habilidad.mult * 1.3 } : r.habilidad));
    // El filo suma obra maestra, uso (arma legado), encantamiento y reforja.
    const filo = 1 + (p.arma.bono || 0) + (p.arma.nivel || 0) * 0.02 + ((p.arma.encanto && p.arma.encanto.dano) || 0)
      + ((p.arma.reforja && p.arma.reforja.dano) || 0);
    const extras = A.ganchos.habilidades.flatMap((f) => f(p));
    return {
      id: 'j', bando: 'a', nombre: p.nombre, esJugador: true,
      pv: p.pv, pvMax: A.personaje.pvMax(p), mana: p.mana, manaMax: A.personaje.manaMax(p),
      dano: arma.dano.map((d) => d * filo * (roto ? 0.7 : 1) * (1 + (p.nivel - 1) * 0.03)),
      // La fuerza ayuda a todos, aunque el arma dependa de otro atributo.
      escala: (1 + stats[clase.statArma] * 0.06) * (clase.statArma === 'fuerza' ? 1 : 1 + stats.fuerza * 0.02) * (1 + bonos.dano),
      // La magia es fuerte pero cuesta maná: su poder no depende del filo del arma.
      poderMagico: (9 + arma.dano[1] * filo * 0.35 + p.nivel * 0.8) * (1 + stats.inteligencia * 0.04) * rasgos.magia * (1 + bonos.magia),
      armadura: D.objetos[p.armadura].armadura + (clase.armadura || 0) + bonos.armadura + stats.resistencia * 0.5,
      agilidad: stats.agilidad + bonos.agilidad, suerte: stats.suerte,
      critico: bonos.critico + ((p.arma.encanto && p.arma.encanto.critico) || 0) + ((p.arma.reforja && p.arma.reforja.critico) || 0),
      curaExtra: 1 + bonos.cura, venenoArma, companeros: bonos.companeros, primerCritico: bonos.primerCritico > 0,
      velocidad: arma.velocidad + (clase.rafaga || 0), iniciativaExtra: rasgos.iniciativa,
      arquetipo: ARQUETIPO[p.clase], regenera: 1 + p.nivel / 10,
      // Las técnicas de las ramas tienen preferencia sobre las básicas.
      habilidades: (A.tecnicas ? A.tecnicas.equipadas(p) : [...ramas.reverse(), ...extras, ...clase.habilidades]).filter((h) => !p.tactica.apagadas.includes(h.id)),
      usadas: {},
    };
  }

  function crearEnemigo(id, i, endurecer, peligro) {
    const e = D.enemigos[id];
    const pv = Math.round(e.pv * endurecer);
    return {
      id: `e${i}`, bando: 'b', tipo: id, nombre: e.nombre, pv, pvMax: pv,
      dano: e.dano, escala: peligro, armadura: e.armadura, agilidad: e.agilidad, suerte: 2,
      velocidad: 1, arquetipo: e.arquetipo || null, veneno: e.veneno, furia: e.furia, noMuerto: e.noMuerto, pesado: pv >= 300,
    };
  }

  const foto = (u) => ({
    id: u.id, bando: u.bando, nombre: u.nombre, pv: Math.max(0, Math.round(u.pv)), pvMax: u.pvMax,
    mana: u.manaMax ? Math.round(u.mana) : null, manaMax: u.manaMax || null,
  });

  // No modifica al personaje: A.juego aplica el resultado.
  // peligro multiplica el daño enemigo según el rango de la misión.
  // peligro puede ser un número (daño) o { pv, dano }. aliados: cazadores que acuden a un jefe de mundo.
  // opciones: rondas (límite), huidaSegura (retirarse siempre funciona), seguro (nadie muere).
  C.simular = function (p, enemigos, rng = Math.random, peligro = 1, aliados = [], opciones = {}) {
    const jugador = crearJugador(p);
    const escala = typeof peligro === 'number' ? { pv: 1, dano: peligro } : peligro;
    const endurecer = A.personaje.rasgos(p.razas).enemigoPV * escala.pv;
    const unidades = [jugador, ...enemigos.map((id, i) => crearEnemigo(id, i, endurecer, escala.dano))];
    aliados.forEach((x, i) => unidades.push({
      id: `a${i}`, bando: 'a', nombre: x.nombre, pv: x.pv, pvMax: x.pv, dano: x.dano, escala: 1,
      armadura: x.armadura, agilidad: 10, suerte: 5, velocidad: 1,
    }));
    jugador.companeros.forEach((c, i) => {
      const poder = Math.max(jugador.poderMagico, jugador.dano[1] * jugador.escala * 0.9) * c.factor;
      const pv = Math.round(jugador.pvMax * 0.4 * c.factor);
      unidades.push({
        id: `c${i}`, bando: 'a', nombre: c.nombre, pv, pvMax: pv, dano: [poder * 0.3, poder * 0.45],
        escala: 1, armadura: 8, agilidad: 6, suerte: 2, velocidad: 1,
      });
    });
    const sucesos = [];
    const inicio = unidades.map(foto);
    const pociones = { pocion: p.mochila.pocion || 0, pocion_mayor: p.mochila.pocion_mayor || 0 };
    const usadas = { pocion: 0, pocion_mayor: 0 };
    let resultado = null;

    const anotar = (s) => sucesos.push(s);
    const vivos = (bando) => unidades.filter((u) => u.bando === bando && u.pv > 0);

    function herir(atacante, objetivo, bruto, extra = {}) {
      let dano = bruto * triangulo(atacante, objetivo);
      if (objetivo.guardia > 0) dano *= 0.5;
      dano = Math.max(1, Math.round(dano));
      objetivo.pv = Math.max(0, objetivo.pv - dano);
      anotar({ t: 'dano', de: atacante.id, a: objetivo.id, dano, pv: objetivo.pv, ...extra });
      if (objetivo.pv <= 0) anotar({ t: 'caida', a: objetivo.id, texto: `${objetivo.nombre} cae.` });
      return dano;
    }

    function aturdir(objetivo, h) {
      if (objetivo.pv > 0 && h && h.aturde && prob(rng, h.aturde)) {
        objetivo.aturdido = true;
        anotar({ t: 'texto', texto: `${objetivo.nombre} queda aturdido.` });
      }
    }

    function golpe(atacante, objetivo, h) {
      if (objetivo.pv <= 0) return;
      const esquiva = Math.max(0, Math.min(35, 3 + objetivo.agilidad * 1.2 - atacante.agilidad * 0.5));
      if (objetivo.esquivas > 0) {
        objetivo.esquivas -= 1;
        anotar({ t: 'esquiva', de: atacante.id, a: objetivo.id, habilidad: h && h.nombre });
        return;
      }
      if (!(h && h.infalible) && prob(rng, esquiva)) {
        anotar({ t: 'esquiva', de: atacante.id, a: objetivo.id, habilidad: h && h.nombre });
        return;
      }
      const forzado = atacante.primerCritico;
      atacante.primerCritico = false;
      const critico = forzado || prob(rng, 4 + atacante.suerte + (atacante.critico || 0) + ((h && h.critico) || 0));
      const sagrado = h && h.contraNoMuerto && objetivo.noMuerto ? h.contraNoMuerto : 1;
      const base = entre(rng, atacante.dano) * atacante.escala * ((h && h.mult) || 1) * sagrado * (critico ? 2 : 1);
      herir(atacante, objetivo, C.reducirPorArmadura(base, objetivo.armadura), { critico, habilidad: h && h.nombre });
      if (objetivo.pv <= 0) return;
      if (h && h.tipo === 'veneno') envenenar(objetivo, atacante.poderMagico * 0.15 + entre(rng, atacante.dano) * atacante.escala * 0.3, h.turnos);
      efectos(atacante, objetivo, h, entre(rng, atacante.dano) * atacante.escala * ((h && h.mult) || 1));
      aturdir(objetivo, h);
      if (atacante.venenoArma && !objetivo.venenoActivo && prob(rng, atacante.venenoArma)) {
        envenenar(objetivo, entre(rng, atacante.dano) * atacante.escala * 0.35, 3);
      }
      if (atacante.veneno && prob(rng, atacante.veneno)) envenenar(objetivo, 4, 3);
    }

    // Romper armadura, saltar a otro rival y robar vida valen para golpes y hechizos.
    function efectos(atacante, objetivo, h, base) {
      if (!h) return;
      if (h.rompe && objetivo.pv > 0 && !objetivo.rota) {
        objetivo.rota = true;
        objetivo.armadura *= h.rompe;
        anotar({ t: 'texto', texto: `La armadura de ${objetivo.nombre} cede.` });
      }
      if (h.salta) {
        const otro = vivos(objetivo.bando).find((x) => x !== objetivo);
        if (otro) herir(atacante, otro, C.reducirPorArmadura(base * h.salta, otro.armadura * 0.5), { habilidad: h.nombre });
      }
      if (h.drena && h.tipo === 'golpe') curar(atacante, base * h.drena * 0.6, h.nombre);
    }

    function envenenar(u, dano, turnos) {
      u.venenoActivo = { dano: Math.max(1, Math.round(dano)), turnos };
      anotar({ t: 'texto', texto: `${u.nombre} está envenenado.` });
    }

    function curar(u, cantidad, habilidad) {
      const cura = Math.round(Math.min(u.pvMax - u.pv, cantidad));
      u.pv += cura;
      anotar({ t: 'cura', a: u.id, cantidad: cura, pv: u.pv, habilidad });
    }

    function lanzar(u, h) {
      const rivales = vivos(u.bando === 'a' ? 'b' : 'a');
      if (h.tipo === 'magia') {
        (h.area ? rivales : [rivales[0]]).forEach((o) => {
          if (!o) return;
          const sagrado = h.contraNoMuerto && o.noMuerto ? h.contraNoMuerto : 1;
          const base = u.poderMagico * h.mult * sagrado * (0.85 + rng() * 0.3);
          const dano = herir(u, o, C.reducirPorArmadura(base, o.armadura * 0.5), { habilidad: h.nombre });
          efectos(u, o, h, base);
          aturdir(o, h);
          if (h.drena) curar(u, dano * h.drena, h.nombre);
        });
      } else if (h.tipo === 'golpe' || h.tipo === 'veneno') {
        (h.area ? rivales : [rivales[0]]).forEach((o) => o && golpe(u, o, h));
      } else if (h.tipo === 'cura') {
        (h.grupo ? vivos(u.bando) : [u]).forEach((x) => curar(x, (u.poderMagico * h.mult + x.pvMax * 0.08) * u.curaExtra, h.nombre));
      } else if (h.tipo === 'guardia') {
        (h.grupo ? vivos(u.bando) : [u]).forEach((x) => { x.guardia = h.turnos; });
        anotar({ t: 'texto', de: u.id, habilidad: h.nombre, texto: `${u.nombre} usa ${h.nombre}: recibirá la mitad del daño.` });
      } else if (h.tipo === 'sombra') {
        u.esquivas = h.esquivas;
        anotar({ t: 'texto', de: u.id, habilidad: h.nombre, texto: `${u.nombre} se funde con la sombra.` });
      } else if (h.tipo === 'invocar') {
        const pv = Math.round((14 + u.poderMagico * 0.9) * (h.factor || 1));
        const espiritu = {
          id: 's', bando: 'a', nombre: 'Espíritu invocado', pv, pvMax: pv,
          dano: [u.poderMagico * 0.26, u.poderMagico * 0.38], escala: 1, armadura: 4,
          agilidad: 5, suerte: 2, velocidad: 1,
        };
        unidades.push(espiritu);
        anotar({ t: 'invoca', unidad: foto(espiritu), habilidad: h.nombre, texto: `${u.nombre} invoca un espíritu.` });
      }
    }

    function elegirHabilidad(u) {
      const rivales = vivos('b').length;
      const restante = vivos('b').reduce((t, x) => t + x.pv, 0);
      return u.habilidades.find((h) => {
        if (u.mana < h.mana || (h.usos && (u.usadas[h.id] || 0) >= h.usos)) return false;
        if (h.tipo === 'cura') return u.pv < u.pvMax * 0.5;
        if (restante < 50 && (h.casteo || h.area || (h.mult || 0) >= 2)) return false;
        if (h.tipo === 'guardia') return !u.guardia && u.pv < u.pvMax * 0.8;
        if (h.tipo === 'invocar') return !unidades.some((x) => x.id === 's');
        if (h.tipo === 'sombra') return !u.esquivas && u.pv < u.pvMax * 0.85;
        if (h.tipo === 'veneno') return !vivos('b')[0].venenoActivo;
        if (h.area) return rivales > 1 || !u.habilidades.some((x) => x.mult && !x.area && x.tipo !== 'cura');
        return true;
      });
    }

    function turnoJugador(u) {
      const t = p.tactica;
      const parte = (u.pv / u.pvMax) * 100;
      if (t.retirada && parte <= t.retirada) {
        const huir = opciones.huidaSegura || opciones.seguro ? 101 : Math.min(90, 40 + u.agilidad * 4);
        if (prob(rng, huir)) {
          resultado = 'huida';
          anotar({ t: 'texto', texto: `${u.nombre} se retira de la pelea.` });
        } else {
          anotar({ t: 'texto', texto: `${u.nombre} intenta retirarse, pero le cortan el paso.` });
        }
        return;
      }
      if (t.pocion && parte <= t.pocion && pociones.pocion + pociones.pocion_mayor > 0) {
        // La poción mayor se reserva para los apuros, salvo que sea la única.
        const id = pociones.pocion_mayor && (parte <= 25 || !pociones.pocion) ? 'pocion_mayor' : 'pocion';
        pociones[id] -= 1;
        usadas[id] += 1;
        curar(u, u.pvMax * D.objetos[id].cura, D.objetos[id].nombre);
        return;
      }
      if (u.cargando) {
        const h = u.cargando;
        u.cargando = null;
        lanzar(u, h);
        return;
      }
      const h = elegirHabilidad(u);
      if (h) {
        u.mana -= h.mana;
        u.usadas[h.id] = (u.usadas[h.id] || 0) + 1;
        anotar({ t: 'mana', a: u.id, mana: u.mana });
        if (h.casteo) {
          u.cargando = h;
          anotar({ t: 'texto', de: u.id, habilidad: `Canaliza ${h.nombre}`, texto: `${u.nombre} empieza a canalizar ${h.nombre}.` });
        } else lanzar(u, h);
        return;
      }
      atacar(u);
    }

    function atacar(u) {
      const rivales = vivos(u.bando === 'a' ? 'b' : 'a');
      if (!rivales.length) return;
      const objetivo = u.bando === 'a' ? rivales[0] : rivales[Math.floor(rng() * rivales.length)];
      u.turnos = (u.turnos || 0) + 1;
      const furioso = u.furia && u.pv < u.pvMax * 0.3;
      golpe(u, objetivo, u.pesado && u.turnos % 4 === 0 ? { nombre: 'Golpe brutal', mult: 1.35 } : furioso ? { nombre: 'Furia', mult: 1.2 } : undefined);
      // Las armas rápidas a veces golpean dos veces.
      if (u.velocidad > 1 && prob(rng, (u.velocidad - 1) * 100) && objetivo.pv > 0) golpe(u, objetivo);
    }

    for (let ronda = 1; ronda <= (opciones.rondas || MAX_RONDAS) && !resultado; ronda += 1) {
      anotar({ t: 'ronda', n: ronda });
      // A7: el maná vuelve poco a poco durante la pelea.
      if (ronda > 1 && jugador.pv > 0 && jugador.mana < jugador.manaMax) {
        jugador.mana = Math.min(jugador.manaMax, jugador.mana + jugador.regenera);
        anotar({ t: 'mana', a: jugador.id, mana: Math.floor(jugador.mana) });
      }
      const orden = unidades.filter((u) => u.pv > 0)
        .map((u) => ({ u, ini: u.agilidad + (u.iniciativaExtra || 0) + rng() * 8 }))
        .sort((x, y) => y.ini - x.ini);

      for (const { u } of orden) {
        if (resultado || u.pv <= 0) continue;
        if (u.venenoActivo) {
          const v = u.venenoActivo;
          u.pv = Math.max(0, u.pv - v.dano);
          anotar({ t: 'dano', a: u.id, dano: v.dano, pv: u.pv, habilidad: 'Veneno' });
          v.turnos -= 1;
          if (v.turnos <= 0) u.venenoActivo = null;
          if (u.pv <= 0) anotar({ t: 'caida', a: u.id, texto: `${u.nombre} sucumbe al veneno.` });
        }
        if (u.pv > 0) {
          if (u.aturdido) {
            u.aturdido = false;
            anotar({ t: 'texto', texto: `${u.nombre} pierde el turno.` });
          } else if (u.esJugador) turnoJugador(u);
          else atacar(u);
          if (u.guardia > 0) u.guardia -= 1;
        }
        if (jugador.pv <= 0) resultado = 'derrota';
        else if (!vivos('b').length) resultado = 'victoria';
      }
    }
    if (!resultado) {
      resultado = 'huida';
      anotar({ t: 'texto', texto: 'La pelea se alarga demasiado y te retiras.' });
    }
    if (resultado === 'derrota' && opciones.seguro) {
      resultado = 'huida';
      jugador.pv = 1;
      anotar({ t: 'texto', texto: `${jugador.nombre} logra escapar con vida por muy poco.` });
    }
    anotar({ t: 'fin', resultado });

    return {
      resultado, sucesos, inicio, usadas, tecnicas: { ...jugador.usadas },
      pv: Math.max(0, Math.round(jugador.pv)), mana: Math.floor(jugador.mana),
      caidos: unidades.filter((u) => u.bando === 'b' && u.pv <= 0).map((u) => u.tipo),
    };
  };
})();
