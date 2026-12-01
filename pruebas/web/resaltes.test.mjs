// Resaltes del mapa en su propia fuente (rendimiento, 29-nov-2026). MapLibre recalcula, en cada
// tesela, todas las capas cuya pintura depende del estado de una fuente cada vez que cambia el de
// sus elementos; poner los valores de las 36.000 secciones recalculaba ocho capas (relleno,
// contorno y seis de resalte) y ahora dos, o una por debajo del zoom 11. Se comprueba:
//   - con PMTiles, dos fuentes con las mismas teselas: «mapa-base» (valores) y «mapa-resaltes»
//     (encima, sel y cmp), y cada capa en la suya, en el mismo orden de siempre;
//   - ninguna capa de «mapa-base» depende del estado al crearla, y los resaltes (el ratón, el
//     elegido, el territorio y la sección con que se compara) marcan solo «mapa-resaltes";
//   - el contorno de las secciones, de tinta y sin estado hasta el zoom 11, y del tramo desde ahí;
//   - con GeoJSON (la muestra), una fuente por capa, como antes;
//   - las dos fuentes bajan cada tesela una vez (compartirTeselas), cada una con su copia, y la
//     petición solo se cancela cuando la cancelan todas.
// mapa.js importa «maplibre-gl» por su nombre (mapa de importaciones del navegador): aquí, ese nombre
// lleva a un MapLibre de mentira que anota lo que se le pide. Desde la raíz del proyecto:
//   node --test pruebas/web/resaltes.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();

// ---------- MapLibre de mentira ----------
const FALSO = `
export const anotado = { mapas: [], protocolos: {} };
export const addProtocol = (nombre, funcion) => { anotado.protocolos[nombre] = funcion; };
export class NavigationControl {}
export class ScaleControl {}
export class AttributionControl {}
export class Map {
  constructor(opciones) {
    this.opciones = opciones; this.fuentes = {}; this.capas = []; this.estados = []; this.oyentes = []; this.filtros = {};
    this.touchZoomRotate = { disableRotation() {} }; this.keyboard = { disableRotation() {} };
    this.lienzo = { style: {}, atributos: {}, setAttribute(k, v) { this.atributos[k] = v; }, addEventListener() {} };
    anotado.mapas.push(this);
    setTimeout(() => this.emitir('load'), 0);
  }
  emitir(evento, capa = null, datos = {}) {
    for (const o of this.oyentes) if (o.evento === evento && o.capa === capa) o.funcion(datos);
  }
  on(evento, a, b) { this.oyentes.push(b ? { evento, capa: a, funcion: b } : { evento, capa: null, funcion: a }); return this; }
  once(evento, f) { return this.on(evento, f); }
  getCanvas() { return this.lienzo; }
  addControl() {}
  addImage() {}
  addSource(id, def) { if (this.fuentes[id]) throw new Error('fuente repetida ' + id); this.fuentes[id] = def; }
  addLayer(capa) { if (this.getLayer(capa.id)) throw new Error('capa repetida ' + capa.id); this.capas.push(structuredClone(capa)); }
  getLayer(id) { return this.capas.find((c) => c.id === id); }
  setLayerZoomRange(id, desde, hasta) { Object.assign(this.getLayer(id), { minzoom: desde, maxzoom: hasta }); }
  setLayoutProperty(id, k, v) { const c = this.getLayer(id); c.layout = { ...c.layout, [k]: v }; }
  setPaintProperty(id, k, v) { const c = this.getLayer(id); c.paint = { ...c.paint, [k]: v }; }
  setFilter(id, f) { this.getLayer(id).filter = f; }
  setFeatureState(objetivo, estado) { this.estados.push({ objetivo, estado }); }
  querySourceFeatures() { return []; }
  queryRenderedFeatures() { return []; }
  project() { return { x: 0, y: 0 }; }
  getCenter() { return { lng: 0, lat: 0 }; }
  getZoom() { return 5; }
  fitBounds() {}
  panBy() {}
  loaded() { return true; }
}
`;
const URL_FALSO = `data:text/javascript,${encodeURIComponent(FALSO)}`;
register(`data:text/javascript,${encodeURIComponent(`
export async function resolve(especificador, contexto, siguiente) {
  if (especificador === 'maplibre-gl') return { url: ${JSON.stringify(URL_FALSO)}, shortCircuit: true };
  return siguiente(especificador, contexto);
}`)}`);

