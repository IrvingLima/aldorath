// Auditoría de juego: un jugador automático sin trampas y un machacador de acciones al azar.
// Uso: node pruebas/partida.js
const assert = require('node:assert');
const comun = require('./comun.js');

const { A, rng } = comun;
const { datos: D, personaje: P, combate: C, juego: J, oficios: O, mundo: W, sociedad: S, legado: L, extras: X, vida: V, tiempo: T } = A;
const orden = (r) => D.rangos.findIndex((x) => x.id === r);

// ───── 1. Jugador prudente: solo usa lo que la partida le ofrece ─────
function riesgo(p, m) {
  let semilla = 5;
  const dado = () => { semilla = (semilla * 48271) % 2147483647; return semilla / 2147483647; };
  let victorias = 0;
  let muertes = 0;
  for (let i = 0; i < 40; i += 1) {
    const r = C.simular(p, m.enemigos, dado, m.peligro || D.rangos[orden(m.rango)].peligro).resultado;
    if (r === 'victoria') victorias += 1;
    if (r === 'derrota') muertes += 1;
  }
  return { victoria: victorias / 40, muerte: muertes / 40 };
}

function jugar(clase, dias) {
  const s = J.nuevaPartida();
  J.nacer(s, { ...comun.opciones(clase), origen: 'herrero', cumple: 20 });
  const hitos = {};
  let trabajos = 0;
  let misiones = 0;
  while (s.mundo.dia <= dias && s.personaje) {
    const p = s.personaje;
    p.tactica.retirada = 30;
    while (p.puntosLibres) P.subirStat(p, p.puntosLibres % 2 ? 'resistencia' : D.clases[p.clase].statArma);
    for (const c of p.cartas.slice()) {
      if (!s.personaje) break;
      const op = V.opciones(s, c).find((o) => o.puede && !(c.tipo === 'ayuda' && o.id === 'si') && !(c.tipo === 'prestamo' && o.id === 'si'));
      if (op) V.responder(s, c.id, op.id, rng);
    }
    if (!s.personaje) break;
    // Compras sensatas: pociones, mejor arma, mejor armadura y reparar.
    const arma = D.clases[p.clase].arma;
    for (const n of [1, 2]) {
      const id = `${arma}${n}`;
      if (p.arma.id < id && p.cobre > P.precioCompra(p, id) + 100 && P.comprar(p, id)) P.equiparArma(p, p.armasGuardadas.length - 1);
    }
    for (const id of ['cuero', 'malla']) {
      if (D.objetos[id].armadura > D.objetos[p.armadura].armadura && P.puedeUsar(p, id) && p.cobre > P.precioCompra(p, id) + 150 && P.comprar(p, id)) P.equiparArmadura(p, p.armadurasGuardadas.length - 1);
    }
    W.enForja(p).forEach((id) => {
      const o = D.objetos[id];
      if (o.clase === 'arma' && p.arma.id < id && p.cobre > o.precio * 2 && P.comprar(p, id)) P.equiparArma(p, p.armasGuardadas.length - 1);
    });
    while ((p.mochila.pocion || 0) < 3 && p.cobre > 150 && P.comprar(p, 'pocion'));
    if (p.arma.durabilidad < 10) P.reparar(p);
    Object.keys(p.mochila).filter((id) => D.objetos[id].clase === 'material' && !O.reservados(p).has(id)).forEach((id) => P.vender(p, id, 999));

    if (p.pv < P.pvMax(p) * 0.85 || p.fatiga >= 65 || s.mundo.hora >= 21 || s.mundo.hora < 6) {
      J.dormir(s, p.cobre >= 30);
      continue;
    }
    const etapa = J.etapa(p);
    if (etapa && !etapa.falta.length && p.pv >= P.pvMax(p) && riesgo(p, { enemigos: [etapa.maestro], peligro: 1 }).victoria >= 0.7) {
      const r = J.prueba(s, etapa.opciones[0], rng);
      if (r && r.resultado === 'victoria') hitos[`rama${p.ramas.length}`] = hitos[`rama${p.ramas.length}`] || s.mundo.dia;
    }
    const opciones = J.misionesVisibles(s).filter((m) => m.enemigos.length && !(m.soloNoche && s.mundo.tramo !== 2))
      .sort((a, b) => b.paga - a.paga);
    const m = opciones.find((q) => { const r = riesgo(p, q); return r.muerte === 0 && r.victoria >= 0.9; });
    if (m) {
      J.hacerMision(s, m.id, rng);
      misiones += 1;
    } else {
      J.trabajar(s, s.mundo.tramo === 2 ? 'taberna' : 'forja');
      trabajos += 1;
    }
    if (s.personaje) {
      const r = P.rango(s.personaje);
      hitos[r] = hitos[r] || s.mundo.dia;
      assert.ok(J.validar(s) && Number.isFinite(s.personaje.cobre) && s.personaje.cobre >= 0);
    }
  }
  const p = s.personaje;
  return {
    clase, vivo: Boolean(p), dia: s.mundo.dia, nivel: p ? p.nivel : s.mundo.vidas[0].nivel, rango: p ? P.rango(p) : s.mundo.vidas[0].rango,
    misiones, cobre: p ? p.cobre : 0, E: hitos.E, D: hitos.D, C: hitos.C, B: hitos.B, A: hitos.A, S: hitos.S, SS: hitos.SS, rama: hitos.rama1,
  };
}

