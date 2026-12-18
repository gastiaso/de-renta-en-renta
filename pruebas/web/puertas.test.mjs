// Pruebas sin navegador de las tres puertas (decisión del autor, 2-dic-2026; docs/especificacion_portada.md,
// §1 bis): Juega (el tablero, «Tu sueldo» y el modo historia), Explora (el mapa, la Máquina del tiempo y
// «Sobrecarga») y Lee (los estudios; «próximamente» hasta el primero).
//   - la cabecera de cada página: las tres puertas, la de la página marcada, y debajo el menú de esa
//     puerta y lo común (Reglas del juego, Datos y Método), en ese orden;
//   - mapa.html, de Explora, y sueldo.html, de Juega («Tu sueldo» y el modo historia; tarea 67), cada una con el
//     menú de su puerta (body[data-puerta], que pone principal.js con puertaDelModo() de modos.js); la puerta
//     «Explora» de sueldo.html lleva la vista al mapa (data-con-vista);
//   - la plantilla de «Método» y «Datos», el flujo de Pages y sus textos;
//   - el inicio (index.html): las tres puertas, lo común, el pie y lo que precarga; js/inicio.js;
//   - los textos nuevos en los dos idiomas y los estilos.
// Se ejecutan desde la raíz del proyecto, sin paquetes:
//   node --test pruebas/web/puertas.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');
const leerJson = (...ruta) => JSON.parse(leerTexto(...ruta));
const i18n = { es: leerJson('web', 'i18n', 'es.json'), en: leerJson('web', 'i18n', 'en.json') };
const clave = (dic, k) => k.split('.').reduce((o, x) => o?.[x], dic);
const M = await import(pathToFileURL(join(raiz, 'web', 'js', 'modos.js')).href);
const inicio = await import(pathToFileURL(join(raiz, 'web', 'js', 'inicio.js')).href);

// Cabecera de cada página con menú: la puerta marcada, el menú de la puerta (claves de nav, en orden),
// su entrada propia y cómo llevan el idioma sus enlaces (data-href-es/en o data-pagina/data-enlace)
const COMUN = ['nav.reglas', 'nav.datos', 'nav.metodo'];
const JUEGA = ['nav.tablero', 'nav.tu_sueldo', 'nav.historias'];
const EXPLORA = ['nav.mapa', 'nav.historico', 'nav.sobrecarga'];
const CONTRATO = {
  'index.html': { puerta: null, menu: [], propia: null, idioma: 'href' },
  'tablero.html': { puerta: 'juega', menu: JUEGA, propia: 'nav.tablero', idioma: 'href' },
  'mapa.html': { puerta: 'explora', menu: EXPLORA, propia: 'nav.mapa', idioma: 'href' },
  'sueldo.html': { puerta: 'juega', menu: JUEGA, propia: 'nav.tu_sueldo', idioma: 'href', conVista: 'explora' },   // tarea 67
  'historico.html': { puerta: 'explora', menu: EXPLORA, propia: 'nav.historico', idioma: 'pagina' },
  'sobrecarga.html': { puerta: 'explora', menu: EXPLORA, propia: 'nav.sobrecarga', idioma: 'pagina' },
  'reglas.html': { puerta: null, menu: [], propia: 'nav.reglas', idioma: 'pagina' },
};
const bloque = (html, re) => re.exec(html)?.[1] ?? '';
const puertasDe = (html) => bloque(html, /<nav class="puertas" data-i18n-aria="interfaz\.puertas">([\s\S]*?)<\/nav>/);
const menuDe = (html) => bloque(html, /<nav class="navegacion" data-i18n-aria="interfaz\.navegacion">([\s\S]*?)<\/nav>/);
const claves = (nav) => [...nav.matchAll(/<a [^>]*data-i18n="(nav\.\w+)"/g)].map((m) => m[1]);

