// Ficha flotante (decisión del autor, 28-nov-2026): en escritorio, la ficha flota sobre el mapa, a la
// derecha, en vez de ir al pie de la columna lateral. Pruebas sin navegador:
//   - ficha_flotante.js: el hueco que tapan el panel y la leyenda, el relleno para encuadrar, cuánto se
//     aparta el mapa si lo pulsado cae debajo del panel, cuándo se pliega la leyenda, y el foco (va al
//     panel al elegir y vuelve a donde estaba al cerrar) y Escape, con un DOM de pega;
//   - mapa.html, sitio.css, ficha.js, mapa.js y principal.js: dónde va la ficha, cómo flota (y cómo no
//     flota en pantallas estrechas), que el título es el territorio y que todo lo que abre la ficha
//     (clic, Intro en el mapa, buscador, comparador) pasa por verFicha() y el cierre por cerrarFicha().
// La comprobación en un navegador de verdad (1280 × 800 y 375 × 812, en las dos lenguas) está en la nota
// de la sesión; comprobar_web_navegador() sigue leyendo la ficha por .ficha-codigo.
//   node --test pruebas/web/ficha_flotante.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');
const F = await import(pathToFileURL(join(raiz, 'web', 'js', 'ficha_flotante.js')).href);

// Rectángulos como los de getBoundingClientRect()
const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
// 1280 × 800 (medido el 28-nov-2026): mapa de 836 × 509; panel de 336 a 10 px del borde; leyenda abierta de 320 × 429
const MAPA = rect(34, 229, 836, 509);
const FICHA = rect(526, 237, 336, 493);
const LEYENDA = rect(44, 299, 320, 429);

test('hueco: el panel a la derecha y la leyenda abierta y alta a la izquierda; sin sitio, solo el panel', () => {
  assert.deepEqual(F.huecoSobreMapa(MAPA, FICHA, LEYENDA), { izquierda: 340, derecha: 354 });
  assert.deepEqual(F.huecoSobreMapa(MAPA, FICHA, null), { izquierda: 0, derecha: 354 });
  // Leyenda plegada (baja): no cuenta
  assert.deepEqual(F.huecoSobreMapa(MAPA, FICHA, rect(44, 680, 320, 48)), { izquierda: 0, derecha: 354 });
  // Un mapa estrecho (1024 px): entre la leyenda y el panel no quedan 60 px, solo cuenta el panel
  assert.deepEqual(F.huecoSobreMapa(rect(34, 351, 580, 355), rect(326, 359, 280, 339), rect(44, 393, 320, 303)), { izquierda: 0, derecha: 298 });
  assert.equal(F.huecoSobreMapa(rect(0, 0, 300, 300), rect(10, 0, 280, 300)), null);   // el panel lo tapa todo
  assert.equal(F.huecoSobreMapa(MAPA, { width: 0 }), null);
});

test('relleno para encuadrar: el hueco más el margen; si no cabe, se estrecha el margen, luego sin leyenda, luego el de siempre', () => {
  assert.deepEqual(F.rellenoConHueco(24, { izquierda: 340, derecha: 354 }, 836), { top: 24, bottom: 24, left: 364, right: 378 });
  // Con 48 no caben 60 px en medio (836 − 340 − 354 = 142): el margen de los lados baja a 41
  assert.deepEqual(F.rellenoConHueco(48, { izquierda: 340, derecha: 354 }, 836), { top: 48, bottom: 48, left: 381, right: 395 });
  // Muy estrecho: sin el hueco de la leyenda
  assert.deepEqual(F.rellenoConHueco(24, { izquierda: 300, derecha: 300 }, 640), { top: 24, bottom: 24, left: 24, right: 324 });
  assert.equal(F.rellenoConHueco(24, { izquierda: 0, derecha: 600 }, 640), 24);
  assert.equal(F.rellenoConHueco(24, null, 836), 24);
});

