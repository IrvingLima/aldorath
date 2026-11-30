// Creación y estadísticas del personaje, dinero, nivel e inventario.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = (A.personaje = {});

  P.PUNTOS = 10;
  P.MIN = 1;
  P.MAX = 3;

  // Una raza mixta hereda el promedio de los rasgos de sus padres (§3).
  P.rasgos = function (razas) {
    const lista = razas.map((id) => D.razas[id] || D.razas.humano);
    const prom = (clave, base) => lista.reduce((s, r) => s + (r[clave] ?? base), 0) / lista.length;
    const mods = {};
    D.stats.forEach(([id]) => {
      mods[id] = Math.round(lista.reduce((s, r) => s + (r.mods[id] || 0), 0) / lista.length);
    });
    return {
      mods,
      xp: prom('xp', 1), paga: prom('paga', 1), precio: prom('precio', 1),
      magia: prom('magia', 1), enemigoPV: prom('enemigoPV', 1), iniciativa: prom('iniciativa', 0),
    };
  };

  P.nombreRaza = function (razas) {
    if (razas.length === 1) return D.razas[razas[0]].nombre;
    if (razas.includes('humano') && razas.includes('elfo')) return 'Semielfo';
    return `Mestizo de ${razas.map((r) => D.razas[r].nombre.toLowerCase()).join(' y ')}`;
  };

  P.validarPuntos = function (puntos) {
    const valores = D.stats.map(([id]) => puntos[id]);
    return valores.every((v) => Number.isInteger(v) && v >= P.MIN && v <= P.MAX)
      && valores.reduce((s, v) => s + v, 0) === P.PUNTOS;
  };

  // Stats al nacer: puntos repartidos + raza + clase + origen, nunca por debajo de 1.
  P.statsIniciales = function (puntos, razas, clase, origen) {
    const r = P.rasgos(razas);
    const stats = {};
    D.stats.forEach(([id]) => {
      stats[id] = Math.max(1, puntos[id] + (r.mods[id] || 0)
        + (D.clases[clase].mods[id] || 0) + ((D.origenes[origen].mods || {})[id] || 0));
    });
    return stats;
  };

  P.crear = function (o, dia) {
    if (!o.nombre || !o.nombre.trim()) throw new Error('Falta el nombre.');
    if (!P.validarPuntos(o.puntos)) throw new Error('El reparto de puntos no es válido.');
    if (o.oficios.length !== 2) throw new Error('Elige dos oficios.');
    const origen = D.origenes[o.origen];
    const clase = D.clases[o.clase];
    const calidad = origen.arma || 0;
    const p = {
      nombre: o.nombre.trim().slice(0, 40),
      apariencia: (o.apariencia || '').trim().slice(0, 300),
      razas: o.razas.slice(), clase: o.clase, origen: o.origen, ciudad: o.ciudad,
      oficios: o.oficios.slice(),
      nivel: 1, xp: 0, puntosLibres: 0,
      edadInicial: Math.max(16, Math.min(40, Math.round(o.edad || 18))), genero: o.genero || 'sin decir',
      apellido: (o.apellido || '').trim().slice(0, 30), cumple: o.cumple || null,
      blason: o.blason || null, rasgosFisicos: o.rasgosFisicos || null,
      stats: P.statsIniciales(o.puntos, o.razas, o.clase, o.origen),
      cobre: origen.cobre, repGremio: origen.rep || 0,
      arma: { id: `${clase.arma}${calidad}`, durabilidad: D.objetos[`${clase.arma}${calidad}`].durabilidad },
      armadura: 'ropa',
      mochila: origen.pociones ? { pocion: origen.pociones } : {},
      armasGuardadas: [], armadurasGuardadas: [],
      tactica: { pocion: 35, retirada: 15, apagadas: [] },
      nacimiento: dia, victorias: 0, hazanas: [], diario: [],
    };
    P.completar(p);
    p.pv = P.pvMax(p);
    p.mana = P.manaMax(p);
    return p;
  };

  // Campos añadidos después de la primera versión; sirve para partidas antiguas.
  P.completar = function (p) {
    p.oficioXP = p.oficioXP || {};
    p.recetas = p.recetas || [];
    p.ramas = p.ramas || [];
    p.maestria = p.maestria || null;
    p.efectos = p.efectos || [];
    A.ganchos.completar.forEach((f) => f(p));
    return p;
  };

  P.ramasDe = (p) => p.ramas.map((id) => D.ramas[p.clase].find((r) => r.id === id));

  // Suma los bonos de las ramas; la maestría duplica los de su rama.
  P.bonos = function (p) {
    const total = {
      pv: 0, mana: 0, dano: 0, magia: 0, armadura: 0, critico: 0, agilidad: 0, cura: 0, paga: 0, botin: 0, recoleccion: 0,
      precio: 0, viaje: 0, emboscada: 0, xp: 0, cosecha: 0, favor: 0, carga: 0, primerCritico: 0, irrompible: 0, secretos: 0,
      stats: {}, companeros: [],
    };
    const sumar = (bono, veces = 1) => Object.entries(bono).forEach(([clave, valor]) => {
      if (clave === 'companero') total.companeros.push({ ...valor, factor: valor.factor * (veces === 2 ? 1.4 : 1) });
      else if (clave === 'stats') Object.entries(valor).forEach(([k, v]) => { total.stats[k] = (total.stats[k] || 0) + v * veces; });
      else total[clave] += valor * veces;
    });
    P.ramasDe(p).forEach((r) => sumar(r.bono, p.maestria === r.id ? 2 : 1));
    A.ganchos.bonos.forEach((f) => f(p).forEach((b) => sumar(b)));
    return total;
  };

  P.pvMax = (p) => Math.round((40 + p.stats.resistencia * 8 + D.clases[p.clase].pv + 10 * (p.nivel - 1)) * (1 + P.bonos(p).pv));
  P.manaMax = (p) => Math.round((D.clases[p.clase].mana + p.stats.inteligencia * 3
    + D.clases[p.clase].manaNivel * (p.nivel - 1) + (D.objetos[p.armadura].mana || 0)) * (1 + P.bonos(p).mana));

  P.nombreArma = (a) => a.nombre || D.objetos[a.id].nombre;
  P.durabilidadMax = (a) => a.max || D.objetos[a.id].durabilidad;

  P.NIVEL_MAX = 100;
  P.xpParaSubir = (nivel) => {
    if (nivel <= 20) return 100 * nivel;
    if (nivel >= 90) return 11700;
    return 130 * nivel;
  };

  // Devuelve cuántos niveles se ganaron.
  P.ganarXP = function (p, cantidad) {
    const xp = Math.max(1, Math.round(cantidad * P.rasgos(p.razas).xp * (1 + P.bonos(p).xp)));
    p.xp += xp;
    let subidas = 0;
    while (p.nivel < P.NIVEL_MAX && p.xp >= P.xpParaSubir(p.nivel)) {
      p.xp -= P.xpParaSubir(p.nivel);
      const antesPV = P.pvMax(p);
      const antesMana = P.manaMax(p);
      p.nivel += 1;
      p.puntosLibres += 2;
      p.pv += P.pvMax(p) - antesPV;
      p.mana += P.manaMax(p) - antesMana;
      subidas += 1;
    }
    if (p.nivel >= P.NIVEL_MAX) p.xp = 0;
    return { xp, subidas };
  };

  P.TOPE_SUAVE = 20;
  // Si ya no queda ningún atributo barato, el último punto suelto vale por dos.
  P.costoStat = (p, id) => {
    if (p.stats[id] < P.TOPE_SUAVE) return 1;
    return p.puntosLibres === 1 && Object.values(p.stats).every((v) => v >= P.TOPE_SUAVE) ? 1 : 2;
  };
  P.subirStat = function (p, id) {
    if (!(id in p.stats) || p.puntosLibres < P.costoStat(p, id)) return false;
    const costo = P.costoStat(p, id);
    const antesPV = P.pvMax(p);
    const antesMana = P.manaMax(p);
    p.stats[id] += 1;
    p.puntosLibres -= costo;
    p.pv += P.pvMax(p) - antesPV;
    p.mana += P.manaMax(p) - antesMana;
    return true;
  };

  P.rango = function (p) {
    return D.rangos.filter((r) => p.repGremio >= r.rep && p.nivel >= (r.nivel || 1)).pop().id;
  };

  // 1 corona = 100 lunas = 10.000 cobres (§8).
  P.dinero = function (cobre) {
    const c = Math.max(0, Math.floor(cobre));
    const partes = [];
    const oro = Math.floor(c / 10000);
    const plata = Math.floor((c % 10000) / 100);
    const resto = c % 100;
    if (oro) partes.push(`${oro} ${oro === 1 ? 'corona' : 'coronas'}`);
    if (plata) partes.push(`${plata} ${plata === 1 ? 'luna' : 'lunas'}`);
    if (resto || !partes.length) partes.push(`${resto} ${resto === 1 ? 'cobre' : 'cobres'}`);
    return partes.join(' ');
  };

  P.precioCompra = function (p, id) {
    const carisma = 1 - Math.min(0.25, p.stats.carisma * 0.02);
    const rebaja = 1 - Math.max(-0.5, Math.min(0.4, P.bonos(p).precio));
    return Math.max(1, Math.round(D.objetos[id].precio * P.rasgos(p.razas).precio * carisma * rebaja));
  };
  P.precioVenta = (p, id) => Math.max(1, Math.round(D.objetos[id].precio * (D.objetos[id].clase === 'material' ? 1 : 0.4)
    * (1 + Math.min(0.2, p.stats.carisma * 0.01))));
  P.precioVentaArma = (p, a) => Math.round(P.precioVenta(p, a.id) * (1 + (a.bono || 0) * 4));

  P.vender = function (p, id, cantidad) {
    const n = Math.min(cantidad, p.mochila[id] || 0);
    if (n <= 0 || D.objetos[id].clase === 'herramienta') return 0;
    const total = P.precioVenta(p, id) * n;
    p.cobre += total;
    P.agregar(p, id, -n);
    return total;
  };
  P.venderArma = function (p, i) {
    const a = p.armasGuardadas[i];
    if (!a) return 0;
    const total = P.precioVentaArma(p, a);
    p.cobre += total;
    p.armasGuardadas.splice(i, 1);
    return total;
  };
  P.venderArmadura = function (p, i) {
    const id = p.armadurasGuardadas[i];
    if (!id) return 0;
    const total = P.precioVenta(p, id);
    p.cobre += total;
    p.armadurasGuardadas.splice(i, 1);
    return total;
  };

  P.puedeUsar = function (p, id) {
    const o = D.objetos[id];
    if (o.clase === 'arma') return o.tipo === D.clases[p.clase].arma;
    if (o.clase === 'armadura') return !o.solo || o.solo.includes(p.clase);
    return true;
  };

  P.agregar = function (p, id, n = 1) {
    p.mochila[id] = (p.mochila[id] || 0) + n;
    if (p.mochila[id] <= 0) delete p.mochila[id];
  };

  P.comprar = function (p, id) {
    const o = D.objetos[id];
    const precio = P.precioCompra(p, id);
    if (p.cobre < precio || !P.puedeUsar(p, id) || o.clase === 'material') return false;
    if (o.soloTaller && !(A.mundo && A.mundo.enForja(p).includes(id))) return false;
    if (o.clase === 'herramienta' && p.mochila[id]) return false;
    p.cobre -= precio;
    if (o.clase === 'arma') p.armasGuardadas.push({ id, durabilidad: o.durabilidad });
    else if (o.clase === 'armadura') p.armadurasGuardadas.push(id);
    else P.agregar(p, id);
    return true;
  };

  P.equiparArma = function (p, i) {
    const nueva = p.armasGuardadas[i];
    if (!nueva) return;
    p.armasGuardadas.splice(i, 1, p.arma);
    p.arma = nueva;
  };

  P.equiparArmadura = function (p, i) {
    const nueva = p.armadurasGuardadas[i];
    if (!nueva) return;
    p.armadurasGuardadas.splice(i, 1, p.armadura);
    p.armadura = nueva;
    p.mana = Math.min(p.mana, P.manaMax(p));
  };

  P.costoReparacion = function (p) {
    const o = D.objetos[p.arma.id];
    const max = P.durabilidadMax(p.arma);
    const falta = max - p.arma.durabilidad;
    return falta <= 0 ? 0 : Math.max(1, Math.round((falta / max) * o.precio * 0.4));
  };

  P.reparar = function (p) {
    const costo = P.costoReparacion(p);
    if (!costo || p.cobre < costo) return false;
    p.cobre -= costo;
    p.arma.durabilidad = P.durabilidadMax(p.arma);
    return true;
  };

  P.usarConsumible = function (p, id) {
    const o = D.objetos[id];
    if (!p.mochila[id] || o.clase !== 'consumible') return false;
    if (o.cura && p.pv >= P.pvMax(p)) return false;
    if (o.mana && p.mana >= P.manaMax(p)) return false;
    // Repetir un elixir renueva su duración, no la acumula.
    if (o.efecto) p.efectos = [...p.efectos.filter((e) => e.id !== id), { id, combates: o.efecto.combates }];
    if (o.cura) p.pv = Math.min(P.pvMax(p), p.pv + Math.round(P.pvMax(p) * o.cura));
    if (o.mana) p.mana = Math.min(P.manaMax(p), p.mana + Math.round(P.manaMax(p) * o.mana));
    P.agregar(p, id, -1);
    return true;
  };

  // §25: el juego no dibuja al personaje; genera un prompt para un generador de imágenes.
  P.prompt = function (p) {
    const partes = [
      'Retrato de fantasía medieval, estilo pintura al óleo, tonos carbón y dorado',
      `${P.nombreRaza(p.razas).toLowerCase()}, ${D.clases[p.clase].nombre.toLowerCase()} de nivel ${p.nivel}`,
      p.apariencia,
      `empuña ${p.arma.nombre ? `${p.arma.nombre}, ` : ''}${D.objetos[p.arma.id].nombre.toLowerCase()}`,
      p.ramas.length ? `especialidad: ${P.ramasDe(p).map((r) => r.nombre.toLowerCase()).join(' y ')}` : '',
      `viste ${D.objetos[p.armadura].nombre.toLowerCase()}`,
      `aventurero de rango ${P.rango(p)}`,
      p.hazanas.length ? `conocido por: ${p.hazanas.slice(-4).join(', ')}` : '',
      `fondo: las calles de ${p.ciudad}`,
    ];
    return `${partes.filter(Boolean).join('. ')}.`;
  };
})();
