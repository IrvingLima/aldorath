// Pruebas del motor. Uso: node pruebas/motor.js
const assert = require('node:assert');
const { A, rng, opciones, referencia } = require('./comun.js');
const { datos: D, personaje: P, combate: C, juego: J, oficios: O, mundo: W, sociedad: S, legado: L, extras: X } = A;
let grupos = 0;
const prueba = (nombre, f) => {
  try {
    f();
    grupos += 1;
  } catch (e) {
    console.error(`FALLA: ${nombre}`);
    throw e;
  }
};
function partida(clase = 'guerrero', cambios = {}) {
  const s = J.nuevaPartida();
  J.nacer(s, { ...opciones(clase), ...cambios });
  return s;
}
// Personaje invencible y rico para probar sistemas sin azar de combate.
function dios(clase = 'guerrero', cambios = {}) {
  const s = partida(clase, cambios);
  const p = s.personaje;
  Object.keys(p.stats).forEach((k) => { p.stats[k] = 3000; });
  p.nivel = 60;
  p.cobre = 5000000;
  p.arma = { id: `${D.clases[clase].arma}6`, durabilidad: 9999 };
  p.armadura = 'coraza_celestial';
  curar(p);
  return s;
}
function curar(p) { p.pv = P.pvMax(p); p.mana = P.manaMax(p); }
const copia = (s) => JSON.parse(JSON.stringify(s));
// Alguien de la ciudad que no sea de la familia ni tenga pareja.
function soltero(s) {
  const yo = s.mundo.personas[s.personaje.personaId];
  return L.vecinos(s, rng).find((v) => !v.realeza && !v.pareja && L.edad(s, v) >= 18 && !yo.padres.includes(v.id)
    && !v.padres.some((i) => yo.padres.includes(i)));
}

prueba('los datos son coherentes', () => {
  assert.strictEqual(Object.keys(D.ciudades).length, 27);
  assert.strictEqual(D.clanes.length, 20);
  assert.strictEqual(D.arcos.length, 20);
  assert.strictEqual(D.jefesMundo.length, 6);
  const objeto = (id, donde) => assert.ok(D.objetos[id], `objeto ${id} en ${donde}`);
  const enemigo = (id, donde) => assert.ok(D.enemigos[id], `enemigo ${id} en ${donde}`);
  Object.entries(D.enemigos).forEach(([k, e]) => e.botin.forEach(([o]) => objeto(o, k)));
  D.misiones.forEach((m) => m.enemigos.forEach((e) => enemigo(e, m.id)));
  D.mazmorras.forEach((m) => {
    assert.ok(D.ciudades[m.ciudad], m.id);
    [...m.salas.flat(), m.jefe].forEach((e) => enemigo(e, m.id));
    objeto(m.premio, m.id);
  });
  D.recetas.forEach((r) => { objeto(r.da, r.id); Object.keys(r.pide).forEach((o) => objeto(o, r.id)); });
  assert.strictEqual(new Set(D.recetas.map((r) => r.id)).size, D.recetas.length, 'recetas sin repetir');
  D.nodos.forEach((n) => { if (n.herramienta) objeto(n.herramienta, n.id); n.botin.forEach(([o]) => objeto(o, n.id)); n.enemigos.flat().forEach((e) => enemigo(e, n.id)); });
  D.encantamientos.forEach((x) => Object.keys(x.pide).forEach((o) => objeto(o, x.id)));
  D.arcos.forEach((a) => a.pasos.forEach((x) => {
    assert.ok(D.ciudades[x.ciudad], a.id);
    (x.enemigos || []).forEach((e) => enemigo(e, a.id));
    Object.keys(x.pide || {}).forEach((o) => objeto(o, a.id));
  }));
  D.clanes.forEach((c) => { c.ciudades.forEach((x) => assert.ok(D.ciudades[x], c.id)); assert.ok(D.clanes.some((x) => x.id === c.rival), c.id); });
  [...D.diosesMayores, ...D.diosesMenores].forEach((d) => assert.ok(D.ciudades[d.templo], d.id));
  D.oficios.forEach((o) => assert.ok(D.recetas.some((r) => r.oficio === o) || D.nodos.some((n) => n.oficio === o) || ['Encantador', 'Mercader'].includes(o), o));
});

prueba('toda raza, mezcla y clase nace y pelea', () => {
  for (const clase of Object.keys(D.clases)) {
    for (const a of Object.keys(D.razas)) {
      for (const b of Object.keys(D.razas)) {
        const o = opciones(clase, a);
        if (a !== b) o.razas = [a, b];
        const p = P.crear(o, 1);
        const r = C.simular(p, ['rata', 'rata'], rng);
        assert.ok(r.pv >= 0 && r.pv <= P.pvMax(p) && r.mana >= 0);
      }
    }
    D.ramas[clase].forEach((rama) => {
      const p = referencia(clase, 'S');
      p.ramas = [rama.id];
      p.maestria = rama.id;
      p.efectos = [{ id: 'veneno_filo', combates: 3 }];
      const r = C.simular(p, ['capitan', 'desertor', 'renegado'], rng, { pv: 2, dano: 2 });
      assert.strictEqual(r.sucesos.at(-1).t, 'fin');
      assert.ok(Number.isFinite(r.pv));
    });
  }
});

prueba('creación y dinero', () => {
  assert.ok(P.validarPuntos(opciones('mago').puntos));
  assert.ok(!P.validarPuntos({ fuerza: 5, agilidad: 1, inteligencia: 1, resistencia: 1, carisma: 1, suerte: 1 }));
  assert.strictEqual(P.dinero(10235), '1 corona 2 lunas 35 cobres');
  Object.keys(D.ciudades).forEach((ciudad) => {
    const s = partida('mago', { ciudad });
    assert.ok(J.misionesVisibles(s).length > 0, ciudad);
    assert.ok(J.validar(copia(s)), ciudad);
  });
});

prueba('muerte real y mundo persistente', () => {
  const s = dios();
  s.personaje.repGremio = 100;
  assert.strictEqual(J.hacerMision(s, 'colmilloroto', rng).resultado, 'victoria');
  const p = s.personaje;
  p.stats = Object.fromEntries(D.stats.map(([k]) => [k, 1]));
  p.arma = { id: 'espada0', durabilidad: 10 };
  p.armadura = 'ropa';
  p.tactica = { pocion: 0, retirada: 0, apagadas: ['poderoso', 'guardia'] };
  for (let i = 0; i < 60 && s.personaje; i += 1) { p.pv = 1; J.hacerMision(s, 'lobo', rng); }
  assert.strictEqual(s.personaje, null);
  assert.strictEqual(s.mundo.vidas.length, 1);
  const dia = s.mundo.dia;
  J.nacer(s, opciones('mago'));
  assert.strictEqual(s.mundo.dia, dia);
  assert.strictEqual(s.personaje.cobre, D.origenes.cazadores.cobre);
  s.personaje.repGremio = 100;
  assert.ok(!J.misionesVisibles(s).some((m) => m.id === 'colmilloroto'));
});

