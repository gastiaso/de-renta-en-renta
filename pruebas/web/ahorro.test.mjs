// Indicadores 32 y 33 en la web (decisiones del autor, 1-dic-2026): los años de ahorro para la entrada
// con el ahorro elegido en la barra (fórmula ahorro_a_anios, clave ahorro de la dirección y selector
// «Ahorro» de mapa.html) y los textos de las dos cifras de «renovar o mudarse». Se ejecuta desde la
// raíz del proyecto, sin paquetes:
//   node --test pruebas/web/ahorro.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();
const modulo = (ruta) => import(pathToFileURL(join(raiz, ruta)).href);
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');

// Nodos mínimos para la barra de la vista (getElementById de cada control)
class Nodo {
  constructor(id) { this.id = id; this.atributos = {}; this.dataset = {}; this.oyentes = {}; this.hijos = []; this.hidden = false; }
  setAttribute(a, v) { this.atributos[a] = String(v); }
  getAttribute(a) { return this.atributos[a] ?? null; }
  addEventListener(tipo, f) { this.oyentes[tipo] = f; }
  querySelectorAll(sel) { return this.hijos.filter((h) => sel.includes('data-ahorro') ? 'ahorro' in h.dataset : sel.includes('data-tipologia') ? 'tipologia' in h.dataset : false); }
  closest() { return this; }
  replaceChildren() {}
  append() {}
}
const nodos = {};
for (const id of ['vista-mapa', 'vista-anio', 'vista-tipologia', 'vista-ahorro', 'exportar-csv', 'exportar-png', 'exportar-estado']) nodos[id] = new Nodo(id);
for (const a of ['10', '20', '30']) {
  const b = new Nodo(`ahorro-${a}`);
  b.dataset.ahorro = a;
  b.closest = () => b;
  nodos['vista-ahorro'].hijos.push(b);
}
globalThis.document = { createElement: (e) => new Nodo(e), getElementById: (id) => nodos[id] ?? null };
globalThis.fetch = async (ruta) => ({ ok: true, json: async () => JSON.parse(leerTexto('web', ruta)) });

const { SUPUESTOS } = await modulo('web/js/supuestos.js');
const formulas = await modulo('web/js/formulas.js');
const { leerEstado, consulta } = await modulo('web/js/estado.js');
const { crearBarraVista } = await modulo('web/js/barra_vista.js');
const { cargarIdioma } = await modulo('web/js/i18n.js');
const t = { es: await cargarIdioma('es'), en: await cargarIdioma('en') };

test('supuestos.js: ahorros del 10, 20 y 30 %, el 20 por defecto; entrada y gastos de compra', () => {
  assert.deepEqual([...SUPUESTOS.ahorros], [10, 20, 30]);
  assert.equal(SUPUESTOS.ahorro_hogar, 20);
  assert.equal(SUPUESTOS.entrada_compra, 0.2);
  assert.equal(SUPUESTOS.gastos_compra, 0.1);
});

test('ahorro_a_anios: proporcional a 1 / ahorro, con la serie en el ahorro por defecto', () => {
  const f = formulas.FORMULAS.ahorro_a_anios;
  assert.equal(f.calcular(7.5, { ahorro: 0.2 }), 7.5);
  assert.equal(f.calcular(7.5, { ahorro: 0.1 }), 15);
  assert.ok(Math.abs(f.calcular(7.5, { ahorro: 0.3 }) - 5) < 1e-12);
  assert.equal(f.calcular(7.5, {}), 7.5);                  // sin ahorro, el de por defecto
  assert.equal(f.calcular(7.5, { ahorro: 0 }), 7.5);
  // la expresión de MapLibre: tal cual con el de por defecto; con otro, × el factor
  assert.deepEqual(f.expresion(['get', 'v'], { ahorro: 0.2 }), ['get', 'v']);
  assert.deepEqual(f.expresion(['get', 'v'], { ahorro: 0.1 }), ['*', ['get', 'v'], 2]);
  assert.equal(f.fijo(), 0);
  assert.equal(formulas.usaAhorro({ formula: 'ahorro_a_anios' }), true);
  assert.equal(formulas.usaAhorro({ formula: 'alquiler_mes_a_sueldo' }), false);
  assert.equal(formulas.usaAhorro({}), false);
  assert.equal(formulas.daSueldo({ formula: 'ahorro_a_anios' }), false);
});

