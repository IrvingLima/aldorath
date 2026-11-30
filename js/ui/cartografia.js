// El mapa (§20): pergamino, costas irregulares, símbolos repetidos, rosa de los vientos y niebla.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, mundo: W } = A;
  const esc = U.esc;
  const ANCHO = { x: 40, y: 20, w: 920, h: 620 };

  const colores = { Aldenmar: '#a67c00', Dunharrow: '#8a5a32', Sylvanna: '#3f7a2e', Mirell: '#23758f', Varkhan: '#9d2231', Qazhar: '#bd5a12', Kharos: '#7d7020', Caldris: '#40678c', Veylar: '#5f3d8c' };
  U.colores = colores;

  // Costa dibujada a mano: se subdivide el contorno y se desplaza cada punto, siempre igual.
  function costa(puntos, semilla, fuerza) {
    let n = semilla;
    const azar = () => { n = (n * 48271) % 2147483647; return n / 2147483647 - 0.5; };
    let lista = puntos;
    for (let vuelta = 0; vuelta < 3; vuelta += 1) {
      const nueva = [];
      lista.forEach((a, i) => {
        const b = lista[(i + 1) % lista.length];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const k = azar() * fuerza / (vuelta + 1);
        nueva.push(a, [(a[0] + b[0]) / 2 - dy * k, (a[1] + b[1]) / 2 + dx * k]);
      });
      lista = nueva;
    }
    return `M${lista.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
  }
  const TIERRAS = [
    costa([[108, 195], [165, 150], [260, 165], [330, 195], [430, 225], [545, 245], [595, 300], [590, 400], [535, 485], [430, 545], [300, 560], [175, 550], [108, 480], [100, 380], [112, 275]], 11, 0.22),
    costa([[690, 195], [760, 165], [860, 175], [935, 235], [938, 320], [915, 420], [900, 515], [800, 540], [690, 515], [672, 440], [730, 350], [712, 275]], 23, 0.22),
    costa([[285, 55], [360, 38], [470, 50], [560, 40], [655, 62], [645, 128], [560, 152], [440, 160], [345, 150], [292, 112]], 37, 0.24),
    costa([[515, 585], [570, 550], [645, 540], [720, 555], [775, 585], [735, 615], [650, 628], [565, 618]], 51, 0.26),
  ];
  // Símbolos repetidos, lejos de los nombres.
  const SIMBOLOS = {
    monte: [[205, 255], [228, 243], [250, 262], [195, 285], [330, 270], [352, 257], [345, 225], [215, 190], [188, 225], [420, 80], [445, 70], [500, 105], [525, 90], [300, 205]],
    bosque: [[135, 325], [128, 390], [180, 425], [215, 345], [238, 365], [128, 480], [195, 478], [222, 420], [150, 280], [250, 430], [465, 365], [352, 350]],
    duna: [[760, 455], [800, 435], [820, 505], [750, 520], [880, 425], [690, 455], [840, 385]],
    hierba: [[760, 255], [800, 275], [860, 315], [790, 320], [900, 285], [845, 225]],
    pino: [[330, 120], [390, 130], [545, 130], [600, 80], [315, 80], [470, 140]],
    ola: [[70, 120], [650, 230], [620, 480], [90, 590], [200, 100], [640, 300], [420, 610], [850, 590], [925, 80], [750, 90], [850, 120]],
  };
  const DIBUJO = {
    monte: '<path d="M-11 6L0-10 11 6M0-10L3 6" fill="none"/>', bosque: '<path d="M0 8V2M-6 2Q-8-10 0-9Q8-10 6 2ZM7 8V4M3 4Q2-3 7-3Q12-3 11 4Z" fill="none"/>',
    duna: '<path d="M-12 4Q-4-6 3 2Q8-2 13 4" fill="none"/>', hierba: '<path d="M-6 4L-8-3M-3 4V-5M0 4L3-3M7 4L9-1" fill="none"/>',
    pino: '<path d="M0 8V4M-6 4L0-8 6 4ZM-4 0L0-8 4 0Z" fill="none"/>', ola: '<path d="M-14 0q3.5-5 7 0t7 0 7 0 7 0" fill="none"/>',
  };

  U.zoom = { k: 1, x: 0, y: 0 };
  const inicial = () => ((globalThis.innerWidth || 1200) <= 620 ? 2.25 : 1);
  U.mapa = function (s, { accion, elegida, aqui, visitadas, zoom = false }) {
    const conocida = (c) => !visitadas || visitadas.includes(c) || c === aqui;
    const colorDe = (c) => {
      const dueño = W.dueño(s, c);
      const propio = s.mundo.reinos.find((r) => r.nombre === dueño);
      return propio ? propio.color : colores[dueño];
    };
    const reinosVistos = new Set(Object.keys(D.ciudades).filter(conocida).map((c) => D.ciudades[c].reino));
    // Niebla sobre los reinos en los que nunca has puesto un pie.
    const niebla = visitadas ? Object.keys(D.reinosInfo).filter((r) => !reinosVistos.has(r)).map((r) => {
      const cs = Object.values(D.ciudades).filter((c) => c.reino === r);
      const x = cs.reduce((t, c) => t + c.x, 0) / cs.length;
      const y = cs.reduce((t, c) => t + c.y, 0) / cs.length;
      return `<g class="niebla"><ellipse cx="${x}" cy="${y}" rx="95" ry="68" fill="url(#bruma)"/><text x="${x}" y="${y + 78}">Sin explorar</text></g>`;
    }).join('') : '';
    // La niebla de un reino recién pisado se disipa a la vista.
    const recien = visitadas && U.reinosVistos && U.reinosVistos.quien === s.personaje?.personaId ? [...reinosVistos].filter((r) => !U.reinosVistos.reinos.has(r)) : [];
    if (visitadas && s.personaje) U.reinosVistos = { quien: s.personaje.personaId, reinos: reinosVistos };
    const disipa = recien.map((r) => {
      const cs = Object.values(D.ciudades).filter((c) => c.reino === r);
      return `<g class="niebla disipa" pointer-events="none"><ellipse cx="${cs.reduce((t, c) => t + c.x, 0) / cs.length}" cy="${cs.reduce((t, c) => t + c.y, 0) / cs.length}" rx="95" ry="68" fill="url(#bruma)"/></g>`;
    }).join('');
    const guerras = s.mundo.guerras.map((g) => {
      const centro = (r) => D.ciudades[D.capitales.find((c) => D.ciudades[c].reino === r)];
      const a = centro(g.a);
      const b = centro(g.b);
      if (!a || !b) return '';
      return `<g class="guerra"><path d="M${a.x} ${a.y}L${b.x} ${b.y}"/><text x="${(a.x + b.x) / 2}" y="${(a.y + b.y) / 2}">⚔ guerra</text></g>`;
    }).join('');
    const destino = elegida && aqui && D.ciudades[elegida] ? `<path class="ruta" d="M${D.ciudades[aqui].x} ${D.ciudades[aqui].y}Q${(D.ciudades[aqui].x + D.ciudades[elegida].x) / 2} ${(D.ciudades[aqui].y + D.ciudades[elegida].y) / 2 - 40} ${D.ciudades[elegida].x} ${D.ciudades[elegida].y}"/>` : '';
    const jefes = W.jefesPresentes(s);
    const puntos = Object.entries(D.ciudades).map(([n, c]) => {
      const capital = D.capitales.includes(n);
      const vista = conocida(n);
      const jefe = jefes.find((j) => j.ciudad === n);
      const mazmorra = D.mazmorras.some((m) => m.ciudad === n) && vista;
      const forma = capital ? `<path class="sello-ciudad" d="M${c.x - 9} ${c.y + 7}V${c.y - 6}h4v3h3v-6h4v6h3v-3h4v13Z" fill="${vista ? colorDe(n) : '#d8c79d'}"/>`
        : `<circle class="sello-ciudad" cx="${c.x}" cy="${c.y}" r="5.5" fill="${vista ? colorDe(n) : '#d8c79d'}"/>`;
      return `<g class="marca-ciudad${n === elegida ? ' elegida' : ''}${vista ? '' : ' oculta'}" data-accion="${accion}" data-valor="${esc(n)}" tabindex="0" role="button" aria-label="${esc(n)}, ${c.reino}${n === aqui ? ', estás aquí' : ''}${vista ? '' : ', sin visitar'}">
        <circle class="zona" cx="${c.x}" cy="${c.y}" r="19"/>${forma}${n === aqui ? `<circle class="halo" cx="${c.x}" cy="${c.y}" r="16"/>` : ''}
        ${mazmorra ? `<path class="icono-mapa" d="M${c.x + 10} ${c.y + 8}v-7a4 4 0 018 0v7Z"/>` : ''}${jefe ? `<text class="peligro-mapa" x="${c.x + 16}" y="${c.y - 2}">☠</text>` : ''}
        <text class="${capital ? 'capital' : ''}" x="${c.x}" y="${c.y - 14}">${esc(n)}</text></g>`;
    }).join('');
    // En el teléfono el mapa empieza acercado a donde estás: entero no se puede leer.
    const z = !zoom ? { k: 1, x: 0, y: 0 } : U.zoom.tocado ? U.zoom : { k: inicial(), x: 0, y: 0 };
    const w = ANCHO.w / z.k;
    const h = ANCHO.h / z.k;
    const centro = aqui ? D.ciudades[elegida || aqui] : { x: 500, y: 330 };
    const vx = z.k === 1 ? ANCHO.x : Math.max(ANCHO.x, Math.min(ANCHO.x + ANCHO.w - w, centro.x - w / 2 + z.x));
    const vy = z.k === 1 ? ANCHO.y : Math.max(ANCHO.y, Math.min(ANCHO.y + ANCHO.h - h, centro.y - h / 2 + z.y));
    const leyenda = [...Object.entries(colores), ...s.mundo.reinos.filter((r) => !r.caido).map((r) => [r.nombre, r.color])];
    return `${zoom ? `<div class="fila zoom" role="group" aria-label="Acercar el mapa"><button type="button" data-accion="zoom" data-valor="1.5">Acercar</button><button type="button" data-accion="zoom" data-valor="0.667" ${z.k <= 1 ? 'disabled' : ''}>Alejar</button><button type="button" data-accion="zoom" data-valor="0" ${z.k <= 1 ? 'disabled' : ''}>Ver todo</button></div>` : ''}
      <div class="mapa pergamino"><svg viewBox="${vx} ${vy} ${w} ${h}" aria-label="Mapa de Aldorath">
      <defs><filter id="grano" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="4" seed="7" result="r"/><feColorMatrix type="matrix" values="0 0 0 0 .36  0 0 0 0 .25  0 0 0 0 .1  0 0 0 .55 -.12"/></filter>
        <radialGradient id="quemado" cx="50%" cy="50%" r="72%"><stop offset="62%" stop-color="#5a3d16" stop-opacity="0"/><stop offset="100%" stop-color="#3a240a" stop-opacity=".62"/></radialGradient>
        <radialGradient id="bruma"><stop offset="0" stop-color="#efe3c2" stop-opacity=".96"/><stop offset=".65" stop-color="#e6d6ac" stop-opacity=".85"/><stop offset="1" stop-color="#e6d6ac" stop-opacity="0"/></radialGradient>
        ${Object.entries(DIBUJO).map(([k, d]) => `<symbol id="s-${k}" overflow="visible">${d}</symbol>`).join('')}</defs>
      <rect x="40" y="20" width="920" height="620" fill="#cdc09a"/>
      ${TIERRAS.map((d) => `<path class="litoral" d="${d}"/><path class="tierra" d="${d}"/>`).join('')}
      ${Object.entries(SIMBOLOS).map(([k, l]) => l.map(([x, y]) => `<use href="#s-${k}" x="${x}" y="${y}" class="simbolo ${k}"/>`).join('')).join('')}
      <rect x="40" y="20" width="920" height="620" filter="url(#grano)" pointer-events="none"/>
      <rect x="40" y="20" width="920" height="620" fill="url(#quemado)" pointer-events="none"/>
      <path id="arc-a" d="M190 200Q350 160 520 262" fill="none"/><path id="arc-t" d="M730 372Q820 340 912 372" fill="none"/><path id="arc-n" d="M345 62Q470 30 600 62" fill="none"/>
      <text class="continente"><textPath href="#arc-a" startOffset="50%">Arvandor</textPath></text><text class="continente"><textPath href="#arc-t" startOffset="50%">Thalessia</textPath></text><text class="continente"><textPath href="#arc-n" startOffset="50%">Norvask</textPath></text>
      <text class="mar" x="640" y="205" transform="rotate(68 640 205)">Mar de las Nueve Banderas</text><text class="mar" x="130" y="618">Aguas de Marea</text>
      <g class="rosa" transform="translate(98 90)"><circle r="30"/><path d="M0-42L7-7 42 0 7 7 0 42-7 7-42 0-7-7Z"/><path d="M0-42L0 0 7-7ZM42 0L0 0 7 7ZM0 42L0 0-7 7ZM-42 0L0 0-7-7Z" class="sombra"/><text y="-47">N</text></g>
      <rect class="orla" x="46" y="26" width="908" height="608"/><rect class="orla fina" x="52" y="32" width="896" height="596"/>
      ${guerras}${destino}${niebla}${puntos}${disipa}
      <g class="nubes" aria-hidden="true" pointer-events="none"><ellipse cx="0" cy="150" rx="70" ry="18"/><ellipse cx="-260" cy="430" rx="95" ry="22"/><ellipse cx="-520" cy="270" rx="55" ry="14"/></g></svg></div>
      <div class="fila leyenda">${leyenda.map(([n, c]) => `<span><i style="background:${esc(c)}"></i>${esc(n)}</span>`).join('')}</div>`;
  };
  U.acciones.zoom = (v) => {
    const k = Number(v);
    const ahora = U.zoom.tocado ? U.zoom.k : inicial();
    U.zoom = { k: k ? Math.max(1, Math.min(3.4, ahora * k)) : 1, x: 0, y: 0, tocado: true };
  };
})();
