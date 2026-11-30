// Busca el multiplicador de dificultad de cada rango. Uso: node pruebas/calibrar.js
// Objetivo: un personaje bien equipado para su rango gana en torno al 96 % de las misiones.
const { A, victorias, media } = require('./comun.js');
const D = A.datos;
const resultado = {};
for (const rango of ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS']) {
  const misiones = D.misiones.filter((m) => m.ajuste && m.rango === rango);
  let bajo = 0.25;
  let alto = 3;
  for (let vuelta = 0; vuelta < 9; vuelta += 1) {
    const k = (bajo + alto) / 2;
    const tasas = misiones.map((m) => {
      const g = D.escalaGrupo[m.ajuste];
      return media(victorias(rango, m.enemigos, { pv: g.pv * k, dano: g.dano * k }, {}, 24));
    });
    if (media(tasas) > 96) bajo = k;
    else alto = k;
  }
  resultado[rango] = Math.round(bajo * 100) / 100;
  console.log(rango, resultado[rango]);
}
console.log(JSON.stringify(resultado));
