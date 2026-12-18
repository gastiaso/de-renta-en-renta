// Accesibilidad de la web (revisión del 28-nov-2026), sin navegador: lo que se puede fijar en el HTML,
// el CSS, el JavaScript y los diccionarios para que no vuelva a romperse.
//   - «Saltar al contenido» como primer elemento de cada página con menú (y de la plantilla de «Método»
//     y «Datos»), hacia <main id="contenido" tabindex="-1">, en las dos lenguas;
//   - un solo <h1> por página, <html lang> y el idioma que cambia con la página;
//   - nombre de cada botón, campo y selector del HTML; referencias ARIA que apuntan a algo; ids únicos;
//   - anillo de foco visible (también dentro de los mapas, doble, y en sus marcos recortados) y con
//     contraste sobre los fondos del tablero (diseno/tokens.json);
//   - «reducir movimiento»: ninguna animación ni desplazamiento suave sin su alternativa;
//   - regiones vivas de los resúmenes que cambian y nombres de los controles de MapLibre en los dos
//     idiomas; tablas que se desplazan, enfocables y con nombre.
// El recorrido con teclado, el zoom al 200 %, el reflujo a 320 px y el contraste medido en pantalla se
// hicieron en un navegador (nota de la sesión del 28-nov-2026).
//   node --test pruebas/web/accesibilidad.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const raiz = process.cwd();
const leerTexto = (...ruta) => readFileSync(join(raiz, ...ruta), 'utf8');
const leerJson = (...ruta) => JSON.parse(leerTexto(...ruta));
const PAGINAS = ['index.html', 'tablero.html', 'mapa.html', 'sueldo.html', 'sobrecarga.html', 'reglas.html', 'historico.html'];   // sueldo.html: tarea 67
const i18n = { es: leerJson('web', 'i18n', 'es.json'), en: leerJson('web', 'i18n', 'en.json') };
const clave = (dic, k) => k.split('.').reduce((o, x) => o?.[x], dic);

// Etiquetas de apertura de un HTML con sus atributos: [{ etiqueta, atributos, resto }]
function etiquetas(html) {
  const lista = [];
  for (const m of html.matchAll(/<([a-z][a-z0-9]*)\b([^>]*)>/g)) {
    const atributos = {};
    for (const a of m[2].matchAll(/([a-z][a-z0-9-]*)(?:="([^"]*)")?/g)) atributos[a[1]] = a[2] ?? '';
    lista.push({ etiqueta: m[1], atributos, indice: m.index, fin: m.index + m[0].length });
  }
  return lista;
}

test('«Saltar al contenido»: primer elemento de cada página con menú y de la plantilla, hacia <main id="contenido">', () => {
  for (const pagina of PAGINAS) {
    const html = leerTexto('web', pagina);
    const cuerpo = html.split(/<body\b[^>]*>/)[1];   // el del mapa lleva data-puerta (tres puertas, 2-dic-2026)
    const primero = /<(a|div|header|main|p|section|nav)\b[^>]*>/.exec(cuerpo.replace(/<!--[\s\S]*?-->/g, ''))?.[0] ?? '';
    assert.equal(primero, '<a class="saltar" href="#contenido" data-i18n="interfaz.saltar">', pagina);
    assert.match(html, /<a class="saltar" href="#contenido" data-i18n="interfaz\.saltar">Saltar al contenido<\/a>/, pagina);
    assert.match(html, /<main id="contenido" class="[a-z-]+" tabindex="-1"( data-modo="(mapa|sueldo)")?>/, pagina);
  }
  const plantilla = leerTexto('web', 'herramientas', 'plantilla_documento.html');
  assert.match(plantilla, /<body>\n  <a class="saltar" href="#contenido">\$texto_saltar\$<\/a>/);
  assert.match(plantilla, /<main id="contenido" class="documento-cuerpo" tabindex="-1">/);
  assert.match(leerTexto('web', 'herramientas', 'documento_es.yaml'), /^texto_saltar: "Saltar al contenido"$/m);
  assert.match(leerTexto('web', 'herramientas', 'documento_en.yaml'), /^texto_saltar: "Skip to main content"$/m);
  assert.equal(i18n.es.interfaz.saltar, 'Saltar al contenido');
  assert.equal(i18n.en.interfaz.saltar, 'Skip to main content');
  // Fuera de la vista hasta que recibe el foco; el destino, sin anillo (no es un control)
  const css = leerTexto('web', 'estilo', 'sitio.css');
  assert.match(css, /\.saltar \{[^}]*position: absolute;[^}]*transform: translateY\(calc\(-100% - 16px\)\);[^}]*\}/);
  assert.match(css, /\.saltar:focus \{ transform: none; \}/);
  assert.match(css, /#contenido:focus \{ outline: none; \}/);
});