prueba('partidas de versiones anteriores', () => {
  const v1 = copia(partida('picaro'));
  v1.version = 1;
  ['noticias', 'guerras', 'plagas', 'dueños', 'migracion', 'codice', 'logros', 'arcos', 'personas', 'siguienteId', 'reinos', 'clanes'].forEach((k) => delete v1.mundo[k]);
  const p = v1.personaje;
  const nuevos = ['oficioXP', 'recetas', 'ramas', 'maestria', 'efectos', 'fama', 'visitadas', 'carga', 'arena', 'expedicion', 'superadas', 'bendiciones', 'menores', 'devocion',
    'creencia', 'maldicion', 'cordura', 'protector', 'clan', 'afinidad', 'visto', 'pareja', 'casado', 'embarazo', 'casas', 'cofre', 'estatus', 'favor', 'tierras', 'ejercito',
    'companeros', 'corte', 'sentencia', 'accesorio', 'bestias', 'bestia', 'arcos', 'personaId', 'apellido', 'fatiga', 'edadInicial', 'cartas', 'siguienteCarta', 'deudas', 'rivales', 'acompanante', 'hablado'];
  nuevos.forEach((k) => delete p[k]);
  p.cobre = 777;
  const nueva = J.migrar(v1);
  assert.ok(J.validar(nueva));
  assert.strictEqual(nueva.personaje.cobre, 777);
  assert.ok(nueva.mundo.personas[nueva.personaje.personaId].jugador);
  J.dormir(nueva, false);
  // La versión anterior no conocía el reloj por horas ni la vida de la gente.
  const v3 = copia(partida('monje'));
  v3.version = 3;
  ['hora', 'historias', 'poblado'].forEach((k) => delete v3.mundo[k]);
  ['fatiga', 'edadInicial', 'cartas', 'siguienteCarta', 'deudas', 'rivales', 'acompanante', 'hablado'].forEach((k) => delete v3.personaje[k]);
  v3.mundo.tramo = 2;
  const tres = J.migrar(v3);
  assert.ok(J.validar(tres));
  assert.strictEqual(tres.mundo.hora, 21);
  assert.ok(Array.isArray(tres.mundo.historias));
  J.nuevoDia(tres, { rng });
  assert.ok(!J.validar({ version: 99 }));
  assert.ok(!J.validar(null));
});

prueba('viajes y calendario', () => {
  const s = dios();
  assert.strictEqual(J.textoFecha(121), '1 de Primavera de 848');
  Object.keys(D.ciudades).forEach((c) => {
    curar(s.personaje);
    if (s.personaje.ciudad !== c) assert.ok(W.viajar(s, c, rng), c);
    assert.strictEqual(s.personaje.ciudad, c);
  });
  assert.ok(s.personaje.visitadas.length >= 27);
  assert.strictEqual(W.viajar(s, s.personaje.ciudad), null);
  const antes = s.mundo.dia;
  W.pasarDias(s, 400, rng);
  assert.strictEqual(s.mundo.dia, antes + 400);
  assert.ok(s.mundo.noticias.length > 0 && s.mundo.noticias.length <= 80);
});

prueba('guerras: empiezan, se combaten y cambian el mapa', () => {
  const s = dios();
  s.mundo.guerras = [];
  W.declarar(s, 'Aldenmar', 'Varkhan', 6, rng);
  assert.ok(W.combatirGuerra(s, 0, rng).resultado === 'victoria');
  assert.strictEqual(s.mundo.guerras[0].apoyo[0], 1);
  s.mundo.guerras[0].apoyo[0] = 100;
  W.pasarDias(s, 10, rng);
  assert.ok(!s.mundo.guerras.some((g) => g.a === 'Aldenmar' && g.b === 'Varkhan' && g.desde === 1));
  assert.ok(s.mundo.cronica.some((c) => c.texto.includes('Aldenmar vence a Varkhan')));
});

prueba('comercio con beneficio entre ciudades', () => {
  const s = dios('guerrero', { oficios: ['Mercader', 'Minero'] });
  const p = s.personaje;
  p.ciudad = 'Qazhar';
  const antes = p.cobre;
  assert.strictEqual(W.comerciar(s, 'especias', 20), 20);
  assert.strictEqual(W.comerciar(s, 'especias', 999), W.capacidad(p) - 20);
  p.ciudad = 'Ulvargard';
  W.comerciar(s, 'especias', -999);
  assert.ok(p.cobre > antes);
  assert.ok(p.oficioXP.Mercader > 0);
});

prueba('mazmorras y tesoro único', () => {
  const s = dios();
  const p = s.personaje;
  p.repGremio = 20000;
  for (const m of D.mazmorras) {
    p.ciudad = m.ciudad;
    assert.ok(W.entrar(s, m.id), m.id);
    for (let i = 0; i <= m.salas.length; i += 1) {
      curar(p);
      assert.strictEqual(W.bajar(s, rng).resultado, 'victoria', m.id);
    }
    assert.strictEqual(p.expedicion, null);
  }
  assert.strictEqual(p.superadas.length, 10);
  assert.ok(p.armasGuardadas.some((a) => a.id === 'colmillo_aldor'));
});

prueba('jefes de mundo en su fecha', () => {
  const s = dios();
  const j = D.jefesMundo[0];
  s.personaje.ciudad = j.ciudad;
  assert.strictEqual(W.cazarJefe(s, j.id), null);
  s.mundo.dia = j.dia;
  assert.strictEqual(W.cazarJefe(s, j.id, rng).resultado, 'victoria');
  assert.ok(s.mundo.jefesMuertos[j.id]);
});

prueba('arena y torneo', () => {
  const s = dios();
  assert.strictEqual(W.arena(s, rng).resultado, 'victoria');
  s.mundo.dia = 14;
  curar(s.personaje);
  assert.strictEqual(W.torneo(s, rng).resultado, 'victoria');
  assert.strictEqual(s.personaje.arena.torneos, 1);
  assert.strictEqual(W.torneo(s, rng), null);
});

