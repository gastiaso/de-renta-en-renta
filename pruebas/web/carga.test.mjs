// Carga inicial del mapa (tarea 62). Lógica sin DOM y comprobaciones sobre los ficheros de la web:
//   - mapa.html y sueldo.html llevan un modulepreload por cada módulo que importa su controlador (js/atlas.js y
//     js/juego.js, con el núcleo, js/principal.js), ni más ni menos, después del mapa de importaciones; cada una,
//     solo lo suyo (tarea 67);
//   - la cabecera de las dos pide el diccionario y los manifiestos (rendimiento, 28-nov-2026), que
//     i18n.js y datos.js recogen una vez; los valores de una serie, a la vez que su índice;
//   - la ficha de una sección sale del fichero de su municipio o, en los municipios partidos, del de
//     su distrito; sin las claves nuevas en el manifiesto (datos de la v1.1.0, la muestra), como antes;
//   - el zoom desde el que se piden las secciones y la banda de la llave con los cuartiles del manifiesto;
//   - con la exportación del pipeline: los ficheros partidos existen, traen los contratos y el margen,
//     y los cuartiles del manifiesto son los que la web calcula con los valores de las secciones.
//   - tablero.html lleva un modulepreload por módulo de la portada y un prefetch por lo que solo usan mapa.html
//     y sueldo.html (rendimiento, 28-nov-2026).
// Se ejecutan desde la raíz del proyecto, sin paquetes:
//   node --test pruebas/web/carga.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();
const modulo = (ruta) => import(pathToFileURL(join(raiz, ruta)).href);
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');
const leer = (...ruta) => JSON.parse(leerTexto(...ruta));

// Módulos que importa un módulo de web/, de forma estática, con los suyos (rutas relativas a web/;
// «maplibre-gl», la del mapa de importaciones).
function importaciones(ruta, vistos = new Set()) {
  const texto = leerTexto('web', ruta);
  const re = /^\s*(?:import|export)\s[^;]*?from\s+['"]([^'"]+)['"]/gms;
  for (const [, especificador] of texto.matchAll(re)) {
    const destino = especificador === 'maplibre-gl'
      ? 'vendor/maplibre-gl/maplibre-gl.mjs'
      : posix.join(posix.dirname(ruta), especificador);
    if (vistos.has(destino)) continue;
    vistos.add(destino);
    if (!destino.startsWith('vendor/')) importaciones(destino, vistos);
  }
  return vistos;
}

const PAGINAS = { 'mapa.html': 'js/atlas.js', 'sueldo.html': 'js/juego.js' };   // tarea 67

test('mapa.html y sueldo.html: un modulepreload por módulo que importa su controlador, después del mapa de importaciones', () => {
  for (const [pagina, entrada] of Object.entries(PAGINAS)) {
    const html = leerTexto('web', pagina);
    const precargas = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((x) => x[1]);
    const esperadas = importaciones(entrada);
    assert.equal(new Set(precargas).size, precargas.length, `${pagina}: sin repetidos`);
    assert.deepEqual([...precargas].sort(), [...esperadas].sort(), pagina);
    assert.ok(esperadas.size > 20, `${pagina}: el grafo de importaciones se ha leído`);
    assert.ok(esperadas.has('js/principal.js'), `${pagina}: el núcleo`);
    assert.ok(html.includes(`<script type="module" src="${entrada}"></script>`), `${pagina}: su controlador`);
    assert.ok(html.indexOf('type="importmap"') < html.indexOf('rel="modulepreload"'), `${pagina}: el mapa de importaciones, antes`);
    for (const ruta of precargas) assert.ok(existsSync(join(raiz, 'web', ruta)), ruta);
  }
});

