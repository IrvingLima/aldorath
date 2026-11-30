// Pantallas de vida: gente, familia, casa, clan, corte y reino.
(function () {
  const A = globalThis.A;
  const { ui: U, datos: D, personaje: P, sociedad: S, legado: L, extras: X } = A;
  const { esc, boton, linea, panel, lista, vistas } = U;
  const act = U.acciones;
  const p = () => U.estado.personaje;
  const nombre = (x) => esc(L.nombreCompleto(x));
  const ficha = (s, x) => `${P.nombreRaza(x.razas)} · ${D.clases[x.clase].nombre} nivel ${x.nivel} · ${L.edad(s, x)} años`;

  act.tratar = (v) => {
    const [id, t] = v.split('|');
    const sube = L.tratar(U.estado, id, t);
    if (sube) U.respuesta = `La charla va bien. Afinidad +${sube}.`;
    return U.resolver(sube);
  };
  act.emparejar = (v) => U.resolver(L.emparejar(U.estado, v), 'Ahora sois pareja.');
  act.companero = (v) => U.resolver(L.reclutarCompanero(U.estado, v), 'Se une a tu camino.');
  act.despedir = (v) => U.resolver(L.despedir(U.estado, v), 'Os separáis.');

  const sinBoda = (per, x) => ((per.afinidad[x.id] || 0) < 80 ? 'Pide afinidad 80' : x.ciudad !== per.ciudad ? `Debéis estar en ${x.ciudad}` : x.realeza && per.estatus < L.ESTATUS_REAL ? 'Pide ser barón o más' : per.cobre < L.COSTO_BODA ? 'No te alcanza' : '');
  const sinHijo = (s, per, x) => (per.embarazo ? 'Ya esperáis uno' : x.ciudad !== per.ciudad ? `Debéis estar en ${x.ciudad}` : !per.casas[per.ciudad] ? `Necesitáis casa en ${per.ciudad}` : per.intentoHijo === s.mundo.dia ? 'Mañana' : '');
  vistas.familia = () => {
    const s = U.estado;
    const per = p();
    const x = per.pareja && L.persona(s, per.pareja);
    const estado = x ? `<p>${per.casado ? 'Matrimonio con' : 'Pareja'}: <strong>${nombre(x)}</strong>, en ${esc(x.ciudad)}. Afinidad ${per.afinidad[x.id] || 0}.</p>
      <div class="fila">${per.casado ? boton('hijo', '', 'Intentar tener descendencia', L.puedeTenerHijo(s), '', sinHijo(s, per, x)) : boton('boda', '', `Boda · ${P.dinero(L.COSTO_BODA)}`, !sinBoda(per, x), 'principal', sinBoda(per, x))}</div>
      ${!per.casado && x.ciudad === per.ciudad ? `<p class="tenue">${L.invitados(s).length ? `Vendrían: ${L.invitados(s).map((q) => esc(q.nombre)).join(', ')}. Cada invitado trae un regalo.` : 'Nadie más de aquí os tiene aprecio suficiente para venir.'}</p>` : ''}
      ${per.casado && per.boda ? `<p class="escena">${esc(per.boda)}</p>` : ''}
      ${per.embarazo ? `<p>Esperáis descendencia: faltan ${per.embarazo.dias} días.</p>` : ''}
      <p class="tenue">Para tener hijos: boda, una casa en la ciudad donde estáis y un intento al día.</p>`
      : '<p class="tenue">Sin pareja. Conoce gente en Vida → Gente.</p>';
    const companeros = per.companeros.map((c) => {
      const n = L.persona(s, c.id);
      return linea(nombre(n), `${ficha(s, n)} · lealtad ${Math.floor(c.lealtad)} · pelea contigo · sueldo ${n.padres.includes(per.personaId) || n.id === per.pareja ? 'ninguno' : P.dinero(L.sueldo(n))} al día`, boton('despedir', c.id, 'Despedir'));
    });
    const bestias = per.bestias.map((b) => linea(D.enemigos[b].nombre, b.startsWith('grifo') ? 'Montura: viajas más rápido y pelea contigo.' : 'Pelea contigo y mejora el botín.',
      per.bestia === b ? boton('bestia', '', 'Dejar descansar') : boton('bestia', b, 'Llevar contigo')));
    return `${panel('Tu pareja', estado)}${panel('Compañeros (máximo 2)', lista(companeros, 'Viajas sin compañía.'))}
      ${panel('Bestias domadas', lista(bestias, 'Ninguna. Cazadores e invocadores doman con más facilidad.'))}
      ${panel('Árbol familiar', U.arbol(s), true)}`;
  };
  act.boda = () => { const ok = L.casar(U.estado); return U.resolver(ok, ok ? `Os habéis casado. ${p().boda}` : ''); };
  act.hijo = () => {
    const r = L.buscarHijo(U.estado);
    return U.resolver(r === null ? null : r ? 'Esperáis descendencia.' : 'Esta vez no.');
  };
  act.bestia = (v) => U.resolver(X.elegirBestia(p(), v || null), 'Hecho.');

  vistas.casa = () => {
    const per = p();
    const nivel = per.casas[per.ciudad] || 0;
    const aqui = L.tieneCasaAqui(per);
    const cofre = Object.entries(per.cofre).map(([id, n]) => linea(`${D.objetos[id].nombre} ×${n}`, '', boton('sacar', id, 'Sacar', aqui)));
    const mochila = Object.entries(per.mochila).map(([id, n]) => linea(`${D.objetos[id].nombre} ×${n}`, '', boton('guardarCofre', id, 'Guardar', aqui, '', 'Necesitas una casa aquí')));
    return `${panel(`Casa en ${esc(per.ciudad)}`, `<p>${nivel ? `Nivel ${nivel} de 3. Aquí descansas gratis y recuperas todo.` : 'No tienes casa aquí.'} Cada nivel de tu mejor casa da experiencia y vida.</p>
      ${nivel < 3 ? boton('casa', '', `${nivel ? 'Ampliar' : 'Comprar'} · ${P.dinero(L.costoCasa(per))}`, per.estatus >= 1 && per.cobre >= L.costoCasa(per)) : ''}
      ${per.estatus < 1 ? '<p class="tenue">Necesitas ser Ciudadano (pídelo en la corte de una capital).</p>' : ''}
      <p class="tenue">Casas: ${Object.entries(per.casas).map(([c, n]) => `${esc(c)} (${n})`).join(', ') || 'ninguna'}.</p>`, true)}
      ${panel('Cofre', lista(cofre, 'Vacío.'))}${panel('Mochila', lista(mochila, 'Vacía.'))}`;
  };
  act.casa = () => U.resolver(L.comprarCasa(U.estado), 'Hecho.');
  act.sacar = (v) => U.resolver(L.cofre(U.estado, v, true), 'Recuperado.');
  act.guardarCofre = (v) => U.resolver(L.cofre(U.estado, v, false), 'Guardado.');

  // ───── Clanes ─────
  vistas.clan = () => {
    const s = U.estado;
    const per = p();
    const mio = S.clanDe(per);
    const propio = S.propio(s);
    let cuerpo = '';
    if (mio) {
      const grado = S.gradoClan(per);
      const sig = D.gradosClan[grado + 1];
      cuerpo += panel(`<span class="con-icono">${A.arte.escudo(A.arte.clanes[mio.id] || A.arte.de(mio.nombre), { tam: 44 })}${esc(mio.nombre)}</span>`, `<p>${mio.filosofia ? `«${mio.filosofia}»` : ''} Tu grado: <strong>${D.gradosClan[grado].nombre}</strong>${sig ? ` (${per.clan.puntos}/${sig.puntos} para ${sig.nombre})` : ''}.</p>
        ${mio.tecnica ? `<p>Técnica del clan: ${mio.tecnica.nombre} (${grado >= 1 ? 'aprendida' : 'al ser Miembro'}). Aliados en sus ciudades; rival: ${D.clanes.find((c) => c.id === mio.rival).nombre}.</p>` : ''}
        ${propio ? '' : boton('misionClan', '', 'Aceptar un encargo del clan', S.clanesAqui(s).some((c) => c.id === mio.id), 'principal')}`, true);
    }
    if (propio) {
      const aqui = per.ciudad === propio.sede;
      cuerpo += `${panel('Tu estandarte', `<p><span class="estandarte" style="background:${esc(propio.color)}"></span> Sede en ${esc(propio.sede)} · base nivel ${propio.base} · poder ${S.poder(propio)} · tesoro ${P.dinero(propio.tesoro)}</p>
        <div class="fila">${boton('reclutar', '', `Reclutar · ${P.dinero(S.costoRecluta(propio))}`, aqui && propio.miembros.length < S.cupo(propio) && per.cobre >= S.costoRecluta(propio))}
        ${propio.base < 3 ? boton('base', '', `Mejorar base · ${P.dinero(S.costoBase(propio))}`, per.cobre >= S.costoBase(propio)) : ''}
        ${boton('retirarClan', '', 'Retirar tesoro', aqui && propio.tesoro >= 1)}
        ${boton('conquistar', '', `Tomar ${esc(per.ciudad)}`, !propio.territorios.includes(per.ciudad) && propio.miembros.length >= 3, 'principal')}</div>
        <p>Territorios: ${propio.territorios.map(esc).join(', ') || 'ninguno'}. Defensa de esta ciudad: ${S.defensa(per.ciudad)}.</p>
        <p class="tenue">Tus reclutas producen oro cada día, incluso mientras viajas.</p>`)}
        ${panel(`Miembros ${propio.miembros.length} / ${S.cupo(propio)}`, lista(propio.miembros.map((m) => linea(esc(m.nombre), `${D.razas[m.raza].nombre} · ${m.oficio} · poder ${m.poder}`)), 'Nadie todavía.'))}`;
    }
    if (!mio) {
      cuerpo += panel(`Clanes en ${esc(per.ciudad)}`, `<p class="tenue">Unirse es para toda la vida del personaje. Pide 70 de reputación en el gremio.</p>${lista(S.clanesAqui(s).map((c) =>
        linea(`<span class="con-icono">${A.arte.escudo(A.arte.clanes[c.id] || A.arte.de(c.nombre), { tam: 34 })}${esc(c.nombre)}</span>`, c.npc ? `Fundado por ${esc(c.fundador)}. Lo dirige ${esc(c.lider)}.` : `«${c.filosofia}» · Técnica: ${c.tecnica.nombre}`, boton('unirse', c.id, 'Jurar lealtad', per.repGremio >= 70))), 'Ningún clan tiene sede aquí.')}`, true);
      cuerpo += panel('Fundar tu clan', `<p>Pide ser Notable y ${P.dinero(S.COSTO_CLAN)}. La sede será ${esc(per.ciudad)}.</p>
        <label>Nombre<input type="text" id="nombre-clan" maxlength="40"></label><label>Color del estandarte <input type="color" id="color-clan" value="#8f1d2c"></label>
        ${boton('fundarClan', '', 'Fundar', per.estatus >= 3 && per.cobre >= S.COSTO_CLAN, 'principal')}`, true);
    }
    return cuerpo;
  };
  act.unirse = async (v) => ((await U.confirmar('Jurar lealtad', 'La pertenencia a un clan dura toda la vida de este personaje.', 'Jurar')) ? U.resolver(S.unirse(U.estado, v), 'Bienvenido.') : undefined);
  act.misionClan = () => U.resolver(S.misionClan(U.estado));
  act.reclutar = () => {
    const m = S.reclutar(U.estado);
    return U.resolver(m ? `${m.nombre} se une a tu clan.` : null);
  };
  act.base = () => U.resolver(S.mejorarBase(U.estado), 'La base mejora.');
  act.retirarClan = () => U.resolver(S.retirar(U.estado) || null, 'Tesoro retirado.');
  act.conquistar = () => U.resolver(S.conquistar(U.estado));
  const campos = (a, b) => [document.getElementById(a).value, document.getElementById(b).value];
  act.fundarClan = () => U.resolver(S.fundar(U.estado, ...campos('nombre-clan', 'color-clan')), 'Tu estandarte ondea.');

  // ───── Corte y estatus ─────
  vistas.corte = () => {
    const s = U.estado;
    const per = p();
    const capital = D.capitales.includes(per.ciudad);
    const req = L.requisitos(s);
    const tierras = per.tierras.map((t, i) => linea(`Tierras junto a ${esc(t.ciudad)}`, `Mejora ${t.mejora} de 3 · rinden ${P.dinero(L.renta(per, t))} al día`,
      t.mejora < 3 ? boton('mejorarTierra', i, `Mejorar · ${P.dinero(8000 * (t.mejora + 1))}`, per.cobre >= 8000 * (t.mejora + 1)) : ''));
    return `${panel(`Eres ${D.estatus[per.estatus].nombre}`, `<p>${D.estatus[per.estatus].abre}</p>
      ${req ? `<h3>Siguiente: ${req.nombre}</h3><p class="datos">${req.abre}</p><ul class="requisitos">${req.lista.map(([t, ok]) => `<li class="${ok ? 'hay' : 'falta'}">${t}</li>`).join('')}</ul>
        ${boton('ascender', '', capital ? 'Pedir el título' : 'Se pide en una capital', capital && req.cumple, 'principal')}` : '<p>No hay título más alto que pedir.</p>'}`)}
    ${panel('La corte', `${lista([
      linea('Misión de la corona', 'Da favor real y fama. Pide ser Notable.', boton('corona', '', 'Aceptar', capital && per.estatus >= 3)),
      linea('Asistir a la corte', 'Una vez por semana: fama y quizá favor.', boton('asistir', '', 'Asistir', capital && per.estatus >= 3 && s.mundo.dia - per.corte >= 7)),
    ])}<p>Favor real: <strong>${per.favor}</strong></p>`)}
    ${panel('Tierras y ejército', `${lista(tierras, 'Sin tierras.')}<div class="fila">
      ${boton('tierra', '', `Comprar tierras aquí · ${P.dinero(L.costoTierra(per))}`, per.estatus >= 4 && per.cobre >= L.costoTierra(per) && !per.tierras.some((t) => t.ciudad === per.ciudad))}
      ${boton('soldados', '', `Reclutar 10 soldados · ${P.dinero(800)}`, per.estatus >= 5 && per.cobre >= 800)}</div>
      <p>Soldados: ${per.ejercito} (cuestan ${P.dinero(per.ejercito * 2)} al día). Tierras desde Hidalgo; ejército desde Señor.</p>`, true)}`;
  };
  act.ascender = () => U.resolver(L.ascender(U.estado), 'Tu nuevo título es oficial.');
  act.corona = () => U.resolver(L.misionCorona(U.estado));
  act.asistir = () => U.resolver(L.asistirCorte(U.estado));
  act.tierra = () => U.resolver(L.comprarTierra(U.estado), 'Las tierras son tuyas.');
  act.mejorarTierra = (v) => U.resolver(L.mejorarTierra(U.estado, Number(v)), 'Mejoradas.');
  act.soldados = () => U.resolver(L.reclutarSoldados(U.estado), 'Se alistan diez soldados.');

  // ───── Reino ─────
  vistas.reino = () => {
    const s = U.estado;
    const r = L.miReino(s);
    const otros = s.mundo.reinos.filter((x) => x !== r);
    const historia = otros.length ? panel('Otros reinos fundados', lista(otros.map((x) => linea(esc(x.nombre),
      x.caido ? 'Cayó.' : `Gobierna ${esc(x.monarca)} · ${x.territorios.length} ciudades · ejército ${x.ejercito}`))), true) : '';
    if (!r) {
      const req = L.requisitosReino(s);
      return `${panel('Fundar un reino', `<ul class="requisitos">${req.lista.map(([t, ok]) => `<li class="${ok ? 'hay' : 'falta'}">${t}</li>`).join('')}</ul>
        <p class="tenue">La capital será una ciudad donde tengas tierras, y debes estar en ella.</p>
        <label>Nombre del reino<input type="text" id="nombre-reino" maxlength="40"></label><label>Color del escudo <input type="color" id="color-reino" value="#c9a227"></label>
        ${boton('fundarReino', '', 'Coronarte', req.cumple, 'principal')}`, true)}${historia}`;
    }
    const impuestos = ['Ninguno', 'Moderados', 'Altos', 'Asfixiantes'];
    const leyes = { levas: ['Levas forzosas', 'Soldados más baratos; baja la lealtad.'], fiestas: ['Fiestas reales', 'Cuestan oro; sube la lealtad.'], fronteras: ['Fronteras abiertas', 'Más comercio, más riesgo.'] };
    return `${panel(`<span class="estandarte" style="background:${esc(r.color)}"></span> ${esc(r.nombre)}`, `<p>Capital ${esc(r.capital)} · Ciudades: ${r.territorios.map(esc).join(', ')}</p>
      <p>Tesoro ${P.dinero(r.tesoro)} · Ejército ${r.ejercito} · Lealtad ${Math.round(r.lealtad)} / 100</p>
      <div class="fila">${boton('reinoAccion', 'tropas|', 'Reclutar 10 tropas')}${boton('reinoAccion', 'aportar|', 'Aportar oro')}${boton('reinoAccion', 'retirar|', 'Retirar oro')}</div>`, true)}
    ${panel('Impuestos y leyes', `<div class="fila">${impuestos.map((t, i) => `<button type="button" class="chip${r.impuestos === i ? ' activa' : ''}" data-accion="reinoAccion" data-valor="impuestos|${i}">${t}</button>`).join('')}</div>
      ${lista(Object.entries(leyes).map(([id, [t, d]]) => linea(t, d, boton('reinoAccion', `ley|${id}`, r.leyes[id] ? 'Derogar' : 'Promulgar'))))}`)}
    ${panel('Diplomacia', lista(Object.entries(r.relaciones).map(([k, v]) => linea(k, `Relación ${v}${v >= 50 ? ' · alianza' : v < -20 ? ' · hostil' : ''}`,
      `${boton('reinoAccion', `embajada|${k}`, 'Embajada')}${boton('reinoAccion', `boda|${k}`, 'Boda', v >= 10)}${boton('reinoAccion', `guerra|${k}`, 'Atacar', r.ejercito >= 30)}`))))}${historia}`;
  };
  act.fundarReino = () => U.resolver(L.fundarReino(U.estado, ...campos('nombre-reino', 'color-reino')), 'Larga vida al rey.');
  act.reinoAccion = async (v) => {
    const [a, valor] = v.split('|');
    if (a === 'guerra' && !(await U.confirmar(`Guerra contra ${valor}`, 'Pelearás en persona y la muerte es real.', 'Atacar'))) return undefined;
    const r = L.accionReino(U.estado, a, valor);
    return U.resolver(r, 'Hecho.');
  };
})();