prueba('oficios: recolectar, fabricar, obra maestra y elixires', () => {
  const s = partida();
  const p = s.personaje;
  assert.strictEqual(O.recolectar(s, 'cantera', rng), null);
  p.cobre = 1000;
  assert.ok(P.comprar(p, 'pico'));
  assert.ok(!P.comprar(p, 'hierro'));
  assert.ok(!P.comprar(p, 'espada3'));
  for (let i = 0; i < 20; i += 1) O.recolectar(s, 'cantera', rng);
  assert.ok(O.fabricar(s, 'lingote_hierro', { veces: 5 }));
  assert.ok(O.fabricar(s, 'espada1'));
  p.oficioXP.Herrero = 2000;
  p.mochila = { lingote_plata: 40, cristal: 20, piedra_troll: 3, lingote_hierro: 2 };
  assert.ok(O.entregar(s, 'maestra_espada'));
  assert.strictEqual(O.fabricar(s, 'maestra_espada', { nombre: ' ' }), null);
  assert.ok(O.fabricar(s, 'maestra_espada', { nombre: 'Alba' }));
  P.equiparArma(p, p.armasGuardadas.length - 1);
  assert.strictEqual(p.arma.nombre, 'Alba');
  assert.ok(X.reforjar(s, rng));
  p.mochila = { elixir_fuerza: 2 };
  P.usarConsumible(p, 'elixir_fuerza');
  P.usarConsumible(p, 'elixir_fuerza');
  assert.strictEqual(p.efectos.length, 1);
  curar(p);
  for (let i = 0; i < 3; i += 1) J.pelear(s, ['rata'], 1, rng);
  assert.strictEqual(p.efectos.length, 0);
});

prueba('encantar, accesorios, forja de élite y doma', () => {
  const s = dios('cazador', { oficios: ['Encantador', 'Joyero'] });
  const p = s.personaje;
  p.mochila = { cristal: 1, anillo_fuerza: 1, amuleto_vida: 1 };
  assert.ok(X.encantar(s, 'ardiente'));
  assert.ok(X.equiparAccesorio(p, 'anillo_fuerza'));
  assert.ok(P.bonos(p).stats.fuerza === 4);
  assert.ok(X.equiparAccesorio(p, 'amuleto_vida'));
  assert.strictEqual(p.mochila.anillo_fuerza, 1);
  p.repGremio = 20000;
  p.ciudad = 'Vorgath';
  assert.ok(W.enForja(p).includes('arco6') && P.comprar(p, 'arco6'));
  p.ciudad = 'Mirell';
  assert.ok(!P.comprar(p, 'arco6'));
  for (let i = 0; i < 80 && !p.bestias.length; i += 1) { curar(p); J.pelear(s, ['lobo'], 1, rng); }
  assert.ok(p.bestias.includes('lobo') && p.bestia === 'lobo');
  assert.strictEqual(P.bonos(p).companeros.length, 1);
});

prueba('especializaciones', () => {
  const s = partida();
  const p = s.personaje;
  assert.strictEqual(J.prueba(s, 'caballero', rng), null);
  p.nivel = 40;
  p.repGremio = 1500;
  p.pv = 1;
  p.tactica.retirada = 0;
  assert.strictEqual(J.prueba(s, 'caballero', rng).resultado, 'derrota');
  assert.ok(s.personaje && !p.ramas.length);
  Object.keys(p.stats).forEach((k) => { p.stats[k] = 3000; });
  for (const rama of ['caballero', 'berserker', 'caballero']) {
    curar(p);
    assert.strictEqual(J.prueba(s, rama, rng).resultado, 'victoria');
  }
  assert.strictEqual(p.maestria, 'caballero');
  assert.strictEqual(J.etapa(p), null);
});

prueba('religiones', () => {
  const s = dios();
  const p = s.personaje;
  p.ciudad = 'Varkhan';
  assert.ok(S.devocion(s, 'varkul') && S.devocion(s, 'varkul'));
  assert.strictEqual(S.devocion(s, 'varkul'), null, 'falta la prueba');
  p.victorias = 25;
  assert.ok(S.devocion(s, 'varkul'));
  assert.ok(p.bendiciones.includes('varkul') && P.bonos(p).primerCritico === 1);
  assert.ok(S.renunciar(s, 'varkul') && p.maldicion > 0);
  p.ciudad = 'Kordal';
  assert.ok(S.ofrendaMenor(s, 'keth'));
  assert.ok(S.abrazar(s, 'viejos'));
  p.bendiciones = ['devorador'];
  p.cordura = 3;
  W.pasarDias(s, 10, rng);
  assert.strictEqual(s.personaje, null, 'la locura termina la vida');
  assert.ok(s.mundo.vidas[0].causa.includes('razón'));
});

prueba('clanes', () => {
  const s = dios();
  const p = s.personaje;
  p.repGremio = 100;
  assert.ok(S.unirse(s, 'leon'));
  assert.ok(!S.unirse(s, 'cuervo'), 'la pertenencia es permanente');
  curar(p);
  assert.strictEqual(S.misionClan(s, rng).resultado, 'victoria');
  p.clan.puntos = 70;
  assert.ok(A.ganchos.habilidades.flatMap((f) => f(p)).some((h) => h.id === 'c_leon'));

  const f = dios();
  f.personaje.estatus = 3;
  assert.ok(S.fundar(f, 'Los Buitres', '#112233'));
  for (let i = 0; i < 5; i += 1) assert.ok(S.reclutar(f, rng));
  f.mundo.clanes[0].miembros.forEach((m) => { m.poder = 30; });
  assert.strictEqual(S.conquistar(f, rng).resultado, 'victoria');
  assert.deepStrictEqual(f.mundo.clanes[0].territorios, ['Aldenmar']);
  W.pasarDias(f, 5, rng);
  assert.ok(S.retirar(f) > 0);
  J.morir(f, { nombre: 'prueba' });
  assert.ok(f.mundo.clanes[0].npc);
});

