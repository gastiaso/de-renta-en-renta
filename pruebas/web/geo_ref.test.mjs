// Cifras de otro término (29-nov-2026; contrato de datos-tanda2). El manifiesto lleva `indicadores.<serie>.geo_ref` =
// {nivel: {periodo: {geo_ref: [códigos]}}} (geo_ref_web() de R/web_exportar.R): hoy, los 14 municipios que el INE da con
// su término de 2011 en las viviendas turísticas hasta febrero de 2023. El texto, en vocabulario.geo_ref.<geo_ref>
// (inventario/vocabulario.csv, por exportar_i18n()). La web lo dice:
//   - en la ficha de la sección o del territorio, cuando su código está en el periodo que se ve (una nota);
//   - en su evolución, si alguno de sus periodos lo está (la nota, con qué periodos, en tramos seguidos);
//   - en «Ver como tabla», con una marca en el estado de la fila y la nota bajo el resumen.
// Lectura opcional: sin la clave en el manifiesto o sin el texto, nada. Las pruebas que necesitan web/datos/ se
// saltan sin él (un clon antes de la exportación).
//   node --test pruebas/web/geo_ref.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');
const leerJson = (...ruta) => JSON.parse(leerTexto(...ruta));
const D = await import(pathToFileURL(join(raiz, 'web', 'js', 'datos.js')).href);

const DEF = { geo_ref: { municipio: { '2020-08': { 2011: ['04029', '06015'] }, '2021-02': { 2011: ['04029'] }, '2023-02': { 2011: ['04029', '06015'] } } } };

test('geoRefDe(): el geo_ref de un territorio por nivel, periodo y código; si no está, null', () => {
  assert.equal(D.geoRefDe(DEF, 'municipio', '2020-08', '04029'), '2011');
  assert.equal(D.geoRefDe(DEF, 'municipio', '2023-02', '06015'), '2011');
  assert.equal(D.geoRefDe(DEF, 'municipio', '2021-02', '06015'), null);
  assert.equal(D.geoRefDe(DEF, 'municipio', '2024-02', '04029'), null);
  assert.equal(D.geoRefDe(DEF, 'provincia', '2020-08', '04'), null);
  assert.equal(D.geoRefDe({ geo_ref: { sc: { 2024: { 2011: ['0401301001'] } } } }, 'sc', 2024, '0401301001'), '2011');
  for (const sin of [{}, null, undefined, { geo_ref: null }, { geo_ref: { municipio: { '2020-08': 'x' } } }]) {
    assert.equal(D.geoRefDe(sin, 'municipio', '2020-08', '04029'), null);
  }
});

test('tramosGeoRef(): los periodos de otro término de la evolución, en tramos seguidos', () => {
  const periodos = ['2020-08', '2021-02', '2021-08', '2022-02', '2022-08', '2023-02', '2024-02'];
  const seis = { geo_ref: { municipio: Object.fromEntries(periodos.slice(0, 6).map((p) => [p, { 2011: ['04029'] }])) } };
  assert.deepEqual(D.tramosGeoRef(seis, 'municipio', '04029', periodos), { 2011: [['2020-08', '2023-02']] });
  // Con huecos, un tramo por racha; un periodo suelto, desde = hasta
  assert.deepEqual(D.tramosGeoRef(DEF, 'municipio', '04029', periodos), { 2011: [['2020-08', '2021-02'], ['2023-02', '2023-02']] });
  assert.deepEqual(D.tramosGeoRef(DEF, 'municipio', '06015', periodos), { 2011: [['2020-08', '2020-08'], ['2023-02', '2023-02']] });
  assert.deepEqual(D.tramosGeoRef(DEF, 'municipio', '18140', periodos), {});
  assert.deepEqual(D.tramosGeoRef({}, 'municipio', '04029', periodos), {});
  assert.deepEqual(D.tramosGeoRef(DEF, 'municipio', '04029', null), {});
});

