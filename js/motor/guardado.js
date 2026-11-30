// Guardado local: cinco ranuras en un solo documento versionado (IndexedDB y localStorage),
// con copia anterior, migración de la partida única y exportación a archivo.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const G = (A.guardado = {});
  const BASE = 'aldorath';
  const ALMACEN = 'partidas';
  const CLAVE = 'ranuras';
  const VIEJA = 'principal';
  const TEXTO = `${BASE}.ranuras`;
  const PREVIA = `${TEXTO}.anterior`;
  const RESPALDO = 'aldorath-save-backup-v1';
  const ROTO = `${BASE}.corrupto`;
  let db = null;
  let marca = 0; // para contar el tiempo jugado

  G.RANURAS = 5;
  const vacio = () => ({ v: 2, lastSlot: 0, slots: Array(G.RANURAS).fill(null), ajustes: {}, salon: [], guardado: 0 });
  G.datos = vacio();
  G.copiaAnterior = null;
  G.migrada = false;

  function abrir() {
    return new Promise((ok, mal) => {
      if (!globalThis.indexedDB) return mal(new Error('sin IndexedDB'));
      const pet = indexedDB.open(BASE, 1);
      pet.onupgradeneeded = () => pet.result.createObjectStore(ALMACEN);
      pet.onsuccess = () => ok(pet.result);
      pet.onerror = () => mal(pet.error);
    });
  }

  function operar(modo, accion) {
    return new Promise((ok, mal) => {
      const tx = db.transaction(ALMACEN, modo);
      const pet = accion(tx.objectStore(ALMACEN));
      tx.oncomplete = () => ok(pet.result);
      tx.onerror = () => mal(tx.error);
      tx.onabort = () => mal(tx.error);
    });
  }

  const leerTexto = (clave) => {
    let texto = null;
    try {
      texto = localStorage.getItem(clave);
      return { texto, valor: texto ? JSON.parse(texto) : null };
    } catch (e) {
      return { texto: texto || 'ilegible', valor: null };
    }
  };
  const sano = (d) => Boolean(d && d.v === 2 && Array.isArray(d.slots));
  const normalizar = (d) => {
    const n = { ...vacio(), ...d };
    n.slots = Array.from({ length: G.RANURAS }, (_, i) => (n.slots[i] && n.slots[i].estado ? n.slots[i] : null));
    if (!(n.lastSlot >= 0 && n.lastSlot < G.RANURAS)) n.lastSlot = 0;
    return n;
  };

  // Lo que se enseña de una ranura sin abrirla.
  G.meta = function (ranura) {
    if (!ranura) return null;
    const s = ranura.estado || {};
    const m = s.mundo || {};
    const p = s.personaje;
    const vidas = Array.isArray(m.vidas) ? m.vidas : [];
    const ultima = vidas[vidas.length - 1];
    return {
      nombre: p ? p.nombre : ultima ? ultima.nombre : 'Mundo sin estrenar',
      casa: (p && p.apellido) || (ultima && ultima.apellido) || '',
      nivel: p ? p.nivel : ultima ? ultima.nivel : 0,
      dia: m.dia || 1,
      generacion: vidas.length + (p ? 1 : 0),
      estado: p ? 'vivo' : ultima ? 'legado' : 'nuevo',
      jugado: ranura.jugado || 0,
      ultima: m.ultimaVez || 0,
      etiqueta: ranura.etiqueta || '',
    };
  };

  // Devuelve la partida de la ranura activa. Lanza si hay datos pero no se pueden leer:
  // «no hay partida» y «partida rota» no son lo mismo.
  G.cargar = async function () {
    let deBase = null;
    let viejaBase = null;
    let falloBase = false;
    try {
      db = await abrir();
      deBase = (await operar('readonly', (a) => a.get(CLAVE))) || null;
      viejaBase = (await operar('readonly', (a) => a.get(VIEJA))) || null;
    } catch (e) {
      falloBase = Boolean(globalThis.indexedDB);
      db = null;
    }
    marca = Date.now();
    const local = leerTexto(TEXTO);
    const previa = leerTexto(PREVIA).valor;
    const candidatas = [deBase, local.valor].filter(sano).sort((x, y) => (y.guardado || 0) - (x.guardado || 0));
    G.copiaAnterior = null;
    if (candidatas.length) {
      G.datos = normalizar(candidatas[0]);
      const anterior = sano(previa) && previa.slots[G.datos.lastSlot];
      G.copiaAnterior = anterior ? anterior.estado : null;
      const r = G.datos.slots[G.datos.lastSlot];
      return r ? r.estado : null;
    }
    G.datos = vacio();
    if (sano(previa)) G.datos = normalizar(previa); // las otras ranuras no se pierden
    if (local.texto || deBase) {
      // El documento está roto: se aparta el texto por si se puede rescatar.
      try { if (local.texto) localStorage.setItem(ROTO, local.texto); } catch (e) { /* sin espacio */ }
      G.copiaAnterior = sano(previa) && previa.slots[previa.lastSlot] ? previa.slots[previa.lastSlot].estado : null;
      throw new Error('La partida guardada no se puede leer.');
    }
    return migrar(viejaBase, falloBase);
  };

  // La partida única de antes pasa a la ranura 1; el original se conserva como respaldo.
  async function migrar(viejaBase, falloBase) {
    const local = leerTexto(BASE);
    const fecha = (s) => (s && s.mundo && s.mundo.ultimaVez) || 0;
    const candidatas = [viejaBase, local.valor].filter(Boolean).sort((x, y) => fecha(y) - fecha(x));
    const anterior = leerTexto(`${BASE}.anterior`).valor;
    if (!candidatas.length) {
      G.copiaAnterior = anterior;
      if (local.texto || anterior || (falloBase && local.texto !== null)) throw new Error('La partida guardada no se puede leer.');
      return null;
    }
    G.copiaAnterior = anterior;
    const estado = candidatas[0];
    G.datos.slots[0] = { estado, jugado: 0, creado: Date.now() };
    G.migrada = true;
    try {
      localStorage.setItem(RESPALDO, JSON.stringify(estado));
    } catch (e) { /* el original sigue en IndexedDB */ return estado; }
    try { localStorage.removeItem(BASE); localStorage.removeItem(`${BASE}.anterior`); } catch (e) { /* da igual */ }
    return estado;
  }

  // Primero la copia síncrona: es la que sobrevive a un cierre brusco.
  async function escribir() {
    G.datos.guardado = Math.max(Date.now(), (G.datos.guardado || 0) + 1);
    let guardado = false;
    try {
      const previo = localStorage.getItem(TEXTO);
      if (previo) {
        try { JSON.parse(previo); localStorage.setItem(PREVIA, previo); } catch (e) { /* no se copia algo roto */ }
      }
      localStorage.setItem(TEXTO, JSON.stringify(G.datos));
      guardado = true;
    } catch (e) {
      // Sin espacio: se libera la copia anterior y se intenta una vez más.
      try { localStorage.removeItem(PREVIA); localStorage.setItem(TEXTO, JSON.stringify(G.datos)); guardado = true; } catch (e2) { /* queda IndexedDB */ }
    }
    if (db) {
      try {
        await operar('readwrite', (a) => a.put(G.datos, CLAVE));
        guardado = true;
      } catch (e) { /* queda localStorage */ }
    }
    if (!guardado) throw new Error('No se pudo guardar.');
  }

  G.guardar = async function (s) {
    const i = G.datos.lastSlot;
    const r = G.datos.slots[i] || { jugado: 0, creado: Date.now() };
    const ahora = Date.now();
    if (marca) r.jugado += Math.min(300000, ahora - marca);
    marca = ahora;
    r.estado = s;
    G.datos.slots[i] = r;
    await escribir();
  };

  G.ajuste = async function (clave, valor) {
    G.datos.ajustes[clave] = valor;
    await escribir();
  };
  // Pide que el navegador no borre las partidas cuando le falte sitio.
  G.persistir = function () {
    try {
      if (globalThis.navigator && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } catch (e) { /* no disponible */ }
  };

  G.elegir = async function (i) {
    if (!(i >= 0 && i < G.RANURAS)) return null;
    G.datos.lastSlot = i;
    marca = Date.now();
    await escribir();
    const r = G.datos.slots[i];
    return r ? JSON.parse(JSON.stringify(r.estado)) : null;
  };
  G.libre = () => G.datos.slots.findIndex((r) => !r);
  G.duplicar = async function (i) {
    const origen = G.datos.slots[i];
    const j = G.libre();
    if (!origen || j < 0) return false;
    G.datos.slots[j] = { ...JSON.parse(JSON.stringify(origen)), etiqueta: 'copia', creado: Date.now() };
    await escribir();
    return true;
  };
  G.borrar = async function (i) {
    if (!G.datos.slots[i]) return false;
    G.datos.slots[i] = null;
    await escribir();
    return true;
  };
  G.poner = async function (i, estado) {
    G.datos.slots[i] = { estado, jugado: 0, creado: Date.now() };
    await escribir();
  };
  // El salón de la fama vive fuera de las ranuras: sobrevive aunque borres una partida.
  G.recordar = function (vida) {
    const ya = G.datos.salon.some((v) => v.nombre === vida.nombre && v.muerte === vida.muerte && v.causa === vida.causa);
    if (ya) return false;
    G.datos.salon.push(vida);
    G.datos.salon.sort((a, b) => b.nivel - a.nivel);
    G.datos.salon.length = Math.min(G.datos.salon.length, 60);
    return true;
  };

  G.exportar = function (s) {
    const blob = new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' });
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(blob);
    const p = s.personaje;
    enlace.download = `aldorath-ranura${G.datos.lastSlot + 1}-${p ? p.nombre.replace(/[^\p{L}\p{N}]+/gu, '-') : 'mundo'}-dia-${s.mundo.dia}.aldorath`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  };

  G.importar = async function (archivo) {
    const s = A.juego.migrar(JSON.parse(await archivo.text()));
    if (!A.juego.validar(s)) throw new Error('El archivo no es una partida válida de Aldorath.');
    return s;
  };
})();