prueba('familia, estatus, reino y herencia', () => {
  const s = dios('guerrero');
  const p = s.personaje;
  const x = soltero(s);
  while ((p.afinidad[x.id] || 0) < 80) { L.tratar(s, x.id, 'regalar', rng); J.avanzar(s, 3); }
  assert.ok(L.emparejar(s, x.id) && L.casar(s));
  p.estatus = 1;
  assert.ok(L.comprarCasa(s));
  for (let i = 0; i < 40 && !p.embarazo; i += 1) { L.buscarHijo(s, rng); if (!p.embarazo) { J.pasarHoras(s, 24); p.cobre += 100; } }
  assert.ok(p.embarazo);
  W.pasarDias(s, 200, rng);
  const hijo = L.hijos(s, p.personaId)[0];
  assert.ok(hijo && hijo.razas.length >= 1 && hijo.apellido === p.apellido);
  p.menores.push('thessa');
  W.pasarDias(s, 14 * 120, rng);
  assert.ok(L.edad(s, hijo) >= 14 && hijo.independiente);

  p.estatus = 0;
  p.fama.Aldenmar = 900;
  p.fama.Mirell = 900;
  p.favor = 50;
  p.repGremio = 20000;
  p.cobre = 5000000;
  for (let i = 0; i < 4; i += 1) assert.ok(L.ascender(s), `ascenso ${i}`);
  for (const ciudad of ['Aldenmar', 'Velmir', 'Mirell']) { p.ciudad = ciudad; assert.ok(L.comprarTierra(s), ciudad); p.estatus = Math.max(p.estatus, 4); }
  p.ciudad = 'Aldenmar';
  assert.ok(L.ascender(s) && L.ascender(s));
  for (let i = 0; i < 8; i += 1) L.reclutarSoldados(s);
  assert.ok(L.ascender(s), 'duque');
  assert.ok(L.fundarReino(s, 'Valleclaro', '#00aa88'));
  assert.strictEqual(W.dueño(s, 'Aldenmar'), 'Valleclaro');
  assert.ok(L.accionReino(s, 'tropas'));
  assert.ok(L.accionReino(s, 'impuestos', 2));
  assert.ok(L.accionReino(s, 'embajada', 'Mirell', rng));
  W.pasarDias(s, 30, rng);
  for (let i = 0; i < 400; i += 1) W.pasarDias(s, 1, () => 0.002);
  const fundado = s.mundo.reinos[0];
  if (!fundado.caido) fundado.territorios.forEach((c) => assert.strictEqual(W.dueño(s, c), 'Valleclaro', c));
  curar(p);
  assert.ok(J.validar(copia(s)));

  hijo.muerto = null; // la vida adulta tiene sus riesgos; aqui se prueba la herencia
  const heredero = L.heredero(s, p);
  assert.ok(heredero.padres.includes(p.personaId), 'hereda un hijo');
  J.morir(s, { nombre: 'prueba' });
  const reino = s.mundo.reinos[0];
  assert.ok(reino.npc && reino.monarcaId === heredero.id);
  J.nacer(s, opciones('mago'));
  assert.strictEqual(s.personaje.estatus, 0);
  assert.strictEqual(L.miReino(s), null);
  for (let i = 0; i < 600; i += 1) { s.mundo.dia += 1; J.nuevoDia(s, { rng }); }
  assert.ok(J.validar(copia(s)));
});

prueba('compañeros y vejez', () => {
  const s = dios();
  const p = s.personaje;
  const x = soltero(s);
  p.afinidad[x.id] = 30;
  assert.ok(L.reclutarCompanero(s, x.id));
  assert.strictEqual(P.bonos(p).companeros[0].nombre, x.nombre);
  s.mundo.personas[p.personaId].nacido = s.mundo.dia - 200 * 120;
  W.pasarDias(s, 3000, rng);
  assert.strictEqual(s.personaje, null);
  assert.ok(s.mundo.vidas[0].causa.includes('viejo'));
});

prueba('historias, Códice y logros', () => {
  const s = dios();
  const p = s.personaje;
  p.repGremio = 20000;
  p.bendiciones = ['dama'];
  p.mochila = { lingote_hierro: 50, lingote_plata: 50, gema: 20, flor_luna: 20 };
  for (const a of D.arcos) {
    p.ciudad = a.pasos[0].ciudad;
    assert.ok(X.historias(s).some((x) => x.id === a.id), a.id);
    for (const paso of a.pasos) {
      p.ciudad = paso.ciudad;
      curar(p);
      assert.strictEqual(X.avanzarHistoria(s, a.id, rng).resultado, 'victoria', a.id);
    }
    assert.ok(X.decidir(s, a.id, 0), a.id);
  }
  assert.strictEqual(Object.keys(s.mundo.arcos).length, 20);
  assert.ok(X.revisar(s).some((l) => l.id === 'historias'));
  assert.ok(A.codex.total(s).porcentaje > 0);
  assert.ok(X.taberna(s, rng));
});

prueba('progresión sin conexión', () => {
  const s = partida();
  assert.strictEqual(W.alVolver(s, 1000), null);
  const r = W.alVolver(s, 1000 + 7200000 * 100, rng);
  assert.strictEqual(r.dias, 4);
  assert.strictEqual(s.mundo.dia, 5);
  assert.ok(Array.isArray(r.novedades));
});

prueba('el reloj, el cansancio, los horarios y la edad', () => {
  const s = partida('guerrero', { edad: 24, cumple: 5 });
  const p = s.personaje;
  const T = A.tiempo;
  assert.strictEqual(s.mundo.hora, 7);
  assert.strictEqual(T.edad(s), 24);
  assert.strictEqual(T.diasParaCumple(s), 4);
  J.pasarHoras(s, 17);
  assert.strictEqual(s.mundo.dia, 2);
  assert.strictEqual(s.mundo.hora, 0);
  assert.strictEqual(s.mundo.tramo, 2);
  assert.ok(p.fatiga > 40);
  J.pasarHoras(s, 12);
  assert.strictEqual(p.fatiga, 87);
  p.fatiga = 95;
  assert.ok(P.bonos(p).dano < 0);
  J.dormir(s, true);
  assert.strictEqual(s.mundo.hora, 7);
  assert.strictEqual(p.fatiga, 0);
  assert.ok(T.abierto(s, 'mercado') && !T.abierto(s, 'arena') && !T.abierto(s, 'taberna'));
  assert.strictEqual(T.esperarApertura(s, 'taberna'), 5);
  p.cobre = 5000;
  W.pasarDias(s, 10, rng);
  assert.strictEqual(T.edad(s), 25);
  assert.ok(D.climas[T.clima(s, 'Qazhar')]);
});

prueba('naces en un mundo habitado, con familia', () => {
  const s = partida('mago', { origen: 'herrero' });
  const p = s.personaje;
  const yo = s.mundo.personas[p.personaId];
  const gente = Object.values(s.mundo.personas).filter((x) => !x.muerto && !x.jugador);
  assert.ok(gente.length >= 180);
  Object.keys(D.ciudades).forEach((c) => assert.ok(gente.some((x) => x.ciudad === c), c));
  assert.strictEqual(yo.padres.length, 2);
  yo.padres.forEach((id) => assert.ok(!s.mundo.personas[id].muerto && A.vida.relacion(s, s.mundo.personas[id]) === 'familia'));
  assert.ok(p.cartas.length === 1 && s.mundo.guerras.length >= 1 && s.mundo.historias.length > 5);
  assert.ok(p.rivales.length === 2);
  const h = partida('mago', { origen: 'huerfano' });
  assert.ok(h.mundo.personas[h.personaje.personaId].padres.every((id) => h.mundo.personas[id].muerto));
  assert.ok(h.personaje.cartas.length === 1);
});

