// El primer día guiado (§15), el mundo que cambia cada día (§16) y lo que faltaba del diseño.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const T = A.tiempo;
  const W = A.mundo;
  const L = A.legado;
  const V = A.vida;
  const X = A.extras;
  const Q = A.tecnicas;
  const G = (A.guia = {});

  A.ganchos.completar.push((p) => {
    p.tutorial = p.tutorial || null;
    p.vistas = p.vistas || {};
    p.tranquilo = p.tranquilo || 0;
  });
  A.ganchos.mundo.push((s) => { s.mundo.gobernantes = s.mundo.gobernantes || {}; });

  // ───── Rutinas semanales: el día, la lluvia y las fiestas mueven a la gente ─────
  D.eventosSemana = [
    ['Misa de Aldor', 'Por la mañana la gente acude a los templos.'], ['Día de siembra', 'Los herbolarios sacan lo mejor.'],
    ['Día de forja', 'Los talleres no apagan el fuego.'], ['Mareas y tratos', 'El mercado hierve de mercancía.'],
    ['Instrucción', 'La guardia entrena en la arena.'], ['Noche velada', 'Al anochecer se cuentan historias en la taberna.'],
    ['Día de Feria', 'Los maestros descansan y todos salen a la plaza.'],
  ];
  G.eventoHoy = (s) => D.eventosSemana[(s.mundo.dia - 1) % 7];
  const lugarBase = V.lugar;
  V.lugar = function (s, x) {
    const h = s.mundo.hora;
    const dia = (s.mundo.dia - 1) % 7;
    const dado = T.mezcla(`${x.id}r${s.mundo.dia}`);
    if (x.herido > 0 || h >= 23 || h < 6) return lugarBase(s, x);
    if (W.festivalHoy(s.mundo.dia)) return dado % 3 ? 'plaza' : 'taberna';
    if (dia === 6 && dado % 4) return dado % 2 ? 'plaza' : 'mercado';
    if (dia === 0 && h < 12 && dado % 2) return 'templo';
    if (dia === 4 && h >= 10 && h < 15 && x.ambicion === 'gloria') return 'arena';
    if (['lluvia', 'tormenta', 'nieve', 'arena'].includes(T.clima(s, x.ciudad)) && dado % 3 === 0) return h >= 12 ? 'taberna' : 'casa';
    return lugarBase(s, x);
  };
  // La gente habla de la gente: cada saludo puede remitir a alguien de su red.
  const saludoBase = V.saludo;
  V.saludo = function (s, x) {
    let texto = saludoBase(s, x);
    const dado = T.mezcla(`${x.id}v${s.mundo.dia}`);
    const lazos = Object.entries(x.vinculos || {}).filter(([id, v]) => Math.abs(v) >= 25 && s.mundo.personas[id] && !s.mundo.personas[id].muerto);
    if (lazos.length && dado % 3 === 0) {
      const [id, v] = lazos[dado % lazos.length];
      const o = s.mundo.personas[id];
      texto += v > 0 ? ` Pregúntale a ${o.nombre}; ${o.ciudad === x.ciudad ? 'anda por aquí' : `se fue a ${o.ciudad}`}.` : ` Y no me nombres a ${o.nombre}.`;
    } else if (dado % 5 === 1) {
      const [nombre] = G.eventoHoy(s);
      texto += ` Hoy es ${nombre.toLowerCase()}, ya sabes.`;
    }
    return texto;
  };
  // Hoy en la plaza: alguien que conoces y caras que cambian cada día.
  G.enLaPlaza = function (s, n = 4) {
    const p = s.personaje;
    const fuera = V.aqui(s).filter((x) => V.lugar(s, x) !== 'casa');
    const orden = fuera.slice().sort((a, b) => T.mezcla(`${a.id}p${s.mundo.dia}`) - T.mezcla(`${b.id}p${s.mundo.dia}`));
    const conocido = orden.find((x) => (p.afinidad[x.id] || 0) >= 10);
    return [...new Set([conocido, ...orden].filter(Boolean))].slice(0, n);
  };

  // ───── Escenas: un momento concreto en lugar de un cartel ─────
  const ambiente = {
    despejado: ['El sol cae a plomo sobre los adoquines.', 'Huele a pan y a establo.'], nubes: ['El cielo está bajo y gris.', 'Nadie levanta la vista.'],
    lluvia: ['La lluvia borra las huellas casi tan rápido como aparecen.', 'Te chorrea el agua por la nuca.'], niebla: ['La niebla se traga las voces.', 'No ves más allá de tres pasos.'],
    tormenta: ['Un trueno hace callar a la plaza.', 'El viento arranca el cartel de las manos.'], nieve: ['La nieve cruje bajo las botas.', 'El aliento se te hiela en la barba del cuello.'],
    arena: ['La arena se mete entre los dientes.', 'El horizonte ha desaparecido.'], calor: ['El aire tiembla de calor.', 'Hasta las moscas buscan sombra.'],
  };
  G.escena = function (s, m) {
    const clima = T.clima(s, s.personaje.ciudad);
    const dado = T.mezcla(`${m.id}${s.mundo.dia}`);
    const inicio = ambiente[clima][dado % 2];
    const quien = m.enemigos.length ? D.enemigos[m.enemigos[0]].nombre.toLowerCase() : null;
    const remate = quien ? [`El escribano baja la voz al nombrar al ${quien}.`, `Alguien en la cola murmura que ya van dos que no vuelven.`, `El sello de cera aún está tibio.`][dado % 3]
      : 'El fardo pesa poco, y eso es lo raro.';
    return `${inicio} ${remate}`;
  };
  D.escenas = {
    sucesion: 'Dos pajes con libreas distintas te esperan en el mismo portal y ninguno quiere hablar primero.',
    heredero: 'El aprendiz se remanga junto a la fragua y la marca en su antebrazo brilla como una moneda nueva.',
    cambiaformas: 'En el consejo hace un frío imposible, y solo un hombre no echa vaho al respirar.', pozo: 'La cuerda sube seca, con tres arañazos en la madera del cubo.',
    boda: 'El ramo sigue en el altar. Las flores ya se doblan.', secta: 'El profeta cuenta monedas con las uñas pintadas de oro y sonríe sin mirar a nadie.',
    doncellas: 'Un mirlo te sigue desde la puerta. Lleva un hilo rojo atado a la pata.', lenadores: 'Un roble sangra savia donde alguien clavó el hacha y no se atrevió a sacarla.',
    ciervo: 'Entre los troncos, algo blanco te mira sin parpadear, y los pájaros callan.', naufragio: 'El hombre aprieta un mapa mojado. Le tiemblan las manos, no la voz.',
    reina_pirata: 'En la taberna alguien ha clavado un cuchillo sobre el retrato de la Reina.', kraken: 'El ballenero te enseña una ventosa seca del tamaño de un escudo.',
    ciudadela: 'La puerta de piedra está tibia. Al otro lado, algo golpea cada siete latidos.', migracion: 'Las gallinas llevan tres noches sin dormir y el horizonte levanta polvo.',
    lobo_blanco: 'Hay huellas alrededor de tu fuego. Ninguna entra en el círculo de luz.', princesa: 'Sobre la torre queda una escama del tamaño de tu mano, todavía caliente.',
    ninos: 'Una niña sopla y la vela se enciende. Su madre la abofetea, muerta de miedo.', ojos: 'En el zoco una mujer se cubre la cara: tiene los ojos del color equivocado.',
    cartas: 'El sobre pesa como si dentro hubiera algo. Dentro no hay nada.', colmillo: 'El monje escribe tu nombre antes de que se lo digas.',
  };

  // ───── Un día tranquilo con alguien ─────
  G.puedeDiaTranquilo = (s, id) => {
    const p = s.personaje;
    const x = s.mundo.personas[id];
    return Boolean(x && !x.muerto && x.ciudad === p.ciudad && (p.afinidad[id] || 0) >= 35 && s.mundo.dia - p.tranquilo >= 3 && s.mundo.hora < 16);
  };
  G.diaTranquilo = function (s, id) {
    const p = s.personaje;
    if (!G.puedeDiaTranquilo(s, id)) return null;
    const x = s.mundo.personas[id];
    p.tranquilo = s.mundo.dia;
    J.pasarHoras(s, 8);
    p.fatiga = 0;
    p.pv = P.pvMax(p);
    p.mana = P.manaMax(p);
    p.afinidad[id] = Math.min(100, (p.afinidad[id] || 0) + 8);
    const tecnica = Q.equipadas(p)[0];
    if (tecnica) Q.practicar(s, tecnica.id, 3);
    V.recordar(s, x, 'Pasasteis un día sin prisas.');
    const rel = V.relacion(s, x);
    const escena = rel === 'familia' ? `Ayudas a ${x.nombre} a remendar el tejado y coméis en silencio, que es como se quiere en tu casa.`
      : rel === 'intimo' ? `Camináis junto al agua hasta que ${x.nombre} se atreve a contarte lo que calla.` : `${x.nombre} insiste en enseñarte un truco viejo mientras se enfría la sopa.`;
    return `${escena} Descansas, la afinidad sube${tecnica ? ` y practicas ${tecnica.nombre}` : ''}.`;
  };

  // ───── Decisiones que cambian el mundo (M20) ─────
  G.gobernante = (s, reino) => s.mundo.gobernantes[reino] || D.reinosInfo[reino].gobernante;
  const CAMBIOS = {
    sucesion: [(s) => { s.mundo.gobernantes.Aldenmar = 'Reina Isaura I, coronada'; }, (s, p) => { s.mundo.gobernantes.Aldenmar = 'Rey Aldemar el Pretendiente'; p.fama.Aldenmar = (p.fama.Aldenmar || 0) - 40; p.fama.Mirell = (p.fama.Mirell || 0) + 30; }],
    heredero: [(s) => { s.mundo.gobernantes.Aldenmar = 'Príncipe Aldo, el herrero reconocido'; }, null],
    cambiaformas: [(s) => { s.mundo.guerras = []; W.noticia(s, 'Los ejércitos vuelven a casa: no habrá guerra.', true); }, (s) => W.declarar(s, 'Varkhan', 'Aldenmar', 60)],
    reina_pirata: [null, (s) => { s.mundo.gobernantes.Veylar = 'El Capitán Amotinado Korvo'; }],
    lenadores: [(s) => W.noticia(s, 'Sylvanna cierra la linde: la madera se encarece.', true), null],
  };
  const decidir = X.decidir;
  X.decidir = function (s, id, opcion) {
    const r = decidir(s, id, opcion);
    const efecto = r && CAMBIOS[id] && CAMBIOS[id][opcion];
    if (efecto) {
      efecto(s, s.personaje);
      W.noticia(s, `El mundo recuerda la decisión sobre «${D.arcos.find((a) => a.id === id).titulo}».`);
    }
    return r;
  };

  // ───── Apariciones (§21) ─────
  const recolectar = A.oficios.recolectar;
  A.oficios.recolectar = function (s, id, rng = Math.random) {
    const informe = recolectar(s, id, rng);
    const p = s.personaje;
    if (!informe || !p || informe.resultado !== 'victoria') return informe;
    const sylva = W.reinoDe(p.ciudad) === 'Sylvanna';
    if (sylva && s.mundo.tramo === 2 && !p.unicornio && W.fama(p, 'Sylvanna') >= 100 && Math.random() < 0.08) {
      p.unicornio = true;
      p.hazanas.push('merecer la mirada del unicornio');
      J.cronica(s, 'hazana', `Un unicornio se deja ver por ${p.nombre}.`);
      informe.notas.push('Un unicornio te mira entre los árboles. No se caza: se merece. Su gracia te acompaña.');
    } else if (sylva && Math.random() < 0.015) {
      p.favor += 1;
      W.noticia(s, 'El ciervo blanco ha sido visto: los viejos temen por un rey.', true);
      informe.notas.push('El ciervo blanco cruza tu camino y desaparece.');
    }
    return informe;
  };
  A.ganchos.bonos.push((p) => (p.unicornio ? [{ cura: 0.15, stats: { suerte: 3 } }] : []));

  // ───── Profanar un templo (§18) ─────
  G.dioses = (ciudad) => [...D.diosesMayores, ...D.diosesMenores].filter((d) => d.templo === ciudad);
  G.profanar = function (s, id) {
    const p = s.personaje;
    const d = G.dioses(p.ciudad).find((x) => x.id === id);
    if (!d || p.maldicion > 0) return null;
    const botin = 300 + Math.round((d.ofrenda || 200) * 1.5);
    p.cobre += botin;
    p.maldicion = 90;
    p.bendiciones = p.bendiciones.filter((x) => x !== id);
    p.menores = p.menores.filter((x) => x !== id);
    delete p.devocion[id];
    W.ganarFama(s, W.reinoDe(p.ciudad), -60);
    J.cronica(s, 'mundo', `${p.nombre} profana el altar de ${d.nombre}.`);
    J.pasarHoras(s, 2);
    return `Te llevas ${P.dinero(botin)} del altar. Algo te ha visto: cargas un desfavor durante 90 días.`;
  };

  // ───── El primer día, jugado (§15) ─────
  G.PASOS = [
    'Levántate', 'Habla con tu mentor', 'Entrega el recado', 'Elige tu técnica', 'Gana tu primera pelea', 'Decide a dónde ir', 'Conoce ese lugar', 'Duerme tu primera noche',
  ];
  const OFICIO_MENTOR = { Herrero: 'maestro de forja', Minero: 'capataz de la cantera', Alquimista: 'boticario', Herborista: 'herbolaria', Cocinero: 'cocinera del gremio', Peletero: 'curtidor', Carpintero: 'carpintera', Joyero: 'orfebre', Encantador: 'tejedora de runas', Mercader: 'tratante' };
  G.activo = (p) => Boolean(p && p.tutorial && !p.tutorial.fin);
  G.mentor = (s) => s.mundo.personas[s.personaje.tutorial.mentor];
  G.empezar = function (s) {
    const p = s.personaje;
    let mentor = p.tutorial && s.mundo.personas[p.tutorial.mentor];
    if (!mentor || mentor.muerto) {
      const b = A.bautizar(W.reinoDe(p.ciudad), Math.random, null, new Set(V.aqui(s).map((x) => x.nombre)), new Set([p.apellido]));
      mentor = L.crearPersona(s, {
        nombre: b.nombre, apellido: b.apellido, razas: ['humano'], clase: p.clase, oficio: p.oficios[0], caracter: 'leal', talento: 'sabio', ciudad: p.ciudad,
        nacido: s.mundo.dia - 52 * 120, nivel: 18, titulo: `Tu mentor, ${OFICIO_MENTOR[p.oficios[0]]}`,
      });
      V.animar(mentor);
      p.afinidad[mentor.id] = 30;
    }
    mentor.ciudad = p.ciudad;
    p.tutorial = { paso: 0, fin: false, mentor: mentor.id, destino: null };
  };
  G.saltar = function (s) {
    if (s.personaje.tutorial) s.personaje.tutorial.fin = true;
    return true;
  };
  // Cada paso solo admite su acción: así se aprende haciendo.
  G.paso = function (s, valor, rng = Math.random) {
    const p = s.personaje;
    if (!G.activo(p)) return null;
    const t = p.tutorial;
    const m = G.mentor(s);
    switch (t.paso) {
      case 0: t.paso = 1; return 'Te lavas la cara en el barreño. Abajo alguien te espera.';
      case 1: t.paso = 2; return `${m.nombre}: «Antes de hablar de gloria, lleva este recado a la puerta sur».`;
      case 2: {
        p.cobre += 30;
        P.ganarXP(p, 20);
        J.pasarHoras(s, 1);
        t.paso = 3;
        return `Entregas el fardo. ${m.nombre} te paga 30 cobres: «Ahora, a lo que has venido. Elige con qué vas a pelear».`;
      }
      case 3: {
        if (!Q.conocidas(p).some((h) => h.id === valor)) return null;
        p.equipadas = [valor, ...Q.equipadas(p).map((h) => h.id).filter((x) => x !== valor)].slice(0, D.maxEquipadas);
        t.paso = 4;
        return `«Buena elección. Llevas hasta tres; úsalas y mejorarán».`;
      }
      case 4: {
        const informe = J.informe({ nombre: 'Tu primera pelea: una rata en el granero' });
        informe.pelea = J.pelear(s, ['rata'], 1, rng, [], { seguro: true });
        Object.assign(informe, { resultado: informe.pelea.resultado, prueba: true, notas: [] });
        J.pasarHoras(s, 1);
        if (informe.resultado === 'victoria') {
          J.darXP(s, informe, J.cobrarCaidos(s, informe, rng) + 20);
          P.agregar(p, 'cola', 2);
          informe.notas.push(`${m.nombre}: «Recoge las colas. Todo se vende».`);
          t.paso = 5;
        } else {
          p.pv = P.pvMax(p);
          informe.notas.push(`${m.nombre} te saca a rastras: «Aquí no se muere. Otra vez».`);
        }
        return informe;
      }
      case 5:
        if (!['gremio', 'mercado'].includes(valor)) return null;
        t.destino = valor;
        t.paso = 6;
        return valor === 'gremio' ? '«Mira el peligro antes de aceptar nada».' : '«No aceptes el primer precio. Ni te pases de listo».';
      case 6:
        if (valor !== t.destino) return null;
        t.paso = 7;
        return null;
      default: return null;
    }
  };
  const dormir = J.dormir;
  J.dormir = function (s, ...resto) {
    const ok = dormir(s, ...resto);
    const p = s.personaje;
    if (ok && G.activo(p) && p.tutorial.paso === 7) {
      p.tutorial.fin = true;
      P.agregar(p, 'pocion', 1);
      const regalo = D.tecnicasNuevas.find((x) => x.escuela === D.escuelaClase[p.clase] && x.nivel <= 3);
      Q.aprender(s, regalo.id);
      J.diario(s, `Terminas tu primer día. Recibes una poción y aprendes ${regalo.nombre}.`);
    }
    return ok;
  };
  // Mientras dura el primer día, nadie muere.
  const pelear = J.pelear;
  J.pelear = function (s, enemigos, peligro, rng, aliados = [], opciones = {}) {
    return pelear(s, enemigos, peligro, rng, aliados, G.activo(s.personaje) ? { ...opciones, seguro: true } : opciones);
  };

  // ───── Códice completo y prompt con título ─────
  const secciones = A.codex.secciones;
  A.codex.secciones = (s) => {
    const p = s.personaje;
    const c = s.mundo.codice;
    return {
      ...secciones(s),
      reinos: [new Set(Object.keys(c.ciudades).filter((x) => D.ciudades[x]).map((x) => D.ciudades[x].reino)).size, Object.keys(D.reinosInfo).length],
      gente: [p ? Object.keys(p.afinidad).filter((id) => s.mundo.personas[id]).length : 0, Math.max(30, p ? Object.keys(p.afinidad).length : 30)],
    };
  };
  const prompt = P.prompt;
  P.prompt = (p) => `${prompt(p)}${p.estatus ? ` Porta el título de ${D.estatus[p.estatus].nombre}.` : ''}`;
})();
