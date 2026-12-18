// Pruebas sin navegador de la portada, el tablero (tablero.html desde el 2-dic-2026; antes, index.html;
// docs/especificacion_portada.md), y de lo que cambia en el mapa con ella (mapa.html): redirección de los enlaces viejos de la raíz, destinos de
// las casillas y de las fichas, menús de todas las páginas, «Tu sueldo» de la portada (el sueldo
// nunca en la consulta), cartas, dado, clave `territorio` del estado (tarea 26), comparador y
// cálculo por niveles, y el desglose de las pagas en la ficha (F3).
// Se ejecutan desde la raíz del proyecto, sin paquetes:
//   node --test pruebas/web/portada.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';

const raiz = process.cwd();
const modulo = (ruta) => import(pathToFileURL(join(raiz, ruta)).href);
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');
const leerJson = (...ruta) => JSON.parse(leerTexto(...ruta));

// Filas de inventario/casillas_portada.csv como objetos, con un CSV mínimo (comillas dobles): desde el
// 28-nov-2026 lleva columnas de ayuda con comas detrás de `activa`, y ya no vale partir por comas.
function filasCasillas() {
  const texto = leerTexto('inventario', 'casillas_portada.csv');
  const filas = [];
  let fila = [], campo = '', comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') comillas = false; else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === ',') { fila.push(campo); campo = ''; } else if (c === '\n') { fila.push(campo.replace(/\r$/, '')); filas.push(fila); fila = []; campo = ''; } else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  const [cabecera, ...resto] = filas;
  return resto.filter((f) => f.length > 1).map((f) => Object.fromEntries(cabecera.map((c, k) => [c, f[k] ?? ''])));
}

const { CLAVES, leerEstado, consulta, leerTerritorio, territorioATexto, fragmentoSueldo } = await modulo('web/js/estado.js');
const portada = await modulo('web/js/portada.js');
const { codigoComparado, nivelesSuperiores } = await modulo('web/js/comparador.js');
const sueldo = await modulo('web/js/sueldo.js');
const { textoIngresoPeon, equivalenciasSueldo, nombresTerritorio } = await modulo('web/js/ficha.js');
const exportar = await modulo('web/js/exportar.js');

// Script clásico de la redirección, ejecutado con una dirección inventada. Devuelve adónde va.
function redirigir(search, hash) {
  const ventana = { location: { search, hash, replace(d) { ventana.destino = d; } }, document: {}, URLSearchParams, destino: null };
  vm.runInNewContext(leerTexto('web', 'js', 'redireccion.js'), { window: ventana, globalThis: ventana, URLSearchParams });
  return ventana;
}

// Casillas de la portada tal como están en el HTML: [{ clases, id, href, hrefEn, texto }].
function casillasHtml() {
  const html = leerTexto('web', 'tablero.html');
  const bloque = html.split('<!-- casillas:inicio')[1].split('<!-- casillas:fin -->')[0];
  return [...bloque.matchAll(/<li class="([^"]+)" data-casilla="([^"]+)"[^>]*>(.*?)<\/li>/g)].map(([, clases, id, cuerpo]) => ({
    clases: clases.split(' '), id,
    href: /<a href="([^"]+)"/.exec(cuerpo)?.[1]?.replaceAll('&amp;', '&') ?? null,
    hrefEn: /data-href-en="([^"]+)"/.exec(cuerpo)?.[1]?.replaceAll('&amp;', '&') ?? null,
    texto: /data-texto-es="([^"]+)"/.exec(cuerpo)?.[1] ?? '',
  }));
}

const partes = (destino) => {
  const [, pagina, busqueda = '', ancla = ''] = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(destino);
  return { pagina, busqueda, ancla: ancla.slice(1) };
};
const ids = (html) => new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]));

// --- Redirección -----------------------------------------------------------------------------

test('redirección: la lista de claves es la de estado.js sin el idioma', () => {
  const v = redirigir('', '');
  assert.deepEqual([...v.CLAVES_MAPA].sort(), CLAVES.filter((c) => c !== 'idioma').sort());
});

test('redirección: un enlace viejo a la raíz abre mapa.html o, con algo del juego, sueldo.html, con la misma consulta y el mismo fragmento', () => {
  assert.equal(redirigir('?mapa=alquiler_mes&anio=2024', '').destino, 'mapa.html?mapa=alquiler_mes&anio=2024');
  assert.equal(redirigir('?seccion=2807901001&idioma=en', '').destino, 'mapa.html?seccion=2807901001&idioma=en');
  // Tarea 67: lo del juego (un sueldo, una clave del sueldo, un recorrido o #tu-sueldo), a sueldo.html
  assert.equal(redirigir('', '#sueldo=1500&pagas=14').destino, 'sueldo.html#sueldo=1500&pagas=14');
  assert.equal(redirigir('?ficha=peon', '#sueldo=1500').destino, 'sueldo.html?ficha=peon#sueldo=1500');
  assert.equal(redirigir('', '#tu-sueldo').destino, 'sueldo.html#tu-sueldo');
  assert.equal(redirigir('?historia=centro&paso=2', '').destino, 'sueldo.html?historia=centro&paso=2');
  assert.equal(redirigir('?vista=6.00/40.00000/-3.70000', '').destino, 'mapa.html?vista=6.00/40.00000/-3.70000');
  // Sin nada del mapa (o solo el idioma), se queda la portada
  assert.equal(redirigir('', '').destino, null);
  assert.equal(redirigir('?idioma=en', '').destino, null);
  assert.equal(redirigir('', '#portada-sueldo').destino, null);
});

test('redirección: el script va en el <head> de la raíz (index.html, el inicio desde el 2-dic-2026) antes que los estilos y es síncrono', () => {
  const html = leerTexto('web', 'index.html');
  const cabeza = html.split('</head>')[0];
  const script = cabeza.indexOf('<script src="js/redireccion.js"></script>');
  assert.ok(script > 0, 'falta el script de la redirección');
  assert.ok(script < cabeza.indexOf('<link rel="stylesheet"'), 'antes de los estilos');
});

// --- Casillas, fichas y menús --------------------------------------------------------------

