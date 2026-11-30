// Dioses, creencias, clanes, estatus y nombres de la gente del mundo.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;

  // ───── Panteón de Aldor (§18) ─────
  // prueba: [tipo, cantidad, objeto]. «victorias», «ciudades», «mazmorras» y «fama» se miden; «entrega» se entrega.
  const dios = (id, nombre, dominio, templo, texto, bono, ofrenda, prueba) => ({ id, nombre, dominio, templo, texto, bono, ofrenda, prueba });
  D.diosesMayores = [
    dios('aldor', 'Aldor, el Rey Eterno', 'Reyes, ley y unidad', 'Aldenmar', 'Tu palabra en la corte pesa el doble.', { favor: 1 }, 800, ['fama', 120]),
    dios('sylvara', 'Sylvara, Madre del Bosque', 'Cosechas, partos y hogar', 'Claro del Alba', 'Tus cosechas rinden el doble y tus hijos nacen sanos.', { cosecha: 1, pv: 0.05 }, 400, ['entrega', 15, 'hierba']),
    dios('durn', 'Durn, el Herrero Eterno', 'Forja y minería', 'Forja Alta', 'Tus armas hacen más daño y no se gastan en combate.', { dano: 0.12, irrompible: 1 }, 600, ['entrega', 10, 'lingote_hierro']),
    dios('marea', 'Marea, Dama de las Aguas', 'Mar, comercio y suerte', 'Puerto Libre', 'Mejores precios y travesías más cortas.', { precio: 0.1, viaje: 0.25, stats: { suerte: 3 } }, 700, ['ciudades', 8]),
    dios('varkul', 'Varkul, Señor de la Guerra', 'Guerra, venganza y valor', 'Varkhan', 'Tu primer golpe en batalla siempre es crítico.', { primerCritico: 1, dano: 0.05 }, 500, ['victorias', 25]),
    dios('dama', 'La Dama Velada', 'Muerte, sueños y secretos', 'Torre del Búho', 'Ves los secretos: las historias ocultas se te revelan.', { secretos: 1, magia: 0.1 }, 900, ['mazmorras', 1]),
    dios('devorador', 'El Devorador', 'Hambre y bestias', 'Paso del Lobo', 'Culto prohibido: gran poder a cambio de la cordura, que pierdes cada día.', { dano: 0.3, magia: 0.3, pv: 0.2 }, 0, ['entrega', 8, 'carne']),
  ];

  // Dioses menores: una ofrenda basta, se acumulan y son más débiles.
  const menor = (id, nombre, templo, texto, bono, ofrenda) => ({ id, nombre, templo, texto, bono, ofrenda });
  D.diosesMenores = [
    menor('keth', 'Keth, de los caminos', 'Puente Viejo', 'Viajas más rápido y hay menos emboscadas.', { viaje: 0.15, emboscada: 8 }, 250),
    menor('vey', 'Vey, de la caza', 'Paso de las Manadas', 'Puntería y rastreo.', { critico: 4, botin: 6 }, 250),
    menor('nimue', 'Nimue, de ladrones y secretos', 'Qazhar', 'Sigilo. Culto secreto.', { stats: { agilidad: 2 }, emboscada: 5 }, 300),
    menor('bram', 'Bram, de la cerveza', 'Isla del Ron', 'En las tabernas todo sale más barato.', { precio: 0.05, stats: { carisma: 2 } }, 150),
    menor('thessa', 'Thessa, de partos y niños', 'Molino Viejo', 'Protege a tu familia.', { pv: 0.04, cosecha: 0 }, 200),
    menor('sarn', 'Sarn, de ríos y pesca', 'Puerto de los Lagos', 'Las aguas te alimentan.', { recoleccion: 1 }, 180),
    menor('monedas', 'El Dios de las Monedas', 'Mirell', 'El oro te rinde más.', { paga: 0.08 }, 600),
  ];

  D.creencias = [
    { id: 'viejos', nombre: 'Los Dioses Viejos', texto: 'Espíritus en cada roca, río y árbol.', bono: { recoleccion: 1 } },
    { id: 'silencio', nombre: 'El Culto del Silencio', texto: 'Un solo dios que no habla. Sus monjes guardan las crónicas.', bono: { xp: 0.05 } },
    { id: 'ancestros', nombre: 'Los Ancestros', texto: 'Los muertos de tu clan te vigilan.', bono: { armadura: 2 } },
    { id: 'llama', nombre: 'La Llama Eterna', texto: 'El sol y el fuego como un solo dios.', bono: { magia: 0.05 } },
  ];

  // ───── Clanes (§22): unos veinte, algunos presentes en varias ciudades ─────
  const tec = (id, nombre, tipo, mana, mult, extra = {}) => ({ id, nombre, tipo, mana, mult, ...extra });
  const clan = (id, nombre, ciudades, filosofia, bono, tecnica, rival) => ({ id, nombre, ciudades, filosofia, bono, tecnica, rival });
  D.clanes = [
    clan('leon', 'León de Aldenmar', ['Aldenmar', 'Valdor'], 'El honor se demuestra en público.', { armadura: 3 }, tec('c_leon', 'Rugido del León', 'golpe', 7, 1.8, { aturde: 40 }), 'cuervo'),
    clan('cuervo', 'Cuervos de Puente Viejo', ['Puente Viejo', 'Aldenmar'], 'Quien sabe, manda.', { emboscada: 8, botin: 5 }, tec('c_cuervo', 'Picotazo', 'golpe', 5, 1.7, { critico: 30 }), 'leon'),
    clan('yunque', 'Hermandad del Yunque', ['Forja Alta', 'Valle del Yunque'], 'Lo bien hecho dura.', { dano: 0.06 }, tec('c_yunque', 'Martillazo', 'golpe', 7, 2.1), 'brasa'),
    clan('brasa', 'Barba de Brasa', ['Pico de Hierro'], 'La montaña es nuestra.', { pv: 0.08 }, tec('c_brasa', 'Brasa Viva', 'magia', 7, 1.7), 'yunque'),
    clan('hoja', 'Hoja Silente', ['Sylvanna', 'Torre del Búho'], 'Un solo disparo.', { critico: 5 }, tec('c_hoja', 'Flecha de Savia', 'golpe', 5, 1.9, { infalible: true }), 'hacha'),
    clan('circulo', 'Círculo del Alba', ['Claro del Alba'], 'Sanar es resistir.', { cura: 0.15 }, tec('c_circulo', 'Brote', 'cura', 8, 1.2, { usos: 2 }), 'hacha'),
    clan('hacha', 'Gremio del Hacha Libre', ['Molino Viejo', 'Valle del Yunque'], 'El bosque también se paga.', { paga: 0.08 }, tec('c_hacha', 'Tala', 'golpe', 6, 1.4, { area: true }), 'hoja'),
    clan('balanza', 'La Balanza de Plata', ['Mirell', 'Puerto de los Lagos'], 'Todo tiene precio justo.', { precio: 0.08, carga: 20 }, tec('c_balanza', 'Contrapeso', 'guardia', 5, 0, { turnos: 3 }), 'marea_negra'),
    clan('garra', 'Garra Imperial', ['Varkhan', 'Fortaleza Negra'], 'El imperio primero.', { dano: 0.08 }, tec('c_garra', 'Orden de Carga', 'golpe', 8, 2.2), 'rotos'),
    clan('rotos', 'Los Estandartes Rotos', ['Campo de Sangre'], 'Nunca más soldados de nadie.', { armadura: 2, pv: 0.05 }, tec('c_rotos', 'Última Línea', 'guardia', 5, 0, { turnos: 4 }), 'garra'),
    clan('escorpion', 'El Escorpión Carmesí', ['Qazhar', 'Puerto de las Especias'], 'El contrato es sagrado.', { critico: 7 }, tec('c_escorpion', 'Aguijón', 'veneno', 5, 1.2, { turnos: 4 }), 'sol'),
    clan('sol', 'Caminantes del Sol', ['Dunas Rojas'], 'Descalzos sobre las brasas.', { magia: 0.08 }, tec('c_sol', 'Mediodía', 'magia', 9, 1.5, { area: true }), 'escorpion'),
    clan('crin', 'Crin de Hierro', ['Kharos', 'Campamento del Viento'], 'A caballo se nace.', { viaje: 0.2, stats: { agilidad: 2 } }, tec('c_crin', 'Carga de la Manada', 'golpe', 8, 1.4, { area: true }), 'colmillo'),
    clan('colmillo', 'Colmillo Gris', ['Paso de las Manadas', 'Paso del Lobo'], 'La manada come junta.', { stats: { fuerza: 3 } }, tec('c_colmillo', 'Dentellada', 'golpe', 5, 1.9, { critico: 15 }), 'crin'),
    clan('osos', 'Hijos del Oso', ['Caldris', 'Paso del Lobo'], 'Aguanta el invierno.', { pv: 0.12 }, tec('c_osos', 'Abrazo del Oso', 'golpe', 7, 1.8, { aturde: 55 }), 'ballena'),
    clan('ballena', 'Arponeros del Hielo', ['Puerto Helado'], 'Lo grande también cae.', { botin: 10 }, tec('c_ballena', 'Arpón', 'golpe', 6, 2.0, { infalible: true }), 'osos'),
    clan('marea_negra', 'La Marea Negra', ['Puerto Libre', 'Roca del Pirata'], 'Sin rey ni deudas.', { paga: 0.1 }, tec('c_marea', 'Abordaje', 'golpe', 7, 2.0, { critico: 10 }), 'balanza'),
    clan('ron', 'Cofradía del Barril', ['Isla del Ron'], 'Primero la fiesta.', { stats: { carisma: 3, suerte: 2 } }, tec('c_ron', 'Aliento de Fuego', 'magia', 6, 1.8), 'balanza'),
    clan('silencio', 'Monjes del Silencio', ['Torre del Búho', 'Campo de Sangre'], 'Escribir lo que ocurre.', { xp: 0.08 }, tec('c_silencio', 'Palabra Callada', 'magia', 7, 1.7, { aturde: 45 }), 'sol'),
    clan('espejo', 'La Corte del Espejo', ['Valdor', 'Qazhar'], 'La nobleza se negocia.', { favor: 1, stats: { carisma: 2 } }, tec('c_espejo', 'Estocada Cortés', 'golpe', 6, 1.9), 'cuervo'),
  ];
  D.gradosClan = [{ nombre: 'Iniciado', puntos: 0 }, { nombre: 'Miembro', puntos: 60 }, { nombre: 'Veterano', puntos: 220 }, { nombre: 'Capitán', puntos: 600 }];

  // ───── Estatus (§17.1) ─────
  const estado = (nombre, abre, req) => ({ nombre, abre, req });
  D.estatus = [
    estado('Forastero', 'Nadie te conoce ni te fía nada.', {}),
    estado('Ciudadano', 'Comprar casa y abrir un taller.', { fama: 30, cobre: 200 }),
    estado('Respetado', 'Te saludan por tu nombre y hacen pequeños descuentos.', { fama: 80, cobre: 500 }),
    estado('Notable', 'Fundar un clan y recibir invitaciones.', { fama: 160, cobre: 2000, rango: 'D' }),
    estado('Hidalgo', 'Título menor y torneos de élite.', { fama: 250, cobre: 8000, rango: 'C', favor: 3 }),
    estado('Señor', 'Gobiernas tierras y cobras impuestos.', { fama: 350, cobre: 25000, favor: 6, tierras: 1 }),
    estado('Barón', 'Asiento en el consejo del reino y matrimonio con la realeza.', { fama: 450, cobre: 60000, favor: 10, tierras: 2 }),
    estado('Duque', 'Casi realeza: puedes fundar tu propio reino.', { fama: 600, cobre: 120000, favor: 18, tierras: 3, ejercito: 60 }),
    estado('Realeza', 'Corona propia o de matrimonio.', {}),
  ];

  // ───── Nombres de la gente ─────
  D.nombres = {
    humano: ['Alba', 'Bruno', 'Clara', 'Darío', 'Elena', 'Fermín', 'Greta', 'Hugo', 'Irene', 'Joaquín', 'Leonor', 'Mateo', 'Nuria', 'Octavio', 'Rodrigo', 'Sancha'],
    elfo: ['Aelar', 'Ilwen', 'Thalion', 'Sylae', 'Elarin', 'Naeris', 'Faelan', 'Lúthia', 'Caelynn', 'Orophin'],
    enano: ['Bardin', 'Dagna', 'Thorek', 'Helga', 'Grunni', 'Brynna', 'Kazrik', 'Sigrun', 'Orin', 'Vistra'],
    bestia: ['Rakha', 'Fenn', 'Ushka', 'Torv', 'Nyssa', 'Garro', 'Zarpa', 'Ruun', 'Kesh', 'Lobel'],
    demonio: ['Azra', 'Belial', 'Nyx', 'Vorath', 'Lilim', 'Malrec', 'Sereth', 'Kaz', 'Umbra', 'Zephon'],
    draconiano: ['Vyrax', 'Isska', 'Drazhen', 'Syrith', 'Korvath', 'Ashka', 'Rhaegor', 'Zyra'],
    goblin: ['Pik', 'Nilbi', 'Grik', 'Tazzy', 'Snig', 'Wort', 'Mizzet', 'Bok', 'Rizzi', 'Zog'],
  };
  D.caracteres = ['alegre', 'reservado', 'ambicioso', 'leal', 'temerario', 'soñador', 'astuto', 'tierno', 'orgulloso', 'devoto'];
  D.talentos = [
    { id: 'fuerte', nombre: 'Brazos de herrero', stats: { fuerza: 2 } }, { id: 'veloz', nombre: 'Pies ligeros', stats: { agilidad: 2 } },
    { id: 'sabio', nombre: 'Mente despierta', stats: { inteligencia: 2 } }, { id: 'recio', nombre: 'Salud de hierro', stats: { resistencia: 2 } },
    { id: 'encanto', nombre: 'Don de gentes', stats: { carisma: 2 } }, { id: 'fortuna', nombre: 'Buena estrella', stats: { suerte: 2 } },
  ];

  // ───── Leyendas (§19): se oyen en las tabernas ─────
  D.leyendas = [
    ['La Caída de Aldor', 'El primer rey unificó el continente y su imperio se partió en nueve reinos. Su espada, Colmillo de Aldor, se perdió en la última batalla.'],
    ['El Rey Durmiente', 'Aldor duerme bajo la montaña de Dunharrow y volverá cuando los nueve reinos vuelvan a ser uno.'],
    ['El Último Dragón', 'Los dragones desaparecieron hace siglos. El último duerme en algún lugar y sueña con volver a su mundo natal.'],
    ['La Ciudad Tragada', 'Una ciudad entera se hundió en el desierto en una noche. Sus torres aún se ven cuando hay tormenta de arena.'],
    ['El Caballero Errante', 'Un caballero sin nombre aparece en las guerras, pelea con los perdedores y desaparece.'],
    ['La Plaga de las Bestias', 'Hace doscientos años una enfermedad convirtió pueblos enteros en bestias. Dicen que la mandó el Devorador y que puede volver.'],
    ['El Pacto de las Nueve Familias', 'Nueve familias juraron no hacerse la guerra. El juramento se rompió tres veces y las tres ardió el continente.'],
  ];
})();
