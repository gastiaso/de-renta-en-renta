// Causa del «sin dato», línea de cobertura y lo demás que dejó para la web la auditoría de la calidad del dato
// (28-nov-2026; contrato de datos-ine, 29-nov-2026). Lectura opcional: sin los campos nuevos, todo como antes.
//   - leyenda.js: causaSinDato(), coberturaDe(), textoCobertura() y la leyenda con la causa en la clave gris y la
//     línea de cobertura bajo las claves (con un DOM mínimo);
//   - principal.js: la causa en la etiqueta del ratón (territorios en gris), en la ficha y en «Ver como tabla», y
//     la trama del secreto también en comunidades, provincias y municipios (mapa.js);
//   - ficha.js: «1 contrato», en singular; notariado.js: la nota de la foto sin umbral en las compraventas;
//   - en.json: «no census tract» (revisión del 23-nov, «Por decidir», punto 2).
//   node --test pruebas/web/sin_dato.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');
const leerJson = (...ruta) => JSON.parse(leerTexto(...ruta));
const modulo = (ruta) => import(pathToFileURL(join(raiz, ruta)).href);
globalThis.fetch = async (ruta) => ({ ok: true, json: async () => leerJson('web', ruta) });
const { cargarIdioma } = await modulo('web/js/i18n.js');
const t = { es: await cargarIdioma('es'), en: await cargarIdioma('en') };
const L = await modulo('web/js/leyenda.js');
const { notaFoto } = await modulo('web/js/notariado.js');

// Traductor con textos de más (los que exportar_i18n() escribirá desde inventario/indicadores.csv)
function conTextos(base, extra) {
  const f = (clave, valores) => (clave in extra ? extra[clave] : base(clave, valores));
  return Object.assign(f, base, { existe: (clave) => clave in extra || base.existe(clave) });
}

test('causa del gris: el texto del indicador si existe; sin él, null (como antes)', () => {
  const causa = 'Sin cifra: menos de 10 contratos declarados (la fuente no publica la mediana) o ninguno.';
  const tt = conTextos(t.es, { 'indicadores.alquiler_mes.sin_dato': causa });
  assert.equal(L.causaSinDato(tt, 'alquiler_mes'), causa);
  assert.equal(L.causaSinDato(tt, 'zona_tensionada'), null);
  assert.equal(L.causaSinDato(tt, null), null);
  assert.equal(L.causaSinDato(null, 'alquiler_mes'), null);
});

test('cobertura: del manifiesto por nivel y periodo; si falta o no cuadra, null', () => {
  const def = { cobertura: { municipio: { 2024: [2555, 8131, 94], '2026-05': [8000, 8131, 99.9] }, sc: { 2024: [30000, 36333, 97.2] } } };
  assert.deepEqual(L.coberturaDe(def, 'municipio', 2024), { con: 2555, total: 8131, pct: 94 });
  assert.deepEqual(L.coberturaDe(def, 'municipio', '2026-05'), { con: 8000, total: 8131, pct: 99.9 });
  assert.equal(L.coberturaDe(def, 'provincia', 2024), null);
  assert.equal(L.coberturaDe(def, 'municipio', 2023), null);
  assert.equal(L.coberturaDe({}, 'municipio', 2024), null);
  assert.equal(L.coberturaDe(null, 'municipio', 2024), null);
  for (const mal of [[10, 5, 50], [1, 0, 50], [1, 2], [1, 2, 120], [1, 2, null], ['a', 2, 3]]) {
    assert.equal(L.coberturaDe({ cobertura: { sc: { 2024: mal } } }, 'sc', 2024), null, JSON.stringify(mal));
  }
  assert.equal(L.textoCobertura(t.es, def, 'municipio', 2024), 'Con cifra: 2.555 de 8.131 municipios, donde vive el 94,0 % de la población (Censo 2021).');
  assert.equal(L.textoCobertura(t.en, def, 'sc', 2024), 'With a figure: 30,000 of 36,333 census tracts, home to 97.2% of the population (2021 Census).');
  assert.equal(L.textoCobertura(t.es, def, 'nacional', 2024), null);
  assert.equal(L.textoCobertura(t.es, {}, 'municipio', 2024), null);
});

// DOM mínimo para pintarLeyenda(): crea, añade, clases, atributos y una búsqueda por clase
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
// La rampa de colores, de las variables de CSS (colores.js): siete pasos
globalThis.getComputedStyle = () => ({ getPropertyValue: (p) => (Number(/--rampa-(\d+)/.exec(p)?.[1]) <= 7 ? '#777' : '') });