console.log('Jugador prudente, cuatro años de juego (día en que alcanza cada hito)');
const filas = Object.keys(D.clases).map((c) => jugar(c, 480));
console.table(Object.fromEntries(filas.map((f) => [f.clase, { ...f, clase: undefined }])));

// ───── 2. Machacador: miles de acciones al azar en cualquier orden ─────
const elegir = (l) => l[Math.floor(rng() * l.length)];
function acciones(s) {
  const p = s.personaje;
  const gente = Object.values(s.mundo.personas).filter((x) => !x.muerto && !x.jugador && x.ciudad === p.ciudad);
  const g = () => (gente.length ? elegir(gente).id : 'nadie');
  const ciudad = () => elegir(Object.keys(D.ciudades));
  const objeto = () => elegir(Object.keys(p.mochila).concat('pocion'));
  const mis = () => { const l = J.misionesVisibles(s); return l.length ? elegir(l).id : 'x'; };
  return [
    () => J.hacerMision(s, mis(), rng), () => J.trabajar(s, elegir(D.trabajos).id), () => J.dormir(s, rng() < 0.5), () => J.pasarHoras(s, 1 + Math.floor(rng() * 30)),
    () => W.viajar(s, ciudad(), rng), () => W.comerciar(s, elegir(Object.keys(D.mercancias)), elegir([1, 99, -99])), () => W.entrar(s, elegir(D.mazmorras).id), () => W.bajar(s, rng), () => W.salir(s),
    () => W.arena(s, rng), () => W.torneo(s, rng), () => W.combatirGuerra(s, 0, rng), () => W.repetir(s, mis(), 3, rng), () => W.pasarDias(s, 7, rng), () => { const j = W.jefesPresentes(s)[0]; return j && W.cazarJefe(s, j.id, rng); },
    () => P.comprar(p, elegir(Object.keys(D.objetos))), () => P.usarConsumible(p, objeto()), () => P.vender(p, objeto(), 2), () => P.equiparArma(p, 0), () => P.equiparArmadura(p, 0), () => P.venderArma(p, 0), () => P.reparar(p),
    () => O.recolectar(s, elegir(D.nodos).id, rng), () => O.fabricar(s, elegir(D.recetas).id, { veces: 3, nombre: 'Prueba' }), () => O.entregar(s, elegir(D.recetas).id), () => O.repararPropio(s),
    () => X.encantar(s, elegir(D.encantamientos).id), () => X.reforjar(s, rng), () => X.equiparAccesorio(p, objeto()), () => X.quitarAccesorio(p), () => X.taberna(s, rng),
    () => { const h = X.historias(s)[0]; return h && X.avanzarHistoria(s, h.id, rng); }, () => X.decidir(s, elegir(D.arcos).id, 0), () => X.elegirBestia(p, p.bestias[0]),
    () => J.prueba(s, elegir(D.ramas[p.clase]).id, rng),
    () => S.devocion(s, elegir(D.diosesMayores).id), () => S.ofrendaMenor(s, elegir(D.diosesMenores).id), () => S.protectorLocal(s), () => S.abrazar(s, elegir(D.creencias).id), () => S.renunciar(s, p.bendiciones[0]),
    () => { const c = S.clanesAqui(s)[0]; return c && S.unirse(s, c.id); }, () => S.misionClan(s, rng), () => S.fundar(s, 'Clan', '#123456'), () => S.reclutar(s, rng), () => S.mejorarBase(s), () => S.retirar(s), () => S.conquistar(s, rng),
    () => L.tratar(s, g(), elegir(['charlar', 'regalar', 'cita']), rng), () => L.emparejar(s, g()), () => L.casar(s), () => L.buscarHijo(s, rng), () => L.reclutarCompanero(s, g()), () => L.comprarCasa(s), () => L.cofre(s, objeto(), rng() < 0.5),
    () => L.ascender(s), () => L.misionCorona(s, rng), () => L.asistirCorte(s, rng), () => L.comprarTierra(s), () => L.mejorarTierra(s, 0), () => L.reclutarSoldados(s), () => L.fundarReino(s, `Reino ${s.mundo.dia}`, '#abcdef'),
    () => L.accionReino(s, elegir(['impuestos', 'ley', 'tropas', 'aportar', 'retirar', 'embajada', 'boda', 'guerra']), elegir(['1', 'levas', 'Mirell']), rng),
    () => A.tecnicas.estudiar(s, (A.tecnicas.maestrosAqui(p)[0] || {}).nombre, elegir(D.tecnicasNuevas).id, rng), () => A.tecnicas.equipar(p, elegir(A.tecnicas.conocidas(p)).id), () => A.tecnicas.leer(s, objeto()),
    () => A.mercado.comprar(s, elegir(A.mercado.TIPOS).id, elegir(Object.keys(D.objetos))), () => A.mercado.vender(s, elegir(A.mercado.TIPOS).id, objeto(), elegir([0, 1, 2]), 3, rng), () => A.mercado.anotarPrecios(s), () => A.mercado.consejo(s),
    () => A.mercado.aceptarCaravana(s, elegir(A.mercado.CARAVANAS).id), () => A.mercado.entregarCaravana(s), () => A.guia.empezar(s), () => A.guia.paso(s, elegir(['', 'gremio', 'mercado', 'poderoso', 'dardo']), rng), () => A.guia.saltar(s),
    () => A.guia.diaTranquilo(s, g()), () => A.guia.profanar(s, elegir(D.diosesMayores).id), () => O.cambiar(p, p.oficios[0], elegir(D.oficios)),
    () => V.hablar(s, g(), elegir(['metas', 'rumores', 'consejo', 'acompanar']), rng), () => V.retar(s, g(), rng), () => V.nuevaCarta(s, rng),
    () => { const c = p.cartas[0]; if (!c) return null; const o = V.opciones(s, c).filter((q) => q.puede); return o.length && V.responder(s, c.id, elegir(o).id, rng); },
    () => A.historias.cumplir(s, g()), () => A.historias.reencuentro(s),
    () => A.habito.hoy(s, 1700000000000 + Math.floor(rng() * 40) * 86400000), () => A.habito.cobrar(s, elegir([0, 1, 2])), () => A.habito.pasos(s), () => A.prehistoria.visitar(s),
    () => A.habito.heredar(s, elegir(['renombre', 'reliquia', 'sangre', 'nada']), elegir(['hierro', null])), () => W.alVolver(s, (s.mundo.ultimaVez || 0) + 7200000 * elegir([0, 1, 9]), rng),
  ];
}

