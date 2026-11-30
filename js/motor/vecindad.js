// La vecindad: rutinas que se aprenden yendo, relaciones que se cuentan y ciudades con agenda.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const J = A.juego;
  const T = A.tiempo;
  const W = A.mundo;
  const L = A.legado;
  const V = A.vida;
  const elegir = (rng, l) => l[Math.floor(rng() * l.length)];

  A.ganchos.completar.push((p) => { p.rumores = p.rumores || {}; });

  V.lugares.campo = 'En las afueras';

  // ───── Rutina: franja a franja, con su día distinto ─────
  const DEL_OFICIO = { Herrero: 'taller', Alquimista: 'taller', Joyero: 'taller', Leñador: 'campo', Minero: 'campo', Peletero: 'campo', Pescador: 'campo', Herbolario: 'campo', Cocinero: 'mercado', Mercader: 'mercado' };
  const TECHADO = { plaza: true, campo: true, arena: true };
  V.rutina = function (x) {
    V.animar(x);
    const n = T.mezcla(`${x.id}rutina`);
    const de = (lista, k = 0) => lista[(n >> k) % lista.length];
    const manana = x.ambicion === 'gloria' || x.ambicion === 'revancha' ? 'gremio' : x.ambicion === 'fe' ? 'templo' : x.ambicion === 'fortuna' ? 'mercado' : DEL_OFICIO[x.oficio] || 'plaza';
    const tarde = x.ambicion === 'gloria' || x.ambicion === 'revancha' ? de(['arena', 'gremio', 'plaza'], 2) : de(['mercado', 'plaza', DEL_OFICIO[x.oficio] || 'plaza', 'plaza'], 3);
    return { manana, tarde, noche: de(['casa', 'taberna', 'casa'], 4), libre: { dia: n % 7, lugar: de(['taberna', 'templo', 'plaza'], 5) } };
  };

  // Cada ciudad tiene una cita fija a la semana.
  const CITAS = [
    { nombre: 'Noche de taberna', lugar: 'taberna', desde: 18, hasta: 23 }, { nombre: 'Mercado grande', lugar: 'mercado', desde: 9, hasta: 15 },
    { nombre: 'Rito de la semana', lugar: 'templo', desde: 8, hasta: 12 }, { nombre: 'Combates de patio', lugar: 'arena', desde: 15, hasta: 19 },
    { nombre: 'Baile en la plaza', lugar: 'plaza', desde: 18, hasta: 23 },
  ];
  V.cita = (ciudad) => {
    const n = T.mezcla(`${ciudad}cita`);
    return { ...CITAS[n % CITAS.length], dia: (n >> 3) % 7 };
  };
  const diaSemana = (s) => (s.mundo.dia - 1) % 7;
  V.citaAhora = (s, ciudad) => {
    const c = V.cita(ciudad);
    return c.dia === diaSemana(s) && s.mundo.hora >= c.desde && s.mundo.hora < c.hasta ? c : null;
  };

  const base = V.lugar;
  V.lugar = function (s, x) {
    const h = s.mundo.hora;
    if (x.herido > 0 || h >= 23 || h < 6) return base(s, x);
    const dia = diaSemana(s);
    const dado = T.mezcla(`${x.id}r${s.mundo.dia}`);
    if (W.festivalHoy(s.mundo.dia)) return dado % 3 ? 'plaza' : 'taberna';
    if (V.citaAhora(s, x.ciudad) && dado % 3) return V.cita(x.ciudad).lugar;
    if (dia === 6 && dado % 4) return dado % 2 ? 'plaza' : 'mercado';
    if (dia === 0 && h < 12 && dado % 4 === 1) return 'templo';
    const r = V.rutina(x);
    let lugar = h < 13 ? r.manana : h < 19 ? r.tarde : r.noche;
    if (r.libre.dia === dia && h >= 13) lugar = r.libre.lugar;
    if (TECHADO[lugar] && ['lluvia', 'tormenta', 'nieve', 'arena'].includes(T.clima(s, x.ciudad))) lugar = h >= 13 ? 'taberna' : 'casa';
    return lugar;
  };
  // Una pista para encontrar a quien buscas.
  V.pista = function (x) {
    const r = V.rutina(x);
    const en = (l) => V.lugares[l].toLowerCase();
    const dia = r.manana === r.tarde ? `${en(r.manana)} de la mañana a la tarde` : `${en(r.manana)} por la mañana y ${en(r.tarde)} por la tarde`;
    return `Suele estar ${dia}. Cada ${D.diasSemana[r.libre.dia]}, ${en(r.libre.lugar)}.`;
  };

  // ───── Rumores: cada relación se puede descubrir ─────
  const FRASES = {
    pareja: ['Dicen que $A y $B discutieron anoche hasta que se apagó la vela.', '$A y $B llevan una temporada que no se les ve separados.', 'En el pozo comentan que en casa de $A y $B se ahorra para ampliar el tejado.'],
    bien: ['$A le fía a $B, y $A no fía a nadie.', 'A $A y $B se les ha visto planear algo a media voz.', '$B sacó a $A de un apuro y todavía no ha querido cobrarlo.'],
    mal: ['$A jura que $B le debe dinero desde la última cosecha.', 'No sientes a $A cerca de $B: la última vez volaron las jarras.', '$B va contando cosas de $A que más le valdría callar.'],
  };
  V.lazos = (s, x) => {
    const l = [];
    const m = s.mundo.personas;
    if (x.pareja && m[x.pareja] && !m[x.pareja].muerto && !m[x.pareja].jugador) l.push({ otro: m[x.pareja], tipo: 'pareja' });
    Object.entries(x.vinculos || {}).forEach(([id, v]) => {
      if (id !== x.pareja && Math.abs(v) >= 25 && m[id] && !m[id].muerto) l.push({ otro: m[id], tipo: v > 0 ? 'bien' : 'mal' });
    });
    return l;
  };
  const clave = (a, b) => [a, b].sort().join('~');
  V.rumoresDe = (s, id) => Object.entries(s.personaje.rumores).filter(([k]) => k.split('~').includes(id)).map(([, r]) => r.texto);

  const hablar = V.hablar;
  V.hablar = function (s, id, tema, rng = Math.random) {
    const texto = hablar(s, id, tema, rng);
    if (texto === null || tema !== 'rumores') return texto;
    const p = s.personaje;
    const x = s.mundo.personas[id];
    const nuevos = V.lazos(s, x).filter((l) => !p.rumores[clave(id, l.otro.id)]);
    if (!nuevos.length || rng() >= 0.6) return texto;
    const l = elegir(rng, nuevos);
    const frase = elegir(rng, FRASES[l.tipo]).replace(/\$A/g, x.nombre).replace(/\$B/g, l.otro.nombre);
    p.rumores[clave(id, l.otro.id)] = { dia: s.mundo.dia, texto: frase };
    // La libreta no crece sin límite.
    const claves = Object.keys(p.rumores);
    if (claves.length > 60) delete p.rumores[claves[0]];
    return `«${frase}»`;
  };

  // ───── El mundo pasa sin ti: sucesos de ciudad ─────
  const SUCESOS = [
    'Arde un cobertizo en $C y media ciudad hace cadena de cubos.', 'Llega a $C una compañía de titiriteros.', 'Desaparece la caja del gremio en $C; nadie ha visto nada.',
    'El pozo viejo de $C vuelve a dar agua.', 'Una caravana acampa a las puertas de $C y trae noticias raras.', 'En $C se celebra un funeral al que acude hasta quien no tenía que ir.',
    'Riña en la taberna de $C: tres mesas rotas y ningún culpable.', 'Un lobo ronda los corrales de $C.',
  ];
  A.ganchos.dia.push((s, { rng }) => {
    if (!s.mundo.poblado || rng() >= 0.22) return;
    const c = s.personaje && rng() < 0.4 ? s.personaje.ciudad : elegir(rng, Object.keys(D.ciudades));
    V.contar(s, c, elegir(rng, SUCESOS).replace('$C', c));
  });
})();