// Tarea 67 (decisiones del autor del 18-dic-2026): cada página carga solo lo suyo y las dos comparten el núcleo.
test('cada página, solo lo suyo: el atlas sin lo del juego y el juego sin la tabla; el núcleo, sin ninguno de los dos', () => {
  const nucleo = importaciones('js/principal.js');
  const atlas = importaciones('js/atlas.js');
  const juego = importaciones('js/juego.js');
  const delJuego = ['js/panel_sueldo.js', 'js/compartir.js', 'js/aviso_imagen.js', 'js/historias.js', 'js/panel_historia.js'];
  for (const x of [...delJuego, 'js/tabla_vista.js']) assert.ok(!nucleo.has(x), `el núcleo no importa ${x}`);
  for (const x of delJuego) {
    assert.ok(!atlas.has(x), `mapa.html no carga ${x}`);
    assert.ok(juego.has(x), `sueldo.html carga ${x}`);
  }
  assert.ok(!atlas.has('js/tabla_vista.js') && !juego.has('js/tabla_vista.js'), '«Ver como tabla», solo al pulsar (import() del núcleo)');
  for (const x of nucleo) assert.ok(atlas.has(x) && juego.has(x), `${x}, en las dos`);
  assert.deepEqual([...atlas].filter((x) => !nucleo.has(x)).sort(), ['js/principal.js'], 'el atlas no trae más que el núcleo');
});

// Rendimiento (28-nov-2026): el diccionario y los manifiestos se piden desde la cabecera de mapa.html y
// sueldo.html, sin esperar a los módulos; i18n.js y datos.js recogen esas respuestas una sola vez.
test('mapa.html y sueldo.html: la cabecera pide ya el diccionario y los manifiestos, con las rutas de i18n.js y datos.js', async () => {
  const { CAPAS } = await modulo('web/js/datos.js');
  for (const pagina of Object.keys(PAGINAS)) {
    const html = leerTexto('web', pagina);
    const guion = html.match(/<script>\s*window\.__precarga = [\s\S]*?<\/script>/)?.[0];
    assert.ok(guion, `${pagina}: el guion de la cabecera`);
    assert.ok(html.indexOf('window.__precarga') < html.indexOf('rel="modulepreload"'), `${pagina}: antes de los módulos`);
    for (const ruta of ['datos/manifiesto.json', ...CAPAS]) assert.ok(guion.includes(`'${ruta}': pedir('${ruta}', sinCache)`), ruta);
    assert.ok(guion.includes('[`i18n/${idioma}.json`]: pedir(`i18n/${idioma}.json`)'), 'el diccionario del idioma de la dirección');
  }
});

test('precarga de la cabecera: el manifiesto y el diccionario la usan una vez; sin ella o si falló, se piden', async () => {
  const { cargarManifiesto, CAPAS } = await modulo('web/js/datos.js');
  const { cargarIdioma } = await modulo('web/js/i18n.js');
  const fetchAntes = globalThis.fetch;
  const pedidas = [];
  const respuesta = (x) => new Response(JSON.stringify(x));
  globalThis.fetch = async (ruta) => { pedidas.push(ruta); return respuesta(ruta.startsWith('i18n/') ? { sitio: { titulo: 'red' } } : { capa: 'x', activa: false }); };
  try {
    globalThis.__precarga = {
      'datos/manifiesto.json': Promise.resolve(respuesta({ version: 'precargado', mapas: {}, indicadores: {} })),
      'i18n/en.json': Promise.resolve(respuesta({ sitio: { titulo: 'precargado' } })),
    };
    assert.equal((await cargarManifiesto({ local: false })).version, 'precargado');
    assert.deepEqual([...pedidas].sort(), [...CAPAS].sort(), 'el manifiesto no se vuelve a pedir; las capas, sí');
    assert.equal('datos/manifiesto.json' in globalThis.__precarga, false, 'una sola vez');
    assert.equal((await cargarIdioma('en'))('sitio.titulo'), 'precargado');
    // Si la petición de la cabecera falló (null), se pide como siempre
    pedidas.length = 0;
    globalThis.__precarga = { 'datos/manifiesto.json': Promise.resolve(null) };
    await cargarManifiesto({ local: false });
    assert.ok(pedidas.includes('datos/manifiesto.json'), 'pedido de nuevo');
    // Con `leer` propio (las pruebas), nunca la precarga
    globalThis.__precarga = { 'datos/manifiesto.json': Promise.resolve(respuesta({ version: 'no' })) };
    const m = await cargarManifiesto({ local: false, leer: async () => respuesta({ version: 'leer', ejemplo: true }) });
    assert.equal(m.version, 'leer');
    assert.ok('datos/manifiesto.json' in globalThis.__precarga, 'la precarga sigue sin usar');
  } finally {
    globalThis.fetch = fetchAntes;
    delete globalThis.__precarga;
  }
});

