// Pantallas de progresión: recolectar, taller, maestros e inventario.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P, juego: J, oficios: O } = A;
  const { esc, boton, describir, vistas } = U;
  const act = U.acciones;
  const p = () => U.estado.personaje;
  const filtro = { texto: '', rareza: '', clase: '', orden: 'nombre' };

  function barraOficio(per, oficio) {
    const n = O.nivel(per, oficio);
    const siguiente = D.nivelesOficio[n + 1];
    const xp = per.oficioXP[oficio] || 0;
    return `<div class="oficio"><strong>${esc(oficio)} · ${D.nivelesOficio[n].nombre}</strong>
      ${siguiente ? U.barra('xp', xp, siguiente.xp, `${xp} / ${siguiente.xp} para ${siguiente.nombre}`) : '<small>Nivel máximo.</small>'}</div>`;
  }

  function cambioOficios(per) {
    if (!O.puedeCambiar(per)) return '';
    const libres = D.oficios.filter((o) => !per.oficios.includes(o));
    return `<section class="panel ancho"><details><summary>Cambiar de oficio (una sola vez, antes del nivel 5)</summary>
      <p>Perderás lo practicado en el oficio que dejes.</p>
      ${per.oficios.map((viejo) => `<div class="fila"><strong>${esc(viejo)}</strong> →<select data-cambio="cambiarOficio" data-valor="${esc(viejo)}" aria-label="Nuevo oficio en lugar de ${esc(viejo)}"><option value="">Elegir…</option>${libres.map((n) => `<option>${n}</option>`).join('')}</select></div>`).join('')}</details></section>`;
  }

  vistas.recolectar = () => {
    const s = U.estado;
    const per = p();
    const noche = s.mundo.tramo === 2;
    const mios = D.nodos.filter((n) => per.oficios.includes(n.oficio));
    return `${cambioOficios(per)}
    <section class="panel ancho"><h2>Recolectar</h2>
      <p class="tenue">Cada oficio sale a su propia zona. Cada salida dura un tramo del día. En las zonas peligrosas puede haber una emboscada, y la muerte es real. Se aplica tu preparación del gremio.</p>
      ${mios.length ? `<div class="tablon">${mios.map((n) => {
        const no = O.impedimento(per, n);
        const botin = [...new Set(n.botin.filter((b) => noche || !b[4]).map((b) => D.objetos[b[0]].nombre))];
        const deNoche = n.botin.some((b) => b[4]);
        return `<article class="cartel${n.emboscada ? ' unica' : ''}"><header><h3>${n.nombre}</h3></header>
          <p>${n.texto}</p>
          <p class="datos">${n.oficio}: ${D.nivelesOficio[n.nivel].nombre}<br>Se encuentra: ${botin.join(', ')}${deNoche && !noche ? '<br>De noche rinde más.' : ''}<br>
          ${n.emboscada ? `Emboscada ${n.emboscada} %: ${[...new Set(n.enemigos.flat())].map((e) => D.enemigos[e].nombre).join(', ')}` : 'Sin peligro'}</p>
          ${no ? `<p class="datos">${no}</p>` : ''}
          <div class="fila">${boton('recolectar', n.id, 'Salir', !no, 'principal')}
          ${n.emboscada ? '' : boton('recolectar5', n.id, 'Repetir ×5', !no)}</div></article>`;
      }).join('')}</div>` : '<p>Ninguno de tus oficios recolecta. Salen a buscar materiales Minero, Herborista, Carpintero, Cocinero, Peletero y Encantador.</p>'}</section>`;
  };

  const requisitos = (per, pide) => Object.entries(pide).map(([id, n]) => {
    const tienes = per.mochila[id] || 0;
    return `<span class="${tienes >= n ? 'hay' : 'falta'}">${D.objetos[id].nombre} ${tienes}/${n}</span>`;
  }).join(' ');

  function tarjetaReceta(per, r) {
    const o = D.objetos[r.da];
    const nivelOk = O.nivel(per, r.oficio) >= r.nivel;
    const sabe = O.aprendida(per, r);
    const veces = O.veces(per, r);
    const apilable = o.clase !== 'arma' && o.clase !== 'armadura';
    let control = '';
    if (!nivelOk) control = `<small>Pide nivel ${D.nivelesOficio[r.nivel].nombre}.</small>`;
    else if (!sabe) {
      const puede = Object.entries(r.encargo.pide).every(([id, n]) => (per.mochila[id] || 0) >= n);
      control = `<small>${r.encargo.texto}</small><small>Encargo: ${requisitos(per, r.encargo.pide)}</small>
        ${boton('entregar', r.id, 'Entregar y aprender', puede)}`;
    } else {
      control = `${r.maestra ? `<label>Nombre del arma<input type="text" maxlength="40" id="nombre-${r.id}" placeholder="Ponle nombre"></label>` : ''}
        <div class="fila">${boton('fabricar', r.id, 'Fabricar', veces > 0, '', 'Te faltan materiales')}${apilable ? boton('fabricar5', r.id, `Lote de ${Math.min(5, veces) || 5}`, veces > 1) : ''}</div>`;
    }
    return `<article class="cartel${nivelOk && sabe ? '' : ' cerrada'}">
      <header><h3>${r.maestra ? `Obra maestra: ${o.nombre}` : o.nombre}</h3></header>
      <p class="datos">${describir(o)}${r.maestra ? ' · Daño +20 % y más durable' : ''}</p>
      <p class="datos">${requisitos(per, r.pide)}</p>${control}</article>`;
  }

  vistas.taller = () => {
    const per = p();
    const mios = per.oficios.filter((o) => D.oficiosActivos.includes(o));
    const costo = P.costoReparacion(per);
    const miArma = D.clases[per.clase].arma;
    return `${cambioOficios(per)}
    <section class="panel ancho"><h2>Tus oficios</h2>
      ${mios.length ? mios.map((o) => barraOficio(per, o)).join('') : '<p>Ninguno de tus oficios se puede practicar todavía.</p>'}
      <p class="tenue">Fabricar dura un tramo del día. El gremio enseña las mejores recetas a cambio de materiales.</p>
      <div class="fila">${per.oficios.includes('Herrero') ? `${boton('repararPropio', '', 'Reparar tu arma (1 lingote de hierro)', costo > 0 && per.mochila.lingote_hierro > 0)}
        ${boton('reforjar', '', 'Reforjar (2 lingotes de plata, 1 cristal)', A.oficios.nivel(per, 'Herrero') >= 2)}` : ''}</div></section>
    ${per.oficios.includes('Encantador') ? `<section class="panel ancho"><h2>Encantamientos</h2><p class="tenue">Un arma lleva un solo encantamiento; el nuevo sustituye al anterior.</p><div class="tablon">${D.encantamientos.map((e) => {
      const nivel = A.oficios.nivel(per, 'Encantador') >= e.nivel;
      const hay = Object.entries(e.pide).every(([id, n]) => (per.mochila[id] || 0) >= n);
      return `<article class="cartel${nivel ? '' : ' cerrada'}"><header><h3>${e.nombre}</h3></header><p class="datos">${e.efecto.dano ? `Daño +${e.efecto.dano * 100} % ` : ''}${e.efecto.critico ? `Crítico +${e.efecto.critico} %` : ''}</p>
        <p class="datos">${requisitos(per, e.pide)}</p>${nivel ? boton('encantar', e.id, 'Imbuir', hay) : `<small>Pide nivel ${D.nivelesOficio[e.nivel].nombre}.</small>`}</article>`;
    }).join('')}</div></section>` : ''}
    ${mios.map((oficio) => {
      const recetas = D.recetas.filter((r) => r.oficio === oficio).sort((x, y) => x.nivel - y.nivel);
      if (!recetas.length) return '';
      const propias = recetas.filter((r) => !r.arma || D.objetos[r.da].tipo === miArma);
      const ajenas = recetas.filter((r) => r.arma && D.objetos[r.da].tipo !== miArma);
      return `<section class="panel ancho"><h2>Recetas de ${oficio.toLowerCase()}</h2>
        <div class="tablon">${propias.map((r) => tarjetaReceta(per, r)).join('')}</div>
        ${ajenas.length ? `<details data-detalle="ajenas" ${U.abierto ? 'open' : ''}><summary>Armas para otras clases (para vender)</summary><div class="tablon">${ajenas.map((r) => tarjetaReceta(per, r)).join('')}</div></details>` : ''}</section>`;
    }).join('')}`;
  };

  U.panelRamas = (per) => {
    const etapa = J.etapa(per);
    const ficha = (r) => {
      const tiene = per.ramas.includes(r.id);
      const maestra = per.maestria === r.id;
      const puede = etapa && etapa.opciones.includes(r.id);
      return `<article class="cartel${tiene ? ' unica' : ''}"><header><h3>${r.nombre}${maestra ? ' · Maestría' : ''}</h3></header>
        <p>${r.texto}</p><p class="datos">Técnica: ${r.habilidad.nombre} (${r.habilidad.mana} maná)<br>${bonos(r.bono)}</p>
        ${tiene && !puede ? '<small>Aprendida.</small>' : ''}
        ${puede && !etapa.falta.length ? U.peligro([etapa.maestro], 1).replace(/ · muerte [^<]+/, ' (no es a muerte)').replace(/Peligro \w+/, 'Prueba') : ''}
        ${puede ? boton('prueba', r.id, etapa.indice === 2 ? (tiene ? 'Prueba de maestría' : 'Abrir la tercera senda') : 'Pasar la prueba', !etapa.falta.length, 'principal') : ''}</article>`;
    };
    return `<section class="panel ancho"><h2>Especialización</h2>
      <p class="tenue">${etapa ? `${etapa.nombre}: ${etapa.falta.length ? `te falta ${etapa.falta.join(' y ')}.` : 'el maestro te espera. La prueba dura dos tramos y no es a muerte.'}` : 'Has completado tu camino.'}</p>
      <div class="tablon">${D.ramas[per.clase].map(ficha).join('')}</div></section>`;
  };

  U.describirBono = bonos;
  function bonos(b) {
    const texto = {
      pv: (v) => `Vida +${v * 100} %`, mana: (v) => `Maná +${v * 100} %`, dano: (v) => `Daño con armas +${v * 100} %`,
      magia: (v) => `Magia +${v * 100} %`, armadura: (v) => `Armadura +${v}`, critico: (v) => `Crítico +${v} %`,
      agilidad: (v) => `Agilidad +${v}`, cura: (v) => `Curación +${v * 100} %`, paga: (v) => `Paga +${v * 100} %`,
      botin: (v) => `Botín +${v} %`, recoleccion: (v) => `Recolección +${v}`, companero: (v) => `Compañero: ${v.nombre}`,
      carga: (v) => `Carga +${v}`, viaje: (v) => `Viaje un ${v * 100} % más corto`, emboscada: (v) => `Emboscadas −${v} %`,
      stats: (v) => Object.entries(v).map(([k, n]) => `${D.stats.find((x) => x[0] === k)[1]} +${n}`).join(', '),
    };
    return Object.entries(b).map(([k, v]) => texto[k](typeof v === 'number' ? Math.round(v * 100) / 100 : v)).join(' · ');
  }

  // ───── Inventario con búsqueda y filtros (§24) ─────
  const clases = { arma: 'Armas', armadura: 'Armaduras', accesorio: 'Accesorios', consumible: 'Consumibles', material: 'Materiales', herramienta: 'Herramientas', libro: 'Tratados' };
  const sinTildes = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  function fila({ id, nombre, cantidad = 1, detalle, valor, controles = '' }) {
    const o = D.objetos[id];
    return `<div class="objeto" data-nombre="${esc(sinTildes(nombre))}" data-rareza="${o.rareza}" data-clase="${o.clase}" data-valor-total="${valor}">
      <span><strong>${esc(nombre)}${cantidad > 1 ? ` ×${cantidad}` : ''}</strong> ${U.rareza(o.rareza)}<small>${detalle}</small></span>
      <span class="fila">${controles}</span></div>`;
  }

  vistas.inventario = () => {
    const per = p();
    const arma = D.objetos[per.arma.id];
    const armadura = D.objetos[per.armadura];
    const detalleArma = (a) => `${describir(D.objetos[a.id]).replace(/Durabilidad \d+/, `Durabilidad ${a.durabilidad} / ${P.durabilidadMax(a)}`)}${a.bono ? ` · Obra maestra de ${esc(a.autor)}` : ''}${a.durabilidad <= 0 ? ' · ROTA: mitad de daño' : ''}`;

    const filas = [
      ...per.armasGuardadas.map((a, i) => ({
        id: a.id, nombre: P.nombreArma(a), detalle: detalleArma(a), valor: P.precioVentaArma(per, a),
        controles: `${boton('equiparArma', i, 'Equipar', P.puedeUsar(per, a.id))}${boton('venderArma', i, `Vender · ${P.dinero(P.precioVentaArma(per, a))}`)}`,
      })),
      ...per.armadurasGuardadas.map((id, i) => ({
        id, nombre: D.objetos[id].nombre, detalle: describir(D.objetos[id]), valor: P.precioVenta(per, id),
        controles: `${boton('equiparArmadura', i, 'Equipar', P.puedeUsar(per, id))}${boton('venderArmadura', i, `Vender · ${P.dinero(P.precioVenta(per, id))}`)}`,
      })),
      ...Object.entries(per.mochila).map(([id, n]) => {
        const o = D.objetos[id];
        const herramienta = o.clase === 'herramienta';
        return {
          id, nombre: o.nombre, cantidad: n, valor: P.precioVenta(per, id) * n,
          detalle: `${describir(o) || (herramienta ? 'Para recolectar' : 'Material')}${herramienta ? '' : ` · se vende a ${P.dinero(P.precioVenta(per, id))}`}`,
          controles: herramienta ? '' : `${o.clase === 'libro' ? boton('leer', id, 'Estudiar') : ''}${o.clase === 'accesorio' ? boton('accesorio', id, 'Equipar') : ''}${o.clase === 'consumible' ? boton('usar', id, 'Usar') : ''}${boton('venderUno', id, 'Vender 1')}${n > 1 ? boton('vender', id, 'Vender todo') : ''}`,
        };
      }),
    ];
    const orden = { nombre: (a, b) => a.nombre.localeCompare(b.nombre, 'es'), valor: (a, b) => b.valor - a.valor };
    filas.sort(orden[filtro.orden]);
    const select = (campo, opciones) => `<select data-cambio="filtro" data-valor="${campo}" aria-label="${campo}">${opciones.map(([v, t]) => `<option value="${v}" ${filtro[campo] === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    const efectos = per.efectos.map((e) => `${D.objetos[e.id].nombre} (${e.combates} ${e.combates === 1 ? 'combate' : 'combates'})`).join(', ');

    return `
    <section class="panel ancho"><h2>Equipado</h2><div class="lista">
      ${fila({ id: per.arma.id, nombre: P.nombreArma(per.arma), detalle: detalleArma(per.arma), valor: 0 }).replace('class="objeto"', 'class="puesto"')}
      ${fila({ id: per.armadura, nombre: armadura.nombre, detalle: describir(armadura), valor: 0 }).replace('class="objeto"', 'class="puesto"')}</div>
      <p>Accesorio: ${per.accesorio ? `<strong>${D.objetos[per.accesorio].nombre}</strong> (${bonos(D.objetos[per.accesorio].bono)}) ${boton('quitarAccesorio', '', 'Quitar')}` : 'ninguno'}</p>
      <p class="tenue">Tu arma: nivel ${per.arma.nivel || 0} de 10${per.arma.encanto ? ` · ${per.arma.encanto.nombre}` : ''}${per.arma.reforja ? ` · reforja ${per.arma.reforja.dano ? `daño +${Math.round(per.arma.reforja.dano * 100)} %` : `crítico +${per.arma.reforja.critico}`}` : ''}.</p>
      ${efectos ? `<p>Efectos activos: ${efectos}.</p>` : ''}</section>
    <section class="panel ancho"><h2>Inventario</h2>
      <div class="fila filtros">
        <input type="search" id="buscar" placeholder="Buscar…" aria-label="Buscar en el inventario" value="${esc(filtro.texto)}">
        ${select('clase', [['', 'Todo tipo'], ...Object.entries(clases)])}
        ${select('rareza', [['', 'Toda rareza'], ['tosca', 'Tosca'], ['comun', 'Común'], ['fina', 'Fina'], ['rara', 'Rara'], ['epica', 'Épica'], ['legendaria', 'Legendaria']])}
        ${select('orden', [['nombre', 'Por nombre'], ['valor', 'Por valor']])}
        ${boton('venderTodo', '', 'Vender botín sobrante', true)}
      </div>
      <p class="tenue">«Vender botín sobrante» conserva los materiales que usan tus oficios.</p>
      <div class="lista">${filas.map(fila).join('') || '<p class="tenue">Vacío.</p>'}</div>
      <p id="sin-resultados" class="tenue" hidden>Nada coincide con el filtro.</p></section>`;
  };

  // Filtra sin redibujar, para no perder el cursor al escribir.
  U.filtrar = function () {
    const filas = [...document.querySelectorAll('.objeto')];
    let visibles = 0;
    filas.forEach((el) => {
      const ok = el.dataset.nombre.includes(sinTildes(filtro.texto))
        && (!filtro.rareza || el.dataset.rareza === filtro.rareza)
        && (!filtro.clase || el.dataset.clase === filtro.clase);
      el.hidden = !ok;
      if (ok) visibles += 1;
    });
    const aviso = document.getElementById('sin-resultados');
    if (aviso) aviso.hidden = !filas.length || visibles > 0;
  };
  document.addEventListener('input', (ev) => {
    if (ev.target.id === 'buscar') {
      filtro.texto = ev.target.value;
      U.filtrar();
    }
  });
  document.addEventListener('toggle', (ev) => {
    if (ev.target.dataset && ev.target.dataset.detalle) U.abierto = ev.target.open;
  }, true);
  act.filtro = (v, el) => { filtro[v] = el.value; };

  // ───── Acciones ─────
  const cambiar = async (ok) => { if (ok !== false) await U.guardar(); };
  act.cambiarOficio = async (viejo, el) => {
    const nuevo = el.value;
    if (!nuevo || !(await U.confirmar('Cambiar de oficio', `Dejarás ${viejo} por ${nuevo}. No podrás volver a cambiar.`, 'Cambiar'))) return;
    await cambiar(O.cambiar(p(), viejo, nuevo));
  };
  act.entregar = (v) => cambiar(O.entregar(U.estado, v));
  act.repararPropio = () => cambiar(O.repararPropio(U.estado));
  act.reforjar = () => U.resolver(A.extras.reforjar(U.estado) ? 'Reforja hecha.' : null);
  act.encantar = (v) => U.resolver(A.extras.encantar(U.estado, v), 'Tu arma brilla.');
  act.accesorio = (v) => cambiar(A.extras.equiparAccesorio(p(), v));
  act.quitarAccesorio = () => cambiar(A.extras.quitarAccesorio(p()));
  async function fabricar(id, veces) {
    const campo = document.getElementById(`nombre-${id}`);
    if (campo && !campo.value.trim()) {
      U.avisar('Una obra maestra necesita nombre.');
      campo.focus();
      return 'sin-dibujar';
    }
    const r = O.fabricar(U.estado, id, { veces, nombre: campo ? campo.value : '' });
    if (r) U.avisar(`Fabricas ${r.hecho}.${r.nota ? ` ${r.nota}` : ''}`);
    return cambiar(Boolean(r));
  }
  act.fabricar = (v) => fabricar(v, 1);
  act.fabricar5 = (v) => fabricar(v, 5);

  act.recolectar = async (v) => {
    const informe = O.recolectar(U.estado, v);
    if (!informe) return undefined;
    await U.guardar();
    if (informe.pelea) return U.mostrarPelea(informe);
    U.avisar(`${O.lista(informe.recogido) || 'No encuentras nada'}.${informe.notas.length ? ` ${informe.notas.join(' ')}` : ''}`);
    return undefined;
  };
  act.recolectar5 = (v) => {
    const total = {};
    const notas = [];
    let n = 0;
    for (; n < 5 && U.estado.personaje; n += 1) {
      const informe = O.recolectar(U.estado, v);
      if (!informe) break;
      if (informe.resultado === 'derrota') {
        return U.guardar().then(() => U.mostrarPelea(informe));
      }
      Object.entries(informe.recogido).forEach(([id, c]) => { total[id] = (total[id] || 0) + c; });
      notas.push(...informe.notas);
    }
    U.avisar(`${n} salidas: ${O.lista(total) || 'nada'}.${notas.length ? ` ${notas.join(' ')}` : ''}`);
    return cambiar(n > 0);
  };
  act.prueba = async (v) => {
    const informe = J.prueba(U.estado, v);
    if (!informe) return undefined;
    await U.guardar();
    return U.mostrarPelea(informe);
  };
})();
