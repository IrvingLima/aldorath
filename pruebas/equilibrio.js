// Informe de equilibrio por rango y clase. Uso: node pruebas/equilibrio.js
const { A, victorias, media } = require('./comun.js');
const D = A.datos;
const clases = Object.keys(D.clases);

console.log('Misiones de los reinos, con equipo acorde al rango (% de victorias)');
const tabla = {};
for (const r of Object.keys(D.escalaRango)) {
  const t = D.misiones.filter((m) => m.ajuste && m.rango === r).map((m) => victorias(r, m.enemigos, m.peligro, {}, 60));
  tabla[r] = Object.fromEntries(clases.map((c, i) => [c, media(t.map((x) => x[i]))]));
}
console.table(tabla);

console.log('Pruebas de maestro (4 pociones)');
console.table(Object.fromEntries([['maestro1', 'C'], ['maestro2', 'A'], ['maestro3', 'SS']].map(([id, r]) => {
  const v = victorias(r, [id], 1, { pociones: 4 }, 90);
  return [id, Object.fromEntries(clases.map((c, i) => [c, v[i]]))];
})));

console.log('Jefes de mundo: rango SS, 4 pociones y tres aliados');
const f = D.fuerzaRango.A;
const aliados = ['a', 'b', 'c'].map((nombre) => ({ nombre, pv: Math.round(f.pv * 1.3), dano: f.dano.map((x) => x * 1.2), armadura: 24 }));
console.table(Object.fromEntries(D.jefesMundo.map((j) => {
  const v = victorias('SS', [j.id], 1, { pociones: 4 }, 90, aliados);
  return [j.nombre, Object.fromEntries(clases.map((c, i) => [c, v[i]]))];
})));
