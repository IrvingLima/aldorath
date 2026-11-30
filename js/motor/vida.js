// El motor de vida: la gente de Aldorath tiene rutinas, metas, vínculos y memoria,
// vive aunque no la mires y a veces es ella quien te busca.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const T = A.tiempo;
  const W = A.mundo;
  const L = A.legado;
  const V = (A.vida = {});

  const ANIO = 120;
  // Densidad: las capitales bullen; las demás ciudades son más chicas.
  V.cupo = (c) => (D.capitales.includes(c) ? 16 : 10);
  const elegir = (rng, lista) => lista[Math.floor(rng() * lista.length)];
  const nombre = (x) => L.nombreCompleto(x);
  const rangoDe = (rep) => D.rangos.filter((r) => rep >= r.rep).pop().id;
  V.rangoDe = (x) => rangoDe(x.rep || 0);

  A.ganchos.mundo.push((s) => {
    s.mundo.historias = s.mundo.historias || [];
    s.mundo.poblado = s.mundo.poblado || false;
  });
  A.ganchos.completar.push((p) => {
    p.cartas = p.cartas || [];
    p.siguienteCarta = p.siguienteCarta || 1;
    p.deudas = p.deudas || [];
    p.rivales = p.rivales || [];
    p.acompanante = p.acompanante || null;
    p.hablado = p.hablado || {};
    p.contacto = p.contacto || {};
  });

  // Rellena la vida interior de cualquier persona, incluidas las creadas por otros sistemas.
  V.animar = function (x, rng = Math.random) {
    if (x.ambicion) return x;
    x.ambicion = elegir(rng, Object.keys(D.ambiciones));
    x.oro = x.realeza ? 40000 : 50 + Math.floor(rng() * 600);
    x.rep = Math.max(0, Math.round((x.nivel - 1) * (20 + rng() * 40)));
    x.vinculos = {};
    x.recuerdos = [];
    x.herido = 0;
    x.genero = x.genero || (rng() < 0.5 ? 'mujer' : 'hombre');
    return x;
  };

  function nuevaPersona(s, ciudad, rng, extra = {}) {
    const raza = rng() < 0.45 ? 'humano' : elegir(rng, Object.keys(D.razas));
    const edad = extra.edad ?? 17 + Math.floor(rng() * 30);
    const genero = extra.genero || (rng() < 0.5 ? 'mujer' : 'hombre');
    const bautizo = L.bautizo(s, ciudad, (extra.razas || [raza])[0], rng, genero);
    const x = L.crearPersona(s, {
      genero,
      nombre: bautizo.nombre, apellido: bautizo.apellido, razas: [raza], clase: elegir(rng, Object.keys(D.clases)),
      oficio: elegir(rng, D.oficios), caracter: elegir(rng, D.caracteres), talento: elegir(rng, D.talentos).id, ciudad,
      nacido: s.mundo.dia - edad * ANIO - Math.floor(rng() * ANIO), nivel: 1 + Math.floor(rng() * Math.max(1, (edad - 15) / 2)),
      ...extra,
    });
    delete x.edad;
    return V.animar(x, rng);
  }
  V.apellidos = ['del Vado', 'Piedrablanca', 'Sotorojo', 'de la Marca', 'Hierroviejo', 'Lunaclara', 'Torrealta', 'Cardenal', 'Brezal', 'Salmuera',
    'Valdehierro', 'Roble', 'Cuervonegro', 'Espinar', 'Mareasur', 'Nevado', 'Ceniza', 'Alcaudón', 'Fuentefría', 'Trigal'];

  V.contar = function (s, ciudad, texto, ids = [], importante = false) {
    s.mundo.historias.unshift({ dia: s.mundo.dia, ciudad, texto, ids });
    s.mundo.historias.length = Math.min(s.mundo.historias.length, 300);
    if (importante) W.noticia(s, texto);
  };

  const vivosPorCiudad = (s) => {
    const mapa = {};
    Object.values(s.mundo.personas).forEach((x) => {
      if (x.muerto || x.jugador) return;
      (mapa[x.ciudad] = mapa[x.ciudad] || []).push(x);
    });
    return mapa;
  };

  // Antes de que nazcas, el mundo ya lleva semanas andando.
  V.poblar = function (s, rng = Math.random) {
    if (s.mundo.poblado) { V.densificar(s, rng); return; }
    s.mundo.poblado = true;
    s.mundo.densidad = 2;
    const mapa = vivosPorCiudad(s);
    Object.keys(D.ciudades).forEach((c) => {
      for (let n = (mapa[c] || []).length; n < V.cupo(c); n += 1) nuevaPersona(s, c, rng);
      if (D.capitales.includes(c) && !(mapa[c] || []).some((x) => x.realeza)) {
        nuevaPersona(s, c, rng, {
          realeza: true, titulo: c === 'Veylmar' ? 'Heredero pirata' : 'Heredero de la corona',
          apellido: `de ${D.ciudades[c].reino}`, caracter: 'orgulloso', edad: 18 + Math.floor(rng() * 8),
        });
      }
    });
    for (let i = 0; i < 75; i += 1) V.dia(s, rng, true);
    s.mundo.historias = s.mundo.historias.slice(0, 40);
    if (!s.mundo.guerras.length) W.declarar(s, 'Varkhan', 'Mirell', 55, rng);
    W.noticia(s, 'La regente Isaura vuelve a aplazar la coronación en Aldenmar.');
    W.noticia(s, 'Los balleneros de Isenvar piden arpones más grandes.');
  };

  // Las partidas empezadas con menos gente se llenan una sola vez.
  V.densificar = function (s, rng = Math.random) {
    if (s.mundo.densidad === 2) return;
    s.mundo.densidad = 2;
    const mapa = vivosPorCiudad(s);
    Object.keys(D.ciudades).forEach((c) => {
      for (let n = (mapa[c] || []).filter((x) => L.edad(s, x) >= L.MAYORIA).length; n < V.cupo(c); n += 1) nuevaPersona(s, c, rng);
    });
  };

  // ───── Un día en la vida de cada persona ─────
  V.dia = function (s, rng, silencio = false) {
    const m = s.mundo;
    const p = s.personaje;
    const mapa = vivosPorCiudad(s);
    Object.values(mapa).forEach((gente) => gente.forEach((x) => {
      if (x.muerto || x.fijo || L.edad(s, x) < L.MAYORIA) return;
      V.animar(x, rng);
      if (x.herido > 0) { x.herido -= 1; return; }
      const suerte = rng();
      const compania = p && p.companeros.some((c) => c.id === x.id);
      if (compania) { x.ciudad = p.ciudad; return; }

      if (x.ambicion === 'gloria' || x.ambicion === 'revancha' || x.generacion) {
        if (suerte < (x.generacion ? 0.4 : 0.15)) {
          const antes = V.rangoDe(x);
          if (rng() < 0.93) {
            x.rep += 6 + Math.floor(rng() * 10) + D.rangos.findIndex((r) => r.id === antes) * 4;
            x.oro += 30 + Math.floor(rng() * 80);
            if (rng() < 0.18 && x.nivel < 45) x.nivel += 1;
            const ahora = V.rangoDe(x);
            if (ahora !== antes) V.contar(s, x.ciudad, `${nombre(x)} asciende a rango ${ahora} en el gremio.`, [x.id], !silencio && ['A', 'S', 'SS'].includes(ahora));
          } else if (rng() < (L.esCercano(s, x) ? 0.02 : 0.08) && !x.realeza && !silencio) {
            L.morirNPC(s, x, 'en una misión del gremio');
            V.contar(s, x.ciudad, `${nombre(x)} no volvió de su última misión.`, [x.id]);
            return;
          } else {
            x.herido = 3 + Math.floor(rng() * 8);
            V.contar(s, x.ciudad, `${nombre(x)} regresa con heridas de una misión.`, [x.id]);
          }
        }
      } else if (x.ambicion === 'fortuna' && suerte < 0.2) {
        const delta = Math.round((rng() - 0.4) * 220);
        x.oro = Math.max(0, x.oro + delta);
        if (delta > 100) V.contar(s, x.ciudad, `${nombre(x)} cierra un buen trato en el mercado.`, [x.id]);
        if (x.oro > 3000 && !x.taller) { x.taller = true; V.contar(s, x.ciudad, `${nombre(x)} abre un puesto propio.`, [x.id]); }
      } else if (x.ambicion === 'oficio' && suerte < 0.15) {
        x.oro += 20;
        x.maestria = (x.maestria || 0) + 1;
        if (x.maestria === 12) { x.taller = true; V.contar(s, x.ciudad, `${nombre(x)} abre taller de ${x.oficio.toLowerCase()}.`, [x.id]); }
      } else if (x.ambicion === 'saber' && suerte < 0.012 && !(p && p.pareja === x.id)) {
        const destino = elegir(rng, Object.keys(D.ciudades));
        // Nadie se instala donde ya hay quien responda por su nombre.
        if ((mapa[destino] || []).some((q) => q.nombre === x.nombre)) return;
        (mapa[destino] = mapa[destino] || []).push(x);
        V.contar(s, x.ciudad, `${nombre(x)} parte hacia ${destino}.`, [x.id]);
        x.ciudad = destino;
        return;
      } else if (x.ambicion === 'fe' && suerte < 0.02) {
        const d = elegir(rng, D.diosesMayores.filter((g) => g.id !== 'devorador'));
        V.contar(s, x.ciudad, `${nombre(x)} jura una ofrenda a ${d.nombre}.`, [x.id]);
      }

      // Vínculos entre la propia gente: amistades, rencillas y bodas.
      if (rng() < 0.12 && gente.length > 1) {
        const otro = elegir(rng, gente);
        if (otro === x || otro.muerto || otro.fijo || L.edad(s, otro) < L.MAYORIA) return;
        V.animar(otro, rng);
        const afines = otro.ambicion === x.ambicion || otro.caracter === x.caracter;
        const cambio = Math.round((rng() - (afines ? 0.25 : 0.45)) * 24);
        const antes = x.vinculos[otro.id] || 0;
        const despues = Math.max(-100, Math.min(100, antes + cambio));
        x.vinculos[otro.id] = despues;
        otro.vinculos[x.id] = despues;
        if (antes < 40 && despues >= 40) V.contar(s, x.ciudad, `${nombre(x)} y ${nombre(otro)} se han vuelto inseparables.`, [x.id, otro.id]);
        if (antes > -40 && despues <= -40) V.contar(s, x.ciudad, `${nombre(x)} y ${nombre(otro)} ya no se dirigen la palabra.`, [x.id, otro.id]);
        const libres = !x.pareja && !otro.pareja && !x.realeza && !otro.realeza && !(p && (p.afinidad[x.id] > 30 || p.afinidad[otro.id] > 30));
        if (despues >= 55 && libres && !L.sonParientes(s, x, otro) && rng() < 0.2) {
          x.pareja = otro.id;
          otro.pareja = x.id;
          V.contar(s, x.ciudad, `Boda en ${x.ciudad}: ${nombre(x)} y ${nombre(otro)}.`, [x.id, otro.id]);
          if (!silencio && p && (x.ciudad === p.ciudad || L.esNotable(s, x) || L.esNotable(s, otro))) J.cronica(s, 'mundo', `Boda en ${x.ciudad}: ${nombre(x)} y ${nombre(otro)}.`);
        }
      }
    }));

    // La ciudad se renueva: llegan caras nuevas y se olvida a quienes nadie recuerda.
    Object.keys(D.ciudades).forEach((c) => {
      const vivos = (mapa[c] || []).filter((x) => !x.muerto && L.edad(s, x) >= L.MAYORIA);
      if (vivos.length < V.cupo(c) - 2 && rng() < 0.15) {
        const x = nuevaPersona(s, c, rng, { edad: 16 + Math.floor(rng() * 12) });
        V.contar(s, c, `${nombre(x)} llega a ${c} buscando fortuna.`, [x.id]);
      }
    });
    olvidar(s);
  };

  function olvidar(s) {
    const m = s.mundo;
    if (m.dia % 15 !== 0) return;
    const p = s.personaje;
    const personas = Object.values(m.personas);
    const intocables = new Set();
    personas.filter((x) => x.jugador).forEach((yo) => {
      yo.padres.forEach((id) => intocables.add(id));
      if (yo.pareja) intocables.add(yo.pareja);
    });
    if (p) Object.keys(p.afinidad).forEach((id) => intocables.add(id));
    // Tu descendencia entera se recuerda: sostiene el árbol familiar.
    const desciende = (x, n = 0) => n < 12 && x.padres.some((id) => m.personas[id] && (m.personas[id].jugador || desciende(m.personas[id], n + 1)));
    personas.forEach((x) => {
      if (!x.muerto || x.jugador || m.dia - x.muerto < 60 || intocables.has(x.id)) return;
      const familia = x.padres.some((id) => m.personas[id] && (m.personas[id].jugador || intocables.has(id)))
        || personas.some((h) => h.padres.includes(x.id));
      if (familia || desciende(x)) return;
      if (x.pareja && m.personas[x.pareja]) m.personas[x.pareja].pareja = null;
      delete m.personas[x.id];
    });
  }

  // La Crónica conserva las armas de quien se fue.
  A.ganchos.muerte.push((s, p) => {
    const v = s.mundo.vidas[s.mundo.vidas.length - 1];
    if (v) { v.apellido = p.apellido; v.blason = p.blason; }
  });

  // ───── Nacer en un mundo que ya existe ─────
  // Partidas antiguas: nadie comparte nombre en la misma ciudad ni en la misma casa.
  V.desambiguar = function (s, rng = Math.random) {
    if (s.mundo.nombresUnicos) return;
    s.mundo.nombresUnicos = true;
    const p = s.personaje;
    const yo = p && s.mundo.personas[p.personaId];
    const gente = Object.values(s.mundo.personas).filter((x) => !x.muerto);
    const familia = yo ? gente.filter((x) => x.jugador || L.sonParientes(s, yo, x)) : [];
    const repasar = (grupo) => {
      const vistos = new Set();
      grupo.slice().sort((a, b) => Number(b.jugador) - Number(a.jugador)).forEach((x) => {
        if (vistos.has(x.nombre) && !x.jugador) x.nombre = L.bautizo(s, x.ciudad, x.razas[0], rng, x.genero).nombre;
        vistos.add(x.nombre);
      });
    };
    repasar(familia);
    Object.keys(D.ciudades).forEach((c) => repasar(gente.filter((x) => x.ciudad === c)));
  };

  A.ganchos.nacer.push((s, migrando) => {
    const p = s.personaje;
    V.poblar(s);
    if (migrando) { V.desambiguar(s); return; }
    s.mundo.nombresUnicos = true;
    const yo = s.mundo.personas[p.personaId];
    const razaDe = (i) => p.razas[i % p.razas.length];
    const sinPadres = p.origen === 'huerfano';
    // En una familia nadie comparte nombre.
    const usados = new Set([p.nombre, ...Object.values(s.mundo.personas).filter((q) => !q.muerto && q.ciudad === yo.ciudad).map((q) => q.nombre)]);
    const nombreDe = (raza, genero = null) => {
      const n = A.bautizar(D.ciudades[yo.ciudad].reino, Math.random, D.nombres[raza], usados, new Set(), genero).nombre;
      usados.add(n);
      return n;
    };
    const padres = ['mujer', 'hombre'].map((genero, i) => {
      const x = nuevaPersona(s, yo.ciudad, Math.random, {
        edad: p.edadInicial + 20 + Math.floor(Math.random() * 12), razas: [razaDe(i)], apellido: yo.apellido, genero,
        nombre: nombreDe(razaDe(i), genero),
        oficio: p.origen === 'herrero' ? 'Herrero' : p.origen === 'mercader' ? 'Mercader' : p.origen === 'cazadores' ? 'Peletero' : elegir(Math.random, D.oficios),
      });
      if (sinPadres || (p.origen === 'esclavo' && i === 1)) {
        x.muerto = s.mundo.dia - 200 - Math.floor(Math.random() * 600);
        x.causa = sinPadres ? 'cuando eras muy pequeño' : 'en cautiverio';
      }
      return x;
    });
    padres[0].pareja = padres[1].id;
    padres[1].pareja = padres[0].id;
    yo.padres = padres.map((x) => x.id);
    yo.genero = p.genero || 'sin decir';
    padres.forEach((x) => { if (!x.muerto) p.afinidad[x.id] = 65; });
    if (!sinPadres && Math.random() < 0.7) {
      const edad = Math.max(6, p.edadInicial - 6 + Math.floor(Math.random() * 10));
      const genero = Math.random() < 0.5 ? 'mujer' : 'hombre';
      const h = nuevaPersona(s, yo.ciudad, Math.random, {
        edad, genero, razas: p.razas.slice(), apellido: yo.apellido, padres: yo.padres.slice(), nombre: nombreDe(p.razas[0], genero),
      });
      p.afinidad[h.id] = 45;
    }
    // Dos de tu quinta empiezan contigo y no piensan quedarse atrás.
    for (let i = 0; i < 3; i += 1) {
      const r = nuevaPersona(s, yo.ciudad, Math.random, { edad: p.edadInicial + (i % 2), generacion: true, nivel: 1, ambicion: undefined });
      r.rep = Math.floor(Math.random() * 15);
      r.ambicion = i ? 'gloria' : 'revancha';
      if (i < 2) p.rivales.push(r.id);
    }
    const vivo = padres.find((x) => !x.muerto);
    if (vivo) {
      V.escribir(s, vivo.id, 'familia', 'Ya eres mayor para buscarte la vida, pero esta sigue siendo tu casa. Pásate antes de meterte en líos.', { primera: true });
    } else {
      const tutor = nuevaPersona(s, yo.ciudad, Math.random, { edad: 55, ambicion: undefined, titulo: 'Maestro del gremio' });
      p.afinidad[tutor.id] = 25;
      V.escribir(s, tutor.id, 'consejo', 'El gremio te dio techo; ahora toca que te lo ganes. Empieza por los contratos pequeños.', {});
    }
    // Si en esta ciudad vive alguien de una vida anterior, se acerca a saludar.
    const legado = Object.values(s.mundo.personas).find((x) => !x.muerto && !x.jugador && x.ciudad === yo.ciudad && L.edad(s, x) >= L.MAYORIA
      && x.padres.some((id) => s.mundo.personas[id] && s.mundo.personas[id].jugador && id !== yo.id));
    if (legado) {
      const antes = s.mundo.personas[legado.padres.find((id) => s.mundo.personas[id] && s.mundo.personas[id].jugador)];
      p.afinidad[legado.id] = 20;
      V.escribir(s, legado.id, 'consejo', `Te vi llegar al gremio y me acordé de ${antes.nombre}, de mi casa. Quien empieza de cero agradece una mano: búscame.`, {}, 20);
    }
  });

  // ───── Dónde está cada cual ─────
  V.relacion = function (s, x) {
    const p = s.personaje;
    const yo = s.mundo.personas[p.personaId];
    const af = p.afinidad[x.id] || 0;
    if (yo.padres.includes(x.id)) return 'familia';
    if (x.padres.some((i) => yo.padres.includes(i))) return 'hermano';
    if (x.padres.includes(yo.id)) return 'familia';
    if (p.pareja === x.id || af >= 70) return 'intimo';
    if (p.rivales.includes(x.id) && af < 35) return 'rival';
    if (af >= 35) return 'amigo';
    if (af >= 10) return 'conocido';
    return W.fama(p, W.reinoDe(p.ciudad)) >= 250 ? 'admirado' : 'desconocido';
  };
  V.nombreRelacion = {
    familia: 'Familia', hermano: 'Hermano o hermana', intimo: 'Íntimo', rival: 'Rival', amigo: 'Amistad', conocido: 'Conoce tu nombre', desconocido: 'Sin trato', admirado: 'Te admira',
  };

  V.lugar = function (s, x) {
    const h = s.mundo.hora;
    const dado = T.mezcla(`${x.id}:${s.mundo.dia}:${Math.floor(h / 4)}`);
    if (x.herido > 0) return 'casa';
    if (h >= 23 || h < 6) return dado % 4 === 0 ? 'taberna' : 'casa';
    if (h >= 19) return dado % 3 === 0 ? 'plaza' : 'taberna';
    const propio = D.ambiciones[V.animar(x).ambicion].lugar;
    return dado % 5 < 3 ? propio : ['plaza', 'mercado', 'gremio', 'plaza'][dado % 4];
  };
  V.lugares = { plaza: 'En la plaza', mercado: 'En el mercado', gremio: 'En el gremio', taberna: 'En la taberna', taller: 'En los talleres', templo: 'En el templo', arena: 'En la arena', casa: 'En su casa' };
  V.aqui = (s) => Object.values(s.mundo.personas).filter((x) => !x.muerto && !x.jugador && x.ciudad === s.personaje.ciudad && L.edad(s, x) >= 6);

  V.saludo = function (s, x) {
    const p = s.personaje;
    const rel = V.relacion(s, x);
    const dado = T.mezcla(`${x.id}s${s.mundo.dia}`);
    const de = (lista) => lista[dado % lista.length];
    let texto = de(D.saludos[rel]).replace('$N', p.nombre);
    const c = D.comentarios;
    const clima = T.clima(s, p.ciudad);
    if (p.pv < P.pvMax(p) * 0.4 && rel !== 'rival') texto += ` ${de(c.herido)}`;
    else if (p.hazanas.length && dado % 3 === 0 && rel !== 'familia') texto += ` He oído lo tuyo: eso de ${p.hazanas[p.hazanas.length - 1].toLowerCase()}.`;
    else if (dado % 4 === 0 && W.guerrasAqui(s).length) texto += ` ${de(c.guerra)}`;
    else if (s.mundo.plagas[p.ciudad]) texto += ` ${de(c.plaga)}`;
    else if (dado % 5 === 2 && W.festivalHoy(s.mundo.dia)) texto += ` ${de(c.festival)}`;
    else if (dado % 3 === 1 && c[clima]) texto += ` ${de(c[clima])}`;
    else if (T.momento(s.mundo.hora) === 'Noche' && dado % 2) texto += ` ${de(c.noche)}`;
    return texto;
  };

  function recordar(s, x, texto) {
    x.recuerdos = x.recuerdos || [];
    x.recuerdos.unshift({ dia: s.mundo.dia, texto });
    x.recuerdos.length = Math.min(x.recuerdos.length, 8);
  }
  V.recordar = recordar;
  const subir = (p, id, n) => { p.afinidad[id] = Math.max(-100, Math.min(100, (p.afinidad[id] || 0) + n)); };
  // La afinidad sin trato se enfría: un punto cada treinta días, salvo con tu casa.
  A.ganchos.dia.push((s) => {
    const p = s.personaje;
    if (!p || s.mundo.dia % 30 !== 0) return;
    const yo = s.mundo.personas[p.personaId];
    Object.keys(p.afinidad).forEach((id) => {
      const x = s.mundo.personas[id];
      if (p.contacto[id] === undefined) { p.contacto[id] = s.mundo.dia; return; }
      if (!x || x.muerto || p.pareja === id || p.afinidad[id] <= 10 || s.mundo.dia - p.contacto[id] < 30 || L.sonParientes(s, yo, x)) return;
      p.afinidad[id] -= 1;
    });
  });

  // ───── Conversaciones ─────
  V.puedeHablar = (s, id, tema) => s.personaje.hablado[`${id}:${tema}`] !== s.mundo.dia;
  V.hablar = function (s, id, tema, rng = Math.random) {
    const p = s.personaje;
    const x = s.mundo.personas[id];
    if (!x || x.muerto || x.ciudad !== p.ciudad || !V.puedeHablar(s, id, tema)) return null;
    V.animar(x, rng);
    let texto = null;
    if (tema === 'metas') {
      texto = `${x.nombre} ${D.ambiciones[x.ambicion].texto}.`;
      subir(p, id, 3);
      recordar(s, x, `Preguntaste por sus sueños.`);
    } else if (tema === 'rumores') {
      const propias = s.mundo.historias.filter((h) => h.ciudad === p.ciudad && !h.ids.includes(id));
      const h = propias.length ? elegir(rng, propias.slice(0, 12)) : s.mundo.historias[0];
      texto = h ? `«¿No te has enterado? ${h.texto}»` : '«Aquí nunca pasa nada. Eso es lo raro.»';
      subir(p, id, 1);
    } else if (tema === 'consejo') {
      texto = `«${elegir(rng, D.consejos)}»`;
    } else if (tema === 'acompanar') {
      if ((p.afinidad[id] || 0) < 35 || L.edad(s, x) < L.MAYORIA || p.companeros.some((c) => c.id === id)) return null;
      p.acompanante = { id, hasta: s.mundo.dia, nombre: x.nombre, factor: Math.round((0.45 + Math.min(0.55, x.nivel / (p.nivel * 2))) * 100) / 100 };
      recordar(s, x, 'Salisteis juntos a la aventura.');
      texto = `${x.nombre} te acompaña hasta que acabe el día.`;
    } else return null;
    p.hablado[`${id}:${tema}`] = s.mundo.dia;
    p.contacto[id] = s.mundo.dia;
    J.pasarHoras(s, 1);
    return texto;
  };
  A.ganchos.bonos.push((p) => (p.acompanante ? [{ companero: { nombre: p.acompanante.nombre, factor: p.acompanante.factor } }] : []));

  function duelo(s, x, rng) {
    const p = s.personaje;
    const orden = D.rangos.findIndex((r) => r.id === P.rango(p));
    const f = D.fuerzaRango[D.rangos[orden].id];
    const k = Math.max(0.6, Math.min(1.5, 0.6 + x.nivel / (p.nivel * 2.5))) * D.escalaRango[D.rangos[orden].id] * 0.6;
    D.enemigos.rival = {
      nombre: nombre(x), pv: Math.round(f.pv * k), dano: f.dano.map((d) => Math.round(d * k)), armadura: f.armadura, agilidad: f.agilidad,
      xp: Math.round(f.xp * 0.5), botin: [], arquetipo: ['guerrero', 'picaro', 'mago'].includes(x.clase) ? x.clase : null,
    };
    const informe = J.informe({ nombre: `Duelo con ${x.nombre}` });
    informe.pelea = J.pelear(s, ['rival'], 1, rng);
    Object.assign(informe, { resultado: informe.pelea.resultado, prueba: true, amistoso: true, notas: [] });
    J.pasarHoras(s, 2);
    if (informe.resultado === 'victoria') {
      J.darXP(s, informe, D.enemigos.rival.xp);
      subir(p, x.id, 6);
      informe.notas.push(`${x.nombre} reconoce tu victoria.`);
      recordar(s, x, 'Te ganó en un duelo.');
      V.contar(s, p.ciudad, `${p.nombre} vence en duelo a ${nombre(x)}.`, [x.id]);
    } else {
      p.pv = Math.max(1, p.pv);
      x.rep += 10;
      informe.notas.push(`${x.nombre} se lleva la victoria y no piensa dejar que lo olvides.`);
      recordar(s, x, 'Te derrotó en un duelo.');
    }
    delete D.enemigos.rival;
    return informe;
  }
  V.retar = function (s, id, rng = Math.random) {
    const p = s.personaje;
    const x = s.mundo.personas[id];
    if (!x || x.muerto || x.ciudad !== p.ciudad || L.edad(s, x) < 16 || !V.puedeHablar(s, id, 'duelo') || p.pv < P.pvMax(p) * 0.3) return null;
    p.hablado[`${id}:duelo`] = s.mundo.dia;
    return duelo(s, V.animar(x), rng);
  };

  // ───── Cartas: la gente te busca ─────
  V.escribir = function (s, de, tipo, texto, datos = {}, dias = 12) {
    const p = s.personaje;
    p.cartas.unshift({ id: p.siguienteCarta, de, tipo, texto, datos, dia: s.mundo.dia, vence: s.mundo.dia + dias });
    p.siguienteCarta += 1;
  };

  V.nuevaCarta = function (s, rng = Math.random) {
    const p = s.personaje;
    const orden = D.rangos.findIndex((r) => r.id === P.rango(p));
    const cercanos = Object.values(s.mundo.personas).filter((x) => !x.muerto && !x.jugador && L.edad(s, x) >= L.MAYORIA
      && ((p.afinidad[x.id] || 0) > 0 || p.rivales.includes(x.id) || x.ciudad === p.ciudad) && !p.cartas.some((c) => c.de === x.id));
    if (!cercanos.length) return false;
    // Quien te conoce escribe más.
    const conocidos = cercanos.filter((x) => (p.afinidad[x.id] || 0) >= 10 || p.rivales.includes(x.id));
    const x = V.animar(conocidos.length && rng() < 0.65 ? elegir(rng, conocidos) : elegir(rng, cercanos), rng);
    const rel = V.relacion(s, x);
    const tipos = ['encargo', 'encargo', 'invitacion', 'ayuda'];
    if (rel === 'familia' || rel === 'hermano') tipos.push('familia', 'familia', 'familia');
    if (rel === 'rival') tipos.push('reto', 'reto', 'reto', 'reto');
    if (rel === 'amigo' || rel === 'intimo') tipos.push('regalo', 'regalo', 'prestamo', 'invitacion');
    if (x.ambicion === 'fortuna') tipos.push('prestamo');
    if (p.hazanas.length) tipos.push('felicitacion');
    const tipo = elegir(rng, tipos);
    const donde = x.ciudad;
    if (tipo === 'encargo') {
      const objeto = elegir(rng, orden < 2 ? ['cola', 'hierba', 'hierro', 'pocion', 'carne', 'madera'] : ['piel', 'lingote_hierro', 'pocion', 'seda', 'colmillo', 'raiz']);
      const n = objeto === 'pocion' ? 2 : 3 + Math.floor(rng() * 4);
      const paga = Math.round(D.objetos[objeto].precio * n * 2.2 + 40);
      V.escribir(s, x.id, tipo, `Necesito ${n} de ${D.objetos[objeto].nombre.toLowerCase()} y no tengo tiempo de ir por ello. Pago bien.`, { objeto, n, paga });
    } else if (tipo === 'invitacion') {
      V.escribir(s, x.id, tipo, `Esta semana reúno a unos pocos en ${donde}. Habrá comida y ganas de hablar. Ven.`, {}, 8);
    } else if (tipo === 'ayuda') {
      const m = D.misiones.filter((q) => !q.unica && q.enemigos.length && q.reino === D.ciudades[donde].reino && D.rangos.findIndex((r) => r.id === q.rango) <= orden);
      if (!m.length) return false;
      const q = m[m.length - 1];
      V.escribir(s, x.id, tipo, `Me han acorralado a las afueras de ${donde}: ${q.enemigos.map((e) => D.enemigos[e].nombre.toLowerCase()).join(', ')}. No sé a quién más acudir.`, { mision: q.id, paga: Math.round(q.paga * 1.3) }, 5);
    } else if (tipo === 'familia') {
      V.escribir(s, x.id, tipo, elegir(rng, ['Hace semanas que no sabemos de ti. Ven a comer.', 'Guardé algo para ti. Pásate cuando puedas.', 'El tejado pide manos y la casa te echa de menos.']), {});
    } else if (tipo === 'reto') {
      V.escribir(s, x.id, tipo, `En el gremio dicen que vas deprisa. Demuéstramelo en ${donde}, a la vista de todos.`, {}, 10);
    } else if (tipo === 'regalo') {
      const objeto = elegir(rng, ['pocion', 'pocion', 'hierba', 'guiso', 'ahumado']);
      V.escribir(s, x.id, tipo, 'Vi esto y me acordé de ti. No me discutas.', { objeto, n: 1 });
    } else if (tipo === 'prestamo') {
      const cobre = (1 + orden) * 80 + Math.floor(rng() * 100);
      V.escribir(s, x.id, tipo, `Me falta ${P.dinero(cobre)} para salir de un apuro. Te lo devuelvo en veinte días, con algo encima.`, { cobre }, 6);
    } else {
      V.escribir(s, x.id, 'felicitacion', `Ya se cuenta en ${donde} lo que has hecho: ${p.hazanas[p.hazanas.length - 1].toLowerCase()}. Quería decírtelo.`, {});
    }
    return true;
  };

  V.opciones = function (s, c) {
    const p = s.personaje;
    const x = s.mundo.personas[c.de];
    const aqui = x && p.ciudad === x.ciudad;
    const op = (id, texto, puede = true, porque = '') => ({ id, texto, puede, porque });
    const lejos = x ? `Debes estar en ${x.ciudad}` : '';
    if (!x || x.muerto) return [op('archivar', 'Guardar la carta')];
    switch (c.tipo) {
      case 'encargo': return [op('si', `Entregar y cobrar ${P.dinero(c.datos.paga)}`, aqui && (p.mochila[c.datos.objeto] || 0) >= c.datos.n, aqui ? `Tienes ${p.mochila[c.datos.objeto] || 0} de ${c.datos.n}` : lejos), op('no', 'Rechazar')];
      case 'invitacion': return [op('si', 'Asistir (3 horas)', aqui, lejos), op('no', 'Excusarte')];
      case 'ayuda': return [op('si', 'Acudir (a muerte)', aqui && p.pv > 0, lejos), op('no', 'No puedo ir')];
      case 'familia': return [op('si', 'Visitar', aqui, lejos), op('no', 'Contestar con unas líneas')];
      case 'reto': return [op('si', 'Aceptar el duelo', aqui && p.pv >= P.pvMax(p) * 0.3, aqui ? 'Estás demasiado herido' : lejos), op('no', 'Declinar')];
      case 'regalo': return [op('si', `Aceptar ${D.objetos[c.datos.objeto].nombre.toLowerCase()}`)];
      case 'prestamo': return [op('si', `Prestar ${P.dinero(c.datos.cobre)}`, p.cobre >= c.datos.cobre, 'No te alcanza'), op('no', 'Negarte')];
      default: return [op('si', 'Agradecer'), op('no', 'Guardar')];
    }
  };

  V.responder = function (s, cartaId, opcion, rng = Math.random) {
    const p = s.personaje;
    const c = p.cartas.find((q) => q.id === cartaId);
    if (!c) return null;
    const o = V.opciones(s, c).find((q) => q.id === opcion);
    if (!o || !o.puede) return null;
    const x = s.mundo.personas[c.de];
    p.cartas = p.cartas.filter((q) => q !== c);
    if (x && opcion === 'si') p.contacto[x.id] = s.mundo.dia;
    if (opcion === 'archivar') return 'Guardas la carta.';
    const si = opcion === 'si';
    if (c.tipo === 'encargo') {
      if (!si) { subir(p, x.id, -3); return `${x.nombre} lo entiende, aunque tuerce el gesto.`; }
      P.agregar(p, c.datos.objeto, -c.datos.n);
      p.cobre += c.datos.paga;
      p.repGremio += 4;
      subir(p, x.id, 14);
      recordar(s, x, 'Cumpliste su encargo.');
      J.pasarHoras(s, 1);
      return `${x.nombre} paga lo prometido y no lo olvidará.`;
    }
    if (c.tipo === 'invitacion') {
      if (!si) { subir(p, x.id, -2); return 'Envías tus disculpas.'; }
      J.pasarHoras(s, 3);
      subir(p, x.id, 12);
      const otros = V.aqui(s).filter((q) => q.id !== x.id && L.edad(s, q) >= L.MAYORIA);
      let extra = '';
      if (otros.length) { const q = elegir(rng, otros); subir(p, q.id, 8); extra = ` Allí conoces mejor a ${nombre(q)}.`; }
      W.ganarFama(s, W.reinoDe(p.ciudad), 3);
      recordar(s, x, 'Fuiste a su reunión.');
      return `Una buena velada con ${x.nombre}.${extra}`;
    }
    if (c.tipo === 'ayuda') {
      if (!si) {
        subir(p, x.id, -10);
        if (rng() < 0.3) {
          L.morirNPC(s, x, 'esperando una ayuda que no llegó');
          V.contar(s, x.ciudad, `Encuentran sin vida a ${nombre(x)}.`, [x.id], true);
          return `Días después sabes que ${x.nombre} no sobrevivió.`;
        }
        recordar(s, x, 'No acudiste cuando te necesitaba.');
        return `${x.nombre} se salva por poco y no te mira igual.`;
      }
      const q = D.misiones.find((m) => m.id === c.datos.mision);
      const informe = J.informe({ nombre: `En auxilio de ${x.nombre}` });
      informe.notas = [];
      informe.pelea = J.pelear(s, q.enemigos, q.peligro || D.rangos.find((r) => r.id === q.rango).peligro, rng);
      informe.resultado = informe.pelea.resultado;
      J.pasarHoras(s, 4);
      if (informe.resultado === 'derrota') { J.morir(s, { nombre: informe.mision.nombre }); return informe; }
      J.darXP(s, informe, J.cobrarCaidos(s, informe, rng));
      if (informe.resultado === 'victoria') {
        informe.paga = c.datos.paga;
        p.cobre += informe.paga;
        p.repGremio += q.rep;
        subir(p, x.id, 30);
        recordar(s, x, 'Le salvaste la vida.');
        informe.notas.push(`${x.nombre} te debe la vida.`);
        V.contar(s, p.ciudad, `${p.nombre} salva la vida de ${nombre(x)}.`, [x.id]);
      } else { subir(p, x.id, -5); informe.notas.push('Huís los dos como podéis.'); }
      return informe;
    }
    if (c.tipo === 'familia') {
      if (!si) { subir(p, x.id, 2); return 'Mandas unas líneas a casa.'; }
      J.pasarHoras(s, 3);
      p.pv = P.pvMax(p);
      p.mana = P.manaMax(p);
      p.fatiga = Math.max(0, p.fatiga - 30);
      subir(p, x.id, 8);
      const regalo = c.datos.primera ? 'pocion' : elegir(rng, ['guiso', 'pocion', 'ahumado']);
      P.agregar(p, regalo, c.datos.primera ? 2 : 1);
      recordar(s, x, 'Volviste a casa.');
      return `Comes en casa, descansas y ${x.nombre} mete ${D.objetos[regalo].nombre.toLowerCase()} en tu bolsa.`;
    }
    if (c.tipo === 'reto') {
      if (!si) { subir(p, x.id, -4); W.ganarFama(s, W.reinoDe(p.ciudad), -3); return `${x.nombre} cuenta a todos que te echaste atrás.`; }
      p.hablado[`${x.id}:duelo`] = s.mundo.dia;
      return duelo(s, x, rng);
    }
    if (c.tipo === 'regalo') {
      P.agregar(p, c.datos.objeto, c.datos.n);
      subir(p, x.id, 4);
      return `Guardas el regalo de ${x.nombre}.`;
    }
    if (c.tipo === 'prestamo') {
      if (!si) { subir(p, x.id, -6); return `${x.nombre} buscará en otra parte.`; }
      p.cobre -= c.datos.cobre;
      p.deudas.push({ de: x.id, dia: s.mundo.dia + 20, cobre: c.datos.cobre });
      subir(p, x.id, 12);
      return `Prestas el dinero. ${x.nombre} jura devolverlo.`;
    }
    if (si) { subir(p, x.id, 5); return `Agradeces las palabras de ${x.nombre}.`; }
    return 'Guardas la carta.';
  };

  A.ganchos.dia.push((s, { rng, ausente }) => {
    if (!s.mundo.poblado) return;
    V.dia(s, rng);
    const p = s.personaje;
    // A veces un héroe del mundo se adelanta con un jefe.
    const hoy = W.diaDelAnio(s.mundo.dia);
    D.jefesMundo.forEach((j) => {
      // Solo se te adelantan donde nunca has estado.
      if (s.mundo.jefesMuertos[j.id] || hoy !== j.dia + j.dura - 1 || (p && p.visitadas.includes(j.ciudad)) || rng() > 0.15) return;
      const heroe = Object.values(s.mundo.personas).filter((x) => !x.muerto && !x.jugador && (x.rep || 0) >= 3500).sort((a, b) => b.rep - a.rep)[0];
      if (!heroe) return;
      s.mundo.jefesMuertos[j.id] = { por: nombre(heroe), dia: s.mundo.dia };
      W.noticia(s, `${nombre(heroe)} abate a ${j.nombre}.`, true);
    });
    if (!p) return;
    if (p.acompanante && p.acompanante.hasta < s.mundo.dia) p.acompanante = null;
    p.deudas = p.deudas.filter((d) => {
      if (s.mundo.dia < d.dia) return true;
      const x = s.mundo.personas[d.de];
      if (x && !x.muerto && rng() < 0.85) {
        const vuelve = Math.round(d.cobre * 1.15);
        p.cobre += vuelve;
        J.diario(s, `${x.nombre} te devuelve ${P.dinero(vuelve)}.`);
      } else J.diario(s, `El préstamo a ${x ? x.nombre : 'un desconocido'} se pierde.`);
      return false;
    });
    p.cartas = p.cartas.filter((c) => {
      if (s.mundo.dia <= c.vence) return true;
      if (['encargo', 'ayuda', 'reto'].includes(c.tipo)) subir(p, c.de, -4);
      return false;
    });
    if (!ausente && p.cartas.length < 5 && rng() < 0.16) V.nuevaCarta(s, rng);
  });

  // ───── Clasificación del gremio: tu puesto entre ellos ─────
  V.clasificacion = function (s) {
    const p = s.personaje;
    const gente = Object.values(s.mundo.personas).filter((x) => !x.muerto && !x.jugador && (x.generacion || (x.rep || 0) > 40))
      .map((x) => ({ id: x.id, nombre: nombre(x), rep: x.rep || 0, ciudad: x.ciudad, rival: p.rivales.includes(x.id), quinta: Boolean(x.generacion) }));
    gente.push({ id: p.personaId, nombre: nombre(s.mundo.personas[p.personaId]), rep: p.repGremio, ciudad: p.ciudad, yo: true, quinta: true });
    return gente.sort((a, b) => b.rep - a.rep).map((x, i) => ({ ...x, puesto: i + 1, rango: rangoDe(x.rep) }));
  };
})();