// Lo poco del navegador que usa mapa.js al crear el mapa
const COLORES = { '--color-mar': '#a0c4d8', '--color-tinta': '#1d1d1b', '--color-placa': '#f4efe3', '--color-fuera': '#d9d4c7', '--color-tenue': '#8a8577' };
globalThis.document = {
  baseURI: 'http://localhost/',
  documentElement: {},
  createElement: () => ({ getContext: () => ({ beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, getImageData: () => ({ width: 8, height: 8 }) }) }),
};
globalThis.getComputedStyle = () => ({ getPropertyValue: (n) => COLORES[n] ?? '' });
const pedidasTesela = [];
globalThis.pmtiles = {
  Protocol: class {
    constructor() { this.archivos = new Map(); }
    tile = async (params, control) => {
      pedidasTesela.push({ params, control });
      if (params.type === 'json') return { data: { tiles: [`${params.url}/{z}/{x}/{y}`] } };
      return { data: new Uint8Array([1, 2, 3]) };
    };
    add(a) { this.archivos.set(a.url, a); }
    get(url) { return this.archivos.get(url); }
  },
  PMTiles: class { constructor(url) { this.url = url; } getHeader() { return Promise.resolve({}); } },
};

const { anotado } = await import(URL_FALSO);
const mapaJs = await import(pathToFileURL(join(raiz, 'web', 'js', 'mapa.js')).href);
const { crearMapa, compartirTeselas, FUENTE_RESALTES, CONTORNO_DE_TRAMO_DESDE } = mapaJs;

const CAPAS = {
  comunidades: { id: 'ccaa' }, provincias: { id: 'provincia' }, municipios: { id: 'municipio' },
  secciones: { id: 'seccion' }, sin_seccion: {},
};
const contenedor = () => ({ addEventListener() {}, getBoundingClientRect: () => ({ width: 800, height: 600 }), clientWidth: 800, querySelector: () => null });
async function nuevoMapa(tipo) {
  const manifiesto = {
    mapa_base: tipo === 'pmtiles'
      ? { tipo, url: 'teselas/seccionado_2021.pmtiles', atribucion: 'INE', capas: CAPAS }
      : { tipo, atribucion: 'INE', capas: Object.fromEntries(Object.entries(CAPAS).map(([k, v]) => [k, { ...v, url: `datos/ejemplo/${k}.geojson` }])) },
    vista_inicial: { limites: [-10, 35, 5, 44] },
  };
  const api = await crearMapa({ contenedor: contenedor(), manifiesto, t: (k) => k, alPulsar() {}, alPulsarTerritorio() {}, alMover() {} });
  return { api, mapa: anotado.mapas.at(-1) };
}
const usaEstado = (capa) => JSON.stringify(capa.paint ?? {}).includes('feature-state');
const RESALTE = /-(encima|seleccion|comparada)(-halo)?$/;

// Orden de las capas, el de antes de las dos fuentes: los resaltes, encima de todo y en este orden; por
// debajo, las de los valores y los bordes en el suyo (puede haber otras entre ellas, como una trama)
const RESALTES_EN_ORDEN = [
  'comunidades-encima-halo', 'comunidades-encima', 'comunidades-seleccion-halo', 'comunidades-seleccion',
  'provincias-encima-halo', 'provincias-encima', 'provincias-seleccion-halo', 'provincias-seleccion',
  'municipios-encima-halo', 'municipios-encima', 'municipios-seleccion-halo', 'municipios-seleccion',
  'secciones-encima-halo', 'secciones-encima', 'secciones-comparada-halo', 'secciones-comparada',
  'secciones-seleccion-halo', 'secciones-seleccion'];
