// La memoria larga de Aldorath: lo que pasó en cada reino, quién gobernó, las guerras,
// y de dónde vienen las ciudades, los clanes y las mazmorras.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;

  // La línea del tiempo: se tapan los siglos vacíos y los reinos sin pasado.
  const cambiar = (anio, texto) => { const e = D.historia.find((x) => x[0] === anio); if (e) e[1] = texto; };
  cambiar(402, 'Segunda ruptura del Pacto. Las Islas Libres —el reino que hoy llaman Veylar— se declaran sin rey.');
  cambiar(829, 'Muere sin heredero claro el rey Teodorico II de Aldenmar. La regente Isaura sostiene el trono desde entonces.');
  D.historia.push(
    [-150, 'La reina Ysolda, nieta de Aldor, traza los caminos reales: todavía se pisan entre Aldenmar y Kordal.'],
    [-121, 'En Thalessia, la casa Zahrim cava los primeros pozos de Qazhar y cobra el agua en especias.'],
    [-96, 'Las tribus de Kharos se niegan a pagar tributo al imperio. Ningún ejército logra encontrarlas dos veces en el mismo sitio.'],
    [-64, 'Los hielos de Norvask se cierran siete inviernos seguidos; los primeros balleneros fundan Isenvar sobre sus propios barcos varados.'],
    [-31, 'El último emperador reparte las provincias entre nueve capitanes para poder pagar la guerra.'],
    [24, 'Qazhar abre el primer mercado donde un enano, un elfo y un demonio pagan el mismo impuesto.'],
    [188, 'La Ciudad Tragada, entonces llamada Shamira, se declara más rica que Qazhar. Los astrólogos le dan un siglo y medio.'],
    [361, 'La reina Nahira de Qazhar cierra las rutas de la arena hasta que se devuelvan los muertos de Shamira.'],
    [563, 'Guerra de la Sal: Mirell y Veylar luchan seis años por las salinas de la costa.'],
    [689, 'Caldris pierde el Paso del Lobo un invierno y lo recupera con ayuda de los jinetes de Kharos.'],
    [733, 'Una peste en Qazhar mata a la dinastía Zahrim. Los gremios de mercaderes eligen visir por primera vez.'],
  );
  D.historia.sort((a, b) => a[0] - b[0]);

  const r = (nombre, desde, hasta, hecho) => ({ nombre, desde, hasta, hecho });
  D.dinastias = {
    Aldenmar: ['Casa de Velmir', [r('Alarico el Constructor', 702, 741, 'Levantó la muralla exterior.'), r('Aldara I', 741, 776, 'Firmó la paz de los molinos.'), r('Teodorico I', 776, 804, 'Cayó enfermo durante la Guerra de las Nueve Banderas.'), r('Teodorico II', 804, 829, 'Murió sin heredero claro; de su silencio nace la disputa.')]],
    Dunharrow: ['Linaje de Durmak', [r('Brom Yunquerrojo', 668, 721, 'Reabrió las minas hondas.'), r('Hilda la Sorda', 721, 760, 'Gobernó escuchando la piedra con las manos.'), r('Thorin Hondaveta', 760, 815, 'Se negó a luchar en la guerra y la montaña engordó.'), r('Dagmar Durmak', 815, 846, 'Guarda la llave que dice no tener.')]],
    Sylvanna: ['Claro de Nithael', [r('Sylae la Antigua', 410, 590, 'Declaró sagrada la linde.'), r('Aelion', 590, 702, 'Perdió la primera franja de bosque ante los leñadores.'), r('Ilyra Hojaclara', 702, 810, 'Reunió el archivo enraizado.'), r('Nithael Lunasilva', 810, 846, 'Duda entre la guerra y el silencio.')]],
    Qazhar: ['Visires del Zoco', [r('Zahir al-Zaf', 733, 758, 'Primer visir elegido por los gremios.'), r('Farah la Contadora', 758, 789, 'Unificó el peso de las especias.'), r('Rashid Harrazan', 789, 818, 'Vendió armas a cinco banderas a la vez.'), r('Nura Shadari', 818, 846, 'Gobierna mirando la arena que avanza.')]],
    Varkhan: ['Emperadores de Hierro', [r('Vorak I', 764, 788, 'Se proclamó emperador sobre un campo de batalla.'), r('Draga la Dura', 788, 806, 'Fortificó cada paso.'), r('Gorvan Morrak', 806, 833, 'Perdió un ojo y media flota.'), r('Vorak III', 833, 846, 'Joven, y con prisa por parecerse al primero.')]],
    Veylar: ['Capitanes sin Rey', [r('Moren el Primero', 402, 431, 'Quemó la corona en la proa.'), r('Bekka Malamar', 640, 672, 'Impuso el código de las islas.'), r('Raven Sinrey', 771, 808, 'Convirtió el ron en moneda.'), r('La Reina Kormar', 829, 846, 'Se hace llamar reina donde nadie debía serlo.')]],
    Caldris: ['Guardianes del Norte', [r('Sigrun Isengard', 519, 556, 'Levantó la frontera.'), r('Ulf el Largo', 661, 694, 'Perdió y recuperó el Paso del Lobo.'), r('Ingrid Nevasco', 758, 799, 'Pactó con los balleneros.'), r('Nils Ulvsen', 799, 846, 'Cuenta bestias cada invierno, y cada invierno son más.')]],
    Mirell: ['Consejo de las Barcas', [r('Amelia Barquero', 455, 490, 'Pagó la primera neutralidad.'), r('Neril Senvale', 563, 580, 'Ganó la Guerra de la Sal perdiendo la mitad del tesoro.'), r('Silvia Molinar', 748, 801, 'Mantuvo cerradas las esclusas durante la gran guerra.'), r('Ilario Remanso', 801, 846, 'Presta a todos para que nadie quiera ahogarle.')]],
    Kharos: ['Grandes Jefas', [r('Khura la Unificadora', 702, 739, 'Juntó once tribus con un solo fuego.'), r('Urtha Casco Roto', 739, 774, 'Cerró las rutas a los esclavistas.'), r('Vaka del Viento', 774, 812, 'Rehusó doce banderas.'), r('Tera Crinveloz', 812, 846, 'Escucha a los chamanes y a los mapas.')]],
  };

  D.guerrasPasadas = [
    { nombre: 'Guerra de Arvandor', desde: 131, hasta: 142, bandos: 'Aldenmar y Dunharrow contra Sylvanna y Mirell', causa: 'Un rey enano mató a un heraldo bajo bandera del Pacto.',
      batallas: ['Vado de las Antorchas (132): arde el primer bosque.', 'Asedio de Senvik (136): once meses sin pan.', 'La noche de las raíces (141): el bosque se cierra sobre un ejército entero.'],
      consecuencia: 'El Pacto se vuelve a firmar con una cláusula nueva: ningún bosque se quema. Se cumple a medias.' },
    { nombre: 'Guerra de la Sal', desde: 563, hasta: 569, bandos: 'Mirell contra los capitanes de Veylar', causa: 'Las salinas de la costa cambiaron de manos tres veces en un año.',
      batallas: ['Barcas de Llymar (564): Veylar pierde veinte naves en los bajíos.', 'Saqueo de las salinas (567): nadie gana, la sal se disuelve.'],
      consecuencia: 'Mirell aprende que pagar sale más barato que pelear. Todavía lo cree.' },
    { nombre: 'Guerra de las Nueve Banderas', desde: 801, hasta: 812, bandos: 'Los nueve reinos, cambiando de lado', causa: 'Varkhan cerró los pasos y cada reino acusó a su vecino.',
      batallas: ['Campos de Vharak (803): la llanura donde cayó Aldor vuelve a llenarse.', 'Cerco de Drakmor (807): dos inviernos.', 'La tregua del hambre (812): se firma porque no queda cosecha.'],
      consecuencia: 'Ningún reino gana. Media generación de maestros de armas queda manca, y los gremios se vuelven imprescindibles.' },
  ];

  D.historiaCiudad = {
    Aldenmar: 'Se alza donde Aldor clavó su primera estaca; la plaza todavía guarda el hueco.', Velmir: 'La vieja nobleza se refugió aquí cuando cayó el imperio, y nunca ha dejado de contarlo.', Kordal: 'Nació de un puente: quien cobraba el paso acabó cobrando el pan.',
    Vorgath: 'Tallada durante cuatro generaciones; la primera sala aún huele a hollín.', Durghal: 'Sus mineros sellaron una galería en 58 y juraron olvidar cuál.', Thrakmor: 'El río helado templa el acero y se lleva, cada invierno, algún aprendiz.',
    Sylvanna: 'Nadie la fundó: los elfos dicen que los árboles hicieron sitio.', Aelwen: 'Sus huertos alimentaron a medio continente durante la Plaga de las Bestias.', Ulweth: 'La biblioteca ardió una vez; desde entonces cada libro tiene un guardián vivo.',
    Qazhar: 'Un pozo, una balanza y la casa Zahrim: así empezó el zoco más grande del mundo.', Zafhar: 'Puerto de especias donde se paga antes de oler.', Shadur: 'Se levantó mirando las dunas bajo las que duerme Shamira.',
    Varkhan: 'Capital de piedra negra: cada emperador añade una muralla.', Drakmor: 'Fortaleza que sobrevivió dos inviernos de cerco comiendo cuero.', Vharak: 'Se construyó sobre el campo donde cayó Aldor. Los arados aún sacan hierro.',
    Veylmar: 'Un fondeadero que se declaró ciudad el día que quemó una corona.', Bramara: 'Isla donde el ron paga deudas y las agrava.', Veylkar: 'Roca de vigías: desde aquí se ve venir el castigo con un día de ventaja.',
    Caldris: 'La puerta de la frontera norte; sus campanas cuentan bestias.', Isenvar: 'Los primeros tejados fueron cascos de barcos varados en el hielo.', Ulvargard: 'Guarda el Paso del Lobo, perdido una vez y llorado muchas.',
    Mirell: 'Compró la paz con oro y levantó bancos para no quedarse sin él.', Llymar: 'Sus bajíos hundieron la flota de Veylar sin disparar una flecha.', Senvik: 'Resistió once meses de asedio; por eso aquí no se tira una miga.',
    Kharos: 'Más campamento que ciudad: se desmonta cada primavera y vuelve a su sitio.', Veykhar: 'Los jinetes entierran aquí a quien cayó lejos.', Tharuk: 'Las manadas pasan por sus calles dos veces al año y nadie discute su derecho.',
  };

  const k = (fundador, anio, hecho) => ({ fundador, anio, hecho });
  D.historiaClan = {
    leon: k('Ser Álvar Corcel', 214, 'Juró defender la corona, no a quien la lleve.'), cuervo: k('Mara la Callada', 305, 'Empezó repartiendo cartas que nadie debía leer.'), yunque: k('Borin Martillogris', 96, 'Ninguna pieza sale sin marca.'),
    brasa: k('Dagna Brasagud', 480, 'Mantiene un horno encendido desde su fundación.'), hoja: k('Elarin', 233, 'Nació para vigilar la linde.'), circulo: k('La druida Wisana', 649, 'Se formó curando durante la Plaga.'),
    hacha: k('Tomás Molinar', 590, 'Los primeros leñadores que cruzaron la linde.'), balanza: k('Amelia Barquero', 457, 'Presta oro y recuerda cada moneda.'), garra: k('Gorrak el Viejo', 766, 'Guardia personal del primer emperador.'),
    rotos: k('Nadie conserva su nombre', 813, 'Veteranos que volvieron de la guerra sin bandera.'), escorpion: k('Shahin al-Qamar', 351, 'Escoltaba caravanas y ajustaba cuentas.'), sol: k('La vigilante Zubaida', 342, 'Reza sobre la ciudad hundida.'),
    crin: k('Vaka la Joven', 704, 'Correos a caballo de la primera Gran Jefa.'), colmillo: k('Thar el Cazador', 611, 'Solo admite a quien trae una pieza.'), osos: k('Bjorn Pielgris', 521, 'Primera guarnición de la frontera.'),
    ballena: k('Sveina la Arponera', -63, 'La hermandad más vieja del norte.'), marea_negra: k('Moren el Primero', 403, 'La flota que quemó la corona.'), ron: k('Raven Sinrey', 772, 'Contrabandistas con estatutos.'),
    silencio: k('Desconocido', 211, 'Aparece en los archivos solo cuando alguien intenta borrarlo.'), espejo: k('La tejedora Amaia', 702, 'Sabe qué se dice en cada alcoba de la nobleza.'),
  };

  D.historiaMazmorra = {
    alcantarillas: 'Las cisternas se excavaron para el primer asedio. Cuando dejó de haber enemigo fuera, algo se instaló dentro.',
    ruinas_sylva: 'El archivo creció tanto que las raíces lo reclamaron. Los libros siguen allí, y también quien no quiso salir.',
    bodega: 'El buque de la primera reina pirata se hundió cargado hasta la borda. Su tripulación no se dio por enterada.',
    tumulos: 'Los balleneros del primer invierno enterraron a los suyos de pie, mirando al mar. Algunos se han girado.',
    galerias: 'La ciudadela se selló en 58 con sus defensores dentro. Los enanos dicen que fue por honor.',
    estepa: 'Aquí descansan los jinetes que no encontraron a su tribu. Cada primavera, la tierra aparece pisoteada.',
    claro: 'Bajo la raíz mayor, los druidas encerraron la primera bestia de la Plaga. La raíz lleva dos siglos cediendo.',
    fortaleza: 'El arsenal imperial guarda armas de las Nueve Banderas. Nadie ha querido hacer inventario.',
    ciudad_tragada: 'Shamira se hundió en una noche. En sus mercados las balanzas aún se mueven.',
    tumba_aldor: 'Los enanos tallaron la tumba para que nadie encontrara la espada. O para que ella no encontrara a nadie.',
  };

  // Lo que cada decisión deja en el mundo (las que antes no cambiaban nada).
  const h = (noticia, extra = {}) => ({ noticia, ...extra });
  const precio = (ciudad, mercancia, factor) => ({ precio: { ciudad, mercancia, factor } });
  D.huellas = {
    heredero: [null, h('En Thrakmor, un herrero sin nombre forja mejor que nadie y no quiere saber más.', precio('Thrakmor', 'armas', 0.9))],
    pozo: [h('El pozo de Kordal vuelve a dar agua: la huerta se recupera.', precio('Kordal', 'grano', 0.9)), h('Seda de araña inunda el mercado de Kordal.', precio('Kordal', 'seda_fina', 0.85))],
    boda: [h('Velmir celebra una boda aplazada y las dos casas hacen las paces.', { fama: ['Aldenmar', 20] }), h('En Velmir se murmura sobre una novia que nadie ha vuelto a ver.', { fama: ['Aldenmar', -10] })],
    secta: [h('Senvik recupera sus ahorros y reabre los molinos.', precio('Senvik', 'grano', 0.88)), h('Senvik pasa un año de hambre: alguien se llevó la caja.', precio('Senvik', 'grano', 1.2))],
    doncellas: [h('Las doncellas de Sylvanna vuelven a casa.', { fama: ['Sylvanna', 35] }), h('En Sylvanna se enseña a media voz un arte que estaba prohibido.', { fama: ['Sylvanna', -15] })],
    lenadores: [null, h('Los leñadores abren camino: la madera abunda y el bosque calla.', { fama: ['Sylvanna', -40] })],
    ciervo: [h('La regente toma nota del presagio y refuerza la guardia de Aldenmar.', { fama: ['Aldenmar', 20] }), h('El rumor del ciervo blanco dispara el precio de las armas en Aldenmar.', precio('Aldenmar', 'armas', 1.2))],
    naufragio: [h('El náufrago de Veylmar encuentra su fortuna y abre ruta nueva de especias.', precio('Veylmar', 'especias', 0.88)), h('El oro del naufragio corre por Veylmar y todo se encarece.', precio('Veylmar', 'ron', 1.2))],
    reina_pirata: [h('La reina de las islas conserva el mando y baja los peajes del ron.', precio('Bramara', 'ron', 0.88)), null],
    kraken: [h('El mar de Isenvar queda libre: las pieles y la sal vuelven a viajar.', precio('Isenvar', 'sal', 0.85)), h('El kraken hunde a la competencia de Isenvar; los fletes se disparan.', precio('Isenvar', 'sal', 1.2))],
    ciudadela: [h('Los Ancestros recuperan sus nombres y la forja de Vorgath temple como antes.', precio('Vorgath', 'armas', 0.9)), h('Lo saqueado en la ciudadela se vende en Vorgath a escondidas.', { fama: ['Dunharrow', -30] })],
    migracion: [h('Ulvargard aguanta la migración tras sus empalizadas.', { fama: ['Caldris', 30] }), h('Ulvargard nada en pieles: nunca estuvieron tan baratas.', precio('Ulvargard', 'pieles', 0.75))],
    lobo_blanco: [h('Sin el lobo blanco, Caldris duerme mejor y los pastores vuelven.', precio('Caldris', 'pieles', 0.9)), h('Dicen en Caldris que el lobo blanco ahora ronda para guardar, no para cazar.', { fama: ['Caldris', 15] })],
    princesa: [h('La corte de Aldenmar recibe a una princesa y la sucesión se complica.', { gobernante: ['Aldenmar', 'Regente Isaura, con una princesa a la sombra'] }), h('Una muchacha sin pasado abre un puesto lejos de la corte.', { fama: ['Aldenmar', -10] })],
    ninos: [h('El gremio de magos de Ulweth acoge a los niños de las velas.', precio('Ulweth', 'seda_fina', 0.95)), h('En los pueblos de Sylvanna crecen niños que encienden velas, y nadie los denuncia.', { fama: ['Sylvanna', 25] })],
    ojos: [h('Qazhar ve salir libres a los de los ojos raros.', { fama: ['Qazhar', 30] }), h('El soborno circula por Qazhar; las especias pagan peaje.', precio('Qazhar', 'especias', 1.15))],
    cartas: [h('Los nombrados en las cartas escapan a tiempo.', { fama: ['Aldenmar', 25] }), h('Las cartas se venden en Aldenmar al mejor postor. Tres casas cambian de bando.', { fama: ['Aldenmar', -25] })],
    colmillo: [h('Aldor sigue dormido y Vharak lo agradece dejando de desenterrar hierro.', precio('Vharak', 'armas', 1.15)), h('Alguien reclama el legado de Aldor y los nueve reinos afilan.', precio('Vharak', 'armas', 1.3))],
  };
})();
