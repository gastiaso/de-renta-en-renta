// Páginas y modos del explorador (decisión del autor, 28-nov-2026; tarea 67, decisiones del 18-dic-2026): mapa.html
// (atlas.js) es «Mapa», para explorar (a todo el ancho y coloreado solo por el indicador de la barra); sueldo.html
// (juego.js) es «Tu sueldo» (la columna lateral con el sueldo, las fichas de perfil y «¿te llega?») y el modo
// historia. Las dos comparten el núcleo, principal.js. Pruebas sin navegador:
//   - modos.js: qué página y qué modo abre cada dirección (también los enlaces ya compartidos y los de las casillas
//     de la portada, que tienen que cuadrar con su ayuda), qué entrada del menú se marca, el enlace a la otra página
//     con la vista y el sueldo en la pestaña;
//   - redireccion.js: la misma idea de «lo del juego» que modos.js;
//   - mapa.html, sueldo.html, sitio.css, principal.js, atlas.js y juego.js: dónde se dice el modo y cómo se pasa de
//     una página a la otra.
// La comprobación en un navegador (los enlaces viejos, la puerta «Explora» y la vuelta con el sueldo, «Salir» de un
// recorrido) está en comprobar_web_navegador() (navegador_redireccion, navegador_pestana y navegador_historias).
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
await import(pathToFileURL(join(raiz, 'web', 'js', 'redireccion.js')).href);   // globalThis.destinoRedireccion
const { destinoRedireccion, CLAVES_JUEGO } = globalThis;

// Partes de un enlace («mapa.html?ficha=tartera#tu-sueldo»)
function partes(enlace) {
  const [, pagina, consulta = '', fragmento = ''] = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(enlace);
  return { pagina, consulta, fragmento };
}
// ¿Lleva el enlace a lo del juego? (modos.js, con el estado ya leído)
const delJuego = (enlace) => {
  const { consulta, fragmento } = partes(enlace);
  return M.esDelJuego({ estado: leerEstado(consulta), hash: fragmento });
};
// Página y modo con que se abre un enlace a mapa.html o a sueldo.html, tras la redirección de mapa.html
function abre(enlace) {
  const { pagina, consulta, fragmento } = partes(enlace);
  const destino = pagina === 'mapa.html' ? destinoRedireccion(consulta, fragmento, 'mapa') : null;
  const final = partes(destino ?? enlace);
  const juego = final.pagina === 'sueldo.html';
  return { pagina: final.pagina, modo: M.modoDeDireccion({ pagina: juego ? 'juego' : 'atlas', estado: leerEstado(final.consulta) }) };
}