test('leyenda: la causa sustituye a «Sin dato» en la clave gris y la cobertura va bajo las claves; sin ellas, como antes', () => {
  const mapaDef = { base: 'alquiler_mes', formula: 'directo', cortes: [325, 400, 450, 500, 600, 700], decimales: 0 };
  const comun = { modo: 'necesario', mapaId: 'alquiler_mes', mapaDef, nivel: 'municipio', periodo: 2024 };
  const causa = 'Sin cifra: menos de 10 contratos declarados o ninguno.';
  const cobertura = L.textoCobertura(t.es, { cobertura: { municipio: { 2024: [2555, 8131, 94] } } }, 'municipio', 2024);
  const con = new Nodo('div');
  L.pintarLeyenda(con, t.es, { ...comun, sinDato: causa, cobertura });
  const item = con.conClase('leyenda-con-causa');
  assert.equal(item.length, 1);
  assert.equal(item[0].conClase('leyenda-clave-corta')[0].textContent, 'Sin dato');   // la forma compacta vuelve a ella
  assert.equal(item[0].conClase('leyenda-causa')[0].textContent, causa);
  assert.equal(con.conClase('leyenda-cobertura')[0]?.textContent, cobertura);
  const sin = new Nodo('div');
  L.pintarLeyenda(sin, t.es, comun);
  assert.equal(sin.conClase('leyenda-con-causa').length, 0);
  assert.equal(sin.conClase('leyenda-causa').length, 0);
  assert.equal(sin.conClase('leyenda-cobertura').length, 0);
  assert.equal(sin.conClase('leyenda-clave-corta')[0].textContent, 'Sin dato');
  // CSS: la causa, a todo el ancho y en lugar de «Sin dato»; en la compacta, «Sin dato» y sin la causa
  const css = leerTexto('web', 'estilo', 'sitio.css');
  assert.match(css, /\.leyenda-con-causa \.leyenda-clave-corta \{ display: none; \}/);
  assert.match(css, /\.leyenda-compacta \.leyenda-con-causa \.leyenda-clave-corta \{ display: inline; \}/);
  assert.match(css, /\.leyenda-compacta \.leyenda-causa \{ display: none; \}/);
  assert.match(css, /\.leyenda-cobertura \{/);
});

test('principal.js: la causa en la leyenda, la etiqueta (territorios en gris), la ficha y la tabla; la cobertura, por escala', () => {
  const js = leerTexto('web', 'js', 'principal.js');
  const cuerpo = (nombre) => js.split(nombre)[1].split('\n}\n')[0];
  assert.match(js, /sinDato: v\.fuera \? null : causaSinDato\(t, idCausa\(v\)\),/);
  assert.match(js, /leyenda\.cobertura = coberturaLeyenda\(leyenda\.origenCobertura, leyenda\.nivel\);/);
  assert.match(js, /const idCausa = \(v\) => \(v\.modo === 'necesario' \? idTextos\(estado\.mapa\) : m\.indicadores\[v\.seriesColor\[0\]\]\?\.indicador \?\? v\.seriesColor\[0\]\);/);
  assert.match(cuerpo('function leyendaAEscala('), /const cobertura = coberturaLeyenda\(ultimaLeyenda\.origenCobertura, nivel\);/);
  assert.match(cuerpo('function etiquetaDe('), /estadoEn\(nivel, codigo, causaActual\.series\) === 'ausente' \? \[causaActual\.texto\] : \[\]/);
  // La etiqueta, más alta con la causa, por encima de la ficha flotante (z-index 4)
  assert.match(leerTexto('web', 'estilo', 'sitio.css'), /\.mapa-etiqueta \{[^}]*z-index: 5;/);
  const nota = cuerpo('function notaCausa(');
  assert.match(nota, /v\.fuera \|\| fiabilidad\?\.tipo === 'sin_contratos' \|\| m\.codificacion\.estados\[estadoIndice\] !== 'ausente'/);
  assert.match(js, /notas: \[\.\.\.notaCausa\(v, estadoSeccion, fiabilidad\),/);
  assert.match(js, /notas\.push\(\.\.\.notaCausa\(v, estadoCifraT, fiabilidad\),/);
  assert.match(cuerpo('async function datosTabla('), /if \(causa && filas\.some\(\(f\) => f\.estado === 'ausente'\)\) notas\.push\(causa\);/);
});

test('trama del secreto también fuera de las secciones: una capa por nivel en mapa.js y los códigos de principal.js', () => {
  const mapa = leerTexto('web', 'js', 'mapa.js');
  assert.match(mapa, /id: `\$\{capa\}-secreto`, type: 'fill', \.\.\.fuente\(capa\), minzoom: desde, maxzoom: hasta,\s*filter: \['in', \['get', capas\[capa\]\.id\], \['literal', \[\]\]\],\s*paint: \{ 'fill-pattern': 'trama-secreto' \},/);
  assert.equal((mapa.match(/`\$\{r\.capa\}-relleno`, `\$\{r\.capa\}-secreto`/g) ?? []).length, 2, 'las franjas de zoom de la trama siguen a las del relleno');
  assert.match(mapa, /mapa\.setFilter\(`\$\{capa\}-secreto`, \['in', \['get', capas\[capa\]\.id\], \['literal', secretos \?\? \[\]\]\]\)/);
  const js = leerTexto('web', 'js', 'principal.js');
  assert.match(js, /: secretosNivel\(nivel, v\.seriesColor\);/);
  assert.match(js, /\(estadosNivel\[nivel\] \?\?= \{\}\)\[serie\] = \{ codigos, estados: datos\.estados \};/);
});

test('«1 contrato», en singular; la foto del Notariado sin umbral en las compraventas', () => {
  for (const idioma of ['es', 'en']) {
    const f = leerJson('web', 'i18n', `${idioma}.json`).interfaz.ficha;
    assert.match(f.contratos_secreto_uno, idioma === 'es' ? /^1 contrato:/ : /^1 contract:/);
    assert.doesNotMatch(f.contratos_secreto_uno, /\{contratos\}/);
    assert.ok(f.foto_notariado_sin_umbral.includes('{fecha}') && !f.foto_notariado_sin_umbral.includes('{minimo}'), idioma);
  }
  assert.match(leerTexto('web', 'js', 'ficha.js'), /t\(f\.contratos === 1 \? 'interfaz\.ficha\.contratos_secreto_uno' : 'interfaz\.ficha\.contratos_secreto'/);
  const conUmbral = notaFoto(t.es, { foto: '2026-10-21', minimo_informadas: 20 });
  assert.match(conUmbral, /Sin precio con menos de 20 compraventas informadas/);
  const sinUmbral = notaFoto(t.es, { foto: '2026-10-21' });
  assert.match(sinUmbral, /21 de octubre de 2026/);
  assert.doesNotMatch(sinUmbral, /Sin precio|menos de/);
  assert.doesNotMatch(notaFoto(t.en, { foto: '2026-10-21' }), /fewer than/);
});

test('inglés: «no census tract» en el suelo sin sección (no «no section»)', () => {
  const en = leerJson('web', 'i18n', 'en.json');
  const textos = JSON.stringify(en.interfaz);
  assert.match(en.interfaz.ficha.sin_seccion_texto, /assigns it no census tract/);
  assert.doesNotMatch(textos, /no section\b/);
});

// --- «Sin dato en este nivel», con un texto propio por mapa (segunda tanda, 29-nov-2026) -------------------
// `indicadores.<id>.sin_dato_nivel` (de sin_dato_nivel_es y sin_dato_nivel_en de inventario/indicadores.csv, que
// exporta exportar_i18n()). Lectura opcional: sin él, la nota genérica de siempre.

const F = await modulo('web/js/ficha.js');
// Territorios mínimos (los de web/datos/territorios.json no están en un clon sin la exportación)
const territorios = { provincia: { 28: 'Madrid' }, ccaa: { 13: 'Comunidad de Madrid' }, ccaa_de_provincia: { 28: '13' } };
// Como conTextos(), pero rellenando las marcas ({nivel}) como el traductor de la página
function conTextosRellenos(base, extra) {
  const f = (clave, valores = {}) => (clave in extra
    ? extra[clave].replace(/\{(\w+)\}/g, (marca, nombre) => (nombre in valores ? valores[nombre] : marca))
    : base(clave, valores));
  return Object.assign(f, base, { existe: (clave) => clave in extra || base.existe(clave) });
}
// El traductor sin unas claves (como un diccionario anterior a exportar_i18n() que no las trae)
function sinTextos(base, claves) {
  const fuera = new Set(claves);
  const f = (clave, valores = {}) => (fuera.has(clave) ? clave : base(clave, valores));
  return Object.assign(f, base, { existe: (clave) => !fuera.has(clave) && base.existe(clave) });
}
const PROPIA_ZT = 'Las zonas de mercado residencial tensionado se declaran por municipio o por parte de un municipio (Ley 12/2023): el atlas no las resume por {nivel}; cada municipio lleva su categoría en el mapa y en su ficha.';

test('sin dato en este nivel: el texto propio del mapa si el diccionario lo trae, solo en el modo del mapa', () => {
  const tt = conTextos(t.es, { 'indicadores.zona_tensionada.sin_dato_nivel': PROPIA_ZT });
  assert.equal(F.textoSinNivel(tt, 'necesario', 'zona_tensionada'), 'indicadores.zona_tensionada.sin_dato_nivel');
  assert.equal(F.textoSinNivel(tt, 'llega', 'zona_tensionada'), null);   // en «¿te llega?» no es el mapa el que falta
  assert.equal(F.textoSinNivel(tt, 'necesario', 'precio_compra_m2'), null);
  assert.equal(F.textoSinNivel(tt, 'necesario', null), null);
  assert.equal(F.textoSinNivel(null, 'necesario', 'zona_tensionada'), null);
  assert.equal(F.textoSinNivel((c) => c, 'necesario', 'zona_tensionada'), null);   // un traductor sin existe()
});

test('ficha de territorio sin dato en este nivel: el texto propio con el nivel; sin él, el genérico', () => {
  const pintar = (tt, extra = {}) => {
    const con = new Nodo('aside');
    F.fichaTerritorio(con, {
      t: tt, nivel: 'provincia', codigo: '28', territorios, sinNivel: true, modo: 'necesario', mapaId: 'zona_tensionada',
      mapaDef: { base: 'zona_tensionada', formula: 'directo', categorias: { vocabulario: 'zona_tensionada', valores: [0, 1, 2] }, cortes: [1, 2] },
      anio: 2025, valor: null, estado: 'ausente', estados: ['dato', 'estimado', 'secreto', 'ausente'], ...extra,
    });
    return {
      cifra: con.conClase('ficha-sin-nivel')[0]?.textContent ?? null,
      nota: con.conClase('ficha-sin-nivel-nota')[0]?.textContent ?? null,
    };
  };
  const propia = pintar(conTextosRellenos(t.es, { 'indicadores.zona_tensionada.sin_dato_nivel': PROPIA_ZT }));
  assert.equal(propia.cifra, 'Sin dato en este nivel');
  assert.equal(propia.nota, PROPIA_ZT.replace('{nivel}', 'provincia'));
  const generica = pintar(sinTextos(t.es, ['indicadores.zona_tensionada.sin_dato_nivel']));
  assert.equal(generica.nota, t.es('interfaz.ficha.sin_dato_nivel_nota', { nivel: 'provincia' }));
  assert.match(generica.nota, /^La fuente no publica esta cifra para provincia/);
  // Con el diccionario de ahora: si ya trae el texto propio (exportar_i18n()), es el que sale, con el nivel
  for (const idioma of ['es', 'en']) {
    if (!t[idioma].existe('indicadores.zona_tensionada.sin_dato_nivel')) continue;
    const real = pintar(t[idioma]);
    assert.equal(real.nota, t[idioma]('indicadores.zona_tensionada.sin_dato_nivel', { nivel: t[idioma]('vocabulario.nivel.provincia').toLowerCase() }), idioma);
    assert.doesNotMatch(real.nota, /\{nivel\}/, idioma);
  }
  // En «¿te llega?», aunque el mapa de la barra tenga texto propio, el genérico
  const llega = pintar(conTextosRellenos(t.es, { 'indicadores.zona_tensionada.sin_dato_nivel': PROPIA_ZT }), { modo: 'llega', ficha: 'tartera' });
  assert.equal(llega.nota, t.es('interfaz.ficha.sin_dato_nivel_nota', { nivel: 'provincia' }));
  // Con el diccionario de ahora: si exportar_i18n() ya trae los textos, cada uno lleva {nivel} en los dos idiomas
  for (const idioma of ['es', 'en']) {
    const ind = leerJson('web', 'i18n', `${idioma}.json`).indicadores;
    for (const [id, e] of Object.entries(ind)) if (e.sin_dato_nivel) assert.match(e.sin_dato_nivel, /\{nivel\}/, `${idioma}: ${id}`);
  }
});
