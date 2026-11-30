// Oficios (§7) y recolección (§13).
(function () {
  const A = (globalThis.A = globalThis.A || {});
  const D = A.datos;
  const P = A.personaje;
  const J = A.juego;
  const O = (A.oficios = {});

  O.nivel = (p, oficio) => D.nivelesOficio.filter((n) => (((p.oficioXP || {})[oficio]) || 0) >= n.xp).length - 1;
  O.nombreNivel = (p, oficio) => D.nivelesOficio[O.nivel(p, oficio)].nombre;
  O.tiene = (p, oficio) => p.oficios.includes(oficio);

  O.practicar = practicar;
  function practicar(s, oficio, xp) {
    const p = s.personaje;
    const antes = O.nivel(p, oficio);
    p.oficioXP[oficio] = (p.oficioXP[oficio] || 0) + xp;
    if (O.nivel(p, oficio) === antes) return null;
    const nota = `Ahora eres ${O.nombreNivel(p, oficio)} en el oficio de ${oficio.toLowerCase()}.`;
    J.diario(s, nota);
    if (O.nivel(p, oficio) === 4) J.cronica(s, 'rango', `${p.nombre} se convierte en Gran Maestro ${oficio.toLowerCase()}.`);
    return nota;
  }

  // Antes del nivel 5 puedes cambiar de oficio una vez; se pierde lo practicado en el viejo.
  O.puedeCambiar = (p) => p.nivel < 5 && !p.cambioOficio;
  O.cambiar = function (p, viejo, nuevo) {
    if (!O.puedeCambiar(p) || !p.oficios.includes(viejo) || !D.oficios.includes(nuevo) || p.oficios.includes(nuevo)) return false;
    p.oficios[p.oficios.indexOf(viejo)] = nuevo;
    delete p.oficioXP[viejo];
    p.cambioOficio = true;
    return true;
  };

  // Devuelve el motivo por el que no puedes ir, o null.
  O.impedimento = function (p, nodo) {
    if (!O.tiene(p, nodo.oficio)) return `Pide el oficio de ${nodo.oficio.toLowerCase()}.`;
    if (O.nivel(p, nodo.oficio) < nodo.nivel) return `Pide nivel ${D.nivelesOficio[nodo.nivel].nombre}.`;
    if (nodo.herramienta && !p.mochila[nodo.herramienta]) return `Necesitas: ${D.objetos[nodo.herramienta].nombre.toLowerCase()}.`;
    return null;
  };

  O.recolectar = function (s, id, rng = Math.random) {
    const p = s.personaje;
    const nodo = D.nodos.find((n) => n.id === id);
    if (!nodo || O.impedimento(p, nodo)) return null;
    const noche = s.mundo.tramo === 2;
    const informe = J.informe({ nombre: nodo.nombre });
    informe.notas = [];
    informe.recogido = {};
    let xp = 0;

    if (nodo.emboscada && rng() * 100 < nodo.emboscada) {
      const grupo = nodo.enemigos[Math.floor(rng() * nodo.enemigos.length)];
      // La primera emboscada de cada zona avisa, no mata.
      p.emboscadas = p.emboscadas || {};
      const primera = !p.emboscadas[nodo.id];
      p.emboscadas[nodo.id] = true;
      informe.pelea = J.pelear(s, grupo, nodo.peligro, rng, [], { seguro: primera });
      if (primera) informe.notas.push('Era tu primera emboscada aquí: ahora sabes lo que acecha.');
      informe.resultado = informe.pelea.resultado;
      if (informe.resultado === 'derrota') {
        J.avanzar(s, 1);
        J.morir(s, { nombre: nodo.nombre });
        return informe;
      }
      xp = J.cobrarCaidos(s, informe, rng);
    }
    J.avanzar(s, 1);

    if (informe.resultado === 'victoria') {
      const extra = P.bonos(p).recoleccion + Math.max(0, O.nivel(p, nodo.oficio) - nodo.nivel >= 2 ? 1 : 0);
      nodo.botin.forEach(([objeto, min, max, pct, soloNoche]) => {
        if ((soloNoche && !noche) || rng() * 100 >= pct) return;
        const n = min + Math.floor(rng() * (max - min + 1)) + (objeto === 'cristal' ? 0 : extra);
        P.agregar(p, objeto, n);
        informe.recogido[objeto] = (informe.recogido[objeto] || 0) + n;
      });
      if (nodo.monedas) {
        const ganado = nodo.monedas + O.nivel(p, nodo.oficio) * 12;
        p.cobre += ganado;
        informe.notas.push(`Cierras tratos por ${P.dinero(ganado)}.`);
      }
      const nota = practicar(s, nodo.oficio, nodo.xp);
      if (nota) informe.notas.push(nota);
      J.diario(s, `${nodo.nombre}: ${O.lista(informe.recogido) || 'vuelves con las manos vacías'}.`);
    } else {
      informe.notas.push('Huyes sin recoger nada.');
    }
    J.darXP(s, informe, xp);
    return informe;
  };

  O.lista = (objetos) => Object.entries(objetos).map(([id, n]) => `${D.objetos[id].nombre.toLowerCase()} ×${n}`).join(', ');

  const alcanza = (p, pide) => Object.entries(pide).every(([id, n]) => (p.mochila[id] || 0) >= n);
  const gastar = (p, pide) => Object.entries(pide).forEach(([id, n]) => P.agregar(p, id, -n));

  O.aprendida = (p, r) => !r.encargo || p.recetas.includes(r.id);

  // Cuántas veces puedes fabricar la receta con lo que llevas.
  O.veces = (p, r) => Math.min(...Object.entries(r.pide).map(([id, n]) => Math.floor((p.mochila[id] || 0) / n)));

  // El maestro enseña la receta a cambio de materiales (§12).
  O.entregar = function (s, id) {
    const p = s.personaje;
    const r = D.recetas.find((x) => x.id === id);
    if (!r || !r.encargo || !O.tiene(p, r.oficio) || O.aprendida(p, r)) return false;
    if (O.nivel(p, r.oficio) < r.nivel || !alcanza(p, r.encargo.pide)) return false;
    gastar(p, r.encargo.pide);
    p.recetas.push(r.id);
    J.diario(s, `El gremio te enseña a hacer ${r.maestra ? 'una obra maestra' : D.objetos[r.da].nombre.toLowerCase()}.`);
    return true;
  };

  // Fabrica hasta «veces» unidades en un solo tramo del día. Las armas, de una en una.
  O.fabricar = function (s, id, { veces = 1, nombre = '' } = {}) {
    const p = s.personaje;
    const r = D.recetas.find((x) => x.id === id);
    if (!r || !O.tiene(p, r.oficio) || O.nivel(p, r.oficio) < r.nivel || !O.aprendida(p, r)) return null;
    const objeto = D.objetos[r.da];
    const suelto = objeto.clase === 'arma' || objeto.clase === 'armadura';
    const n = Math.min(suelto ? 1 : 5, Math.max(1, veces), O.veces(p, r));
    if (n < 1) return null;
    const bautizo = nombre.trim().slice(0, 40);
    if (r.maestra && !bautizo) return null;

    for (let i = 0; i < n; i += 1) {
      gastar(p, r.pide);
      if (objeto.clase === 'arma') {
        const arma = { id: r.da, durabilidad: objeto.durabilidad };
        if (r.maestra) {
          arma.nombre = bautizo;
          arma.bono = 0.2;
          arma.max = Math.round(objeto.durabilidad * 1.5);
          arma.durabilidad = arma.max;
          arma.autor = p.nombre;
          p.hazanas.push(`forjar a ${bautizo}`);
          J.cronica(s, 'hazana', `${p.nombre} forja ${bautizo}, una obra maestra.`);
        }
        p.armasGuardadas.push(arma);
      } else if (objeto.clase === 'armadura') p.armadurasGuardadas.push(r.da);
      else P.agregar(p, r.da, r.cantidad);
    }
    J.avanzar(s, 1);
    const hecho = `${r.maestra ? bautizo : objeto.nombre}${n > 1 ? ` ×${n}` : ''}`;
    J.diario(s, `Fabricas ${hecho}.`);
    const nota = practicar(s, r.oficio, r.xp * n);
    return { hecho, nota };
  };

  // Un herrero repara con un lingote en lugar de monedas.
  O.repararPropio = function (s) {
    const p = s.personaje;
    if (!O.tiene(p, 'Herrero') || !p.mochila.lingote_hierro || !P.costoReparacion(p)) return false;
    P.agregar(p, 'lingote_hierro', -1);
    p.arma.durabilidad = P.durabilidadMax(p.arma);
    return true;
  };

  // Materiales que alguna de tus recetas usa: «vender botín» no los toca.
  O.reservados = function (p) {
    const ids = new Set();
    D.recetas.filter((r) => O.tiene(p, r.oficio)).forEach((r) => {
      Object.keys({ ...r.pide, ...(r.encargo ? r.encargo.pide : {}) }).forEach((id) => ids.add(id));
    });
    return ids;
  };
})();
