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

  G.cargar = async function () {
    try {
      db = await abrir();
      const s = await operar('readonly', (a) => a.get(CLAVE));
      if (s) return s;
    } catch (e) {
      db = null;
    }
    const texto = localStorage.getItem(BASE);
    return texto ? JSON.parse(texto) : null;
  };

  // Lanza un error si no se pudo guardar, para que la interfaz avise.
  G.guardar = async function (s) {
    if (db) await operar('readwrite', (a) => a.put(s, CLAVE));
    else localStorage.setItem(BASE, JSON.stringify(s));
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