test('títulos e idioma: un <h1> por página; <html lang>; el idioma cambia con la página y los botones dicen el suyo', () => {
  for (const pagina of [...PAGINAS, '404.html']) {
    const html = leerTexto('web', pagina);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, pagina);
    assert.match(html, /<html lang="es">/, pagina);
  }
  for (const pagina of PAGINAS) {
    const html = leerTexto('web', pagina);
    assert.match(html, /<button type="button" data-idioma="es" aria-pressed="(true|false)" lang="es">ES<\/button>/, pagina);
    assert.match(html, /<button type="button" data-idioma="en" aria-pressed="(true|false)" lang="en">EN<\/button>/, pagina);
  }
  assert.match(leerTexto('web', 'js', 'i18n.js'), /document\.documentElement\.lang = t\.idioma;/);
});

// Ids que crea el JavaScript y a los que apunta el HTML
const IDS_DE_JS = new Set(['ficha-titulo']);

test('HTML: cada botón, campo y selector tiene nombre; las referencias ARIA y los «for» apuntan a algo; ids únicos', () => {
  for (const pagina of PAGINAS) {
    const html = leerTexto('web', pagina).replace(/<!--[\s\S]*?-->/g, '');
    const lista = etiquetas(html);
    const ids = lista.map((e) => e.atributos.id).filter(Boolean);
    const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i);
    assert.deepEqual(repetidos, [], `${pagina}: ids repetidos`);
    const hay = (id) => ids.includes(id) || IDS_DE_JS.has(id);
    for (const e of lista) {
      for (const atr of ['aria-labelledby', 'aria-describedby', 'aria-controls', 'for']) {
        if (!(atr in e.atributos) || (atr === 'for' && e.etiqueta !== 'label')) continue;
        for (const id of e.atributos[atr].split(/\s+/).filter(Boolean)) assert.ok(hay(id), `${pagina}: ${atr}="${id}" no existe`);
      }
      const a = e.atributos;
      const conNombre = 'aria-label' in a || 'aria-labelledby' in a || 'data-i18n-aria' in a;
      if (e.etiqueta === 'button') {
        const cierre = html.indexOf('</button>', e.fin);
        const texto = html.slice(e.fin, cierre).replace(/<[^>]+>/g, '').trim();
        // Los botones vacíos los rotula el JavaScript: con id (su módulo) o los de euros (historico.js, pintarEuros)
        assert.ok(conNombre || texto || 'data-i18n' in a || 'id' in a || 'data-euros' in a, `${pagina}: botón sin nombre en ${html.slice(e.indice, e.fin)}`);
      }
      if ((e.etiqueta === 'input' && a.type !== 'hidden') || e.etiqueta === 'select' || e.etiqueta === 'textarea') {
        const antes = html.slice(0, e.indice);
        const envuelto = antes.lastIndexOf('<label') > antes.lastIndexOf('</label>');
        const conFor = a.id && new RegExp(`<label[^>]*for="${a.id}"`).test(html);
        assert.ok(conNombre || envuelto || conFor, `${pagina}: campo sin etiqueta ${html.slice(e.indice, e.fin)}`);
      }
      if (e.etiqueta === 'img') assert.ok('alt' in a, `${pagina}: imagen sin alt`);
      if ('tabindex' in a) assert.ok(Number(a.tabindex) <= 0, `${pagina}: tabindex positivo`);
    }
  }
});

test('foco visible: anillo rojo de 3 px con contraste sobre crema y placa; dentro de los mapas, doble (rojo y placa)', () => {
  const css = leerTexto('web', 'estilo', 'sitio.css');
  assert.match(css, /^:focus-visible \{ outline: 3px solid var\(--color-rojo\); outline-offset: 2px; \}$/m);
  const tokens = leerJson('diseno', 'tokens.json').colores;
  assert.ok(tokens.rojo.contraste_crema >= 3 && tokens.rojo.contraste_placa >= 3, 'el anillo, al menos 3:1 (WCAG 1.4.11)');
  assert.ok(tokens.tenue.contraste_crema >= 4.5 && tokens.tenue.contraste_placa >= 4.5, 'el texto secundario, 4,5:1');
  // En el lienzo de los mapas (el de secciones y el de Europa de «Sobrecarga»), el marco recorta lo que
  // sobresale y la rampa es roja: anillo por dentro, rojo y placa
  assert.match(css, /:is\(\.mapa, \.sc-mapa\) canvas:focus-visible \{ outline: none; \}/);
  assert.match(css, /:is\(\.mapa, \.sc-mapa\):has\(canvas:focus-visible\)::before \{[^}]*box-shadow: inset 0 0 0 3px var\(--color-rojo\), inset 0 0 0 6px var\(--color-placa\);/);
  // Los controles que van en marcos recortados llevan el anillo por dentro
  assert.match(css, /\.idioma button:focus-visible \{ outline-offset: -4px;/);
  assert.match(leerTexto('web', 'estilo', 'portada.css'), /\.casilla > a:focus-visible \{ outline-offset: -3px; \}/);
  // Los controles del mapa, por encima de la leyenda: no quedan tapados
  assert.match(css, /\.maplibregl-ctrl-top-right, \.maplibregl-ctrl-bottom-right \{ z-index: 3; \}/);
  // La regla de la leyenda lleva borde de tinta: los dos primeros pasos de la rampa no llegan a 3:1
  assert.match(css, /\.leyenda-regla \{[^}]*border: 1px solid var\(--color-tinta\);/);
});

test('«reducir movimiento»: cada animación de CSS y cada desplazamiento suave tienen su alternativa', () => {
  for (const nombre of readdirSync(join(raiz, 'web', 'estilo')).filter((n) => n.endsWith('.css'))) {
    const css = leerTexto('web', 'estilo', nombre);
    const animaciones = [...css.matchAll(/animation:\s*([^;]+);/g)].map((m) => m[1].trim()).filter((x) => x !== 'none');
    if (animaciones.length) assert.match(css, /@media \(prefers-reduced-motion: reduce\)/, nombre);
    assert.doesNotMatch(css, /scroll-behavior:\s*smooth/, nombre);
  }
  for (const nombre of readdirSync(join(raiz, 'web', 'js')).filter((n) => n.endsWith('.js'))) {
    const js = leerTexto('web', 'js', nombre);
    for (const m of js.matchAll(/behavior: [^,}]+/g)) {
      const antes = js.slice(Math.max(0, m.index - 400), m.index);
      assert.match(antes, /prefers-reduced-motion/, `${nombre}: desplazamiento suave sin mirar «reducir movimiento»`);
    }
  }
});