test('lo del juego: claves del sueldo, un recorrido, #tu-sueldo o un sueldo tras «#»; modos.js y redireccion.js dicen lo mismo', () => {
  assert.deepEqual(M.CLAVES_SUELDO, ['ficha', 'superficie', 'umbral', 'gastos', 'regla', 'linea']);
  assert.deepEqual([...CLAVES_JUEGO], M.CLAVES_JUEGO);
  const atlas = ['mapa.html', 'mapa.html?mapa=alquiler_mes&anio=2024', 'mapa.html?comparar=municipio', 'mapa.html?ahorro=30',
    'mapa.html?territorio=municipio:28079&seccion=2807901001', 'mapa.html?mapa=sueldo_necesario', 'mapa.html#contenido'];
  const juego = ['mapa.html#tu-sueldo', 'mapa.html?idioma=en#tu-sueldo', 'mapa.html?superficie=70#tu-sueldo', 'mapa.html?umbral=40',
    'mapa.html?regla=residual&ficha=tartera', 'mapa.html#sueldo=1500&pagas=14', 'mapa.html#sueldo=1500&desde=portada',
    'mapa.html?historia=centro&paso=3#sueldo=1500', 'mapa.html?historia=minimo&ficha=tartera', 'mapa.html?mapa=alquiler_mes&gastos=1',
    ...['llave', 'tartera', 'transistor', 'mochila', 'peon'].map((f) => `mapa.html?ficha=${f}`)];
  for (const e of atlas) {
    assert.equal(delJuego(e), false, e);
    assert.equal(destinoRedireccion(partes(e).consulta, partes(e).fragmento, 'mapa'), null, e);
    assert.deepEqual(abre(e), { pagina: 'mapa.html', modo: 'mapa' }, e);
  }
  for (const e of juego) {
    assert.equal(delJuego(e), true, e);
    const { consulta, fragmento } = partes(e);
    assert.equal(destinoRedireccion(consulta, fragmento, 'mapa'), `sueldo.html${consulta}${fragmento}`, e);
    assert.equal(destinoRedireccion(consulta, fragmento), `sueldo.html${consulta}${fragmento}`, `${e} desde la raíz`);
    assert.equal(abre(e).pagina, 'sueldo.html', e);
  }
  // El recorrido manda en sueldo.html: modo historia también con un sueldo compartido o una ficha en el paso
  assert.equal(abre('mapa.html?historia=centro&paso=3#sueldo=1500').modo, 'historia');
  assert.equal(abre('sueldo.html?historia=minimo&ficha=tartera').modo, 'historia');
  assert.equal(abre('sueldo.html').modo, 'sueldo');
  assert.equal(abre('sueldo.html?mapa=alquiler_mes').modo, 'sueldo');
  // Un paso sin historia no es del juego (estado.js lo quita), ni el idioma solo
  assert.equal(destinoRedireccion('?paso=3', '', 'mapa'), null);
  assert.equal(destinoRedireccion('?idioma=en', ''), null);
  assert.equal(destinoRedireccion('?mapa=renta_hogar', ''), 'mapa.html?mapa=renta_hogar');
});

test('mapa.html: la redirección en línea manda a sueldo.html lo mismo que redireccion.js y modos.js', () => {
  const html = leerTexto('web', 'mapa.html');
  const codigo = /<script>\s*(\(function \(\) \{[\s\S]*?location\.replace\('sueldo\.html'[\s\S]*?\}\)\(\);)\s*<\/script>/.exec(html)?.[1];
  assert.ok(codigo, 'el guion en línea');
  const lista = (/\[([^\]]+)\]/.exec(codigo)?.[1].match(/'[a-z]+'/g) ?? []).map((x) => x.slice(1, -1));
  assert.deepEqual(lista, M.CLAVES_JUEGO);
  const ejecutar = (enlace) => {
    const { consulta, fragmento } = partes(enlace);
    let destino = null;
    new Function('location', codigo)({ search: consulta, hash: fragmento, replace: (x) => { destino = x; } });
    return destino;
  };
  for (const e of ['mapa.html', 'mapa.html?mapa=alquiler_mes&anio=2024', 'mapa.html#contenido', 'mapa.html?paso=3', 'mapa.html?idioma=en',
    'mapa.html#tu-sueldo', 'mapa.html?ficha=llave', 'mapa.html?historia=centro&paso=2', 'mapa.html#sueldo=1500&pagas=14',
    'mapa.html?mapa=x&umbral=40#sueldo=900']) {
    const { consulta, fragmento } = partes(e);
    assert.equal(ejecutar(e), destinoRedireccion(consulta, fragmento, 'mapa'), e);
  }
});

test('menú: la entrada del modo; «Mapa» en el menú de Explora (mapa.html) y «Tu sueldo» en el de Juega (sueldo.html)', () => {
  assert.equal(M.entradaDelMenu('mapa'), 'nav.mapa');
  assert.equal(M.entradaDelMenu('sueldo'), 'nav.tu_sueldo');
  assert.equal(M.entradaDelMenu('historia'), 'nav.historias');
  assert.equal(M.entradaDelMenu(undefined), 'nav.mapa');
  assert.equal(M.puertaDelModo('mapa'), 'explora');
  assert.equal(M.puertaDelModo('sueldo'), 'juega');
  assert.equal(M.puertaDelModo('historia'), 'juega');
  const menu = (pagina) => /<nav class="navegacion"[^>]*>([\s\S]*?)<\/nav>/.exec(leerTexto('web', pagina))[1];
  for (const pagina of ['mapa.html', 'sobrecarga.html', 'historico.html']) {
    assert.match(menu(pagina), /data-i18n="nav\.mapa"/, pagina);
    assert.doesNotMatch(menu(pagina), /data-i18n="nav\.tu_sueldo"/, pagina);
  }
  assert.match(menu('tablero.html'), /href="sueldo\.html#tu-sueldo"[^>]*data-i18n="nav\.tu_sueldo"/);
  assert.match(menu('sueldo.html'), /<a href="sueldo\.html" aria-current="page" data-i18n="nav\.tu_sueldo">/);
  assert.doesNotMatch(menu('sueldo.html'), /data-i18n="nav\.mapa"/);
});

