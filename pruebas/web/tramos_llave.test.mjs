// «Hogar del barrio» con más tramos (segunda tanda, 29-nov-2026). Con la llave, el alquiler mediano de la
// sección no pasa del 30 % de la renta media de sus hogares entre 12 en casi todas las secciones, y el mapa de
// «¿te llega?» salía de un solo color en el centro de las ciudades. Con limites_llega_llave de
// inventario/supuestos.csv (que R lleva a js/supuestos.js), la llave parte en tres el primer tramo; los dos de
// arriba (del 30 al 40 % y más del 40 %) conservan sus cortes y sus colores. Lectura opcional: sin la clave, o
// con una que no acabe en los cortes de siempre, los tres tramos de siempre. Se comprueba:
//   - colores.js: pasosLlega(), clasesLlega() y coloresLlega();
//   - sueldo.js: tramoLlega() con otros cortes, limitesLlega(), limitesLlegaValidos(), etiquetasTramosLlega() y
//     colorLlega() con la llave (sobre una copia de web/js con la clave en supuestos.js);
//   - la leyenda (con un DOM mínimo) y el cableado de la ficha, la leyenda y la imagen en principal.js y ficha.js.
//   node --test pruebas/web/tramos_llave.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, cpSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');
const leerJson = (...ruta) => JSON.parse(leerTexto(...ruta));
const modulo = (ruta) => import(pathToFileURL(join(raiz, ruta)).href);
globalThis.fetch = async (ruta) => ({ ok: true, json: async () => leerJson('web', ruta) });
const { cargarIdioma } = await modulo('web/js/i18n.js');
const t = { es: await cargarIdioma('es'), en: await cargarIdioma('en') };
const colores = await modulo('web/js/colores.js');
const sueldo = await modulo('web/js/sueldo.js');

const LLAVE = [0.2, 0.25, 0.3, 0.4];

// Una copia de web/js con limites_llega_llave en supuestos.js, como la escribirá generar_supuestos_js()
const copia = mkdtempSync(join(tmpdir(), 'tramos-llave-'));
process.on('exit', () => rmSync(copia, { recursive: true, force: true }));
cpSync(join(raiz, 'web', 'js'), copia, { recursive: true });
const supuestosJs = readFileSync(join(copia, 'supuestos.js'), 'utf8');
if (!/limites_llega_llave/.test(supuestosJs)) {
  const linea = /^ {2}limites_llega: .*$/m;
  assert.match(supuestosJs, linea);
  writeFileSync(join(copia, 'supuestos.js'), supuestosJs.replace(linea, (l) => `${l}\n  limites_llega_llave: Object.freeze([0.20, 0.25, 0.30, 0.40]),`));
}
const conLlave = {
  sueldo: await import(pathToFileURL(join(copia, 'sueldo.js')).href),
  leyenda: await import(pathToFileURL(join(copia, 'leyenda.js')).href),
};

// Rampa de siete pasos y paletas como las de mapa.js
const RAMPA = ['#r1', '#r2', '#r3', '#r4', '#r5', '#r6', '#r7'];
const paleta = colores.paletaDe(RAMPA, '#fuera');

test('colores: con tres tramos, los pasos de siempre; con la llave, el 1, 2, 3, 4 y 7', () => {
  assert.deepEqual(colores.pasosLlega(3, 7), [0, 3, 6]);
  assert.deepEqual(colores.pasosLlega(5, 7), [0, 1, 2, 3, 6]);
  assert.deepEqual(colores.pasosLlega(4, 7), [0, 1, 3, 6]);
  // Más tramos de los que caben por debajo del paso del medio: repartidos de punta a punta
  assert.deepEqual(colores.pasosLlega(6, 7), colores.pasosDeRampa(6, 7));
  assert.deepEqual(colores.pasosLlega(5, 5), colores.pasosDeRampa(5, 5));
  assert.deepEqual(colores.clasesLlega(5, 7), ['tramo-1', 'tramo-2', 'tramo-3', 'tramo-4', 'tramo-7']);
  assert.deepEqual(colores.clasesLlega(3, 7), colores.clasesTramos(3, 7));
  // Con tres, los de la paleta; con cinco, los dos de arriba y el primero son los de siempre
  assert.equal(colores.coloresLlega(paleta, 3), paleta.llega);
  const cinco = colores.coloresLlega(paleta, 5);
  assert.deepEqual(cinco, ['#r1', '#r2', '#r3', '#r4', '#r7']);
  assert.deepEqual([cinco[0], ...cinco.slice(-2)], paleta.llega);
  // También en la paleta del contorno (tinta sobre los claros, placa sobre los oscuros)
  const contorno = colores.paletaContorno(colores.paletaDe(['#ffffff', '#eeeeee', '#dddddd', '#888888', '#444444', '#222222', '#000000'], '#fuera'), '#000000', '#ffffff');
  assert.deepEqual(colores.coloresLlega(contorno, 5), ['#000000', '#000000', '#000000', '#000000', '#ffffff']);
});

