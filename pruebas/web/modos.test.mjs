// Modos de mapa.html (decisión del autor, 28-nov-2026): «Mapa», para explorar (a todo el ancho y
// coloreado solo por el indicador de la barra), «Tu sueldo» (la columna lateral con el sueldo, las fichas
// de perfil y «¿te llega?») y el modo historia. Pruebas sin navegador:
//   - modos.js: qué modo abre cada dirección (también los enlaces ya compartidos y los de las casillas de
//     la portada, que tienen que cuadrar con su ayuda), qué entrada del menú se marca, qué se aparta al
//     pasar a «Mapa» y vuelve al volver a «Tu sueldo», y cuándo la dirección lleva #tu-sueldo;
//   - mapa.html, sitio.css y principal.js: dónde se dice el modo y cómo se cambia desde el menú.
// La comprobación en un navegador (los enlaces viejos, el menú, «Salir» de un recorrido) está en la nota
// de la sesión del 28-nov-2026; comprobar_web_navegador() abre los mismos enlaces y sigue en verde.
//   node --test pruebas/web/modos.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');
const M = await import(pathToFileURL(join(raiz, 'web', 'js', 'modos.js')).href);
const { leerEstado } = await import(pathToFileURL(join(raiz, 'web', 'js', 'estado.js')).href);