const total = 60000;
let s = J.nuevaPartida();
let vidas = 0;
for (let i = 0; i < total; i += 1) {
  if (!s.personaje) {
    J.nacer(s, { ...comun.opciones(elegir(Object.keys(D.clases)), elegir(Object.keys(D.razas))), ciudad: elegir(Object.keys(D.ciudades)), origen: elegir(Object.keys(D.origenes)), oficios: D.oficios.slice().sort(() => rng() - 0.5).slice(0, 2) });
    vidas += 1;
    // La mitad de las vidas empiezan ricas y fuertes para llegar a los sistemas tardíos.
    if (vidas % 2) {
      const p = s.personaje;
      p.cobre = 3000000; p.nivel = 60; p.repGremio = 20000; p.estatus = 5; p.favor = 40;
      Object.keys(p.stats).forEach((k) => { p.stats[k] = 400; });
      Object.keys(D.reinosInfo).forEach((r) => { p.fama[r] = 700; });
      Object.keys(D.objetos).filter((id) => D.objetos[id].clase === 'material').forEach((id) => { p.mochila[id] = 60; });
      p.pv = P.pvMax(p);
    }
  }
  const lista = acciones(s);
  const n = Math.floor(rng() * lista.length);
  try {
    lista[n]();
  } catch (e) {
    console.error(`Fallo en la acción ${n}, paso ${i}, día ${s.mundo.dia}`);
    throw e;
  }
  const p = s.personaje;
  if (p && i % 50 === 0) {
    const mal = [p.pv, p.mana, p.cobre, p.xp, p.fatiga, p.repGremio, P.pvMax(p), P.manaMax(p)].findIndex((v) => !Number.isFinite(v) || v < 0);
    assert.strictEqual(mal, -1, `valor inválido ${mal} en paso ${i}`);
    assert.ok(p.pv <= P.pvMax(p) + 1, `vida por encima del máximo en paso ${i}: ${p.pv}/${P.pvMax(p)}`);
    assert.ok(Object.values(p.mochila).every((v) => v > 0), `cantidad negativa en mochila, paso ${i}`);
    assert.ok(J.validar(JSON.parse(JSON.stringify(s))), `partida inválida en paso ${i}`);
    assert.ok(p.companeros.every((c) => s.mundo.personas[c.id]), `compañero fantasma, paso ${i}`);
  }
  if (i % 12000 === 11999) s = J.nuevaPartida();
}
console.log(`Machacador: OK · ${total} acciones, ${vidas} vidas, sin errores ni valores inválidos`);
