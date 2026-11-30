// Arranque, dibujado y eventos.
(function () {
  const A = globalThis.A;
  const { ui: U, juego: J, personaje: P } = A;
  const app = document.getElementById('app');
  let ocupado = false;
  let antes = null;

  U.dibujar = function () {
    const guia = U.escenaDeGuia && U.escenaDeGuia();
    if (guia) {
      app.innerHTML = guia;
    } else if (U.estado.personaje) {
      if (!U.paginas[U.vista]) U.vista = 'ciudad';
      const movil = U.menuMovil();
      const menu = app.querySelector('.menu');
      const scroll = menu ? menu.scrollTop : 0;
      app.innerHTML = `<div class="marco">${U.menuLateral()}<div class="cuerpo">${U.cabecera()}<main class="pagina">${movil.sub}${U.contenido()}</main></div></div>${movil.barra}`;
      app.querySelector('.menu').scrollTop = scroll;
      if (U.vista === 'inventario') U.filtrar();
      if (U.vista === 'mercado') U.filtrarPuesto();
      // En el teléfono, la sección actual queda a la vista en el segundo nivel.
      const sub = app.querySelector('.submenu');
      const actual = sub && sub.querySelector('[aria-current]');
      if (actual) sub.scrollLeft = actual.offsetLeft - sub.offsetLeft - (sub.clientWidth - actual.clientWidth) / 2;
    } else if (U.vista === 'cronica') {
      app.innerHTML = `<main class="pagina"><div class="juego"><div class="ancho"><button type="button" data-accion="volver">Volver a la portada</button></div>${U.vistas.cronica()}</div></main>`;
    } else {
      app.innerHTML = U.vistaCreacion();
    }
  };

  async function sentencia() {
    if (!U.estado || !U.estado.personaje || !J.cumplirSentencia(U.estado)) return;
    U.vista = 'cronica';
    await U.guardar();
  }

  U.mostrarPelea = function (informe) {
    U.abrirVisor(informe, async () => {
      await sentencia();
      if (!U.estado.personaje) U.vista = 'cronica';
      U.dibujar();
      window.scrollTo(0, 0);
      await resumen();
    });
    return 'sin-dibujar';
  };

  U.acciones.mision = async (id) => {
    const informe = J.hacerMision(U.estado, id);
    if (!informe) return undefined;
    // Primero se guarda el desenlace: recargar la página no deshace una muerte.
    await U.guardar();
    if (informe.pelea) return U.mostrarPelea(informe);
    U.avisar(`Entregado. Ganas ${P.dinero(informe.paga)}.`);
    return undefined;
  };

  const foto = () => {
    const s = U.estado;
    const p = s && s.personaje;
    if (!p) return null;
    return { dia: s.mundo.dia, cobre: p.cobre, cartas: p.siguienteCarta, nivel: p.nivel, edad: A.tiempo.edad(s) };
  };

  // Cuando pasa el tiempo, el mundo te cuenta qué ha ocurrido.
  async function resumen() {
    const de = antes;
    antes = null;
    const ahora = foto();
    if (!de || !ahora) return;
    const s = U.estado;
    const p = s.personaje;
    const dias = ahora.dia - de.dia;
    const cartas = ahora.cartas - de.cartas;
    if (dias < 2) {
      if (cartas > 0) U.avisar('Te ha llegado una carta.');
      return;
    }
    const noticias = s.mundo.noticias.filter((n) => n.dia > de.dia).slice(0, 4);
    const cercanos = s.mundo.historias.filter((h) => h.dia > de.dia && (h.ciudad === p.ciudad || h.ids.some((id) => (p.afinidad[id] || 0) > 0 || p.rivales.includes(id))))
      // Primero lo que toca a quienes conoces.
      .sort((a, b) => b.ids.filter((id) => p.afinidad[id] > 0 || p.rivales.includes(id)).length - a.ids.filter((id) => p.afinidad[id] > 0 || p.rivales.includes(id)).length).slice(0, 5);
    const dinero = ahora.cobre - de.cobre;
    const items = (l) => `<ul class="diario">${l.map((x) => `<li>${U.esc(x.texto)}</li>`).join('')}</ul>`;
    const ir = await U.dialogo(`<h2>Han pasado ${dias} días</h2><p>Hoy es ${J.textoFecha(ahora.dia)}.${ahora.edad > de.edad ? ` Ahora tienes ${ahora.edad} años.` : ''}
      ${dinero ? ` Tu bolsa ${dinero > 0 ? 'gana' : 'pierde'} ${P.dinero(Math.abs(dinero))}.` : ''}</p>
      ${cercanos.length ? `<h3>Tu gente</h3>${items(cercanos)}` : ''}${noticias.length ? `<h3>El mundo</h3>${items(noticias)}` : ''}`,
    cartas > 0 && p.cartas.length ? [['cartas', 'Leer cartas', 'principal'], ['', 'Seguir']] : [['', 'Seguir', 'principal']]);
    if (ir === 'cartas') { U.vista = 'cartas'; U.dibujar(); window.scrollTo(0, 0); }
  }

  async function ejecutar(accion, valor, el) {
    if (ocupado || !U.acciones[accion]) return;
    ocupado = true;
    let contar = false;
    try {
      const enVisor = el.closest('#visor');
      if (!enVisor && accion !== 'nacer') antes = foto();
      const vista = U.vista;
      const r = await U.acciones[accion](valor, el);
      // Una sentencia pendiente se cumple al terminar lo que estabas haciendo.
      if (r !== 'sin-dibujar') await sentencia();
      if (!enVisor && r !== 'sin-dibujar') {
        const foco = [el.dataset.accion || el.dataset.cambio, el.dataset.valor, el.dataset.delta];
        const y = window.scrollY;
        U.dibujar();
        if (vista === U.vista) window.scrollTo(0, y);
        else window.scrollTo(0, 0);
        restaurarFoco(foco);
        contar = true;
      }
    } catch (e) {
      console.error(e);
      U.avisar('Algo ha fallado al hacer eso. Tu partida sigue guardada.');
    } finally {
      ocupado = false;
    }
    if (contar) await resumen();
  }

  function restaurarFoco([accion, valor, delta]) {
    const igual = [...app.querySelectorAll('[data-accion], [data-cambio]')].find((x) =>
      (x.dataset.accion || x.dataset.cambio) === accion && x.dataset.valor === valor && x.dataset.delta === delta);
    if (igual) igual.focus({ preventScroll: true });
  }

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-accion]');
    if (el && !el.disabled) ejecutar(el.dataset.accion, el.dataset.valor, el);
  });
  // Las ciudades del mapa también se activan con el teclado.
  document.addEventListener('keydown', (ev) => {
    const el = ev.target.closest && ev.target.closest('g[data-accion]');
    if (el && (ev.key === 'Enter' || ev.key === ' ')) {
      ev.preventDefault();
      ejecutar(el.dataset.accion, el.dataset.valor, el);
    }
  });
  document.addEventListener('change', (ev) => {
    const el = ev.target.closest('[data-cambio]');
    if (el) ejecutar(el.dataset.cambio, el.dataset.valor, el);
  });
  document.addEventListener('input', (ev) => {
    if (ev.target.dataset.texto) U.escribir(ev.target.dataset.texto, ev.target.value);
  });

  async function arrancar(estado) {
    U.estado = estado;
    A.vida.poblar(U.estado);
    await U.guardar();
    U.vista = 'ciudad';
    U.dibujar();
  }
  U.acciones.recuperar = async () => { await arrancar(U.copia); return 'sin-dibujar'; };
  U.acciones.empezarDeCero = async () => {
    if (!(await U.confirmar('Empezar de cero', 'Se perderá la partida que no se pudo leer.', 'Borrar'))) return 'sin-dibujar';
    await arrancar(J.nuevaPartida());
    return 'sin-dibujar';
  };
  // Se guarda también al cerrar o esconder la pestaña.
  const alSalir = () => { if (U.estado && J.validar(U.estado)) U.guardar(); };
  window.addEventListener('pagehide', alSalir);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') alSalir(); });

  (async function iniciar() {
    let guardada = null;
    let rota = false;
    try {
      guardada = await A.guardado.cargar();
    } catch (e) {
      console.error(e);
      rota = true;
    }
    if (guardada) guardada = J.migrar(guardada);
    const sana = !rota && (!guardada || J.validar(guardada));
    if (!sana) {
      pantallaDeError();
      return;
    }
    try {
      U.estado = guardada || J.nuevaPartida();
      // Un mundo nuevo ya está habitado y en marcha antes de que nazcas.
      A.vida.poblar(U.estado);
      const ausencia = guardada && A.mundo.alVolver(U.estado);
      if (ausencia) await U.guardar();
      U.dibujar();
      if (ausencia) U.avisar(`Mientras no estabas pasaron ${ausencia.dias} días.${ausencia.ganado > 0 ? ` Ganaste ${P.dinero(ausencia.ganado)}.` : ''}`);
    } catch (e) {
      // Si la partida no se puede ni dibujar, tampoco se deja la pantalla en blanco.
      console.error(e);
      pantallaDeError();
    }
    function pantallaDeError() {
      // No se pisa una partida que no se entiende: se ofrece una salida.
      const previa = A.guardado.copiaAnterior && J.migrar(JSON.parse(JSON.stringify(A.guardado.copiaAnterior)));
      U.copia = previa && J.validar(previa) ? previa : null;
      U.estado = null;
      app.innerHTML = `<main class="pagina"><section class="panel"><h2>No se pudo leer la partida guardada</h2>
        <p>No se ha modificado nada.</p><div class="fila">
        ${U.copia ? '<button type="button" class="principal" data-accion="recuperar">Recuperar la copia anterior</button>' : ''}
        <label class="boton">Importar una copia<input type="file" accept=".aldorath,.json" data-cambio="importar" hidden></label>
        <button type="button" class="peligro" data-accion="empezarDeCero">Borrar y empezar de cero</button></div></section></main>`;
    }
  })();
})();
