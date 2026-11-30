// Los otros seis oficios, accesorios, encantamientos, historias y logros.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;

  const mat = (nombre, rareza, precio) => ({ clase: 'material', nombre, rareza, precio });
  const util = (nombre, precio) => ({ clase: 'herramienta', nombre, rareza: 'comun', precio });
  const plato = (nombre, stats, precio) => ({ clase: 'consumible', nombre, rareza: 'comun', precio, efecto: { stats, combates: 3 } });
  const joya = (nombre, rareza, bono, precio) => ({ clase: 'accesorio', nombre, rareza, bono, precio, soloTaller: true });
  const arm = (nombre, rareza, armadura, precio) => ({ clase: 'armadura', nombre, rareza, armadura, precio, soloTaller: true });

  Object.assign(D.objetos, {
    madera: mat('Madera', 'tosca', 7), madera_noble: mat('Madera noble', 'fina', 34), pescado: mat('Pescado', 'tosca', 8), gema: mat('Gema en bruto', 'fina', 70),
    hacha: util('Hacha de leñador', 80), cana: util('Caña de pescar', 50), cuchillo: util('Cuchillo de desollar', 70), diapason: util('Diapasón de cristal', 220),

    guiso: plato('Guiso de caza', { fuerza: 3, resistencia: 2 }, 60), ahumado: plato('Pescado ahumado', { agilidad: 3 }, 55),
    caldo: plato('Caldo de sabios', { inteligencia: 3 }, 65), banquete: plato('Banquete de torneo', { fuerza: 5, agilidad: 5, inteligencia: 5, suerte: 5 }, 320),

    cuero_reforzado: arm('Cuero reforzado', 'comun', 11, 900), capa_escamas: arm('Capa de escamas', 'rara', 24, 7000),
    alforjas: joya('Alforjas grandes', 'comun', { carga: 30 }, 700), capa_viaje: joya('Capa de viaje', 'fina', { viaje: 0.2, emboscada: 6 }, 1100),
    escudo: joya('Escudo de roble', 'comun', { armadura: 6 }, 600), escudo_noble: joya('Escudo de madera noble', 'rara', { armadura: 12, pv: 0.05 }, 3200),
    anillo_fuerza: joya('Anillo del toro', 'fina', { stats: { fuerza: 4 } }, 1400), anillo_agil: joya('Anillo del gato', 'fina', { stats: { agilidad: 4 } }, 1400),
    anillo_mente: joya('Anillo del búho', 'fina', { stats: { inteligencia: 4 } }, 1400), amuleto_vida: joya('Amuleto de sangre', 'rara', { pv: 0.12 }, 3600),
    amuleto_celestial: joya('Amuleto de las nueve familias', 'epica', { pv: 0.1, dano: 0.1, magia: 0.1, stats: { suerte: 5 } }, 22000),
  });

  D.oficiosActivos = D.oficios.slice();

  const nodo = (id, oficio, herramienta, nivel, nombre, texto, xp, botin, emboscada = 0, enemigos = [], peligro = 1) => D.nodos.push({ id, oficio, herramienta, nivel, nombre, texto, xp, botin, emboscada, enemigos, peligro });
  nodo('arboleda', 'Carpintero', 'hacha', 0, 'Arboleda del molino', 'Árboles con dueño paciente.', 8, [['madera', 2, 4, 100]]);
  nodo('bosque_viejo', 'Carpintero', 'hacha', 2, 'Bosque viejo', 'Los árboles miran.', 24, [['madera', 2, 4, 100], ['madera_noble', 1, 3, 100]], 35, [['treant'], ['lobo', 'lobo']], 1.3);
  nodo('ribera', 'Cocinero', 'cana', 0, 'La ribera', 'Paciencia y barro.', 8, [['pescado', 2, 4, 100], ['hierba', 1, 1, 40]]);
  nodo('cotos', 'Peletero', 'cuchillo', 0, 'Cotos de caza', 'Piezas pequeñas, sin riesgo.', 8, [['piel', 1, 2, 100], ['carne', 1, 3, 100]]);
  nodo('monte', 'Peletero', 'cuchillo', 2, 'Monte cerrado', 'Mejores piezas, mayores dientes.', 24, [['piel', 3, 5, 100], ['carne', 2, 4, 100], ['colmillo', 1, 2, 60]], 40, [['oso'], ['alfa']], 1.3);
  nodo('lineas', 'Encantador', 'diapason', 0, 'Líneas de maná', 'Escuchar hasta que la piedra responda.', 14, [['cristal', 1, 1, 30]], 10, [['esqueleto']], 1.2);
  ['minas', 'galeria'].forEach((id) => D.nodos.find((n) => n.id === id).botin.push(['gema', 1, 2, 35]));

  const R = (id, oficio, nivel, da, pide, xp) => D.recetas.push({ id, oficio, nivel, da, cantidad: 1, pide, xp });
  R('guiso', 'Cocinero', 0, 'guiso', { carne: 2, hierba: 1 }, 12);
  R('ahumado', 'Cocinero', 0, 'ahumado', { pescado: 3, madera: 1 }, 12);
  R('caldo', 'Cocinero', 1, 'caldo', { pescado: 2, flor_luna: 1 }, 22);
  R('banquete', 'Cocinero', 3, 'banquete', { carne: 6, pescado: 4, raiz: 2 }, 80);
  R('cuero_reforzado', 'Peletero', 0, 'cuero_reforzado', { piel: 5 }, 24);
  R('alforjas', 'Peletero', 1, 'alforjas', { piel: 6, madera: 2 }, 36);
  R('capa_viaje', 'Peletero', 2, 'capa_viaje', { piel: 10, seda: 3 }, 60);
  R('capa_escamas', 'Peletero', 3, 'capa_escamas', { escama: 6, piel: 8, seda: 4 }, 150);
  R('arco_c1', 'Carpintero', 0, 'arco1', { madera: 6 }, 22);
  R('ballesta_c1', 'Carpintero', 0, 'ballesta1', { madera: 6, hierro: 2 }, 22);
  R('escudo', 'Carpintero', 1, 'escudo', { madera: 8, hierro: 3 }, 30);
  R('arco_c2', 'Carpintero', 2, 'arco2', { madera_noble: 6, seda: 2 }, 65);
  R('escudo_noble', 'Carpintero', 3, 'escudo_noble', { madera_noble: 10, lingote_plata: 3 }, 130);
  R('anillo_fuerza', 'Joyero', 0, 'anillo_fuerza', { lingote_plata: 2, gema: 1 }, 30);
  R('anillo_agil', 'Joyero', 0, 'anillo_agil', { lingote_plata: 2, gema: 1 }, 30);
  R('anillo_mente', 'Joyero', 1, 'anillo_mente', { lingote_plata: 2, gema: 1 }, 40);
  R('amuleto_vida', 'Joyero', 2, 'amuleto_vida', { lingote_plata: 4, gema: 4 }, 80);
  R('amuleto_celestial', 'Joyero', 4, 'amuleto_celestial', { lingote_plata: 10, gema: 12, cristal: 6, corazon_bestia: 2 }, 220);

  const E = (id, nivel, nombre, efecto, pide, xp) => ({ id, nivel, nombre, efecto, pide, xp });
  D.encantamientos = [
    E('ardiente', 0, 'Filo ardiente', { dano: 0.08 }, { cristal: 1 }, 40), E('certero', 1, 'Runa certera', { critico: 8 }, { cristal: 2, gema: 1 }, 60),
    E('tormenta', 2, 'Filo de tormenta', { dano: 0.15 }, { cristal: 4, escama: 1 }, 100), E('estelar', 3, 'Luz estelar', { dano: 0.2, critico: 8 }, { cristal: 7, escama: 3 }, 160),
    E('aldor', 4, 'Palabra de Aldor', { dano: 0.3, critico: 12 }, { cristal: 12, corazon_bestia: 2 }, 260),
  ];

  // ───── Historias (§20) ─────
  // Pasos: c = combate, h = hablar, e = entregar. Cada historia acaba en una decisión y queda cerrada en el mundo.
  const c = (ciudad, texto, ...enemigos) => ({ tipo: 'c', ciudad, texto, enemigos });
  const h = (ciudad, texto) => ({ tipo: 'h', ciudad, texto });
  const e = (ciudad, texto, pide) => ({ tipo: 'e', ciudad, texto, pide });
  const fin = (texto, resultado, efecto) => ({ texto, resultado, efecto });
  const arco = (id, tipo, rango, titulo, pasos, finales, secreto = false) => ({ id, tipo, rango, titulo, pasos, finales, secreto });
  D.arcos = [
    arco('sucesion', 'Realeza', 'C', 'La guerra de sucesión', [h('Aldenmar', 'Dos pretendientes quieren tu espada.'), c('Valdor', 'Los hombres de un pretendiente emboscan al otro.', 'mercenario', 'mercenario'), c('Aldenmar', 'El campeón rival te espera.', 'capitan')],
      [fin('Apoyar a la regente', 'La regente conserva el trono.', { fama: 80, favor: 3 }), fin('Apoyar al pretendiente', 'El pretendiente te paga en oro.', { cobre: 8000, fama: -20 })]),
    arco('heredero', 'Realeza', 'D', 'El herrero sin nombre', [h('Valle del Yunque', 'Un aprendiz tiene una marca real.'), e('Valle del Yunque', 'Necesita pruebas: lingotes para reforjar un sello.', { lingote_hierro: 5 }), c('Valdor', 'Alguien quiere que no llegue.', 'bandido', 'desertor')],
      [fin('Revelar su sangre', 'Vuelve a la corte y no te olvida.', { fama: 60, favor: 2 }), fin('Dejarlo ser herrero', 'Te forja algo en gratitud.', { objeto: 'cristal', cobre: 1500 })]),
    arco('cambiaformas', 'Realeza', 'A', 'Los hilos del dragón', [h('Aldenmar', 'Dos reinos se preparan para la guerra.'), c('Fortaleza Negra', 'El consejero huye hacia el norte.', 'campeon_negro'), c('Pico de Hierro', 'Muestra su verdadera forma.', 'dragon_joven')],
      [fin('Desenmascararlo ante los reyes', 'La guerra se detiene.', { fama: 200, favor: 4 }), fin('Cobrar por tu silencio', 'Te llenan las alforjas.', { cobre: 40000, fama: -40 })]),
    arco('pozo', 'Ciudad', 'E', 'El pozo seco', [h('Puente Viejo', 'El pozo se secó y se oyen ruidos abajo.'), c('Puente Viejo', 'Bajas con una antorcha.', 'rata', 'rata', 'arana')],
      [fin('Sellar el nido', 'El agua vuelve.', { fama: 35, cobre: 300 }), fin('Vender la seda', 'Un negocio discreto.', { cobre: 900, fama: -10 })]),
    arco('boda', 'Ciudad', 'D', 'La novia desaparecida', [h('Valdor', 'La hija del noble no llegó al altar.'), c('Puente Viejo', 'La pista lleva a unos salteadores.', 'bandido', 'raterillo'), h('Puente Viejo', 'La encuentras: huyó por voluntad propia.')],
      [fin('Llevarla de vuelta', 'Su padre paga.', { cobre: 3000, fama: -10 }), fin('Guardar el secreto', 'Ella no lo olvidará.', { fama: 50 })]),
    arco('secta', 'Ciudad', 'E', 'La secta de las monedas', [h('Molino Viejo', 'Un profeta promete diez monedas por una.'), h('Mirell', 'Sus cuentas no cuadran.'), c('Molino Viejo', 'Sus guardias no quieren preguntas.', 'recluta')],
      [fin('Devolver el dinero al pueblo', 'Te lo agradecen años.', { fama: 60 }), fin('Quedarte la caja', 'Nadie sabe nada.', { cobre: 2500 })]),
    arco('doncellas', 'Bosque', 'B', 'La bruja de los pájaros', [h('Sylvanna', 'Faltan muchachas y sobran pájaros.'), c('Claro del Alba', 'El bosque se cierra.', 'treant'), c('Torre del Búho', 'La bruja en su torre.', 'bruja')],
      [fin('Romper el hechizo', 'Vuelven a casa.', { fama: 120, rep: 150 }), fin('Aprender su arte', 'El saber tiene precio.', { objeto: 'cristal', xp: 800 })]),
    arco('lenadores', 'Bosque', 'D', 'Hachas y raíces', [h('Claro del Alba', 'Los druidas piden ayuda.'), h('Valle del Yunque', 'Los leñadores tienen hambre.'), c('Claro del Alba', 'La tregua se rompe.', 'lenador', 'lenador', 'lenador')],
      [fin('Defender el bosque', 'Sylvanna te nombra amigo.', { fama: 70 }), fin('Abrir el camino a los leñadores', 'La madera paga.', { cobre: 4000, fama: -25 })]),
    arco('ciervo', 'Bosque', 'C', 'El ciervo blanco', [h('Sylvanna', 'El ciervo blanco aparece cuando va a morir un rey.'), c('Claro del Alba', 'Cazadores furtivos lo siguen.', 'bandido', 'bandido'), h('Aldenmar', 'Llevas el aviso a la corte.')],
      [fin('Advertir a la regente', 'Un atentado fracasa.', { favor: 3, fama: 40 }), fin('Vender la noticia', 'El mercado negro paga.', { cobre: 5000 })]),
    arco('naufragio', 'Mar', 'D', 'El cargamento sin dueño', [h('Puerto Libre', 'Un hombre no puede reclamar su propio barco.'), c('Roca del Pirata', 'Otros bucean tras lo mismo.', 'bucanero'), h('Puerto Libre', 'Abres la bodega.')],
      [fin('Entregárselo', 'Cumple su palabra.', { fama: 40, cobre: 2000 }), fin('Repartirlo con la tripulación', 'Los piratas brindan por ti.', { cobre: 6000, fama: -15 })]),
    arco('reina_pirata', 'Mar', 'B', 'La corona de sal', [h('Isla del Ron', 'Hay un motín contra la Reina Pirata.'), c('Roca del Pirata', 'Los amotinados.', 'bucanero', 'bucanero'), c('Puerto Libre', 'El cabecilla te reta.', 'capitan_ahogado')],
      [fin('Sostener a la reina', 'Te debe una.', { fama: 120, favor: 3 }), fin('Coronar al motín', 'Oro recién robado.', { cobre: 20000 })]),
    arco('kraken', 'Mar', 'S', 'El que vuelve cada año', [h('Puerto Helado', 'Los balleneros cuentan sus muertos.'), e('Puerto Helado', 'Piden material para arpones.', { lingote_plata: 10 }), c('Puerto Libre', 'Sale del agua.', 'kraken_joven')],
      [fin('Matarlo', 'Las rutas quedan libres.', { fama: 250, rep: 600 }), fin('Alimentarlo con barcos rivales', 'Un pacto innombrable.', { cobre: 80000, fama: -60 })]),
    arco('ciudadela', 'Mazmorra', 'A', 'La ciudadela sellada', [h('Forja Alta', 'Los ancianos prohíben abrirla.'), e('Forja Alta', 'La puerta pide una ofrenda.', { lingote_plata: 8, gema: 3 }), c('Pico de Hierro', 'El primer guardián.', 'golem_hierro', 'golem_hierro')],
      [fin('Devolver los nombres a los Ancestros', 'Los enanos te honran.', { fama: 180, rep: 300 }), fin('Saquear las cámaras', 'Oro antiguo.', { cobre: 35000, fama: -50 })]),
    arco('migracion', 'Bestias', 'C', 'La marcha del norte', [h('Paso del Lobo', 'Las manadas bajan antes de tiempo.'), c('Paso del Lobo', 'Contienes la avanzada.', 'lobo_hielo', 'lobo_hielo'), c('Caldris', 'Algo las empuja.', 'draugr', 'draugr')],
      [fin('Levantar las defensas', 'Caldris resiste.', { fama: 90, rep: 150 }), fin('Cazar para vender pieles', 'Un gran invierno para tu bolsa.', { cobre: 7000 })]),
    arco('lobo_blanco', 'Bestias', 'D', 'El lobo que caza cazadores', [h('Caldris', 'Tres cazadores no volvieron.'), c('Paso del Lobo', 'Te está siguiendo.', 'lobo_hielo')],
      [fin('Matarlo', 'La aldea respira.', { cobre: 2500, fama: 30 }), fin('Dejarlo marchar', 'Solo defendía su camada.', { xp: 600, fama: 10 })]),
    arco('princesa', 'Bestias', 'A', 'La última hechicera', [h('Aldenmar', 'Un dragón se llevó a la princesa.'), c('Pico de Hierro', 'Su nido está en la cumbre.', 'dragon_joven'), h('Pico de Hierro', 'Ella no quiere ser rescatada.')],
      [fin('Llevarla a la corte', 'La corona paga.', { cobre: 25000, favor: 4 }), fin('Ayudarla a desaparecer', 'Te enseña algo que nadie sabe.', { xp: 3000, objeto: 'cristal' })]),
    arco('ninos', 'Misterio', 'C', 'Los niños de la chispa', [h('Torre del Búho', 'Nacen niños con magia.'), h('Mirell', 'Todos bebieron del mismo río.'), c('Campo de Sangre', 'La fuente está donde cayó Aldor.', 'draugr', 'esqueleto')],
      [fin('Entregarlos al gremio de magos', 'Estarán vigilados.', { fama: 40, cobre: 3000 }), fin('Protegerlos', 'Sus familias no olvidan.', { fama: 100 })]),
    arco('ojos', 'Misterio', 'B', 'Ojos azules', [h('Qazhar', 'Desaparece gente de ojos azules.'), c('Puerto de las Especias', 'Los tratantes.', 'asesino', 'asesino'), c('Dunas Rojas', 'Quien los compra.', 'basilisco')],
      [fin('Liberar a todos', 'La sultana toma nota.', { fama: 150, favor: 2 }), fin('Aceptar el soborno', 'Mucho dinero, malos sueños.', { cobre: 18000, fama: -50 })], true),
    arco('cartas', 'Misterio', 'D', 'Cartas vacías', [h('Aldenmar', 'Llegan cartas con sello real sin una letra.'), e('Torre del Búho', 'Un erudito necesita flores de luna para revelar la tinta.', { flor_luna: 4 }), h('Aldenmar', 'Es una lista de nombres.')],
      [fin('Avisar a los nombrados', 'Salvas vidas.', { fama: 80 }), fin('Venderla', 'Alguien pagará.', { cobre: 6000, fama: -30 })], true),
    arco('colmillo', 'Mazmorra', 'S', 'El camino al Rey Durmiente', [h('Campo de Sangre', 'Un monje guarda el último testimonio.'), c('Torre del Búho', 'El Culto del Silencio te pone a prueba.', 'campeon_negro'), c('Forja Alta', 'El guardián de la tumba.', 'revenant')],
      [fin('Dejar dormir a Aldor', 'El Silencio escribe tu nombre.', { fama: 300, rep: 800 }), fin('Reclamar su legado', 'El imperio recuerda.', { favor: 8, cordura: -20 })], true),
  ];

  // ───── Logros (§23) ─────
  const logro = (id, nombre, texto, cumple) => ({ id, nombre, texto, cumple });
  const vivo = (f) => (s) => Boolean(s.personaje && f(s.personaje, s));
  const rangoDesde = (r) => vivo((p) => A.personaje.rango(p) && D.rangos.findIndex((x) => x.id === A.personaje.rango(p)) >= D.rangos.findIndex((x) => x.id === r));
  D.logros = [
    logro('primera', 'Primeros pasos', 'Completa una misión.', vivo((p) => p.victorias > 0)),
    logro('rango_c', 'Nombre conocido', 'Alcanza el rango C.', rangoDesde('C')), logro('rango_s', 'Leyenda viva', 'Alcanza el rango S.', rangoDesde('S')), logro('rango_ss', 'Más allá', 'Alcanza el rango SS.', rangoDesde('SS')),
    logro('nivel10', 'Veterano', 'Llega al nivel 10.', vivo((p) => p.nivel >= 10)), logro('nivel40', 'Maestría', 'Domina una rama.', vivo((p) => p.maestria)),
    logro('viajero', 'Caminante', 'Visita 10 ciudades.', vivo((p) => p.visitadas.length >= 10)), logro('mundo', 'El mundo entero', 'Visita las 27 ciudades.', vivo((p) => p.visitadas.length >= 27)),
    logro('mazmorra', 'Bajo tierra', 'Vacía una mazmorra.', vivo((p) => p.superadas.length >= 1)), logro('mazmorras', 'Señor de las profundidades', 'Vacía las 10 mazmorras.', vivo((p) => p.superadas.length >= 10)),
    logro('torneo', 'Campeón', 'Gana un torneo.', vivo((p) => p.arena.torneos >= 1)), logro('dragon', 'Primer dragón', 'Mata un dragón.', (s) => ['dragon_joven', 'dragon_adulto', 'jm_dragon'].some((id) => (s.mundo.codice.bestias[id] || 0) > 0)),
    logro('jefe', 'Cazador de colosos', 'Abate un jefe de mundo.', vivo((p) => p.jefesMundo > 0)), logro('seis', 'Los seis colosos', 'Caen los seis jefes de mundo.', (s) => D.jefesMundo.every((j) => s.mundo.jefesMuertos[j.id])),
    logro('oficio', 'Gran Maestro', 'Domina un oficio.', vivo((p) => Object.values(p.oficioXP).some((x) => x >= 1100))), logro('obra', 'Obra con nombre', 'Forja una obra maestra.', vivo((p) => p.hazanas.some((x) => x.startsWith('forjar')))),
    logro('rico', 'Una fortuna', 'Reúne 10 coronas.', vivo((p) => p.cobre >= 100000)), logro('clan', 'Juramento', 'Únete a un clan.', vivo((p) => p.clan)),
    logro('territorios', 'Estandarte temido', 'Tu clan controla 5 territorios.', (s) => s.mundo.clanes.some((c) => c.territorios.length >= 5)),
    logro('bendito', 'Tres bendiciones', 'Carga tres bendiciones mayores.', vivo((p) => p.bendiciones.length >= 3)), logro('boda', 'Hogar', 'Cásate.', vivo((p) => p.casado)),
    logro('hijo', 'Sangre nueva', 'Ten descendencia.', (s) => Object.values(s.mundo.personas).some((x) => x.padres.some((id) => s.mundo.personas[id] && s.mundo.personas[id].jugador))),
    logro('senor', 'Señor de la tierra', 'Alcanza el título de Señor.', vivo((p) => p.estatus >= 5)), logro('rey', 'Corona propia', 'Funda un reino.', (s) => s.mundo.reinos.length > 0),
    logro('bestia', 'Amigo de las fieras', 'Doma una bestia.', vivo((p) => p.bestias.length > 0)), logro('historias', 'Cronista', 'Cierra 10 historias.', (s) => Object.keys(s.mundo.arcos).length >= 10),
    logro('vidas', 'Otra vez', 'Vive cinco vidas.', (s) => s.mundo.vidas.length >= 4 && Boolean(s.personaje)), logro('codice', 'Enciclopedista', 'Descubre la mitad del Códice.', (s) => A.codex.total(s).porcentaje >= 50),
  ];
})();