const BASE_EN_ORDEN = ['tierra', 'comunidades-relleno', 'provincias-relleno', 'municipios-relleno', 'sin-seccion-relleno',
  'secciones-relleno', 'secciones-secreto', 'secciones-contorno-tinta', 'secciones-contorno',
  'municipios-borde', 'provincias-borde', 'comunidades-borde'];
function comprobarOrden(ids) {
  assert.deepEqual(ids.slice(-RESALTES_EN_ORDEN.length), RESALTES_EN_ORDEN);
  const posiciones = BASE_EN_ORDEN.map((id) => ids.indexOf(id));
  assert.ok(posiciones.every((p, i) => p >= 0 && (i === 0 || p > posiciones[i - 1])), ids.join(' '));
}

test('PMTiles: los resaltes, en su propia fuente con las mismas teselas; las capas, en el orden de siempre', async () => {
  const { mapa } = await nuevoMapa('pmtiles');
  assert.equal(FUENTE_RESALTES, 'mapa-resaltes');
  assert.deepEqual(Object.keys(mapa.fuentes), ['mapa-base', 'mapa-resaltes']);
  const { attribution, ...base } = mapa.fuentes['mapa-base'];
  assert.equal(attribution, 'INE');
  assert.deepEqual(mapa.fuentes['mapa-resaltes'], base);   // misma url y promoteId, sin repetir la atribución
  assert.equal(base.url, 'pmtiles://http://localhost/teselas/seccionado_2021.pmtiles');
  comprobarOrden(mapa.capas.map((c) => c.id));
  for (const capa of mapa.capas) {
    assert.equal(capa.source, RESALTE.test(capa.id) ? 'mapa-resaltes' : 'mapa-base', capa.id);
    // Las de resalte dependen de su estado; ninguna otra, al crearla (los colores llegan con colorear())
    assert.equal(usaEstado(capa), RESALTE.test(capa.id), capa.id);
  }
});

test('el estado de los resaltes va a «mapa-resaltes» y el de los valores a «mapa-base»', async () => {
  const { api, mapa } = await nuevoMapa('pmtiles');
  api.ponerSeries('secciones', ['2807901001', '2807901002'], { alquiler_mes: [800, 900] });
  api.ponerSeries('municipios', ['28079'], { alquiler_mes: [1000] });
  const valores = mapa.estados.splice(0);
  assert.equal(valores.length, 3);
  for (const { objetivo } of valores) assert.equal(objetivo.source, 'mapa-base');

  api.seleccionar('2807901001');
  api.comparar('2807901002');
  api.seleccionarTerritorio({ nivel: 'municipio', codigo: '28079' });
  // Paso del ratón por una sección y por un municipio (los manejadores de MapLibre)
  mapa.emitir('mousemove', 'secciones-relleno', { features: [{ properties: { seccion: '2807901003' } }], point: { x: 1, y: 1 } });
  mapa.emitir('mousemove', 'municipios-relleno', { features: [{ properties: { municipio: '28006' } }], point: { x: 1, y: 1 } });
  mapa.emitir('mouseleave', 'municipios-relleno');
  api.seleccionar(null);
  const resaltes = mapa.estados.splice(0);
  assert.deepEqual(resaltes.map(({ objetivo, estado }) => [objetivo.sourceLayer, objetivo.id, estado]), [
    ['secciones', '2807901001', { sel: true }],
    ['secciones', '2807901002', { cmp: true }],
    ['municipios', '28079', { sel: true }],
    ['secciones', '2807901003', { encima: true }],
    ['secciones', '2807901003', { encima: false }],
    ['municipios', '28006', { encima: true }],
    ['municipios', '28006', { encima: false }],
    ['secciones', '2807901001', { sel: false }],
  ]);
  for (const { objetivo } of resaltes) assert.equal(objetivo.source, 'mapa-resaltes');
});