test('principal.js: la nota en las dos fichas y en la evolución, y la marca y la nota en «Ver como tabla»', () => {
  const js = leerTexto('web', 'js', 'principal.js');
  const cuerpo = (nombre) => js.split(nombre)[1].split('\n}\n')[0];
  // Ficha: la serie que da color en su periodo, con el texto del vocabulario si existe
  const nota = cuerpo('function notaGeoRef(');
  assert.match(nota, /geoRefDe\(def, nivel, periodoPara\(def, v\.referencia\), codigo\)/);
  assert.match(nota, /if \(ref && t\.existe\(`vocabulario\.geo_ref\.\$\{ref\}`\)\)/);
  assert.match(js, /notas: \[\.\.\.notaCausa\(v, estadoSeccion, fiabilidad\), \.\.\.notaGeoRef\(v, 'sc', codigo\),/);
  assert.match(js, /notas\.push\(\.\.\.notaCausa\(v, estadoCifraT, fiabilidad\), \.\.\.notaGeoRef\(v, nivel, codigo\),/);
  // Evolución: en las dos pasadas (sin y con gráfico)
  assert.match(cuerpo('function notasGeoRefEvolucion('), /tramosGeoRef\(m\.indicadores\[serie\], nivel, codigo, periodos\)/);
  assert.match(cuerpo('function pintarEvolucion('), /notas: notasGeoRefEvolucion\(v, nivel, codigo, periodos\),/);
  assert.match(cuerpo('function pintarGraficoEvolucion('), /\}\), \.\.\.\(datosSerie\.notas \?\? \[\]\)\],/);
  // «Ver como tabla»: la marca en el estado y la nota una vez por geo_ref
  const tabla = cuerpo('async function datosTabla(');
  assert.match(tabla, /t\('interfaz\.tabla\.estado_geo_ref', \{ estado: textoEstado\(estadoFila\), ref \}\)/);
  assert.match(tabla, /for \(const ref of refsTabla\) notas\.push\(t\(`vocabulario\.geo_ref\.\$\{ref\}`\)\);/);
});

test('textos: las claves de interfaz en los dos idiomas, con sus marcas', () => {
  for (const idioma of ['es', 'en']) {
    const i = leerJson('web', 'i18n', `${idioma}.json`).interfaz;
    assert.match(i.ficha.geo_ref_evolucion, /\{nota\}.*\{periodos\}/, idioma);
    assert.match(i.ficha.geo_ref_tramo, /\{desde\}.*\{hasta\}/, idioma);
    assert.match(i.tabla.estado_geo_ref, /\{estado\}.*\{ref\}/, idioma);
  }
});

test('con la exportación que ya lo trae: cada geo_ref con su texto en los dos idiomas y códigos del índice de su nivel', (ctx) => {
  if (!existsSync(join(raiz, 'web', 'datos', 'manifiesto.json'))) return ctx.skip('sin web/datos/ (antes de la exportación)');
  const m = leerJson('web', 'datos', 'manifiesto.json');
  for (const [serie, def] of Object.entries(m.indicadores)) {
    for (const [nivel, periodos] of Object.entries(def.geo_ref ?? {})) {
      const indice = new Set(leerJson('web', 'datos', 'indices', `${nivel}.json`).map(String));
      for (const [periodo, porRef] of Object.entries(periodos)) {
        assert.ok((def.periodos ?? []).map(String).includes(periodo), `${serie}: periodo ${periodo} fuera de la serie`);
        for (const [ref, codigos] of Object.entries(porRef)) {
          for (const idioma of ['es', 'en']) assert.ok(leerJson('web', 'i18n', `${idioma}.json`).vocabulario.geo_ref?.[ref], `${serie}: falta vocabulario.geo_ref.${ref} (${idioma})`);
          assert.ok(Array.isArray(codigos), `${serie}, ${nivel}, ${periodo}: siempre lista`);
          for (const c of codigos) assert.ok(indice.has(String(c)), `${serie}, ${nivel}: ${c} fuera del índice`);
        }
      }
    }
  }
});