// Equipo rúnico y de dragón en la forja de un maestro herrero.
(function () {
  const D = globalThis.A.datos;
  const R = (id, nivel, pide, xp, arma) => D.recetas.push({ id: `forja_${id}`, oficio: 'Herrero', nivel, da: id, cantidad: 1, pide, xp, arma });
  ['espada', 'baston', 'daga', 'maza', 'arco', 'ballesta', 'guanteletes'].forEach((t) => {
    R(`${t}4`, 3, { lingote_plata: 10, cristal: 3, escama: 4 }, 200, true);
    R(`${t}5`, 4, { lingote_plata: 18, cristal: 8, escama: 10, corazon_bestia: 2 }, 260, true);
    R(`${t}6`, 4, { lingote_plata: 30, cristal: 18, corazon_bestia: 8, piedra_troll: 5 }, 300, true);
  });
  R('coraza_runica', 3, { lingote_plata: 14, escama: 6, cristal: 2 }, 190);
  R('manto_runico', 3, { lingote_plata: 6, seda: 10, cristal: 5 }, 190);
  R('coraza_dragon', 4, { escama: 18, corazon_bestia: 3, cristal: 6 }, 260);
  R('manto_dragon', 4, { escama: 10, seda: 16, corazon_bestia: 3, cristal: 8 }, 260);
  R('coraza_celestial', 4, { lingote_plata: 30, corazon_bestia: 10, cristal: 15 }, 300);
  R('manto_celestial', 4, { seda: 30, corazon_bestia: 10, cristal: 20 }, 300);
})();
