// Nombres de los distritos (decisión del autor, 1-dic-2026): `distrito` de territorios.json, desde
// inventario/nombres_distritos.csv, en la etiqueta del mapa, la ficha, el comparador y el CSV.
//
//   node --test pruebas/web/distritos.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { distritoConNombre } from '../../web/js/nombres.js';

const territorios = { distrito: { 2807903: 'Retiro' } };

test('distritoConNombre: número y nombre si lo hay; si no, el número', () => {
  assert.equal(distritoConNombre('2807903012', territorios), '03 · Retiro');   // sección
  assert.equal(distritoConNombre('2807903', territorios), '03 · Retiro');      // distrito
  assert.equal(distritoConNombre('2807904001', territorios), '04');
  assert.equal(distritoConNombre('0801901001', {}), '01');
  assert.equal(distritoConNombre('0801901001', null), '01');
});

test('la etiqueta, la ficha, el comparador y el CSV usan distritoConNombre()', () => {
  const leer = (f) => readFileSync(new URL(`../../web/js/${f}`, import.meta.url), 'utf8');
  const principal = leer('principal.js');
  assert.match(principal, /interfaz\.etiqueta\.distrito', \{ distrito: distritoConNombre\(codigo, territorios\) \}/);
  assert.match(principal, /su_distrito', \{ nombre: distritoConNombre\(codigo, territorios\) \}/);
  assert.match(principal, /nombre_seccion', \{ municipio, distrito: distritoConNombre\(codigo, territorios\)/);
  assert.match(leer('ficha.js'), /'vocabulario\.nivel\.distrito', distritoConNombre\(codigo, territorios\)/);
  assert.match(leer('comparador.js'), /nivel\.distrito'\)\} \$\{distritoConNombre\(codigo, territorios\)\}/);
});

const RUTA = new URL('../../web/datos/territorios.json', import.meta.url);
test('exportación del pipeline: cada distrito con nombre es de un municipio que existe, con siete cifras', { skip: !existsSync(RUTA) && 'sin exportación' }, () => {
  const t = JSON.parse(readFileSync(RUTA, 'utf8'));
  for (const [codigo, nombre] of Object.entries(t.distrito ?? {})) {
    assert.match(codigo, /^\d{7}$/);
    assert.ok(t.municipio[codigo.slice(0, 5)], codigo);
    assert.ok(typeof nombre === 'string' && nombre.trim().length > 0, codigo);
  }
});
