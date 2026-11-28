// Ayuda de las casillas de la portada (decisión del autor, 28-nov-2026): al pasar el ratón por una
// casilla o enfocar su enlace, una carta por fuera del tablero que dice a dónde lleva. Pruebas sin
// navegador de web/js/ayuda_casillas.js (dónde va: lado natural, preferencias, ancho de cada lado,
// esquinas y la vuelta cuando no cabe) y de cómo está montada en index.html, portada.css y portada.js.
// Medido en un navegador a 1280 × 800 (nota de la sesión): la fila de arriba no cabe encima (88 px
// sobre el tablero) y va a un lado, con el ancho que deja (263 px).
//   node --test pruebas/web/ayuda_casillas.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');
const A = await import(pathToFileURL(join(raiz, 'web', 'js', 'ayuda_casillas.js')).href);

const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
// Tablero de 720 px a 1280 × 800 (medido): 273, 98; casillas de 720/7 px
const TABLERO = rect(273, 98, 720, 720);
const lado = 720 / 7;
const casillaEn = (fila, columna) => rect(273 + columna * lado, 98 + fila * lado, lado, lado);
// Posición (1–24) → fila y columna de la rejilla de 7 × 7
function celda(p) {
  if (p <= 7) return [0, p - 1];
  if (p <= 12) return [p - 7, 6];
  if (p <= 19) return [6, 19 - p];
  return [25 - p, 0];
}
const casilla = (p) => casillaEn(...celda(p));
// Una ayuda que se estrecha con el ancho máximo: 288 × 100 o, más estrecha, más alta
const medir = (ancho) => ({ width: Math.min(288, ancho), height: ancho >= 288 ? 100 : 130 });

test('lado natural: la fila de arriba, encima; la columna derecha, a la derecha; la de abajo, debajo; la izquierda, a la izquierda', () => {
  for (const p of [1, 4, 7]) assert.equal(A.ladoNatural(p), 'arriba', p);
  for (const p of [8, 10, 12]) assert.equal(A.ladoNatural(p), 'derecha', p);
  for (const p of [13, 16, 19]) assert.equal(A.ladoNatural(p), 'abajo', p);
  for (const p of [20, 22, 24]) assert.equal(A.ladoNatural(p), 'izquierda', p);
  assert.deepEqual([1, 7, 13, 19].map(A.esEsquina), [true, true, true, true]);
  assert.equal(A.esEsquina(10), false);
});

test('preferencias: el natural, los dos de su costado (primero el más cercano) y el opuesto; nunca dentro del tablero', () => {
  assert.deepEqual(A.preferencias(2, casilla(2), TABLERO), ['arriba', 'izquierda', 'derecha', 'abajo']);
  assert.deepEqual(A.preferencias(6, casilla(6), TABLERO), ['arriba', 'derecha', 'izquierda', 'abajo']);
  assert.deepEqual(A.preferencias(9, casilla(9), TABLERO), ['derecha', 'arriba', 'abajo', 'izquierda']);
  assert.deepEqual(A.preferencias(11, casilla(11), TABLERO), ['derecha', 'abajo', 'arriba', 'izquierda']);
  assert.deepEqual(A.preferencias(14, casilla(14), TABLERO), ['abajo', 'derecha', 'izquierda', 'arriba']);
  assert.deepEqual(A.preferencias(23, casilla(23), TABLERO), ['izquierda', 'arriba', 'abajo', 'derecha']);
  for (let p = 1; p <= 24; p++) assert.deepEqual([...A.preferencias(p, casilla(p), TABLERO)].sort(), [...A.LADOS].sort(), p);
});

test('en cada lado, pegada al tablero por fuera; centrada con la casilla y, en las esquinas, alineada con su borde', () => {
  const ventana = { width: 1280, height: 2000 };
  const ayuda = { width: 200, height: 100 };
  const comun = { tablero: TABLERO, ayuda, ventana };
  const arriba = A.posicionEnLado('arriba', { ...comun, casilla: casilla(4), posicion: 4 });
  assert.equal(arriba.top, 98 - 10 - 100);
  assert.equal(arriba.left, Math.round(273 + 3.5 * lado - 100));
  const esquina = A.posicionEnLado('arriba', { ...comun, casilla: casilla(1), posicion: 1 });
  assert.equal(esquina.left, 273);   // con el borde de fuera de la esquina
  const esquina7 = A.posicionEnLado('arriba', { ...comun, casilla: casilla(7), posicion: 7 });
  assert.equal(esquina7.left, Math.round(273 + 720 - 200));
  const derecha = A.posicionEnLado('derecha', { ...comun, casilla: casilla(10), posicion: 10 });
  assert.equal(derecha.left, 273 + 720 + 10);
  const abajo = A.posicionEnLado('abajo', { ...comun, casilla: casilla(16), posicion: 16 });
  assert.equal(abajo.top, 98 + 720 + 10);
  const izquierda = A.posicionEnLado('izquierda', { ...comun, casilla: casilla(22), posicion: 22 });
  assert.equal(izquierda.left, 273 - 10 - 200);
  // A lo largo del lado, dentro de la ventana
  const pegada = A.posicionEnLado('arriba', { ...comun, ventana: { width: 400, height: 900 }, casilla: rect(0, 98, 50, 50), posicion: 3 });
  assert.equal(pegada.left, 8);
});