test('apartar: si lo pulsado cae donde se abre el panel, el mapa se corre hasta el centro de lo que se ve', () => {
  const hueco = { izquierda: 340, derecha: 354 };
  assert.equal(F.desplazamientoApartar({ x: 746, y: 200 }, hueco, 836), 746 - Math.round((340 + 482) / 2));
  assert.equal(F.desplazamientoApartar({ x: 400, y: 200 }, hueco, 836), 0);   // ya se ve
  assert.equal(F.desplazamientoApartar({ x: 746, y: 200 }, null, 836), 0);
  assert.equal(F.desplazamientoApartar(null, hueco, 836), 0);
});

test('leyenda: se pliega si entre ella y el panel no quedan 200 px o si tapa los controles del mapa', () => {
  assert.equal(F.LIBRE_MINIMO, 200);
  assert.equal(F.hayQuePlegarLeyenda(MAPA, FICHA, LEYENDA), true);                     // 1280: 162 px libres
  assert.equal(F.hayQuePlegarLeyenda(rect(34, 229, 996, 509), rect(626, 237, 380, 493), LEYENDA), false);   // 1440: 262 px
  const controles = rect(560, 231, 43, 72);
  assert.equal(F.hayQuePlegarLeyenda(rect(34, 229, 996, 509), rect(626, 237, 380, 493), rect(44, 200, 600, 500), controles), true);
  assert.equal(F.hayQuePlegarLeyenda(MAPA, FICHA, null), false);
});

test('foco del panel devuelto solo si estaba en el panel o en ninguna parte', () => {
  const cuerpo = { nombre: 'body' };
  const dentro = { nombre: 'cerrar' };
  const ficha = { contains: (x) => x === dentro };
  assert.equal(F.hayQueDevolverFoco(dentro, ficha, cuerpo), true);
  assert.equal(F.hayQueDevolverFoco(cuerpo, ficha, cuerpo), true);
  assert.equal(F.hayQueDevolverFoco(null, ficha, cuerpo), true);
  assert.equal(F.hayQueDevolverFoco({ nombre: 'buscador' }, ficha, cuerpo), false);
});

// DOM de pega: el panel, el mapa con su lienzo, el documento y la ventana (escritorio o móvil)
function escena({ ancho = 1280 } = {}) {
  const oyentes = { ficha: [], mapa: [] };
  let observador = null;
  const doc = { body: { nombre: 'body' }, activeElement: null };
  const lienzo = { nombre: 'canvas', isConnected: true, focus() { doc.activeElement = lienzo; } };
  const cerrar = { nombre: 'cerrar', clics: 0, click() { this.clics += 1; } };
  const ficha = {
    nombre: 'ficha', dataset: { estado: 'vacia' }, conCerrar: false,
    focus() { doc.activeElement = ficha; },
    contains: (x) => x === ficha || x === cerrar,
    querySelector: (s) => (s === '.ficha-cerrar' && ficha.conCerrar ? cerrar : null),
    addEventListener: (_, f) => oyentes.ficha.push(f),
  };
  const mapa = { querySelector: (s) => (s === 'canvas' ? lienzo : null), addEventListener: (_, f) => oyentes.mapa.push(f) };
  const ventana = {
    document: doc,
    matchMedia: (q) => ({ matches: ancho <= Number(/max-width: (\d+)px/.exec(q)?.[1] ?? 0) }),
    requestAnimationFrame: (f) => f(),
    MutationObserver: class { constructor(f) { observador = f; } observe() {} },
  };
  // Pinta la ficha con un estado (como ficha.js) y avisa al observador
  const pintar = (estado) => { ficha.dataset.estado = estado; ficha.conCerrar = estado === 'abierta'; observador?.(); };
  const tecla = (donde, key) => { const e = { key, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }; oyentes[donde].forEach((f) => f(e)); return e; };
  return { doc, lienzo, cerrar, ficha, mapa, ventana, pintar, tecla };
}

