// Redirección de los enlaces ya compartidos (portada, docs/especificacion_portada.md, §1; tarea 67).
// Hasta la portada, la raíz del sitio era el mapa; después, mapa.html llevaba también «Tu sueldo» y los recorridos,
// que desde la tarea 67 (18-dic-2026) están en sueldo.html. Script clásico y síncrono en el <head>, antes de pintar:
//   - en la raíz (index.html): una dirección del juego (alguna clave del sueldo o un recorrido en la consulta, el
//     ancla #tu-sueldo o un sueldo compartido tras «#») va a sueldo.html; otra con alguna clave del estado de la
//     vista (js/estado.js, CLAVES) que no sea el idioma, a mapa.html. El idioma solo (`?idioma=en`) se queda en la
//     portada, que también lo usa;
//   - con data-pagina="mapa": solo las del juego, a sueldo.html. mapa.html lleva esa misma regla en línea, en su
//     <head>, para no pedir este fichero antes de pintar.
// Las pruebas (pruebas/web/portada.test.mjs y modos.test.mjs) comprueban que las listas coinciden con CLAVES y con
// CLAVES_JUEGO de js/modos.js, y que la copia en línea de mapa.html hace lo mismo.
(function (global) {
  var CLAVES_MAPA = ['mapa', 'anio', 'tipologia', 'ficha', 'superficie', 'umbral', 'gastos', 'regla', 'linea', 'ahorro', 'seccion', 'comparar', 'vista', 'territorio', 'escala', 'historia', 'paso'];
  var CLAVES_JUEGO = ['ficha', 'superficie', 'umbral', 'gastos', 'regla', 'linea', 'historia'];

  // Destino de una dirección: 'sueldo.html?…#…' si es del juego; en la raíz, 'mapa.html?…#…' si trae otra clave
  // de la vista; null si se queda donde está. `pagina`: «raiz» (por defecto) o «mapa».
  function destinoRedireccion(busqueda, fragmento, pagina) {
    var parametros = new URLSearchParams(busqueda || '');
    var hash = fragmento || '';
    var tiene = function (clave) { return parametros.has(clave); };
    var juego = CLAVES_JUEGO.some(tiene) || /^#(?:.*&)?sueldo=/.test(hash) || hash === '#tu-sueldo';
    if (juego) return 'sueldo.html' + (busqueda || '') + hash;
    if (pagina === 'mapa') return null;
    return CLAVES_MAPA.some(tiene) ? 'mapa.html' + (busqueda || '') + hash : null;
  }

  global.CLAVES_MAPA = CLAVES_MAPA;
  global.CLAVES_JUEGO = CLAVES_JUEGO;
  global.destinoRedireccion = destinoRedireccion;
  if (global.location && global.document) {
    var guion = global.document.currentScript;
    var pagina = (guion && guion.getAttribute('data-pagina')) || 'raiz';
    var destino = destinoRedireccion(global.location.search, global.location.hash, pagina);
    if (destino) global.location.replace(destino);
  }
})(typeof window !== 'undefined' ? window : globalThis);
