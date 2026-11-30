// Cinco ranuras: varias dinastías a la vez, sin pisarse.
(function () {
  const A = globalThis.A;
  const { ui: U, guardado: G } = A;
  const { esc, boton } = U;
  const act = U.acciones;

  const tiempo = (ms) => {
    const min = Math.round(ms / 60000);
    return min < 60 ? `${min} min jugados` : `${Math.floor(min / 60)} h ${min % 60} min jugados`;
  };
  const hace = (ms) => {
    if (!ms) return '';
    const dias = Math.floor((Date.now() - ms) / 86400000);
    return dias < 1 ? 'jugada hoy' : dias === 1 ? 'jugada ayer' : `jugada hace ${dias} días`;
  };
  const ESTADOS = { vivo: 'Viva', legado: 'Legado: espera heredero', nuevo: 'Sin estrenar' };

  U.panelRanuras = function () {
    const activa = G.datos.lastSlot;
    const hayHueco = G.libre() >= 0;
    const tarjetas = G.datos.slots.map((r, i) => {
      const m = G.meta(r);
      const actual = i === activa;
      const importar = `<label class="boton">Importar aquí<input type="file" accept=".aldorath,.json" data-cambio="importar" data-valor="${i}" hidden></label>`;
      if (!m) {
        return `<article class="ranura vacia${actual ? ' activa' : ''}"><header><span class="sello">${i + 1}</span><div><h3>Hueco libre</h3><small>${actual ? 'Aquí nacerá la próxima partida' : 'Otra dinastía, sin tocar las demás'}</small></div></header>
          <div class="fila">${actual ? '' : boton('ranura', i, 'Empezar aquí', true, 'principal')}${importar}</div></article>`;
      }
      return `<article class="ranura${actual ? ' activa' : ''}"><header><span class="sello">${i + 1}</span><div><h3>${esc(m.nombre)} ${esc(m.casa)}${m.etiqueta ? ` <span class="vinculo">${esc(m.etiqueta)}</span>` : ''}</h3>
          <small>${ESTADOS[m.estado]}${m.nivel ? ` · nivel ${m.nivel}` : ''} · día ${m.dia} · generación ${Math.max(1, m.generacion)}</small><small>${tiempo(m.jugado)}${m.ultima ? ` · ${hace(m.ultima)}` : ''}</small></div></header>
        <div class="fila">${actual ? boton('continuar', '', 'Continuar', true, 'principal') : boton('ranura', i, 'Cargar', true, 'principal')}
          ${boton('ranuraDuplicar', i, 'Duplicar', hayHueco, '', 'No queda hueco libre')}${boton('ranuraExportar', i, 'Exportar')}${importar}${boton('ranuraBorrar', i, 'Borrar', true, 'peligro')}</div></article>`;
    }).join('');
    return `<div class="ranuras">${tarjetas}</div><p class="tenue">Tus partidas se guardan en este navegador. Exporta tu dinastía de vez en cuando para no perderla.</p>`;
  };

  act.continuar = () => { U.vista = 'ciudad'; };
  act.ranura = async (v) => {
    if (U.estado && (U.estado.personaje || U.estado.mundo.vidas.length)) await U.guardar();
    const estado = await G.elegir(Number(v));
    await U.abrirPartida(estado);
    return 'sin-dibujar';
  };
  act.ranuraDuplicar = async (v) => {
    if (Number(v) === G.datos.lastSlot && U.estado) await U.guardar();
    U.avisar(await G.duplicar(Number(v)) ? 'Partida duplicada: prueba lo que quieras en la copia.' : 'No queda hueco libre.');
  };
  act.ranuraExportar = (v) => G.exportar(G.datos.slots[Number(v)].estado);
  act.ranuraBorrar = async (v) => {
    const i = Number(v);
    const m = G.meta(G.datos.slots[i]);
    const quien = `${m.nombre} ${m.casa}`.trim();
    const conHistoria = m.nivel >= 5 || m.dia >= 30 || m.generacion > 1;
    if (!(await U.confirmar(`Borrar la ranura ${i + 1}`, `Vas a borrar la dinastía de ${quien}: nivel ${m.nivel}, día ${m.dia}, generación ${Math.max(1, m.generacion)}.`, conHistoria ? 'Continuar' : 'Borrar'))) return undefined;
    if (conHistoria && !(await U.confirmar('¿Seguro del todo?', `La historia de ${quien} se pierde para siempre. Si dudas, expórtala antes.`, 'Borrar para siempre'))) return undefined;
    await G.borrar(i);
    if (i !== G.datos.lastSlot) return undefined;
    await U.abrirPartida(null);
    return 'sin-dibujar';
  };
  // Importar sobre una ranura concreta o sobre la activa.
  act.importar = async (v, el) => {
    const archivo = el.files[0];
    if (!archivo) return undefined;
    let i = el.dataset.valor === undefined || el.dataset.valor === '' ? G.datos.lastSlot : Number(el.dataset.valor);
    const activaOcupada = G.meta(G.datos.slots[G.datos.lastSlot]);
    if ((el.dataset.valor === undefined || el.dataset.valor === '') && activaOcupada && activaOcupada.estado !== 'nuevo' && G.libre() >= 0) i = G.libre();
    let nueva;
    try {
      nueva = await G.importar(archivo);
    } catch (e) {
      U.avisar('El archivo no es una partida válida de Aldorath.');
      return undefined;
    }
    const ocupada = G.meta(G.datos.slots[i]);
    if (ocupada && ocupada.estado !== 'nuevo' && !(await U.confirmar('Importar partida', `Reemplazará la partida de ${ocupada.nombre} en la ranura ${i + 1}.`, 'Reemplazar'))) return undefined;
    if (U.estado && U.estado.personaje && i !== G.datos.lastSlot) await U.guardar();
    await G.poner(i, nueva);
    await G.elegir(i);
    await U.abrirPartida(nueva);
    U.avisar('Partida importada.');
    return 'sin-dibujar';
  };
})();