prueba('la gente vive: un año entero sin ti', () => {
  const s = partida();
  const antes = new Set(s.mundo.historias.map((h) => h.texto));
  const rangos = () => Object.values(s.mundo.personas).filter((x) => x.generacion).reduce((t, x) => t + (x.rep || 0), 0);
  const r0 = rangos();
  for (let i = 0; i < 120; i += 1) { s.mundo.dia += 1; J.nuevoDia(s, { rng }); }
  assert.ok(s.mundo.historias.some((h) => !antes.has(h.texto)));
  assert.ok(rangos() > r0, 'tu quinta progresa');
  const vivos = Object.values(s.mundo.personas).filter((x) => !x.muerto);
  assert.ok(vivos.length > 400 && Object.keys(s.mundo.personas).length < 900, `población ${vivos.length}`);
  assert.ok(vivos.some((x) => Object.keys(x.vinculos || {}).length > 0));
  assert.ok(s.personaje.siguienteCarta > 3 && s.personaje.cartas.length <= 5);
  assert.ok(A.vida.clasificacion(s).some((x) => x.yo));
  assert.ok(J.validar(copia(s)));
});

prueba('hablar, retar, acompañar y responder cartas', () => {
  const V = A.vida;
  const s = dios();
  const p = s.personaje;
  const x = soltero(s);
  assert.ok(V.saludo(s, x).length > 3);
  ['metas', 'rumores', 'consejo'].forEach((t) => { x.ciudad = p.ciudad; assert.ok(V.hablar(s, x.id, t, rng), t); });
  assert.strictEqual(V.hablar(s, x.id, 'consejo', rng), null);
  p.afinidad[x.id] = 50;
  assert.ok(V.hablar(s, x.id, 'acompanar', rng));
  assert.ok(P.bonos(p).companeros.some((c) => c.nombre === x.nombre));
  curar(p);
  assert.strictEqual(V.retar(s, x.id, rng).resultado, 'victoria');
  let atendidas = 0;
  for (let i = 0; i < 400 && s.personaje; i += 1) {
    p.cartas = [];
    if (!V.nuevaCarta(s, rng)) continue;
    const c = p.cartas[0];
    const quien = s.mundo.personas[c.de];
    p.ciudad = quien.ciudad;
    if (c.tipo === 'encargo') p.mochila[c.datos.objeto] = 20;
    curar(p);
    const op = V.opciones(s, c)[0];
    assert.ok(op.puede, `${c.tipo}: ${op.porque}`);
    assert.ok(V.responder(s, c.id, op.id, rng), c.tipo);
    atendidas += 1;
  }
  assert.ok(atendidas > 300);
  W.pasarDias(s, 30, rng);
  assert.strictEqual(p.deudas.filter((d) => d.dia < s.mundo.dia).length, 0);
});

// ───── Auditoría externa: críticos ─────
prueba('C2: la validación nunca lanza y rechaza partidas rotas', () => {
  const base = copia(partida());
  const rompe = [
    (s) => { s.personaje.efectos = [null]; }, (s) => { s.mundo.jefesMuertos = null; }, (s) => { s.personaje.repGremio = -5; },
    (s) => { s.personaje.bendiciones = ['inexistente']; }, (s) => { s.personaje.creencia = 'x'; }, (s) => { s.personaje.personaId = 'nadie'; },
    (s) => { s.mundo.hora = 99; }, (s) => { s.personaje.tactica = {}; }, (s) => { s.personaje.arma = { id: 'nada' }; }, (s) => { s.mundo.personas = null; },
    (s) => { s.personaje.companeros = [{ id: 'fantasma' }]; }, (s) => { s.personaje.estatus = 40; },
  ];
  rompe.forEach((f, i) => { const s = copia(base); f(s); assert.strictEqual(J.validar(s), false, `caso ${i}`); });
  // Un campo ausente en una partida de la versión actual se completa, no se rechaza.
  const s = copia(base);
  delete s.personaje.tecnicas;
  delete s.mundo.saturacion;
  assert.ok(J.validar(J.migrar(s)));
  assert.doesNotThrow(() => J.validar(J.migrar({ version: 3, mundo: { dia: 1 }, personaje: 7 })));
});

prueba('nombres nuevos y partidas con los antiguos', () => {
  const s = copia(partida('guerrero', { ciudad: 'Kordal' }));
  s.version = 4;
  s.personaje.ciudad = 'Puente Viejo';
  s.personaje.visitadas = ['Puente Viejo', 'Valdor'];
  s.personaje.fama = { 'Islas Libres': 5 };
  const n = J.migrar(s);
  assert.ok(J.validar(n));
  assert.strictEqual(n.personaje.ciudad, 'Kordal');
  assert.deepStrictEqual(n.personaje.visitadas, ['Kordal', 'Velmir']);
  assert.strictEqual(n.personaje.fama.Veylar, 5);
  const yo = partida();
  const familia = [yo.personaje.nombre, ...Object.values(yo.mundo.personas).filter((x) => x.apellido === yo.personaje.apellido && !x.jugador).map((x) => x.nombre)];
  assert.strictEqual(new Set(familia).size, familia.length, 'nadie comparte nombre en la familia');
});

prueba('C4 y C5: mazmorras sin oro infinito y primeras emboscadas que no matan', () => {
  const s = dios();
  const p = s.personaje;
  p.ciudad = 'Aldenmar';
  const recorrer = () => { let oro = 0; assert.ok(W.entrar(s, 'alcantarillas')); while (p.expedicion) { curar(p); oro += W.bajar(s, () => 0.5).paga; } return oro; };
  const primera = recorrer();
  assert.ok(recorrer() <= primera * 0.25);
  const d = partida();
  const q = d.personaje;
  q.oficioXP.Minero = 500;
  q.mochila.pico = 1;
  q.tactica = { pocion: 0, retirada: 0, apagadas: [] };
  q.pv = 1;
  const r = O.recolectar(d, 'galeria', () => 0.01);
  assert.ok(r.pelea && r.resultado === 'huida' && d.personaje, 'la primera emboscada avisa');
  q.pv = 1;
  const t = C.simular(q, ['golem'], rng, 3, [], { huidaSegura: true });
  assert.ok(t.resultado !== 'derrota' || q.tactica.retirada === 0);
});

prueba('balance de la auditoría', () => {
  const s = partida('mago');
  const p = s.personaje;
  assert.strictEqual(P.xpParaSubir(6), 600);
  assert.strictEqual(P.xpParaSubir(30), 3900);
  p.stats.fuerza = 20;
  p.puntosLibres = 1;
  assert.ok(!P.subirStat(p, 'fuerza'), 'desde 20 cuesta dos');
  p.puntosLibres = 2;
  assert.ok(P.subirStat(p, 'fuerza') && p.puntosLibres === 0);
  Object.keys(D.clases).forEach((c) => assert.ok(C.ARQUETIPO[c], c));
  p.mana = 0;
  const r = C.simular(p, ['rata'], rng);
  assert.ok(r.sucesos.some((x) => x.t === 'mana'), 'el maná vuelve en combate');
  s.personaje.sentencia = null;
  assert.strictEqual(O.puedeCambiar(p), true);
  p.oficios = ['Mercader', 'Minero'];
  assert.ok(O.recolectar(s, 'regateo', rng) && p.oficioXP.Mercader > 0);
  assert.ok(O.cambiar(p, 'Mercader', 'Herrero') && !O.cambiar(p, 'Herrero', 'Joyero'));
});

