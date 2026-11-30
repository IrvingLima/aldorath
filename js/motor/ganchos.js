// Puntos de extensión: cada sistema se engancha aquí sin tocar el núcleo.
(function () {
  const A = (globalThis.A = globalThis.A || {});
  A.ganchos = {
    completar: [], // (personaje) rellena campos nuevos
    mundo: [], // (estado) rellena campos nuevos del mundo
    bonos: [], // (personaje) devuelve una lista de bonos
    dia: [], // (estado, contexto) pasa un día
    nacer: [], // (estado)
    muerte: [], // (estado, personaje, causa)
    pelea: [], // (estado, informe de pelea)
    validar: [], // (estado) devuelve false si algo no cuadra
    habilidades: [], // (personaje) técnicas extra
  };
})();
