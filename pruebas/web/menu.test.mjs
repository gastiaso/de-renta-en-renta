// Desplegable de mapas agrupado (decisión del autor, 1-dic-2026): `menu` de cada mapa del
// manifiesto, `menus` con el orden de los grupos y sus textos en `vocabulario.menu` de los
// diccionarios. Se comprueba el orden, los <optgroup> y, con la exportación del pipeline, que cada
// mapa tiene grupo y que el grupo tiene texto en los dos idiomas.
//
//   node --test pruebas/web/menu.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ordenarPorMenu, nodosOpciones } from '../../web/js/barra_vista.js';

const leer = (...partes) => JSON.parse(readFileSync(new URL(`../../${partes.join('/')}`, import.meta.url), 'utf8'));

// Lo justo del DOM para nodosOpciones()
const documento = {
  createElement(etiqueta) {
    return {
      etiqueta, hijos: [], label: '', value: '', textContent: '', disabled: false,
      append(...n) { this.hijos.push(...n); },
    };
  },
};

test('ordenarPorMenu: sin grupo delante, los grupos en el orden del manifiesto y «próximamente» al final', () => {
  const opciones = [
    { valor: 'renta_persona', menu: 'renta' },
    { valor: 'alquiler_mes', menu: 'alquiler' },
    { valor: 'valor_tasado_m2', menu: 'compra' },
    { valor: 'proximamente:precio_oferta', desactivada: true },
    { valor: 'alquiler_m2', menu: 'alquiler' },
    { valor: '', texto: '¿Te llega?' },
    { valor: 'otro', menu: 'desconocido' },
    { valor: 'viviendas_turisticas', menu: 'turismo' },
  ];
  const orden = ordenarPorMenu(opciones, ['alquiler', 'compra', 'renta', 'turismo']).map((o) => o.valor);
  assert.deepEqual(orden, ['', 'alquiler_mes', 'alquiler_m2', 'valor_tasado_m2', 'renta_persona', 'viviendas_turisticas',
    'otro', 'proximamente:precio_oferta']);
  // Sin lista de menús, el orden de llegada dentro de cada grupo, sin perder ninguna
  assert.equal(ordenarPorMenu(opciones).length, opciones.length);
});

test('nodosOpciones: las opciones seguidas del mismo grupo, en un <optgroup>; las demás, sueltas', () => {
  const nodos = nodosOpciones([
    { valor: '', texto: '¿Te llega?' },
    { valor: 'a', texto: 'A', grupo: 'Alquiler' },
    { valor: 'b', texto: 'B', grupo: 'Alquiler' },
    { valor: 'c', texto: 'C', grupo: 'Compra' },
    { valor: 'p', texto: 'P', desactivada: true },
  ], documento);
  assert.deepEqual(nodos.map((n) => n.etiqueta), ['option', 'optgroup', 'optgroup', 'option']);
  assert.equal(nodos[1].label, 'Alquiler');
  assert.deepEqual(nodos[1].hijos.map((o) => o.value), ['a', 'b']);
  assert.deepEqual(nodos[2].hijos.map((o) => o.value), ['c']);
  assert.equal(nodos[3].disabled, true);
});

test('principal.js: el desplegable de mapas sale agrupado por `menu`, con el texto del vocabulario', () => {
  const js = readFileSync(new URL('../../web/js/principal.js', import.meta.url), 'utf8');
  assert.match(js, /ordenarPorMenu\(mapas, m\.menus \?\? \[\]\)/);
  assert.match(js, /vocabulario\.menu\.\$\{menu\}/);
});

const MANIFIESTO = new URL('../../web/datos/manifiesto.json', import.meta.url);
test('exportación del pipeline: cada mapa con su grupo, y cada grupo en `menus` y con texto en los dos idiomas', { skip: !existsSync(MANIFIESTO) && 'sin exportación' }, () => {
  const m = leer('web', 'datos', 'manifiesto.json');
  assert.ok(Array.isArray(m.menus) && m.menus.length >= 4, 'menus');
  const capas = ['notariado', 'portales']
    .map((c) => new URL(`../../web/datos/${c}/manifiesto.json`, import.meta.url))
    .filter((u) => existsSync(u))
    .map((u) => JSON.parse(readFileSync(u, 'utf8')))
    .filter((c) => c.activa);
  const mapas = Object.assign({}, m.mapas, ...capas.map((c) => c.mapas ?? {}));
  for (const [id, def] of Object.entries(mapas)) {
    assert.ok(m.menus.includes(def.menu), `${id}: ${def.menu}`);
  }
  for (const idioma of ['es', 'en']) {
    const ruta = new URL(`../../web/i18n/${idioma}.json`, import.meta.url);
    if (!existsSync(ruta)) continue;
    const dic = JSON.parse(readFileSync(ruta, 'utf8'));
    for (const menu of m.menus) assert.ok(dic.vocabulario?.menu?.[menu], `${idioma}: ${menu}`);
  }
});
