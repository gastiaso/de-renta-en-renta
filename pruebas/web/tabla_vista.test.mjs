// «Ver como tabla» (decisión del autor, 29-nov-2026; revisión de accesibilidad del 28-nov, «Por decidir», a): la
// alternativa en texto al mapa. Pruebas sin navegador:
//   - tabla_vista.js: qué territorios entran (los de la vista en los municipios y las secciones), el estado de cada
//     fila, el orden (sin valor al final, el texto con el orden del idioma), lo que se anuncia y aria-sort;
//   - mapa.html, index.html, sitio.css, los dos diccionarios y principal.js: el botón, el diálogo, sus textos y cómo
//     se arman las filas.
// La comprobación en un navegador (1280, 1920 y 375 px, castellano e inglés, teclado) está en la nota de la sesión.
//   node --test pruebas/web/tabla_vista.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');
const T = await import(pathToFileURL(join(raiz, 'web', 'js', 'tabla_vista.js')).href);

test('qué territorios entran: comunidades y provincias, todas; municipios y secciones, los de los municipios a la vista', () => {
  const limites = [-3.9, 40.3, -3.5, 40.6];   // oeste, sur, este, norte: Madrid
  const cajas = {
    28079: [-3.89, 40.31, -3.52, 40.64],   // Madrid: dentro
    28065: [-3.86, 40.25, -3.75, 40.33],   // Getafe: toca por el sur
    '08019': [2.05, 41.32, 2.23, 41.47],   // Barcelona: fuera
  };
  assert.equal(T.cajaToca(cajas[28079], limites), true);
  assert.equal(T.cajaToca(cajas[28065], limites), true);
  assert.equal(T.cajaToca(cajas['08019'], limites), false);
  assert.equal(T.cajaToca(undefined, limites), false);
  assert.deepEqual(T.codigosEnVista('municipio', ['28079', '08019', '28065', '99999'], { limites, cajas }), [0, 2]);
  assert.deepEqual(T.codigosEnVista('sc', ['2807901001', '0801901001', '2806501001', '2807921033'], { limites, cajas }), [0, 2, 3]);
  // Comunidades y provincias: todas, aunque haya límites
  assert.deepEqual(T.codigosEnVista('provincia', ['28', '08', '46'], { limites, cajas }), [0, 1, 2]);
  assert.deepEqual(T.codigosEnVista('ccaa', ['13', '09'], { limites, cajas }), [0, 1]);
  // Sin cajas o sin límites (no cargaron), todas
  assert.deepEqual(T.codigosEnVista('municipio', ['28079', '08019'], { limites, cajas: null }), [0, 1]);
  assert.deepEqual(T.codigosEnVista('sc', ['2807901001'], {}), [0]);
});

test('estado de cada fila, como el gris del mapa: secreto, sin dato, estimado o dato', () => {
  assert.equal(T.estadoDeFila(['dato']), 'dato');
  assert.equal(T.estadoDeFila(['dato', 'estimado']), 'estimado');
  assert.equal(T.estadoDeFila(['estimado', 'ausente']), 'ausente');   // a la llave le falta la renta
  assert.equal(T.estadoDeFila(['ausente', 'secreto']), 'secreto');
  assert.equal(T.estadoDeFila([]), 'ausente');
});