test('foco: al elegir, al panel en cuanto se pinta; al cerrar, de vuelta a donde estaba (o al mapa)', () => {
  const s = escena();
  let abiertos = 0;
  const f = F.crearFichaFlotante({ ficha: s.ficha, mapa: s.mapa, abierta: () => true, alAbrir: () => { abiertos += 1; }, ventana: s.ventana });
  assert.equal(f.flotante(), true);
  const buscador = { nombre: 'buscador', isConnected: true, focus() { s.doc.activeElement = buscador; } };
  s.doc.activeElement = buscador;
  f.enfocar();
  assert.equal(s.doc.activeElement, buscador, 'vacía: el panel no se ve y el foco espera');
  s.pintar('abierta');
  assert.equal(s.doc.activeElement, s.ficha, 'pintada: el foco, al panel');
  assert.equal(abiertos, 1, 'alAbrir, al pasar de vacía a abierta');
  s.pintar('abierta');
  assert.equal(abiertos, 1, 'un repintado no vuelve a abrir');
  // Cierre: el foco vuelve al buscador
  s.pintar('vacia');
  f.devolverFoco();
  assert.equal(s.doc.activeElement, buscador);
  // Sin sitio al que volver (o ya fuera del documento), al mapa
  s.doc.activeElement = s.lienzo;
  f.enfocar();
  s.pintar('abierta');
  s.lienzo.isConnected = false;
  s.doc.activeElement = s.cerrar;
  f.devolverFoco();
  assert.equal(s.doc.activeElement, s.lienzo);
  // Si el foco ya está en otra parte (quien visita se ha ido a otro control), no se toca
  s.doc.activeElement = buscador;
  f.devolverFoco();
  assert.equal(s.doc.activeElement, buscador);
});

test('Escape cierra la ficha con el foco en el panel o en el mapa; no sin ficha, ni en el móvil', () => {
  const s = escena();
  let hay = true;
  F.crearFichaFlotante({ ficha: s.ficha, mapa: s.mapa, abierta: () => hay, ventana: s.ventana });
  s.pintar('abierta');
  assert.equal(s.tecla('ficha', 'Escape').defaultPrevented, true);
  assert.equal(s.cerrar.clics, 1);
  s.tecla('mapa', 'Escape');
  assert.equal(s.cerrar.clics, 2);
  s.tecla('ficha', 'Enter');
  assert.equal(s.cerrar.clics, 2);
  hay = false;
  s.tecla('ficha', 'Escape');
  assert.equal(s.cerrar.clics, 2);
  // En el móvil la ficha no flota: ni Escape ni foco
  const m = escena({ ancho: 375 });
  const f = F.crearFichaFlotante({ ficha: m.ficha, mapa: m.mapa, ventana: m.ventana });
  assert.equal(f.flotante(), false);
  m.pintar('abierta');
  m.tecla('ficha', 'Escape');
  assert.equal(m.cerrar.clics, 0);
  f.enfocar();
  assert.notEqual(m.doc.activeElement, m.ficha);
});

// --- Maqueta y conexiones -------------------------------------------------------------------------

test('mapa.html y sueldo.html: la ficha va en la columna del mapa, tras él, con foco, nombre (su título) y estado', () => {
  for (const pagina of ['mapa.html', 'sueldo.html']) {   // tarea 67: las dos páginas del explorador
    const html = leerTexto('web', pagina);
    const columna = html.split('class="mapa-columna"')[1].split('</main>')[0].split('class="lateral"')[0];
    assert.match(columna, /<aside id="ficha" class="tarjeta ficha" tabindex="-1" aria-labelledby="ficha-titulo" data-estado="vacia"><\/aside>/, pagina);
    assert.ok(columna.indexOf('id="ficha"') > columna.indexOf('id="leyenda"'), pagina);
    if (html.includes('class="lateral"')) assert.doesNotMatch(html.split('class="lateral"')[1], /id="ficha"/, `${pagina}: ya no en la columna lateral`);
    assert.match(html, /<link rel="modulepreload" href="js\/ficha_flotante\.js">/, pagina);
  }
});

