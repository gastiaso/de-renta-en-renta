// Pruebas del especial del Sorteo de Navidad (gordo.html, 22-dic-2026) sin navegador
// (web/js/gordo_datos.js), con datos inventados; si el pipeline ya ha exportado web/datos/gordo/, se
// comprueba también su contrato. Y la página: cabecera, textos en los dos idiomas y estilos.
// Se ejecutan desde la raíz del proyecto, sin paquetes:
//   node --test pruebas/web/gordo.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();
const G = await import(pathToFileURL(join(raiz, 'web/js/gordo_datos.js')).href);
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');
const leerJson = (...ruta) => JSON.parse(leerTexto(...ruta));
const SITIO = 'https://gastiaso.github.io/de-renta-en-renta/';

// Muestra inventada (ninguna cifra es de la fuente): tres sorteos, el último con el año sin terminar;
// España, dos provincias con su capital y un municipio más; el premio sube y luego lleva gravamen.
// Valor tasado, en euros por m².
const MUESTRA = {
  version: '2030-01-01',
  versiones: { mivau_valor_tasado: '2029-12-01' },
  periodos: [{ anio: 2027, trimestre: 4, parcial: false }, { anio: 2028, trimestre: 4, parcial: false }, { anio: 2029, trimestre: 2, parcial: true }],
  premios: [
    { anio: 2027, bruto: 300000, exento: null, tipo: 0, gravamen: 0, neto: 300000 },
    { anio: 2028, bruto: 400000, exento: null, tipo: 0, gravamen: 0, neto: 400000 },
    { anio: 2029, bruto: 400000, exento: 40000, tipo: 20, gravamen: 72000, neto: 328000 },
  ],
  espana: { 2027: 1500, 2028: 1600, 2029: 2000 },
  provincias: { '07': 'Balears, Illes', 13: 'Ciudad Real', 44: 'Teruel' },
  valores: {
    2027: { '07': 2000, 13: 600 },
    2028: { '07': 2500, 13: 800 },
    2029: { '07': 4100, 13: 820 },
  },
  capitales: { '07': '07040', 13: '13034', 44: '44216' },
  municipios: { '07040': 'Palma', 13034: 'Ciudad Real', 44216: 'Teruel', '07026': 'Eivissa' },
  tasado: {
    2027: { '07040': 2500, 13034: 900 },
    2028: { '07040': 3000, 13034: 1000 },
    2029: { '07040': 3700, 13034: 1000, '07026': 5000 },
  },
};