test('enlace a la otra página: la vista que se ve, sin lo del sueldo ni el recorrido; el mapa, solo si lo eligió alguien', () => {
  const estado = {
    idioma: 'es', mapa: 'renta_hogar', anio: 2023, tipologia: 'VU', ahorro: 30, seccion: '2807901001', comparar: 'municipio',
    vista: '12.00/40.41680/-3.70380', escala: 'municipio', ficha: 'peon', superficie: 70, umbral: 40, gastos: 1, regla: 'residual',
    linea: 'ecv', historia: 'centro', paso: 3,
  };
  assert.equal(M.enlaceDePagina('atlas', estado, { mapaElegido: true }),
    'mapa.html?mapa=renta_hogar&anio=2023&tipologia=VU&ahorro=30&seccion=2807901001&comparar=municipio&vista=12.00/40.41680/-3.70380&escala=municipio');
  assert.equal(M.enlaceDePagina('atlas', estado), 'mapa.html?anio=2023&tipologia=VU&ahorro=30&seccion=2807901001&comparar=municipio&vista=12.00/40.41680/-3.70380&escala=municipio');
  assert.equal(M.enlaceDePagina('juego', { idioma: 'en', territorio: 'provincia:28' }), 'sueldo.html?idioma=en&territorio=provincia:28');
  assert.equal(M.enlaceDePagina('atlas', {}), 'mapa.html');
  // Lo que viaja no es del juego: mapa.html no lo manda de vuelta a sueldo.html
  const { consulta } = partes(M.enlaceDePagina('atlas', estado, { mapaElegido: true }));
  assert.equal(destinoRedireccion(consulta, '', 'mapa'), null);
});

// Almacenamiento de pestaña de mentira (sessionStorage)
function almacen(inicial = {}) {
  const datos = { ...inicial };
  return {
    datos,
    getItem: (k) => (k in datos ? datos[k] : null),
    setItem: (k, v) => { datos[k] = String(v); },
    removeItem: (k) => { delete datos[k]; },
  };
}

