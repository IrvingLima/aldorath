// El mercado como lugar (§18) y el comercio que se entiende (§19).
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const T = A.tiempo;
  const W = A.mundo;
  const M = (A.mercado = {});

  A.ganchos.mundo.push((s) => { s.mundo.saturacion = s.mundo.saturacion || {}; });
  A.ganchos.completar.push((p) => {
    p.tratos = p.tratos || {}; // confianza con cada puesto
    p.ventas = p.ventas || {}; // ventas hechas de cada objeto, para intuir su precio justo
    p.precios = p.precios || {}; // lo que viste en cada ciudad y cuándo
    p.compras = p.compras || {};
    p.caravana = p.caravana || null;
  });

  // ───── Puestos y tenderos ─────
  const puesto = (id, nombre, abre, cierra, descansa, gusta, frases) => ({ id, nombre, abre, cierra, descansa, gusta, frases });
  M.TIPOS = [
    puesto('armero', 'La forja', 7, 20, 7, ['hierro', 'carbon', 'lingote_hierro', 'lingote_plata', 'escama', 'piedra_troll'], ['Acero honrado, precio honrado.', 'Si se rompe, es que no era mío.']),
    puesto('peletero', 'Cueros y armaduras', 8, 19, 3, ['piel', 'colmillo', 'seda', 'pluma', 'marfil'], ['Eso te quedará como una segunda piel.', 'Nada de regateos con el cuero bueno… bueno, un poco.']),
    puesto('botica', 'La botica', 7, 21, 6, ['hierba', 'flor_luna', 'raiz', 'seda', 'cola'], ['Lo amargo cura.', 'No preguntes de qué está hecho.']),
    puesto('cacharrero', 'Cacharrería', 8, 20, 5, ['madera', 'madera_noble', 'pescado', 'carne', 'gema', 'hueso', 'insignia'], ['Todo sirve para algo.', 'Hoy casi me deshago de eso. Casi.']),
    puesto('librero', 'Libros y tratados', 10, 18, 2, ['sello', 'cristal'], ['El saber pesa, y se paga al peso.', 'No manoseéis los márgenes.']),
    puesto('ambulante', 'El carromato ambulante', 9, 17, 0, ['cristal', 'gema', 'trofeo_mundo', 'corazon_bestia', 'corona_troll', 'insignia'], ['Hoy estoy, mañana quién sabe.', 'Traído de donde no vas a ir.']),
  ];
  const mezcla = (t) => T.mezcla(t);
  const semana = (s) => Math.floor((s.mundo.dia - 1) / 7);
  const diaSemana = (s) => ((s.mundo.dia - 1) % 7) + 1;
  // El carromato pasa dos días por semana, distintos en cada ciudad.
  M.diasAmbulante = (ciudad) => { const a = (mezcla(ciudad) % 6) + 1; return [a, (a + 2) % 7 + 1]; };

  M.tendero = function (ciudad, id) {
    const c = A.culturas[D.ciudades[ciudad].reino];
    const n = mezcla(`${ciudad}:${id}`);
    return `${c.inicios[n % c.inicios.length]}${c.finales[(n >> 3) % c.finales.length]} ${c.apellidos[(n >> 5) % c.apellidos.length]}`;
  };
  M.puestos = function (s) {
    const ciudad = s.personaje.ciudad;
    const h = s.mundo.hora;
    return M.TIPOS.map((t) => {
      const ambulante = t.id === 'ambulante';
      const dias = ambulante ? M.diasAmbulante(ciudad) : null;
      const hoyViene = !ambulante || dias.includes(diaSemana(s));
      const descansa = !ambulante && diaSemana(s) === t.descansa;
      const abierto = hoyViene && !descansa && h >= t.abre && h < t.cierra && !s.mundo.plagas[ciudad];
      let aviso = '';
      if (s.mundo.plagas[ciudad]) aviso = 'Cerrado por la plaga';
      else if (!hoyViene) aviso = `Vuelve el ${D.diasSemana[(dias.slice().sort().find((d) => d > diaSemana(s)) || Math.min(...dias)) - 1]}`;
      else if (descansa) aviso = 'Hoy descansa; mañana abre';
      else if (!abierto) aviso = `Abre de ${t.abre}:00 a ${t.cierra}:00`;
      return { ...t, tendero: M.tendero(ciudad, t.id), abierto, aviso, frase: t.frases[(s.mundo.dia + mezcla(t.id)) % t.frases.length] };
    });
  };
  const abierto = (s, id) => M.puestos(s).find((x) => x.id === id && x.abierto);

  // Surtido: lo fijo del oficio, la pieza rara de la semana y lo que traiga el camino.
  M.surtido = function (s, id) {
    const p = s.personaje;
    const ciudad = p.ciudad;
    const arma = D.clases[p.clase].arma;
    const elegir = (lista, n, sal) => {
      const copia = lista.slice();
      const salida = [];
      let k = mezcla(`${ciudad}${sal}`);
      while (copia.length && salida.length < n) {
        k = (k * 31 + 7) % 100003;
        salida.push(copia.splice(k % copia.length, 1)[0]);
      }
      return salida;
    };
    const sirve = (x) => D.objetos[x] && P.puedeUsar(p, x);
    const forja = W.enForja(p);
    const libros = D.tecnicasNuevas.filter((t) => t.escuela === D.escuelaClase[p.clase] && !p.tecnicas[t.id]).map((t) => `libro_${t.id}`);
    const fijo = {
      armero: [`${arma}1`, `${arma}2`, ...forja.filter((x) => D.objetos[x].clase === 'arma')],
      peletero: ['ropa', 'cuero', 'tunica', 'malla', ...forja.filter((x) => D.objetos[x].clase === 'armadura')].filter(sirve),
      botica: ['pocion', 'eter'],
      cacharrero: ['pico', 'hoz', 'hacha', 'cana', 'cuchillo', 'diapason'],
      librero: elegir(libros, 1, `lib${semana(s)}`),
      ambulante: [],
    }[id] || [];
    const raros = {
      armero: ['escudo', 'anillo_fuerza'], peletero: ['cuero_reforzado', 'alforjas', 'capa_viaje'], botica: ['pocion_mayor', 'elixir_fuerza', 'elixir_agilidad', 'elixir_mente', 'veneno_filo'],
      cacharrero: ['guiso', 'ahumado', 'caldo', 'escudo'], librero: libros,
    }[id];
    const unico = raros ? elegir(raros.filter((x) => D.objetos[x] && !fijo.includes(x)), 1, `${id}${semana(s)}`) : [];
    let lote = [];
    if (id === 'ambulante') {
      const bolsa = ['pocion', 'pocion_mayor', 'eter', 'guiso', 'banquete', 'alforjas', 'capa_viaje', 'anillo_agil', 'anillo_mente', 'elixir_fuerza', 'veneno_filo', 'escudo', 'amuleto_vida', ...libros];
      lote = elegir(bolsa, 10, `amb${s.mundo.dia}`);
      // §8: los cristales solo se venden a ciertos mercaderes.
      if (['Qazhar', 'Veylmar'].includes(ciudad)) lote.unshift('cristal');
    }
    return [...new Set([...fijo, ...lote, ...unico])].map((x) => ({ id: x, unico: unico.includes(x), precio: M.precioCompra(s, x) }));
  };

  M.precioCompra = function (s, id) {
    const base = P.precioCompra(s.personaje, id);
    return id === 'cristal' ? base * 3 : base;
  };
  M.comprar = function (s, puestoId, id) {
    const p = s.personaje;
    const o = D.objetos[id];
    const oferta = M.surtido(s, puestoId).find((x) => x.id === id);
    if (!abierto(s, puestoId) || !oferta || p.cobre < oferta.precio || (o.clase === 'herramienta' && p.mochila[id])) return false;
    p.cobre -= oferta.precio;
    if (o.clase === 'arma') p.armasGuardadas.push({ id, durabilidad: o.durabilidad });
    else if (o.clase === 'armadura') p.armadurasGuardadas.push(id);
    else P.agregar(p, id);
    p.tratos[`${p.ciudad}:${puestoId}`] = Math.min(100, (p.tratos[`${p.ciudad}:${puestoId}`] || 0) + 1);
    return true;
  };

  // ───── Vender: demanda de la semana, saturación y regateo ─────
  const vendibles = () => Object.keys(D.objetos).filter((id) => D.objetos[id].clase === 'material' || D.objetos[id].clase === 'consumible');
  M.demanda = function (s, ciudad = s.personaje.ciudad) {
    const lista = ['cola', 'piel', 'colmillo', 'seda', 'hueso', 'hierro', 'hierba', 'carne', 'madera', 'pescado', 'lingote_hierro', 'flor_luna', 'pocion'].filter((x) => vendibles().includes(x));
    return lista[mezcla(`${ciudad}dem${semana(s)}`) % lista.length];
  };
  const saturado = (s, id) => (s.mundo.saturacion[`${s.personaje.ciudad}:${id}`] || 0);
  M.CLIENTES = [
    { id: 'apurado', nombre: 'con prisa', tolerancia: 0.25 }, { id: 'tacano', nombre: 'de los que cuentan cada cobre', tolerancia: -0.2 },
    { id: 'curioso', nombre: 'con curiosidad', tolerancia: 0.05 }, { id: 'rico', nombre: 'de bolsa generosa', tolerancia: 0.35 },
  ];
  // La oferta de hoy para una unidad en un puesto.
  M.oferta = function (s, puestoId, id) {
    const p = s.personaje;
    const puestoAbierto = abierto(s, puestoId);
    const o = D.objetos[id];
    if (!puestoAbierto || !o || !p.mochila[id] || o.clase === 'herramienta') return null;
    const gusta = puestoAbierto.gusta.includes(id);
    const base = P.precioVenta(p, id) * (gusta ? 1.25 : 0.9) * (M.demanda(s) === id ? 1.5 : 1) * Math.max(0.5, 1 - saturado(s, id) * 0.04);
    const cliente = M.CLIENTES[mezcla(`${p.ciudad}${puestoId}${id}${s.mundo.dia}${p.ventas[id] || 0}`) % M.CLIENTES.length];
    return { precio: Math.max(1, Math.round(base)), gusta, demanda: M.demanda(s) === id, saturado: saturado(s, id) >= 5, cliente, tendero: puestoAbierto.tendero };
  };
  M.REGATEO = [{ nombre: 'Aceptar', extra: 0, base: 100 }, { nombre: 'Pedir un poco más', extra: 0.15, base: 62 }, { nombre: 'Apretar', extra: 0.35, base: 30 }];
  M.probabilidad = function (s, puestoId, nivel, oferta) {
    if (!nivel) return 100;
    const p = s.personaje;
    const confianza = (p.tratos[`${p.ciudad}:${puestoId}`] || 0) * 0.3;
    return Math.round(Math.max(5, Math.min(95, M.REGATEO[nivel].base + oferta.cliente.tolerancia * 60 + p.stats.carisma * 1.2 + confianza + (p.oficios.includes('Mercader') ? 10 : 0))));
  };
  M.vender = function (s, puestoId, id, nivel = 0, cantidad = 1, rng = Math.random) {
    const p = s.personaje;
    const o = M.oferta(s, puestoId, id);
    if (!o || !M.REGATEO[nivel]) return null;
    const clave = `${p.ciudad}:${puestoId}`;
    if (rng() * 100 >= M.probabilidad(s, puestoId, nivel, o)) {
      // Pasarse tiene consecuencias: se va y lo cuenta.
      p.tratos[clave] = Math.max(-20, (p.tratos[clave] || 0) - 3);
      if (nivel === 2) W.ganarFama(s, W.reinoDe(p.ciudad), -1);
      J.pasarHoras(s, 1);
      return { hecho: false, texto: `${o.tendero} niega con la cabeza. «¿Por quién me tomas?»` };
    }
    const n = Math.min(Math.max(1, cantidad), p.mochila[id]);
    let total = 0;
    for (let i = 0; i < n; i += 1) {
      total += Math.max(1, Math.round(o.precio * (1 + M.REGATEO[nivel].extra) * Math.max(0.5, 1 - i * 0.03)));
      s.mundo.saturacion[`${p.ciudad}:${id}`] = saturado(s, id) + 1;
    }
    P.agregar(p, id, -n);
    p.cobre += total;
    p.ventas[id] = (p.ventas[id] || 0) + n;
    p.tratos[clave] = Math.min(100, (p.tratos[clave] || 0) + (nivel ? 2 : 1));
    if (p.oficios.includes('Mercader')) A.oficios.practicar(s, 'Mercader', Math.min(30, Math.ceil(total / 60)));
    const frase = nivel === 2 ? '«Me has pillado generoso.»' : nivel === 1 ? '«Hecho. Pero solo por ser tú.»' : '«Trato cerrado.»';
    return { hecho: true, total, texto: `${o.tendero}: ${frase} Cobras ${P.dinero(total)}.` };
  };
  // Con tres ventas ya intuyes cuánto vale de verdad.
  M.pista = (p, id) => ((p.ventas[id] || 0) >= 3 ? `Precio justo aproximado: ${P.dinero(P.precioVenta(p, id))}` : '');
  A.ganchos.dia.push((s) => {
    Object.keys(s.mundo.saturacion).forEach((k) => {
      s.mundo.saturacion[k] -= 1;
      if (s.mundo.saturacion[k] <= 0) delete s.mundo.saturacion[k];
    });
  });

  // ───── Comercio entre ciudades ─────
  M.anotarPrecios = function (s) {
    const p = s.personaje;
    p.precios[p.ciudad] = { dia: s.mundo.dia, v: Object.fromEntries(Object.keys(D.mercancias).map((id) => [id, W.precios(s, id).venta])) };
  };
  // Para cada mercancía: lo que cuesta aquí y la mejor venta que conoces.
  M.rutas = function (s) {
    const p = s.personaje;
    return Object.entries(D.mercancias).filter(([, g]) => !g.soloMercader || p.oficios.includes('Mercader')).map(([id, g]) => {
      const aqui = W.precios(s, id);
      let mejor = null;
      Object.entries(p.precios).forEach(([ciudad, dato]) => {
        if (ciudad === p.ciudad || !D.ciudades[ciudad]) return;
        const ruta = W.ruta(p, ciudad);
        const unidades = Math.min(W.capacidad(p) - W.cargaActual(p), Math.floor(Math.max(0, p.cobre - ruta.pasaje) / aqui.compra));
        const margen = dato.v[id] - aqui.compra;
        const gasto = ruta.pasaje + ruta.dias * Math.round(J.COSTO_POSADA * 0.4 + 5);
        const neto = margen * unidades - gasto;
        const porDia = Math.round(neto / Math.max(1, ruta.dias));
        if (!mejor || porDia > mejor.porDia) mejor = { ciudad, venta: dato.v[id], dia: dato.dia, margen, unidades, gasto, neto, porDia, dias: ruta.dias };
      });
      return { id, nombre: g.nombre, compra: aqui.compra, vende: aqui.venta, tienes: p.carga[id] || 0, mejor };
    });
  };
  M.consejo = function (s) {
    const buenas = M.rutas(s).filter((r) => r.mejor && r.mejor.neto > 0 && r.mejor.unidades > 0).sort((a, b) => b.mejor.porDia - a.mejor.porDia);
    if (buenas.length) {
      const r = buenas[0];
      return {
        id: r.id, ciudad: r.mejor.ciudad,
        texto: `Compra ${r.mejor.unidades} de ${r.nombre.toLowerCase()} a ${P.dinero(r.compra)} y véndelo en ${r.mejor.ciudad} (a ${P.dinero(r.mejor.venta)} según lo viste hace ${s.mundo.dia - r.mejor.dia} días). Descontando ${P.dinero(r.mejor.gasto)} de viaje, la ganancia rondaría ${P.dinero(r.mejor.neto)}: ${P.dinero(Math.max(0, r.mejor.porDia))} por día.`,
      };
    }
    if (Object.keys(s.personaje.precios).length < 2) {
      const vecina = Object.keys(D.ciudades).filter((c) => c !== s.personaje.ciudad && !W.porMar(s.personaje.ciudad, c)).sort((a, b) => W.distancia(s.personaje.ciudad, a) - W.distancia(s.personaje.ciudad, b))[0];
      return { ciudad: vecina, texto: `Aún no conoces otros precios. Haz un primer circuito corto: visita ${vecina}, mira su comercio y vuelve.` };
    }
    return { texto: 'Ahora mismo ninguna ruta que conozcas paga el viaje. Espera a que cambien los precios o explora ciudades nuevas.' };
  };
  // Envuelve la compraventa para contar al final cuánto se ganó y por qué.
  const comerciar = W.comerciar;
  W.comerciar = function (s, id, cantidad) {
    const p = s.personaje;
    if (cantidad > 0) {
      const n = comerciar(s, id, cantidad);
      if (n > 0) p.compras[id] = { ciudad: p.ciudad, dia: s.mundo.dia };
      return n;
    }
    const coste = (p.costes || {})[id] || 0;
    const venta = W.precios(s, id).venta;
    const n = comerciar(s, id, cantidad);
    if (n < 0 && p.compras[id]) {
      const u = -n;
      const origen = p.compras[id];
      const viaje = origen.ciudad === p.ciudad ? 0 : (D.ciudades[origen.ciudad] ? W.ruta({ ...p, ciudad: origen.ciudad }, p.ciudad).pasaje : 0) + (s.mundo.dia - origen.dia) * 5;
      p.resumenComercio = `Compraste ${u} de ${D.mercancias[id].nombre.toLowerCase()} en ${origen.ciudad} por ${P.dinero(Math.round(coste * u))}; vendes en ${p.ciudad} por ${P.dinero(venta * u)}; gastos de viaje ${P.dinero(viaje)}. Resultado: ${venta * u - coste * u - viaje >= 0 ? '+' : '−'}${P.dinero(Math.abs(Math.round(venta * u - coste * u - viaje)))}.`;
    }
    return n;
  };

  // ───── Caravanas con historia: rutas largas con recompensa ─────
  M.CARAVANAS = [
    { id: 'sal_norte', desde: 'Kordal', hasta: 'Isenvar', mercancia: 'sal', n: 10, deposito: 200, paga: 1600, dias: 25, escena: 'La ballenera Sveina huele a grasa y a prisa: sin sal, la caza de todo un invierno se pudrirá en el muelle.' },
    { id: 'especias_forja', desde: 'Qazhar', hasta: 'Vorgath', mercancia: 'especias', n: 10, deposito: 900, paga: 6500, dias: 30, escena: 'Un maestro enano jura que su fragua no templa bien desde que su esposa dejó de cocinar con azafrán de Qazhar. Paga lo que haga falta.' },
    { id: 'seda_trono', desde: 'Ulweth', hasta: 'Aldenmar', mercancia: 'seda_fina', n: 12, deposito: 1800, paga: 12000, dias: 30, escena: 'La coronación vuelve a anunciarse y la regente quiere seda del bosque. Alguien más quiere que no llegue.' },
  ];
  M.aceptarCaravana = function (s, id) {
    const p = s.personaje;
    const c = M.CARAVANAS.find((x) => x.id === id);
    if (!c || p.caravana || p.ciudad !== c.desde || p.cobre < c.deposito) return false;
    p.cobre -= c.deposito;
    p.caravana = { id, limite: s.mundo.dia + c.dias };
    J.diario(s, `Aceptas llevar ${D.mercancias[c.mercancia].nombre.toLowerCase()} a ${c.hasta}.`);
    return true;
  };
  M.entregarCaravana = function (s) {
    const p = s.personaje;
    const c = p.caravana && M.CARAVANAS.find((x) => x.id === p.caravana.id);
    if (!c || p.ciudad !== c.hasta || (p.carga[c.mercancia] || 0) < c.n || s.mundo.dia > p.caravana.limite) return null;
    p.carga[c.mercancia] -= c.n;
    if (!p.carga[c.mercancia]) delete p.carga[c.mercancia];
    p.cobre += c.paga + c.deposito;
    p.caravana = null;
    p.hazanas.push(`cumplir la caravana de ${c.hasta}`);
    J.cronica(s, 'hazana', `${p.nombre} cumple la caravana de ${c.desde} a ${c.hasta}.`);
    W.ganarFama(s, W.reinoDe(p.ciudad), 40);
    return `Entregas la carga en ${c.hasta}: ${P.dinero(c.paga)} y tu depósito de vuelta.`;
  };
  A.ganchos.dia.push((s) => {
    const p = s.personaje;
    if (p && p.caravana && s.mundo.dia > p.caravana.limite) {
      p.caravana = null;
      J.diario(s, 'La caravana llegó tarde: pierdes el depósito.');
    }
  });
})();
