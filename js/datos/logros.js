// Más logros, en cinco familias, y todos pagan algo.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const vivo = (f) => (s) => Boolean(s.personaje && f(s.personaje, s));
  const suma = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const bestias = (s) => Object.keys(s.mundo.codice.bestias || {}).filter((id) => id !== 'rival' && !id.startsWith('maestro'));
  const abatidas = (s) => suma(s.mundo.codice.bestias);
  const descendientes = (s) => {
    const p = s.personaje;
    const gente = s.mundo.personas;
    const baja = (x, n) => n < 8 && x.padres.some((id) => id === p.personaId || (gente[id] && baja(gente[id], n + 1)));
    return Object.values(gente).filter((x) => baja(x, 0)).length;
  };

  // Todo enemigo entra en el triángulo: los ágiles como pícaros, el resto como guerreros.
  Object.entries(D.enemigos).forEach(([id, e]) => { if (!e.arquetipo && !/^(maestro|jm_|rival)/.test(id)) e.arquetipo = e.agilidad > (e.armadura || 0) ? 'picaro' : 'guerrero'; });
  // Las fieras heridas pelean con furia.
  ['oso', 'alfa', 'troll', 'reytroll', 'colmilloroto', 'golem', 'grifo', 'mordek'].forEach((id) => { if (D.enemigos[id]) D.enemigos[id].furia = true; });

  D.familiasLogro = { combate: 'Combate', familia: 'Familia', comercio: 'Comercio', exploracion: 'Exploración', rarezas: 'Rarezas' };
  const anteriores = {
    primera: 'combate', rango_c: 'combate', rango_s: 'combate', rango_ss: 'combate', nivel10: 'combate', nivel40: 'combate', torneo: 'combate', dragon: 'combate', jefe: 'combate', seis: 'combate',
    boda: 'familia', hijo: 'familia', vidas: 'familia', senor: 'familia', rey: 'familia', rico: 'comercio', obra: 'comercio', oficio: 'comercio',
    viajero: 'exploracion', mundo: 'exploracion', mazmorra: 'exploracion', mazmorras: 'exploracion', codice: 'exploracion', historias: 'exploracion',
  };
  D.logros.forEach((l) => { l.familia = anteriores[l.id] || 'rarezas'; l.premio = l.premio || 300; });

  const nuevo = (familia, id, nombre, texto, premio, cumple) => D.logros.push({ id, nombre, texto, cumple, familia, premio });
  const combate = [
    ['v10', 'Mano probada', 10, 200], ['v50', 'Curtido', 50, 800], ['v150', 'Hierro viejo', 150, 2000], ['v400', 'Canción de taberna', 400, 6000],
  ];
  combate.forEach(([id, n, v, premio]) => nuevo('combate', id, n, `Gana ${v} contratos.`, premio, vivo((p) => p.victorias >= v)));
  nuevo('combate', 'b100', 'Cien colas', 'Abate 100 criaturas.', 600, (s) => abatidas(s) >= 100);
  nuevo('combate', 'b500', 'Azote de los caminos', 'Abate 500 criaturas.', 2500, (s) => abatidas(s) >= 500);
  nuevo('combate', 'duelos', 'Arena conocida', 'Gana 10 duelos en la arena.', 600, vivo((p) => p.arena.victorias >= 10));
  nuevo('combate', 'tecnica5', 'Dominio', 'Lleva una técnica al rango V.', 3000, vivo((p) => Object.values(p.tecnicas).some((t) => t.usos >= 150)));
  nuevo('combate', 'rama2', 'Dos sendas', 'Completa dos ramas de tu clase.', 1500, vivo((p) => p.ramas.length >= 2));

  nuevo('familia', 'amigo', 'Alguien en quien confiar', 'Alcanza 60 de afinidad con alguien.', 150, vivo((p) => Object.values(p.afinidad).some((n) => n >= 60)));
  nuevo('familia', 'amigos5', 'Mesa llena', 'Ten cinco personas con 40 de afinidad o más.', 500, vivo((p) => Object.values(p.afinidad).filter((n) => n >= 40).length >= 5));
  nuevo('familia', 'hijos3', 'Casa ruidosa', 'Ten tres descendientes.', 1500, vivo((p, s) => descendientes(s) >= 3));
  nuevo('familia', 'nietos', 'Tercera generación', 'Ten un nieto o nieta.', 3000, vivo((p, s) => {
    const hijos = A.legado.hijos(s, p.personaId);
    return hijos.some((h) => A.legado.hijos(s, h.id).length);
  }));
  nuevo('familia', 'casa', 'Techo propio', 'Compra una casa.', 200, vivo((p) => Object.keys(p.casas).length >= 1));
  nuevo('familia', 'casas3', 'Tres puertas', 'Ten casa en tres ciudades.', 1200, vivo((p) => Object.keys(p.casas).length >= 3));
  nuevo('familia', 'compas', 'No caminas sin compañía', 'Lleva dos compañeros.', 400, vivo((p) => p.companeros.length >= 2));
  nuevo('familia', 'leal', 'Hasta el final', 'Un compañero llega a 90 de lealtad.', 900, vivo((p) => p.companeros.some((c) => c.lealtad >= 90)));
  nuevo('familia', 'gen3', 'Dinastía', 'Juega la tercera vida de un mismo mundo.', 1500, (s) => Boolean(s.personaje) && s.mundo.vidas.length >= 2);

  [['venta1', 'Primer trato', 1, 50], ['venta100', 'Puesto conocido', 100, 500], ['venta500', 'Mano de mercader', 500, 2000]]
    .forEach(([id, n, v, premio]) => nuevo('comercio', id, n, `Vende ${v} objetos en la plaza.`, premio, vivo((p) => suma(p.ventas) >= v)));
  [['trato1', 'Con beneficio', 500, 200], ['trato2', 'Rutas propias', 20000, 1500], ['trato3', 'Casa comercial', 100000, 6000]]
    .forEach(([id, n, v, premio]) => nuevo('comercio', id, n, `Gana ${v} cobres comerciando.`, premio, vivo((p) => (p.gananciaComercio || 0) >= v)));
  nuevo('comercio', 'caravana', 'Caravanero', 'Cumple una caravana con historia.', 1000, (s) => Object.keys(s.mundo.caravanas || {}).length >= 1);
  nuevo('comercio', 'caravanas', 'Las tres rutas', 'Cumple las tres caravanas.', 5000, (s) => Object.keys(s.mundo.caravanas || {}).length >= 3);
  nuevo('comercio', 'rico2', 'Arcas hondas', 'Reúne 100 coronas.', 5000, vivo((p) => p.cobre >= 1000000));

  nuevo('exploracion', 'c3', 'Fuera de casa', 'Visita 3 ciudades.', 100, vivo((p) => p.visitadas.length >= 3));
  nuevo('exploracion', 'recolecta', 'Manos de tierra', 'Sal 25 veces a recolectar.', 400, vivo((p) => p.contadores && p.contadores.recolectas >= 25));
  nuevo('exploracion', 'viajes', 'Suelas gastadas', 'Haz 30 viajes.', 900, vivo((p) => p.contadores && p.contadores.viajes >= 30));
  nuevo('exploracion', 'ruina1', 'Bajo el polvo', 'Visita un rastro del pasado.', 150, vivo((p) => Object.keys(p.ruinas || {}).length >= 1));
  nuevo('exploracion', 'ruina8', 'Anticuario', 'Visita ocho rastros del pasado.', 1500, vivo((p) => Object.keys(p.ruinas || {}).length >= 8));
  nuevo('exploracion', 'eras', 'Memoria del mundo', 'Descubre los quince sucesos de la prehistoria.', 6000, (s) => Object.keys(s.mundo.codice.eventos || {}).length >= 15);
  nuevo('exploracion', 'reliquias', 'Vitrina', 'Reúne todas las reliquias antiguas de tu mundo.', 3000, (s) => {
    const todas = A.prehistoria.de(s).filter((e) => e.resto.tipo === 'reliquia');
    return todas.length > 0 && todas.every((e) => s.mundo.codice.reliquias[e.id]);
  });
  nuevo('exploracion', 'bestiario', 'Media fauna', 'Conoce 30 criaturas distintas.', 1500, (s) => bestias(s).length >= 30);

  nuevo('rarezas', 'rumores', 'Orejas largas', 'Descubre diez rumores entre vecinos.', 500, vivo((p) => Object.keys(p.rumores || {}).length >= 10));
  nuevo('rarezas', 'racha7', 'Siete amaneceres', 'Vuelve siete días seguidos.', 1000, (s) => Boolean(s.mundo.habito && s.mundo.habito.mejor >= 7));
  nuevo('rarezas', 'hierro', 'Sin mercar el filo', 'Cumple el reto Dinastía de hierro.', 3000, vivo((p) => p.reto && p.reto.cumplido));
  nuevo('rarezas', 'longevo', 'Canas', 'Cumple 60 años.', 2000, vivo((p, s) => A.tiempo.edad(s) >= 60));
  nuevo('rarezas', 'charlatan', 'Lengua suelta', 'Conversa 100 veces.', 600, vivo((p) => p.contadores && p.contadores.charlas >= 100));
})();