test('contorno de las secciones: de tinta y sin estado hasta el zoom 11, del tramo desde ahí', async () => {
  assert.equal(CONTORNO_DE_TRAMO_DESDE, 11);
  const { api, mapa } = await nuevoMapa('pmtiles');
  const tinta = mapa.getLayer('secciones-contorno-tinta');
  const tramo = mapa.getLayer('secciones-contorno');
  assert.equal(tinta.maxzoom, 11);
  assert.equal(tinta.minzoom, undefined);
  assert.equal(tramo.minzoom, 11);
  // La misma opacidad y el mismo ancho en los dos, por zoom (la tarea 51: nada por debajo del 9)
  assert.deepEqual(tinta.paint['line-opacity'], tramo.paint['line-opacity']);
  assert.deepEqual(tinta.paint['line-width'], tramo.paint['line-width']);
  assert.deepEqual(tinta.paint['line-opacity'], ['interpolate', ['linear'], ['zoom'], 9, 0, 11, 0.6]);
  // Ninguna línea de placa (1-dic-2026): contornos, bordes y halos de los resaltes, de tinta
  for (const capa of mapa.capas.filter((c) => c.type === 'line')) {
    assert.equal(capa.paint['line-color'], '#1d1d1b', capa.id);
  }
  const relleno =['coalesce', ['feature-state', 'alquiler_mes'], '#ccc'];
  const contorno = ['case', ['>', ['feature-state', 'alquiler_mes'], 900], '#f4efe3', '#1d1d1b'];
  api.colorear('secciones', relleno, contorno, ['2807901004']);
  assert.deepEqual(mapa.getLayer('secciones-relleno').paint['fill-color'], relleno);
  assert.deepEqual(mapa.getLayer('secciones-contorno').paint['line-color'], contorno);
  assert.equal(mapa.getLayer('secciones-contorno-tinta').paint['line-color'], '#1d1d1b');
  // Las secciones apagadas (mapas sin sección), también el contorno de tinta
  api.ponerNivelMinimo('municipio');
  for (const id of ['secciones-contorno-tinta', 'secciones-contorno', 'secciones-seleccion']) {
    assert.equal(mapa.getLayer(id).layout?.visibility, 'none', id);
  }
  api.ponerNivelMinimo('sc');
  assert.equal(mapa.getLayer('secciones-contorno-tinta').layout?.visibility, 'visible');
});

test('GeoJSON (la muestra): una fuente por capa, con sus resaltes, como antes', async () => {
  const { api, mapa } = await nuevoMapa('geojson');
  assert.deepEqual(Object.keys(mapa.fuentes).sort(), ['capa-comunidades', 'capa-municipios', 'capa-provincias', 'capa-secciones', 'capa-sin_seccion']);
  comprobarOrden(mapa.capas.map((c) => c.id));
  for (const capa of mapa.capas) assert.ok(capa.source.startsWith('capa-') && !capa['source-layer'], capa.id);
  api.seleccionar('2807901001');
  api.ponerSeries('secciones', ['2807901001'], { alquiler_mes: [800] });
  assert.deepEqual(mapa.estados.map((e) => e.objetivo), [
    { source: 'capa-secciones', id: '2807901001' }, { source: 'capa-secciones', id: '2807901001' }]);
});

test('el protocolo pmtiles:// de MapLibre es el compartido: dos fuentes, una petición por tesela', async () => {
  await nuevoMapa('pmtiles');
  const protocolo = anotado.protocolos.pmtiles;
  assert.equal(typeof protocolo, 'function');
  pedidasTesela.length = 0;
  const url = 'pmtiles://http://localhost/teselas/seccionado_2021.pmtiles/9/250/193';
  const [a, b] = await Promise.all([1, 2].map(() => protocolo({ url, type: 'arrayBuffer' }, new AbortController())));
  assert.equal(pedidasTesela.length, 1);
  assert.deepEqual([...a.data], [1, 2, 3]);
  assert.deepEqual([...b.data], [1, 2, 3]);
  assert.notEqual(a.data.buffer, b.data.buffer);
});