test('tramos: tres o más, de dos a tres, de uno y medio a dos, de uno a uno y medio, y «no llega»', () => {
  assert.deepEqual([4.03, 3, 2.99, 2, 1.99, 1.5, 1.49, 1, 0.99, 0].map(G.tramo), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
  assert.equal(G.TRAMOS.at(-1).clave, 'no_llega');
  assert.equal(G.TRAMOS.filter((t) => t.trama).length, 1);
});

test('el piso: las superficies de «Tu sueldo» y, por defecto, la mayor', () => {
  const { SUPUESTOS } = JSON.parse(JSON.stringify({ SUPUESTOS: { superficies: G.PISOS } }));
  assert.deepEqual(SUPUESTOS.superficies, [50, 70, 90]);
  assert.equal(G.PISO_DEFECTO, 90);
  assert.match(leerTexto('web', 'js', 'gordo_datos.js'), /import \{ SUPUESTOS \} from '\.\/supuestos\.js';/);
});

test('nombres: el artículo o el apellido de detrás de la coma, delante', () => {
  assert.equal(G.nombreNatural('Balears, Illes'), 'Illes Balears');
  assert.equal(G.nombreNatural('Palmas de Gran Canaria, Las'), 'Las Palmas de Gran Canaria');
  assert.equal(G.nombreNatural('Valencia/València'), 'Valencia/València');
});

test('año móvil: los doce meses que acaban en el trimestre del periodo', () => {
  assert.deepEqual(G.mesesDelPeriodo({ anio: 2026, trimestre: 2 }), { desde: '2025-07', hasta: '2026-06' });
  assert.deepEqual(G.mesesDelPeriodo({ anio: 2026, trimestre: 1 }), { desde: '2025-04', hasta: '2026-03' });
  assert.deepEqual(G.mesesDelPeriodo({ anio: 2026, trimestre: 3 }), { desde: '2025-10', hasta: '2026-09' });
  assert.deepEqual(G.mesesDelPeriodo({ anio: 2026, trimestre: 4 }), { desde: '2026-01', hasta: '2026-12' });
});

test('años seguidos, en tramos', () => {
  assert.deepEqual(G.rangos([2013, 2011, 2012, 2016]), [[2011, 2013], [2016, 2016]]);
  assert.deepEqual(G.rangos([]), []);
});

test('la misma cuenta en todas las escalas: premio neto entre la superficie del piso por el valor tasado', () => {
  const m = G.preparar(MUESTRA);   // piso de 90 m²
  assert.deepEqual(m.anios, [2027, 2028, 2029]);
  assert.equal(m.piso, 90);
  const baleares = m.provincia(2029, '07');
  assert.equal(baleares.nombre, 'Illes Balears');
  assert.equal(baleares.m2, 4100);
  assert.equal(baleares.importe, 369000);
  assert.equal(baleares.veces, 328000 / 369000);
  assert.equal(baleares.metros, 80);
  assert.equal(baleares.sobra, -41000);
  assert.equal(baleares.alcanza, false);
  const espana = m.espana(2029);
  assert.equal(espana.importe, 180000);
  assert.equal(espana.metros, 164);
  assert.deepEqual(m.provincia(2029, G.ESPANA), espana);
  // El municipio, con la misma función: solo cambia el valor tasado
  const palma = m.municipio(2029, '07040');
  assert.equal(palma.importe, 3700 * 90);
  assert.equal(palma.metros, 328000 / 3700);
  assert.equal(palma.alcanza, false);
  assert.equal(m.capitalDe(2029, '07').id, '07040');
  // Sin valor tasado ese sorteo, o fuera del fichero: sin dato, no cero
  assert.equal(m.provincia(2029, '44').sinDato, true);
  assert.equal(m.municipio(2029, '44216').sinDato, true);
  assert.equal(m.municipio(2027, '07026').sinDato, true);
  assert.equal(m.municipio(2029, '99999').sinDato, true);
  assert.equal(m.conDato(m.provinciasDe(2029)).length, 2);
  assert.equal(m.municipiosDe(2029).length, 3);
  assert.deepEqual(m.provinciasNoLlega(2029).map((f) => f.id), ['07']);
  assert.deepEqual(m.capitalesNoLlega(2029).map((f) => f.id), ['07040']);
  assert.deepEqual(m.municipiosNoLlega(2029).map((f) => f.id), ['07026', '07040']);   // la más cara, primero
  assert.deepEqual(m.provinciasNoLlega(2028), []);
  assert.deepEqual(m.provinciasCaras(1).map((f) => f.id), ['07']);
  assert.deepEqual(m.capitalesCaras(5).map((f) => f.id), ['07040', '13034']);
  // La escala común cubre el mayor coste y el mayor premio de toda la serie (provincias y capitales)
  assert.equal(m.escala, 400000 * 1.04);
});

test('con otro piso cambia el coste y quién llega, pero no los metros que compra el décimo', () => {
  const grande = G.preparar(MUESTRA, 90), chico = G.preparar(MUESTRA, 50);
  assert.equal(chico.provincia(2029, '07').importe, 205000);
  assert.equal(chico.provincia(2029, '07').alcanza, true);
  assert.equal(chico.provincia(2029, '07').metros, grande.provincia(2029, '07').metros);
  assert.deepEqual(chico.municipiosNoLlega(2029).map((f) => f.id), []);
  // El justo llega: 328.000 € entre 4.100 €/m² son 80 m²
  const justo = structuredClone(MUESTRA);
  justo.valores[2029]['07'] = 328000 / 90;
  const f = G.preparar(justo).provincia(2029, '07');
  assert.ok(Math.abs(f.veces - 1) < 1e-12);
});

test('resumen: máximo y mínimo de España en metros, sorteos en que llega en todas partes y hitos del premio', () => {
  const m = G.preparar(MUESTRA);
  const r = G.resumen(m);
  assert.equal(r.maximo.anio, 2028);     // 400.000 € / 1.600 €/m² = 250 m²
  assert.equal(r.minimo.anio, 2029);     // 164 m²
  assert.equal(r.subida.anio, 2028);
  assert.equal(r.gravamen.anio, 2029);
  assert.equal(r.netoDesde, 2029);
  assert.deepEqual(r.todasProvincias, [2027, 2028]);
  assert.deepEqual(r.todasCapitales, [2027, 2028]);
  assert.deepEqual(r.peorCapital, { id: '07040', sorteos: 1 });
  assert.equal(r.ultimo.provinciasCon, 2);
  assert.equal(r.ultimo.capitalesCon, 2);
  assert.equal(r.serie.length, 3);
  // Con el piso pequeño llega en todas: el máximo y el mínimo de España no cambian
  const chico = G.resumen(G.preparar(MUESTRA, 50));
  assert.deepEqual(chico.todasProvincias, [2027, 2028, 2029]);
  assert.equal(chico.maximo.anio, 2028);
  assert.equal(chico.peorCapital, null);
});

test('dirección: idioma, sorteo, piso y capital; lo que no vale se ignora y lo que es por defecto no se escribe', () => {
  const m = G.preparar(MUESTRA);
  assert.deepEqual(G.leerEstado('', m), { idioma: 'es', anio: 2029, piso: 90, capital: null });
  assert.deepEqual(G.leerEstado('?idioma=en&sorteo=2027&piso=70&capital=13034', m), { idioma: 'en', anio: 2027, piso: 70, capital: '13034' });
  assert.deepEqual(G.leerEstado('?sorteo=1999&piso=80&capital=07026', m), { idioma: 'es', anio: 2029, piso: 90, capital: null });   // 07026 no es capital
  assert.deepEqual(G.leerEstado('?sorteo=abc&piso=x&capital=<x>', m), { idioma: 'es', anio: 2029, piso: 90, capital: null });
  assert.equal(G.consulta({ idioma: 'es', anio: 2029, piso: 90, capital: null }, m), '');
  assert.equal(G.consulta({ idioma: 'en', anio: 2027, piso: 50, capital: '13034' }, m), '?idioma=en&sorteo=2027&piso=50&capital=13034');
});

test('colores de las series: el color sigue al territorio de un gráfico a otro', () => {
  const fijos = {};
  assert.deepEqual(G.repartirColores(['28', '07', '20'], ['a', 'b', 'c', 'd'], fijos), { 28: 'a', '07': 'b', 20: 'c' });
  // En el segundo gráfico, los ya vistos conservan el suyo y los nuevos toman los libres
  assert.deepEqual(G.repartirColores(['28', '20', '08', '07'], ['a', 'b', 'c', 'd'], fijos), { 28: 'a', 20: 'c', '08': 'd', '07': 'b' });
  assert.deepEqual(G.repartirColores(['01', '02'], ['a'], {}), { '01': 'a', '02': null });
});

test('textos: cada clave que usan gordo.html y gordo.js está en los dos idiomas, y no sobra ninguna', () => {
  const fuente = leerTexto('web', 'js', 'gordo.js') + leerTexto('web', 'gordo.html');
  const usadas = new Set([...fuente.matchAll(/(?:t\(|data-i18n(?:-aria)?=)["'`]([a-z_]+(?:\.[a-z_0-9-]+)+)["'`]/g)].map((x) => x[1]));
  for (const t of G.TRAMOS) usadas.add(`gordo.leyenda.tramos.${t.clave}`);
  for (const c of ['sorteo', 'decimo', 'gravamen', 'queda', 'tasado', 'metros', 'provincias', 'capitales']) usadas.add(`gordo.tabla.col.${c}`);
  for (const c of ['provincias', 'capitales', 'municipios']) usadas.add(`gordo.cifras.${c}`);
  // Las que se eligen con una condición dentro de t(...)
  for (const c of ['mapa.nivel_provincias', 'mapa.nivel_municipios', 'leyenda.titulo_provincias', 'leyenda.titulo_municipios', 'globo.sobran', 'globo.faltan']) {
    assert.ok(fuente.includes(`'gordo.${c}'`), c);
    usadas.add(`gordo.${c}`);
  }
  const hojas = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [p + k] : hojas(v, `${p}${k}.`)));
  for (const idioma of ['es', 'en']) {
    const dic = leerJson('web', 'i18n', `${idioma}.json`);
    const tiene = (k) => typeof k.split('.').reduce((n, p) => n?.[p], dic) === 'string';
    assert.deepEqual([...usadas].filter((k) => !tiene(k)), [], `faltan en ${idioma}`);
    assert.deepEqual(hojas(dic.gordo, 'gordo.').filter((k) => !usadas.has(k)), [], `sobran en ${idioma}`);
    // Las marcas {…} de cada texto son las mismas en los dos idiomas
  }
  const es = leerJson('web', 'i18n', 'es.json').gordo, en = leerJson('web', 'i18n', 'en.json').gordo;
  const marcas = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort();
  for (const k of hojas(es)) {
    const de = (d) => k.split('.').reduce((n, p) => n[p], d);
    assert.deepEqual(marcas(de(en)), marcas(de(es)), k);
  }
});

test('página: salto al contenido, un título, los dos idiomas, cabecera de la puerta Explora y etiquetas para compartir', () => {
  const html = leerTexto('web', 'gordo.html');
  const cuerpo = html.split(/<body\b[^>]*>/)[1];
  const primero = /<(a|div|header|main|p|section|nav)\b[^>]*>/.exec(cuerpo.replace(/<!--[\s\S]*?-->/g, ''))?.[0] ?? '';
  assert.equal(primero, '<a class="saltar" href="#contenido" data-i18n="interfaz.saltar">');
  assert.match(html, /<main id="contenido" class="gordo" tabindex="-1">/);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  assert.match(html, /<html lang="es">/);
  assert.match(html, /<button type="button" data-idioma="es" aria-pressed="true" lang="es">ES<\/button>/);
  assert.match(html, /<button type="button" data-idioma="en" aria-pressed="false" lang="en">EN<\/button>/);
  assert.match(html, /<body data-puerta="explora">/);
  assert.match(html, /<a class="puerta-enlace" data-puerta="explora" href="mapa\.html" aria-current="true"/);
  assert.doesNotMatch(html, /aria-current="page"/);   // el especial no está en el menú
  const url = `${SITIO}gordo.html`;
  assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
  assert.ok(html.includes(`<link rel="alternate" hreflang="es" href="${url}">`));
  assert.ok(html.includes(`<link rel="alternate" hreflang="en" href="${url}?idioma=en">`));
  assert.ok(html.includes(`<meta property="og:url" content="${url}">`));
  assert.ok(html.includes(`<meta property="og:image" content="${SITIO}estilo/tarjeta.png">`));
  const titulo = /<title>([^<]*)<\/title>/.exec(html)[1];
  assert.ok(html.includes(`<meta property="og:title" content="${titulo}">`));
  assert.equal(titulo, leerJson('web', 'i18n', 'es.json').gordo.titulo_pagina);
  // Campos con nombre, ids únicos y referencias que existen
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  for (const x of html.matchAll(/(?:aria-labelledby|for)="([^"]+)"/g)) assert.ok(ids.includes(x[1]), x[1]);
  assert.match(html, /<label for="go-anio" data-i18n="gordo\.sorteo\.rotulo">/);
  // Cada id que pide gordo.js está en la página
  const pedidos = new Set([...leerTexto('web', 'js', 'gordo.js').matchAll(/\$\('([a-z-]+)'\)/g)].map((x) => x[1]));
  assert.deepEqual([...pedidos].filter((id) => !ids.includes(id)), []);
});

test('estilos: solo variables de tokens.css, sin colores escritos; los tramos, con trama donde no llega', () => {
  const css = leerTexto('web', 'estilo', 'gordo.css');
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  const tokens = leerTexto('web', 'estilo', 'tokens.css');
  for (const v of new Set([...css.matchAll(/var\((--[a-z0-9-]+)/g)].map((x) => x[1]))) {
    assert.ok(v.startsWith('--go-') || tokens.includes(`${v}:`), `${v} no está en tokens.css`);
  }
  for (let k = 0; k < G.TRAMOS.length; k++) assert.match(css, new RegExp(`\\.go-tramo-${k} \\{`));
  assert.match(css, /\.go-tramo-4 \{[^}]*repeating-linear-gradient/);
  // Las variables que gordo.js lee para el mapa y las series existen
  const js = leerTexto('web', 'js', 'gordo.js');
  for (const x of js.matchAll(/'(--[a-z0-9-]+)'/g)) assert.ok(tokens.includes(`${x[1]}:`), x[1]);
});

test('contrato de datos/gordo/gordo.json, si el pipeline ya lo ha exportado', { skip: !existsSync(join(raiz, 'web/datos/gordo/gordo.json')) }, () => {
  const d = leerJson('web', 'datos', 'gordo', 'gordo.json');
  const m = G.preparar(d);
  assert.equal(m.provincias.length, 52);
  assert.equal(m.capitales.length, 52);
  assert.equal(m.primero, 2005);
  assert.ok(m.anios.every((a, k) => k === 0 || a === m.anios[k - 1] + 1), 'sorteos seguidos');
  for (const a of m.anios) {
    assert.ok(m.espana(a).m2 > 500 && m.espana(a).m2 < 10000, `España de ${a}`);
    assert.ok(m.conDato(m.provinciasDe(a)).length >= 40, `provincias de ${a}`);
    const p = m.premio(a);
    assert.equal(p.neto, p.bruto - p.gravamen);
    assert.equal(p.gravamen, p.exento === null ? 0 : p.tipo / 100 * (p.bruto - p.exento));
  }
  assert.equal(m.conDato(m.provinciasDe(m.ultimo)).length, 52, 'provincias del último sorteo');
  assert.equal(m.conDato(m.capitalesDe(m.ultimo)).length, 52, 'capitales del último sorteo');
  assert.ok(m.capitales.every((c) => c.nombre && c.id.startsWith(c.provincia)));
  // Solo la fuente de valor tasado: ninguna otra entra en la cuenta
  assert.deepEqual(Object.keys(d.versiones), ['mivau_valor_tasado']);
  const r = G.resumen(m);
  assert.ok(r.subida && r.gravamen && r.subida.anio < r.gravamen.anio);
});