test('el sueldo en la pestaña: se guarda lo de «Tu sueldo», se lee con las reglas de la dirección y vuelve si la dirección no trae lo suyo', () => {
  const a = almacen();
  M.guardarEnPestana(a, { sueldo: { neto: 1500, pagas: 14, segundo: 900, desdePortada: true }, estado: { ficha: 'peon', superficie: 70, mapa: 'renta_hogar', vista: '6/40/-3' } });
  assert.deepEqual(JSON.parse(a.datos[M.CLAVE_PESTANA]), { sueldo: { neto: 1500, pagas: 14, segundo: 900 }, claves: { ficha: 'peon', superficie: 70 } });
  assert.deepEqual(M.leerDePestana(a), { sueldo: { neto: 1500, pagas: 14, segundo: 900 }, claves: { ficha: 'peon', superficie: 70 } });
  // Sin nada que guardar, se borra
  M.guardarEnPestana(a, { sueldo: null, estado: { mapa: 'renta_hogar' } });
  assert.equal(M.CLAVE_PESTANA in a.datos, false);
  assert.equal(M.leerDePestana(a), null);
  // Solo las claves que vale la dirección, y el sueldo dentro de su tope
  const raro = almacen({ [M.CLAVE_PESTANA]: JSON.stringify({ sueldo: { neto: 1e9 }, claves: { ficha: 'otra', umbral: 40, superficie: 33, mapa: 'x' } }) });
  assert.deepEqual(M.leerDePestana(raro), { sueldo: null, claves: { umbral: 40 } });
  assert.equal(M.leerDePestana(almacen({ [M.CLAVE_PESTANA]: '{roto' })), null);
  assert.equal(M.leerDePestana(null), null);
  // Un almacenamiento que no deja escribir no rompe nada
  M.guardarEnPestana({ setItem() { throw new Error('lleno'); }, removeItem() { throw new Error('no'); } }, { sueldo: { neto: 1 } });
  // Una entrada sin vista propia (el menú, el inicio, #tu-sueldo): «Tu sueldo» como se dejó
  const guardado = { sueldo: { neto: 1500, pagas: 12, segundo: null }, claves: { ficha: 'peon', umbral: 40 } };
  const estado = { idioma: 'es', vista: '6/40/-3' };
  assert.deepEqual(M.reponerDePestana(estado, null, guardado), guardado.sueldo);
  assert.deepEqual(estado, { idioma: 'es', vista: '6/40/-3', ficha: 'peon', umbral: 40 });
  // Con vista propia (un mapa elegido, un enlace compartido sin sueldo): manda ella, sin el sueldo
  const conMapa = { mapa: 'sueldo_necesario', seccion: '2807901001' };
  assert.equal(M.reponerDePestana(conMapa, null, guardado), null);
  assert.deepEqual(conMapa, { mapa: 'sueldo_necesario', seccion: '2807901001' });
  // Con claves propias: mandan ellas; la cifra vuelve solo con «Tu ficha» («atrás» desde el mapa)
  const conFicha = { ficha: 'tartera' };
  assert.equal(M.reponerDePestana(conFicha, null, guardado), null);
  assert.deepEqual(conFicha, { ficha: 'tartera' });
  const atras = { mapa: 'sueldo_necesario', ficha: 'peon', superficie: 70 };
  assert.deepEqual(M.reponerDePestana(atras, null, guardado), guardado.sueldo);
  assert.deepEqual(atras, { mapa: 'sueldo_necesario', ficha: 'peon', superficie: 70 });
  // Un sueldo en la dirección o un recorrido mandan siempre
  const compartido = { neto: 900, pagas: 12 };
  assert.equal(M.reponerDePestana({}, compartido, guardado), compartido);
  const recorrido = { historia: 'centro' };
  assert.equal(M.reponerDePestana(recorrido, null, guardado), null);
  assert.equal(recorrido.ficha, undefined);
  assert.equal(M.reponerDePestana({}, null, null), null);
});

test('casillas de la portada: cada enlace abre la página y el modo que dice su ayuda («Abre «Tu sueldo»…» o «Mapa de…»)', () => {
  const html = leerTexto('web', 'tablero.html');
  const casillas = [...html.matchAll(/<li class="casilla[^"]*" data-casilla="([a-z_]+)"([^>]*)><a href="([^"]+)"/g)];
  assert.ok(casillas.length >= 20, `casillas con enlace: ${casillas.length}`);
  let alMapa = 0;
  for (const [, id, atributos, href] of casillas) {
    if (!/^(mapa|sueldo)\.html/.test(href)) continue;
    alMapa += 1;
    const enlace = href.replace(/&amp;/g, '&');
    const ayuda = /data-ayuda-es="([^"]*)"/.exec(atributos)?.[1] ?? '';
    // Sin ayuda (antes de que la pasada las escriba), solo se mira que el modo sea uno de los dos
    const esperado = !ayuda ? null : /^Abre «Tu sueldo»/.test(ayuda) ? 'sueldo' : 'mapa';
    const { pagina, modo } = abre(enlace);
    if (esperado) assert.equal(modo, esperado, `${id}: ${href}`);
    else assert.ok(['mapa', 'sueldo'].includes(modo), id);
    // Sin pasar por la redirección: lo del juego, ya a sueldo.html
    assert.equal(partes(enlace).pagina, pagina, `${id}: ${href} va directo a ${pagina}`);
  }
  assert.ok(alMapa >= 10);
  // Las fichas de la portada abren «Tu sueldo» con su ficha
  for (const [, href] of html.matchAll(/class="ficha-enlace[^"]*" data-ficha="[a-z]+" href="([^"]+)"/g)) {
    assert.deepEqual(abre(href), { pagina: 'sueldo.html', modo: 'sueldo' }, href);
  }
});