test('t.periodo: los meses escritos en los dos idiomas, con el formato creado al primer uso; un año, tal cual', async () => {
  const { cargarIdioma } = await modulo('web/js/i18n.js');
  const fetchAntes = globalThis.fetch;
  globalThis.fetch = async () => new Response('{}');
  try {
    const es = await cargarIdioma('es');
    const en = await cargarIdioma('en');
    assert.equal(es.periodo(2024), '2024');
    assert.equal(es.periodo('2024-11'), 'noviembre de 2024');
    assert.equal(en.periodo('2024-11'), 'November 2024');
    assert.equal(es.periodo('2025-01'), 'enero de 2025');
    assert.equal(es.periodo(null), '');
  } finally {
    globalThis.fetch = fetchAntes;
  }
  assert.match(leerTexto('web', 'js', 'i18n.js'), /meses \?\?= new Intl\.DateTimeFormat/, 'al primer uso, no al crear el traductor');
});

test('cargarValores: el índice y los valores se piden a la vez, y sin índice no se pide nada', async () => {
  const { cargarValores } = await modulo('web/js/datos.js');
  const fetchAntes = globalThis.fetch;
  const pedidas = [];
  const pendientes = [];
  globalThis.fetch = (ruta) => new Promise((resolver) => {
    pedidas.push(ruta);
    const cuerpo = ruta.includes('indices') ? ['01', '02'] : { v: [125, null], e: '03' };
    pendientes.push(() => resolver(new Response(JSON.stringify(cuerpo))));
  });
  try {
    const m = {
      indices: { prueba: 'datos/indices/prueba_paralelo.json' }, codificacion: { escala: 10, estados: ['dato', 'estimado', 'secreto', 'ausente'] },
      indicadores: { s: { niveles: ['prueba', 'otro'], ruta: 'datos/{nivel}/s/{anio}.json' } },
    };
    const promesa = cargarValores(m, 's', 'prueba', 2024);
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual([...pedidas].sort(), ['datos/indices/prueba_paralelo.json', 'datos/prueba/s/2024.json'], 'los dos antes de que llegue ninguno');
    pendientes.forEach((f) => f());
    const d = await promesa;
    assert.deepEqual(d.valores, [12.5, null]);
    assert.deepEqual([...d.estados], [0, 3]);
    pedidas.length = 0;
    assert.equal(await cargarValores(m, 's', 'otro', 2024), null, 'nivel sin índice');
    assert.deepEqual(pedidas, []);
  } finally {
    globalThis.fetch = fetchAntes;
  }
});

test('rutaFicha: municipio entero o, si está partido, su distrito; sin las claves nuevas, como antes', async () => {
  const { rutaFicha } = await modulo('web/js/datos.js');
  const nuevo = {
    fichas: 'datos/fichas/{municipio}.json', fichas_distrito: 'datos/fichas/{municipio}/{distrito}.json',
    fichas_partidas: ['28079', '08019'],
  };
  assert.equal(rutaFicha(nuevo, '2807901120'), 'datos/fichas/28079/01.json');
  assert.equal(rutaFicha(nuevo, '0801910005'), 'datos/fichas/08019/10.json');
  assert.equal(rutaFicha(nuevo, '0100101001'), 'datos/fichas/01001.json');
  const antiguo = { fichas: 'datos/fichas/{municipio}.json' };   // datos de la v1.1.0
  assert.equal(rutaFicha(antiguo, '2807901120'), 'datos/fichas/28079.json');
  assert.equal(rutaFicha({}, '2807901120'), null);
});

test('zoom de las secciones y cuartiles de la llave: del manifiesto, y sin ellos como antes', async () => {
  const { zoomSecciones, cuartilesSc } = await modulo('web/js/datos.js');
  assert.equal(zoomSecciones({ secciones_desde_zoom: 7 }), 7);
  assert.equal(zoomSecciones({}), 0);                                   // datos de la v1.1.0: desde el principio
  assert.equal(zoomSecciones(leer('web', 'datos', 'ejemplo', 'manifiesto.json')), 0);   // la muestra
  const m = { indicadores: { renta_hogar: { cuartiles_sc: { 2023: [30000, 42000], 2024: [1, 'x'] } } } };
  assert.deepEqual(cuartilesSc(m, 'renta_hogar', 2023), [30000, 42000]);
  assert.equal(cuartilesSc(m, 'renta_hogar', 2024), null);             // mal formados: nada
  assert.equal(cuartilesSc(m, 'renta_hogar', 2022), null);
  assert.equal(cuartilesSc(m, 'otra', 2023), null);
});

