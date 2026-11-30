// Prehistoria con semilla: tres eras, quince sucesos, y cada uno deja un resto que se puede tocar.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const W = A.mundo;
  const H = (A.prehistoria = {});

  H.ERAS = [['La era sin coronas', -900, -640], ['La era de las hogueras', -630, -420], ['La era de las primeras forjas', -410, -230]];
  // Por tipo: título, relato, versión que lo contradice y resto que deja. $F figura, $C ciudad, $R reino, $O otro reino.
  const TIPOS = {
    Fundación: [['La primera piedra de $C', '$F levanta cuatro muros donde hoy está $C y jura que nadie dormirá fuera.', 'Los archivos dicen que $F solo encontró las murallas ya hechas.', 'apellido']],
    Guerra: [['La guerra de $C', '$R y $O se desangran un invierno entero por los pasos de $C. $F manda a los últimos.', 'En $O cuentan que $F abrió las puertas por una bolsa de oro.', 'enemistad']],
    Descubrimiento: [['El hallazgo de $F', 'Cavando un pozo en $C, $F saca algo que no hizo mano conocida.', 'Los bardos dicen que $F lo robó de una tumba.', 'reliquia']],
    Catástrofe: [['La noche que ardió $C', 'El fuego se come $C entera. $F salva a los niños por el río.', 'Una carta antigua asegura que $F prendió la primera casa.', 'ruina']],
    Renacimiento: [['El regreso a $C', 'Tres generaciones después, los nietos de $F vuelven a encender las hogueras de $C.', null, 'festividad']],
    Colapso: [['El fin de la casa de $F', 'La familia de $F pierde $C en una sola cosecha y nadie vuelve a gobernarla así.', 'Hay quien sostiene que $F entregó las llaves por su propia voluntad.', 'ruina']],
    Contacto: [['El primer trato de $C', 'Gentes de $O llegan a $C con sal y sin armas. $F aprende su lengua.', null, 'apellido']],
    Ritual: [['El voto de $C', '$F promete en $C una noche de luces cada año si cesa la fiebre.', 'Los clérigos niegan que hubiera fiebre alguna.', 'festividad']],
  };
  const RELIQUIAS = ['Cuenco', 'Anillo', 'Cuerno', 'Tablilla', 'Broche', 'Cetro', 'Espejo', 'Silbato'];

  function azarDe(semilla) {
    let n = (semilla % 2147483646) + 1;
    return () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
  }
  const cache = new Map();
  H.generar = function (semilla) {
    if (cache.has(semilla)) return cache.get(semilla);
    const rng = azarDe(semilla);
    for (let i = 0; i < 8; i += 1) rng();
    const elegir = (l) => l[Math.floor(rng() * l.length)];
    const tipos = Object.keys(TIPOS);
    const bolsa = [...tipos, ...tipos.slice(0, 7)].sort(() => rng() - 0.5);
    const libres = Object.keys(D.ciudades).sort(() => rng() - 0.5);
    const sucesos = [];
    H.ERAS.forEach(([era, desde, hasta], i) => {
      for (let k = 0; k < 5; k += 1) {
        const tipo = bolsa.pop();
        const ciudad = libres.pop();
        const reino = D.ciudades[ciudad].reino;
        const otro = elegir(Object.keys(D.reinosInfo).filter((r) => r !== reino));
        const b = A.bautizar(reino, rng);
        const figura = `${b.nombre} ${b.apellido}`;
        const [titulo, texto, otra, resto] = elegir(TIPOS[tipo]);
        const poner = (t) => t && t.replace(/\$F/g, figura).replace(/\$C/g, ciudad).replace(/\$R/g, reino).replace(/\$O/g, otro);
        const nombres = {
          apellido: b.apellido, enemistad: `la rencilla entre ${reino} y ${otro}`, reliquia: `${elegir(RELIQUIAS)} de ${b.nombre}`,
          ruina: `las ruinas de ${b.apellido}`, festividad: `la Vela de ${b.nombre}`,
        };
        sucesos.push({
          id: `p${i}${k}`, era, anio: desde + Math.round(((hasta - desde) * (k + rng() * 0.8)) / 5), tipo, titulo: poner(titulo), texto: poner(texto), otra: poner(otra),
          figura, ciudad, reino, otro, resto: { tipo: resto, nombre: nombres[resto], dia: 1 + Math.floor(rng() * 120) },
        });
      }
    });
    cache.set(semilla, sucesos);
    return sucesos;
  };
  H.de = (s) => H.generar(s.mundo.semilla);

  A.ganchos.mundo.push((s) => {
    const m = s.mundo;
    m.semilla = Number.isInteger(m.semilla) && m.semilla > 0 ? m.semilla : 1 + Math.floor(Math.random() * 2000000000);
    m.codice = m.codice || {};
    m.codice.eventos = m.codice.eventos || {};
    m.codice.reliquias = m.codice.reliquias || {};
  });
  A.ganchos.completar.push((p) => { p.ruinas = p.ruinas || {}; });

  H.conocido = (s, id) => Boolean(s.mundo.codice.eventos[id]);
  H.descubrir = function (s, suceso) {
    if (!suceso || H.conocido(s, suceso.id)) return false;
    s.mundo.codice.eventos[suceso.id] = s.mundo.dia;
    return true;
  };
  // Algo del pasado que todavía se puede visitar en esta ciudad.
  H.restoEn = (s, ciudad) => H.de(s).find((e) => e.ciudad === ciudad) || null;
  H.puedeVisitar = (s) => {
    const p = s.personaje;
    const e = p && H.restoEn(s, p.ciudad);
    return Boolean(e && !p.ruinas[e.id] && !p.expedicion);
  };
  H.visitar = function (s) {
    const p = s.personaje;
    if (!H.puedeVisitar(s)) return null;
    const e = H.restoEn(s, p.ciudad);
    p.ruinas[e.id] = s.mundo.dia;
    H.descubrir(s, e);
    J.pasarHoras(s, 3);
    const premio = 40 + Math.floor(P.xpParaSubir(p.nivel) * 0.04);
    const r = P.ganarXP(p, premio);
    let extra = '';
    if (e.resto.tipo === 'reliquia') {
      s.mundo.codice.reliquias[e.id] = e.resto.nombre;
      P.agregar(p, 'sello', 1);
      extra = ` Encuentras el ${e.resto.nombre} y un sello antiguo.`;
    } else if (e.resto.tipo === 'festividad') {
      W.ganarFama(s, W.reinoDe(p.ciudad), 5);
      extra = ' Enciendes una vela como manda la costumbre y los vecinos lo ven.';
    } else if (e.resto.tipo === 'ruina') {
      p.cobre += 60;
      extra = ' Entre los cascotes hay unas monedas viejas.';
    }
    J.diario(s, `Sigues el rastro de «${e.titulo}».`);
    return { texto: `${e.texto}${extra} (+${r.xp} de experiencia, anotado en el Códice).`, subidas: r.subidas };
  };
  // Las rencillas antiguas todavía mueven el precio del hierro afilado.
  const precio = W.precioBase;
  W.precioBase = function (s, id, c) {
    const v = precio(s, id, c);
    if (id !== 'armas' || !s.mundo.semilla) return v;
    const reino = W.reinoDe(c);
    return H.de(s).some((e) => e.resto.tipo === 'enemistad' && (e.reino === reino || e.otro === reino)) ? Math.round(v * 1.08) : v;
  };
  // Los apellidos antiguos siguen vivos en su ciudad.
  A.ganchos.nacer.push((s) => {
    if (s.mundo.apellidosViejos) return;
    s.mundo.apellidosViejos = true;
    H.de(s).filter((e) => e.resto.tipo === 'apellido').forEach((e) => {
      Object.values(s.mundo.personas).filter((x) => !x.jugador && !x.muerto && !x.realeza && x.ciudad === e.ciudad && !x.padres.length).slice(0, 2)
        .forEach((x) => { if (!s.personaje || x.apellido !== s.personaje.apellido) x.apellido = e.resto.nombre; });
    });
  });
})();
