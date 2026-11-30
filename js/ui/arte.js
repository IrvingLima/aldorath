// Arte vectorial propio: logo, heráldica e iconos. Sin imágenes externas ni emojis.
(function () {
  const A = globalThis.A;
  const R = (A.arte = {});

  // ───── Iconos de interfaz (trazo, 24 × 24) ─────
  const I = {
    ciudad: 'M3 21h18M5 21V9l4-3 4 3v12M13 21v-8l3-2 3 2v8M8 12h2M8 16h2M16 15h1',
    espada: 'M14.5 3H21v6.5L9.5 21 3 14.500 14.500 3M5 13l6 6M3 21l3-3',
    yunque: 'M3 8h12c3 0 5-1 6-3 0 5-3 7-7 7l-1 4h3v3H7v-3h3l-1-4C6 12 4 11 3 8z',
    corona: 'M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8zM5 22h14',
    mundo: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    persona: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-5 5-6 8-6s7 1 8 6',
    gente: 'M9 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM2 20c.5-4 3.500-6 7-6s6.500 2 7 6M16 5a3 3 0 010 6M18 14c2.500.7 3.700 2.700 4 5',
    carta: 'M3 6h18v13H3zM3 7l9 7 9-7',
    moneda: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v10M9.500 9.500h4a1.700 1.700 0 010 3.400h-3',
    corazon: 'M12 20S3 15 3 9a4.500 4.500 0 019-1 4.500 4.500 0 019 1c0 6-9 11-9 11z',
    gota: 'M12 3s7 7.500 7 12a7 7 0 01-14 0c0-4.500 7-12 7-12z',
    estrella: 'M12 3l2.700 5.800 6.300.8-4.600 4.400 1.200 6.200L12 17.100l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8z',
    fatiga: 'M20 15A8.500 8.500 0 019 4a8.500 8.500 0 1011 11zM15 4h5l-5 5h5',
    sol: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    luna: 'M20 15A8.500 8.500 0 019 4a8.500 8.500 0 1011 11z',
    nube: 'M7 18h10a4 4 0 00.5-8A6 6 0 006 9a4.500 4.500 0 001 9z',
    lluvia: 'M7 14h10a4 4 0 00.5-8A6 6 0 006 5a4.500 4.500 0 001 9zM8 17l-1 3M12 17l-1 3M16 17l-1 3',
    niebla: 'M4 8h13M7 12h13M3 16h12M18 16h3M6 20h11',
    rayo: 'M13 2L4 14h6l-1 8 10-13h-6z',
    nieve: 'M12 2v20M3.500 7l17 10M20.500 7l-17 10M9 4l3 2 3-2M9 20l3-2 3 2',
    viento: 'M3 8h11a3 3 0 10-3-3M3 12h16a3 3 0 11-3 3M3 16h7',
    reloj: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l4 2',
    pergamino: 'M7 3h12v15a3 3 0 01-3 3H6a3 3 0 01-3-3v-2h11v2a3 3 0 002 3M7 3a2 2 0 00-2 2v11M9 8h7M9 12h7',
    mapa: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
    libro: 'M4 5c3-1.500 6-1.500 8 .5 2-2 5-2 8-.5v14c-3-1.500-6-1.500-8 .5-2-2-5-2-8-.5zM12 5.500v14',
    calendario: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2',
    templo: 'M3 9l9-6 9 6M5 9v10M9.500 9v10M14.500 9v10M19 9v10M3 21h18',
    pico: 'M4 9c5-6 11-6 16 0M12 5l-8 16',
    hoja: 'M5 19C4 9 10 4 20 4c0 11-6 16-13 14M4 21l9-10',
    mochila: 'M6 9a6 6 0 0112 0v11H6zM9 4h6M9 13h6v4H9z',
    casa: 'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6',
    estandarte: 'M5 3v18M5 4h14l-3 5 3 5H5',
    calavera: 'M12 3c5 0 8 3.500 8 8 0 2.500-1.500 4-3 5v4h-3v-2h-1v2h-2v-2h-1v2H7v-4c-1.500-1-3-2.500-3-5 0-4.500 3-8 8-8zM9 11.500h.01M15 11.500h.01',
    copa: 'M7 4h10v5a5 5 0 01-10 0zM7 6H4c0 3 1.500 4.500 3.500 5M17 6h3c0 3-1.500 4.500-3.500 5M12 14v4M8 21h8M9 21c0-2 1-3 3-3s3 1 3 3',
    balanza: 'M12 4v16M7 20h10M5 7h14M5 7l-3 6a3 3 0 006 0zM19 7l-3 6a3 3 0 006 0z',
    jarra: 'M6 6h10v14H6zM16 9h2a2 2 0 012 2v3a2 2 0 01-2 2h-2M9 9v8M13 9v8M6 6c0-4 10-4 10 0',
    puerta: 'M5 21V8a7 7 0 0114 0v13M3 21h18M15 14h.01',
    brujula: 'M12 3a9 9 0 100 18 9 9 0 000-18zM15.500 8.500l-2 5-5 2 2-5z',
    huella: 'M8 15c1-3 7-3 8 0 1 2.500-1 5-4 4-3 1-5-1.500-4-4zM5.500 11a1.500 2 0 103 0 1.500 2 0 10-3 0M9.500 6.500a1.500 2 0 103 0 1.500 2 0 10-3 0M14.500 7.500a1.500 2 0 103 0 1.500 2 0 10-3 0',
    engranaje: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    mas: 'M12 5v14M5 12h14', menos: 'M5 12h14', ok: 'M5 13l4 4L19 7', cerrar: 'M6 6l12 12M18 6L6 18', flecha: 'M5 12h14M13 6l6 6-6 6', atras: 'M19 12H5M11 6l-6 6 6 6',
    dado: 'M4 4h16v16H4zM8 7v2M7 8h2M16 15v2M15 16h2M12 11v2M11 12h2',
    escudo: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', anillo: 'M12 8a6.500 6.500 0 100 13 6.500 6.500 0 000-13zM9 8l-1-3 4-2 4 2-1 3',
  };
  R.icono = (n, extra = '') => `<svg class="ico ${extra}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${I[n] || I.escudo}"/></svg>`;

  // ───── Heráldica ─────
  R.esmaltes = {
    oro: ['Oro', '#d8ab35'], plata: ['Plata', '#d8d5c8'], gules: ['Gules', '#9d2231'], azur: ['Azur', '#25487e'],
    sinople: ['Sinople', '#2e6540'], sable: ['Sable', '#1b1815'], purpura: ['Púrpura', '#5b2d6b'], tenne: ['Tenné', '#b15f1f'], celeste: ['Celeste', '#6f9dbb'], hierro: ['Hierro', '#5e6066'],
  };
  R.formas = {
    clasico: ['Clásico', 'M8 8H92V50C92 82 72 100 50 110 28 100 8 82 8 50Z'],
    redondo: ['Redondeado', 'M8 8H92V68C92 94 73 108 50 108 27 108 8 94 8 68Z'],
    cometa: ['Cometa', 'M50 4C76 4 92 14 92 30 92 62 69 92 50 110 31 92 8 62 8 30 8 14 24 4 50 4Z'],
    pendon: ['Pendón', 'M10 6H90V108L50 88 10 108Z'],
    circulo: ['Rodela', 'M50 10A47 47 0 1 1 49.9 10Z'],
    picudo: ['Gótico', 'M50 3C64 10 80 12 93 9 90 56 80 88 50 111 20 88 10 56 7 9 20 12 36 10 50 3Z'],
  };
  R.divisiones = {
    liso: ['Liso', ''], partido: ['Partido', 'M50 0H100V115H50Z'], cortado: ['Cortado', 'M0 57H100V115H0Z'],
    cuartelado: ['Cuartelado', 'M50 0H100V57H50ZM0 57H50V115H0Z'], banda: ['Banda', 'M0 0H26L100 82V112H78L0 26Z'],
    cheuron: ['Cheurón', 'M0 92L50 48 100 92V115L50 72 0 115Z'], jefe: ['Jefe', 'M0 0H100V31H0Z'], palo: ['Palo', 'M35 0H65V115H35Z'],
    franjas: ['Fajado', 'M0 22H100V40H0ZM0 58H100V76H0ZM0 94H100V112H0Z'],
  };
  const radial = (n, r1, r2, cx = 50, cy = 54) => `M${Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const r = i % 2 ? r2 : r1;
    return `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join('L')}Z`;
  const relleno = (d) => ({ d });
  const trazo = (d, w = 8) => ({ d, w });
  R.figuras = {
    torre: ['Torre', relleno('M30 84V44H25V26h10v7h9v-7h12v7h9v-7h10v18h-5v40ZM43 84V68a7 7 0 0114 0v16Z')],
    espada: ['Espada', relleno('M50 16l7 11v35h14v8H55v11h5v8H40v-8h5V70H29v-8h14V27Z')],
    corona: ['Corona', relleno('M24 70l-5-38 18 17 13-26 13 26 18-17-5 38ZM25 75h50v9H25Z')],
    sol: ['Sol', relleno(`${radial(12, 33, 19)}`)],
    luna: ['Luna', relleno('M64 23C30 18 18 55 36 73c11 12 27 13 38 6-26 2-40-34-10-56Z')],
    estrella: ['Estrella', relleno(radial(5, 32, 13))],
    arbol: ['Árbol', relleno('M45 86V68C29 73 19 57 29 48c-8-13 6-27 16-20 3-16 25-14 25 3 14-4 20 15 9 21 9 13-6 25-24 17v17l9 4H36Z')],
    montana: ['Montaña', relleno('M16 80l25-47 10 17 11-23 23 53ZM41 44l-6 11 6-3 4 4 3-6Z')],
    yunque: ['Yunque', relleno('M18 36h53c8 0 12-3 14-9 2 18-9 27-22 27-4 5-4 11 1 16h9v13H28V70h11c5-5 5-11 1-16-11-1-19-7-22-18Z')],
    martillo: ['Martillo', relleno('M27 22h46v24H56v40H44V46H27Z')],
    ondas: ['Ondas', trazo('M20 36q8-10 15 0t15 0 15 0 15 0M20 55q8-10 15 0t15 0 15 0 15 0M20 74q8-10 15 0t15 0 15 0 15 0', 7)],
    llama: ['Llama', relleno('M50 15c7 17 24 25 21 47-2 15-12 24-23 24-14 0-23-11-21-25 1-10 9-15 10-26 7 6 7 13 9 17 8-9 8-23 4-37ZM49 60c-9 8-10 20 1 20 10 0 9-12-1-20Z')],
    llave: ['Llave', relleno('M50 17a15 15 0 016 29v18h12v8H56v5h9v8H44V46a15 15 0 016-29Zm0 9a6 6 0 100 12 6 6 0 000-12Z')],
    lobo: ['Lobo', relleno('M20 62l14-9 5-21 8-17 8 18 14-10-1 19c11 11 13 27 6 43H50c3-11-3-18-13-16l-13 5 3-9ZM48 43l8 3-7 5Z')],
    aguila: ['Águila', relleno('M50 18c5 0 7 4 6 8l8-2-6 8c9-8 21-14 31-13-2 8-6 11-11 13 4 0 7 0 10-1-4 8-9 10-14 11l7 1c-6 10-15 13-23 13l3 14 11 17-13-5-4 10-5-12-5 12-4-10-13 5 11-17 3-14c-8 0-17-3-23-13l7-1c-5-1-10-3-14-11 3 1 6 1 10 1-5-2-9-5-11-13 10-1 22 5 31 13l-1-9c0-3 3-5 6-5Z')],
    serpiente: ['Serpiente', trazo('M66 27C36 15 24 42 52 50s22 36-20 31M66 27l8 6', 9)],
    caballo: ['Caballo', relleno('M33 86c0-19 5-30 16-38L31 59c-8 1-11-7-5-12l18-20 3-13 9 12c19 6 26 31 19 60ZM48 33l8 2-6 5Z')],
    calavera: ['Calavera', relleno('M50 19c19 0 29 12 29 28 0 10-5 16-11 19v15H57v-8h-4v8h-6v-8h-4v8H32V66c-6-3-11-9-11-19 0-16 10-28 29-28ZM38 40a7 8 0 100 16 7 8 0 000-16Zm24 0a7 8 0 100 16 7 8 0 000-16ZM50 55l-5 9h10Z')],
    ancla: ['Ancla', trazo('M50 24a6 6 0 100-.1M50 33v48M35 42h30M23 61c2 15 13 22 27 22s25-7 27-22M18 68l5-9 8 6M82 68l-5-9-8 6', 7)],
    flecha: ['Flecha', relleno('M50 14l14 20h-9v34l12 10v11L50 77 33 89V78l12-10V34h-9Z')],
    espiga: ['Espiga', trazo('M50 88V34M50 34c-8-6-8-14 0-20 8 6 8 14 0 20M50 50c-14 0-18-8-18-18 12 0 18 6 18 18M50 50c14 0 18-8 18-18-12 0-18 6-18 18M50 68c-14 0-18-8-18-18 12 0 18 6 18 18M50 68c14 0 18-8 18-18-12 0-18 6-18 18', 5)],
    garra: ['Zarpa', relleno('M50 52c14 0 24 17 17 27-5 7-11 1-17 1s-12 6-17-1c-7-10 3-27 17-27ZM25 37c9-2 14 17 5 19s-14-17-5-19Zm18-17c10 0 10 23 0 23s-10-23 0-23Zm20 2c10 3 5 25-4 23s-6-26 4-23Zm14 18c9 3 3 20-5 18s-3-21 5-18Z')],
    ojo: ['Ojo', relleno('M14 54C30 28 70 28 86 54 70 80 30 80 14 54ZM50 39a15 15 0 100 30 15 15 0 000-30Zm0 8a7 7 0 110 14 7 7 0 010-14Z')],
    hacha: ['Hachas', relleno('M45 16h10v72H45ZM55 23c18-1 29 11 29 29-10-8-19-8-29-1ZM45 23c-18-1-29 11-29 29 10-8 19-8 29-1Z')],
    balanza: ['Balanza', trazo('M50 22v58M32 82h36M24 32h52M24 32L14 55a11 11 0 0022 0ZM76 32L64 55a11 11 0 0022 0Z', 6)],
    pez: ['Pez', relleno('M14 54c14-24 42-24 56-6l17-15-4 21 4 21-17-15c-14 18-42 18-56-6ZM31 46a4 4 0 100 8 4 4 0 000-8Z')],
    dragon: ['Dragón', relleno('M20 78c14 2 22-4 22-14-12 3-23-2-27-14 9 4 16 3 21-1-12-4-17-14-16-27 8 12 19 16 30 16l5-16 7 10 14-7-4 14c10 5 14 16 10 28l-8-8c1 16-10 31-32 31-10 0-18-4-22-12Z')],
    barril: ['Barril', relleno('M33 20h34c8 14 11 24 11 34s-3 20-11 34H33C25 74 22 64 22 54s3-20 11-34Zm-4 17v6h42v-6Zm0 28v6h42v-6Z')],
  };

  let serie = 0;
  R.escudo = function (b, { tam = 40, titulo = '', clase = '' } = {}) {
    const forma = (R.formas[b.forma] || R.formas.clasico)[1];
    const [, color1] = R.esmaltes[b.c1] || R.esmaltes.gules;
    const [, color2] = R.esmaltes[b.c2] || R.esmaltes.sable;
    const [, colorF] = R.esmaltes[b.cf] || R.esmaltes.oro;
    const div = (R.divisiones[b.division] || R.divisiones.liso)[1];
    const fig = (R.figuras[b.figura] || R.figuras.estrella)[1];
    serie += 1;
    const id = `h${serie}`;
    // El contorno oscuro de la figura la mantiene legible sobre cualquier campo.
    const figura = fig.w
      ? `<path d="${fig.d}" fill="none" stroke="#14100c" stroke-width="${fig.w + 4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${fig.d}" fill="none" stroke="${colorF}" stroke-width="${fig.w}" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="${fig.d}" fill="${colorF}" fill-rule="evenodd" stroke="#14100c" stroke-width="2" stroke-linejoin="round" paint-order="stroke"/>`;
    return `<svg class="blason ${clase}" width="${tam}" height="${Math.round(tam * 1.15)}" viewBox="0 0 100 115" ${titulo ? `role="img" aria-label="${A.ui.esc(titulo)}"` : 'aria-hidden="true"'}>
      <defs><clipPath id="${id}"><path d="${forma}"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient></defs>
      <g clip-path="url(#${id})"><rect width="100" height="115" fill="${color1}"/>${div ? `<path d="${div}" fill="${color2}"/>` : ''}${figura}<rect width="100" height="115" fill="url(#${id}g)"/></g>
      <path d="${forma}" fill="none" stroke="#14100c" stroke-width="6"/><path d="${forma}" fill="none" stroke="#c9a227" stroke-width="3"/></svg>`;
  };

  const h = (forma, c1, c2, division, figura, cf) => ({ forma, c1, c2, division, figura, cf });
  R.reinos = {
    Aldenmar: h('clasico', 'gules', 'sable', 'cortado', 'corona', 'oro'),
    Dunharrow: h('picudo', 'hierro', 'sable', 'cheuron', 'yunque', 'oro'),
    Sylvanna: h('cometa', 'sinople', 'sable', 'liso', 'arbol', 'plata'),
    Mirell: h('redondo', 'azur', 'celeste', 'franjas', 'balanza', 'oro'),
    Varkhan: h('picudo', 'sable', 'gules', 'palo', 'aguila', 'oro'),
    Qazhar: h('redondo', 'tenne', 'purpura', 'jefe', 'sol', 'oro'),
    Kharos: h('pendon', 'oro', 'tenne', 'banda', 'caballo', 'sable'),
    Caldris: h('clasico', 'celeste', 'azur', 'cortado', 'lobo', 'plata'),
    'Veylar': h('pendon', 'sable', 'purpura', 'cuartelado', 'ancla', 'plata'),
  };
  const porEspecialidad = {
    torneos: 'corona', armaduras: 'torre', comercio: 'balanza', forja: 'martillo', minerales: 'montana', magia: 'ojo', hierbas: 'arbol', pesca: 'pez', grano: 'espiga',
    armas: 'espada', reliquias: 'llave', especias: 'sol', monturas: 'caballo', pieles: 'garra', contrabando: 'calavera', ron: 'barril',
  };
  R.ciudad = (nombre) => {
    const c = A.datos.ciudades[nombre];
    return { ...R.reinos[c.reino], figura: porEspecialidad[c.especialidad] || R.reinos[c.reino].figura };
  };
  R.clanes = {
    leon: h('clasico', 'oro', 'gules', 'jefe', 'garra', 'gules'), cuervo: h('cometa', 'sable', 'hierro', 'partido', 'ojo', 'plata'),
    yunque: h('picudo', 'gules', 'sable', 'liso', 'yunque', 'plata'), brasa: h('redondo', 'sable', 'tenne', 'cortado', 'llama', 'oro'),
    hoja: h('cometa', 'sinople', 'sable', 'banda', 'flecha', 'plata'), circulo: h('circulo', 'plata', 'sinople', 'cortado', 'arbol', 'sinople'),
    hacha: h('clasico', 'tenne', 'sinople', 'palo', 'hacha', 'plata'), balanza: h('redondo', 'azur', 'plata', 'jefe', 'balanza', 'oro'),
    garra: h('picudo', 'sable', 'gules', 'cheuron', 'garra', 'oro'), rotos: h('pendon', 'hierro', 'sable', 'banda', 'espada', 'plata'),
    escorpion: h('cometa', 'gules', 'sable', 'partido', 'serpiente', 'oro'), sol: h('circulo', 'oro', 'tenne', 'cuartelado', 'sol', 'gules'),
    crin: h('pendon', 'hierro', 'oro', 'jefe', 'caballo', 'oro'), colmillo: h('clasico', 'hierro', 'sable', 'cortado', 'lobo', 'plata'),
    osos: h('redondo', 'tenne', 'sable', 'cheuron', 'garra', 'plata'), ballena: h('clasico', 'celeste', 'azur', 'franjas', 'ancla', 'sable'),
    marea_negra: h('pendon', 'sable', 'azur', 'cortado', 'calavera', 'plata'), ron: h('redondo', 'gules', 'tenne', 'franjas', 'barril', 'oro'),
    silencio: h('cometa', 'plata', 'hierro', 'liso', 'llave', 'sable'), espejo: h('picudo', 'purpura', 'plata', 'cuartelado', 'estrella', 'oro'),
  };
  R.dioses = {
    aldor: h('circulo', 'oro', 'gules', 'liso', 'corona', 'gules'), sylvara: h('circulo', 'sinople', 'sable', 'liso', 'espiga', 'oro'),
    durn: h('circulo', 'hierro', 'sable', 'liso', 'martillo', 'oro'), marea: h('circulo', 'azur', 'sable', 'liso', 'ondas', 'plata'),
    varkul: h('circulo', 'gules', 'sable', 'liso', 'hacha', 'plata'), dama: h('circulo', 'purpura', 'sable', 'liso', 'luna', 'plata'),
    devorador: h('circulo', 'sable', 'gules', 'liso', 'calavera', 'gules'),
  };
  R.oficioFigura = { Herrero: 'yunque', Minero: 'montana', Alquimista: 'llama', Herborista: 'arbol', Cocinero: 'barril', Peletero: 'garra', Carpintero: 'hacha', Joyero: 'estrella', Encantador: 'ojo', Mercader: 'balanza' };

  // Cada apellido tiene sus armas, siempre las mismas.
  R.de = function (semilla) {
    let n = A.tiempo.mezcla(String(semilla));
    const tomar = (obj) => {
      const claves = Object.keys(obj);
      n = (n * 31 + 7) % 100003;
      return claves[n % claves.length];
    };
    const metales = ['oro', 'plata'];
    const colores = ['gules', 'azur', 'sinople', 'sable', 'purpura', 'tenne', 'hierro'];
    const c1 = colores[n % colores.length];
    n = (n * 31 + 11) % 100003;
    const c2 = colores[(colores.indexOf(c1) + 1 + (n % (colores.length - 1))) % colores.length];
    return { forma: tomar(R.formas), c1, c2, division: tomar(R.divisiones), figura: tomar(R.figuras), cf: metales[n % 2] };
  };
  R.persona = (x) => x.blason || R.de(x.apellido || x.nombre);

  // ───── Logo: nueve reinos alrededor de la espada de Aldor ─────
  R.logo = function (tam = 120) {
    const arco = (i) => {
      const a0 = ((i * 40 - 90 + 3) * Math.PI) / 180;
      const a1 = (((i + 1) * 40 - 90 - 3) * Math.PI) / 180;
      const p = (r, a) => `${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`;
      return `M${p(94, a0)}A94 94 0 0 1 ${p(94, a1)}L${p(72, a1)}A72 72 0 0 0 ${p(72, a0)}Z`;
    };
    const tonos = ['#c9a227', '#a9774a', '#4f8a45', '#3f8ea6', '#9d2231', '#c2691f', '#9c8d45', '#8fb0c7', '#6f4d96'];
    return `<svg class="logo" width="${tam}" height="${tam}" viewBox="0 0 200 200" role="img" aria-label="Emblema de Aldorath: nueve reinos alrededor de una espada">
      <circle cx="100" cy="100" r="98" fill="#120f0c" stroke="#c9a227" stroke-width="2"/>
      ${tonos.map((c, i) => `<path d="${arco(i)}" fill="${c}"/>`).join('')}
      <circle cx="100" cy="100" r="68" fill="#1c1712" stroke="#c9a227" stroke-width="2.500"/>
      <path d="M100 36l13 22v66h-26V58Z" fill="#e7e2d3"/><path d="M100 36l13 22v66h-13Z" fill="#a9a496"/><path d="M100 58v62" stroke="#6d695f" stroke-width="2"/>
      <path d="M62 120q19 12 38 2 19 10 38-2v12q-19 12-38 6-19 6-38-6Z" fill="#c9a227" stroke="#6e5612" stroke-width="2"/>
      <path d="M93 138h14v18H93Z" fill="#5a2a1c"/><circle cx="100" cy="164" r="10" fill="#c9a227" stroke="#6e5612" stroke-width="2"/>
    </svg>`;
  };

  // Monedas de las tres clases (§8).
  R.dinero = function (cobre, { grande = false } = {}) {
    const c = Math.max(0, Math.floor(cobre));
    const partes = [[Math.floor(c / 10000), 'oro', ['corona', 'coronas']], [Math.floor((c % 10000) / 100), 'plata', ['luna', 'lunas']], [c % 100, 'cobre', ['cobre', 'cobres']]];
    return `<span class="monedas${grande ? ' grande' : ''}" role="img" aria-label="${A.personaje.dinero(c)}" title="${A.personaje.dinero(c)}">${partes
      .map(([n, tipo, nombres]) => `<span class="moneda ${tipo}${n ? '' : ' nada'}"><i></i>${n}${grande ? `<em>${nombres[n === 1 ? 0 : 1]}</em>` : ''}</span>`).join('')}</span>`;
  };
})();
