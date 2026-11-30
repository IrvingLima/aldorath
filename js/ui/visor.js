// Visor de batalla (§9): reproduce los sucesos ya calculados.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P } = A;
  const esc = U.esc;

  let velocidad = 1;
  let reloj = null;
  let sesion = null;

  U.abrirVisor = function (informe, alCerrar) {
    const pelea = informe.pelea;
    sesion = {
      informe, alCerrar, i: 0, ronda: 0, terminado: false,
      unidades: pelea.inicio.map((u) => ({ ...u })), registro: [],
    };
    const visor = document.getElementById('visor');
    visor.hidden = false;
    document.getElementById('app').inert = true;
    visor.innerHTML = `
      <div class="batalla" role="dialog" aria-modal="true" aria-label="Batalla">
        <header><h2>${informe.mision.nombre}</h2><span id="ronda">Preparados</span></header>
        <div class="bandos"><div id="bando-a"></div><span class="contra">contra</span><div id="bando-b"></div></div>
        <div id="grito" aria-hidden="true"></div>
        <div class="controles">
          ${[1, 2, 4].map((v) => `<button type="button" data-accion="velocidad" data-valor="${v}" aria-pressed="${v === velocidad}">${v}x</button>`).join('')}
          <button type="button" data-accion="saltar" id="saltar">Saltar pelea</button>
        </div>
        <div id="desenlace"></div>
        <ol id="registro" aria-label="Registro de batalla"></ol>
      </div>`;
    sesion.unidades.forEach(pintarUnidad);
    visor.querySelector('#saltar').focus();
    programar(600);
  };

  function pintarUnidad(u) {
    let el = document.getElementById(`u-${u.id}`);
    if (!el) {
      el = document.createElement('div');
      el.id = `u-${u.id}`;
      el.className = 'unidad';
      el.innerHTML = '<strong></strong><div class="cuerpo"></div><div class="flotantes"></div>';
      document.getElementById(`bando-${u.bando}`).appendChild(el);
    }
    const propio = u.id === 'j' && U.estado.personaje ? A.arte.escudo(U.blasonPropio(U.estado), { tam: 22 }) : A.arte.icono(u.bando === 'a' ? 'escudo' : 'espada');
    el.querySelector('strong').innerHTML = `${propio}<span>${esc(u.nombre)}</span>`;
    el.classList.toggle('caida', u.pv <= 0);
    el.querySelector('.cuerpo').innerHTML = U.barra('vida', u.pv, u.pvMax)
      + (u.manaMax ? U.barra('mana', u.mana, u.manaMax) : '');
    const pct = u.pvMax ? Math.max(0, Math.min(100, (u.pv / u.pvMax) * 100)) : 0;
    if (u.antes > pct && U.fx.mueve()) {
      const barra = el.querySelector('.barra.vida');
      const sombra = document.createElement('b');
      sombra.className = 'fantasma';
      sombra.style.width = `${u.antes}%`;
      barra.insertBefore(sombra, barra.firstChild);
      requestAnimationFrame(() => requestAnimationFrame(() => { sombra.style.width = `${pct}%`; }));
    }
    u.antes = pct;
  }

  function flotar(id, texto, clase) {
    const zona = document.querySelector(`#u-${id} .flotantes`);
    if (!zona) return;
    const el = document.createElement('span');
    el.className = clase;
    el.textContent = texto;
    zona.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  const unidad = (id) => sesion.unidades.find((u) => u.id === id);

  function anotar(texto, clase = '') {
    const li = document.createElement('li');
    li.className = clase;
    li.textContent = texto;
    const lista = document.getElementById('registro');
    lista.appendChild(li);
    lista.scrollTop = lista.scrollHeight;
  }

  function gritar(texto) {
    const el = document.getElementById('grito');
    el.textContent = texto || '';
    el.classList.remove('activo');
    if (texto) { void el.offsetWidth; el.classList.add('activo'); }
  }

  // Aplica un suceso. Devuelve la pausa en milisegundos a 1x.
  function aplicar(s, animar) {
    const de = s.de && unidad(s.de);
    const a = s.a && unidad(s.a);
    if (animar && s.habilidad) gritar(s.habilidad);
    // Quien ataca se adelanta un instante.
    if (animar && de) U.fx.animar(document.getElementById(`u-${de.id}`), 'ataca', 130);
    switch (s.t) {
      case 'ronda':
        document.getElementById('ronda').textContent = `Ronda ${s.n}`;
        anotar(`Ronda ${s.n}`, 'ronda');
        return 450;
      case 'dano':
        a.pv = s.pv;
        pintarUnidad(a);
        if (animar) {
          const caja = document.getElementById(`u-${a.id}`);
          caja.classList.remove('golpeada');
          void caja.offsetWidth;
          caja.classList.add('golpeada');
        }
        if (animar) {
          flotar(a.id, `−${s.dano}${s.critico ? ' ¡Crítico!' : ''}`, s.critico ? 'critico' : 'herida');
          const caja = document.getElementById(`u-${a.id}`);
          U.fx.animar(caja, 'destello', 100);
          const grave = s.critico || s.pv <= 0;
          if (grave || a.id === 'j') U.fx.sacudir(document.querySelector('.batalla'), grave ? 5 : 2);
          if (grave) U.fx.chispas(caja, s.critico ? '#ffd84a' : '#ff8a7a', s.pv <= 0 ? 20 : 10);
        }
        anotar(de ? `${de.nombre} → ${a.nombre}: ${s.dano}${s.habilidad ? ` (${s.habilidad})` : ''}${s.critico ? ', crítico' : ''}`
          : `${a.nombre} sufre ${s.dano} por veneno`);
        // Pausa de impacto en críticos y caídas.
        return s.critico || s.pv <= 0 ? 860 : 750;
      case 'esquiva':
        if (animar) {
          flotar(a.id, 'Esquiva', 'esquiva');
          U.fx.animar(document.getElementById(`u-${a.id}`), 'esquivando', 260);
        }
        anotar(`${a.nombre} esquiva a ${de.nombre}${s.habilidad ? ` (${s.habilidad})` : ''}`);
        return 600;
      case 'cura':
        a.pv = s.pv;
        pintarUnidad(a);
        if (animar) flotar(a.id, `+${s.cantidad}`, 'cura');
        anotar(`${a.nombre} recupera ${s.cantidad} (${s.habilidad})`, 'cura');
        return 750;
      case 'mana':
        a.mana = s.mana;
        pintarUnidad(a);
        return 0;
      case 'invoca':
        sesion.unidades.push({ ...s.unidad });
        pintarUnidad(unidad(s.unidad.id));
        anotar(s.texto);
        return 700;
      case 'texto':
      case 'caida':
        anotar(s.texto, s.t);
        return 600;
      case 'fin':
        terminar();
        return 0;
      default:
        return 0;
    }
  }

  function programar(ms) {
    clearTimeout(reloj);
    reloj = setTimeout(paso, ms / velocidad);
  }

  function paso() {
    if (!sesion || sesion.terminado) return;
    const s = sesion.informe.pelea.sucesos[sesion.i];
    sesion.i += 1;
    const pausa = aplicar(s, true);
    if (!sesion.terminado) programar(pausa);
  }

  function terminar() {
    sesion.terminado = true;
    const r = sesion.informe;
    const muerto = r.resultado === 'derrota' && !r.prueba;
    let titulo = { victoria: 'Victoria', huida: 'Retirada', derrota: 'Has muerto' }[r.resultado];
    if (r.prueba) titulo = r.resultado === 'victoria' ? 'Prueba superada' : 'Prueba no superada';
    if (r.amistoso) titulo = r.resultado === 'victoria' ? 'Victoria' : 'Duelo perdido';
    const lineas = [];
    if (muerto) lineas.push('Esta vida termina aquí. Tu nombre queda en la Crónica y el mundo sigue.');
    const premios = [r.paga ? ['Paga', r.paga] : null, r.xp ? ['Experiencia', r.xp] : null].filter(Boolean);
    if (r.botin.length) lineas.push(`Botín: ${r.botin.map((id) => D.objetos[id].nombre).join(', ')}.`);
    if (r.recogido && !muerto && Object.keys(r.recogido).length) lineas.push(`Recoges: ${A.oficios.lista(r.recogido)}.`);
    if (r.notas && !muerto) lineas.push(...r.notas);
    if (r.subidas) lineas.push('¡Subes de nivel! Reparte tus puntos en la ficha.');
    if (r.ascenso) lineas.push(`El gremio te asciende a rango ${r.ascenso}.`);
    gritar('');
    document.getElementById('saltar').hidden = true;
    const zona = document.getElementById('desenlace');
    zona.innerHTML = `<div class="desenlace ${muerto ? 'derrota' : ''}"><h3>${titulo}</h3>${premios.length ? `<dl class="premios">${premios.map(([n, v], i) => `<div><dt>${n}</dt><dd data-premio="${i}">${v}</dd></div>`).join('')}</dl>` : ''}${lineas.map((l) => `<p>${esc(l)}</p>`).join('')}
      <button type="button" class="principal" data-accion="cerrarVisor">${muerto ? 'Leer la Crónica' : 'Volver'}</button></div>`;
    zona.querySelector('button').focus();
    premios.forEach(([n, v], i) => U.fx.contar(zona.querySelector(`[data-premio="${i}"]`), v, n === 'Paga' ? (x) => P.dinero(x) : String));
    if (r.resultado === 'victoria') U.fx.confeti(innerWidth / 2, innerHeight * 0.4, r.informeGrande || r.subidas ? 60 : 24);
  }

  U.acciones.velocidad = (v) => {
    velocidad = Number(v);
    document.querySelectorAll('[data-accion="velocidad"]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.valor === v));
    if (sesion && !sesion.terminado) programar(300);
  };
  U.acciones.saltar = () => {
    clearTimeout(reloj);
    const sucesos = sesion.informe.pelea.sucesos;
    while (!sesion.terminado && sesion.i < sucesos.length) {
      aplicar(sucesos[sesion.i], false);
      sesion.i += 1;
    }
  };
  U.acciones.cerrarVisor = () => {
    clearTimeout(reloj);
    const { alCerrar } = sesion;
    sesion = null;
    document.getElementById('visor').hidden = true;
    document.getElementById('app').inert = false;
    alCerrar();
  };
})();