// ---------- compartirTeselas, con una petición de mentira ----------
function pedidor() {
  const llamadas = [];
  const pedir = (params, control) => new Promise((resolver, rechazar) => {
    const llamada = { params, control, resolver: (bytes) => resolver({ data: new Uint8Array(bytes), cacheControl: 'x' }), rechazar };
    control.signal.addEventListener('abort', () => rechazar(new DOMException('Aborted', 'AbortError')));
    llamadas.push(llamada);
  });
  return { llamadas, pedir };
}
const TESELA = { url: 'pmtiles://http://h/a.pmtiles/7/63/48', type: 'arrayBuffer' };
const enEspera = () => new Promise((r) => setTimeout(r, 0));

test('compartirTeselas: una petición para las dos fuentes, y cada una con su copia', async () => {
  const { llamadas, pedir } = pedidor();
  const compartida = compartirTeselas(pedir);
  const p1 = compartida(TESELA, new AbortController());
  const p2 = compartida(TESELA, new AbortController());
  assert.equal(llamadas.length, 1);
  llamadas[0].resolver([5, 6, 7]);
  const [r1, r2] = await Promise.all([p1, p2]);
  assert.deepEqual([...r1.data], [5, 6, 7]);
  assert.equal(r1.cacheControl, 'x');
  r1.data[0] = 99;                       // MapLibre se queda con la suya (la pasa a su worker)
  assert.equal(r2.data[0], 5);
  // Servida a las dos fuentes, se suelta: la siguiente vuelve a pedir
  compartida(TESELA, new AbortController());
  assert.equal(llamadas.length, 2);
  // El TileJSON pasa sin compartir
  compartida({ url: 'pmtiles://http://h/a.pmtiles', type: 'json' }, new AbortController());
  compartida({ url: 'pmtiles://http://h/a.pmtiles', type: 'json' }, new AbortController());
  assert.equal(llamadas.length, 4);
});

test('compartirTeselas: la petición se cancela solo cuando la cancelan todas', async () => {
  const { llamadas, pedir } = pedidor();
  const compartida = compartirTeselas(pedir);
  const c1 = new AbortController();
  const c2 = new AbortController();
  const p1 = compartida(TESELA, c1);
  const p2 = compartida(TESELA, c2);
  c1.abort();
  await assert.rejects(p1, { name: 'AbortError' });
  assert.equal(llamadas[0].control.signal.aborted, false);   // la otra fuente aún la espera
  llamadas[0].resolver([1]);
  assert.deepEqual([...(await p2).data], [1]);

  const c3 = new AbortController();
  const c4 = new AbortController();
  const p3 = compartida({ ...TESELA, url: `${TESELA.url}1` }, c3);
  const p4 = compartida({ ...TESELA, url: `${TESELA.url}1` }, c4);
  c3.abort();
  c4.abort();
  await assert.rejects(p3, { name: 'AbortError' });
  await assert.rejects(p4, { name: 'AbortError' });
  assert.equal(llamadas[1].control.signal.aborted, true);    // nadie la espera: fuera de la red
  compartida({ ...TESELA, url: `${TESELA.url}1` }, new AbortController());
  assert.equal(llamadas.length, 3);                          // y la siguiente la pide de nuevo
  // Ya cancelada al llegar: no se pide
  const c5 = new AbortController();
  c5.abort();
  await assert.rejects(compartida({ ...TESELA, url: `${TESELA.url}2` }, c5), { name: 'AbortError' });
});

test('compartirTeselas: un error llega a todas y no se guarda; lo servido caduca', async () => {
  const { llamadas, pedir } = pedidor();
  const compartida = compartirTeselas(pedir, { vida: 0 });
  const p1 = compartida(TESELA, new AbortController());
  const p2 = compartida(TESELA, new AbortController());
  llamadas[0].rechazar(new Error('404'));
  await assert.rejects(p1, /404/);
  await assert.rejects(p2, /404/);
  const p3 = compartida(TESELA, new AbortController());
  assert.equal(llamadas.length, 2);
  llamadas[1].resolver([2]);
  await p3;
  await new Promise((r) => setTimeout(r, 5));
  await enEspera();
  compartida(TESELA, new AbortController());                // con vida 0, la servida a una sola ya no vale
  assert.equal(llamadas.length, 3);
});