test('orden: por número (sin valor, al final), por texto con el orden del idioma, a igualdad por el código', () => {
  const fila = (codigo, nombre, cifra) => ({ codigo, celdas: { territorio: { texto: nombre }, valor: { orden: cifra, texto: String(cifra) } } });
  const filas = [fila('3', 'Ávila', 500), fila('1', 'Zamora', null), fila('2', 'Alicante', 800), fila('4', 'Almería', 500), fila('10', 'Madrid, distrito 10', 900), fila('9', 'Madrid, distrito 9', 700)];
  const codigos = (xs) => xs.map((f) => f.codigo);
  assert.deepEqual(codigos(T.ordenarFilas(filas, { columna: 'valor', tipo: 'numero', sentido: 'desc' })), ['10', '2', '9', '3', '4', '1']);
  assert.deepEqual(codigos(T.ordenarFilas(filas, { columna: 'valor', tipo: 'numero', sentido: 'asc' })), ['3', '4', '9', '2', '10', '1']);
  // Texto: la tilde no manda («Ávila» tras «Almería»), y «distrito 9» antes que «distrito 10»
  assert.deepEqual(codigos(T.ordenarFilas(filas, { columna: 'territorio', tipo: 'texto', sentido: 'asc' })), ['2', '4', '3', '9', '10', '1']);
  assert.deepEqual(codigos(T.ordenarFilas(filas, { columna: 'territorio', tipo: 'texto', sentido: 'desc', idioma: 'en' })), ['1', '10', '9', '3', '4', '2']);
  assert.notEqual(T.ordenarFilas(filas, { columna: 'valor', tipo: 'numero' }), filas, 'no cambia la lista de entrada');
  assert.equal(filas[0].codigo, '3');
});

test('al pulsar una cabecera: la misma invierte; otra empieza por lo más alto (números) o por la A (texto); aria-sort y lo que se anuncia', () => {
  const orden = { columna: 'valor', tipo: 'numero', sentido: 'desc' };
  assert.deepEqual(T.siguienteOrden(orden, 'valor', 'numero'), { columna: 'valor', tipo: 'numero', sentido: 'asc' });
  assert.deepEqual(T.siguienteOrden(orden, 'territorio', 'texto'), { columna: 'territorio', tipo: 'texto', sentido: 'asc' });
  assert.deepEqual(T.siguienteOrden({ columna: 'territorio', tipo: 'texto', sentido: 'asc' }, 'quedan', 'numero'), { columna: 'quedan', tipo: 'numero', sentido: 'desc' });
  assert.equal(T.ariaSort('valor', orden), 'descending');
  assert.equal(T.ariaSort('valor', { ...orden, sentido: 'asc' }), 'ascending');
  assert.equal(T.ariaSort('codigo', orden), 'none');
  assert.equal(T.claveSentido(orden), 'de_mayor');
  assert.equal(T.claveSentido({ tipo: 'numero', sentido: 'asc' }), 'de_menor');
  assert.equal(T.claveSentido({ tipo: 'texto', sentido: 'asc' }), 'a_z');
  assert.equal(T.claveSentido({ tipo: 'texto', sentido: 'desc' }), 'z_a');
  assert.equal(T.LIMITE_FILAS, 5000);
});

test('textos: los mismos en castellano y en inglés, con sus marcas', () => {
  const es = JSON.parse(leerTexto('web', 'i18n', 'es.json')).interfaz.tabla;
  const en = JSON.parse(leerTexto('web', 'i18n', 'en.json')).interfaz.tabla;
  const claves = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? claves(v, `${p}${k}.`) : [`${p}${k}`])).sort();
  assert.deepEqual(claves(es), claves(en));
  const marcas = (x) => [...String(x).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  const valor = (o, c) => c.split('.').reduce((x, k) => x[k], o);
  for (const c of claves(es)) assert.equal(marcas(valor(es, c)), marcas(valor(en, c)), c);
  for (const nivel of ['ccaa', 'provincia', 'municipio', 'sc']) assert.ok(es.niveles[nivel] && es.niveles_uno[nivel] && en.niveles[nivel], nivel);
  for (const c of ['de_mayor', 'de_menor', 'a_z', 'z_a']) assert.ok(es[c] && en[c], c);
});

