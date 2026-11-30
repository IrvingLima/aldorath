// El marco del juego: menú, barra de estado, reloj del mundo, títulos, horarios y mapa.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P, juego: J, tiempo: T, mundo: W, arte: R } = A;
  const esc = U.esc;
  const ico = R.icono;

  // id: [nombre, icono, descripción, lugar con horario]
  U.paginas = {
    ciudad: ['Plaza', 'ciudad', 'El pulso de la ciudad.'], gente: ['Gente', 'gente', 'Quién anda por aquí y qué cuenta.'], cartas: ['Cartas', 'carta', 'Quien te conoce, te escribe.'],
    mercado: ['Mercado', 'jarra', 'Equipo, pociones, herramientas y reparaciones.', 'mercado'], comercio: ['Comercio', 'balanza', 'Compra donde abunda, vende donde falta.', 'comercio'], templo: ['Templos', 'templo', 'Los dioses son reales, pero no regalan nada.', 'templo'],
    gremio: ['Gremio', 'pergamino', 'Contratos firmados con sello de cera.', 'gremio'], mazmorras: ['Mazmorras', 'puerta', 'Lo que Aldor dejó bajo tierra.'], arena: ['Arena y guerra', 'copa', 'Duelos, torneos, frentes y colosos.', 'arena'], historias: ['Historias', 'libro', 'Asuntos que puedes seguir o ignorar.'],
    recolectar: ['Recolectar', 'hoja', 'Lo que la tierra da a quien sabe pedirlo.'], taller: ['Taller', 'yunque', 'Tus manos, tus recetas.', 'taller'],
    familia: ['Familia', 'corazon', 'La sangre, la pareja y quienes te siguen.'], casa: ['Casa', 'casa', 'Un techo propio.'], clan: ['Clan', 'estandarte', 'Un juramento para toda la vida.'], corte: ['Corte', 'corona', 'Títulos, tierras y favores.', 'corte'], reino: ['Reino', 'escudo', 'Tu propia corona.'],
    mapa: ['Mapa', 'mapa', 'Tres continentes y las Islas Libres.'], calendario: ['Calendario', 'calendario', 'El mundo tiene fechas y no te espera.'], codice: ['Códice', 'libro', 'Todo lo que has descubierto.'], cronica: ['Crónica', 'pergamino', 'Lo que queda cuando alguien ya no está.'],
    ficha: ['Ficha', 'persona', 'Quién eres y en quién te conviertes.'], inventario: ['Inventario', 'mochila', 'Todo lo que cargas.'], partida: ['Partida', 'engranaje', 'Guardado y copias.'],
  };
  U.menu = [
    ['Ciudad', 'ciudad', ['ciudad', 'gente', 'cartas', 'mercado', 'comercio', 'templo']],
    ['Aventura', 'espada', ['gremio', 'mazmorras', 'arena', 'historias']],
    ['Oficios', 'yunque', ['recolectar', 'taller']],
    ['Vida', 'corazon', ['familia', 'casa', 'clan', 'corte', 'reino']],
    ['Mundo', 'mundo', ['mapa', 'calendario', 'codice', 'cronica']],
    ['Héroe', 'persona', ['ficha', 'inventario', 'partida']],
  ];

  const marcas = (p, id) => {
    if (id === 'cartas' && p.cartas.length) return `<span class="contador" aria-label="${p.cartas.length} sin responder">${p.cartas.length}</span>`;
    if (id === 'ficha' && p.puntosLibres) return `<span class="contador" aria-label="${p.puntosLibres} puntos por repartir">${p.puntosLibres}</span>`;
    return '';
  };
  const entrada = (p, id) => `<button type="button" data-accion="ir" data-valor="${id}" ${U.vista === id ? 'aria-current="page"' : ''}>${ico(U.paginas[id][1])}<span>${U.paginas[id][0]}</span>${marcas(p, id)}</button>`;

  // El astrolabio: el sol o la luna recorren el cielo según la hora.
  U.astro = function (hora) {
    const dia = hora >= 6 && hora < 20;
    const paso = dia ? (hora - 6) / 14 : ((hora - 20 + 24) % 24) / 10;
    const a = Math.PI * (1 - paso);
    const x = 32 + 21 * Math.cos(a);
    const y = 36 - 21 * Math.sin(a);
    const cielos = { Madrugada: ['#0d1226', '#1c2547'], Alba: ['#3a3768', '#d98a5c'], Mañana: ['#3d77ad', '#a7cfe3'], Mediodía: ['#2f6fb0', '#bfe0f0'], Tarde: ['#47699b', '#e2b878'], Ocaso: ['#39284f', '#cf6637'], Noche: ['#0d1226', '#27315a'] };
    const [c1, c2] = cielos[T.momento(hora)];
    return `<svg class="astro" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><clipPath id="disco"><circle cx="32" cy="32" r="29"/></clipPath></defs>
      <g clip-path="url(#disco)"><rect width="64" height="64" fill="url(#cielo)"/>${dia ? '' : '<g fill="#fff"><circle cx="14" cy="20" r=".9"/><circle cx="46" cy="13" r=".7"/><circle cx="52" cy="29" r="1"/><circle cx="25" cy="10" r=".6"/></g>'}
      ${dia ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#ffdc6b" stroke="#fff1bd" stroke-width="1.500"/>` : `<path transform="translate(${(x - 6).toFixed(1)} ${(y - 6).toFixed(1)})" d="M8 0a6.500 6.500 0 104 11A7.500 7.500 0 018 0Z" fill="#e9eefc"/>`}
      <path d="M0 46l14-9 10 7 12-12 13 11 15-8v29H0Z" fill="#17120d"/></g>
      <circle cx="32" cy="32" r="29.500" fill="none" stroke="#c9a227" stroke-width="2.500"/>
      <g stroke="#c9a227" stroke-width="1.500">${Array.from({ length: 12 }, (_, i) => `<path d="M32 1v4" transform="rotate(${i * 30} 32 32)"/>`).join('')}</g></svg>`;
  };

  U.blasonPropio = (s) => s.personaje.blason || R.de(s.personaje.apellido || s.personaje.nombre);

  U.cabecera = function () {
    const s = U.estado;
    const p = s.personaje;
    const clima = D.climas[T.clima(s, p.ciudad)];
    const energia = 100 - Math.round(p.fatiga);
    const f = J.fecha(s.mundo.dia);
    return `<header class="estado">
      <div class="quien">${R.escudo(U.blasonPropio(s), { tam: 46, titulo: 'Tu blasón' })}<div>
        <h1>${esc(p.nombre)} ${esc(p.apellido || '')}</h1>
        <span><b>${T.edad(s)} años</b> · ${P.nombreRaza(p.razas)} · ${D.clases[p.clase].nombre} · Nivel ${p.nivel}</span>
        <span>Rango <b>${P.rango(p)}</b> · ${D.estatus[p.estatus].nombre} · en ${esc(p.ciudad)}</span></div></div>
      <div class="barras">
        ${U.barra('vida', p.pv, P.pvMax(p), `Vida ${p.pv} / ${P.pvMax(p)}`)}
        ${U.barra('mana', p.mana, P.manaMax(p), `Maná ${p.mana} / ${P.manaMax(p)}`)}
        ${U.barra('xp', p.xp, P.xpParaSubir(p.nivel), `Experiencia ${p.xp} / ${P.xpParaSubir(p.nivel)}`)}
        ${U.barra(`energia${energia <= 30 ? ' baja' : ''}`, energia, 100, `${p.fatiga >= 40 ? T.estado(p) : 'Energía'} ${energia} %`)}
      </div>
      <div class="bolsa"><small>Tu bolsa</small>${R.dinero(p.cobre, { grande: true })}</div>
      <button type="button" class="reloj" data-accion="ir" data-valor="calendario" title="Abrir el calendario">${U.astro(s.mundo.hora)}<span>
        <strong>${T.reloj(s)}</strong><span>${T.momento(s.mundo.hora)} · ${ico(clima.icono)} ${clima.nombre}</span><span>${f.semana}</span><span>${J.textoFecha(s.mundo.dia)}</span></span></button>
    </header>`;
  };

  U.menuLateral = function () {
    const p = U.estado.personaje;
    return `<nav class="menu" aria-label="Menú principal"><div class="marca">${R.logo(44)}<strong>ALDORATH</strong></div>
      ${U.menu.map(([grupo, , ids]) => `<h4>${grupo}</h4>${ids.map((id) => entrada(p, id)).join('')}`).join('')}</nav>`;
  };
  U.menuMovil = function () {
    const p = U.estado.personaje;
    const actual = U.menu.find(([, , ids]) => ids.includes(U.vista)) || U.menu[0];
    return {
      sub: `<nav class="submenu" aria-label="${actual[0]}">${actual[2].map((id) => entrada(p, id)).join('')}</nav>`,
      barra: `<nav class="barra-movil" aria-label="Secciones">${U.menu.map((g) => `<button type="button" data-accion="ir" data-valor="${g[2][0]}" ${g === actual ? 'aria-current="true"' : ''}>${ico(g[1])}${g[0]}</button>`).join('')}</nav>`,
    };
  };

  // Un lugar cerrado se explica y ofrece esperar.
  U.contenido = function () {
    const s = U.estado;
    const [titulo, icono, texto, lugar] = U.paginas[U.vista] || U.paginas.ciudad;
    const abierto = !lugar || T.abierto(s, lugar);
    const horario = lugar ? D.horarios[lugar] : null;
    const cabeza = `<div class="titulo-pagina">${ico(icono)}<div><h2>${titulo}</h2><p>${texto}</p></div>${horario ? `<small class="fin">Abre de ${horario[0]}:00 a ${horario[1]}:00</small>` : ''}</div>`;
    if (!abierto) {
      return `${cabeza}<div class="juego"><section class="panel ancho"><h2>Está cerrado</h2><p>Son las ${T.reloj(s)}. Abre a las ${horario[0]}:00.</p>
        <div class="fila"><button type="button" class="principal" data-accion="abrir" data-valor="${lugar}">Esperar a que abra (${T.hastaHora(s, horario[0])} h)</button>
        <button type="button" data-accion="ir" data-valor="ciudad">Volver a la plaza</button></div></section></div>`;
    }
    return `${cabeza}<div class="juego">${U.vistas[U.vista]()}</div>`;
  };
  U.acciones.abrir = async (lugar) => {
    const horas = T.esperarApertura(U.estado, lugar);
    await U.guardar();
    if (horas) U.avisar(`Esperas ${horas} horas.`);
  };

  // Mapa de Aldorath; se usa para viajar y para elegir dónde naces.
  const colores = { Aldenmar: '#d4ad2e', Dunharrow: '#b5835a', Sylvanna: '#66a852', Mirell: '#54a9c2', Varkhan: '#c33d4b', Qazhar: '#e07f38', Kharos: '#b6a85c', Caldris: '#b4d0e2', 'Islas Libres': '#9877c0' };
  U.colores = colores;
  U.mapa = function (s, { accion, elegida, aqui, visitadas }) {
    const colorDe = (c) => {
      const dueño = W.dueño(s, c);
      const propio = s.mundo.reinos.find((r) => r.nombre === dueño);
      return propio ? propio.color : colores[dueño];
    };
    const puntos = Object.entries(D.ciudades).map(([n, c]) => {
      const capital = D.capitales.includes(n);
      return `<g class="marca-ciudad${n === elegida ? ' elegida' : ''}" data-accion="${accion}" data-valor="${esc(n)}" tabindex="0" role="button" aria-label="${esc(n)}, ${c.reino}${n === aqui ? ', estás aquí' : ''}">
        <circle class="zona" cx="${c.x}" cy="${c.y}" r="18"/><circle cx="${c.x}" cy="${c.y}" r="${capital ? 9 : 6}" fill="${colorDe(n)}"/>
        ${n === aqui ? `<circle class="halo" cx="${c.x}" cy="${c.y}" r="15"/>` : ''}<text x="${c.x}" y="${c.y - 13}">${esc(n)}${visitadas && !visitadas.includes(n) ? ' ?' : ''}</text></g>`;
    }).join('');
    const leyenda = [...Object.entries(colores), ...s.mundo.reinos.filter((r) => !r.caido).map((r) => [r.nombre, r.color])];
    return `<div class="mapa"><svg viewBox="40 30 920 600" aria-label="Mapa de Aldorath">
      <path class="tierra" d="M110 190C150 130 240 160 300 180s90 30 160 40 140 30 140 90c0 60-30 120-90 180-40 50-150 50-260 70-90-10-150-60-150-120 0-70-10-190 10-250Z"/>
      <path class="tierra" d="M690 190c70-30 130-25 190 5s80 60 60 110-10 140-40 200c-50 40-150 50-220 20-30-60 20-120 50-190-30-50-50-110-40-145Z"/>
      <path class="tierra" d="M285 55c60-25 130 5 190-10s130 0 170 20c20 40-20 90-80 95s-140 25-200-5-100-60-80-100Z"/>
      <path class="tierra" d="M525 580c20-35 80-30 115-35s100 10 135 40c-20 30-70 20-115 35s-120 0-135-40Z"/>
      <text class="continente" x="360" y="190">ARVANDOR</text><text class="continente" x="835" y="360">THALESSIA</text><text class="continente" x="465" y="55">NORVASK</text>${puntos}</svg></div>
      <div class="fila leyenda">${leyenda.map(([n, c]) => `<span><i style="background:${esc(c)}"></i>${esc(n)}</span>`).join('')}</div>`;
  };

  // Peligro estimado: se ensaya la pelea muchas veces con tu estado actual.
  const memoria = new Map();
  U.peligro = function (enemigos, escala) {
    const p = U.estado.personaje;
    const clave = JSON.stringify([enemigos, escala, p.pv, p.mana, p.nivel, p.stats, p.arma, p.armadura, p.accesorio, p.tactica, p.mochila.pocion, p.mochila.pocion_mayor, p.ramas, p.maestria, p.efectos, T.estado(p), p.bestia, p.companeros, p.acompanante]);
    if (memoria.has(clave)) return memoria.get(clave);
    let semilla = 7;
    const rng = () => { semilla = (semilla * 48271) % 2147483647; return semilla / 2147483647; };
    let victoria = 0;
    let muerte = 0;
    const veces = 80;
    for (let i = 0; i < veces; i += 1) {
      const r = A.combate.simular(p, enemigos, rng, escala).resultado;
      if (r === 'victoria') victoria += 1;
      else if (r === 'derrota') muerte += 1;
    }
    const m = Math.round((muerte / veces) * 100);
    const v = Math.round((victoria / veces) * 100);
    const nivel = m === 0 && v >= 90 ? 'bajo' : m <= 5 && v >= 65 ? 'medio' : m <= 25 ? 'alto' : 'mortal';
    const html = `<span class="riesgo ${nivel}" title="Ensayo de ${veces} peleas con tu estado actual">${ico(nivel === 'mortal' ? 'calavera' : 'escudo')}Peligro ${nivel} · victoria ${v} % · muerte ${m ? `${m} %` : 'menor de 2 %'}</span>`;
    if (memoria.size > 400) memoria.clear();
    memoria.set(clave, html);
    return html;
  };
})();