test('tramoLlega: con los cortes de la llave, cinco tramos; sin lista (también en map()), los de siempre', () => {
  assert.deepEqual([0.1, 0.2, 0.21, 0.25, 0.26, 0.3, 0.31, 0.4, 0.41].map((r) => sueldo.tramoLlega(r, LLAVE)),
    [0, 0, 1, 1, 2, 2, 3, 3, 4]);
  assert.deepEqual([0.1, 0.3, 0.31, 0.4, 0.41].map(sueldo.tramoLlega), [0, 0, 1, 1, 2]);
  assert.equal(sueldo.tramoLlega(0.35), 1);
  // «En el límite» cruza también los cortes de la llave
  assert.equal(sueldo.enLimiteLlega(0.245, 5), false);
  assert.equal(sueldo.enLimiteLlega(0.245, 5, 0, LLAVE), true);
  assert.equal(sueldo.enLimiteLlega(0.22, 5, 0, LLAVE), false);
});

test('limitesLlegaValidos: crecientes y acabados en los dos cortes de siempre; si no, null', () => {
  assert.deepEqual(sueldo.limitesLlegaValidos([0.2, 0.25, 0.3, 0.4]), LLAVE);
  assert.ok(Object.isFrozen(sueldo.limitesLlegaValidos([0.2, 0.25, 0.3, 0.4])));
  assert.deepEqual(sueldo.limitesLlegaValidos([0.15, 0.2, 0.25, 0.3, 0.4]), [0.15, 0.2, 0.25, 0.3, 0.4]);
  for (const mal of [undefined, null, 'x', [0.3, 0.4], [0.25, 0.2, 0.3, 0.4], [0.2, 0.25, 0.3, 0.45], [0.2, 0.3, 0.3, 0.4], [0.2, NaN, 0.3, 0.4]]) {
    assert.equal(sueldo.limitesLlegaValidos(mal), null, JSON.stringify(mal));
  }
});

test('limitesLlega: la llave toma limites_llega_llave si el CSV lo trae; las demás fichas, los de siempre', () => {
  const csv = Object.fromEntries(leerTexto('inventario', 'supuestos.csv').split(/\r?\n/).slice(1)
    .filter(Boolean).map((l) => [l.split(',')[0], l.split(',')[1]]));
  const delCsv = csv.limites_llega_llave ? csv.limites_llega_llave.split(';').map(Number) : null;
  assert.deepEqual(sueldo.LIMITES_LLEGA_LLAVE, delCsv);
  assert.deepEqual(sueldo.limitesLlega('llave'), delCsv ?? sueldo.LIMITES_LLEGA);
  for (const ficha of ['tartera', 'mochila', 'transistor', 'peon', undefined]) assert.equal(sueldo.limitesLlega(ficha), sueldo.LIMITES_LLEGA);
  // Con la clave en supuestos.js (la copia)
  assert.deepEqual([...conLlave.sueldo.limitesLlega('llave')], LLAVE);
  assert.deepEqual([...conLlave.sueldo.limitesLlega('tartera')], [0.3, 0.4]);
});

