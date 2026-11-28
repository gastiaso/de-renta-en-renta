// Ancho de «Reglas del juego» y de la Máquina del tiempo (decisión del autor, 28-nov-2026): la misma
// columna centrada que las páginas de texto («Método» y «Datos», estilo/documento.css: 76ch con letra
// de 1,05rem). En estas dos páginas la letra es la del cuerpo, 16 px, y el ancho de «ch» va con el
// tamaño de la letra: 76ch × 1,05. Medidas en un navegador (nota de la sesión): 582 px de columna y 550
// de contenido a 1280, 1440 y 1920 px, como «Método» y «Datos»; a 375 px, todo el ancho.
//   node --test pruebas/web/anchos.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const leer = (...ruta) => readFileSync(join(process.cwd(), ...ruta), 'utf8');
const regla = (css, sel) => new RegExp(`(^|\\n)${sel.replace(/[.#[\]()>]/g, '\\$&')} \\{([^}]*)\\}`).exec(css)?.[2] ?? '';

test('las páginas de texto: 76ch con letra de 1,05rem sobre un cuerpo de 16 px', () => {
  const documento = regla(leer('web', 'estilo', 'documento.css'), '.documento-cuerpo');
  assert.match(documento, /max-width: 76ch;/);
  assert.match(documento, /margin: 0 auto;/);
  assert.match(documento, /font-size: 1\.05rem;/);
  assert.match(regla(leer('web', 'estilo', 'sitio.css'), 'body'), /font-size: 16px;/);
});

for (const [hoja, columna, tarjeta, pie] of [['reglas.css', '.reglas', '.rg-regla', '.rg-pie'], ['historico.css', '.historico', '.hi-bloque', '.hi-pie']]) {
  test(`${hoja}: columna centrada del ancho de las páginas de texto, tarjetas con relleno y pie alineado`, () => {
    const css = leer('web', 'estilo', hoja);
    const r = regla(css, columna);
    assert.match(r, /width: 100%; max-width: calc\(76ch \* 1\.05\); margin-inline: auto;/);
    assert.doesNotMatch(r, /font-size/, 'la letra, la del cuerpo (16 px): si cambia, cambia el ancho');
    assert.match(regla(css, tarjeta), /padding: 12px 16px 14px;/);
    // El pie: la raya, de lado a lado; el texto, alineado con el de la columna
    assert.match(regla(css, pie), /padding: 10px max\(16px, calc\(\(100% - 76ch \* 1\.05\) \/ 2 \+ 16px\)\) 14px;/);
    assert.doesNotMatch(regla(css, pie), /font-size/);
  });
}

test('Máquina del tiempo: los gráficos se dibujan al ancho de su caja (de 300 a 900 px de lienzo)', () => {
  const js = leer('web', 'js', 'historico.js');
  assert.match(js, /const ancho = Math\.round\(Math\.max\(300, Math\.min\(900, caja\.clientWidth \|\| 600\)\)\);/);
  assert.match(leer('web', 'estilo', 'historico.css'), /\.hi-grafico svg \{ display: block; width: 100%; height: auto;/);
  assert.match(leer('web', 'estilo', 'historico.css'), /\.hi-tabla-marco \{ max-height: 60vh; overflow: auto; \}/);
});