test('ahorroDe: el de la dirección si es una opción; si no, el de por defecto', () => {
  assert.equal(formulas.ahorroDe({ ahorro: 10 }), 0.1);
  assert.equal(formulas.ahorroDe({ ahorro: 30 }), 0.3);
  assert.equal(formulas.ahorroDe({ ahorro: 25 }), 0.2);
  assert.equal(formulas.ahorroDe({}), 0.2);
  assert.equal(formulas.ahorroDe(undefined), 0.2);
});

test('dirección: ahorro=10|20|30, como número; cualquier otro, fuera', () => {
  assert.deepEqual(leerEstado('?ahorro=30&mapa=anios_ahorro_entrada'), { mapa: 'anios_ahorro_entrada', ahorro: 30 });
  assert.deepEqual(leerEstado('?ahorro=25'), {});
  assert.deepEqual(leerEstado('?ahorro=x'), {});
  assert.match(consulta({ mapa: 'anios_ahorro_entrada', ahorro: 10 }), /ahorro=10/);
});

test('textos de los supuestos: el ahorro elegido, la entrada y los gastos, en los dos idiomas', () => {
  const def = { formula: 'ahorro_a_anios' };
  const es = formulas.textoSupuestos(t.es, def, { ahorro: 0.1 });
  assert.match(es, /Ahorro del 10\s?% de la renta/);
  assert.match(es, /entrada del 20\s?% y gastos del 10\s?% del precio/);
  assert.match(formulas.textoSupuestos(t.en, def, {}), /Saving 20\s?% of income/);
  // el directo, sin supuestos; el sueldo necesario, con el umbral (sin cambios)
  assert.equal(formulas.textoSupuestos(t.es, { formula: 'directo' }, {}), null);
  assert.match(formulas.textoSupuestos(t.es, { formula: 'alquiler_m2_a_sueldo' }, { superficie_m2: 50, umbral: 0.3 }), /umbral del 30/);
});

test('mapa.html: el selector «Ahorro» lleva las opciones de supuestos.js, no se pliega y abre oculto', () => {
  const html = leerTexto('web', 'mapa.html');
  const bloque = /<div id="vista-ahorro"[^>]*>[\s\S]*?<\/div>/.exec(html)?.[0] ?? '';
  assert.match(bloque, /role="group"/);
  assert.match(bloque, /\shidden>/);
  assert.doesNotMatch(bloque, /barra-plegable/);
  assert.match(bloque, /data-i18n="interfaz\.vista\.ahorro"/);
  const botones = [...bloque.matchAll(/data-ahorro="(\d+)"/g)].map((x) => Number(x[1]));
  assert.deepEqual(botones, [...SUPUESTOS.ahorros]);
  const pulsado = /data-ahorro="(\d+)" aria-pressed="true"/.exec(bloque)?.[1];
  assert.equal(Number(pulsado), SUPUESTOS.ahorro_hogar);
});

test('barra: el selector se ve solo con ahorro, marca el elegido y avisa del cambio', () => {
  const cambios = [];
  const barra = crearBarraVista({ alCambiar: (c) => cambios.push(c), alExportar: () => {} });
  const caja = nodos['vista-ahorro'];
  barra.pintar({ mapas: [], mapa: '', periodos: [], periodo: '', tipologia: null, ahorro: 10 });
  assert.equal(caja.hidden, false);
  assert.deepEqual(caja.hijos.map((b) => b.getAttribute('aria-pressed')), ['true', 'false', 'false']);
  caja.oyentes.click({ target: caja.hijos[2] });
  assert.deepEqual(cambios, [{ ahorro: 30 }]);
  // el ya pulsado no avisa
  caja.oyentes.click({ target: caja.hijos[0] });
  assert.equal(cambios.length, 1);
  barra.pintar({ mapas: [], mapa: '', periodos: [], periodo: '', tipologia: null });
  assert.equal(caja.hidden, true);
});

test('textos de la ficha de «renovar o mudarse» y del selector, en los dos idiomas', () => {
  const es = t.es('interfaz.ficha.renovar_mudarse', { renovar: '820', mudarse: '914' });
  assert.equal(es, 'Con el contrato de 2021 renovado, 820 € al mes; con uno nuevo para una vivienda parecida, 914 € al mes.');
  assert.match(t.en('interfaz.ficha.renovar_mudarse', { renovar: '820', mudarse: '914' }), /€820 a month; .* €914 a month\.$/);
  assert.equal(t.es('interfaz.vista.ahorro'), 'Ahorro');
  assert.equal(t.en('interfaz.vista.ahorro'), 'Saving');
});