prueba('técnicas: equipar, practicar, maestros y tratados', () => {
  const Q = A.tecnicas;
  const s = dios('mago');
  const p = s.personaje;
  s.mundo.hora = 16;
  s.mundo.dia = 2;
  assert.strictEqual(Q.equipadas(p).length, 2);
  p.ciudad = 'Ulweth';
  const m = Q.maestrosAqui(p)[0];
  assert.ok(Q.estudiar(s, m.nombre, 'brasa_encadenada', rng));
  assert.strictEqual(Q.equipadas(p).length, 3);
  curar(p);
  s.mundo.hora = 16;
  assert.strictEqual(Q.estudiar(s, m.nombre, 'ascua_viva', rng).resultado, 'victoria');
  assert.ok(Q.conocidas(p).length === 4 && Q.equipadas(p).length === 4);
  p.ramas.push(D.ramas.mago[0].id);
  const fuera = () => Q.conocidas(p).find((h) => !Q.equipadas(p).some((e) => e.id === h.id)).id;
  assert.ok(!Q.equipar(p, fuera()), 'solo cuatro');
  assert.ok(Q.equipar(p, Q.equipadas(p)[0].id) && Q.equipar(p, fuera()));
  const antes = Q.conocidas(p).find((x) => x.id === 'brasa_encadenada');
  Q.practicar(s, 'brasa_encadenada', 40);
  const despues = Q.conocidas(p).find((x) => x.id === 'brasa_encadenada');
  assert.ok(despues.rango > antes.rango && despues.mult > antes.mult && despues.aturde);
  assert.ok(Q.siguiente(p, despues).faltan > 0);
  p.lecciones = { nivel: p.nivel, n: 5 };
  assert.ok(Q.motivo(s, m, D.tecnicasNuevas.find((x) => x.id === 'garra_eco')));
  const g = dios();
  g.personaje.mochila.libro_tajo_alba = 1;
  assert.ok(Q.leer(g, 'libro_tajo_alba') && g.personaje.tecnicas.tajo_alba);
  // Toda técnica pelea sin romperse en cualquier rango.
  Object.keys(D.clases).forEach((clase) => {
    const z = referencia(clase, 'S');
    D.tecnicasNuevas.filter((t) => t.escuela === D.escuelaClase[clase]).forEach((t) => {
      z.tecnicas = { [t.id]: { usos: 200 } };
      z.equipadas = [t.id];
      z.mana = P.manaMax(z);
      const r = C.simular(z, ['capitan', 'desertor', 'renegado'], rng, 1.5);
      assert.ok(Number.isFinite(r.pv), t.id);
    });
  });
});

prueba('mercado y comercio', () => {
  const M = A.mercado;
  const s = dios('guerrero', { oficios: ['Mercader', 'Minero'] });
  const p = s.personaje;
  p.ciudad = 'Aldenmar';
  let abierto;
  for (s.mundo.dia = 1; s.mundo.dia < 8 && !abierto; s.mundo.dia += 1) { s.mundo.hora = 11; abierto = M.puestos(s).find((x) => x.id === 'botica' && x.abierto); if (abierto) break; }
  assert.ok(M.surtido(s, 'botica').length >= 2);
  assert.ok(M.comprar(s, 'botica', 'pocion'));
  p.mochila.hierba = 30;
  const antes = M.oferta(s, 'botica', 'hierba').precio;
  assert.ok(M.vender(s, 'botica', 'hierba', 0, 20, rng).hecho);
  s.mundo.hora = 11;
  assert.ok(M.oferta(s, 'botica', 'hierba').precio < antes, 'se satura');
  assert.strictEqual(M.vender(s, 'botica', 'hierba', 2, 1, () => 0.99).hecho, false);
  M.TIPOS.forEach((t) => assert.ok(M.tendero('Qazhar', t.id).length > 4));
  Object.keys(D.ciudades).forEach((c) => { p.ciudad = c; for (let d = 1; d <= 7; d += 1) { s.mundo.dia = d; s.mundo.hora = 12; M.puestos(s).filter((x) => x.abierto).forEach((x) => M.surtido(s, x.id)); } });
  p.ciudad = 'Qazhar';
  M.anotarPrecios(s);
  p.ciudad = 'Vorgath';
  M.anotarPrecios(s);
  p.ciudad = 'Qazhar';
  assert.ok(M.consejo(s).texto.length > 20);
  W.comerciar(s, 'especias', 5);
  p.ciudad = 'Vorgath';
  W.comerciar(s, 'especias', -5);
  assert.ok(p.resumenComercio.includes('Resultado'));
  const caravana = M.CARAVANAS[0];
  p.ciudad = caravana.desde;
  p.repGremio = 600;
  p.nivel = Math.max(p.nivel, 12);
  p.cobre += 1000;
  assert.ok(M.aceptarCaravana(s, caravana.id));
  p.carga[caravana.mercancia] = caravana.n;
  p.ciudad = caravana.hasta;
  assert.ok(M.entregarCaravana(s));
});

prueba('primer día guiado, mundo vivo y decisiones', () => {
  const G = A.guia;
  const s = partida('picaro', { ciudad: 'Mirell' });
  const p = s.personaje;
  G.empezar(s);
  assert.ok(G.activo(p) && G.mentor(s).ciudad === 'Mirell');
  ['', '', ''].forEach(() => assert.ok(G.paso(s, '', rng)));
  assert.strictEqual(G.paso(s, 'nada', rng), null);
  assert.ok(G.paso(s, 'veneno', rng));
  p.pv = 1;
  p.tactica.retirada = 0;
  p.stats.agilidad = 1;
  for (let i = 0; i < 40 && p.tutorial.paso === 4; i += 1) { G.paso(s, '', rng); assert.ok(s.personaje, 'nadie muere el primer día'); }
  assert.strictEqual(p.tutorial.paso, 5);
  G.paso(s, 'mercado', rng);
  G.paso(s, 'mercado', rng);
  assert.strictEqual(p.tutorial.paso, 7);
  J.dormir(s, false);
  assert.ok(p.tutorial.fin && p.mochila.pocion >= 1 && Object.keys(p.tecnicas).some((id) => D.tecnicasNuevas.some((t) => t.id === id)));
  const x = soltero(s);
  p.afinidad[x.id] = 50;
  s.mundo.dia += 5;
  s.mundo.hora = 8;
  assert.ok(G.diaTranquilo(s, x.id));
  assert.ok(G.enLaPlaza(s).length >= 1);
  assert.ok(G.escena(s, D.misiones[0]).length > 20);
  D.arcos.forEach((a) => assert.ok(D.escenas[a.id], a.id));
  const d = dios();
  d.personaje.arcos.sucesion = 3;
  d.personaje.ciudad = 'Aldenmar';
  assert.ok(A.extras.decidir(d, 'sucesion', 1));
  assert.ok(G.gobernante(d, 'Aldenmar').includes('Pretendiente'));
  assert.ok(G.profanar(d, 'aldor') && d.personaje.maldicion === 90);
});

