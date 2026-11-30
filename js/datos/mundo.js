// Datos del mundo: razas, clases, orígenes, oficios y ciudades.
// Los números son iniciales (ver §28 del documento de diseño) y se ajustan probando.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  A.datos = A.datos || {};

  A.datos.stats = [
    ['fuerza', 'Fuerza', 'Daño con armas pesadas'],
    ['agilidad', 'Agilidad', 'Esquiva, iniciativa, dagas y arcos'],
    ['inteligencia', 'Inteligencia', 'Poder de la magia y maná'],
    ['resistencia', 'Resistencia', 'Puntos de vida'],
    ['carisma', 'Carisma', 'Mejor paga y mejores precios'],
    ['suerte', 'Suerte', 'Críticos y botín'],
  ];

  // xp, paga y precio son multiplicadores. enemigoPV endurece las bestias que enfrentas.
  A.datos.razas = {
    humano: {
      nombre: 'Humano', mods: { carisma: 1, suerte: 1 }, xp: 1, paga: 1.05, precio: 1,
      ventaja: 'Equilibrado, aprende oficios más rápido y cae bien en todos lados.', coste: 'Sin especialización.',
    },
    elfo: {
      nombre: 'Elfo', mods: { inteligencia: 2, agilidad: 1 }, xp: 0.85, paga: 1, precio: 1,
      ventaja: 'Más magia y precisión; vive siglos.', coste: 'Sube de nivel más lento.',
    },
    enano: {
      nombre: 'Enano', mods: { resistencia: 3, fuerza: 1, agilidad: -1, inteligencia: -1 }, xp: 1, paga: 1, precio: 1,
      ventaja: 'Más resistencia; nacido para la forja y la mina.', coste: 'Menos agilidad y magia.',
    },
    bestia: {
      nombre: 'Hombre bestia', mods: { fuerza: 2, agilidad: 2, carisma: -1 }, xp: 1, paga: 1, precio: 1.1, iniciativa: 4,
      ventaja: 'Fuerza, agilidad y sentidos que le dan la iniciativa.', coste: 'Desconfianza en las ciudades humanas.',
    },
    demonio: {
      nombre: 'Demonio', mods: { inteligencia: 3, carisma: -1 }, xp: 1, paga: 0.9, precio: 1.15, magia: 1.1,
      ventaja: 'Magia oscura potente.', coste: 'Mala reputación en reinos humanos.',
    },
    draconiano: {
      nombre: 'Draconiano', mods: { fuerza: 3, resistencia: 3 }, xp: 1, paga: 1, precio: 1.25, enemigoPV: 1.15,
      ventaja: 'Sangre de dragón: muy fuerte y resistente.', coste: 'Todo cuesta más y las misiones son más duras.',
    },
    goblin: {
      nombre: 'Goblin', mods: { fuerza: -1, resistencia: -1, agilidad: 1 }, xp: 1.3, paga: 0.95, precio: 1,
      ventaja: 'Sube de nivel más rápido que nadie.', coste: 'Empieza débil y todos lo subestiman.',
    },
  };

  // arma: tipo que puede empuñar. statArma: stat que escala sus golpes.
  A.datos.clases = {
    guerrero: {
      nombre: 'Guerrero', ramas: ['Caballero', 'Berserker', 'Maestro de armas'],
      arma: 'espada', statArma: 'fuerza', mods: { fuerza: 3, resistencia: 2 }, pv: 35, mana: 12, manaNivel: 2, armadura: 3,
      habilidades: [
        { id: 'poderoso', nombre: 'Golpe Poderoso', mana: 4, tipo: 'golpe', mult: 2.0 },
        { id: 'guardia', nombre: 'Guardia de Hierro', mana: 3, tipo: 'guardia', turnos: 3 },
      ],
    },
    mago: {
      nombre: 'Mago', ramas: ['Elementalista', 'Nigromante', 'Ilusionista'],
      arma: 'baston', statArma: 'inteligencia', mods: { inteligencia: 4, suerte: 1 }, pv: 18, mana: 32, manaNivel: 4, armadura: 3, magico: true,
      habilidades: [
        { id: 'tormenta', nombre: 'Tormenta de Brasas', mana: 12, tipo: 'magia', mult: 1.5, area: true, casteo: true },
        { id: 'dardo', nombre: 'Dardo de Fuego', mana: 5, tipo: 'magia', mult: 2.4 },
      ],
    },
    picaro: {
      nombre: 'Pícaro', ramas: ['Asesino', 'Explorador', 'Bardo'],
      arma: 'daga', statArma: 'agilidad', mods: { agilidad: 4, suerte: 1 }, pv: 12, mana: 14, manaNivel: 2,
      habilidades: [
        { id: 'veneno', nombre: 'Hoja Envenenada', mana: 4, tipo: 'veneno', mult: 1.0, turnos: 3 },
        { id: 'trapera', nombre: 'Puñalada Trapera', mana: 4, tipo: 'golpe', mult: 1.5, critico: 40 },
      ],
    },
    clerigo: {
      nombre: 'Clérigo', ramas: ['Paladín', 'Sacerdote', 'Inquisidor'],
      arma: 'maza', statArma: 'inteligencia', mods: { inteligencia: 3, resistencia: 2 }, pv: 24, mana: 30, manaNivel: 4, armadura: 4,
      habilidades: [
        { id: 'sanar', nombre: 'Luz Sanadora', mana: 7, tipo: 'cura', mult: 1.1, usos: 3 },
        { id: 'castigo', nombre: 'Castigo Sagrado', mana: 5, tipo: 'magia', mult: 2.0, contraNoMuerto: 1.6 },
      ],
    },
    cazador: {
      nombre: 'Cazador', ramas: ['Arquero', 'Domador de bestias', 'Rastreador'],
      arma: 'arco', statArma: 'agilidad', mods: { agilidad: 3, resistencia: 1, suerte: 1 }, pv: 20, mana: 18, manaNivel: 2, armadura: 2,
      habilidades: [
        { id: 'lluvia', nombre: 'Lluvia de Flechas', mana: 7, tipo: 'golpe', mult: 0.9, area: true },
        { id: 'certero', nombre: 'Disparo Certero', mana: 4, tipo: 'golpe', mult: 1.9, infalible: true },
      ],
    },
    alquimista: {
      nombre: 'Alquimista', ramas: ['Herrero rúnico', 'Ingeniero', 'Boticario'],
      arma: 'ballesta', statArma: 'inteligencia', mods: { inteligencia: 3, resistencia: 1, agilidad: 1 }, pv: 20, mana: 26, manaNivel: 3, armadura: 3,
      habilidades: [
        { id: 'elixir', nombre: 'Elixir de Urgencia', mana: 6, tipo: 'cura', mult: 0.8, usos: 2 },
        { id: 'frasco', nombre: 'Frasco Ígneo', mana: 6, tipo: 'magia', mult: 1.5, area: true },
      ],
    },
    monje: {
      nombre: 'Monje', ramas: ['Puño sagrado', 'Guardián del templo', 'Exorcista'],
      arma: 'guanteletes', statArma: 'fuerza', mods: { fuerza: 2, agilidad: 2, resistencia: 1 }, pv: 34, mana: 28, manaNivel: 3, armadura: 7, rafaga: 0.2,
      habilidades: [
        { id: 'serena', nombre: 'Respiración Serena', mana: 5, tipo: 'cura', mult: 1.0, usos: 2 },
        { id: 'palma', nombre: 'Palma Quebrantadora', mana: 4, tipo: 'golpe', mult: 2.0, aturde: 65 },
      ],
    },
    invocador: {
      nombre: 'Invocador', ramas: ['Pactante demoníaco', 'Llamador de espíritus', 'Señor de las bestias'],
      arma: 'baston', statArma: 'inteligencia', mods: { inteligencia: 3, carisma: 1, resistencia: 1 }, pv: 16, mana: 30, manaNivel: 4, armadura: 3, magico: true,
      habilidades: [
        { id: 'llamar', nombre: 'Llamar Espíritu', mana: 10, tipo: 'invocar', casteo: true },
        { id: 'descarga', nombre: 'Descarga Anímica', mana: 5, tipo: 'magia', mult: 2.0 },
      ],
    },
  };

  A.datos.origenes = {
    herrero: { nombre: 'Familia de herreros', texto: 'Creciste entre brasas. Heredaste un arma bien cuidada.', cobre: 60, arma: 1 },
    huerfano: { nombre: 'Crianza en el gremio', texto: 'Sin padres, creciste en el gremio. Ya te conocen en el tablón.', cobre: 25, rep: 25 },
    noble: { nombre: 'Nobleza caída', texto: 'Te queda un apellido, unas monedas y buenos modales.', cobre: 320, mods: { carisma: 1 } },
    mercader: { nombre: 'Familia mercader', texto: 'Sabes lo que vale cada cosa y llevas provisiones.', cobre: 200, pociones: 3 },
    esclavo: { nombre: 'Cadenas rotas', texto: 'No tienes casi nada, salvo un cuerpo que lo aguanta todo.', cobre: 8, mods: { resistencia: 2 } },
    cazadores: { nombre: 'Familia cazadora', texto: 'Aprendiste a leer huellas antes que letras.', cobre: 70, pociones: 1, mods: { suerte: 1 } },
  };

  A.datos.oficios = [
    'Herrero', 'Minero', 'Alquimista', 'Herborista', 'Cocinero',
    'Peletero', 'Carpintero', 'Joyero', 'Encantador', 'Mercader',
  ];

  A.datos.reinos = [
    ['Aldenmar', ['Aldenmar', 'Valdor', 'Puente Viejo']],
    ['Dunharrow', ['Forja Alta', 'Pico de Hierro', 'Valle del Yunque']],
    ['Sylvanna', ['Sylvanna', 'Claro del Alba', 'Torre del Búho']],
    ['Qazhar', ['Qazhar', 'Puerto de las Especias', 'Dunas Rojas']],
    ['Varkhan', ['Varkhan', 'Fortaleza Negra', 'Campo de Sangre']],
    ['Islas Libres', ['Puerto Libre', 'Isla del Ron', 'Roca del Pirata']],
    ['Caldris', ['Caldris', 'Puerto Helado', 'Paso del Lobo']],
    ['Mirell', ['Mirell', 'Puerto de los Lagos', 'Molino Viejo']],
    ['Kharos', ['Kharos', 'Campamento del Viento', 'Paso de las Manadas']],
  ];
  A.datos.ciudadesAbiertas = ['Aldenmar'];
})();