test('textos de los tramos: los de siempre con 30 y 40; con la llave, los cinco, en los dos idiomas', () => {
  assert.deepEqual(sueldo.etiquetasTramosLlega(t.es), ['Hasta el 30 % del ingreso', 'Del 30 al 40 %', 'Más del 40 %']);
  assert.deepEqual(sueldo.etiquetasTramosLlega(t.es, LLAVE),
    ['Hasta el 20 % del ingreso', 'Del 20 al 25 %', 'Del 25 al 30 %', 'Del 30 al 40 %', 'Más del 40 %']);
  assert.deepEqual(sueldo.etiquetasTramosLlega(t.en, LLAVE),
    ['Up to 20% of income', '20 to 25%', '25 to 30%', '30 to 40%', 'Over 40%']);
  assert.deepEqual(sueldo.etiquetasTramosLlega(t.es, [0.175, 0.3, 0.4]), ['Hasta el 17,5 % del ingreso', 'Del 17,5 al 30 %', 'Del 30 al 40 %', 'Más del 40 %']);
  // Las claves nuevas dan, con 30 y 40, los mismos textos que las de siempre (las que lee la comprobación de R)
  for (const idioma of ['es', 'en']) {
    const viejo = (n) => t[idioma](`interfaz.leyenda.llega_${n}`);
    assert.deepEqual(sueldo.etiquetasTramosLlega(t[idioma], [0.2, 0.3, 0.4]).slice(-2), [viejo(2), viejo(3)], idioma);
    assert.equal(sueldo.etiquetasTramosLlega(t[idioma], [0.3, 0.35, 0.4])[0], viejo(1), idioma);
  }
});

test('colorLlega: la llave, con cinco tramos y sus colores; las demás fichas, con los tres de siempre', () => {
  const perfiles = { llave: { ingreso: { serie: 'renta_hogar', divisor: 12 }, vivienda: { serie: 'alquiler_mes' } } };
  const casos = (expresion) => expresion.slice(3, -1).filter((_, i) => i % 2 === 0);
  const tonos = (expresion) => [...expresion.slice(3, -1).filter((_, i) => i % 2 === 1), expresion.at(-1)];
  const llave = conLlave.sueldo.colorLlega(conLlave.sueldo.calculoLlega({ ficha: 'llave', perfiles }), 'seccion', paleta);
  assert.deepEqual(casos(llave).map((c) => c[2]), LLAVE);
  assert.deepEqual(tonos(llave), ['#r1', '#r2', '#r3', '#r4', '#r7']);
  assert.equal(llave[2], '#fuera');
  const tartera = conLlave.sueldo.colorLlega(conLlave.sueldo.calculoLlega({
    ficha: 'tartera', perfiles: { tartera: { ingreso: { tipo: 'fijo', valor: 1200 } } }, superficie: 50,
  }), 'seccion', paleta);
  assert.deepEqual(casos(tartera).map((c) => c[2]), [0.3, 0.4]);
  assert.deepEqual(tonos(tartera), paleta.llega);
  // Sin la clave (el supuestos.js de ahora, si aún no la trae), la llave como las demás
  if (!sueldo.LIMITES_LLEGA_LLAVE) {
    const antes = sueldo.colorLlega(sueldo.calculoLlega({ ficha: 'llave', perfiles }), 'seccion', paleta);
    assert.deepEqual(casos(antes).map((c) => c[2]), [0.3, 0.4]);
  }
});

// DOM mínimo para pintarLeyenda() (como en sin_dato.test.mjs)
class Nodo {
  constructor(etiqueta) { this.etiqueta = etiqueta; this.hijos = []; this.className = ''; this.style = {}; this.atributos = {}; this.texto = ''; }
  get textContent() { return this.texto + this.hijos.map((h) => h.textContent).join(''); }
  get children() { return this.hijos.filter((h) => h.etiqueta !== '#texto'); }
  set textContent(v) { this.texto = String(v); this.hijos = []; }
  append(...xs) { for (const x of xs) this.hijos.push(typeof x === 'string' ? Object.assign(new Nodo('#texto'), { texto: x }) : x); }
  replaceChildren(...xs) { this.hijos = []; this.append(...xs); }
  setAttribute(k, v) { this.atributos[k] = v; }
  addEventListener() {}
  todos() { return [this, ...this.hijos.flatMap((h) => h.todos())]; }
  conClase(c) { return this.todos().filter((n) => String(n.className).split(' ').includes(c)); }
  querySelectorAll() { return []; }
}
globalThis.document = { createElement: (e) => new Nodo(e), documentElement: {} };
globalThis.getComputedStyle = () => ({ getPropertyValue: (p) => (Number(/--rampa-(\d+)/.exec(p)?.[1]) <= 7 ? '#777' : '') });

