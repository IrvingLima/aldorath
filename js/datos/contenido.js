// Contenido de Aldenmar: objetos, enemigos, misiones y trabajos.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  A.datos = A.datos || {};

  // Armas: tres calidades por tipo. [gastada, común, buena forja]
  const familias = {
    espada: { nombres: ['Espada mellada', 'Espada de hierro', 'Espada de acero de Aldenmar'], vel: 1.0, factor: 1.0 },
    baston: { nombres: ['Bastón astillado', 'Bastón de fresno', 'Bastón con cristal'], vel: 1.0, factor: 0.7 },
    daga: { nombres: ['Daga oxidada', 'Daga de hierro', 'Daga de doble filo'], vel: 1.35, factor: 0.78 },
    maza: { nombres: ['Garrote viejo', 'Maza de hierro', 'Maza consagrada'], vel: 0.9, factor: 1.08 },
    arco: { nombres: ['Arco remendado', 'Arco de tejo', 'Arco largo de guardia'], vel: 1.05, factor: 0.95 },
    ballesta: { nombres: ['Ballesta torcida', 'Ballesta ligera', 'Ballesta de resorte'], vel: 0.95, factor: 0.95 },
    guanteletes: { nombres: ['Vendas raídas', 'Guanteletes de cuero', 'Guanteletes herrados'], vel: 1.25, factor: 0.82 },
  };
  const calidades = [
    { dano: [5, 8], durabilidad: 40, precio: 80, rareza: 'tosca' },
    { dano: [9, 14], durabilidad: 60, precio: 600, rareza: 'comun' },
    { dano: [15, 22], durabilidad: 90, precio: 1900, rareza: 'fina' },
  ];

  A.datos.objetos = {};
  Object.entries(familias).forEach(([tipo, f]) => {
    calidades.forEach((c, i) => {
      A.datos.objetos[`${tipo}${i}`] = {
        clase: 'arma', tipo, nombre: f.nombres[i], rareza: c.rareza, velocidad: f.vel,
        dano: [Math.round(c.dano[0] * f.factor), Math.round(c.dano[1] * f.factor)],
        durabilidad: c.durabilidad, precio: c.precio,
      };
    });
  });

  Object.assign(A.datos.objetos, {
    ropa: { clase: 'armadura', nombre: 'Ropa de viaje', rareza: 'tosca', armadura: 2, precio: 30 },
    cuero: { clase: 'armadura', nombre: 'Coraza de cuero', rareza: 'comun', armadura: 7, precio: 450 },
    tunica: { clase: 'armadura', nombre: 'Túnica rúnica', rareza: 'comun', armadura: 4, mana: 14, precio: 520, solo: ['mago', 'invocador', 'clerigo', 'alquimista'] },
    malla: { clase: 'armadura', nombre: 'Cota de malla', rareza: 'fina', armadura: 14, precio: 1600, solo: ['guerrero', 'clerigo'] },

    pocion: { clase: 'consumible', nombre: 'Poción de vida', rareza: 'comun', cura: 0.45, precio: 40 },
    eter: { clase: 'consumible', nombre: 'Poción de maná', rareza: 'comun', mana: 0.5, precio: 55 },

    cola: { clase: 'material', nombre: 'Cola de rata', rareza: 'tosca', precio: 4 },
    piel: { clase: 'material', nombre: 'Piel de lobo', rareza: 'comun', precio: 22 },
    colmillo: { clase: 'material', nombre: 'Colmillo de jabalí', rareza: 'comun', precio: 28 },
    seda: { clase: 'material', nombre: 'Seda de araña', rareza: 'comun', precio: 30 },
    hueso: { clase: 'material', nombre: 'Hueso antiguo', rareza: 'comun', precio: 18 },
    insignia: { clase: 'material', nombre: 'Insignia robada', rareza: 'fina', precio: 55 },
    marfil: { clase: 'material', nombre: 'Colmillo de Colmillo Roto', rareza: 'fina', precio: 400 },
    sello: { clase: 'material', nombre: 'Sello de la cripta', rareza: 'fina', precio: 700 },
  });

  // arquetipo activa el triángulo de contadores del §6: guerrero > pícaro > mago > guerrero.
  A.datos.enemigos = {
    rata: { nombre: 'Rata gigante', pv: 30, dano: [3, 6], armadura: 0, agilidad: 3, xp: 12, botin: [['cola', 60]] },
    perro: { nombre: 'Perro salvaje', pv: 42, dano: [4, 8], armadura: 1, agilidad: 5, xp: 16, botin: [['piel', 20]] },
    raterillo: { nombre: 'Raterillo', pv: 45, dano: [5, 8], armadura: 2, agilidad: 6, xp: 18, arquetipo: 'picaro', botin: [['insignia', 8]] },
    lobo: { nombre: 'Lobo huargo', pv: 70, dano: [7, 12], armadura: 3, agilidad: 8, xp: 32, botin: [['piel', 60]] },
    jabali: { nombre: 'Jabalí gigante', pv: 105, dano: [9, 15], armadura: 7, agilidad: 3, xp: 40, botin: [['colmillo', 60]] },
    bandido: { nombre: 'Bandido del camino', pv: 75, dano: [8, 13], armadura: 5, agilidad: 7, xp: 34, arquetipo: 'picaro', botin: [['insignia', 25]] },
    desertor: { nombre: 'Desertor', pv: 100, dano: [10, 15], armadura: 11, agilidad: 4, xp: 44, arquetipo: 'guerrero', botin: [['insignia', 35]] },
    renegado: { nombre: 'Hechicero renegado', pv: 70, dano: [13, 21], armadura: 2, agilidad: 5, xp: 50, arquetipo: 'mago', botin: [['insignia', 40]] },
    arana: { nombre: 'Araña gigante', pv: 85, dano: [8, 13], armadura: 4, agilidad: 9, veneno: 30, xp: 40, botin: [['seda', 55]] },
    esqueleto: { nombre: 'Soldado de Aldor sin descanso', pv: 90, dano: [9, 14], armadura: 8, agilidad: 3, noMuerto: true, xp: 42, botin: [['hueso', 70]] },
    oso: { nombre: 'Oso pardo gigante', pv: 190, dano: [15, 24], armadura: 9, agilidad: 4, xp: 100, botin: [['piel', 100], ['colmillo', 50]] },

    colmilloroto: { nombre: 'Colmillo Roto', pv: 220, dano: [12, 20], armadura: 9, agilidad: 5, xp: 180, unico: true, botin: [['marfil', 100]] },
    mordek: { nombre: 'Mordek el Desollador', pv: 300, dano: [17, 26], armadura: 12, agilidad: 10, xp: 380, arquetipo: 'picaro', unico: true, botin: [['insignia', 100]] },
    guardian: { nombre: 'El Guardián de la Cripta', pv: 420, dano: [19, 29], armadura: 17, agilidad: 4, noMuerto: true, xp: 480, unico: true, botin: [['sello', 100]] },
  };

  // tiempo = tramos del día que consume (mañana, tarde, noche).
  A.datos.misiones = [
    { id: 'ratas', rango: 'F', nombre: 'Ratas en el granero', texto: 'El molinero jura que las ratas ya son más grandes que su gato. Mucho más grandes.', enemigos: ['rata', 'rata'], tiempo: 1, paga: 55, xp: 20, rep: 8 },
    { id: 'paquete', rango: 'F', nombre: 'Paquete para la puerta sur', texto: 'Entrega un fardo sellado antes de que cierre la puerta. Sin preguntas.', enemigos: [], tiempo: 1, paga: 30, xp: 12, rep: 4 },
    { id: 'jauria', rango: 'F', nombre: 'La jauría del vertedero', texto: 'Perros sin dueño atacan a los traperos al anochecer.', enemigos: ['perro', 'perro'], tiempo: 1, paga: 75, xp: 28, rep: 10 },
    { id: 'rateros', rango: 'F', nombre: 'Manos largas en el mercado', texto: 'Los comerciantes pagan por que cierto raterillo deje de volver.', enemigos: ['raterillo'], tiempo: 1, paga: 70, xp: 24, rep: 10 },
    { id: 'lobo', rango: 'E', nombre: 'El lobo de los pastos', texto: 'Un huargo solitario ha descubierto que las ovejas no se defienden.', enemigos: ['lobo'], tiempo: 1, paga: 140, xp: 45, rep: 14 },
    { id: 'escolta', rango: 'E', nombre: 'Escolta a Puente Viejo', texto: 'Una carreta de sal, un carretero nervioso y un camino con mala fama.', enemigos: ['bandido', 'raterillo'], tiempo: 2, paga: 240, xp: 65, rep: 20 },
    { id: 'huerto', rango: 'E', nombre: 'Algo arrasa los huertos', texto: 'Las huellas son del tamaño de un plato.', enemigos: ['jabali'], tiempo: 1, paga: 170, xp: 50, rep: 15 },
    { id: 'colmilloroto', rango: 'E', nombre: 'Colmillo Roto', texto: 'El viejo jabalí de Puente Viejo. Tres cazadores no volvieron. Solo hay uno como él.', enemigos: ['colmilloroto'], tiempo: 2, paga: 700, xp: 160, rep: 60, unica: 'colmilloroto' },
    { id: 'telas', rango: 'D', nombre: 'Telarañas en la leñera', texto: 'Los leñadores no se acercan al bosque desde hace una semana.', enemigos: ['arana', 'arana'], tiempo: 2, paga: 360, xp: 90, rep: 24 },
    { id: 'ruinas', rango: 'D', nombre: 'Ruido en las ruinas', texto: 'De noche se oye marchar a un ejército que murió hace siglos.', enemigos: ['esqueleto', 'esqueleto'], tiempo: 1, paga: 400, xp: 100, rep: 26, soloNoche: true },
    { id: 'desertores', rango: 'D', nombre: 'Los desertores del vado', texto: 'Cobran peaje con la espada del rey que abandonaron.', enemigos: ['desertor', 'bandido'], tiempo: 2, paga: 420, xp: 105, rep: 28 },
    { id: 'renegado', rango: 'D', nombre: 'El mago sin gremio', texto: 'Quema graneros para probar fórmulas.', enemigos: ['renegado'], tiempo: 1, paga: 300, xp: 80, rep: 22 },
    { id: 'oso', rango: 'D', nombre: 'La osa de la cañada', texto: 'Una bestia enorme ha tomado el paso de los pastores.', enemigos: ['oso'], tiempo: 2, paga: 480, xp: 110, rep: 30 },
    { id: 'mordek', rango: 'D', nombre: 'La cabeza de Mordek', texto: 'El jefe de los bandidos del camino. La corona ofrece una fortuna.', enemigos: ['mordek', 'bandido'], tiempo: 2, paga: 2200, xp: 300, rep: 90, unica: 'mordek' },
    { id: 'cripta', rango: 'D', nombre: 'La cripta bajo la capilla', texto: 'Una puerta de la época de Aldor se ha abierto. Algo vigila al otro lado.', enemigos: ['guardian'], tiempo: 2, paga: 3000, xp: 380, rep: 110, unica: 'guardian' },
  ];

  A.datos.rangos = [
    { id: 'F', rep: 0, peligro: 1.15 }, { id: 'E', rep: 70, peligro: 1.5 },
    { id: 'D', rep: 240, peligro: 1.5 }, { id: 'C', rep: 600, peligro: 1.6 },
  ];

  // Trabajos: dinero sin pelear. stat mejora la paga.
  A.datos.trabajos = [
    { id: 'guardia', nombre: 'Turno de guardia', texto: 'Vigilar la muralla.', stat: 'resistencia', paga: 28, xp: 6 },
    { id: 'taberna', nombre: 'Servir en la taberna', texto: 'Jarras, propinas y rumores.', stat: 'carisma', paga: 24, xp: 5 },
    { id: 'forja', nombre: 'Ayudar en la forja', texto: 'Fuelle, carbón y quemaduras.', stat: 'fuerza', paga: 26, xp: 5 },
  ];
})();
