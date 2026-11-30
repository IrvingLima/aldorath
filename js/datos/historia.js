// Antes de ti: la era, la historia del mundo, el calendario, el clima y la gente.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;

  // El primer año que juegas es el 847 tras la Caída de Aldor.
  D.ERA = 846;
  D.diasSemana = ['Día de Aldor', 'Día de Sylvara', 'Día de Durn', 'Día de Marea', 'Día de Varkul', 'Día Velado', 'Día de Feria'];

  D.historia = [
    [-212, 'Aldor, hijo de un herrero, une los clanes del valle y se corona el primer rey.'],
    [-180, 'El imperio de Aldor alcanza los tres continentes. Se levantan las ciudades que aún hoy se habitan.'],
    [0, 'La Caída. Aldor cae en la batalla que hoy llaman Campo de Sangre y su espada se pierde. El imperio se parte en nueve reinos.'],
    [3, 'Nueve familias firman el Pacto: ninguna hará la guerra a otra.'],
    [58, 'Los enanos de Dunharrow sellan la tumba de Aldor bajo su montaña y no dicen dónde está la llave.'],
    [131, 'El Pacto se rompe por primera vez. Arde Arvandor durante once años.'],
    [209, 'Desaparece el último dragón conocido. Muchos juran que solo duerme.'],
    [266, 'Nace el gremio de aventureros en Aldenmar para cazar lo que los reyes no quieren cazar.'],
    [340, 'Una ciudad entera de Thalessia se hunde en la arena en una sola noche.'],
    [402, 'Segunda ruptura del Pacto. Las Islas Libres se declaran sin rey.'],
    [455, 'Mirell compra su neutralidad con oro y la mantiene desde entonces.'],
    [519, 'Caldris levanta la frontera del norte contra las bestias de Norvask.'],
    [587, 'Los leñadores del valle cruzan la linde de Sylvanna. Empieza un odio que no ha terminado.'],
    [647, 'La Plaga de las Bestias convierte pueblos enteros. Los clérigos culpan al Devorador.'],
    [702, 'Kharos une sus tribus bajo la primera Gran Jefa.'],
    [764, 'Varkhan se proclama imperio y fortifica sus fronteras.'],
    [801, 'Tercera ruptura del Pacto: la Guerra de las Nueve Banderas. Ningún reino la gana.'],
    [829, 'Muere sin heredero claro el rey de Aldenmar. La regente Isaura sostiene el trono desde entonces.'],
    [838, 'Los balleneros de Puerto Helado ven emerger algo más grande que su flota.'],
    [844, 'Nacen en varios pueblos niños que encienden velas sin tocarlas. Nadie sabe por qué.'],
    [846, 'El emperador de Varkhan reúne tropas en la Fortaleza Negra. Arvandor contiene el aliento.'],
  ];

  D.climas = {
    despejado: { nombre: 'Despejado', icono: 'sol' }, nubes: { nombre: 'Nublado', icono: 'nube' }, lluvia: { nombre: 'Lluvia', icono: 'lluvia' },
    niebla: { nombre: 'Niebla', icono: 'niebla' }, tormenta: { nombre: 'Tormenta', icono: 'rayo' }, nieve: { nombre: 'Nevada', icono: 'nieve' },
    arena: { nombre: 'Tormenta de arena', icono: 'viento' }, calor: { nombre: 'Calor sofocante', icono: 'sol' },
  };

  // Horario de cada lugar: [abre, cierra]. Si cierra antes de abrir, pasa de medianoche.
  D.horarios = {
    mercado: [7, 21], comercio: [6, 20], taller: [6, 23], gremio: [6, 23], templo: [5, 23], arena: [10, 22], corte: [9, 19], taberna: [12, 4],
  };

  // ───── Cómo es y qué quiere cada persona ─────
  D.ambiciones = {
    gloria: { nombre: 'Gloria', texto: 'quiere que su nombre se cante en las tabernas', lugar: 'gremio' },
    fortuna: { nombre: 'Fortuna', texto: 'quiere no volver a contar monedas', lugar: 'mercado' },
    amor: { nombre: 'Un hogar', texto: 'quiere alguien con quien envejecer', lugar: 'plaza' },
    oficio: { nombre: 'Maestría', texto: 'quiere abrir su propio taller', lugar: 'taller' },
    saber: { nombre: 'Saber', texto: 'quiere ver lo que cuentan los libros', lugar: 'plaza' },
    fe: { nombre: 'Devoción', texto: 'quiere merecer la mirada de un dios', lugar: 'templo' },
    revancha: { nombre: 'Revancha', texto: 'tiene una cuenta pendiente que no explica', lugar: 'arena' },
  };

  D.saludos = {
    desconocido: ['¿Te conozco?', 'Otra cara nueva.', 'Si buscas el gremio, sigue las voces.', 'No tengo nada que venderte. Hoy.'],
    conocido: ['Ah, eres tú. ¿Todo en orden?', 'Se te ve con menos cara de forastero.', 'Siéntate un momento, si quieres.', '¿Vienes del camino?'],
    amigo: ['¡$N! Te guardé sitio.', 'Justo pensaba en ti, $N.', 'Con $N aquí, el día mejora.', '$N, tienes que oír lo que ha pasado.'],
    intimo: ['Te echaba de menos, $N.', 'Pensé que ya no volvías.', 'Quédate esta noche, $N.', 'Contigo no hace falta fingir.'],
    rival: ['Vaya. Todavía sigues vivo.', 'No te acomodes, $N. Voy por tu puesto.', 'La próxima vez no habrá suerte que te salve.'],
    familia: ['$N… cada vez te veo menos carne en los huesos.', 'En casa preguntamos por ti.', 'Come algo antes de volver a marcharte.'],
    hermano: ['Mira quién se acuerda de la familia.', '$N, madre pregunta por ti.', 'Si vas a hacer una locura, avísame.'],
    admirado: ['¿Es verdad lo que cuentan de ti, $N?', 'Los niños juegan a ser tú. Que lo sepas.', 'Es un honor, $N.'],
  };
  D.comentarios = {
    noche: ['Mala hora para andar solo.', 'Las noches aquí tienen oídos.'], lluvia: ['Con esta lluvia hasta las ratas buscan techo.'],
    nieve: ['El frío se mete en los huesos.'], tormenta: ['Los marineros no salen con este cielo.'], guerra: ['Dicen que la guerra llegará hasta aquí.'],
    plaga: ['No toques nada en el mercado. La plaga sigue.'], festival: ['¡Bebe algo, que es fiesta!'], herido: ['Estás sangrando. Ve a descansar.'],
  };
  D.consejos = [
    'Antes de aceptar un contrato, mira el peligro. Un cartel no paga funerales.',
    'Ajusta cuándo te retiras. Huir también es sobrevivir.',
    'Dormir en la posada cuesta poco. Pelear cansado cuesta mucho.',
    'El minero y el herrero comen en la misma mesa. El herborista y el alquimista, también.',
    'En las forjas de las montañas venden lo que en la capital ni conocen.',
    'Quien conoce gente encuentra quien le cubra la espalda.',
    'Compra donde abunda y vende donde falta. Las guerras cambian los precios.',
    'Los maestros no matan en sus pruebas. Los jefes, sí.',
  ];
})();