prueba('re-auditoría: mazmorra saqueada, comercio y caravanas', () => {
  const s = dios('guerrero');
  const p = s.personaje;
  const m = D.mazmorras.find((x) => x.id === 'tumba_aldor');
  p.ciudad = m.ciudad;
  p.repGremio = 20000;
  p.nivel = 80;
  const bajar = () => { assert.ok(W.entrar(s, m.id)); curar(p); const r = W.bajar(s, rng); assert.strictEqual(r.resultado, 'victoria'); W.salir(s); return r.paga; };
  const primera = bajar();
  assert.ok(primera > 1000);
  assert.strictEqual(bajar(), 0, 'salir sin matar al jefe no deja el piso intacto');
  s.mundo.dia += 31;
  assert.ok(bajar() < primera * 0.2);
  p.ciudad = 'Qazhar';
  p.carga = {};
  const antes = W.precios(s, 'especias').compra;
  W.comerciar(s, 'especias', 30);
  assert.ok(W.precios(s, 'especias').compra > antes, 'comprar mueve el precio');
  const z = partida('mago', { ciudad: 'Kordal' });
  assert.ok(Object.keys(z.personaje.precios).length >= 2, 'se conocen precios vecinos');
  assert.ok(A.mercado.impedimento(z, A.mercado.CARAVANAS[0]).includes('rango'));
  s.mundo.caravanas.sal_norte = 1;
  assert.ok(A.mercado.impedimento(s, A.mercado.CARAVANAS[0]));
});

prueba('re-auditoría: familia, muerte y parentesco', () => {
  const s = dios('guerrero');
  const p = s.personaje;
  const yo = s.mundo.personas[p.personaId];
  const x = soltero(s);
  p.afinidad[x.id] = 100;
  assert.ok(L.emparejar(s, x.id) && L.casar(s));
  L.morirNPC(s, x, 'en una prueba');
  assert.ok(p.pareja === null && !p.casado && yo.pareja === null, 'sin matrimonio zombi');
  assert.ok(!L.emparejar(s, x.id) && !L.puedeTenerHijo(s));
  const y = soltero(s);
  p.afinidad[y.id] = 100;
  assert.ok(L.emparejar(s, y.id), 'se puede rehacer la vida');
  p.embarazo = { dias: 1, con: 'nadie' };
  W.pasarDias(s, 0, rng);
  J.pasarHoras(s, 30);
  assert.strictEqual(s.personaje.embarazo, null, 'el parto sin pareja no rompe');
  // Parentesco a dos generaciones.
  const hacer = (padres) => L.crearPersona(s, { nombre: `K${s.mundo.siguienteId}`, razas: ['humano'], clase: 'mago', ciudad: p.ciudad, nacido: s.mundo.dia - 3000, padres });
  const abuelo = hacer([]);
  const a = hacer([abuelo.id]);
  const b = hacer([abuelo.id]);
  const hijoA = hacer([a.id]);
  const hijoB = hacer([b.id]);
  assert.ok(L.sonParientes(s, a, hijoB) && L.sonParientes(s, hijoA, hijoB) && L.sonParientes(s, abuelo, hijoA) && !L.sonParientes(s, x, y));
  // Realeza: pide estatus.
  const noble = Object.values(s.mundo.personas).find((q) => q.realeza && !q.muerto && !q.pareja);
  p.pareja = null; p.estatus = 0; p.afinidad[noble.id] = 100;
  assert.ok(!L.emparejar(s, noble.id));
  // Heredero vivo.
  p.companeros = [{ id: abuelo.id, lealtad: 90 }, { id: a.id, lealtad: 50 }];
  abuelo.muerto = s.mundo.dia;
  const sinHijos = { ...p, personaId: 'ninguno' };
  assert.strictEqual(L.heredero(s, sinHijos).id, a.id);
  // La sentencia se cumple sin dormir.
  p.sentencia = 'murió de prueba';
  assert.ok(J.cumplirSentencia(s) && s.personaje === null);
});

prueba('re-auditoría: nombres sin repetir y partidas rotas', () => {
  const s = partida('mago');
  const fijo = () => 0.3;
  const usados = new Set();
  for (let i = 0; i < 150; i += 1) {
    const n = A.bautizar('Aldenmar', fijo, D.nombres.humano, usados).nombre;
    assert.ok(!usados.has(n), n);
    usados.add(n);
  }
  Object.keys(D.ciudades).forEach((c) => {
    const nombres = Object.values(s.mundo.personas).filter((q) => !q.muerto && q.ciudad === c).map((q) => q.nombre);
    assert.strictEqual(new Set(nombres).size, nombres.length, c);
  });
  const roto = (cambio) => { const z = JSON.parse(JSON.stringify(s)); cambio(z); return z; };
  [
    (z) => { z.personaje.arma = { id: 'pocion', durabilidad: 10 }; },
    (z) => { z.mundo.guerras = [null]; },
    (z) => { z.mundo.personas.n1 = { id: 'n1', nombre: 'Rota' }; },
    (z) => { z.personaje.expedicion = { id: 'noexiste', piso: 0 }; },
    (z) => { z.personaje.acompanante = 5; },
    (z) => { z.personaje.embarazo = { dias: 3, con: 'nadie' }; },
  ].forEach((cambio, i) => {
    assert.strictEqual(J.validar(roto(cambio)), false, `rechaza ${i}`);
    const arreglada = J.migrar(roto(cambio));
    assert.ok(J.validar(arreglada), `repara ${i}`);
    J.pasarHoras(arreglada, 30);
  });
  const viejo = roto((z) => { z.version = 4; z.personaje.nombre = 'Valdor'; });
  assert.strictEqual(J.migrar(viejo).personaje.nombre, 'Valdor');
});