test('sitio.css: en escritorio flota a la derecha del mapa, con su desplazamiento, y aparta el zoom; en el móvil, una tarjeta más', () => {
  const css = leerTexto('web', 'estilo', 'sitio.css');
  const [escritorio, movil] = css.split('@media (max-width: 760px)');
  const regla = (texto, sel) => new RegExp(`(^|\\n)\\s*${sel.replace(/[.#[\]()>:"=*]/g, '\\$&')} \\{([^}]*)\\}`).exec(texto)?.[2] ?? '';
  const flota = regla(escritorio, '.mapa-columna > .ficha');
  for (const x of [/grid-area: 2 \/ 1;/, /justify-self: end;/, /align-self: start;/, /width: var\(--ancho-ficha\);/, /overflow-y: auto;/, /max-height: calc\(100% - var\(--margen-ficha\) - var\(--pie-controles\)\);/]) {
    assert.match(flota, x);
  }
  assert.match(regla(escritorio, '.mapa-columna'), /--ancho-ficha: clamp\(280px, 40%, 380px\);[\s\S]*display: grid;/);
  assert.match(regla(escritorio, '.mapa-columna > .mapa-marco'), /grid-area: 2 \/ 1;/);   // la misma celda
  assert.match(regla(escritorio, '.mapa-columna > .ficha[data-estado="vacia"]'), /visibility: hidden;/);
  assert.match(regla(escritorio, '.mapa-columna > .ficha > .ficha-cabecera'), /position: sticky; top: 0;/);
  assert.match(escritorio, /\.mapa-columna:has\(> \.ficha:not\(\[data-estado="vacia"\]\)\) \.maplibregl-ctrl-top-right \{\s*right: calc\(var\(--ancho-ficha\)/);
  // En pantallas estrechas no flota: en su sitio, a todo el ancho, y la vacía se ve
  assert.match(regla(movil, '.mapa-columna > .ficha'), /position: static; align-self: stretch; width: auto; max-height: none;/);
  assert.match(regla(movil, '.mapa-columna > .ficha[data-estado="vacia"]'), /visibility: visible;/);
});

test('ficha.js: el título es el territorio (con nivel y código), el tipo de ficha encima, y el estado del panel', () => {
  const js = leerTexto('web', 'js', 'ficha.js');
  assert.match(js, /titulo\.id = 'ficha-titulo';/);
  assert.match(js, /territorio \? 'ficha-titulo ficha-codigo' : 'ficha-titulo'/);
  assert.match(js, /cabecera\(t, alCerrar, \{ territorio: \{ texto: t\('interfaz\.ficha\.seccion', \{ codigo \}\) \} \}\)/);
  assert.match(js, /cabecera\(t, alCerrar, \{ tipo: t\('interfaz\.ficha\.titulo_territorio'\), territorio: \{ texto: propio\.nombre, nivel, codigo \} \}\)/);
  for (const estado of ["comparar ? 'aviso' : 'vacia'", "'abierta'", "'error'"]) assert.ok(js.includes(`marcarEstado(contenedor, ${estado})`), estado);
  // El botón de cierre, con nombre en las dos lenguas
  assert.match(js, /cerrar\.setAttribute\('aria-label', t\('interfaz\.ficha\.cerrar'\)\);/);
  for (const idioma of ['es', 'en']) assert.ok(JSON.parse(leerTexto('web', 'i18n', `${idioma}.json`)).interfaz.ficha.cerrar, idioma);
});

test('mapa.js y principal.js: lo pulsado llega con su punto; todo lo que abre la ficha pasa por verFicha() y el cierre por cerrarFicha()', () => {
  const mapa = leerTexto('web', 'js', 'mapa.js');
  assert.match(mapa, /alPulsar\(codigo, e\.point\)/);
  assert.match(mapa, /alPulsarTerritorio\?\.\(nivel, codigo, e\.point\)/);
  assert.match(mapa, /alPulsar\(String\(x\), centro\)/);   // Intro en el mapa
  assert.match(mapa, /padding: rellenoConHueco\(24, hueco\(\), contenedor\.clientWidth\)/);
  assert.match(mapa, /padding: rellenoConHueco\(48, hueco\(\), contenedor\.clientWidth\)/);
  const js = leerTexto('web', 'js', 'principal.js');
  assert.equal((js.match(/alCerrar: cerrarFicha\(/g) ?? []).length, 3);
  assert.doesNotMatch(js, /alCerrar: \(\) =>/);
  assert.match(js, /flotante = crearFichaFlotante\(\{ ficha: el\.ficha, mapa: el\.mapa, abierta: hayFicha, alAbrir: dejarSitioFicha, alCerrar: alCerrarFicha \}\)/);
  assert.match(js, /mapa\.ponerHueco\(huecoFicha\);/);
  const ver = js.split('function verFicha(')[1].split('\n}\n')[0];
  for (const x of [/mostrarFicha\(el\.ficha\);/, /flotante\?\.enfocar\(\);/, /dejarSitioFicha\(\);/, /mapa\.apartar\(punto\)/]) assert.match(ver, x);
  // Un paso de una historia (juego.js; tarea 67) y la carga de la página no mueven el foco: no llaman a verFicha()
  assert.doesNotMatch(leerTexto('web', 'js', 'juego.js').split('function irAPaso(')[1].split('\n}\n')[0], /verFicha|enfocar/);
  assert.doesNotMatch(js.split('export async function iniciar(')[1], /verFicha\(/);
});

// «Hogar del barrio» en el sitio publicado (v1.2.0; revisado el 29-nov-2026): a 1280 × 800 la ficha iba al pie de la
// columna lateral (y = 1.541 px, fuera de la vista) y lo que se veía al pulsar secciones era el resumen de «Tu
// sueldo», que es de toda España. La cifra de la ficha sí cambiaba. Desde ca92bf6 la ficha flota sobre el mapa
// también en «Tu sueldo», que es donde vive la llave; esta prueba fija las dos cosas.
test('«Hogar del barrio»: la cifra de la ficha es la de cada sección, y en «Tu sueldo» la ficha va sobre el mapa', async () => {
  const { calculoLlega } = await import(pathToFileURL(join(raiz, 'web', 'js', 'sueldo.js')).href);
  const perfiles = { llave: { ingreso: { serie: 'renta_hogar', divisor: 12 }, vivienda: { serie: 'alquiler_mes' } } };
  const calc = calculoLlega({ ficha: 'llave', perfiles });
  // Dos secciones del centro de Madrid con su alquiler y la renta media de sus hogares (inventadas, redondas)
  const valores = { a: { alquiler_mes: 1200, renta_hogar: 60000 }, b: { alquiler_mes: 1500, renta_hogar: 60000 } };
  const de = (s) => (serie) => valores[s][serie];
  const a = calc.calcular('a', de('a'));
  const b = calc.calcular('b', de('b'));
  assert.equal(a.ratio, 0.24);
  assert.equal(b.ratio, 0.3);
  assert.equal(calc.ingreso('a', de('a')), 5000);
  // La ficha no se aparta en «Tu sueldo»: ninguna regla del modo la mueve ni la esconde
  const css = leerTexto('web', 'estilo', 'sitio.css');
  assert.doesNotMatch(css, /data-modo="sueldo"\][^{]*(#ficha|\.ficha)/);
  assert.doesNotMatch(css, /data-modo="historia"\][^{]*(#ficha|\.ficha)\b/);
  const html = leerTexto('web', 'sueldo.html');   // tarea 67: «Tu sueldo», en sueldo.html
  assert.ok(html.indexOf('id="ficha"') < html.indexOf('class="lateral"'), 'la ficha, antes de la columna lateral (en la del mapa)');
});

// --- Leyenda compacta (decisión del autor, 29-nov-2026: compacta en lugar de plegarla cuando no cabe) ---

test('leyenda compacta: entera si cabe; si no, compacta si así cabe; y si tampoco, plegada', () => {
  // 1280 × 800 con la columna lateral: la entera (320 px) deja 162 px hasta el panel; la compacta (250 px), 232
  const compacta = rect(44, 577, 250, 151);
  assert.equal(F.formaLeyenda(MAPA, FICHA, LEYENDA, compacta), 'compacta');
  // 1440: la entera cabe
  assert.equal(F.formaLeyenda(rect(34, 229, 996, 509), rect(626, 237, 380, 493), LEYENDA, compacta), 'completa');
  // 1024 × 768: mapa de 580 px y panel de 280; ni la compacta deja 200 px
  const mapa1024 = rect(34, 229, 580, 355);
  const ficha1024 = rect(324, 237, 280, 265);
  assert.equal(F.formaLeyenda(mapa1024, ficha1024, rect(44, 200, 320, 380), rect(44, 420, 240, 160)), 'plegada');
  // Sin la compacta medida, como antes: plegada
  assert.equal(F.formaLeyenda(MAPA, FICHA, LEYENDA, null), 'plegada');
  // La compacta tampoco puede tapar los controles del mapa
  const controles = rect(250, 231, 43, 72);
  assert.equal(F.formaLeyenda(MAPA, FICHA, LEYENDA, rect(44, 200, 240, 500), controles), 'plegada');
});

test('leyenda compacta: al cerrar la ficha (vuelve a vacía), alCerrar(); al abrirla, alAbrir()', () => {
  const s = escena();
  let abiertos = 0;
  let cerrados = 0;
  F.crearFichaFlotante({ ficha: s.ficha, mapa: s.mapa, alAbrir: () => { abiertos += 1; }, alCerrar: () => { cerrados += 1; }, ventana: s.ventana });
  s.pintar('abierta');
  assert.deepEqual([abiertos, cerrados], [1, 0]);
  s.pintar('abierta');   // otra sección: ni abre ni cierra
  assert.deepEqual([abiertos, cerrados], [1, 0]);
  s.pintar('vacia');
  assert.deepEqual([abiertos, cerrados], [1, 1]);
  s.pintar('vacia');
  assert.equal(cerrados, 1);
});

test('leyenda compacta: el botón «Ver toda la leyenda», sus textos, el CSS (solo en escritorio) y dejarSitioFicha()', () => {
  const leyenda = leerTexto('web', 'js', 'leyenda.js');
  assert.match(leyenda, /crear\('button', 'leyenda-ampliar', t\('interfaz\.leyenda\.ampliar'\)\)/);
  for (const idioma of ['es', 'en']) {
    const d = JSON.parse(leerTexto('web', 'i18n', `${idioma}.json`));
    assert.ok(d.interfaz.leyenda.ampliar, idioma);
  }
  const css = leerTexto('web', 'estilo', 'sitio.css');
  assert.match(css, /\.leyenda-ampliar \{ display: none; \}/);
  const escritorio = css.split('@media (min-width: 761px) {').slice(1).find((b) => b.includes('.leyenda-compacta')) ?? '';
  assert.match(escritorio, /\.leyenda\.leyenda-compacta \{\s*width: 250px;/);
  // Lo que se calla en la compacta, y lo que no: la regla, los cortes, las claves, la unidad, el dato privado
  const oculto = /\.leyenda-compacta :is\(([^)]*)\) \{ display: none; \}/.exec(escritorio)?.[1] ?? '';
  for (const c of ['leyenda-familia', 'leyenda-juego', 'leyenda-anclaje', 'leyenda-escala', 'leyenda-fichas', 'leyenda-supuestos']) assert.match(oculto, new RegExp(`\\.${c}\\b`), c);
  for (const c of ['leyenda-regla', 'leyenda-cortes', 'leyenda-claves', 'leyenda-unidad', 'leyenda-etiqueta', 'leyenda-fuera', 'leyenda-relativa', 'leyenda-llega']) {
    assert.doesNotMatch(oculto, new RegExp(`\\.${c}\\b`), c);
  }
  assert.match(escritorio, /\.leyenda-compacta \.leyenda-ampliar \{\s*display: inline-block;/);
  const js = leerTexto('web', 'js', 'principal.js');
  const cuerpo = (nombre) => js.split(nombre)[1].split('\n}\n')[0];
  const dejar = cuerpo('function dejarSitioFicha(');
  assert.match(dejar, /if \(!flotante\?\.flotante\(\) \|\| !hayFicha\(\) \|\| leyendaEntera\) \{ ley\.classList\.remove\('leyenda-compacta'\); return; \}/);
  assert.match(dejar, /const forma = formaLeyenda\(rect\(el\.mapa\), rect\(el\.ficha\), completa, rect\(ley\), controles\);/);
  assert.match(dejar, /ley\.classList\.toggle\('leyenda-compacta', forma === 'compacta'\);\s*if \(forma === 'plegada'\) plegarLeyenda\(ley\);/);
  assert.match(cuerpo('function prepararLeyenda('), /closest\?\.\('\.leyenda-ampliar'\)[\s\S]*leyendaEntera = true;[\s\S]*addEventListener\('resize'/);
  assert.match(js, /const alCerrarFicha = \(\) => \{\s*leyendaEntera = false;\s*el\.leyenda\.classList\.remove\('leyenda-compacta'\);/);
  assert.doesNotMatch(js, /hayQuePlegarLeyenda/);
});

test('con la ficha abierta, el zoom, los avisos y la leyenda se apartan solo en escritorio (en el móvil la ficha va debajo)', () => {
  const css = leerTexto('web', 'estilo', 'sitio.css');
  // Bloques de @media (min-width: 761px) con sus llaves equilibradas
  const bloques = [];
  for (const m of css.matchAll(/@media \(min-width: 761px\) \{/g)) {
    let nivel = 1;
    let i = m.index + m[0].length;
    for (; i < css.length && nivel > 0; i++) nivel += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0;
    bloques.push(css.slice(m.index, i));
  }
  const escritorio = bloques.join('\n');
  for (const destino of ['.maplibregl-ctrl-top-right', '.aviso-escala', '.leyenda']) {
    const sel = `.mapa-columna:has(> .ficha:not([data-estado="vacia"])) ${destino} {`;
    assert.ok(escritorio.includes(sel), `${destino}: dentro del bloque de escritorio`);
    const fuera = css.split(sel).length - 1 - (escritorio.split(sel).length - 1);
    assert.equal(fuera, 0, `${destino}: no fuera del bloque de escritorio`);
  }
});

// --- Modo historia a 1280 px (decisión del autor, 29-nov-2026: el paso, desplazado a la izquierda) ---

test('modo historia: el centro del paso, en medio de lo que deja libre la ficha (y la leyenda alta)', () => {
  // 1280 × 800: mapa de 836 px y panel desde x = 526; el hueco de la derecha, 354 px; el centro, 177 px a la izquierda
  const hueco = F.huecoSobreMapa(MAPA, FICHA);
  assert.deepEqual(hueco, { izquierda: 0, derecha: 354 });
  assert.deepEqual(F.desplazamientoCentro(hueco), [-177, 0]);
  // Con la leyenda abierta y alta a la izquierda, en medio de las dos
  assert.deepEqual(F.desplazamientoCentro({ izquierda: 340, derecha: 354 }), [-7, 0]);
  // Sin ficha o en el móvil (sin hueco), la vista tal cual
  assert.deepEqual(F.desplazamientoCentro(null), [0, 0]);
});

test('modo historia: el paso se encuadra con el desplazamiento al abrir la página y al pasar de paso, con la leyenda ya en su forma', () => {
  const js = leerTexto('web', 'js', 'juego.js');   // tarea 67: los recorridos, en juego.js
  const cuerpo = (nombre) => js.split(nombre)[1].split('\n}\n')[0];
  const encuadrar = cuerpo('function encuadrarPaso(');
  assert.match(encuadrar, /api\.dejarSitioFicha\(\);[\s\S]*const camara = \{ \.\.\.textoAVista\(estado\.vista\), offset: desplazamientoCentro\(api\.huecoFicha\(\)\) \};/);
  assert.match(encuadrar, /if \(animar\) mapa\.mapa\.flyTo\(camara\);[\s\S]*else mapa\.mapa\.easeTo\(\{ \.\.\.camara, duration: 0 \}\);/);
  assert.doesNotMatch(encuadrar, /padding/, 'el offset no se queda en el mapa; el padding sí');
  assert.match(cuerpo('function irAPaso('), /api\.elegirTerritorio\(terr\?\.nivel, terr\?\.codigo, \{ pintar: false \}\);\s*encuadrarPaso\(\);/);
  assert.doesNotMatch(cuerpo('function irAPaso('), /flyTo\(/);
  assert.match(js.split('antesDePintar() {')[1].split('\n  },\n')[0], /if \(historiaActiva\) \{\s*mostrarHistoria\(api\.el\.barra\);\s*encuadrarPaso\(\{ animar: false \}\);/);
});