test('regiones vivas: los resúmenes que cambian se anuncian (y la ficha, solo qué territorio es y su cifra)', () => {
  // Tarea 67: lo común, en las dos páginas del explorador; «Tu sueldo» y el recorrido, en sueldo.html
  for (const pagina of ['mapa.html', 'sueldo.html']) {
    const html = leerTexto('web', pagina);
    assert.match(html, /<p id="ficha-anuncio" class="oculto" role="status"><\/p>/, pagina);
    assert.match(html, /<p id="exportar-estado" class="barra-estado oculto" aria-live="polite"><\/p>/, pagina);
  }
  const juego = leerTexto('web', 'sueldo.html');
  assert.match(juego, /<p id="sueldo-resumen" class="sueldo-resumen" aria-live="polite" hidden><\/p>/);
  assert.match(juego, /<div id="historia-paso" class="historia-paso" aria-live="polite" tabindex="-1">/);
  assert.match(juego, /<p id="sueldo-error" class="nota sueldo-error" role="alert"/);
  // Máquina del tiempo: la lectura de los bloques con selector, viva desde después del primer pintado
  const historico = leerTexto('web', 'js', 'historico.js');
  const tras = historico.split('  pintarTodo();\n')[1] ?? '';
  assert.match(tras.slice(0, 600), /H\.BLOQUES\.filter\(\(x\) => x\.euros \|\| x\.territorial\)[\s\S]*setAttribute\('aria-live', 'polite'\)/);
});

test('mapas: los controles de MapLibre tienen nombre en los dos idiomas, también al cambiar de idioma', () => {
  const js = leerTexto('web', 'js', 'mapa.js');
  for (const [control, k] of [['NavigationControl.ZoomIn', 'acercar'], ['NavigationControl.ZoomOut', 'alejar'], ['AttributionControl.ToggleAttribution', 'atribucion']]) {
    assert.match(js, new RegExp(`'${control.replace('.', '\\.')}': t\\('interfaz\\.mapa\\.${k}'\\)`));
  }
  const traducir = js.split('traducir(t) {')[1].split('\n    },')[0];
  for (const [sel, k] of [['.maplibregl-ctrl-zoom-in', 'acercar'], ['.maplibregl-ctrl-zoom-out', 'alejar'], ['.maplibregl-ctrl-attrib-button', 'atribucion']]) {
    assert.ok(traducir.includes(`poner('${sel}', t('interfaz.mapa.${k}'))`), sel);
  }
  assert.match(traducir, /getCanvas\(\)\.setAttribute\('aria-label', t\('interfaz\.mapa\.lienzo'\)\)/);
  for (const idioma of ['es', 'en']) {
    for (const k of ['acercar', 'alejar', 'atribucion', 'lienzo', 'region']) assert.ok(clave(i18n[idioma], `interfaz.mapa.${k}`), `${idioma}: ${k}`);
  }
});

test('Máquina del tiempo: las tablas que se desplazan se pueden enfocar con el teclado y tienen nombre', () => {
  const html = leerTexto('web', 'historico.html');
  const marcos = [...html.matchAll(/<div class="hi-tabla-marco[^"]*"([^>]*)>/g)];
  assert.equal(marcos.length, 7);
  for (const [, atributos] of marcos) {
    assert.match(atributos, /tabindex="0" role="region" aria-labelledby="([a-z-]+)"/);
    const id = /aria-labelledby="([a-z-]+)"/.exec(atributos)[1];
    assert.match(html, new RegExp(`<h[23] id="${id}"`));
  }
});