test('leyenda: con la llave, cinco tramos con sus pasos y la nota del tramo partido; si no, como antes', () => {
  const pintar = (idioma, datos) => {
    const con = new Nodo('div');
    conLlave.leyenda.pintarLeyenda(con, t[idioma], { modo: 'llega', vivienda: 'x', periodo: 2024, ...datos });
    const items = con.conClase('leyenda-llega')[0].children;
    return {
      textos: items.map((li) => li.children[1].textContent),
      clases: items.map((li) => li.children[0].className.replace('leyenda-muestra ', '')),
      nota: con.conClase('leyenda-tramos-partidos')[0]?.textContent ?? null,
    };
  };
  const llave = pintar('es', { limites: LLAVE });
  assert.deepEqual(llave.textos, ['Hasta el 20 % del ingreso', 'Del 20 al 25 %', 'Del 25 al 30 %', 'Del 30 al 40 %', 'Más del 40 %']);
  assert.deepEqual(llave.clases, ['tramo-1', 'tramo-2', 'tramo-3', 'tramo-4', 'tramo-7']);
  assert.equal(llave.nota, 'Con «Hogar del barrio», el tramo hasta el 30 % va partido: con la renta media de todos los hogares de la sección, el alquiler mediano no pasa del 30 % en casi todas.');
  assert.match(pintar('en', { limites: LLAVE }).nota, /^With “Neighbourhood household”, the band up to 30% is split/);
  // La nota es de las que calla la leyenda compacta
  assert.match(leerTexto('web', 'estilo', 'sitio.css'), /\.leyenda-compacta :is\([^)]*\.leyenda-supuestos[^)]*\) \{ display: none; \}/);
  // Sin `limites`, o con los de siempre: tres tramos y sin nota
  for (const datos of [{}, { limites: [0.3, 0.4] }]) {
    const tres = pintar('es', datos);
    assert.deepEqual(tres.textos, ['Hasta el 30 % del ingreso', 'Del 30 al 40 %', 'Más del 40 %']);
    assert.deepEqual(tres.clases, ['tramo-1', 'tramo-4', 'tramo-7']);
    assert.equal(tres.nota, null);
  }
  // Con la regla residual, sus tres tramos, aunque lleguen los de la llave
  const residual = pintar('es', { limites: LLAVE, residual: { texto: 'línea' } });
  assert.deepEqual(residual.textos, ['interfaz.residual.tramo_1', 'interfaz.residual.tramo_2', 'interfaz.residual.tramo_3'].map((c) => t.es(c)));
  assert.equal(residual.nota, null);
});

test('principal.js y ficha.js: la ficha, la leyenda y la imagen, con los tramos de la ficha', () => {
  const js = leerTexto('web', 'js', 'principal.js');
  // Ficha: el tramo y «en el límite», con los cortes de la ficha, que van en el valor
  assert.match(js, /const limites = limitesLlega\(estado\.ficha\);[^\n]*\n\s*const valor = \{ \.\.\.r, tramo: porResidual \? linea\.tramo : tramoLlega\(r\.ratio, limites\), limites,/);
  assert.match(js, /enLimiteLlega\(r\.ratio, margen, fijoLlega\(r\), limites\)/);
  // Leyenda y PNG
  assert.match(js, /leyenda\.limites = limitesLlega\(estado\.ficha\);/);
  assert.match(js, /const textos = etiquetasTramosLlega\(t, limitesLlega\(estado\.ficha\)\);\s*const tonos = coloresLlega\(colores, textos\.length\);/);
  // El color del mapa sale de colorLlega(), que toma los cortes de la ficha del cálculo
  assert.match(leerTexto('web', 'js', 'sueldo.js'), /const limites = limitesLlega\(calculo\.ficha\);\s*const tonos = coloresLlega\(colores, limites\.length \+ 1\);/);
  const ficha = leerTexto('web', 'js', 'ficha.js');
  assert.match(ficha, /etiquetasTramosLlega\(t, valor\.limites \?\? LIMITES_LLEGA\)/);
  assert.match(ficha, /clasesLlega\(textos\.length, rampaDeCss\(\)\.length\)/);
});