test('regla de la leyenda: la banda de la llave con los cuartiles es la de los valores de las secciones', async () => {
  const { marcasRegla, cuantil } = await modulo('web/js/sueldo.js');
  const perfiles = { llave: { ingreso: { serie: 'renta_hogar', divisor: 12 } } };
  const renta = [24000, null, 30000, 36000, 41000.5, 52000];
  const desdeValores = marcasRegla({ perfiles, rentaHogar: renta }).llave;
  const conCuartiles = marcasRegla({ perfiles, cuartiles: [cuantil(renta, 0.25), cuantil(renta, 0.75)] }).llave;
  assert.ok(Math.abs(desdeValores.desde - conCuartiles.desde) < 1e-9);
  assert.ok(Math.abs(desdeValores.hasta - conCuartiles.hasta) < 1e-9);
  // Los cuartiles mandan sobre los valores; sin ninguno de los dos, sin banda
  assert.equal(marcasRegla({ perfiles, rentaHogar: renta, cuartiles: [1200, 2400] }).llave.desde, 100);
  assert.equal(marcasRegla({ perfiles }).llave, null);
});

// Secciones desde el zoom 8 (decisión del autor, 29-nov-2026; antes, 7): el zoom sale de
// ZOOMS_MAPA_BASE en R, que hace las teselas y el manifiesto; mapa.js pinta los municipios hasta el
// zoom del manifiesto, con el 8 si no lo trae, y la comprobación de la leyenda en el navegador abre
// ya con secciones.
test('secciones desde el zoom 8: el pipeline, el manifiesto y el mapa dicen lo mismo', () => {
  const r = leerTexto('R', 'geo_mapa_base.R');
  assert.match(r, /\n  secciones   = c\(8L, 12L\),\n/);
  const js = leerTexto('web', 'js', 'mapa.js');
  assert.match(js, /\nexport const SECCIONES_DESDE_ZOOM = 8;\n/);
  assert.match(js, /const desdeSecciones = zoomSecciones\(manifiesto\) \|\| SECCIONES_DESDE_ZOOM;/);
  assert.match(js, /\{ capa: 'municipios', nivel: 'municipio', hasta: desdeSecciones \},/);
  assert.match(js, /\['step', \['zoom'\], contorno, desdeSecciones, css\('--color-tinta'\)\]/);
  assert.doesNotMatch(js, /hasta: 7 \}|contorno, 7, css/);
  // La leyenda del navegador abre a escala de sección y baja a los municipios con un «Alejar»
  const nav = leerTexto('R', 'web_navegador.R').split('comprobar_leyenda_navegador <- function')[1] ?? '';
  const vista = Number(/mapa\.html\?mapa=sueldo_necesario&vista=(\d+\.\d+)\//.exec(nav)?.[1]);
  assert.ok(vista >= 8 && vista - 1 < 8, `leyenda: vista ${vista}`);
});

