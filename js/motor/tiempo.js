// El tiempo por horas: reloj, cansancio, clima, horarios, edad y cumpleaños.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const T = (A.tiempo = {});

  T.AMANECER = 7;
  const HORAS_TRAMO = 4;
  const tramoDe = (h) => (h >= 6 && h < 14 ? 0 : h >= 14 && h < 20 ? 1 : 2);

  A.ganchos.mundo.push((s) => {
    const m = s.mundo;
    if (!Number.isInteger(m.hora)) m.hora = [7, 15, 21][m.tramo] ?? T.AMANECER;
    m.tramo = tramoDe(m.hora);
  });
  A.ganchos.completar.push((p) => {
    p.fatiga = p.fatiga || 0;
    p.edadInicial = p.edadInicial || 18;
  });

  // ───── El reloj ─────
  J.pasarHoras = function (s, horas, { descanso = false } = {}) {
    for (let i = 0; i < horas; i += 1) {
      s.mundo.hora += 1;
      if (s.personaje) {
        const f = s.personaje.fatiga + (descanso ? -14 : 3);
        s.personaje.fatiga = Math.max(0, Math.min(100, f));
      }
      if (s.mundo.hora >= 24) {
        s.mundo.hora = 0;
        s.mundo.dia += 1;
        s.mundo.tramo = 2;
        J.nuevoDia(s);
      }
    }
    s.mundo.tramo = tramoDe(s.mundo.hora);
  };
  // El resto del motor mide en tramos de cuatro horas.
  J.avanzar = (s, tramos) => J.pasarHoras(s, tramos * HORAS_TRAMO);
  J.esperar = (s) => J.pasarHoras(s, 1);
  T.hastaHora = (s, hora) => ((hora - s.mundo.hora + 24) % 24) || 24;

  // Dormir hasta el amanecer (al menos cuatro horas).
  J.dormir = function (s, posada) {
    const p = s.personaje;
    if (posada) {
      const costo = Math.round(J.COSTO_POSADA * P.rasgos(p.razas).precio);
      if (p.cobre < costo) return false;
      p.cobre -= costo;
    }
    let horas = T.hastaHora(s, T.AMANECER);
    if (horas < 4) horas += 24;
    J.pasarHoras(s, horas, { descanso: true });
    const parte = posada ? 1 : 0.5;
    p.pv = Math.min(P.pvMax(p), p.pv + Math.ceil(P.pvMax(p) * parte));
    p.mana = Math.min(P.manaMax(p), p.mana + Math.ceil(P.manaMax(p) * parte));
    p.fatiga = posada ? 0 : Math.min(p.fatiga, 35);
    J.diario(s, posada ? 'Duermes en la posada y amaneces como nuevo.' : 'Duermes en un portal. El frío no perdona.');
    return true;
  };

  T.estado = (p) => (p.fatiga >= 90 ? 'Sin fuerzas' : p.fatiga >= 70 ? 'Fatiga alta' : p.fatiga >= 40 ? 'Algo de fatiga' : 'Con descanso');
  A.ganchos.bonos.push((p) => {
    const r = [];
    if (p.fatiga >= 90) r.push({ dano: -0.2, magia: -0.2, stats: { agilidad: -3 } });
    else if (p.fatiga >= 70) r.push({ dano: -0.08, magia: -0.08 });
    // La edad a la que empezaste deja huella.
    if (p.edadInicial <= 19) r.push({ xp: 0.06 });
    else if (p.edadInicial >= 30) r.push({ xp: -0.05, stats: { inteligencia: 2, carisma: 2 } });
    return r;
  });
  A.ganchos.pelea.push((s) => { s.personaje.fatiga = Math.min(100, s.personaje.fatiga + 4); });

  // ───── Calendario ─────
  const fechaBase = J.fecha;
  J.fecha = function (dia) {
    const f = fechaBase(dia);
    return { ...f, anio: f.anio + D.ERA, semana: D.diasSemana[(dia - 1) % 7] };
  };
  J.textoFecha = function (dia) {
    const f = J.fecha(dia);
    return `${f.dia} de ${f.estacion} de ${f.anio}`;
  };
  T.reloj = (s) => `${String(s.mundo.hora).padStart(2, '0')}:00`;
  T.momento = (h) => (h < 5 ? 'Madrugada' : h < 7 ? 'Alba' : h < 12 ? 'Mañana' : h < 14 ? 'Mediodía' : h < 19 ? 'Tarde' : h < 21 ? 'Ocaso' : 'Noche');

  T.abierto = function (s, lugar) {
    const h = D.horarios[lugar];
    if (!h) return true;
    const [abre, cierra] = h;
    const ahora = s.mundo.hora;
    return abre < cierra ? ahora >= abre && ahora < cierra : ahora >= abre || ahora < cierra;
  };
  T.esperarApertura = function (s, lugar) {
    if (T.abierto(s, lugar)) return 0;
    const horas = T.hastaHora(s, D.horarios[lugar][0]);
    J.pasarHoras(s, horas);
    return horas;
  };

  // ───── Clima: el mismo día y lugar dan siempre el mismo cielo ─────
  const mezcla = (texto) => [...texto].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 100003, 7);
  T.mezcla = mezcla;
  const cielos = {
    Arvandor: [['despejado', 'despejado', 'nubes', 'lluvia', 'niebla'], ['despejado', 'despejado', 'calor', 'nubes', 'tormenta'], ['nubes', 'lluvia', 'lluvia', 'niebla', 'despejado'], ['nubes', 'nieve', 'niebla', 'despejado', 'nieve']],
    Thalessia: [['despejado', 'despejado', 'calor', 'nubes', 'arena'], ['calor', 'calor', 'arena', 'despejado', 'calor'], ['despejado', 'nubes', 'arena', 'despejado', 'calor'], ['despejado', 'nubes', 'despejado', 'niebla', 'lluvia']],
    Norvask: [['nubes', 'nieve', 'niebla', 'despejado', 'lluvia'], ['despejado', 'nubes', 'lluvia', 'despejado', 'niebla'], ['nubes', 'nieve', 'niebla', 'tormenta', 'nubes'], ['nieve', 'nieve', 'tormenta', 'nieve', 'despejado']],
    'Mar Abierto': [['despejado', 'nubes', 'lluvia', 'tormenta', 'despejado'], ['despejado', 'despejado', 'calor', 'tormenta', 'nubes'], ['lluvia', 'tormenta', 'nubes', 'niebla', 'lluvia'], ['tormenta', 'lluvia', 'nubes', 'niebla', 'despejado']],
  };
  T.clima = function (s, ciudad) {
    const info = D.reinosInfo[D.ciudades[ciudad].reino];
    const continente = info.cielo || info.continente;
    const estacion = Math.floor(((s.mundo.dia - 1) % 120) / 30);
    const lista = cielos[continente][estacion];
    return lista[mezcla(`${ciudad}${s.mundo.dia}`) % lista.length];
  };

  // ───── Edad ─────
  T.edad = function (s) {
    const x = s.personaje && s.mundo.personas[s.personaje.personaId];
    return x ? Math.floor((s.mundo.dia - x.nacido) / 120) : 0;
  };
  T.diasParaCumple = function (s) {
    const x = s.mundo.personas[s.personaje.personaId];
    return (120 - ((s.mundo.dia - x.nacido) % 120)) % 120;
  };
  A.ganchos.dia.push((s) => {
    if (!s.personaje) return;
    const x = s.mundo.personas[s.personaje.personaId];
    if (x && (s.mundo.dia - x.nacido) % 120 === 0) {
      J.diario(s, `Hoy cumples ${T.edad(s)} años.`);
    }
  });
})();