test('colocación a 1280 × 800: la fila de arriba no cabe encima y va al costado más cercano, con el ancho que deja; nunca sobre el tablero', () => {
  const ventana = { width: 1265, height: 800 };
  for (let p = 1; p <= 24; p++) {
    const c = A.colocarAyuda({ casilla: casilla(p), tablero: TABLERO, ventana, posicion: p, medir });
    const r = rect(c.left, c.top, medir(c.ancho).width, medir(c.ancho).height);
    const solapa = !(r.right <= TABLERO.left || r.left >= TABLERO.right || r.bottom <= TABLERO.top || r.top >= TABLERO.bottom);
    assert.equal(solapa, false, `casilla ${p}: ${c.lado}`);
  }
  const c4 = A.colocarAyuda({ casilla: casilla(4), tablero: TABLERO, ventana, posicion: 4, medir });
  assert.equal(c4.lado, 'izquierda');
  assert.equal(c4.ancho, 273 - 10 - 8);
  const c10 = A.colocarAyuda({ casilla: casilla(10), tablero: TABLERO, ventana, posicion: 10, medir });
  assert.equal(c10.lado, 'derecha');
  // Con sitio encima (la página bajada), la fila de arriba va encima, a todo su ancho
  const bajada = A.colocarAyuda({ casilla: casilla(4), tablero: { ...TABLERO, top: 300, bottom: 1020 }, ventana, posicion: 4, medir });
  assert.equal(bajada.lado, 'arriba');
  assert.equal(bajada.ancho, 288);
  assert.equal(A.anchoDisponible('derecha', TABLERO, ventana), Math.floor(1265 - 993 - 18));
});

test('familia de la banda, por las clases de la casilla', () => {
  assert.equal(A.familiaDe('casilla casilla-alquiler'), 'alquiler');
  assert.equal(A.familiaDe('casilla casilla-compra casilla-inactiva'), 'compra');
  assert.equal(A.familiaDe('casilla casilla-especial casilla-esquina casilla-inicio'), 'inicio');
  assert.equal(A.familiaDe('casilla casilla-especial casilla-esquina'), 'especial');
});

test('index.html, portada.css y portada.js: una sola ayuda con role="tooltip", oculta, fuera del tablero y descripción de los enlaces', () => {
  const html = leerTexto('web', 'index.html');
  assert.equal((html.match(/role="tooltip"/g) ?? []).length, 1);
  assert.match(html, /<div id="casilla-ayuda" class="carta casilla-ayuda" role="tooltip" hidden>\s*<div class="casilla-ayuda-banda" aria-hidden="true"><\/div>\s*<p class="carta-titulo cabecera-carta casilla-ayuda-titulo"><\/p>\s*<p id="casilla-ayuda-texto" class="carta-texto casilla-ayuda-texto"><\/p>\s*<\/div>/);
  // Fuera de la lista de casillas (que recorta lo que sobresale) y del bloque que escribe R
  assert.ok(html.indexOf('id="casilla-ayuda"') > html.indexOf('<!-- casillas:fin -->'));
  const css = leerTexto('web', 'estilo', 'portada.css');
  assert.match(css, /\.casilla-ayuda \{[^}]*position: absolute;/);
  for (const f of ['ingresos', 'alquiler', 'compra', 'barrio', 'especial', 'inicio']) assert.match(css, new RegExp(`\\.casilla-ayuda\\[data-familia="${f}"\\] \\{ --banda:`));
  assert.match(css, /\.casilla-ayuda-inactiva \.casilla-ayuda-banda \{ background: repeating-linear-gradient/);
  const js = leerTexto('web', 'js', 'portada.js');
  assert.match(js, /crearAyudaCasillas\(\{ tablero: document\.querySelector\('\.casillas'\), ayuda: \$\('casilla-ayuda'\)/);
  assert.match(js, /ayudaCasillas\?\.cerrar\(\);/);   // al cambiar de idioma
  const modulo = leerTexto('web', 'js', 'ayuda_casillas.js');
  assert.match(modulo, /a\.setAttribute\('aria-describedby', texto\.id\)/);
  assert.match(modulo, /if \(e\.key !== 'Escape' \|\| ayuda\.hidden\) return;/);
  assert.match(modulo, /\(max-width: 699px\)/);   // el corte del tablero en lista de portada.css
  assert.match(css, /@media \(max-width: 699px\)/);
});

test('casillas: cada una lleva su ayuda en los dos idiomas (la escribe R; sin la pasada, se salta)', (t) => {
  const html = leerTexto('web', 'index.html');
  const casillas = [...html.matchAll(/<li class="casilla[^"]*"[^>]*>/g)].map((m) => m[0]);
  assert.equal(casillas.length, 24);
  if (!casillas.some((c) => c.includes('data-ayuda-es'))) return t.skip('index.html sin ayudas (antes de la pasada)');
  for (const c of casillas) {
    assert.match(c, /data-ayuda-es="[^"]+"/, c.slice(0, 80));
    assert.match(c, /data-ayuda-en="[^"]+"/, c.slice(0, 80));
    assert.doesNotMatch(c, /\btitle="/, 'la ayuda sustituye al title');
  }
});