// Indicadores 41 a 43 (12-dic-2026): la nota de al lado usa el texto de sus papeles unidos por «_»
test('texto de la ficha de los indicadores 41 a 43 (las dos subidas al lado), en los dos idiomas', () => {
  assert.equal(t.es('interfaz.ficha.precio_ipc', { precio: '41,6', ipc: '20,4' }), 'Subida en cinco años: precio, 41,6 %; IPC, 20,4 %.');
  assert.equal(t.en('interfaz.ficha.precio_ipc', { precio: '41.6', ipc: '20.4' }), 'Five-year rise: price, 41.6%; CPI, 20.4%.');
  // Indicador 44 (15-dic-2026): al lado de la renta media de los contratos nuevos, el número de contratos
  assert.equal(t.es('interfaz.ficha.fianzas', { fianzas: '30.789' }), 'Contratos con fianza depositada en el año: 30.789.');
  assert.equal(t.en('interfaz.ficha.fianzas', { fianzas: '30,789' }), 'Tenancies with a deposit lodged in the year: 30,789.');
  // Indicadores 45 a 47 (16-dic-2026): al lado del % de cada uso del parque, el número de viviendas, sin decimales
  assert.equal(t.es('interfaz.ficha.viviendas', { viviendas: '4.872.395' }), 'Viviendas declaradas en este uso: 4.872.395.');
  assert.equal(t.en('interfaz.ficha.viviendas', { viviendas: '4,872,395' }), 'Declared dwellings in this use: 4,872,395.');
  // Indicadores 50 a 53 (16-dic-2026): al lado de la vivienda protegida, sus números del año
  assert.equal(t.es('interfaz.ficha.definitivas_provisionales', { definitivas: '12.858', provisionales: '15.503' }),
    'Calificaciones del año: 12.858 definitivas y 15.503 provisionales.');
  assert.equal(t.en('interfaz.ficha.terminadas', { terminadas: '93,650' }),
    'Dwellings completed in the year, open-market and subsidised: 93,650.');
  assert.equal(t.es('interfaz.ficha.aprobaciones', { aprobaciones: '53.830' }),
    'Viviendas con rehabilitación protegida aprobada en el año: 53.830.');
  // Indicadores 54 y 55 (17-dic-2026): el número de viviendas del parque, o el del boletín de 2020 con su aviso
  assert.equal(t.es('interfaz.ficha.parque', { parque: '9.082' }), 'Viviendas del parque en alquiler: 9.082.');
  assert.equal(t.en('interfaz.ficha.parque_2020', { parque_2020: '974' }),
    'Figure from the 2020 bulletin: the council did not answer the 2023 survey (974 dwellings for rent).');
  assert.ok(!t.es.existe('interfaz.ficha.parque_parque_2020'));   // cada municipio tiene una de las dos cifras
  for (const suelta of ['renovar', 'mudarse', 'precio', 'ipc', 'definitivas', 'provisionales']) {
    assert.ok(!t.es.existe(`interfaz.ficha.${suelta}`) && !t.en.existe(`interfaz.ficha.${suelta}`), suelta);   // sin todas sus cifras, esos mapas no dan nota
  }
});

test('CSV de los años de ahorro: la columna ahorro con el elegido, sin superficie ni umbral', async () => {
  const { tablaCsv } = await modulo('web/js/exportar.js');
  const base = {
    t: t.es, codigos: ['28'], valores: [9.4], estados: Uint8Array.from([0]), nombresEstado: ['dato', 'estimado', 'secreto', 'ausente'],
    nivel: 'provincia', nombreDe: () => 'Madrid', indicador: 'Años de ahorro para la entrada', unidad: 'años', tipologia: '',
    periodo: '2024', fuente: 'calculo_propio', decimales: 1, supuestos: null,
  };
  const { cabecera, filas } = tablaCsv({ ...base, transformar: (x) => formulas.FORMULAS.ahorro_a_anios.calcular(x, { ahorro: 0.1 }), ahorro: 0.1 });
  assert.equal(cabecera.at(-1), 'ahorro');
  assert.ok(!cabecera.includes('umbral'));
  assert.deepEqual(filas[0].slice(-1), [0.1]);
  assert.equal(filas[0][6], 18.8);
  assert.ok(!tablaCsv(base).cabecera.includes('ahorro'));
});
