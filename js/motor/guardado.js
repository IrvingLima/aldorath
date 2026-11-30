// Guardado local automático (IndexedDB, con localStorage de respaldo) y exportación a archivo.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const G = (A.guardado = {});
  const BASE = 'aldorath';
  const ALMACEN = 'partidas';
  const CLAVE = 'principal';
  let db = null;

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

  const PREVIA = `${BASE}.anterior`;
  G.copiaAnterior = null;

  const leerTexto = (clave) => {
    try {
      const texto = localStorage.getItem(clave);
      return { texto, estado: texto ? JSON.parse(texto) : null };
    } catch (e) {
      return { texto: 'ilegible', estado: null };
    }
  };
  const fecha = (s) => (s && s.mundo && s.mundo.ultimaVez) || 0;

  // Devuelve la copia más reciente. Lanza si hay datos pero ninguno se puede leer:
  // «no hay partida» y «partida rota» no son lo mismo.
  G.cargar = async function () {
    let deBase = null;
    let falloBase = false;
    try {
      db = await abrir();
      deBase = (await operar('readonly', (a) => a.get(CLAVE))) || null;
    } catch (e) {
      falloBase = Boolean(globalThis.indexedDB);
      db = null;
    }
    const local = leerTexto(BASE);
    G.copiaAnterior = leerTexto(PREVIA).estado;
    const candidatas = [deBase, local.estado].filter(Boolean).sort((x, y) => fecha(y) - fecha(x));
    if (candidatas.length) return candidatas[0];
    if (local.texto || G.copiaAnterior || (falloBase && local.texto !== null)) throw new Error('La partida guardada no se puede leer.');
    return null;
  };

  // Escribe en los dos almacenes y conserva la copia anterior. Lanza solo si fallan ambos.
  G.guardar = async function (s) {
    let guardado = false;
    if (db) {
      try {
        await operar('readwrite', (a) => a.put(s, CLAVE));
        guardado = true;
      } catch (e) { /* queda localStorage */ }
    }
    try {
      const previo = localStorage.getItem(BASE);
      if (previo) {
        try { JSON.parse(previo); localStorage.setItem(PREVIA, previo); } catch (e) { /* no se copia algo roto */ }
      }
      localStorage.setItem(BASE, JSON.stringify(s));
      guardado = true;
    } catch (e) { /* sin espacio o bloqueado */ }
    if (!guardado) throw new Error('No se pudo guardar.');
  };

  G.exportar = function (s) {
    const blob = new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' });
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(blob);
    enlace.download = `aldorath-dia-${s.mundo.dia}.aldorath`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  };

  G.importar = async function (archivo) {
    const s = A.juego.migrar(JSON.parse(await archivo.text()));
    if (!A.juego.validar(s)) throw new Error('El archivo no es una partida válida de Aldorath.');
    return s;
  };
})();
