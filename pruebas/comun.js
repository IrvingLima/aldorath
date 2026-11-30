// Carga el motor en Node y crea personajes de referencia para las simulaciones.
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
[...html.matchAll(/src="(js\/(?:datos|motor)\/[^"]+)"/g)].forEach(([, f]) => require(path.join(__dirname, '..', f)));
const A = globalThis.A;
const { datos: D, personaje: P, combate: C } = A;

let semilla = 12345;
const rng = () => {
  semilla = (semilla * 48271) % 2147483647;
  return semilla / 2147483647;
};
// El motor usa Math.random en algunos sucesos: se fija para que las pruebas se repitan.
Math.random = rng;

const principal = { guerrero: 'fuerza', mago: 'inteligencia', picaro: 'agilidad', clerigo: 'inteligencia', cazador: 'agilidad', alquimista: 'inteligencia', monje: 'fuerza', invocador: 'inteligencia' };
function opciones(clase, raza = 'humano') {
  const puntos = { fuerza: 1, agilidad: 1, inteligencia: 1, resistencia: 3, carisma: 1, suerte: 1 };
  puntos[principal[clase]] = 3;
  return { nombre: 'Prueba', razas: [raza], clase, origen: 'cazadores', ciudad: 'Aldenmar', oficios: ['Herrero', 'Minero'], puntos };
}

// rango: [nivel, calidad de arma, grado de armadura, ramas]
const PLAN = {
  F: [1, 0, 0, 0], E: [3, 1, 1, 0], D: [6, 2, 1, 0], C: [11, 2, 2, 1], B: [16, 3, 3, 1], A: [24, 4, 4, 1], S: [32, 5, 5, 2], SS: [42, 6, 6, 2],
};
function referencia(clase, rango, { raza = 'humano', rama = 0, pociones = 2 } = {}) {
  const p = P.crear(opciones(clase, raza), 1);
  const [nivel, arma, grado, ramas] = PLAN[rango];
  while (p.nivel < nivel) P.ganarXP(p, P.xpParaSubir(p.nivel));
  while (p.puntosLibres) P.subirStat(p, p.puntosLibres % 2 ? 'resistencia' : principal[clase]);
  const id = `${D.clases[clase].arma}${arma}`;
  p.arma = { id, durabilidad: D.objetos[id].durabilidad };
  const pesada = ['guerrero', 'clerigo'].includes(clase);
  p.armadura = [
    'ropa', 'cuero', pesada ? 'malla' : 'cuero', pesada ? 'placas' : 'brigantina', pesada ? 'coraza_runica' : 'manto_runico',
    pesada ? 'coraza_dragon' : 'manto_dragon', pesada ? 'coraza_celestial' : 'manto_celestial',
  ][grado];
  p.ramas = [D.ramas[clase][rama].id, D.ramas[clase][(rama + 1) % 3].id].slice(0, ramas);
  if (rango === 'SS') p.maestria = p.ramas[0];
  p.mochila = { pocion: pociones };
  p.pv = P.pvMax(p);
  p.mana = P.manaMax(p);
  return p;
}

// Porcentaje de victorias de todas las clases contra un grupo.
function victorias(rango, enemigos, peligro, opts = {}, n = 100, aliados) {
  return Object.keys(D.clases).map((c) => {
    let v = 0;
    for (let i = 0; i < n; i += 1) {
      if (C.simular(referencia(c, rango, { ...opts, rama: i % 3 }), enemigos, rng, peligro, aliados).resultado === 'victoria') v += 1;
    }
    return Math.round((v / n) * 100);
  });
}
const media = (l) => Math.round(l.reduce((a, b) => a + b, 0) / l.length);

module.exports = { A, rng, opciones, referencia, victorias, media, PLAN };