// Modo de un enlace a mapa.html («mapa.html?ficha=tartera#tu-sueldo»), como lo abre la página
function modoDeEnlace(enlace) {
  const [, consulta = '', fragmento = ''] = /^[^?#]*(\?[^#]*)?(#.*)?$/.exec(enlace);
  const sueldo = /^#(?:.*&)?sueldo=\d/.test(fragmento) ? { neto: 1 } : null;
  return M.modoDeDireccion({ estado: leerEstado(consulta), sueldo, hash: sueldo ? '' : fragmento });
}

test('modo de cada dirección: «Tu sueldo» con #tu-sueldo, un sueldo compartido o una clave del sueldo; si no, «Mapa»', () => {
  assert.equal(modoDeEnlace('mapa.html'), 'mapa');
  assert.equal(modoDeEnlace('mapa.html?mapa=alquiler_mes&anio=2024'), 'mapa');
  assert.equal(modoDeEnlace('mapa.html?comparar=municipio'), 'mapa');
  assert.equal(modoDeEnlace('mapa.html?territorio=municipio:28079&seccion=2807901001'), 'mapa');
  assert.equal(modoDeEnlace('mapa.html#tu-sueldo'), 'sueldo');
  assert.equal(modoDeEnlace('mapa.html?idioma=en#tu-sueldo'), 'sueldo');
  for (const ficha of ['llave', 'tartera', 'transistor', 'mochila', 'peon']) assert.equal(modoDeEnlace(`mapa.html?ficha=${ficha}`), 'sueldo', ficha);
  assert.equal(modoDeEnlace('mapa.html?superficie=70#tu-sueldo'), 'sueldo');
  assert.equal(modoDeEnlace('mapa.html?umbral=40'), 'sueldo');
  assert.equal(modoDeEnlace('mapa.html?regla=residual&ficha=tartera'), 'sueldo');
  assert.equal(modoDeEnlace('mapa.html#sueldo=1500&pagas=14'), 'sueldo');
  assert.equal(modoDeEnlace('mapa.html#sueldo=1500&desde=portada'), 'sueldo');   // «¿Te llega?» de la portada (L15)
  // El recorrido manda: modo historia también con un sueldo compartido o una ficha en el paso
  assert.equal(modoDeEnlace('mapa.html?historia=centro&paso=3#sueldo=1500'), 'historia');
  assert.equal(modoDeEnlace('mapa.html?historia=minimo&ficha=tartera'), 'historia');
  // Otro fragmento (el del enlace para saltar) no es el del sueldo
  assert.equal(modoDeEnlace('mapa.html#contenido'), 'mapa');
});

test('menú: la entrada del modo; «Mapa» en el menú de Explora y «Tu sueldo» en el de Juega', () => {
  assert.equal(M.entradaDelMenu('mapa'), 'nav.mapa');
  assert.equal(M.entradaDelMenu('sueldo'), 'nav.tu_sueldo');
  assert.equal(M.entradaDelMenu('historia'), 'nav.historias');
  assert.equal(M.entradaDelMenu(undefined), 'nav.mapa');
  // Desde el 2-dic-2026 (tres puertas); el mapa lleva los dos menús (pruebas/web/puertas.test.mjs)
  const menu = (pagina) => /<nav class="navegacion"[^>]*>([\s\S]*?)<\/nav>/.exec(leerTexto('web', pagina))[1];
  for (const pagina of ['mapa.html', 'sobrecarga.html', 'historico.html']) assert.match(menu(pagina), /data-i18n="nav\.mapa"/, pagina);
  for (const pagina of ['tablero.html', 'mapa.html']) {
    assert.match(menu(pagina), /href="(mapa\.html)?#tu-sueldo"[^>]*data-i18n="nav\.tu_sueldo"/, pagina);
  }
});

test('al pasar a «Mapa» se apartan las claves del sueldo, y al volver a «Tu sueldo» vuelven (salvo las que ya tengan valor)', () => {
  const estado = { mapa: 'sueldo_necesario', ficha: 'peon', superficie: 70, umbral: 40, gastos: 1, regla: 'residual', vista: '6/40/-3' };
  const apartadas = M.apartarSueldo(estado);
  assert.deepEqual(apartadas, { ficha: 'peon', superficie: 70, umbral: 40, gastos: 1, regla: 'residual' });
  assert.equal(M.tieneClavesSueldo(estado), false);
  assert.equal(estado.mapa, 'sueldo_necesario');
  assert.equal(estado.vista, '6/40/-3');
  estado.ficha = 'tartera';   // elegida entretanto: manda la nueva
  M.devolverSueldo(estado, apartadas);
  assert.equal(estado.ficha, 'tartera');
  assert.equal(estado.superficie, 70);
  assert.equal(estado.regla, 'residual');
  assert.deepEqual(M.CLAVES_SUELDO, ['ficha', 'superficie', 'umbral', 'gastos', 'regla', 'linea']);
});

test('dirección: #tu-sueldo en «Tu sueldo» sin claves del sueldo; fuera en «Mapa»; un sueldo compartido no se reescribe', () => {
  assert.equal(M.fragmentoDelModo('sueldo', {}, ''), '#tu-sueldo');
  assert.equal(M.fragmentoDelModo('sueldo', { ficha: 'peon' }, ''), null);   // el sueldo compartido ya se borró al leerlo
  assert.equal(M.fragmentoDelModo('sueldo', {}, '#tu-sueldo'), null);
  assert.equal(M.fragmentoDelModo('mapa', {}, '#tu-sueldo'), '');
  assert.equal(M.fragmentoDelModo('mapa', {}, ''), null);
  assert.equal(M.fragmentoDelModo('historia', {}, ''), null);
});

test('casillas de la portada: cada enlace al mapa abre el modo que dice su ayuda («Abre «Tu sueldo»…» o «Mapa de…»)', () => {
  const html = leerTexto('web', 'tablero.html');
  const casillas = [...html.matchAll(/<li class="casilla[^"]*" data-casilla="([a-z_]+)"([^>]*)><a href="([^"]+)"/g)];
  assert.ok(casillas.length >= 20, `casillas con enlace: ${casillas.length}`);
  let alMapa = 0;
  for (const [, id, atributos, href] of casillas) {
    if (!href.startsWith('mapa.html')) continue;
    alMapa += 1;
    const ayuda = /data-ayuda-es="([^"]*)"/.exec(atributos)?.[1] ?? '';
    // Sin ayuda (antes de que la pasada las escriba), solo se mira que el modo sea uno de los dos
    const esperado = !ayuda ? null : /^Abre «Tu sueldo»/.test(ayuda) ? 'sueldo' : 'mapa';
    const modo = modoDeEnlace(href.replace(/&amp;/g, '&'));
    if (esperado) assert.equal(modo, esperado, `${id}: ${href}`);
    else assert.ok(['mapa', 'sueldo'].includes(modo), id);
  }
  assert.ok(alMapa >= 10);
  // Las fichas de la portada abren «Tu sueldo» con su ficha
  for (const [, href] of html.matchAll(/class="ficha-enlace[^"]*" data-ficha="[a-z]+" href="([^"]+)"/g)) assert.equal(modoDeEnlace(href), 'sueldo', href);
});

test('mapa.html y sitio.css: el modo en <main data-modo>; en «Mapa», sin columna lateral; en el modo historia, sin la tarjeta del sueldo', () => {
  const html = leerTexto('web', 'mapa.html');
  assert.match(html, /<main (id="contenido" )?class="explorador"( tabindex="-1")? data-modo="mapa">/);
  assert.match(leerTexto('web', 'js', 'principal.js'), /explorador: document\.querySelector\('main\.explorador'\)/);
  assert.match(html, /<section id="tu-sueldo" class="tarjeta sueldo" aria-labelledby="sueldo-titulo" tabindex="-1">/);
  assert.match(html, /<link rel="modulepreload" href="js\/modos\.js">/);
  const css = leerTexto('web', 'estilo', 'sitio.css');
  assert.match(css, /\.explorador\[data-modo="mapa"\] \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  assert.match(css, /\.explorador\[data-modo="mapa"\] > \.lateral \{ display: none; \}/);
  assert.match(css, /\.explorador\[data-modo="historia"\] #tu-sueldo \{ display: none; \}/);
});

test('principal.js: el modo se pone al empezar, el menú lo cambia sin recargar y tocar el sueldo lleva a «Tu sueldo»', () => {
  const js = leerTexto('web', 'js', 'principal.js');
  const cuerpo = (nombre) => js.split(nombre)[1].split('\n}\n')[0];
  assert.match(cuerpo('async function iniciar('), /ponerModo\(modoDeDireccion\(\{ estado, sueldo, hash: location\.hash \}\)\);/);
  assert.match(cuerpo('function marcarMenu('), /const activa = entradaDelMenu\(modoPagina\);/);
  assert.doesNotMatch(cuerpo('function marcarMenu('), /'location'/);
  const modos = cuerpo('function prepararModos(');
  assert.match(modos, /a\[data-i18n="nav\.mapa"\][\s\S]*e\.preventDefault\(\);[\s\S]*ponerModo\('mapa'\)/);
  assert.match(modos, /addEventListener\('hashchange'[\s\S]*location\.hash === ANCLA_SUELDO[\s\S]*ponerModo\('sueldo', \{ enfocar: true \}\)/);
  assert.match(cuerpo('function ponerModo('), /apartarSueldo\(estado\)[\s\S]*devolverSueldo\(estado, sueldoApartado\.claves\)/);
  assert.match(cuerpo('function alCambiarSueldo('), /if \(modoPagina === 'mapa'\) ponerModo\('sueldo', \{ pintar: false \}\);/);
  // Salir de un recorrido: al modo que diga lo que queda (una ficha del paso o un sueldo escrito: «Tu sueldo»)
  assert.match(cuerpo('function salirHistoria('), /ponerModo\(modo \?\? modoDeDireccion\(\{ estado, sueldo \}\)\);/);
  // Compartir sin el sueldo, desde «Tu sueldo»: el enlace abre también «Tu sueldo»
  assert.match(cuerpo('function abrirCompartir('), /enlaceVista\(sinPeon\) \+ \(tieneClavesSueldo\(sinPeon\) \? '' : ANCLA_SUELDO\)/);
});

// Decisión del autor (29-nov-2026): «Mapa» abre con el alquiler mensual mediano; «Tu sueldo» (y los
// recorridos), con el sueldo necesario; una dirección con `mapa=` manda igual que antes.
test('mapa por defecto de cada modo: «Mapa», el alquiler mensual; «Tu sueldo» y las historias, el sueldo necesario', () => {
  assert.deepEqual(M.MAPAS_POR_DEFECTO, { mapa: 'alquiler_mes', sueldo: 'sueldo_necesario', historia: 'sueldo_necesario' });
  const mapas = { sueldo_necesario: {}, alquiler_mes: {}, renta_hogar: {} };
  assert.equal(M.mapaPorDefecto('mapa', mapas), 'alquiler_mes');
  assert.equal(M.mapaPorDefecto('sueldo', mapas), 'sueldo_necesario');
  assert.equal(M.mapaPorDefecto('historia', mapas), 'sueldo_necesario');
  assert.equal(M.mapaPorDefecto(undefined, mapas), 'alquiler_mes');
  assert.equal(M.mapaPorDefecto('mapa'), 'alquiler_mes');
  // Un manifiesto sin el alquiler mensual: el del sueldo y, sin él, el primero
  assert.equal(M.mapaPorDefecto('mapa', { sueldo_necesario: {}, renta_hogar: {} }), 'sueldo_necesario');
  assert.equal(M.mapaPorDefecto('sueldo', { renta_hogar: {}, gini: {} }), 'renta_hogar');
});

test('al cambiar de modo, un mapa que no eligió nadie pasa al del modo nuevo; uno elegido (dirección, barra o paso) se queda', () => {
  const mapas = { sueldo_necesario: {}, alquiler_mes: {}, renta_hogar: {} };
  assert.equal(M.mapaAlCambiarModo({ mapa: 'alquiler_mes', elegido: false, nuevo: 'sueldo', mapas }), 'sueldo_necesario');
  assert.equal(M.mapaAlCambiarModo({ mapa: 'sueldo_necesario', elegido: false, nuevo: 'mapa', mapas }), 'alquiler_mes');
  assert.equal(M.mapaAlCambiarModo({ mapa: undefined, elegido: false, nuevo: 'mapa', mapas }), 'alquiler_mes');
  assert.equal(M.mapaAlCambiarModo({ mapa: 'renta_hogar', elegido: true, nuevo: 'sueldo', mapas }), 'renta_hogar');
  assert.equal(M.mapaAlCambiarModo({ mapa: 'sueldo_necesario', elegido: true, nuevo: 'mapa', mapas }), 'sueldo_necesario');
  assert.equal(M.mapaAlCambiarModo({ mapa: 'alquiler_mes', elegido: true, nuevo: 'sueldo', mapas }), 'alquiler_mes');
  // Elegido pero ya no está en el manifiesto: el del modo
  assert.equal(M.mapaAlCambiarModo({ mapa: 'precio_escriturado_m2', elegido: true, nuevo: 'mapa', mapas }), 'alquiler_mes');
});

test('principal.js y portada.js: sin `mapa=`, el mapa del modo; la barra y la dirección lo fijan; el dado, con el de «Mapa»', () => {
  const js = leerTexto('web', 'js', 'principal.js');
  const cuerpo = (fuente, nombre) => fuente.split(nombre)[1].split('\n}\n')[0];
  assert.doesNotMatch(js, /MAPA_POR_DEFECTO/);
  assert.match(js, /let mapaElegido = Boolean\(estado\.mapa\);/);
  assert.match(cuerpo(js, 'async function iniciar('), /if \(!m\.mapas\[estado\.mapa\]\) \{\s*estado\.mapa = mapaPorDefecto\(modoPagina, m\.mapas\);\s*mapaElegido = false;/);
  assert.match(cuerpo(js, 'function ponerModo('), /if \(m && antes !== nuevo\) estado\.mapa = mapaAlCambiarModo\(\{ mapa: estado\.mapa, elegido: mapaElegido, nuevo, mapas: m\.mapas \}\);/);
  assert.match(cuerpo(js, 'function alCambiarVista('), /estado\.mapa = cambio\.mapa;\s*mapaElegido = true;/);
  assert.match(cuerpo(js, 'function ponerPaso('), /mapaPorDefecto\('historia', m\.mapas\)/);
  const portada = leerTexto('web', 'js', 'portada.js');
  assert.doesNotMatch(portada, /MAPA_POR_DEFECTO/);
  assert.match(portada, /mapa\.html\?mapa=\$\{s\.mapa \?\? MAPAS_POR_DEFECTO\.sueldo\}/);   // la carta del sueldo, con su mapa
});