test('mapa.html: el botón en la barra de la vista y el diálogo, con nombre, descripción, región desplazable y región viva', () => {
  const html = leerTexto('web', 'mapa.html');
  const barra = html.split('id="barra-vista"')[1].split('</div>\n\n')[0];
  assert.match(barra, /<button id="vista-tabla" type="button" class="boton barra-tabla" aria-haspopup="dialog" data-i18n="interfaz\.tabla\.boton">Ver como tabla<\/button>/);
  assert.match(html, /<dialog id="tabla-vista" class="dialogo dialogo-tabla" aria-labelledby="tabla-vista-titulo" aria-describedby="tabla-vista-resumen">/);
  assert.match(html, /<div id="tabla-vista-marco" class="tabla-vista-marco" tabindex="0" role="region" aria-labelledby="tabla-vista-titulo"><\/div>/);
  assert.match(html, /<p id="tabla-vista-estado" class="oculto" aria-live="polite"><\/p>/);
  assert.match(html, /<button id="tabla-vista-cerrar" type="button" class="boton" data-i18n="interfaz\.compartir\.cerrar">Cerrar<\/button>/);
  // Tarea 67: el módulo se pide al pulsar (atlas.js, import()), sin modulepreload; el tablero lo deja en la caché
  assert.doesNotMatch(html, /<link rel="modulepreload" href="js\/tabla_vista\.js">/);
  assert.match(leerTexto('web', 'tablero.html'), /<link rel="prefetch" href="js\/tabla_vista\.js">/);
  // Solo en el atlas: sueldo.html no lleva ni el botón ni el diálogo
  assert.doesNotMatch(leerTexto('web', 'sueldo.html'), /id="vista-tabla"|id="tabla-vista"/);
  const css = leerTexto('web', 'estilo', 'sitio.css');
  assert.match(css, /\.tabla-vista-tabla thead th \{ position: sticky; top: 0;/);
  assert.match(css, /\.tabla-vista-marco \{[^}]*overflow: auto;/);
  assert.match(css, /\.tabla-vista-ordenar:focus-visible \{ outline:/);
});

test('tabla_vista.js: la cabecera de fila es el territorio, cada cabecera un botón con aria-sort, y el foco vuelve al botón al cerrar', () => {
  const js = leerTexto('web', 'js', 'tabla_vista.js');
  assert.match(js, /th\.scope = 'col';\s*th\.setAttribute\('aria-sort', ariaSort\(c\.id, orden\)\);/);
  assert.match(js, /const boton = crear\(doc, 'button', 'tabla-vista-ordenar', c\.titulo\);\s*boton\.type = 'button';/);
  assert.match(js, /crear\(doc, k === 0 \? 'th' : 'td'/);
  assert.match(js, /if \(k === 0\) celda\.scope = 'row';/);
  assert.match(js, /flecha\.setAttribute\('aria-hidden', 'true'\);/);
  assert.match(js, /dialogo\.addEventListener\('close', \(\) => origen\?\.focus\?\.\(\)\);/);
  assert.match(js, /estado\.textContent = t\('interfaz\.tabla\.ordenada'/);
});

test('principal.js: el nivel del CSV, las series y periodos de la vista, la cifra que da color y, en «¿te llega?», la proporción y lo que queda', () => {
  const js = leerTexto('web', 'js', 'principal.js');
  const cuerpo = (nombre) => js.split(nombre)[1].split('\n}\n')[0];
  const datos = cuerpo('async function datosTabla(');
  assert.match(datos, /const nivel = nivelParaExportar\(mapa\.nivelVisible\(\), nivelesDe\(serie\)\);/);
  assert.match(datos, /codigosEnVista\(nivel, codigos, \{ limites: \[b\.getWest\(\), b\.getSouth\(\), b\.getEast\(\), b\.getNorth\(\)\], cajas \}\)/);
  assert.match(datos, /const series = llega \? v\.calculo\.series : \[serie\];/);
  assert.match(datos, /periodoPara\(m\.indicadores\[s\], v\.referencia\)/);
  assert.match(datos, /formula\.calcular\(base, supuestosDe\(v, codigo, nivel\)\)/);
  assert.match(datos, /calculoLlega\(\{ ficha: estado\.ficha, perfiles: v\.perfiles, sueldo, superficie: v\.superficie, serie: serieTipo, nivel, gastos: v\.gastos \}\)/);
  assert.match(datos, /const queda = r \? r\.ingreso - r\.alquiler - \(r\.otros \?\? 0\) : null;/);
  assert.match(datos, /const etiqueta = etiquetaVista\(v\);/);   // dato privado o licencia propia, en la cabecera
  // Tarea 67: el diálogo, en atlas.js, con el módulo pedido al pulsar el botón
  const atlas = leerTexto('web', 'js', 'atlas.js');
  const abrir = atlas.split('async function abrirTabla(')[1].split('\n}\n')[0];
  assert.match(abrir, /const modulo = await import\('\.\/tabla_vista\.js'\);/);
  assert.match(abrir, /tabla \?\?= modulo\.crearTablaVista\(\{ dialogo: document\.getElementById\('tabla-vista'\), origen: boton \}\);/);
  assert.match(abrir, /tabla\.abrir\(\{ t: api\.t, \.\.\.\(await api\.datosTabla\(modulo\.codigosEnVista\)\) \}\);/);
  assert.match(atlas, /boton\?\.addEventListener\('click', \(\) => abrirTabla\(api, boton\)\);/);
  assert.doesNotMatch(abrir, /disabled/, 'el botón conserva el foco');
  assert.match(js, /datosTabla: \(codigosEnVista\) => datosTabla\(vista\(\), codigosEnVista\),/);
});

// Segunda tanda (29-nov-2026): el autor decide que «Ver como tabla» salga también con «Tu ficha» (el sueldo escrito por
// quien visita): la tabla no sale de la página (no es una descarga), así que no lleva el aviso de la imagen ni quita la
// cifra como el CSV. Desde la tarea 67 (18-dic-2026), el botón solo está en mapa.html, sin «Tu ficha»; el núcleo sigue
// sabiendo armar la tabla de «¿te llega?» (datosTabla()), y esta prueba lo fija por si vuelve a sueldo.html.
test('«Tu ficha»: el núcleo arma la tabla también con el sueldo escrito, sin aviso ni recorte (no es una descarga)', () => {
  const js = leerTexto('web', 'js', 'principal.js');
  const cuerpo = (nombre) => js.split(nombre)[1].split('\n}\n')[0];
  const abrir = leerTexto('web', 'js', 'atlas.js').split('async function abrirTabla(')[1].split('\n}\n')[0];
  const datos = cuerpo('async function datosTabla(');
  // Ni el botón ni la tabla miran la ficha: con «Tu ficha», como con las demás
  assert.doesNotMatch(abrir, /peon|avisoImagen|ingresoPeon/);
  assert.doesNotMatch(datos, /'peon'|avisoImagen|exportar\.ingreso_peon/);
  // Lo que queda al mes y la proporción, con el sueldo escrito (calculoLlega recibe `sueldo`), y el resumen dice el
  // ingreso como la leyenda (textosLlega)
  assert.match(datos, /calculoLlega\(\{ ficha: estado\.ficha, perfiles: v\.perfiles, sueldo,/);
  assert.match(datos, /if \(llega\) notas\.push\(t\(v\.gastos \? 'interfaz\.leyenda\.llega_sub_gastos' : 'interfaz\.leyenda\.llega_sub', textosLlega\(v\)\)\);/);
  // La imagen, en cambio, sí avisa con «Tu ficha» antes de descargarse (pregunta abierta 23)
  assert.match(cuerpo('async function exportar('), /formato === 'png' && vista\(\)\.modo === 'llega' && estado\.ficha === 'peon'/);
  // El botón está en todos los modos: ninguna regla de sitio.css lo esconde
  assert.doesNotMatch(leerTexto('web', 'estilo', 'sitio.css'), /(barra-tabla|#vista-tabla)[^{]*\{[^}]*display:\s*none/);
});
