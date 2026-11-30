// Fase de progresión: oficios, recolección, recetas, especializaciones y rango C.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;

  // ───── Objetos nuevos ─────
  const insumo = (nombre, rareza, precio) => ({ clase: 'material', nombre, rareza, precio });
  Object.assign(D.objetos, {
    pico: { clase: 'herramienta', nombre: 'Pico de minero', rareza: 'comun', precio: 90 },
    hoz: { clase: 'herramienta', nombre: 'Hoz de herborista', rareza: 'comun', precio: 60 },

    hierro: insumo('Mineral de hierro', 'tosca', 8),
    carbon: insumo('Carbón', 'tosca', 5),
    plata: insumo('Mineral de plata', 'comun', 26),
    cristal: insumo('Cristal de maná', 'rara', 160),
    lingote_hierro: insumo('Lingote de hierro', 'comun', 28),
    lingote_plata: insumo('Lingote de plata', 'fina', 80),
    hierba: insumo('Hierba curativa', 'tosca', 6),
    flor_luna: insumo('Flor de luna', 'comun', 18),
    raiz: insumo('Raíz de sangre', 'fina', 30),
    piedra_troll: insumo('Corazón de piedra', 'fina', 220),
    pluma: insumo('Pluma de grifo', 'fina', 260),
    corona_troll: insumo('Corona del Rey Troll', 'rara', 1800),

    pocion_mayor: { clase: 'consumible', nombre: 'Poción de vida mayor', rareza: 'fina', cura: 0.8, precio: 140 },
    elixir_fuerza: { clase: 'consumible', nombre: 'Elixir de fuerza', rareza: 'fina', precio: 150, efecto: { stats: { fuerza: 4 }, combates: 3 } },
    elixir_agilidad: { clase: 'consumible', nombre: 'Elixir de agilidad', rareza: 'fina', precio: 150, efecto: { stats: { agilidad: 4 }, combates: 3 } },
    elixir_mente: { clase: 'consumible', nombre: 'Elixir de la mente', rareza: 'fina', precio: 150, efecto: { stats: { inteligencia: 4 }, combates: 3 } },
    veneno_filo: { clase: 'consumible', nombre: 'Veneno para armas', rareza: 'fina', precio: 130, efecto: { veneno: 60, combates: 3 } },
    elixir_vigilia: { clase: 'consumible', nombre: 'Elixir de la vigilia', rareza: 'rara', precio: 600, efecto: { stats: { fuerza: 4, agilidad: 4, inteligencia: 4, suerte: 4 }, combates: 5 } },

    placas: { clase: 'armadura', nombre: 'Placas de plata estelar', rareza: 'rara', armadura: 22, precio: 4200, solo: ['guerrero', 'clerigo'], soloTaller: true },
    brigantina: { clase: 'armadura', nombre: 'Brigantina estelar', rareza: 'rara', armadura: 15, mana: 12, precio: 3800, soloTaller: true },
  });

  const estelares = {
    espada: 'Espada de plata estelar', baston: 'Bastón estelar', daga: 'Daga estelar', maza: 'Maza estelar',
    arco: 'Arco estelar', ballesta: 'Ballesta estelar', guanteletes: 'Guanteletes estelares',
  };
  Object.entries(estelares).forEach(([tipo, nombre]) => {
    const fina = D.objetos[`${tipo}2`];
    D.objetos[`${tipo}3`] = {
      ...fina, nombre, rareza: 'rara', precio: 4500, durabilidad: 130, soloTaller: true,
      dano: fina.dano.map((x) => Math.round(x * 1.4)),
    };
  });

  // ───── Oficios practicables en esta fase ─────
  D.oficiosActivos = ['Minero', 'Herrero', 'Herborista', 'Alquimista'];
  D.nivelesOficio = [
    { nombre: 'Aprendiz', xp: 0 }, { nombre: 'Oficial', xp: 60 }, { nombre: 'Experto', xp: 200 },
    { nombre: 'Maestro', xp: 500 }, { nombre: 'Gran Maestro', xp: 1100 },
  ];

  // botin: [objeto, mínimo, máximo, probabilidad %, solo de noche]
  D.nodos = [
    { id: 'cantera', oficio: 'Minero', herramienta: 'pico', nivel: 0, nombre: 'Cantera de la muralla', texto: 'Piedra vieja y vetas pobres. Nadie te molesta.', xp: 8,
      botin: [['hierro', 2, 3, 100], ['carbon', 1, 2, 100]], emboscada: 0, enemigos: [], peligro: 1 },
    { id: 'minas', oficio: 'Minero', herramienta: 'pico', nivel: 1, nombre: 'Minas abandonadas', texto: 'Los túneles crujen. Algo anida dentro.', xp: 14,
      botin: [['hierro', 3, 4, 100], ['carbon', 1, 3, 100], ['plata', 1, 2, 70]], emboscada: 25, enemigos: [['arana'], ['esqueleto']], peligro: 1.4 },
    { id: 'galeria', oficio: 'Minero', herramienta: 'pico', nivel: 2, nombre: 'Galería profunda', texto: 'Bajo la ciudad. De noche los cristales brillan.', xp: 24,
      botin: [['plata', 2, 3, 100], ['hierro', 2, 3, 100], ['cristal', 1, 1, 15], ['cristal', 1, 2, 60, true]], emboscada: 40, enemigos: [['golem'], ['esqueleto', 'esqueleto']], peligro: 1.5 },
    { id: 'prados', oficio: 'Herborista', herramienta: 'hoz', nivel: 0, nombre: 'Prados del río', texto: 'Hierbas comunes a la vista de la guardia.', xp: 8,
      botin: [['hierba', 2, 4, 100]], emboscada: 0, enemigos: [], peligro: 1 },
    { id: 'linde', oficio: 'Herborista', herramienta: 'hoz', nivel: 1, nombre: 'Linde del bosque', texto: 'La flor de luna solo se abre de noche.', xp: 14,
      botin: [['hierba', 2, 4, 100], ['flor_luna', 1, 1, 30], ['flor_luna', 2, 3, 100, true]], emboscada: 25, enemigos: [['lobo'], ['arana']], peligro: 1.4 },
    { id: 'canada', oficio: 'Herborista', herramienta: 'hoz', nivel: 2, nombre: 'Cañada sombría', texto: 'La raíz de sangre crece donde algo murió.', xp: 24,
      botin: [['raiz', 1, 3, 100], ['flor_luna', 1, 2, 60], ['cristal', 1, 1, 10, true]], emboscada: 40, enemigos: [['oso'], ['lobo', 'lobo']], peligro: 1.5 },
  ];

  // ───── Recetas ─────
  const R = (id, oficio, nivel, da, pide, xp, extra = {}) => ({ id, oficio, nivel, da, cantidad: 1, pide, xp, ...extra });
  const encargo = (texto, pide) => ({ encargo: { texto, pide } });
  D.recetas = [
    R('lingote_hierro', 'Herrero', 0, 'lingote_hierro', { hierro: 2, carbon: 1 }, 10),
    R('lingote_plata', 'Herrero', 1, 'lingote_plata', { plata: 2, carbon: 1 }, 18),
    R('coraza', 'Herrero', 1, 'cuero', { piel: 3, lingote_hierro: 1 }, 30),
    R('malla', 'Herrero', 2, 'malla', { lingote_hierro: 8, carbon: 3 }, 70),
    R('placas', 'Herrero', 3, 'placas', { lingote_plata: 8, lingote_hierro: 6, cristal: 1 }, 140,
      encargo('El maestro quiere ver que dominas la plata antes de enseñarte las placas.', { lingote_plata: 6 })),
    R('brigantina', 'Herrero', 3, 'brigantina', { lingote_plata: 6, piel: 6, cristal: 1 }, 130,
      encargo('Para trabajar placas sobre cuero necesita pieles de calidad.', { piel: 10 })),

    R('pocion', 'Alquimista', 0, 'pocion', { hierba: 2 }, 9),
    R('eter', 'Alquimista', 1, 'eter', { flor_luna: 1, hierba: 2 }, 16),
    R('veneno', 'Alquimista', 1, 'veneno_filo', { seda: 1, flor_luna: 1 }, 24),
    R('elixir_fuerza', 'Alquimista', 2, 'elixir_fuerza', { raiz: 1, colmillo: 1 }, 40),
    R('elixir_agilidad', 'Alquimista', 2, 'elixir_agilidad', { raiz: 1, piel: 1 }, 40),
    R('elixir_mente', 'Alquimista', 2, 'elixir_mente', { raiz: 1, flor_luna: 2 }, 40),
    R('pocion_mayor', 'Alquimista', 3, 'pocion_mayor', { raiz: 2, hierba: 4 }, 60,
      encargo('La boticaria cambia su fórmula por raíces frescas.', { raiz: 6 })),
    R('vigilia', 'Alquimista', 4, 'elixir_vigilia', { raiz: 4, flor_luna: 4, cristal: 1 }, 120,
      encargo('El último secreto del gremio cuesta cristales.', { cristal: 3 })),
  ];

  Object.keys(estelares).forEach((tipo) => {
    D.recetas.push(
      R(`${tipo}1`, 'Herrero', 0, `${tipo}1`, { lingote_hierro: 3, carbon: 1 }, 25, { arma: true }),
      R(`${tipo}2`, 'Herrero', 2, `${tipo}2`, { lingote_hierro: 5, lingote_plata: 2 }, 65, { arma: true }),
      R(`${tipo}3`, 'Herrero', 3, `${tipo}3`, { lingote_plata: 6, lingote_hierro: 3, cristal: 2 }, 150,
        { arma: true, ...encargo('Solo quien entrega buena plata aprende el temple estelar.', { lingote_plata: 8 }) }),
      // Obra maestra: lleva el nombre que tú le pongas (§14).
      R(`maestra_${tipo}`, 'Herrero', 4, `${tipo}3`, { lingote_plata: 12, cristal: 4, piedra_troll: 1 }, 250,
        { arma: true, maestra: true, ...encargo('La obra maestra se enseña una vez, a cambio de un corazón de piedra.', { piedra_troll: 1, cristal: 2 }) }),
    );
  });

  // ───── Rango C ─────
  Object.assign(D.enemigos, {
    golem: { nombre: 'Gólem de piedra', pv: 230, dano: [14, 22], armadura: 22, agilidad: 2, xp: 130, botin: [['piedra_troll', 25], ['plata', 60]] },
    troll: { nombre: 'Troll de puente', pv: 340, dano: [22, 32], armadura: 12, agilidad: 4, xp: 190, botin: [['piedra_troll', 60]] },
    grifo: { nombre: 'Grifo', pv: 280, dano: [24, 34], armadura: 11, agilidad: 14, xp: 210, botin: [['pluma', 80]] },
    alfa: { nombre: 'Huargo alfa', pv: 200, dano: [18, 28], armadura: 8, agilidad: 11, xp: 120, botin: [['piel', 100]] },
    capitan: { nombre: 'Capitán desertor', pv: 260, dano: [20, 30], armadura: 18, agilidad: 7, xp: 160, arquetipo: 'guerrero', botin: [['insignia', 100]] },
    reytroll: { nombre: 'El Rey Troll', pv: 700, dano: [30, 46], armadura: 20, agilidad: 5, xp: 900, unico: true, botin: [['corona_troll', 100], ['piedra_troll', 100]] },
  });
  D.misiones.push(
    { id: 'manada', rango: 'C', nombre: 'La manada del alfa', texto: 'Los huargos ya cazan en formación. Alguien manda.', enemigos: ['alfa', 'lobo', 'lobo'], tiempo: 2, paga: 900, xp: 220, rep: 45 },
    { id: 'peaje', rango: 'C', nombre: 'El peaje del troll', texto: 'Nadie cruza el viejo puente sin pagar en carne.', enemigos: ['troll'], tiempo: 2, paga: 1100, xp: 240, rep: 50 },
    { id: 'colosos', rango: 'C', nombre: 'Colosos en la cantera', texto: 'Dos estatuas de la época de Aldor han echado a andar.', enemigos: ['golem', 'golem'], tiempo: 2, paga: 1200, xp: 260, rep: 52 },
    { id: 'nido', rango: 'C', nombre: 'El nido del risco', texto: 'Un grifo se lleva potros de las cuadras reales.', enemigos: ['grifo'], tiempo: 2, paga: 1300, xp: 270, rep: 55 },
    { id: 'compania', rango: 'C', nombre: 'La compañía perdida', texto: 'Un capitán y su mago a sueldo viven del saqueo.', enemigos: ['capitan', 'renegado'], tiempo: 2, paga: 1600, xp: 320, rep: 65 },
    { id: 'reytroll', rango: 'C', nombre: 'El Rey Troll', texto: 'Bajo la colina se ha coronado el más viejo de los trolls. Solo hay uno.', enemigos: ['reytroll'], tiempo: 2, paga: 9000, xp: 900, rep: 200, unica: 'reytroll' },
  );
  D.rangos.push({ id: 'B', rep: 1500, peligro: 1.7 });

  // ───── Especializaciones (§5) ─────
  // Provisional: una rama al 10, otra al 25 y maestría al 40 sobre una de las dos.
  D.etapas = [
    { nivel: 10, rep: 150, maestro: 'maestro1', nombre: 'Primera rama' },
    { nivel: 25, rep: 600, maestro: 'maestro2', nombre: 'Segunda rama' },
    { nivel: 40, rep: 1500, maestro: 'maestro3', nombre: 'Maestría' },
  ];
  Object.assign(D.enemigos, {
    maestro1: { nombre: 'Maestro de la prueba', pv: 890, dano: [34, 51], armadura: 12, agilidad: 8, xp: 0, botin: [] },
    maestro2: { nombre: 'Gran maestro', pv: 2910, dano: [85, 122], armadura: 20, agilidad: 14, xp: 0, botin: [] },
    maestro3: { nombre: 'Leyenda viva', pv: 8970, dano: [198, 286], armadura: 28, agilidad: 20, xp: 0, botin: [] },
  });

  const golpe = (id, nombre, mana, mult, extra = {}) => ({ id, nombre, mana, tipo: 'golpe', mult, ...extra });
  const magia = (id, nombre, mana, mult, extra = {}) => ({ id, nombre, mana, tipo: 'magia', mult, ...extra });
  const rama = (id, nombre, texto, bono, habilidad) => ({ id, nombre, texto, bono, habilidad });

  D.ramas = {
    guerrero: [
      rama('caballero', 'Caballero', 'Acero, juramento y aguante.', { armadura: 6, pv: 0.1 }, golpe('carga', 'Carga de Caballería', 7, 2.1, { aturde: 45 })),
      rama('berserker', 'Berserker', 'La furia pega más fuerte.', { dano: 0.2, critico: 5 }, golpe('torbellino', 'Torbellino Furioso', 8, 1.5, { area: true })),
      rama('armas', 'Maestro de armas', 'Cada golpe está calculado.', { dano: 0.1, agilidad: 3, critico: 8 }, golpe('estocada', 'Estocada Perfecta', 6, 2.3, { infalible: true })),
    ],
    mago: [
      rama('elementalista', 'Elementalista', 'Fuego, hielo y rayo.', { magia: 0.2 }, magia('cataclismo', 'Cadena de Rayos', 13, 2.0, { area: true })),
      rama('nigromante', 'Nigromante', 'La muerte también sirve.', { pv: 0.15, magia: 0.08 }, magia('drenar', 'Drenar Vida', 9, 2.2, { drena: 0.5 })),
      rama('ilusionista', 'Ilusionista', 'Lo que no ven no lo golpean.', { agilidad: 6, magia: 0.08 }, magia('pesadilla', 'Pesadilla', 9, 1.9, { aturde: 70 })),
    ],
    picaro: [
      rama('asesino', 'Asesino', 'Un golpe, el último.', { critico: 14, dano: 0.1 }, golpe('degollar', 'Golpe Mortal', 8, 2.4, { critico: 30 })),
      rama('explorador', 'Explorador', 'Conoce cada sendero.', { agilidad: 5, botin: 15, recoleccion: 1 }, golpe('abanico', 'Abanico de Dagas', 7, 1.2, { area: true })),
      rama('bardo', 'Bardo', 'Una lengua afilada abre puertas.', { paga: 0.2, mana: 0.2 }, { id: 'balada', nombre: 'Balada del Valor', mana: 8, tipo: 'cura', mult: 1.2, usos: 2 }),
    ],
    clerigo: [
      rama('paladin', 'Paladín', 'La fe con armadura.', { armadura: 6, dano: 0.15 }, golpe('juicio', 'Juicio del Paladín', 8, 2.1, { contraNoMuerto: 1.5 })),
      rama('sacerdote', 'Sacerdote', 'Las manos que sanan.', { cura: 0.35, mana: 0.2 }, { id: 'plegaria', nombre: 'Plegaria Mayor', mana: 12, tipo: 'cura', mult: 1.8, usos: 2 }),
      rama('inquisidor', 'Inquisidor', 'Nadie escapa al fuego sagrado.', { magia: 0.2 }, magia('hoguera', 'Hoguera Purificadora', 11, 1.7, { area: true, contraNoMuerto: 1.5 })),
    ],
    cazador: [
      rama('arquero', 'Arquero', 'La distancia es un arma.', { dano: 0.18, critico: 6 }, golpe('perforante', 'Flecha Perforante', 7, 2.4, { infalible: true })),
      rama('domador', 'Domador de bestias', 'Nunca caza solo.', { pv: 0.08, companero: { nombre: 'Lobo domado', factor: 1 } }, golpe('acoso', 'Acoso Coordinado', 6, 2.0)),
      rama('rastreador', 'Rastreador', 'Ve lo que otros pisan.', { agilidad: 4, botin: 20, recoleccion: 1 }, golpe('trampa', 'Trampa de Hierro', 7, 1.5, { aturde: 80 })),
    ],
    alquimista: [
      rama('runico', 'Herrero rúnico', 'Runas sobre el acero.', { armadura: 6, dano: 0.15, magia: 0.1 }, magia('runa', 'Runa Explosiva', 10, 2.4)),
      rama('ingeniero', 'Ingeniero', 'Engranajes que pelean por ti.', { magia: 0.08, companero: { nombre: 'Autómata', factor: 1.1 } }, magia('bomba', 'Bomba de Metralla', 10, 1.6, { area: true })),
      rama('boticario', 'Boticario', 'Remedios y venenos.', { cura: 0.3, pv: 0.1, recoleccion: 1 }, { id: 'tonico', nombre: 'Tónico Reforzado', mana: 9, tipo: 'cura', mult: 1.5, usos: 2 }),
    ],
    monje: [
      rama('puno', 'Puño sagrado', 'Los nudillos como mazas.', { dano: 0.2, critico: 5 }, golpe('cien', 'Cien Puños', 8, 2.3)),
      rama('guardian', 'Guardián del templo', 'Una montaña que respira.', { armadura: 8, pv: 0.15, dano: 0.18 }, { id: 'postura', nombre: 'Postura de la Montaña', mana: 6, tipo: 'guardia', turnos: 4, usos: 2 }),
      rama('exorcista', 'Exorcista', 'Contra lo que no debería andar.', { magia: 0.15, dano: 0.18 }, golpe('sello_luz', 'Sello de Luz', 8, 2.2, { contraNoMuerto: 1.8, aturde: 35 })),
    ],
    invocador: [
      rama('pactante', 'Pactante demoníaco', 'Todo pacto cobra.', { magia: 0.2 }, magia('pacto', 'Garra del Pacto', 10, 2.5, { drena: 0.3 })),
      rama('llamador', 'Llamador de espíritus', 'Los muertos responden.', { mana: 0.2, cura: 0.25, companero: { nombre: 'Ancestro guardián', factor: 0.9 } }, { id: 'coro', nombre: 'Coro Ancestral', mana: 9, tipo: 'cura', mult: 1.4, usos: 2 }),
      rama('senor', 'Señor de las bestias', 'La jauría obedece.', { pv: 0.1, companero: { nombre: 'Bestia vinculada', factor: 1.35 } }, magia('estampida', 'Estampida', 10, 1.6, { area: true })),
    ],
  };
})();