const exportada = existsSync(join(raiz, 'web', 'datos', 'manifiesto.json'));
test('exportación del pipeline: secciones desde el zoom 8, fichas partidas con contratos y margen, cuartiles',
  { skip: !exportada && 'sin web/datos/manifiesto.json' }, async () => {
    const { rutaFicha, decodificar, codificacionDe, periodosDe, rutaValores, cuartilesSc } = await modulo('web/js/datos.js');
    const { cuantil } = await modulo('web/js/sueldo.js');
    const m = leer('web', 'datos', 'manifiesto.json');
    if (m.secciones_desde_zoom === undefined) return;   // exportación anterior a la tarea 62
    assert.equal(m.secciones_desde_zoom, 8, 'web/datos/ es de antes de las secciones desde el zoom 8: tar_make()');
    const sc = leer('web', m.indices.sc);
    // Madrid, partido: cada distrito con sus secciones, contratos y margen, y menos de 0,3 MB comprimido
    assert.ok(m.fichas_partidas.includes('28079'));
    const madrid = sc.filter((c) => c.startsWith('28079'));
    const distritos = [...new Set(madrid.map((c) => c.slice(5, 7)))];
    let mayor = 0;
    for (const d of distritos) {
      const ruta = rutaFicha(m, `28079${d}001`);
      const texto = leerTexto('web', ruta);
      mayor = Math.max(mayor, gzipSync(texto).length);
      const f = JSON.parse(texto);
      assert.equal(f.distrito, d);
      assert.deepEqual(Object.keys(f.series).sort(), madrid.filter((c) => c.slice(5, 7) === d).sort(), `distrito ${d}`);
      for (const serie of Object.values(m.indicadores.alquiler_mes.fiabilidad)) {
        assert.deepEqual(f.anios[serie], periodosDe(m.indicadores[serie]), `${serie} en el distrito ${d}`);
      }
    }
    assert.ok(mayor < 300_000, `el distrito más pesado de Madrid, ${mayor} bytes comprimidos`);
    // Un fichero partido y otro entero no se pisan: el entero de Madrid ya no está
    assert.equal(existsSync(join(raiz, 'web', m.fichas.replace('{municipio}', '28079'))), false);
    // Contratos de una sección de Madrid en un año: los mismos en la ficha y en el fichero nacional
    const serie = m.indicadores.alquiler_mes.fiabilidad.contratos;
    const p = periodosDe(m.indicadores[serie]).at(-1);
    const nacional = decodificar(leer('web', rutaValores(m.indicadores[serie], 'sc', p)), sc.length, codificacionDe(m, serie));
    const i = sc.indexOf(madrid[0]);
    const ficha = leer('web', rutaFicha(m, madrid[0]));
    const k = ficha.anios[serie].indexOf(p);
    const enFicha = decodificar(ficha.series[madrid[0]][serie], ficha.anios[serie].length, codificacionDe(m, serie));
    assert.equal(enFicha.valores[k], nacional.valores[i]);
    assert.equal(enFicha.estados[k], nacional.estados[i]);
    // Cuartiles de la llave: los del manifiesto son los que la web calcula con los valores (último año)
    const renta = leer('web', 'datos', 'perfiles.json').llave.ingreso.serie;
    const anio = periodosDe(m.indicadores[renta]).at(-1);
    const valores = decodificar(leer('web', rutaValores(m.indicadores[renta], 'sc', anio)), sc.length, codificacionDe(m, renta)).valores;
    const q = cuartilesSc(m, renta, anio);
    assert.ok(q, `cuartiles de ${renta} en ${anio}`);
    assert.ok(Math.abs(q[0] - cuantil(valores, 0.25)) < 1e-6);
    assert.ok(Math.abs(q[1] - cuantil(valores, 0.75)) < 1e-6);
  });

// Rendimiento (28-nov-2026): la portada pide a la vez todos sus módulos y, en reposo, lo que el mapa
// necesita y ella no (rel=prefetch), para que «portada → mapa» lo encuentre en la caché.
test('tablero.html: un modulepreload por módulo que importa portada.js y un prefetch por lo que solo usa el mapa', () => {
  const html = leerTexto('web', 'tablero.html');
  const precargas = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((x) => x[1]);
  const dePortada = importaciones('js/portada.js');
  assert.deepEqual([...precargas].sort(), [...dePortada].sort());
  assert.ok(dePortada.size > 8, 'el grafo de importaciones se ha leído');
  const prefetch = [...html.matchAll(/<link rel="prefetch" href="([^"]+)">/g)].map((x) => x[1]);
  const delMapa = new Set([...importaciones('js/atlas.js'), ...importaciones('js/juego.js'), 'js/atlas.js', 'js/juego.js']);
  const soloMapa = [...delMapa].filter((x) => !dePortada.has(x));
  for (const x of soloMapa) assert.ok(prefetch.includes(x), `prefetch de ${x}`);
  for (const x of prefetch) {
    const ruta = x.split('?')[0];
    assert.ok(existsSync(join(raiz, 'web', ruta)), x);
    assert.ok(!dePortada.has(ruta), `${x} ya lo pide la portada`);
  }
  // El worker de MapLibre, con la misma dirección que pide la librería (versión en ?v=)
  const version = leerTexto('web', 'vendor', 'maplibre-gl', 'maplibre-gl.mjs').match(/maplibre-gl-js\/blob\/v([\d.]+)\//)?.[1];
  assert.ok(prefetch.includes(`vendor/maplibre-gl/maplibre-gl-worker.mjs?v=${version}`), `worker v${version}`);
  assert.ok(html.indexOf('rel="prefetch"') < html.indexOf('<script type="module"'), 'en la cabecera');
});