test('mapa.html, sueldo.html y sitio.css: el modo en <main data-modo>; la columna lateral, solo en sueldo.html', () => {
  const atlas = leerTexto('web', 'mapa.html');
  const juego = leerTexto('web', 'sueldo.html');
  assert.match(atlas, /<main (id="contenido" )?class="explorador"( tabindex="-1")? data-modo="mapa">/);
  assert.match(juego, /<main (id="contenido" )?class="explorador"( tabindex="-1")? data-modo="sueldo">/);
  assert.match(leerTexto('web', 'js', 'principal.js'), /explorador: document\.querySelector\('main\.explorador'\)/);
  assert.doesNotMatch(atlas, /class="lateral"|id="tu-sueldo"|id="historia"|<dialog id="compartir"|<dialog id="aviso-imagen"/);
  assert.match(juego, /<section id="tu-sueldo" class="tarjeta sueldo" aria-labelledby="sueldo-titulo" tabindex="-1">/);
  assert.match(juego, /<section id="historia" class="tarjeta historia"/);
  for (const html of [atlas, juego]) assert.match(html, /id="vista-tabla"[\s\S]*<dialog id="tabla-vista"/);   // «Ver como tabla», en las dos
  assert.match(atlas, /<body data-puerta="explora">/);
  assert.match(juego, /<body data-puerta="juega">/);
  for (const html of [atlas, juego]) assert.match(html, /<link rel="modulepreload" href="js\/modos\.js">/);
  // La redirección de mapa.html, en línea y antes que nada (sin una petición más antes de pintar)
  assert.doesNotMatch(atlas, /<script src="js\/redireccion\.js"/);
  assert.ok(atlas.indexOf("location.replace('sueldo.html'") < atlas.indexOf('window.__precarga'));
  assert.doesNotMatch(juego, /redireccion\.js|location\.replace/);
  const css = leerTexto('web', 'estilo', 'sitio.css');
  assert.match(css, /\.explorador\[data-modo="mapa"\] \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  assert.match(css, /\.explorador\[data-modo="mapa"\] > \.lateral \{ display: none; \}/);
  assert.match(css, /\.explorador\[data-modo="historia"\] #tu-sueldo \{ display: none; \}/);
  assert.doesNotMatch(css, /navegacion-grupo/);
});

test('principal.js, atlas.js y juego.js: el núcleo arranca con el controlador de cada página y el modo de la dirección', () => {
  const js = leerTexto('web', 'js', 'principal.js');
  const cuerpo = (fuente, nombre) => fuente.split(nombre)[1].split('\n}\n')[0];
  assert.match(js, /\nexport async function iniciar\(controlador\) \{/);
  assert.doesNotMatch(js, /\niniciar\(\);/);   // no arranca solo
  assert.match(cuerpo(js, 'export async function iniciar('), /pagina\.alEmpezar\?\.\(api\);\s*\/\/[^\n]*\n\s*ponerModo\(modoDeDireccion\(\{ pagina: pagina\.nombre, estado \}\)\);/);
  assert.match(cuerpo(js, 'function marcarMenu('), /const activa = entradaDelMenu\(modoPagina\);/);
  assert.doesNotMatch(cuerpo(js, 'function marcarMenu('), /'location'/);
  // Los enlaces a la otra página, con la vista (data-con-vista), cada vez que se guarda el estado
  assert.match(cuerpo(js, 'function guardar('), /guardarEstado\(estado\);\s*enlazarPaginas\(\);/);
  assert.match(cuerpo(js, 'function enlazarPaginas('), /a\[data-con-vista\][\s\S]*enlaceDePagina\(enlace\.dataset\.conVista, estado, \{ mapaElegido \}\)/);
  // Ni el panel del sueldo, ni «Compartir», ni las historias, ni la tabla en el núcleo
  for (const modulo of ['panel_sueldo', 'compartir', 'aviso_imagen', 'historias', 'panel_historia', 'tabla_vista']) {
    assert.doesNotMatch(js, new RegExp(`from '\\./${modulo}\\.js'`), modulo);
  }
  const atlas = leerTexto('web', 'js', 'atlas.js');
  assert.match(atlas, /nombre: 'atlas',\s*archivo: PAGINAS\.atlas,\s*titulo: 'nav\.mapa',/);
  assert.match(cuerpo(atlas, 'alEmpezar(api)'), /for \(const k of CLAVES_SUELDO\) api\.estado\[k\] = undefined;[\s\S]*api\.ponerSueldo\(null\);/);
  assert.match(js, /await import\('\.\/tabla_vista\.js'\)/);   // «Ver como tabla», del núcleo: pedido al pulsar
  const juego = leerTexto('web', 'js', 'juego.js');
  assert.match(juego, /nombre: 'juego',\s*archivo: PAGINAS\.juego,\s*titulo: 'nav\.tu_sueldo',/);
  assert.match(juego, /const sueldo = reponerDePestana\(estado, api\.sueldo, leerDePestana\(pestana\(\)\)\);/);
  assert.match(juego, /addEventListener\('pagehide', guardarSueldo\);/);
  assert.match(cuerpo(juego, 'function guardarSueldo('), /if \(api\?\.modo === 'sueldo'\) guardarEnPestana\(pestana\(\), \{ sueldo: api\.sueldo, estado: api\.estado \}\);/);
  assert.match(cuerpo(juego, 'function alCambiarSueldo('), /api\.actualizar\(\);\s*guardarSueldo\(\);/);
  // Salir de un recorrido: a «Tu sueldo», con lo de la pestaña si lo hay
  assert.match(cuerpo(juego, 'function salirHistoria('), /leerDePestana\(pestana\(\)\)[\s\S]*api\.ponerModo\('sueldo'\);/);
  // Compartir sin el sueldo: el enlace a sueldo.html, sin ancla
  assert.match(cuerpo(juego, 'function abrirCompartir('), /sinSueldo: enlaceVista\(sinPeon\)/);
  // «Tu sueldo» en su propio menú: sin recargar, y fuera del recorrido
  assert.match(cuerpo(juego, 'function prepararMenu('), /a\[data-i18n="nav\.tu_sueldo"\][\s\S]*e\.preventDefault\(\);[\s\S]*if \(historiaActiva\) salirHistoria/);
  // La puerta «Explora» de sueldo.html, con la vista
  assert.match(leerTexto('web', 'sueldo.html'), /<a class="puerta-enlace" data-puerta="explora" href="mapa\.html" data-con-vista="atlas" data-i18n="nav\.explora">/);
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

test('principal.js, juego.js y portada.js: sin `mapa=`, el mapa del modo; la barra y la dirección lo fijan; el dado, con el de «Mapa»', () => {
  const js = leerTexto('web', 'js', 'principal.js');
  const cuerpo = (fuente, nombre) => fuente.split(nombre)[1].split('\n}\n')[0];
  assert.doesNotMatch(js, /MAPA_POR_DEFECTO/);
  assert.match(js, /let mapaElegido = Boolean\(estado\.mapa\);/);
  assert.match(cuerpo(js, 'export async function iniciar('), /if \(!m\.mapas\[estado\.mapa\]\) \{\s*estado\.mapa = mapaPorDefecto\(modoPagina, m\.mapas\);\s*mapaElegido = false;/);
  assert.match(cuerpo(js, 'function ponerModo('), /if \(m && antes !== nuevo\) estado\.mapa = mapaAlCambiarModo\(\{ mapa: estado\.mapa, elegido: mapaElegido, nuevo, mapas: m\.mapas \}\);/);
  assert.match(cuerpo(js, 'function alCambiarVista('), /estado\.mapa = cambio\.mapa;\s*mapaElegido = true;/);
  assert.match(cuerpo(leerTexto('web', 'js', 'juego.js'), 'function ponerPaso('), /mapaPorDefecto\('historia', m\.mapas\)/);
  const portada = leerTexto('web', 'js', 'portada.js');
  assert.doesNotMatch(portada, /MAPA_POR_DEFECTO/);
  assert.match(portada, /mapa\.html\?mapa=\$\{s\.mapa \?\? MAPAS_POR_DEFECTO\.sueldo\}/);   // la carta del sueldo, con su mapa
});