test('casillas: 24, en el HTML como lista ordenada, activas con enlace e inactivas sin él', () => {
  const cs = casillasHtml();
  assert.equal(cs.length, 24);
  const filas = filasCasillas();
  assert.equal(filas.length, 24);
  const activas = new Set(filas.filter((f) => f.activa === 'TRUE').map((f) => f.id));
  for (const c of cs) {
    assert.equal(c.href !== null, activas.has(c.id), `${c.id}: enlace solo si está activa`);
    assert.equal(c.clases.includes('casilla-inactiva'), !activas.has(c.id), c.id);
  }
  assert.ok(/<ol class="casillas">/.test(leerTexto('web', 'tablero.html')));
  assert.deepEqual(cs.filter((c) => c.clases.includes('casilla-esquina')).map((c) => cs.indexOf(c) + 1), [1, 7, 13, 19]);
  // Las esquinas, casillas especiales (sin familia de la leyenda); una sola de inicio, la primera
  assert.deepEqual(cs.filter((c) => c.clases.includes('casilla-especial')).map((c) => cs.indexOf(c) + 1), [1, 7, 13, 19]);
  assert.deepEqual(cs.filter((c) => c.clases.includes('casilla-inicio')).map((c) => cs.indexOf(c) + 1), [1]);
  assert.equal(cs[0].texto, 'Cobra la nómina');
});

