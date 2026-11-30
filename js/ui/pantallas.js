// Pantallas del juego: ciudad, gremio, mercado, ficha, inventario, Crónica y partida.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P, juego: J } = A;
  const esc = U.esc;
  const boton = (accion, valor, texto, activo = true, clase = '', porque = '') =>
    `<button type="button" class="${clase}" data-accion="${accion}" data-valor="${valor}" ${activo ? '' : 'disabled'}>${texto}</button>${!activo && porque ? `<small class="porque">${porque}</small>` : ''}`;

  U.boton = boton;
  const vistas = (U.vistas = {});

  vistas.ciudad = () => '';

  vistas.mercado = () => {
    const p = U.estado.personaje;
    // Elixires, pociones mayores y equipo estelar solo salen de un taller.
    const forja = A.mundo.enForja(p);
    const venta = Object.entries(D.objetos).filter(([id, o]) => forja.includes(id) || (o.clase !== 'material' && o.rareza !== 'tosca' && !o.soloTaller
      && !o.efecto && id !== 'pocion_mayor' && P.puedeUsar(p, id)));
    const reservados = A.oficios.reservados(p);
    const materiales = Object.keys(p.mochila).filter((id) => D.objetos[id].clase === 'material');
    const sobrantes = materiales.filter((id) => !reservados.has(id));
    const costo = P.costoReparacion(p);
    return `
    <section class="panel"><h2>Comprar</h2><div class="lista">${venta.map(([id, o]) => `
      <div><span><strong>${o.nombre}</strong> ${U.rareza(o.rareza)}<small>${describir(o)}</small></span>
      ${o.clase === 'herramienta' && p.mochila[id] ? boton('comprar', id, 'Ya lo tienes', false)
        : boton('comprar', id, P.dinero(P.precioCompra(p, id)), p.cobre >= P.precioCompra(p, id), '', 'No te alcanza')}</div>`).join('')}</div></section>
    <section class="panel"><h2>Forja</h2><div class="lista">
      <div><span><strong>Reparar: ${esc(P.nombreArma(p.arma))}</strong><small>Durabilidad ${p.arma.durabilidad} / ${P.durabilidadMax(p.arma)}</small></span>
      ${boton('reparar', '', costo ? P.dinero(costo) : 'Intacta', costo > 0 && p.cobre >= costo)}</div></div>
      <h2>Vender</h2>
      ${materiales.length ? `<div class="lista">${materiales.map((id) => `
        <div><span><strong>${D.objetos[id].nombre} ×${p.mochila[id]}</strong><small>${P.dinero(P.precioVenta(p, id))} cada uno${reservados.has(id) ? ' · lo usan tus oficios' : ''}</small></span>
        ${boton('vender', id, 'Vender todos')}</div>`).join('')}</div>${sobrantes.length ? boton('venderTodo', '', 'Vender botín sobrante') : ''}`
        : '<p class="tenue">No llevas materiales. Los sueltan las bestias.</p>'}
    </section>`;
  };

  U.describir = describir;
  function describir(o) {
    if (o.clase === 'libro') return 'Enseña una técnica de combate';
    if (o.clase === 'arma') return `Daño ${o.dano[0]}–${o.dano[1]} · Velocidad ${o.velocidad} · Durabilidad ${o.durabilidad}`;
    if (o.clase === 'armadura') return `Armadura ${o.armadura}${o.mana ? ` · Maná +${o.mana}` : ''}`;
    if (o.cura) return `Restaura el ${o.cura * 100} % de la vida`;
    if (o.mana) return `Restaura el ${o.mana * 100} % del maná`;
    if (o.clase === 'accesorio') return A.ui.describirBono(o.bono);
    if (o.efecto) {
      const que = o.efecto.veneno ? 'Tus golpes pueden envenenar'
        : Object.entries(o.efecto.stats).map(([k, v]) => `${D.stats.find((x) => x[0] === k)[1]} +${v}`).join(', ');
      return `${que} durante ${o.efecto.combates} combates`;
    }
    return '';
  }

  const act = U.acciones;
  const p = () => U.estado.personaje;
  const cambiar = async (ok) => { if (ok !== false) await U.guardar(); };

  act.ir = (v) => { U.vista = v; window.scrollTo(0, 0); };
  act.dormir = (v) => cambiar(J.dormir(U.estado, v === 'posada'));
  act.esperar = () => { J.esperar(U.estado); return cambiar(); };
  act.trabajar = async (v) => {
    const r = J.trabajar(U.estado, v);
    if (r) U.avisar(`Ganas ${P.dinero(r.paga)}.`);
    await cambiar(Boolean(r));
  };
  act.turnos = async (v) => {
    let total = 0;
    let n = 0;
    while (n < 5) {
      const r = J.trabajar(U.estado, v);
      if (!r) break;
      total += r.paga;
      n += 1;
    }
    U.avisar(n ? `${n} turnos: ganas ${P.dinero(total)}.${n < 5 ? ' La noche detiene el trabajo.' : ''}` : 'Ahora no se puede.');
    await cambiar(n > 0);
  };
  act.comprar = (v) => cambiar(P.comprar(p(), v));
  act.reparar = () => cambiar(P.reparar(p()));
  const vendido = (total) => {
    if (total) U.avisar(`Vendes por ${P.dinero(total)}.`);
    return cambiar(total > 0);
  };
  const vender = (id, n) => A.mercado.venderRapido(U.estado, id, n);
  act.vender = (v) => vendido(vender(v, Infinity));
  act.venderUno = (v) => vendido(vender(v, 1));
  act.venderTodo = () => {
    const reservados = A.oficios.reservados(p());
    return vendido(Object.keys(p().mochila)
      .filter((id) => D.objetos[id].clase === 'material' && !reservados.has(id))
      .reduce((s, id) => s + vender(id, Infinity), 0));
  };
  act.venderArma = async (v) => {
    const arma = p().armasGuardadas[Number(v)];
    if (arma && arma.nombre && !(await U.confirmar(`Vender ${arma.nombre}`, 'No podrás recuperarla.', 'Vender'))) return undefined;
    return vendido(P.venderArma(p(), Number(v)));
  };
  act.venderArmadura = (v) => vendido(P.venderArmadura(p(), Number(v)));
  act.stat = (v) => cambiar(P.subirStat(p(), v));
  act.usar = (v) => cambiar(P.usarConsumible(p(), v));
  act.equiparArma = (v) => { P.equiparArma(p(), Number(v)); return cambiar(); };
  act.equiparArmadura = (v) => { P.equiparArmadura(p(), Number(v)); return cambiar(); };
  act.tactica = (v, el) => { p().tactica[v] = Number(el.value); return cambiar(); };
  act.habilidad = (v, el) => {
    const t = p().tactica;
    t.apagadas = t.apagadas.filter((x) => x !== v);
    if (!el.checked) t.apagadas.push(v);
    return cambiar();
  };
  act.copiar = async () => {
    const campo = document.getElementById('prompt');
    try {
      await navigator.clipboard.writeText(campo.value);
      U.avisar('Prompt copiado.');
    } catch (e) {
      campo.select();
      U.avisar('Selecciona el texto y copia con Ctrl+C.');
    }
  };
  act.exportar = () => A.guardado.exportar(U.estado);
  act.importar = async (v, el) => {
    const archivo = el.files[0];
    if (!archivo) return;
    try {
      const nueva = await A.guardado.importar(archivo);
      if (U.estado && !(await U.confirmar('Importar partida', 'Reemplazará la partida actual por la del archivo.', 'Reemplazar'))) return;
      U.estado = nueva;
      U.vista = 'ciudad';
      await U.guardar();
      U.avisar('Partida importada.');
    } catch (e) {
      U.avisar('El archivo no es una partida válida de Aldorath.');
    }
  };
  act.borrar = async () => {
    if (!(await U.confirmar('Borrar el mundo', 'Se perderá todo, incluida la Crónica. No se puede deshacer.', 'Borrar'))) return;
    U.estado = J.nuevaPartida();
    A.vida.poblar(U.estado);
    U.vista = 'ciudad';
    await U.guardar();
  };
  act.verCronica = () => { U.vista = 'cronica'; };
  act.volver = () => { U.vista = 'ciudad'; };
})();
