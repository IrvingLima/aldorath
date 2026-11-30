// Aprender técnicas practicando, con maestros o con libros; llevar cuatro a la pelea (§17).
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const Q = (A.tecnicas = {});
  Q.LECCIONES = 5;

  A.ganchos.completar.push((p) => {
    p.tecnicas = p.tecnicas || {}; // id → { usos }
    p.equipadas = Array.isArray(p.equipadas) ? p.equipadas : null;
    p.lecciones = p.lecciones || { nivel: 0, n: 0 };
  });
  A.ganchos.validar.push((s) => {
    const p = s.personaje;
    return !p || (Boolean(p.tecnicas) && typeof p.tecnicas === 'object' && (p.equipadas === null || Array.isArray(p.equipadas)));
  });

  // Todas las técnicas que el personaje puede usar hoy, vengan de donde vengan.
  function origenes(p) {
    const clase = D.clases[p.clase];
    const escuela = D.escuelaClase[p.clase];
    const lista = [];
    P.ramasDe(p).slice().reverse().forEach((r) => {
      const h = p.maestria === r.id && r.habilidad.mult ? { ...r.habilidad, mult: r.habilidad.mult * 1.3 } : r.habilidad;
      lista.push({ ...h, escuela, origen: `Senda de ${r.nombre}` });
    });
    D.tecnicasNuevas.forEach((t) => { if (p.tecnicas[t.id] && t.escuela === escuela) lista.push({ ...t, origen: 'Aprendida' }); });
    A.ganchos.habilidades.flatMap((f) => f(p)).forEach((h) => lista.push({ ...h, escuela, origen: 'Tu clan' }));
    clase.habilidades.forEach((h) => lista.push({ ...h, escuela, origen: clase.nombre }));
    return lista;
  }

  Q.rango = (p, id) => D.usosRango.filter((u) => ((p.tecnicas[id] || {}).usos || 0) >= u).length - 1;
  // El rango sube la potencia y en los rangos III y V cambia lo que hace.
  Q.conRango = function (p, h) {
    const r = Q.rango(p, h.id);
    const mejoras = (h.mejoras && h.mejoras.length ? h.mejoras : D.mejoras[h.id]) || [];
    let x = { ...h, rango: r };
    if (x.mult) x.mult *= 1 + r * 0.08;
    if (r >= 2 && mejoras[0]) x = { ...x, ...mejoras[0] };
    if (r >= 4 && mejoras[1]) x = { ...x, ...mejoras[1] };
    return x;
  };
  Q.conocidas = (p) => origenes(p).map((h) => Q.conRango(p, h));
  Q.equipadas = function (p) {
    const todas = Q.conocidas(p);
    const elegidas = p.equipadas === null ? todas : p.equipadas.map((id) => todas.find((h) => h.id === id)).filter(Boolean);
    return elegidas.slice(0, D.maxEquipadas);
  };
  Q.equipar = function (p, id) {
    const actuales = Q.equipadas(p).map((h) => h.id);
    if (actuales.includes(id)) p.equipadas = actuales.filter((x) => x !== id);
    else {
      if (actuales.length >= D.maxEquipadas || !Q.conocidas(p).some((h) => h.id === id)) return false;
      p.equipadas = [...actuales, id];
    }
    return true;
  };

  const CAMBIOS = {
    area: () => 'alcanza a todos', aturde: (v) => `aturde (${v} %)`, salta: (v) => `salta a otro enemigo (${Math.round(v * 100)} % del daño)`, critico: (v) => `crítico +${v} %`,
    infalible: () => 'no puede fallar', drena: (v) => `te cura un ${Math.round(v * 100)} % del daño`, rompe: (v) => `reduce la armadura un ${Math.round((1 - v) * 100)} %`,
    turnos: (v) => `dura ${v} turnos`, grupo: () => 'protege o sana a todo tu bando', casteo: (v) => (v ? 'requiere canalizar' : 'sin canalizar'), usos: (v) => `${v} usos por pelea`,
    esquivas: (v) => `${v} esquivas seguras`, factor: () => 'el espíritu es mucho más fuerte',
  };
  Q.describirCambio = (m) => Object.entries(m).map(([k, v]) => (CAMBIOS[k] ? CAMBIOS[k](v) : k)).join(', ');
  // Siempre se ve qué viene y cuánto falta.
  Q.siguiente = function (p, h) {
    const r = Q.rango(p, h.id);
    if (r >= D.usosRango.length - 1) return null;
    const mejoras = (h.mejoras && h.mejoras.length ? h.mejoras : D.mejoras[h.id]) || [];
    const cambio = r + 1 === 2 ? mejoras[0] : r + 1 === 4 ? mejoras[1] : null;
    return {
      nombre: D.escuelas[h.escuela][1][r + 1], faltan: D.usosRango[r + 1] - ((p.tecnicas[h.id] || {}).usos || 0),
      efecto: cambio ? Q.describirCambio(cambio) : h.mult ? 'más potencia' : 'dominio',
    };
  };

  Q.practicar = function (s, id, veces) {
    const p = s.personaje;
    const antes = Q.rango(p, id);
    p.tecnicas[id] = { usos: ((p.tecnicas[id] || {}).usos || 0) + veces };
    if (Q.rango(p, id) > antes) {
      const h = Q.conocidas(p).find((x) => x.id === id);
      if (h) J.diario(s, `${h.nombre} alcanza el rango ${D.escuelas[h.escuela][1][Q.rango(p, id)]}.`);
    }
  };
  A.ganchos.pelea.push((s, pelea) => {
    Object.entries(pelea.tecnicas || {}).forEach(([id, n]) => Q.practicar(s, id, n));
  });

  Q.aprender = function (s, id) {
    const p = s.personaje;
    const t = D.tecnicasNuevas.find((x) => x.id === id);
    if (!t || p.tecnicas[id]) return false;
    p.tecnicas[id] = { usos: 0 };
    J.diario(s, `Aprendes ${t.nombre}.`);
    return true;
  };

  // ───── Maestros ─────
  Q.presente = function (s, m) {
    const h = s.mundo.hora;
    const dentro = m.abre < m.cierra ? h >= m.abre && h < m.cierra : h >= m.abre || h < m.cierra % 24;
    return dentro && (s.mundo.dia % 7) !== 0; // descansa el Día de Feria
  };
  Q.maestrosAqui = (p) => D.maestros.filter((m) => m.ciudad === p.ciudad);
  Q.lecciones = (p) => (p.lecciones.nivel === p.nivel ? p.lecciones.n : 0);
  Q.precio = (p, t) => Math.round(t.precio * P.rasgos(p.razas).precio);
  Q.motivo = function (s, m, t) {
    const p = s.personaje;
    if (p.tecnicas[t.id]) return 'Ya la conoces';
    if (t.escuela !== D.escuelaClase[p.clase]) return `Es de la escuela de ${D.escuelas[t.escuela][0]}; la tuya es ${D.escuelas[D.escuelaClase[p.clase]][0]}`;
    if (!Q.presente(s, m)) return `Recibe de ${m.abre}:00 a ${m.cierra}:00, salvo el Día de Feria`;
    if (p.nivel < t.nivel) return `Pide nivel ${t.nivel}`;
    if (Q.lecciones(p) >= Q.LECCIONES) return 'No puedes asimilar más lecciones hasta subir de nivel';
    if (p.cobre < Q.precio(p, t)) return 'No te alcanza';
    return '';
  };
  // Las técnicas avanzadas piden demostrar algo: una prueba que no es a muerte.
  Q.estudiar = function (s, ciudadMaestro, id, rng = Math.random) {
    const p = s.personaje;
    const m = Q.maestrosAqui(p).find((x) => x.nombre === ciudadMaestro);
    const t = D.tecnicasNuevas.find((x) => x.id === id);
    if (!m || !t || !m.escuelas.includes(t.escuela) || Q.motivo(s, m, t)) return null;
    let informe = null;
    if (t.prueba) {
      const rango = D.rangos[D.rangos.findIndex((r) => r.id === P.rango(p))].id;
      const f = D.fuerzaRango[rango];
      const k = D.escalaRango[rango] * 0.7;
      D.enemigos.rival = { nombre: `${m.nombre}, ${m.apodo}`, pv: Math.round(f.pv * k), dano: f.dano.map((d) => Math.round(d * k)), armadura: f.armadura, agilidad: f.agilidad, xp: 0, botin: [], arquetipo: null };
      informe = J.informe({ nombre: `La prueba de ${m.apodo}` });
      informe.pelea = J.pelear(s, ['rival'], 1, rng);
      Object.assign(informe, { resultado: informe.pelea.resultado, prueba: true, notas: [] });
      J.pasarHoras(s, 3);
      if (informe.resultado !== 'victoria') {
        p.pv = Math.max(1, p.pv);
        informe.notas = [`${m.apodo}: «Todavía no. Vuelve cuando aguantes».`];
        return informe;
      }
      informe.notas = [`Aprendes ${t.nombre}.`];
    } else J.pasarHoras(s, 2);
    p.cobre -= Q.precio(p, t);
    p.lecciones = { nivel: p.nivel, n: Q.lecciones(p) + 1 };
    Q.aprender(s, id);
    return informe || `${m.apodo} te enseña ${t.nombre}.`;
  };
  // Entrenar con un maestro afina una técnica que ya llevas.
  Q.entrenar = function (s, nombre, id) {
    const p = s.personaje;
    const m = Q.maestrosAqui(p).find((x) => x.nombre === nombre);
    const h = Q.conocidas(p).find((x) => x.id === id);
    const precio = 30 + p.nivel * 8;
    if (!m || !h || !m.escuelas.includes(h.escuela) || !Q.presente(s, m) || Q.lecciones(p) >= Q.LECCIONES || p.cobre < precio) return null;
    p.cobre -= precio;
    p.lecciones = { nivel: p.nivel, n: Q.lecciones(p) + 1 };
    Q.practicar(s, id, 5);
    J.pasarHoras(s, 3);
    return `Tres horas con ${m.apodo}: ${h.nombre} +5 de práctica.`;
  };

  Q.leer = function (s, objetoId) {
    const p = s.personaje;
    const o = D.objetos[objetoId];
    if (!o || o.clase !== 'libro' || !p.mochila[objetoId]) return null;
    const t = D.tecnicasNuevas.find((x) => x.id === o.tecnica);
    if (!t || t.escuela !== D.escuelaClase[p.clase] || p.tecnicas[t.id]) return null;
    P.agregar(p, objetoId, -1);
    J.pasarHoras(s, 4);
    Q.aprender(s, t.id);
    return `Estudias el tratado y aprendes ${t.nombre}.`;
  };
})();