test('esquinas: solo la de inicio en rojo; las especiales, en beige y sin banda', () => {
  const css = leerTexto('web', 'estilo', 'portada.css');
  const regla = (sel) => new RegExp(`(^|\\n)${sel.replace(/[.#[\]()>:]/g, '\\$&')} \\{([^}]*)\\}`).exec(css)?.[2] ?? '';
  assert.match(regla('.casilla-inicio'), /background: var\(--color-rojo\)/);
  assert.match(regla('.casilla-especial'), /background: var\(--color-beige\)/);
  assert.match(regla('.casilla.casilla-especial::before'), /content: none/);
  assert.doesNotMatch(css, /\.casilla-esquina[^{]*\{[^}]*color-rojo/, 'ninguna regla pinta de rojo todas las esquinas');
  assert.match(leerTexto('web', 'estilo', 'tokens.css'), /--color-beige: #[0-9a-f]{6};/);
});

test('una sola columna: sin la disposición de dos columnas ni su corte de 1.160 px', () => {
  const css = leerTexto('web', 'estilo', 'portada.css');
  assert.doesNotMatch(css, /max-width: 1159px|min-width: 1160px/);
  assert.match(css, /\.portada \{[^}]*grid-template-columns: var\(--lado\);[^}]*justify-content: center;/);
  // Orden en la página: centro, fichas, historias, cartas y casillas (en el móvil, ese recorrido)
  const html = leerTexto('web', 'tablero.html');
  const orden = ['class="portada-centro"', 'class="portada-fichas"', 'id="portada-historias"', 'id="portada-cartas"', 'class="portada-tablero"']
    .map((x) => html.indexOf(x));
  assert.ok(orden.every((i) => i > 0));
  assert.deepEqual([...orden].sort((a, b) => a - b), orden);
});

test('historias: una entrada por historia del fichero, con su enlace al mapa en cada idioma', () => {
  const datos = {
    historias: [
      { id: 'centro', titulo: { es: 'Uno', en: 'One' }, entradilla: { es: 'Entradilla', en: 'Lead' }, pasos: [] },
      { id: 'otra', titulo: { es: 'Dos' }, pasos: [] },
      { id: 'sin_titulo', titulo: {}, pasos: [] },
    ],
  };
  assert.deepEqual(portada.entradasHistorias(datos, 'es'), [
    { id: 'centro', titulo: 'Uno', entradilla: 'Entradilla', enlace: 'sueldo.html?historia=centro' },
    { id: 'otra', titulo: 'Dos', entradilla: '', enlace: 'sueldo.html?historia=otra' },
  ]);
  const en = portada.entradasHistorias(datos, 'en');
  assert.deepEqual(en.map((h) => [h.titulo, h.enlace]), [['One', 'sueldo.html?historia=centro&idioma=en'], ['Dos', 'sueldo.html?historia=otra&idioma=en']]);
  assert.deepEqual(portada.entradasHistorias(null, 'es'), []);
  assert.deepEqual(portada.entradasHistorias({}, 'es'), []);
  // El bloque está en la portada, oculto hasta que el fichero carga
  assert.match(leerTexto('web', 'tablero.html'), /<section id="portada-historias" class="portada-historias"[^>]*hidden>/);
  for (const idioma of ['es', 'en']) assert.ok(leerJson('web', 'i18n', `${idioma}.json`).portada.historias_titulo, idioma);
  // Con el fichero real, cada historia tiene su título en los dos idiomas
  if (existsSync(join(raiz, 'web', 'datos', 'historias.json'))) {
    const real = leerJson('web', 'datos', 'historias.json');
    for (const idioma of ['es', 'en']) assert.equal(portada.entradasHistorias(real, idioma).length, real.historias.length, idioma);
  }
});

test('casillas: cada destino existe (claves del mapa, mapas del manifiesto, anclas de las páginas)', () => {
  const real = existsSync(join(raiz, 'web', 'datos', 'manifiesto.json'));
  const m = real ? leerJson('web', 'datos', 'manifiesto.json') : null;
  // Los mapas de la capa del Notariado (solo web) también son destinos (casilla «Notaría», 23-nov-2026)
  const capa = real && existsSync(join(raiz, 'web', 'datos', 'notariado', 'manifiesto.json'))
    ? leerJson('web', 'datos', 'notariado', 'manifiesto.json') : null;
  const mapas = { ...(m?.mapas ?? {}), ...(capa?.mapas ?? {}) };
  const paginas = { 'mapa.html': ids(leerTexto('web', 'mapa.html')), 'sueldo.html': ids(leerTexto('web', 'sueldo.html')),
    'sobrecarga.html': ids(leerTexto('web', 'sobrecarga.html')), 'historico.html': ids(leerTexto('web', 'historico.html')) };   // F6, histórico; tarea 67
  for (const generada of ['metodo.html', 'method.html', 'datos.html', 'data.html']) {
    if (existsSync(join(raiz, 'web', generada))) paginas[generada] = ids(leerTexto('web', generada));
  }
  for (const c of casillasHtml().filter((x) => x.href)) {
    for (const destino of [c.href, c.hrefEn]) {
      const { pagina, busqueda, ancla } = partes(destino);
      assert.ok(['mapa.html', 'sueldo.html', 'sobrecarga.html', 'historico.html', 'reglas.html', 'metodo.html', 'method.html', 'datos.html', 'data.html'].includes(pagina), `${c.id}: ${destino}`);   // tarea 64, reglas; tarea 67, sueldo
      if (pagina === 'mapa.html' || pagina === 'sueldo.html') {
        const p = new URLSearchParams(busqueda);
        const leido = leerEstado(busqueda);
        for (const clave of p.keys()) assert.ok(clave in leido, `${c.id}: clave ${clave} no válida en ${destino}`);
        if (m && p.get('mapa')) assert.ok(mapas[p.get('mapa')], `${c.id}: mapa ${p.get('mapa')} no está en el manifiesto ni en la capa del Notariado`);
      }
      if (ancla && paginas[pagina]) assert.ok(paginas[pagina].has(ancla), `${c.id}: ancla #${ancla} no está en ${pagina}`);
    }
    if (['mapa.html', 'sueldo.html', 'sobrecarga.html', 'historico.html', 'reglas.html'].includes(partes(c.href).pagina)) {
      assert.equal(new URLSearchParams(partes(c.hrefEn).busqueda).get('idioma'), 'en', `${c.id}: el enlace inglés lleva el idioma`);
    }
  }
});

test('fichas de la portada: cinco, cada una a «Tu sueldo» (sueldo.html) con su ficha en «¿te llega?»; la llave, la última de perfil', () => {
  const html = leerTexto('web', 'tablero.html');
  const fichas = [...html.matchAll(/class="ficha-enlace ficha-enlace-(\w+)" data-ficha="(\w+)" href="([^"]+)"/g)];
  // Decisión del autor (12-nov-2026): la llave, justo antes de «Tu ficha», en la portada y en el mapa
  assert.deepEqual(fichas.map((f) => f[2]), ['mochila', 'tartera', 'transistor', 'llave', 'peon']);
  assert.deepEqual(sueldo.FICHAS_PERFIL, ['mochila', 'tartera', 'transistor', 'llave']);
  for (const [, clase, ficha, href] of fichas) {
    assert.equal(clase, ficha);
    assert.equal(leerEstado(partes(href).busqueda).ficha, ficha);
    assert.equal(partes(href).pagina, 'sueldo.html');
    assert.ok(existsSync(join(raiz, 'web', 'estilo', 'fichas', `${ficha}.svg`)), `icono de ${ficha}`);
  }
});

// Desde el 2-dic-2026, «Mapa» está en el menú de Explora y «Tu sueldo» en el de Juega; la puerta
// Explora lleva al mapa en todas las páginas (pruebas/web/puertas.test.mjs)
test('menús: el mapa en mapa.html y el título a la raíz, en todas las páginas', () => {
  const mapa = leerTexto('web', 'mapa.html');
  assert.match(mapa, /<a href="mapa\.html" aria-current="page" data-i18n="nav\.mapa">/);
  assert.match(mapa, /<h1 class="marca-titulo"><a href="\.\/" data-href-es="\.\/" data-href-en="\.\/\?idioma=en"/);
  const portadaHtml = leerTexto('web', 'tablero.html');
  assert.match(portadaHtml, /<a class="puerta-enlace" data-puerta="explora" href="mapa\.html"[^>]*data-i18n="nav\.explora">/);
  assert.match(portadaHtml, /<a href="sueldo\.html#tu-sueldo"[^>]*data-i18n="nav\.tu_sueldo">/);
  assert.match(portadaHtml, /class="marca-titulo marca-breve"><a href="\.\/" data-href-es="\.\/" data-href-en="\.\/\?idioma=en"/);
  const sc = leerTexto('web', 'sobrecarga.html');
  assert.match(sc, /<a href="mapa\.html" data-pagina="mapa\.html" data-enlace="" data-i18n="nav\.mapa">/);
  assert.match(sc, /<a class="puerta-enlace" data-puerta="juega" href="tablero\.html" data-pagina="tablero\.html" data-enlace=""/);
  assert.match(sc, /class="marca-titulo"><a href="\.\/" data-pagina="\.\/"/);
  const plantilla = leerTexto('web', 'herramientas', 'plantilla_documento.html');
  assert.match(plantilla, /<p class="marca-titulo"><a href="\$portada\$">/);
  // Sin las puertas (diccionarios de antes del 2-dic-2026), el menú de antes, con «Tu sueldo»
  assert.match(plantilla, /<a href="\$tu_sueldo\$">\$texto_tu_sueldo\$<\/a>/);
  for (const idioma of ['es', 'en']) {
    const yaml = leerTexto('web', 'herramientas', `documento_${idioma}.yaml`);
    assert.match(yaml, idioma === 'es' ? /^mapa: "mapa\.html"$/m : /^mapa: "mapa\.html\?idioma=en"$/m);
    assert.match(yaml, /^portada: "\.\/(\?idioma=en)?"$/m);
    assert.match(yaml, /^tu_sueldo: "sueldo\.html(\?idioma=en)?#tu-sueldo"$/m);
    assert.match(yaml, /^historias: "sueldo\.html\?historia=centro(&idioma=en)?"$/m);
  }
  assert.match(leerTexto('.github', 'workflows', 'pages.yml'), /texto_tu_sueldo="\$\(jq -r \.nav\.tu_sueldo "\$dic"\)"/);
  // Ninguna página enlaza ya el mapa en la raíz
  for (const pagina of ['mapa.html', 'sueldo.html', 'sobrecarga.html', 'index.html', 'tablero.html']) {
    assert.doesNotMatch(leerTexto('web', pagina), /href="\.\/#tu-sueldo"|data-i18n="nav\.mapa"[^>]*href="\.\/"/, pagina);
    // Tarea 67: nada del juego enlaza ya mapa.html (la redirección sería una carga de más)
    assert.doesNotMatch(leerTexto('web', pagina), /href="mapa\.html(\?[^"#]*)?(#tu-sueldo|[?&](ficha|superficie|umbral|gastos|regla|linea|historia)=)/, pagina);
  }
});

test('sueldo.html tiene el ancla de «Tu sueldo»; las dos páginas, el hueco de la etiqueta', () => {
  assert.ok(ids(leerTexto('web', 'sueldo.html')).has('tu-sueldo'));
  for (const pagina of ['mapa.html', 'sueldo.html']) assert.ok(ids(leerTexto('web', pagina)).has('mapa-etiqueta'), pagina);
});

// --- «Tu sueldo», cartas y dado ----------------------------------------------------------------

test('«Tu sueldo» de la portada: el sueldo va tras «#», nunca en la consulta', () => {
  assert.equal(portada.leerSueldo('1500'), 1500);
  assert.equal(portada.leerSueldo('1.500'), 1500);
  assert.equal(portada.leerSueldo('1500,50'), 1500.5);
  assert.equal(portada.leerSueldo(' 1 500 € '), 1500);
  assert.equal(portada.leerSueldo('abc'), null);
  assert.equal(portada.leerSueldo('0'), null);
  assert.equal(portada.leerSueldo('200000'), null);
  const enlace = portada.enlaceTeLlega(1500, 'es');
  // `desde=portada` (23-nov-2026): el mapa abre su resumen con la cifra de la portada
  assert.equal(enlace, 'sueldo.html?ficha=peon#sueldo=1500&desde=portada');
  assert.equal(portada.enlaceTeLlega(1500, 'en'), 'sueldo.html?ficha=peon&idioma=en#sueldo=1500&desde=portada');
  const [consultaEnlace] = enlace.split('#');
  assert.doesNotMatch(consultaEnlace.split('?')[1], /1500|sueldo/);   // la página es sueldo.html; la consulta, sin el sueldo
  assert.equal(fragmentoSueldo({ neto: 1500, pagas: 14, segundo: 900 }), '#sueldo=1500&pagas=14&segundo=900');
  assert.equal(fragmentoSueldo(null), '');
});

test('enlaces con idioma', () => {
  assert.equal(portada.conIdioma('mapa.html', 'es'), 'mapa.html');
  assert.equal(portada.conIdioma('mapa.html', 'en'), 'mapa.html?idioma=en');
  assert.equal(portada.conIdioma('mapa.html?seccion=2807901001', 'en'), 'mapa.html?seccion=2807901001&idioma=en');
  assert.equal(portada.conIdioma('mapa.html#tu-sueldo', 'en'), 'mapa.html?idioma=en#tu-sueldo');
});

test('cartas: solo las que tienen todos sus términos, nunca «—»', () => {
  const datos = {
    cartas: {
      sueldo: { anio: 2024, secciones: 26137, p10: 1234.7, mediana: 1900, p90: 2976.5, minimo: 1216.7, superficie_m2: 50, umbral: 30, mapa: 'sueldo_necesario', fuentes: ['mivau_serpavi'] },
      smi: { anio: 2024, secciones: 26137, pct_30: 48.4, pct_40: 24.7, pct_30_real: 85.1, pct_40_real: 60.2, superficie_m2: 50, ficha: 'tartera', neto_mensual: 1237.4, fuentes: ['mivau_serpavi'] },
      sobrecarga: { anio: 2025, total: 7.2, alquiler_mercado: null, fuentes: ['ine_ecv'] },
      nuevos: { anio: 2025, cataluna: 861, valenciana: 873, euskadi: 869, mapa: 'alquiler_mes_nuevos', familia: 'entrar', fuentes: ['incasol_fianzas', 'gva_fianzas', 'gv_emal'] },
    },
  };
  const cartas = portada.cartasDe(datos);
  assert.deepEqual(cartas.map((c) => c.id), ['sueldo', 'nuevos', 'smi']);
  assert.equal(cartas[0].enlace, 'mapa.html?mapa=sueldo_necesario&anio=2024');
  // Indicador 44: los contratos nuevos, de la familia «entrar», detrás del sueldo y con su mapa
  assert.equal(cartas[1].enlace, 'mapa.html?mapa=alquiler_mes_nuevos&anio=2025');
  assert.equal(cartas[1].familia, 'entrar');
  assert.deepEqual(cartas[1].valores.euskadi, ['numero', 869]);
  assert.equal(cartas[2].enlace, 'sueldo.html?ficha=tartera&anio=2024');
  assert.deepEqual(portada.cartasDe({ cartas: { nuevos: { ...datos.cartas.nuevos, valenciana: null } } }), []);
  assert.deepEqual(portada.cartasDe(null), []);
  assert.deepEqual(portada.cartasDe({ cartas: { smi: { anio: 2024 } } }), []);
  // Tarea 40: sin la cifra de al lado (el mínimo de 50 m², o el salario mínimo con el alquiler real), la carta no sale
  const sinMinimo = { cartas: { sueldo: { ...datos.cartas.sueldo, minimo: null }, smi: { ...datos.cartas.smi, pct_40_real: undefined } } };
  assert.deepEqual(portada.cartasDe(sinMinimo), []);
});

test('cartas: cada texto tiene sus marcas en los dos idiomas', () => {
  for (const idioma of ['es', 'en']) {
    const dic = leerJson('web', 'i18n', `${idioma}.json`);
    const marcas = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort();
    assert.deepEqual(marcas(dic.portada.cartas.sueldo.texto), ['anio', 'mediana', 'minimo', 'p10', 'p90', 'superficie', 'umbral']);
    assert.deepEqual(marcas(dic.portada.cartas.smi.texto), ['anio', 'neto', 'pct30', 'pct30real', 'pct40', 'pct40real', 'superficie']);
    assert.deepEqual(marcas(dic.portada.cartas.sobrecarga.texto), ['anio', 'mercado', 'total']);
    assert.deepEqual(marcas(dic.portada.cartas.nuevos.texto), ['anio', 'cataluna', 'euskadi', 'valenciana']);
  }
});

test('centro: la cifra del salario mínimo con el alquiler real, «N de cada 10» cerca de una decena; sin dato, el lema', () => {
  const con = (pct30real) => ({ cartas: { smi: { anio: 2024, pct_30_real: pct30real } } });
  assert.deepEqual(portada.cifraCentro(con(89.9)), { clave: 'decimos', anio: 2024, n: 9 });
  assert.deepEqual(portada.cifraCentro(con(87.6)), { clave: 'decimos', anio: 2024, n: 9 });
  assert.deepEqual(portada.cifraCentro(con(12.4)), { clave: 'decimos', anio: 2024, n: 1 });
  assert.deepEqual(portada.cifraCentro(con(87.5)), { clave: 'porcentaje', anio: 2024, pct: 87.5 });
  assert.deepEqual(portada.cifraCentro(con(96)), { clave: 'porcentaje', anio: 2024, pct: 96 });
  assert.deepEqual(portada.cifraCentro(con(1.5)), { clave: 'porcentaje', anio: 2024, pct: 1.5 });
  for (const sin of [null, {}, { cartas: {} }, con(null), { cartas: { smi: { pct_30_real: 89.9 } } }]) assert.equal(portada.cifraCentro(sin), null);
  // El lema se queda en el HTML (sin JavaScript o sin datos) en el mismo elemento
  const centro = leerTexto('web', 'tablero.html').split('<section class="portada-centro"')[1].split('</section>')[0];
  assert.match(centro, /<p id="portada-cifra" class="portada-lema" data-i18n="sitio\.lema">/);
  for (const idioma of ['es', 'en']) {
    const c = leerJson('web', 'i18n', `${idioma}.json`).portada.cifra;
    assert.match(c.decimos, /\{n\}/, idioma);
    assert.match(c.decimos, /\{anio\}/, idioma);
    assert.match(c.porcentaje, /\{pct\}/, idioma);
    assert.match(c.porcentaje, /\{anio\}/, idioma);
  }
  // Con los datos reales, la cifra es la de la carta
  if (existsSync(join(raiz, 'web', 'datos', 'portada.json'))) {
    const real = leerJson('web', 'datos', 'portada.json');
    const c = portada.cifraCentro(real);
    assert.ok(c, 'portada.json trae la cifra');
    assert.equal(c.anio, real.cartas.smi.anio);
  }
});

test('la cuenta de la portada: la misma que la segunda frase del resumen del mapa con «Tu ficha»', () => {
  const m = {
    indicadores: {
      alquiler_m2: { anios: [2023, 2024], variantes: { VU: 'alquiler_m2_vu' } },
      alquiler_m2_vu: { anios: [2024], por_defecto: 'alquiler_m2' },
      alquiler_mes: { anios: [2022, 2023, 2024] },
    },
  };
  const s = portada.seriesCuenta(m);
  assert.equal(s.periodo, 2024);
  assert.deepEqual(s.pedidos, [['alquiler_m2', 2024], ['alquiler_mes', 2024]]);
  assert.equal(portada.seriesCuenta({ indicadores: { alquiler_m2: { anios: [2024] } } }), null);
  assert.equal(portada.seriesCuenta(null), null);
  // Tres secciones con los dos alquileres, una sin el mensual y otra sin el de m²
  const secciones = ['a', 'b', 'c', 'd', 'e'];
  const columnas = {
    alquiler_m2: { valores: [10, 10, 10, 10, null] },
    alquiler_mes: { valores: [400, 450, 451, null, 300] },
  };
  // 1.500 € en 12 pagas; umbral del 30 %: caben 400 y 450, no 451
  assert.deepEqual(portada.cuentaIngresos(1500, secciones, columnas), { con: 3, caben: 2, proporcion: 2 / 3 });
  const calculo = sueldo.calculoLlega({ ficha: 'peon', perfiles: {}, sueldo: { neto: 1500, pagas: 12 }, superficie: 50 });
  assert.deepEqual(portada.cuentaIngresos(1500, secciones, columnas),
    sueldo.resumenLlegaReal(calculo, secciones, (serie, i) => columnas[serie].valores[i], 0.3));
  assert.equal(portada.cuentaIngresos(1500, ['e'], { alquiler_m2: { valores: [null] }, alquiler_mes: { valores: [300] } }), null);
  // Textos: el resultado con sus marcas y la frase fija, en los dos idiomas; el campo pide ingresos
  for (const idioma of ['es', 'en']) {
    const p = leerJson('web', 'i18n', `${idioma}.json`).portada;
    const marcas = [...p.cuenta.resultado.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort();
    assert.deepEqual(marcas, ['caben', 'neto', 'pct', 'total', 'umbral'], idioma);
    for (const k of ['nota', 'sin_datos', 'error']) assert.ok(p.cuenta[k], `${idioma}: portada.cuenta.${k}`);
    assert.doesNotMatch(p.sueldo_error, /sueldo|pay\b/i, idioma);
  }
  const html = leerTexto('web', 'tablero.html');
  assert.match(html, /<span id="portada-cuenta" class="portada-cuenta" aria-live="polite"><\/span>/);
  assert.match(html, /<span data-i18n="interfaz\.sueldo\.neto">Ingresos netos al mes<\/span>/);
});

test('la cuenta de la portada con los datos reales: 1.500 € como el mapa', () => {
  if (!existsSync(join(raiz, 'web', 'datos', 'manifiesto.json'))) return;
  const m = leerJson('web', 'datos', 'manifiesto.json');
  if (m.ejemplo) return;
  const s = portada.seriesCuenta(m);
  assert.ok(s);
  const secciones = leerJson('web', ...m.secciones.split('/'));
  const columnas = Object.fromEntries(s.pedidos.map(([serie, p]) => {
    const ruta = m.indicadores[serie].ruta.replaceAll('{nivel}', 'sc').replaceAll('{anio}', p);
    const { v } = leerJson('web', ...ruta.split('/'));
    return [serie, { valores: v.map((x) => (x === null ? null : x / m.codificacion.escala)) }];
  }));
  const r = portada.cuentaIngresos(1500, secciones, columnas, s.serie);
  assert.ok(r.con > 0 && r.caben <= r.con);
  // Con el salario mínimo del año, la cuenta da el complemento de la cifra del centro (la carta)
  if (existsSync(join(raiz, 'web', 'datos', 'portada.json'))) {
    const smi = leerJson('web', 'datos', 'portada.json').cartas.smi;
    if (smi?.anio === s.periodo && smi.neto_mensual) {
      const conSmi = portada.cuentaIngresos(smi.neto_mensual, secciones, columnas, s.serie);
      assert.equal(Number((100 * (1 - conSmi.proporcion)).toFixed(1)), smi.pct_30_real);
    }
  }
});

test('dado: una sección con dato, al azar', () => {
  const secciones = ['a', 'b', 'c', 'd'];
  const estados = Uint8Array.from([3, 0, 2, 0]);
  assert.equal(portada.seccionAlAzar(secciones, estados, 0, () => 0), 'b');
  assert.equal(portada.seccionAlAzar(secciones, estados, 0, () => 0.99), 'd');
  assert.equal(portada.seccionAlAzar(secciones, Uint8Array.from([3, 3, 3, 3]), 0), null);
});

// 29-nov-2026: el dado abre «Mapa» (mapa.html?seccion=…), que abre con el alquiler mensual: la sección,
// con dato en esa serie y en su último periodo; sin ese mapa en el manifiesto, el del sueldo
test('dado: la serie del mapa con que abre «Mapa» (el alquiler mensual), en su último periodo', () => {
  const indicadores = { alquiler_mes: { periodos: [2022, 2023, 2024] }, renta_hogar: { periodos: [2021, 2022] } };
  const m = { indicadores, mapas: { sueldo_necesario: { base: 'alquiler_mes' }, alquiler_mes: { base: 'alquiler_mes' }, renta_hogar: { base: 'renta_hogar' } } };
  assert.deepEqual(portada.serieDado(m), { serie: 'alquiler_mes', periodo: 2024 });
  const sinAlquiler = { indicadores, mapas: { renta_hogar: { base: 'renta_hogar' } } };
  assert.deepEqual(portada.serieDado(sinAlquiler), { serie: 'renta_hogar', periodo: 2022 });
  assert.equal(portada.serieDado(null), null);
});

// --- Estado, comparador y cálculo por niveles (tarea 26) ---------------------------------------

test('estado: el territorio elegido entra en la URL validado', () => {
  assert.deepEqual(leerEstado('?territorio=municipio:28079'), { territorio: 'municipio:28079' });
  assert.deepEqual(leerEstado('?territorio=provincia:28&territorio=x'), { territorio: 'provincia:28' });
  assert.deepEqual(leerEstado('?territorio=ccaa:13'), { territorio: 'ccaa:13' });
  for (const malo of ['municipio:28', 'provincia:280', 'sc:2807901001', 'ccaa:1', 'pais:00', 'municipio:2807a']) {
    assert.deepEqual(leerEstado(`?territorio=${malo}`), {}, malo);
  }
  assert.equal(consulta({ territorio: 'municipio:28079', comparar: 'provincia' }), '?comparar=provincia&territorio=municipio:28079');
  assert.deepEqual(leerTerritorio('municipio:28079'), { nivel: 'municipio', codigo: '28079' });
  assert.equal(leerTerritorio('municipio:1'), null);
  assert.equal(territorioATexto('ccaa', '13'), 'ccaa:13');
});

test('comparador: un territorio se compara con los que lo contienen', () => {
  const territorios = { ccaa_de_provincia: { 28: '13' } };
  assert.deepEqual(nivelesSuperiores('municipio'), ['provincia', 'ccaa', 'nacional']);
  assert.deepEqual(nivelesSuperiores('ccaa'), ['nacional']);
  assert.deepEqual(codigoComparado('28079', 'provincia', territorios, 'municipio'), { nivel: 'provincia', codigo: '28' });
  assert.deepEqual(codigoComparado('28079', 'ccaa', territorios, 'municipio'), { nivel: 'ccaa', codigo: '13' });
  assert.deepEqual(codigoComparado('28', 'ccaa', territorios, 'provincia'), { nivel: 'ccaa', codigo: '13' });
  assert.deepEqual(codigoComparado('13', 'nacional', territorios, 'ccaa'), { nivel: 'nacional', codigo: '00' });
  assert.equal(codigoComparado('13', 'ccaa', territorios, 'ccaa'), null);
  assert.equal(codigoComparado('28079', 'distrito', territorios, 'municipio'), null);
  assert.equal(codigoComparado('28079', '2807901001', territorios, 'municipio'), null);
  // La sección, como antes
  assert.deepEqual(codigoComparado('2807901001', 'distrito', territorios), { nivel: 'distrito', codigo: '2807901' });
});

test('«¿te llega?» por niveles: en una comunidad, sin ingreso provincial', () => {
  const perfiles = {
    mochila: { nivel: 'provincia', neto_mensual: { 13: 900, 28: 1400 } },
    tartera: { nivel: 'nacional', neto_mensual: { '00': 1237.4 } },
  };
  const x = () => 10;
  const enMunicipio = sueldo.calculoLlega({ ficha: 'mochila', perfiles, superficie: 50, nivel: 'municipio' });
  assert.equal(enMunicipio.calcular('28079', x).ingreso, 1400);
  const enCcaa = sueldo.calculoLlega({ ficha: 'mochila', perfiles, superficie: 50, nivel: 'ccaa' });
  assert.equal(enCcaa.calcular('13', x), null);           // no toma la provincia 13 (Ciudad Real)
  assert.equal(enCcaa.ingreso('13', x), null);
  assert.equal(enCcaa.expresion('ccaa').valido[2][1], 0);
  // El color de la capa de comunidades con la ficha de la sección (sin nivel), también sin ingreso
  const deSeccion = sueldo.calculoLlega({ ficha: 'mochila', perfiles, superficie: 50 });
  assert.equal(deSeccion.expresion('ccaa', 'ccaa').valido[2][1], 0);
  assert.notEqual(deSeccion.expresion('seccion').valido[2][1], 0);
  const tartera = sueldo.calculoLlega({ ficha: 'tartera', perfiles, superficie: 50, nivel: 'ccaa' });
  assert.equal(tartera.calcular('13', x).ingreso, 1237.4);   // la nacional vale en cualquier nivel
});

test('nombres de un territorio y los que lo contienen (ficha y etiqueta)', () => {
  const territorios = {
    municipio: { 28079: 'Madrid' }, provincia: { 28: 'Madrid', 15: 'Coruña, A' }, ccaa: { 13: 'Madrid, Comunidad de', 12: 'Galicia' },
    ccaa_de_provincia: { 28: '13', 15: '12' },
  };
  assert.deepEqual(nombresTerritorio('municipio', '28079', territorios).map((x) => x.nombre), ['Madrid', 'Madrid', 'Comunidad de Madrid']);
  assert.deepEqual(nombresTerritorio('provincia', '15', territorios).map((x) => [x.nivel, x.nombre]), [['provincia', 'A Coruña'], ['ccaa', 'Galicia']]);
  assert.deepEqual(nombresTerritorio('ccaa', '12', territorios).map((x) => x.nombre), ['Galicia']);
});

test('descargas: con las comunidades a la vista, el CSV sale por comunidad si la serie la tiene', () => {
  assert.equal(exportar.nivelParaExportar('ccaa', ['sc', 'distrito', 'municipio', 'provincia', 'ccaa']), 'ccaa');
  assert.equal(exportar.nivelParaExportar('ccaa', ['sc', 'municipio']), 'municipio');
  assert.equal(exportar.nivelParaExportar('provincia', ['sc', 'provincia', 'ccaa']), 'provincia');
});

// --- 14 pagas y segundo sueldo en la ficha (F3) ---------------------------------------------

test('ficha: el ingreso de «Tu ficha» desglosado y el sueldo necesario en 14 pagas y entre dos', async () => {
  const { cargarIdioma } = await modulo('web/js/i18n.js').catch(() => ({}));
  const dic = leerJson('web', 'i18n', 'es.json');
  // Traductor mínimo con el diccionario real (cargarIdioma usa fetch)
  const t = (clave, valores = {}) => clave.split('.').reduce((n, p) => n?.[p], dic).replace(/\{(\w+)\}/g, (m, k) => (k in valores ? valores[k] : m));
  t.numero = (x) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' }).format(x);
  assert.ok(cargarIdioma);
  const ingreso = (s) => sueldo.ingresoPeon(s);
  const s12 = { neto: 1500, pagas: 12, segundo: null };
  const s14 = { neto: 1500, pagas: 14, segundo: null };
  const s14b = { neto: 1500, pagas: 14, segundo: 900 };
  assert.equal(textoIngresoPeon(t, s12, ingreso(s12)), 'Tu ingreso: 1.500 € al mes.');
  assert.equal(textoIngresoPeon(t, s14, ingreso(s14)), 'Tu ingreso: 1.500 € × 14 pagas ÷ 12 = 1.750 € al mes.');
  assert.equal(textoIngresoPeon(t, s14b, ingreso(s14b)), 'Tu ingreso: (1.500 € + 900 € del segundo ingreso) × 14 pagas ÷ 12 = 2.800 € al mes.');
  assert.equal(textoIngresoPeon(t, null, 1000), null);
  const eq = equivalenciasSueldo(1400);
  assert.equal(eq.paga14, 1200);
  assert.equal(eq.cadaUno, 700);
  assert.equal(equivalenciasSueldo(null), null);
  // Entre dos sueldos, la vivienda de dos: 70 m² por defecto y cambiable (pregunta 43 h)
  const dos = equivalenciasSueldo(1400, { base: 1000, superficie: 50 });
  assert.equal(dos.superficieDos, 70);
  assert.equal(dos.cadaUno, 700);
  assert.equal(equivalenciasSueldo(1400, { base: 1000, superficie: 50, superficieDos: 90 }).cadaUno, 900);
  assert.equal(equivalenciasSueldo(1400, { base: 1000, superficie: 50, superficieDos: 60 }).superficieDos, null);
  assert.equal(equivalenciasSueldo(1400, { base: 1000, superficie: 50, superficieDos: 60 }).cadaUno, 700);
  for (const idioma of ['es', 'en']) {
    const f = leerJson('web', 'i18n', `${idioma}.json`).interfaz.ficha;
    assert.match(f.dos_sueldos_m2, /\{superficie\}/);
    assert.ok(f.dos_sueldos_superficie);
  }
  for (const idioma of ['es', 'en']) {
    const d = leerJson('web', 'i18n', `${idioma}.json`).interfaz.ficha.ingreso_peon;
    assert.deepEqual(Object.keys(d).sort(), ['12', '12_segundo', '14', '14_segundo']);
  }
});

test('decisiones del 23-nov-2026: desde la portada, el resumen del mapa abre con la cifra del alquiler real', () => {
  const estado = readFileSync(join(process.cwd(), 'web', 'js', 'estado.js'), 'utf8');
  assert.match(estado, /desdePortada: p\.get\('desde'\) === 'portada'/);
  const principal = readFileSync(join(process.cwd(), 'web', 'js', 'principal.js'), 'utf8');
  assert.match(principal, /let desdePortada = Boolean\(sueldo\?\.desdePortada\);/);
  const juego = readFileSync(join(process.cwd(), 'web', 'js', 'juego.js'), 'utf8');   // tarea 67: «Tu sueldo», en juego.js
  assert.match(juego, /if \('sueldo' in cambio \|\| 'ficha' in cambio\) api\.ponerDesdePortada\(false\);/);
  assert.match(principal, /if \(desdePortada && real && estado\.ficha === 'peon' && !conGastos\) \{/);
  for (const idioma of ['es', 'en']) {
    const d = JSON.parse(readFileSync(join(process.cwd(), 'web', 'i18n', `${idioma}.json`), 'utf8'));
    assert.ok(d.interfaz.sueldo.resumen_real_primero.includes('{pct}') && d.interfaz.sueldo.resumen_minimo_despues.includes('{vivienda}'));
  }
});

// --- Casillas de una capa apagada (revisión del 23-nov, B6; decisión del autor, 29-nov-2026, opción A) ---

// DOM mínimo para apagarCasillasSinMapa(): elementos con clases, dataset, atributos e hijos, y los
// selectores «:scope > etiqueta|.clase», con «:not(.clase)» y «[data-x]» opcionales.
class Elemento {
  constructor(etiqueta, { clases = [], dataset = {}, atributos = {}, texto = '' } = {}) {
    this.etiqueta = etiqueta;
    this.clases = new Set(clases);
    this.dataset = { ...dataset };
    this.atributos = { ...atributos };
    this.hijos = texto ? [texto] : [];
    this.padre = null;
    this.ownerDocument = { createElement: (e) => new Elemento(e) };
    this.classList = { add: (c) => this.clases.add(c), contains: (c) => this.clases.has(c) };
  }
  get className() { return [...this.clases].join(' '); }
  set className(v) { this.clases = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get textContent() { return this.hijos.map((h) => (typeof h === 'string' ? h : h.textContent)).join(''); }
  set textContent(v) { this.hijos = [String(v)]; }
  get childNodes() { return [...this.hijos]; }
  getAttribute(a) { return this.atributos[a] ?? null; }
  append(...nodos) { for (const n of nodos) { if (typeof n !== 'string') n.padre = this; this.hijos.push(n); } }
  replaceWith(...nodos) {
    const i = this.padre.hijos.indexOf(this);
    for (const n of nodos) if (typeof n !== 'string') n.padre = this.padre;
    this.padre.hijos.splice(i, 1, ...nodos);
  }
  querySelectorAll(selector) {
    const p = /^:scope > (\.?[a-z-]+)(?::not\(\.([a-z-]+)\))?(?:\[data-([a-z-]+)\])?$/.exec(selector);
    if (!p) throw new Error(`selector sin soporte: ${selector}`);
    const [, base, sin, dato] = p;
    const clave = dato?.replace(/-([a-z])/g, (_, l) => l.toUpperCase());
    return this.hijos.filter((h) => typeof h !== 'string'
      && (base.startsWith('.') ? h.clases.has(base.slice(1)) : h.etiqueta === base)
      && (!sin || !h.clases.has(sin)) && (!clave || clave in h.dataset));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
}

// El tablero de tablero.html con el DOM mínimo
function tableroFalso() {
  const html = leerTexto('web', 'tablero.html');
  const bloque = html.split('<!-- casillas:inicio')[1].split('<!-- casillas:fin -->')[0];
  const tablero = new Elemento('ol', { clases: ['casillas'] });
  for (const [, clases, id, atributos, cuerpo] of bloque.matchAll(/<li class="([^"]+)" data-casilla="([^"]+)"([^>]*)>(.*?)<\/li>/g)) {
    const ayuda = (l) => new RegExp(`data-ayuda-${l}="([^"]*)"`).exec(atributos)?.[1];
    const li = new Elemento('li', { clases: clases.split(' '), dataset: { casilla: id, ayudaEs: ayuda('es'), ayudaEn: ayuda('en') } });
    const texto = /data-texto-es="([^"]+)"/.exec(cuerpo)?.[1] ?? '';
    const span = new Elemento('span', { clases: ['casilla-texto'], texto });
    const href = /<a href="([^"]+)"/.exec(cuerpo)?.[1];
    if (href) {
      const a = new Elemento('a', { atributos: { href } });
      a.append(span);
      li.append(a);
    } else li.append(span);
    tablero.append(li);
  }
  return tablero;
}

const tFalso = (idioma = 'es') => {
  const d = leerJson('web', 'i18n', `${idioma}.json`);
  return (clave) => clave.split('.').reduce((o, k) => o?.[k], d) ?? clave;
};

test('casillas de una capa apagada: el mapa de cada enlace', () => {
  assert.equal(portada.mapaDeEnlace('mapa.html?mapa=precio_escriturado_m2'), 'precio_escriturado_m2');
  assert.equal(portada.mapaDeEnlace('mapa.html?mapa=zona_tensionada&amp;vista=5.20/40.20000/-3.70000'), 'zona_tensionada');
  assert.equal(portada.mapaDeEnlace('mapa.html?idioma=en&mapa=alquiler_mes#tu-sueldo'), 'alquiler_mes');
  assert.equal(portada.mapaDeEnlace('mapa.html?ficha=llave'), null);
  assert.equal(portada.mapaDeEnlace('mapa.html#tu-sueldo'), null);
  assert.equal(portada.mapaDeEnlace('reglas.html'), null);
  assert.equal(portada.mapaDeEnlace(null), null);
});

test('casillas de una capa apagada: sin su mapa en el manifiesto, «próximamente» sin enlace y con la ayuda «Próximamente.»', () => {
  const t = tFalso('es');
  const todos = new Set(casillasHtml().map((c) => portada.mapaDeEnlace(c.href)).filter(Boolean));
  assert.ok(todos.has('precio_escriturado_m2'), 'la casilla «Notaría» enlaza con el mapa del Notariado');
  const conTodos = Object.fromEntries([...todos].map((id) => [id, {}]));
  // Con todos los mapas, ninguna cambia
  let tablero = tableroFalso();
  const antes = tablero.querySelectorAll(':scope > .casilla:not(.casilla-inactiva)').length;
  assert.deepEqual(portada.apagarCasillasSinMapa(tablero, conTodos, t), []);
  assert.equal(tablero.querySelectorAll(':scope > .casilla:not(.casilla-inactiva)').length, antes);
  // Sin el mapa del Notariado (la capa apagada), «Notaría» pasa a «próximamente»; las demás, igual
  const { precio_escriturado_m2: _, ...sinNotariado } = conTodos;
  tablero = tableroFalso();
  assert.deepEqual(portada.apagarCasillasSinMapa(tablero, sinNotariado, t), ['notaria']);
  const notaria = tablero.hijos.find((li) => li.dataset.casilla === 'notaria');
  assert.ok(notaria.classList.contains('casilla-inactiva'));
  assert.equal(notaria.querySelector(':scope > a'), null, 'sin enlace');
  assert.equal(notaria.querySelector(':scope > .casilla-texto')?.textContent, 'Notaría', 'el nombre se queda');
  const pronto = notaria.querySelector(':scope > .casilla-pronto');
  assert.equal(pronto?.textContent, 'próximamente');
  assert.equal(pronto.dataset.i18n, 'portada.proximamente');   // traducirPagina() lo cambia de idioma
  assert.equal(notaria.dataset.capaApagada, 'precio_escriturado_m2');
  assert.equal(notaria.dataset.ayudaEs, 'Próximamente.');
  assert.equal(tablero.querySelectorAll(':scope > .casilla:not(.casilla-inactiva)').length, antes - 1);
  // Las que ya eran inactivas no se tocan, y las que no llevan `mapa=` (fichas, anclas, otras páginas) tampoco
  const fichaLlave = tablero.hijos.find((li) => li.querySelector(':scope > a')?.getAttribute('href') === 'sueldo.html?ficha=llave');
  assert.ok(fichaLlave && !fichaLlave.classList.contains('casilla-inactiva'));
  // Una segunda pasada no la vuelve a convertir
  assert.deepEqual(portada.apagarCasillasSinMapa(tablero, sinNotariado, t), []);
  // Genérico: sin el de los pisos turísticos, esa casilla también
  const { viviendas_turisticas: __, ...sinVut } = conTodos;
  assert.deepEqual(portada.apagarCasillasSinMapa(tableroFalso(), sinVut, t), ['pisos_turisticos']);
  // Sin manifiesto (no cargó), nada
  assert.deepEqual(portada.apagarCasillasSinMapa(tableroFalso(), null, t), []);
});

test('casillas de una capa apagada: la ayuda en inglés, «Coming soon.»; en el código, tras el manifiesto y en cada pintado', () => {
  const t = tFalso('en');
  const { precio_escriturado_m2: _, ...mapas } = Object.fromEntries(casillasHtml().map((c) => [portada.mapaDeEnlace(c.href), {}]));
  const tablero = tableroFalso();
  portada.apagarCasillasSinMapa(tablero, mapas, t);
  const notaria = tablero.hijos.find((li) => li.dataset.casilla === 'notaria');
  assert.equal(notaria.dataset.ayudaEn, 'Coming soon.');
  assert.equal(notaria.querySelector(':scope > .casilla-pronto').textContent, 'coming soon');
  for (const idioma of ['es', 'en']) assert.ok(leerJson('web', 'i18n', `${idioma}.json`).portada.ayuda_proximamente, idioma);
  const js = leerTexto('web', 'js', 'portada.js');
  const iniciar = js.split('async function iniciar(')[1];
  assert.match(iniciar, /m = await cargarManifiesto\(\);[\s\S]*apagarCasillasSinMapa\(document\.querySelector\('\.casillas'\), m\.mapas, t\);[\s\S]*pintar\(\);/);
  assert.match(js.split('function pintar(')[1].split('\n}\n')[0], /pintarCasillasApagadas\(document\.querySelector\('\.casillas'\), t\);/);
});

test('casillas de una capa apagada: con la capa del Notariado apagada, el manifiesto unido no trae el mapa de «Notaría»', async () => {
  const { unirCapas } = await modulo('web/js/datos.js');
  const ruta = join(raiz, 'web', 'datos', 'notariado', 'manifiesto.json');
  if (!existsSync(ruta) || !existsSync(join(raiz, 'web', 'datos', 'manifiesto.json'))) return;
  const base = leerJson('web', 'datos', 'manifiesto.json');
  const capa = leerJson('web', 'datos', 'notariado', 'manifiesto.json');
  const t = tFalso('es');
  if (capa.activa && capa.mapas?.precio_escriturado_m2) {
    assert.deepEqual(portada.apagarCasillasSinMapa(tableroFalso(), unirCapas(base, [capa]).mapas, t), []);
  }
  assert.ok(portada.apagarCasillasSinMapa(tableroFalso(), unirCapas(base, [{ ...capa, activa: false }]).mapas, t).includes('notaria'));
});
