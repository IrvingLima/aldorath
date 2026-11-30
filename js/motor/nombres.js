// Nombres: cada cultura suena a sí misma (§21) y las partidas antiguas se actualizan.
(function () {
  const A = (globalThis.A = globalThis.A || {});

  A.renombres = [
    ['la Fortaleza Negra', 'Drakmor'], ['Fortaleza Negra', 'Drakmor'], ['Puente Viejo', 'Kordal'], ['Forja Alta', 'Vorgath'], ['Pico de Hierro', 'Durghal'],
    ['Valle del Yunque', 'Thrakmor'], ['Claro del Alba', 'Aelwen'], ['Torre del Búho', 'Ulweth'], ['Puerto de las Especias', 'Zafhar'], ['Dunas Rojas', 'Shadur'],
    ['Campo de Sangre', 'Vharak'], ['Puerto Libre', 'Veylmar'], ['Isla del Ron', 'Bramara'], ['Roca del Pirata', 'Veylkar'], ['Puerto Helado', 'Isenvar'],
    ['Paso del Lobo', 'Ulvargard'], ['Puerto de los Lagos', 'Llymar'], ['Molino Viejo', 'Senvik'], ['Campamento del Viento', 'Veykhar'],
    ['Paso de las Manadas', 'Tharuk'], ['Valdor', 'Velmir'], ['Islas Libres', 'Veylar'],
  ];
  const PROPIOS = new Set(['nombre', 'apellido', 'blason', 'lema', 'texto', 'causa', 'lider', 'herederoNombre', 'monarca']);
  const rebautizar = (valor) => {
    const mapa = new Map(A.renombres);
    const nuevo = (x) => (mapa.has(x) ? mapa.get(x) : x);
    const andar = (v, clave) => {
      if (typeof v === 'string') return PROPIOS.has(clave) ? v : nuevo(v);
      if (Array.isArray(v)) return v.map((x) => andar(x, clave));
      if (!v || typeof v !== 'object') return v;
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [nuevo(k), andar(x, k)]));
    };
    return andar(valor, '');
  };
  A.ganchos.antes = [(s) => {
    if (s.version >= 5) return;
    s.mundo = rebautizar(s.mundo);
    if (s.personaje) s.personaje = rebautizar(s.personaje);
  }];

  // Paleta de sonidos por reino: principios, finales y apellidos de lugar u oficio.
  const cultura = (inicios, finales, apellidos) => ({ inicios, finales, apellidos });
  const C = {
    Aldenmar: cultura(['Vel', 'Al', 'Dar', 'Mar', 'Lor', 'Ama', 'Ro', 'Eva', 'Lia', 'Val'], ['dric', 'ena', 'mon', 'ra', 'dan', 'lia', 'mir', 'ard', 'ela', 'o'], ['de la Guardia', 'Valdemira', 'Piedralba', 'Armero', 'del Torneo', 'Aldarra', 'Lumbrera', 'Corcel']),
    Dunharrow: cultura(['Dur', 'Thra', 'Gor', 'Ko', 'Bru', 'Dag', 'Mor', 'Thu', 'Gha', 'Rok'], ['grim', 'da', 'rok', 'un', 'ga', 'din', 'mur', 'ka', 'ruk', 'tha'], ['Yunquerrojo', 'Vethar', 'Hondaveta', 'Brasagud', 'Durmak', 'Martillogris', 'Kharzug']),
    Sylvanna: cultura(['Ael', 'Sil', 'Na', 'Wen', 'Li', 'Thae', 'Ela', 'Ily', 'Sae', 'Lue'], ['wen', 'ith', 'ael', 'ne', 'asi', 'lin', 'eth', 'ina', 'wis', 'ana'], ['Hojaclara', 'Sylwen', 'del Claro', 'Nithael', 'Aliso', 'Lunasilva']),
    Qazhar: cultura(['Za', 'Ha', 'Sha', 'Qa', 'Ra', 'Nu', 'Aza', 'Sha', 'Ta', 'Zu'], ['hir', 'fa', 'ru', 'dun', 'zah', 'ra', 'shan', 'mur', 'qa', 'ha'], ['al-Zaf', 'Harrazan', 'Shadari', 'al-Qamar', 'Rashur', 'Zahura']),
    Varkhan: cultura(['Var', 'Dra', 'Kor', 'Gha', 'Ako', 'Va', 'Mor', 'Kha', 'Da', 'Gor'], ['zak', 'dra', 'ko', 'van', 'ra', 'ghan', 'dok', 'va', 'rak', 'na'], ['Drakov', 'de la Muralla', 'Vharkan', 'Morrak', 'Ferrogh', 'Ordakh']),
    Veylar: cultura(['Be', 'Ka', 'Mo', 'Ve', 'Ra', 'Bra', 'Ma', 'Ke', 'Vo', 'Ba'], ['ko', 'mara', 'ren', 'vo', 'ba', 'mer', 'ka', 'ro', 'bek', 'ma'], ['Sinrey', 'Quebrantamar', 'Barrilero', 'Veylan', 'Kormar', 'Malamar']),
    Caldris: cultura(['Is', 'Ul', 'Si', 'Vig', 'Sve', 'Ing', 'Ei', 'Nil', 'Gun', 'Liv'], ['en', 'var', 'vi', 'nir', 'ga', 'mo', 'sen', 'ild', 'ni', 'olf'], ['Isengard', 'Pielgris', 'del Paso', 'Nevasco', 'Ulvsen', 'Arponero']),
    Mirell: cultura(['Mi', 'Se', 'Li', 'Vi', 'Na', 'Ame', 'Si', 'Mel', 'Ner', 'Ila'], ['lia', 'ne', 'ven', 'mi', 'sa', 'rin', 'vi', 'nia', 'el', 'ma'], ['Barquero', 'Senvale', 'de los Lagos', 'Molinar', 'Llysen', 'Remanso']),
    Kharos: cultura(['Khu', 'Ur', 'Tha', 'Vek', 'Ka', 'Ra', 'Te', 'Khe', 'Va', 'Ur'], ['ra', 'tar', 'uk', 'then', 'a', 'khet', 'ur', 'sha', 'vak', 'ke'], ['Crinveloz', 'Tharuga', 'del Viento', 'Khatun', 'Casco Roto', 'Veyukh']),
  };
  A.culturas = C;
  const elegir = (rng, l) => l[Math.floor(rng() * l.length)];
  const FEMENINOS = new Set(['Alba', 'Clara', 'Elena', 'Greta', 'Irene', 'Leonor', 'Nuria', 'Sancha']);
  const MASCULINOS = new Set(['Bruno', 'Darío', 'Fermín', 'Hugo', 'Joaquín', 'Mateo', 'Octavio', 'Rodrigo']);
  // Cuando la suerte repite, se recorre toda la paleta y, agotada, se alarga el nombre.
  // Qué finales suenan a mujer en cada cultura; el resto suena a hombre.
  const FINALES_F = ['a', 'ena', 'ra', 'lia', 'ela', 'da', 'ga', 'ka', 'tha', 'wen', 'ith', 'ne', 'asi', 'ina', 'ana', 'fa', 'zah', 'qa', 'ha', 'dra', 'va', 'na', 'mara', 'ma', 'vi', 'ild', 'ni', 'mi', 'sa', 'nia', 'sha', 'ke', 'khet'];
  const delGenero = (c, genero) => {
    if (!genero) return c;
    const f = c.finales.filter((x) => FINALES_F.includes(x) === (genero === 'mujer'));
    return f.length ? { ...c, finales: f } : c;
  };
  function libre(c, rng, ocupados) {
    const total = c.inicios.length * c.finales.length;
    const salto = Math.floor(rng() * total);
    for (let i = 0; i < total; i += 1) {
      const k = (salto + i) % total;
      const n = c.inicios[k % c.inicios.length] + c.finales[Math.floor(k / c.inicios.length)];
      if (!ocupados.has(n)) return n;
    }
    for (let i = 0; i < total * c.inicios.length; i += 1) {
      const n = c.inicios[(salto + i) % c.inicios.length] + c.inicios[Math.floor(i / total) % c.inicios.length].toLowerCase() + c.finales[(salto + Math.floor(i / c.inicios.length)) % c.finales.length];
      if (!ocupados.has(n)) return n;
    }
    return `${c.inicios[salto % c.inicios.length]}${c.finales[salto % c.finales.length]} ${ocupados.size}`;
  }
  // Un nombre y un apellido de la tierra, sin repetir los prohibidos.
  A.bautizar = function (reino, rng, nombresRaza, ocupados = new Set(), apellidosVetados = new Set(), genero = null) {
    const c = delGenero(C[reino] || C.Aldenmar, genero);
    const ajenos = genero === 'mujer' ? MASCULINOS : genero === 'hombre' ? FEMENINOS : null;
    const deRaza = nombresRaza && ajenos ? nombresRaza.filter((n) => !ajenos.has(n)) : nombresRaza;
    let nombre;
    for (let i = 0; i < 40; i += 1) {
      nombre = deRaza && deRaza.length && rng() < 0.3 ? elegir(rng, deRaza) : elegir(rng, c.inicios) + elegir(rng, c.finales);
      if (!ocupados.has(nombre)) break;
    }
    if (ocupados.has(nombre)) nombre = libre(c, rng, ocupados);
    let apellido;
    for (let i = 0; i < 12; i += 1) {
      apellido = elegir(rng, c.apellidos);
      if (!apellidosVetados.has(apellido)) break;
    }
    return { nombre, apellido };
  };
})();