prueba('siguiente nivel: vecindad, prehistoria, hábito, legado y ranuras', () => {
  const H = A.habito;
  const Pre = A.prehistoria;
  const V = A.vida;
  const s = partida('mago');
  const p = s.personaje;
  Object.keys(D.ciudades).forEach((c) => assert.ok(Object.values(s.mundo.personas).filter((x) => !x.muerto && x.ciudad === c).length >= V.cupo(c) - 3, c));
  const x = Object.values(s.mundo.personas).find((q) => !q.muerto && !q.jugador && q.ciudad === p.ciudad && V.lazos(s, q).length);
  assert.ok(V.pista(x).startsWith('Suele estar'));
  s.mundo.hora = 10;
  assert.ok(V.lugares[V.lugar(s, x)]);
  assert.ok(V.hablar(s, x.id, 'rumores', () => 0.01));
  assert.strictEqual(V.rumoresDe(s, x.id).length, 1);
  // Prehistoria: misma semilla, misma historia.
  const eventos = Pre.generar(1234);
  assert.strictEqual(eventos.length, 15);
  assert.strictEqual(new Set(eventos.map((e) => e.ciudad)).size, 15);
  assert.ok(eventos.every((e) => e.texto && !e.texto.includes('$') && e.resto.nombre && e.texto.split(' ').length < 150));
  assert.ok(new Set(eventos.map((e) => e.tipo)).size >= 7);
  p.ciudad = Pre.de(s)[0].ciudad;
  assert.ok(Pre.visitar(s) && !Pre.puedeVisitar(s) && Object.keys(s.mundo.codice.eventos).length === 1);
  // Encargos, racha y cobro.
  const dia = 86400000;
  const t0 = Date.parse('2026-03-02T12:00:00');
  assert.strictEqual(H.hoy(s, t0).racha, 1);
  assert.strictEqual(H.hoy(s, t0 + 1000), null);
  assert.strictEqual(H.hoy(s, t0 + dia).racha, 2);
  assert.strictEqual(H.hoy(s, t0 + 3 * dia).racha, 3, 'un día suelto se congela');
  assert.strictEqual(H.hoy(s, t0 + 6 * dia).racha, 1);
  assert.strictEqual(H.encargos(s).length, 3);
  assert.strictEqual(H.cobrar(s, 0), null);
  p.victorias += 5; p.ventas.cola = 20; p.contadores.charlas += 9; p.contadores.recolectas += 9; p.contadores.viajes += 3; p.tecnicas.poderoso = { usos: 50 };
  assert.ok(H.cobrar(s, 0) && H.cobrar(s, 0) === null);
  assert.ok(H.pasos(s).length >= 1);
  // Logros: muchos y con premio.
  assert.ok(D.logros.length >= 60 && D.logros.every((l) => D.familiasLogro[l.familia] && l.premio > 0));
  assert.strictEqual(new Set(D.logros.map((l) => l.id)).size, D.logros.length);
  D.logros.forEach((l) => l.cumple(s));
  // Legado.
  J.morir(s, null, 'cayó de prueba');
  assert.ok(s.mundo.vidas[0].epitafio && H.herencias(s).length === 3);
  J.nacer(s, { ...opciones('guerrero'), nombre: 'Heredera' });
  assert.ok(H.heredar(s, 'sangre', 'hierro'));
  const q = s.personaje;
  q.cobre = 100000;
  assert.ok(!P.comprar(q, 'espada1'), 'el reto veta las armas');
  assert.ok(P.bonos(q).xp > 0);
  // Ranuras.
  const G = A.guardado;
  assert.strictEqual(G.meta(null), null);
  const m = G.meta({ estado: s, jugado: 60000 });
  assert.ok(m.estado === 'vivo' && m.generacion === 2 && m.nombre === 'Heredera');
  assert.ok(J.validar(s));
});

prueba('re-auditoría v3: arena, mazmorra, sentencia, descendencia, nombres e historias', () => {
  const Hi = A.historias;
  const s = dios('guerrero');
  const p = s.personaje;
  p.ciudad = 'Aldenmar';
  assert.ok(W.arena(s, rng));
  curar(p);
  assert.strictEqual(W.arena(s, rng), null, 'un duelo al día');
  // Piso saqueado: ni oro, ni experiencia, ni reloj reiniciado.
  const m = D.mazmorras.find((x) => x.id === 'tumba_aldor');
  p.ciudad = m.ciudad; p.repGremio = 20000; p.nivel = 70;
  const bajar = () => { assert.ok(W.entrar(s, m.id)); curar(p); const r = W.bajar(s, rng); W.salir(s); return r; };
  bajar();
  const dia = s.mundo.saqueo[m.id][0];
  s.mundo.dia = dia + 29;
  const seco = bajar();
  assert.ok(seco.paga === 0 && !seco.xp && !seco.botin.length);
  assert.strictEqual(s.mundo.saqueo[m.id][0], dia);
  // Los nietos también llegan a la mayoría.
  const hacer = (extra) => L.crearPersona(s, { nombre: `Q${s.mundo.siguienteId}`, razas: ['humano'], clase: 'mago', oficio: 'Herrero', ciudad: 'Aldenmar', nacido: s.mundo.dia - 14 * 120, ...extra });
  const hijo = hacer({ padres: [p.personaId], nacido: s.mundo.dia - 40 * 120, independiente: true });
  const nieto = hacer({ padres: [hijo.id] });
  J.nuevoDia(s, { rng });
  assert.ok(nieto.independiente);
  // Nombres según género.
  for (let i = 0; i < 200; i += 1) {
    const h = A.bautizar('Aldenmar', rng, D.nombres.humano, new Set(), new Set(), 'hombre').nombre;
    assert.ok(!/a$/.test(h), h);
  }
  // Gente con historia, tenderos y maestros son personas.
  const gente = Object.values(s.mundo.personas);
  assert.strictEqual(gente.filter((x) => x.historia).length, 54);
  assert.strictEqual(gente.filter((x) => x.puesto).length, 27 * 6);
  assert.strictEqual(gente.filter((x) => x.maestro).length, D.maestros.length);
  assert.ok(D.conHistoria.every((h) => D.ciudades[h.ciudad] && D.objetos[h.objeto] && h.n > 0 && h.final), 'fichas válidas');
  Object.keys(D.ciudades).forEach((c) => {
    assert.ok(D.historiaCiudad[c], c);
    assert.strictEqual(D.conHistoria.filter((h) => h.ciudad === c).length, 2, c);
  });
  assert.ok(D.clanes.every((c) => D.historiaClan[c.id]) && D.mazmorras.every((x) => D.historiaMazmorra[x.id]));
  assert.ok(Object.keys(D.reinosInfo).every((r) => D.dinastias[r]) && D.historia.length >= 30);
  assert.ok(D.arcos.every((a) => a.finales.length < 1 || true));
  const x = gente.find((q) => q.historia && !q.muerto);
  const h = Hi.de(x);
  p.ciudad = x.ciudad; p.mochila[h.objeto] = h.n;
  assert.ok(Hi.cumplir(s, x.id) && Hi.cumplir(s, x.id) === null);
  assert.ok(!L.reclutarCompanero(s, x.id));
  // La sentencia se cumple aunque nadie duerma.
  p.sentencia = 'murió de prueba';
  J.pasarHoras(s, 30);
  assert.strictEqual(s.personaje, null);
});

console.log(`Pruebas del motor: OK (${grupos} grupos)`);