test('cabecera: las tres puertas en orden en todas las páginas con menú; la de la página, marcada', () => {
  for (const [pagina, c] of Object.entries(CONTRATO)) {
    const nav = puertasDe(leerTexto('web', pagina));
    assert.ok(nav, `${pagina}: sin <nav class="puertas">`);
    const entradas = [...nav.matchAll(/<(a|span) class="puerta-enlace[^"]*" data-puerta="(\w+)"([^>]*)>/g)];
    assert.deepEqual(entradas.map((e) => e[2]), ['juega', 'explora', 'lee'], pagina);
    const [juega, explora, lee] = entradas;
    assert.equal(juega[1], 'a', pagina);
    assert.match(juega[3], /href="tablero\.html"/, pagina);
    assert.match(juega[3], /data-i18n="nav\.juega"/, pagina);
    assert.equal(explora[1], 'a', pagina);
    assert.match(explora[3], /href="mapa\.html"/, pagina);
    assert.match(explora[3], /data-i18n="nav\.explora"/, pagina);
    // Lee, sin enlace hasta el primer estudio, con su «próximamente»
    assert.equal(lee[1], 'span', pagina);
    assert.match(lee[3], /aria-disabled="true"/, pagina);
    assert.match(nav, /<span data-i18n="nav\.lee">Lee<\/span> <small data-i18n="portada\.proximamente">próximamente<\/small>/, pagina);
    // La puerta de la página, con aria-current="true"; ninguna en el inicio ni en lo común
    const marcadas = entradas.filter((e) => /aria-current="true"/.test(e[3])).map((e) => e[2]);
    assert.deepEqual(marcadas, c.puerta ? [c.puerta] : [], pagina);
    // El idioma de los enlaces, como el resto de la página
    for (const e of [juega, explora]) {
      // La puerta que lleva la vista a la otra página (sueldo.html → mapa.html): su enlace lo pone principal.js
      if (c.conVista === e[2]) assert.match(e[3], /data-con-vista="atlas"/, pagina);
      else if (c.idioma === 'href') assert.match(e[3], /data-href-es="[^"]+" data-href-en="[^"]+\?idioma=en"/, pagina);
      else assert.match(e[3], /data-pagina="(tablero|mapa)\.html" data-enlace=""/, pagina);
    }
  }
});

test('cabecera: el menú de la puerta y lo común (Reglas del juego, Datos y Método), separados', () => {
  for (const [pagina, c] of Object.entries(CONTRATO)) {
    const html = leerTexto('web', pagina);
    const nav = menuDe(html);
    assert.deepEqual(claves(nav), [...c.menu, ...COMUN], pagina);
    // Un separador entre el menú de la puerta y lo común (sin menú de puerta, ninguno)
    const separadores = nav.match(/<span class="navegacion-separador" aria-hidden="true"><\/span>/g) ?? [];
    assert.equal(separadores.length, c.menu.length ? 1 : 0, pagina);
    if (c.menu.length) assert.ok(nav.indexOf('navegacion-separador') < nav.indexOf('data-i18n="nav.reglas"'), pagina);
    // La entrada de la página, con aria-current="page"
    const marcadas = [...nav.matchAll(/<a [^>]*aria-current="page"[^>]*data-i18n="(nav\.\w+)"/g)].map((m) => m[1]);
    assert.deepEqual(marcadas, c.propia ? [c.propia] : [], pagina);
    // Las puertas, antes del menú, en la misma cabecera
    const cabecera = bloque(html, /<header class="cabecera[^"]*">([\s\S]*?)<\/header>/);
    assert.ok(cabecera.indexOf('class="puertas"') >= 0 && cabecera.indexOf('class="puertas"') < cabecera.indexOf('class="navegacion"'), pagina);
  }
  // Fuera del inicio, el título lleva a la raíz (el inicio)
  for (const pagina of ['tablero.html', 'mapa.html', 'sueldo.html', 'historico.html', 'sobrecarga.html', 'reglas.html']) {
    assert.match(leerTexto('web', pagina), /class="marca-titulo[^"]*"><a href="\.\/"/, pagina);
  }
});

test('mapa.html y sueldo.html (tarea 67): el menú de Explora en «Mapa» y el de Juega en «Tu sueldo» y el modo historia', () => {
  const atlas = leerTexto('web', 'mapa.html');
  const juego = leerTexto('web', 'sueldo.html');
  assert.deepEqual(claves(menuDe(atlas)), [...EXPLORA, ...COMUN]);
  assert.deepEqual(claves(menuDe(juego)), [...JUEGA, ...COMUN]);
  assert.match(menuDe(juego), /<a href="sueldo\.html\?historia=centro" data-href-es="sueldo\.html\?historia=centro" data-href-en="sueldo\.html\?historia=centro&amp;idioma=en" data-i18n="nav\.historias">/);
  // Sin JavaScript, la puerta de cada página; ya sin los dos menús de antes
  assert.match(atlas, /<body data-puerta="explora">/);
  assert.match(juego, /<body data-puerta="juega">/);
  for (const html of [atlas, juego]) assert.doesNotMatch(html, /navegacion-grupo/);
  assert.doesNotMatch(leerTexto('web', 'estilo', 'sitio.css'), /navegacion-grupo/);
  // La puerta de cada modo, y principal.js la pone en el cuerpo y en la cabecera
  assert.equal(M.puertaDelModo('mapa'), 'explora');
  assert.equal(M.puertaDelModo('sueldo'), 'juega');
  assert.equal(M.puertaDelModo('historia'), 'juega');
  assert.equal(M.puertaDelModo(undefined), 'explora');
  const principal = leerTexto('web', 'js', 'principal.js');
  assert.match(principal, /document\.body\.dataset\.puerta = puertaDelModo\(/);
  assert.match(principal, /\.puertas \[data-puerta\]/);
});

test('plantilla de «Método» y «Datos»: las puertas y solo lo común; sin ellas, el menú de antes', () => {
  const plantilla = leerTexto('web', 'herramientas', 'plantilla_documento.html');
  const conPuertas = plantilla.split('$if(texto_juega)$')[1].split('$else$')[0];
  assert.match(conPuertas, /<nav class="puertas" aria-label="\$texto_puertas\$">/);
  assert.match(conPuertas, /<a class="puerta-enlace" data-puerta="juega" href="\$tablero\$">\$texto_juega\$<\/a>/);
  assert.match(conPuertas, /<a class="puerta-enlace" data-puerta="explora" href="\$mapa\$">\$texto_explora\$<\/a>/);
  assert.match(conPuertas, /<span class="puerta-enlace puerta-pronto" data-puerta="lee" aria-disabled="true"><span>\$texto_lee\$<\/span> <small>\$texto_proximamente\$<\/small><\/span>/);
  const menu = conPuertas.split('<nav class="navegacion"')[1];
  assert.deepEqual([...menu.matchAll(/\$(texto_\w+)\$<\/a>/g)].map((m) => m[1]), ['texto_reglas', 'texto_datos', 'texto_metodo']);
  for (const [idioma, destino] of [['es', 'tablero.html'], ['en', 'tablero.html?idioma=en']]) {
    assert.match(leerTexto('web', 'herramientas', `documento_${idioma}.yaml`), new RegExp(`^tablero: "${destino.replace(/[.?]/g, '\\$&')}"$`, 'm'));
  }
  const pages = leerTexto('.github', 'workflows', 'pages.yml');
  for (const [variable, ruta] of [['texto_juega', '.nav.juega'], ['texto_explora', '.nav.explora'], ['texto_lee', '.nav.lee'],
    ['texto_proximamente', '.portada.proximamente'], ['texto_puertas', '.interfaz.puertas']]) {
    // Con «// empty»: un diccionario de antes de las puertas monta la página con el menú de antes
    assert.ok(pages.includes(`--metadata ${variable}="$(jq -r '${ruta} // empty' "$dic")"`), variable);
  }
});

test('inicio (index.html): las tres puertas, con su entrada principal y lo que hay dentro; Lee, «próximamente»', () => {
  const html = leerTexto('web', 'index.html');
  assert.doesNotMatch(html, /class="casillas"|portada-centro|js\/portada\.js"><\/script>/, 'el tablero ya no está en la raíz');
  const puertas = bloque(html, /<ul class="inicio-puertas">([\s\S]*?)\n {6}<\/ul>/);
  assert.deepEqual([...puertas.matchAll(/<li class="inicio-puerta[^"]*" data-puerta="(\w+)">/g)].map((m) => m[1]), ['juega', 'explora', 'lee']);
  const destinos = (puerta) => {
    const li = puertas.split(`data-puerta="${puerta}">`)[1].split('</li>\n        <li class="inicio-puerta')[0];
    return [...li.matchAll(/<a (?:class="[^"]*" )?href="([^"]+)"/g)].map((m) => m[1]);
  };
  assert.deepEqual(destinos('juega'), ['tablero.html', 'tablero.html', 'sueldo.html#tu-sueldo', 'sueldo.html?historia=centro']);
  assert.deepEqual(destinos('explora'), ['mapa.html', 'mapa.html', 'historico.html', 'sobrecarga.html']);
  assert.deepEqual(destinos('lee'), []);
  assert.match(puertas, /<li class="inicio-puerta inicio-puerta-pronto" data-puerta="lee">/);
  assert.match(puertas, /<p class="inicio-puerta-pronto" data-i18n="portada\.proximamente">próximamente<\/p>/);
  for (const k of ['juega.texto', 'juega.entrar', 'explora.texto', 'explora.entrar', 'lee.texto']) {
    assert.match(puertas, new RegExp(`data-i18n="inicio\\.${k.replace('.', '\\.')}"`), k);
  }
  // Lo común, en el mismo orden que el menú, con su línea
  const comun = bloque(html, /<ul class="inicio-comun-lista">([\s\S]*?)<\/ul>/);
  assert.deepEqual([...comun.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]), ['reglas.html', 'datos.html', 'metodo.html']);
  for (const k of ['reglas', 'datos', 'metodo']) assert.match(comun, new RegExp(`data-i18n="inicio\\.comun\\.${k}"`));
  // El pie: el dicho, la fecha de los datos y la transparencia, como en el tablero
  assert.match(html, /<p id="inicio-pie-fecha" hidden><\/p>/);
  assert.match(html, /<p id="inicio-pie-transparencia"><a href="https:\/\/github\.com\/gastiaso\/de-renta-en-renta\/issues"/);
  assert.match(html, /<main id="contenido" class="inicio-cuerpo" tabindex="-1">/);
  assert.match(html, /<div class="tablero tablero-largo inicio">/);
});

test('inicio: la redirección de los enlaces viejos, primero; un modulepreload por módulo de inicio.js y, en reposo, el tablero y el mapa', () => {
  const html = leerTexto('web', 'index.html');
  const cabeza = html.split('</head>')[0];
  assert.ok(cabeza.indexOf('<script src="js/redireccion.js"></script>') > 0);
  assert.ok(cabeza.indexOf('<script src="js/redireccion.js"></script>') < cabeza.indexOf('<link rel="stylesheet"'));
  assert.match(cabeza, /<script type="module" src="js\/inicio\.js"><\/script>/);
  assert.match(cabeza, /<link rel="stylesheet" href="estilo\/inicio\.css">/);
  const precargas = [...cabeza.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]).sort();
  const importados = [...leerTexto('web', 'js', 'inicio.js').matchAll(/^import [^;]*? from '\.\/([\w]+\.js)';/gm)]
    .map((m) => posix.join('js', m[1])).sort();
  assert.deepEqual(precargas, importados);
  const prefetch = [...cabeza.matchAll(/<link rel="prefetch" href="([^"]+)">/g)].map((m) => m[1]);
  for (const x of ['tablero.html', 'js/portada.js', 'js/principal.js', 'js/atlas.js', 'js/juego.js']) assert.ok(prefetch.includes(x), x);
  for (const x of prefetch) assert.ok(existsSync(join(raiz, 'web', x)), x);
  // El tablero ya no redirige: los enlaces viejos llegan a la raíz
  const tablero = leerTexto('web', 'tablero.html');
  assert.doesNotMatch(tablero, /js\/redireccion\.js/);
  assert.match(tablero, /<link rel="canonical" href="https:\/\/gastiaso\.github\.io\/de-renta-en-renta\/tablero\.html">/);
  assert.match(tablero, /<title>Tablero · De renta en renta<\/title>/);
});

test('inicio.js: el idioma de la consulta y la fecha del pie (del release o, sin él, del manifiesto)', () => {
  assert.equal(inicio.idiomaDeConsulta('?idioma=en'), 'en');
  assert.equal(inicio.idiomaDeConsulta('?idioma=fr'), 'es');
  assert.equal(inicio.idiomaDeConsulta(''), 'es');
  assert.equal(inicio.idiomaDeConsulta(undefined), 'es');
  assert.equal(inicio.fechaDatos({ fecha: '2026-11-30' }, { generado: '2026-11-29T10:00:00+0100' }), '2026-11-30');
  assert.equal(inicio.fechaDatos(null, { generado: '2026-11-29T10:00:00+0100' }), '2026-11-29T10:00:00+0100');
  assert.equal(inicio.fechaDatos(null, { ejemplo: true, generado: '2026-11-29' }), null);
  assert.equal(inicio.fechaDatos(null, null), null);
});

test('textos: los de las puertas y el inicio, en los dos idiomas; Play, Explore y Read en inglés', () => {
  const usadas = new Set();
  for (const pagina of Object.keys(CONTRATO)) {
    for (const m of leerTexto('web', pagina).matchAll(/data-i18n(?:-aria)?="((?:nav|inicio|interfaz\.puertas)[\w.]*)"/g)) usadas.add(m[1]);
  }
  for (const m of leerTexto('web', 'js', 'inicio.js').matchAll(/t\('(inicio\.[\w.]+)'/g)) usadas.add(m[1]);
  assert.ok(usadas.has('inicio.juega.texto') && usadas.has('nav.juega') && usadas.has('inicio.titulo_pagina'));
  for (const k of usadas) for (const idioma of ['es', 'en']) assert.equal(typeof clave(i18n[idioma], k), 'string', `${k} (${idioma})`);
  assert.deepEqual([i18n.es.nav.juega, i18n.es.nav.explora, i18n.es.nav.lee, i18n.es.nav.tablero], ['Juega', 'Explora', 'Lee', 'Tablero']);
  assert.deepEqual([i18n.en.nav.juega, i18n.en.nav.explora, i18n.en.nav.lee, i18n.en.nav.tablero], ['Play', 'Explore', 'Read', 'Board']);
  // El título de cada página: el inicio con el subtítulo; el tablero, con su nombre delante
  assert.equal(i18n.es.portada.titulo_pagina, 'Tablero · De renta en renta');
  assert.equal(i18n.en.portada.titulo_pagina, 'Board · De renta en renta');
  assert.equal(i18n.es.inicio.titulo_pagina, `${i18n.es.sitio.titulo} · ${i18n.es.sitio.subtitulo}`);
  assert.equal(i18n.en.inicio.titulo_pagina, `${i18n.en.sitio.titulo} · ${i18n.en.sitio.subtitulo}`);
});

test('estilos: las puertas con la banda de su color; en el móvil, en su fila y en tres partes; el inicio, en una columna', () => {
  const css = leerTexto('web', 'estilo', 'sitio.css');
  assert.match(css, /\.puerta-enlace\[data-puerta="juega"\] \{ --puerta: var\(--color-rojo\); \}/);
  assert.match(css, /\.puerta-enlace\[data-puerta="explora"\] \{ --puerta: var\(--color-mesa\); \}/);
  assert.match(css, /\.puerta-enlace\[data-puerta="lee"\] \{ --puerta: var\(--ficha-tartera\); \}/);
  assert.match(css, /\.puerta-enlace\[aria-current\] \{ background: var\(--color-tinta\); color: var\(--color-crema\); \}/);
  const movil = css.slice(css.indexOf('@media (max-width: 760px)'));
  assert.match(movil, /\.puertas \{ order: 2; width: 100%; display: grid; grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \}/);
  const ini = leerTexto('web', 'estilo', 'inicio.css');
  assert.match(ini, /\.inicio-puertas \{[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/);
  assert.match(ini, /@media \(max-width: 760px\) \{[^@]*\.inicio-puertas, \.inicio-comun-lista \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  // Solo variables de tokens.css (como el resto de la web), salvo el blanco de los botones
  assert.doesNotMatch(ini.replace(/color: #fff;/g, ''), /#[0-9a-fA-F]{3,6}\b/);
});
