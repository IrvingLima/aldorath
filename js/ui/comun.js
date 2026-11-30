// Utilidades compartidas de la interfaz.
(function () {
  const A = globalThis.A;
  const U = (A.ui = { acciones: {}, estado: null, vista: 'ciudad' });

  U.esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  U.barra = (tipo, valor, max, texto) => {
    const pct = max ? Math.max(0, Math.min(100, (valor / max) * 100)) : 0;
    return `<div class="barra ${tipo}"><i style="width:${pct}%"></i><span>${texto ?? `${Math.round(valor)} / ${max}`}</span></div>`;
  };

  const rarezas = { tosca: 'Tosca', comun: 'Común', fina: 'Fina', rara: 'Rara', epica: 'Épica', legendaria: 'Legendaria' };
  U.rareza = (r) => `<small class="rareza ${r}">${rarezas[r]}</small>`;

  // Los avisos se apilan y se van solos; los largos duran más.
  U.avisar = function (texto) {
    const zona = document.getElementById('avisos');
    const el = document.createElement('div');
    el.className = 'aviso';
    el.textContent = texto;
    zona.appendChild(el);
    while (zona.children.length > 3) zona.firstChild.remove();
    setTimeout(() => el.remove(), Math.min(9000, 2800 + texto.length * 45));
  };

  // Diálogo propio. Devuelve el valor del botón pulsado ('' si se cierra).
  U.dialogo = function (html, botones = [['ok', 'Entendido', 'principal']]) {
    return new Promise((resolver) => {
      const d = document.createElement('dialog');
      d.innerHTML = `${html}<div class="fila">${botones.map(([v, t, c = '']) => `<button type="button" class="${c}" data-cerrar="${v}">${t}</button>`).join('')}</div>`;
      d.addEventListener('click', (e) => {
        const b = e.target.closest('[data-cerrar]');
        if (b) d.close(b.dataset.cerrar);
      });
      d.addEventListener('close', () => {
        d.remove();
        resolver(d.returnValue);
      });
      document.body.appendChild(d);
      d.showModal();
      // El foco va al botón principal, pero se empieza a leer por arriba.
      d.querySelector('.principal, [data-cerrar]')?.focus({ preventScroll: true });
      d.scrollTop = 0;
    });
  };
  U.confirmar = async (titulo, texto, si = 'Seguir') => (await U.dialogo(`<h2>${U.esc(titulo)}</h2><p>${U.esc(texto)}</p>`, [['', 'Cancelar'], ['si', si, 'principal']])) === 'si';

  U.guardar = async function () {
    const nuevos = A.extras.revisar(U.estado);
    if (nuevos.length) U.avisar(`Logro conseguido: ${nuevos.map((l) => l.nombre).join(', ')}.`);
    U.estado.mundo.ultimaVez = Date.now();
    // En cuanto hay algo que perder, se pide al navegador que no lo borre.
    const p = U.estado.personaje;
    if (p && (p.victorias || U.estado.mundo.dia > 2)) A.guardado.persistir();
    try {
      await A.guardado.guardar(U.estado);
    } catch (e) {
      U.avisar('No se pudo guardar. Exporta tu partida desde «Partida».');
    }
  };
})();
