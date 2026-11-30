// Geografía, bestiario, misiones por reino, mazmorras, jefes de mundo y equipo hasta SS.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;

  D.continentes = {
    Arvandor: 'El continente central: reinos humanos, caballeros, castillos y el gremio de aventureros.',
    Thalessia: 'El continente del este: desiertos, puertos de especias y magia antigua.',
    Norvask: 'El continente del norte: hielo, ruinas y las bestias más peligrosas.',
    'Mar Abierto': 'Las Islas Libres, que no le deben nada a ningún rey.',
  };

  // raza: actitud inicial hacia cada raza. fuerza: peso militar en las guerras.
  D.reinosInfo = {
    Aldenmar: { continente: 'Arvandor', fuerza: 8, gobernante: 'Regente Isaura de Valdor', texto: 'Caballeros, torneos y una guerra de sucesión latente.', raza: { demonio: -20, bestia: -10 } },
    Dunharrow: { continente: 'Arvandor', fuerza: 7, gobernante: 'Rey Thrain Manopétrea', texto: 'Reino enano de las mejores forjas. Guarda la tumba de Aldor.', raza: { elfo: -15, enano: 20 } },
    Sylvanna: { continente: 'Arvandor', fuerza: 6, gobernante: 'Reina Aelith', texto: 'El gran bosque élfico, en conflicto con los leñadores.', raza: { elfo: 20, enano: -10, demonio: -10 } },
    Mirell: { continente: 'Arvandor', fuerza: 4, gobernante: 'Consejo de los Lagos', texto: 'Comerciantes y barcazas. Neutral y rico.', raza: {} },
    Varkhan: { continente: 'Arvandor', fuerza: 10, gobernante: 'Emperador Drazek IV', texto: 'El vecino que siempre está a punto de declarar la guerra.', raza: { demonio: 5, goblin: -10 } },
    Qazhar: { continente: 'Thalessia', fuerza: 7, gobernante: 'Sultana Nefira', texto: 'Caravanas, especias, asesinos y mercados negros.', raza: {} },
    Kharos: { continente: 'Thalessia', fuerza: 7, gobernante: 'Gran Jefa Ura Crin de Hierro', texto: 'Estepas de jinetes, sobre todo hombres bestia.', raza: { bestia: 25 } },
    Caldris: { continente: 'Norvask', fuerza: 6, gobernante: 'Rey Haldor el Cazador', texto: 'La frontera contra las bestias del norte.', raza: { draconiano: -10 } },
    'Islas Libres': { continente: 'Mar Abierto', fuerza: 5, gobernante: 'La Reina Pirata Mordaza', texto: 'Piratas, mercenarios y deudas.', raza: { demonio: 10, goblin: 10 } },
  };

  // [x, y] en un mapa de 1000 × 640; cada unidad son unos 2 km.
  const ciudad = (reino, x, y, texto, especialidad) => ({ reino, x, y, texto, especialidad });
  D.ciudades = {
    Aldenmar: ciudad('Aldenmar', 400, 330, 'La capital: la corte, el gran gremio y la arena de torneos.', 'torneos'),
    Valdor: ciudad('Aldenmar', 460, 290, 'Castillos de la vieja nobleza.', 'armaduras'),
    'Puente Viejo': ciudad('Aldenmar', 365, 385, 'Un cruce de caminos que huele a sal y a pan.', 'comercio'),
    'Forja Alta': ciudad('Dunharrow', 300, 250, 'La capital enana, tallada en la montaña.', 'forja'),
    'Pico de Hierro': ciudad('Dunharrow', 235, 215, 'Minas que nunca duermen.', 'minerales'),
    'Valle del Yunque': ciudad('Dunharrow', 265, 300, 'Talleres junto a un río de agua helada.', 'forja'),
    Sylvanna: ciudad('Sylvanna', 205, 390, 'Una ciudad entre ramas, donde la magia es antigua.', 'magia'),
    'Claro del Alba': ciudad('Sylvanna', 150, 345, 'Druidas y huertos sagrados.', 'hierbas'),
    'Torre del Búho': ciudad('Sylvanna', 165, 450, 'La biblioteca de los magos del bosque.', 'magia'),
    Mirell: ciudad('Mirell', 330, 470, 'Ciudad sobre pilotes, banqueros y barqueros.', 'comercio'),
    'Puerto de los Lagos': ciudad('Mirell', 275, 520, 'Barcazas y pescado ahumado.', 'pesca'),
    'Molino Viejo': ciudad('Mirell', 405, 505, 'Grano para medio continente.', 'grano'),
    Varkhan: ciudad('Varkhan', 530, 390, 'Murallas negras y desfiles cada semana.', 'armas'),
    'Fortaleza Negra': ciudad('Varkhan', 555, 325, 'Nadie entra sin salvoconducto.', 'armas'),
    'Campo de Sangre': ciudad('Varkhan', 500, 460, 'Se levantó sobre la última batalla de Aldor.', 'reliquias'),
    Qazhar: ciudad('Qazhar', 780, 420, 'Cúpulas, sombras y cuchillos.', 'especias'),
    'Puerto de las Especias': ciudad('Qazhar', 715, 480, 'Todo se vende, incluso lo que no está en venta.', 'especias'),
    'Dunas Rojas': ciudad('Qazhar', 855, 480, 'La última agua antes de la Ciudad Tragada.', 'reliquias'),
    Kharos: ciudad('Kharos', 820, 300, 'Una capital de tiendas que cambia de forma.', 'monturas'),
    'Campamento del Viento': ciudad('Kharos', 895, 255, 'Los mejores caballos del mundo.', 'monturas'),
    'Paso de las Manadas': ciudad('Kharos', 760, 225, 'Por aquí cruzan las migraciones.', 'pieles'),
    Caldris: ciudad('Caldris', 450, 120, 'Salones de madera y fuego perpetuo.', 'pieles'),
    'Puerto Helado': ciudad('Caldris', 580, 95, 'Balleneros y hielo.', 'pesca'),
    'Paso del Lobo': ciudad('Caldris', 350, 80, 'La puerta hacia lo salvaje.', 'pieles'),
    'Puerto Libre': ciudad('Islas Libres', 640, 560, 'La capital sin rey.', 'contrabando'),
    'Isla del Ron': ciudad('Islas Libres', 555, 590, 'Destilerías y olvido.', 'ron'),
    'Roca del Pirata': ciudad('Islas Libres', 730, 590, 'Un faro que atrae barcos a las rocas.', 'contrabando'),
  };
  D.capitales = ['Aldenmar', 'Forja Alta', 'Sylvanna', 'Mirell', 'Varkhan', 'Qazhar', 'Kharos', 'Caldris', 'Puerto Libre'];
  D.ciudadesAbiertas = Object.keys(D.ciudades);

  // ───── Rangos ─────
  const rango = (id, rep, peligro, nivel) => ({ id, rep, peligro, nivel });
  D.rangos = [rango('F', 0, 1.15, 1), rango('E', 70, 1.5, 3), rango('D', 240, 1.5, 6), rango('C', 600, 1.6, 10),
    rango('B', 1500, 1.7, 17), rango('A', 3500, 1, 26), rango('S', 7000, 1, 36), rango('SS', 12000, 1, 50)];

  // ───── Equipo de rango alto (nunca se queda estancado) ─────
  const tiposArma = ['espada', 'baston', 'daga', 'maza', 'arco', 'ballesta', 'guanteletes'];
  const grados = [
    [4, 'rúnico', 'rara', 1.4, 160, 14000], [5, 'de dragón', 'epica', 1.85, 220, 46000], [6, 'celestial', 'legendaria', 2.45, 300, 130000],
  ];
  const nombresArma = { espada: ['Espada', 'a'], baston: ['Bastón', 'o'], daga: ['Daga', 'a'], maza: ['Maza', 'a'], arco: ['Arco', 'o'], ballesta: ['Ballesta', 'a'], guanteletes: ['Guanteletes', 'os'] };
  const concordar = (adj, fin) => (adj.startsWith('de ') ? adj : adj.replace(/o$/, fin));
  tiposArma.forEach((tipo) => {
    const base = D.objetos[`${tipo}3`];
    grados.forEach(([n, adj, rareza, factor, dur, precio]) => {
      D.objetos[`${tipo}${n}`] = {
        ...base, nombre: `${nombresArma[tipo][0]} ${concordar(adj, nombresArma[tipo][1])}`, rareza,
        durabilidad: dur, precio, dano: base.dano.map((x) => Math.round(x * factor)),
      };
    });
  });
  const pesada = ['guerrero', 'clerigo'];
  const armadura = (nombre, rareza, arm, precio, extra = {}) => ({ clase: 'armadura', nombre, rareza, armadura: arm, precio, soloTaller: true, ...extra });
  Object.assign(D.objetos, {
    coraza_runica: armadura('Coraza rúnica', 'rara', 30, 13000, { solo: pesada }),
    manto_runico: armadura('Manto rúnico', 'rara', 21, 12000, { mana: 30 }),
    coraza_dragon: armadura('Coraza de escamas de dragón', 'epica', 40, 42000, { solo: pesada }),
    manto_dragon: armadura('Manto de dragón', 'epica', 29, 39000, { mana: 55 }),
    coraza_celestial: armadura('Coraza celestial', 'legendaria', 54, 120000, { solo: pesada }),
    manto_celestial: armadura('Manto celestial', 'legendaria', 40, 110000, { mana: 90 }),
  });

  // ───── Armas legendarias con nombre (§14) ─────
  const legendaria = (id, tipo, nombre, historia) => {
    const base = D.objetos[`${tipo}6`];
    D.objetos[id] = { ...base, nombre, historia, legendaria: true, precio: 200000, durabilidad: 400, dano: base.dano.map((x) => Math.round(x * 1.15)) };
  };
  legendaria('colmillo_aldor', 'espada', 'Colmillo de Aldor', 'La espada del primer rey, perdida en la última batalla de su imperio.');
  legendaria('susurro', 'daga', 'Susurro', 'La daga de un asesino legendario que nunca fallaba.');
  legendaria('raiz_madre', 'baston', 'Raíz Madre', 'Una rama del primer árbol de Sylvanna, que aún da hojas.');
  legendaria('martillo_durn', 'maza', 'El Juicio de Durn', 'Forjado en la primera fragua. Pesa lo que pesa la culpa.');
  legendaria('viento_ura', 'arco', 'Viento de las Estepas', 'Su cuerda canta antes de soltar la flecha.');
  legendaria('trueno_gnomo', 'ballesta', 'La Última Palabra', 'La obra de un ingeniero que no sobrevivió a probarla dos veces.');
  legendaria('manos_silencio', 'guanteletes', 'Manos del Silencio', 'Los monjes del Culto del Silencio las custodiaron siglos.');

  // ───── Bestiario (§21) ─────
  // Fuerza base por rango; cada bestia la modifica con sus multiplicadores.
  D.fuerzaRango = {
    F: { pv: 34, dano: [4, 7], armadura: 1, agilidad: 4, xp: 14 }, E: { pv: 80, dano: [8, 13], armadura: 4, agilidad: 6, xp: 36 },
    D: { pv: 120, dano: [11, 17], armadura: 7, agilidad: 6, xp: 65 }, C: { pv: 240, dano: [19, 28], armadura: 12, agilidad: 8, xp: 160 },
    B: { pv: 400, dano: [28, 41], armadura: 16, agilidad: 10, xp: 300 }, A: { pv: 650, dano: [44, 63], armadura: 22, agilidad: 14, xp: 300 },
    S: { pv: 1000, dano: [64, 92], armadura: 28, agilidad: 18, xp: 420 }, SS: { pv: 1600, dano: [92, 134], armadura: 36, agilidad: 24, xp: 600 },
  };
  const botinRango = { F: 'cola', E: 'piel', D: 'seda', C: 'colmillo', B: 'escama', A: 'escama', S: 'corazon_bestia', SS: 'corazon_bestia' };
  Object.assign(D.objetos, {
    escama: { clase: 'material', nombre: 'Escama endurecida', rareza: 'rara', precio: 240 },
    corazon_bestia: { clase: 'material', nombre: 'Corazón de bestia mayor', rareza: 'epica', precio: 900 },
    carne: { clase: 'material', nombre: 'Carne de caza', rareza: 'tosca', precio: 9 },
    trofeo_mundo: { clase: 'material', nombre: 'Trofeo de jefe de mundo', rareza: 'legendaria', precio: 30000 },
  });

  // [id, rango, nombre, región, debilidad, extras]
  const bestia = (id, r, nombre, region, debilidad, x = {}) => {
    const f = D.fuerzaRango[r];
    const botin = [[botinRango[r], 55]];
    if (x.carne) botin.push(['carne', 80]);
    D.enemigos[id] = {
      nombre, rango: r, region, debilidad, pv: Math.round(f.pv * (x.pv || 1)),
      dano: f.dano.map((d) => Math.round(d * (x.dano || 1))), armadura: Math.round(f.armadura * (x.armadura ?? 1)),
      agilidad: Math.round(f.agilidad * (x.agi || 1)), xp: f.xp, botin,
      noMuerto: x.noMuerto, arquetipo: x.arquetipo, veneno: x.veneno, domable: x.domable,
    };
  };
  const H = { arquetipo: 'guerrero' };
  const L = { arquetipo: 'picaro', agi: 1.3, armadura: 0.7 };
  const M = { arquetipo: 'mago', armadura: 0.4, dano: 1.2, pv: 0.85 };
  const C = { carne: true };
  // Arvandor
  bestia('huargo_joven', 'F', 'Cachorro de huargo', 'Arvandor', 'El fuego', { ...C, domable: true });
  bestia('mercenario', 'C', 'Mercenario sin contrato', 'Arvandor', 'La magia', H);
  bestia('grifo_viejo', 'B', 'Grifo de las cumbres', 'Arvandor', 'Las flechas', { agi: 1.4, domable: true, ...C });
  bestia('ciervo_plata', 'D', 'Ciervo de plata', 'Arvandor', 'La paciencia', { agi: 1.5, dano: 0.8, domable: true, ...C });
  // Dunharrow
  bestia('murcielago', 'F', 'Murciélago gigante', 'Dunharrow', 'El ruido', { agi: 1.6, pv: 0.8 });
  bestia('kobold', 'E', 'Saqueador de las galerías', 'Dunharrow', 'La luz', L);
  bestia('golem_hierro', 'B', 'Gólem de hierro', 'Dunharrow', 'La magia', { armadura: 1.6, agi: 0.4 });
  bestia('dragon_joven', 'A', 'Dragón joven', 'Dunharrow', 'El vientre', { pv: 1.1, ...C });
  bestia('senor_forja', 'S', 'Autómata de la ciudadela sellada', 'Dunharrow', 'Las runas rotas', { armadura: 1.4 });
  // Sylvanna
  bestia('lenador', 'F', 'Leñador furioso', 'Sylvanna', 'Las palabras', H);
  bestia('arana_bosque', 'E', 'Araña tejedora', 'Sylvanna', 'El fuego', { veneno: 30 });
  bestia('treant', 'C', 'Treant', 'Sylvanna', 'El fuego', { armadura: 1.3, agi: 0.4 });
  bestia('bruja', 'B', 'Bruja de las doncellas', 'Sylvanna', 'El hierro', M);
  bestia('guardian_bosque', 'A', 'Guardián corrompido', 'Sylvanna', 'La luz', { pv: 1.2 });
  // Mirell
  bestia('cocodrilo', 'E', 'Lagarto de pantano', 'Mirell', 'Los ojos', { armadura: 1.3, ...C });
  bestia('ladron_rio', 'D', 'Pirata de río', 'Mirell', 'La magia', L);
  bestia('hidra', 'B', 'Hidra del lago', 'Mirell', 'El fuego', { pv: 1.3, veneno: 25 });
  // Varkhan
  bestia('recluta', 'E', 'Recluta imperial', 'Varkhan', 'La magia', H);
  bestia('inquisidor', 'C', 'Verdugo imperial', 'Varkhan', 'La astucia', H);
  bestia('hechicero_guerra', 'B', 'Hechicero de guerra', 'Varkhan', 'Las dagas', M);
  bestia('campeon_negro', 'A', 'Campeón de la Fortaleza Negra', 'Varkhan', 'La magia', { ...H, armadura: 1.3 });
  bestia('revenant', 'S', 'Retornado de Campo de Sangre', 'Varkhan', 'La luz', { noMuerto: true });
  // Thalessia
  bestia('escorpion', 'E', 'Escorpión gigante', 'Thalessia', 'El frío', { veneno: 35, armadura: 1.3 });
  bestia('asesino', 'D', 'Asesino a sueldo', 'Thalessia', 'La fuerza', L);
  bestia('basilisco', 'C', 'Basilisco', 'Thalessia', 'Los espejos', { veneno: 30 });
  bestia('gusano', 'B', 'Gusano de arena', 'Thalessia', 'El ruido', { pv: 1.4, agi: 0.5, ...C });
  bestia('djinn', 'A', 'Djinn de arena', 'Thalessia', 'El agua', M);
  bestia('faraon', 'S', 'Señor de la Ciudad Tragada', 'Thalessia', 'La luz', { noMuerto: true, arquetipo: 'mago' });
  bestia('jinete', 'E', 'Jinete renegado', 'Kharos', 'Las lanzas', { ...H, agi: 1.2 });
  bestia('hiena', 'F', 'Hiena de las estepas', 'Kharos', 'El fuego', { ...C, domable: true });
  bestia('behemot', 'B', 'Behemot de las manadas', 'Kharos', 'Las patas', { pv: 1.4, agi: 0.5, ...C });
  bestia('khan_roto', 'A', 'Jefe de la horda rota', 'Kharos', 'La magia', H);
  // Norvask
  bestia('lobo_hielo', 'D', 'Lobo de hielo', 'Norvask', 'El fuego', { ...C, domable: true, agi: 1.2 });
  bestia('draugr', 'C', 'Draugr de los túmulos', 'Norvask', 'La luz', { noMuerto: true });
  bestia('yeti', 'B', 'Bestia de la plaga', 'Norvask', 'El fuego', { ...C });
  bestia('gigante', 'A', 'Gigante de escarcha', 'Norvask', 'Las rodillas', { pv: 1.3, agi: 0.6 });
  bestia('wyrm', 'S', 'Wyrm de hielo', 'Norvask', 'El fuego', { pv: 1.15, armadura: 1.2 });
  bestia('titan_menor', 'SS', 'Heraldo del invierno', 'Norvask', 'El fuego', {});
  // Mar
  bestia('naufrago', 'F', 'Náufrago desesperado', 'Mar', 'La compasión', L);
  bestia('bucanero', 'D', 'Bucanero', 'Mar', 'La magia', L);
  bestia('sirena', 'C', 'Sirena', 'Mar', 'La cera en los oídos', M);
  bestia('serpiente', 'B', 'Serpiente marina', 'Mar', 'El rayo', { pv: 1.2, ...C });
  bestia('capitan_ahogado', 'A', 'Capitán ahogado', 'Mar', 'La luz', { noMuerto: true, ...H });
  bestia('kraken_joven', 'S', 'Cría del kraken', 'Mar', 'El fuego', { pv: 1.3 });
  // Grandes amenazas para cualquier región
  bestia('dragon_adulto', 'S', 'Dragón adulto', 'Arvandor', 'El vientre', {});
  bestia('avatar', 'SS', 'Avatar del Devorador', 'Arvandor', 'La fe', { arquetipo: 'mago' });
  bestia('rey_caido', 'SS', 'Eco de un rey caído', 'Arvandor', 'La luz', { noMuerto: true, arquetipo: 'guerrero' });

  D.bestiasViejas = { Arvandor: ['rata', 'perro', 'raterillo', 'lobo', 'jabali', 'bandido', 'desertor', 'renegado', 'arana', 'esqueleto', 'oso', 'golem', 'troll', 'grifo', 'alfa', 'capitan'] };
  Object.entries(D.bestiasViejas).forEach(([region, ids]) => ids.forEach((id) => {
    D.enemigos[id].region = region;
    D.enemigos[id].debilidad = D.enemigos[id].noMuerto ? 'La luz' : 'La preparación';
  }));
  ['lobo', 'grifo'].forEach((id) => { D.enemigos[id].domable = true; });
  ['lobo', 'jabali', 'oso', 'alfa', 'grifo'].forEach((id) => D.enemigos[id].botin.push(['carne', 80]));

  // ───── Misiones por reino ─────
  const pagas = { F: [60, 20, 9], E: [160, 55, 14], D: [330, 100, 22], C: [800, 220, 38], B: [1500, 340, 60], A: [2800, 500, 100], S: [5200, 750, 160], SS: [10000, 1100, 250] };
  // Grupos: cada enemigo pelea más débil para que el conjunto equivalga al rango.
  D.escalaGrupo = [null, { pv: 1, dano: 1 }, { pv: 0.62, dano: 0.66 }, { pv: 0.45, dano: 0.5 }];
  // Obtenidos con pruebas/calibrar.js y suavizados en los primeros rangos.
  D.escalaRango = { F: 1.4, E: 1.55, D: 2.1, C: 2.05, B: 1.9, A: 1.9, S: 1.9, SS: 1.95 };
  const mision = (reino, id, r, nombre, texto, enemigos) => {
    const g = D.escalaGrupo[enemigos.length];
    const k = D.escalaRango[r];
    const [paga, xp, rep] = pagas[r];
    D.misiones.push({
      id: `${reino}:${id}`, reino, rango: r, nombre, texto, enemigos, tiempo: 'FED'.includes(r) ? 1 : 2,
      paga: Math.round(paga * (1 + (enemigos.length - 1) * 0.1)), xp, rep, ajuste: enemigos.length,
      peligro: { pv: g.pv * k, dano: g.dano * k },
    });
  };
  // Cada línea: rango | nombre | texto | enemigos separados por coma
  const tablon = (reino, lineas) => lineas.forEach((l, i) => {
    const [r, nombre, texto, enemigos] = l.split('|');
    mision(reino, i, r, nombre, texto, enemigos.split(','));
  });
  tablon('Aldenmar', [
    'B|Caza real|El grifo de las cumbres se ha comido al halconero del rey.|grifo_viejo',
    'B|Los mercenarios del pretendiente|Alguien arma a hombres sin contrato.|mercenario,mercenario',
    'A|Eco bajo el castillo|Un retornado camina por las mazmorras reales.|campeon_negro',
    'S|La sombra sobre Valdor|Un dragón adulto exige tributo.|dragon_adulto',
    'SS|El rey que no descansa|En la cripta real alguien reclama el trono.|rey_caido',
  ]);
  tablon('Dunharrow', [
    'F|Alas en la despensa|Murciélagos en las bodegas del clan.|murcielago,murcielago',
    'E|Ladrones de mineral|Saquean las vagonetas.|kobold,kobold',
    'D|La veta embrujada|Algo defiende la plata.|kobold,kobold,kobold',
    'C|Piedra que camina|Un gólem bloquea la galería norte.|golem',
    'B|El centinela de hierro|Los antiguos dejaron guardias.|golem_hierro',
    'A|Fuego en la cumbre|Un dragón joven anida junto a las chimeneas.|dragon_joven',
    'S|La ciudadela sellada|Su guardián ha despertado.|senor_forja',
    'SS|El sueño de la montaña|Algo golpea desde bajo la tumba de Aldor.|rey_caido',
  ]);
  tablon('Sylvanna', [
    'F|Hachas en el bosque|Los leñadores no aceptan un no.|lenador',
    'E|Hilos entre los robles|Las tejedoras cierran los senderos.|arana_bosque,arana_bosque',
    'D|El ciervo de plata|Los druidas quieren que se lo ahuyente de los cazadores.|ciervo_plata',
    'C|El árbol que odia|Un treant ya no distingue amigos.|treant',
    'B|Pájaros que lloran|La bruja convierte doncellas en aves.|bruja',
    'A|Corazón podrido|Un guardián sagrado se ha corrompido.|guardian_bosque',
    'S|Escamas entre hojas|Un dragón quema la linde.|dragon_adulto',
    'SS|El hambre en la raíz|El Devorador asoma entre las raíces.|avatar',
  ]);
  tablon('Mirell', [
    'F|Carga mojada|Náufragos asaltan las barcazas.|naufrago',
    'E|Dientes en el canal|Un lagarto se come las redes.|cocodrilo',
    'D|Peaje en el río|Piratas de agua dulce.|ladron_rio,ladron_rio',
    'C|Plata bajo escolta|El banco paga bien y teme mejor.|mercenario,ladron_rio',
    'B|Muchas cabezas|La hidra del lago grande.|hidra',
    'A|El banquero sin rostro|Un djinn comprado en el este.|djinn',
    'S|La cría del abismo|Algo del mar remontó el río.|kraken_joven',
    'SS|La deuda final|Un pacto antiguo viene a cobrar.|avatar',
  ]);
  tablon('Varkhan', [
    'F|Perros de cuartel|Los mastines imperiales se soltaron.|perro,perro',
    'E|Reclutas borrachos|El capitán prefiere no ensuciarse.|recluta',
    'D|Desertores del emperador|Hay precio por sus cabezas.|desertor,recluta',
    'C|El verdugo fugitivo|Se llevó sus herramientas.|inquisidor',
    'B|Magia prohibida|Un hechicero de guerra rompió filas.|hechicero_guerra',
    'A|El campeón caído|Defiende solo un puente.|campeon_negro',
    'S|Los que no murieron|Campo de Sangre devuelve a sus muertos.|revenant',
    'SS|La corona de ceniza|El eco de un rey exige un ejército.|rey_caido',
  ]);
  tablon('Qazhar', [
    'F|Ratas del zoco|Del tamaño de un camello pequeño.|rata,rata',
    'E|Aguijones en el pozo|El agua está tomada.|escorpion',
    'D|Contrato cruzado|Un asesino busca a tu cliente.|asesino',
    'C|Mirada de piedra|El basilisco de las ruinas.|basilisco',
    'B|El gusano de la ruta|Se traga caravanas enteras.|gusano',
    'A|Tres deseos|El djinn no cumple ninguno.|djinn',
    'S|La Ciudad Tragada|Su señor ve las torres asomar.|faraon',
    'SS|La Reina bajo la arena|Lo que hundió la ciudad despierta.|avatar',
  ]);
  tablon('Kharos', [
    'F|Risas en la noche|Hienas junto a los potros.|hiena,hiena',
    'E|Cuatreros|Jinetes sin tribu.|jinete',
    'D|Cuchillos en la feria|Alguien paga por romper la tregua.|asesino,jinete',
    'C|La manada negra|Un alfa guía a las fieras.|alfa,lobo',
    'B|La bestia que pisa|El behemot va hacia el campamento.|behemot',
    'A|El jefe sin tribu|Reúne una horda.|khan_roto',
    'S|Fuego en la estepa|Un dragón caza caballos.|dragon_adulto',
    'SS|El último galope|Un rey antiguo cabalga otra vez.|rey_caido',
  ]);
  tablon('Caldris', [
    'F|Trampas robadas|Un cachorro de huargo y su apetito.|huargo_joven',
    'E|Lobos en el aserradero|Hambre de invierno.|lobo',
    'D|Aullido blanco|El lobo que caza cazadores.|lobo_hielo',
    'C|Túmulos abiertos|Los muertos tienen frío.|draugr',
    'B|La plaga vuelve|Un aldeano que ya no lo es.|yeti',
    'A|El paso cerrado|Un gigante se sentó en él.|gigante',
    'S|El wyrm del glaciar|Se oye crujir el hielo.|wyrm',
    'SS|El heraldo|Anuncia al Titán.|titan_menor',
  ]);
  tablon('Islas Libres', [
    'F|Polizones|No quieren bajar del barco.|naufrago,naufrago',
    'E|Pelea de muelle|Un recluta lejos de casa.|recluta',
    'D|Motín|Un bucanero con ideas.|bucanero',
    'C|El canto|Los marineros caminan hacia el agua.|sirena',
    'B|Anillos en la bahía|La serpiente marina.|serpiente',
    'A|El barco sin viento|Su capitán lleva un siglo muerto.|capitan_ahogado',
    'S|Tentáculos|La cría del kraken.|kraken_joven',
    'SS|La marea negra|El mar se ha vuelto hambre.|avatar',
  ]);
  D.misiones.forEach((m) => { if (!m.reino) m.reino = 'Aldenmar'; });

  // ───── Mazmorras: pisos encadenados; la última sala guarda un tesoro único ─────
  const mazmorra = (id, ciudadId, r, nombre, texto, salas, jefe, premio) => ({ id, ciudad: ciudadId, rango: r, nombre, texto, salas, jefe, premio });
  D.mazmorras = [
    mazmorra('alcantarillas', 'Aldenmar', 'E', 'Cisternas de la capital', 'El pozo se secó y se oyen ruidos abajo.', [['rata', 'rata'], ['raterillo'], ['perro', 'perro']], 'alfa', 'cuero'),
    mazmorra('ruinas_sylva', 'Torre del Búho', 'C', 'Archivo enraizado', 'Libros que muerden.', [['arana_bosque', 'arana_bosque'], ['treant'], ['esqueleto', 'esqueleto']], 'bruja', 'manto_runico'),
    mazmorra('bodega', 'Roca del Pirata', 'B', 'Pecio de la reina', 'Un cargamento que nadie puede reclamar.', [['bucanero', 'bucanero'], ['sirena'], ['capitan_ahogado']], 'serpiente', 'susurro'),
    mazmorra('tumulos', 'Paso del Lobo', 'B', 'Túmulos del primer invierno', 'Cada piso es más frío.', [['draugr'], ['lobo_hielo', 'lobo_hielo'], ['draugr', 'draugr']], 'yeti', 'daga4'),
    mazmorra('galerias', 'Pico de Hierro', 'A', 'Ciudadela enana sellada', 'Sellada hace siglos, y por algo.', [['kobold', 'kobold', 'kobold'], ['golem'], ['golem_hierro'], ['dragon_joven']], 'senor_forja', 'martillo_durn'),
    mazmorra('estepa', 'Campamento del Viento', 'A', 'Túmulo de los jinetes', 'Los caballos no se acercan.', [['jinete', 'jinete'], ['draugr', 'draugr'], ['behemot']], 'khan_roto', 'viento_ura'),
    mazmorra('claro', 'Claro del Alba', 'A', 'La raíz del mundo', 'El primer árbol aún respira.', [['treant', 'treant'], ['bruja'], ['hidra']], 'guardian_bosque', 'raiz_madre'),
    mazmorra('fortaleza', 'Fortaleza Negra', 'S', 'Arsenal imperial', 'El imperio guarda lo que no entiende.', [['inquisidor', 'inquisidor'], ['hechicero_guerra'], ['campeon_negro']], 'revenant', 'trueno_gnomo'),
    mazmorra('ciudad_tragada', 'Dunas Rojas', 'S', 'La Ciudad Tragada', 'Sus torres asoman con la tormenta.', [['escorpion', 'escorpion', 'escorpion'], ['basilisco', 'basilisco'], ['djinn']], 'faraon', 'manos_silencio'),
    mazmorra('tumba_aldor', 'Forja Alta', 'SS', 'La tumba de Aldor', 'El Rey Durmiente. O su espada.', [['senor_forja'], ['revenant'], ['wyrm'], ['titan_menor']], 'rey_caido', 'colmillo_aldor'),
  ];

  // ───── Jefes de mundo: fechas fijas del año de 120 días ─────
  const jefeMundo = (id, nombre, ciudadId, dia, extra) => {
    const f = D.fuerzaRango.SS;
    D.enemigos[id] = {
      nombre, rango: 'SS', region: D.reinosInfo[D.ciudades[ciudadId].reino].continente, debilidad: extra.debilidad, unico: true,
      pv: Math.round(f.pv * 9.5), dano: f.dano.map((x) => Math.round(x * 2)), armadura: f.armadura, agilidad: 20, xp: 8000,
      botin: [['trofeo_mundo', 100], ['corazon_bestia', 100]],
    };
    return { id, nombre, ciudad: ciudadId, dia, dura: 5 };
  };
  D.jefesMundo = [
    jefeMundo('jm_gusanos', 'El Rey de los Gusanos', 'Dunas Rojas', 18, { debilidad: 'El ruido' }),
    jefeMundo('jm_aranas', 'La Madre de las Arañas', 'Torre del Búho', 38, { debilidad: 'El fuego' }),
    jefeMundo('jm_reina', 'La Reina de las Arenas', 'Qazhar', 58, { debilidad: 'El agua' }),
    jefeMundo('jm_leviatan', 'El Leviatán', 'Puerto Libre', 78, { debilidad: 'El rayo' }),
    jefeMundo('jm_titan', 'El Titán de Hielo', 'Puerto Helado', 103, { debilidad: 'El fuego' }),
    jefeMundo('jm_dragon', 'El Último Dragón', 'Pico de Hierro', 117, { debilidad: 'Su nostalgia' }),
  ];

  // ───── Comercio: precio base y ciudades donde abunda (barato) o falta (caro) ─────
  D.mercancias = {
    grano: { nombre: 'Grano', base: 30, abunda: ['grano', 'comercio'], falta: ['pieles', 'armas', 'especias'] },
    sal: { nombre: 'Sal', base: 45, abunda: ['pesca', 'comercio'], falta: ['minerales', 'monturas', 'hierbas'] },
    ron: { nombre: 'Ron', base: 90, abunda: ['ron', 'contrabando'], falta: ['torneos', 'forja'] },
    pieles: { nombre: 'Fardo de pieles', base: 140, abunda: ['pieles', 'monturas'], falta: ['magia', 'especias', 'torneos'] },
    especias: { nombre: 'Especias', base: 260, abunda: ['especias'], falta: ['pieles', 'torneos', 'armaduras'] },
    seda_fina: { nombre: 'Seda fina', base: 420, abunda: ['especias', 'magia'], falta: ['armaduras', 'torneos', 'comercio'] },
    armas: { nombre: 'Lote de armas', base: 600, abunda: ['armas', 'forja'], falta: ['hierbas', 'pesca', 'grano'] },
    reliquias: { nombre: 'Reliquias', base: 1500, abunda: ['reliquias'], falta: ['magia', 'torneos', 'comercio'], soloMercader: true },
  };
})();
