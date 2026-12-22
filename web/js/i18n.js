// Textos en castellano e inglés desde i18n/<idioma>.json. Las secciones `indicadores`,
// `fuentes` y `vocabulario` las genera el pipeline; `sitio`, `nav`, `fichas`, `avisos` e
// `interfaz` se escriben a mano y el pipeline las conserva (web/LEEME.md).

export const IDIOMAS = ['es', 'en'];

// Ordinal inglés de un entero (1st, 2nd, 3rd, 4th, 11th, 12th, 13th, 21st…): el percentil en inglés
// (23-nov-2026).
export function ordinalIngles(n) {
  const resto100 = n % 100;
  const sufijo = resto100 >= 11 && resto100 <= 13 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th';
  return `${n}${sufijo}`;
}
// Cifras ya escritas con la unidad de un indicador (indicadores.<id>.unidad), para ponerlas juntas (18-dic-2026):
// en inglés, el euro va delante de cada cifra y el % pegado a ella, como en el resto de la web en inglés
// («€867», «19.6%»; revisión del 23-nov-2026, punto 2), y la unidad se queda con lo demás («per month», «net
// per month», «of household income»). En castellano y con otras unidades, nada cambia («867 € por mes»).
// Devuelve { cifras, unidad }.
export function cifrasConUnidad(idioma, cifras, unidad) {
  if (idioma !== 'en' || typeof unidad !== 'string') return { cifras, unidad };
  const euros = /^(net )?€(?: (.*))?$/.exec(unidad);
  if (euros) return { cifras: cifras.map((c) => `€${c}`), unidad: [euros[1]?.trim(), euros[2]].filter(Boolean).join(' ') };
  const pct = /^%(?: (.*))?$/.exec(unidad);
  if (pct) return { cifras: cifras.map((c) => `${c}%`), unidad: pct[1] ?? '' };
  return { cifras, unidad };
}

const LOCALES = { es: 'es-ES', en: 'en-GB' };
const diccionarios = new Map();

// Respuesta que la cabecera de mapa.html o sueldo.html ya ha pedido (window.__precarga), una sola vez; sin ella
// (otras páginas, pruebas) o si falló, null y se pide aquí.
function precargado(ruta) {
  const p = globalThis.__precarga?.[ruta];
  if (p) delete globalThis.__precarga[ruta];
  return p ?? Promise.resolve(null);
}

async function leerJson(ruta) {
  const respuesta = (await precargado(ruta)) ?? await fetch(ruta);
  if (!respuesta.ok) throw new Error(`${ruta}: ${respuesta.status}`);
  return respuesta.json();
}

export async function cargarIdioma(idioma) {
  if (!diccionarios.has(idioma)) diccionarios.set(idioma, await leerJson(`i18n/${idioma}.json`));
  return crearTraductor(idioma, diccionarios.get(idioma));
}

// t('nav.mapa'), t('interfaz.ficha.seccion', { codigo: '2807901001' }); t.numero(4216.7, 0) → «4.217».
function crearTraductor(idioma, dic) {
  const formatos = new Map();
  const formato = (opciones) => {
    const clave = JSON.stringify(opciones);
    if (!formatos.has(clave)) formatos.set(clave, new Intl.NumberFormat(LOCALES[idioma], opciones));
    return formatos.get(clave);
  };

  const t = (clave, valores = {}) => {
    const texto = clave.split('.').reduce((nodo, parte) => nodo?.[parte], dic);
    if (typeof texto !== 'string') {
      console.warn(`Falta el texto «${clave}» (${idioma})`);
      return clave;
    }
    return texto.replace(/\{(\w+)\}/g, (marca, nombre) => (nombre in valores ? valores[nombre] : marca));
  };
  t.idioma = idioma;
  t.existe = (clave) => typeof clave.split('.').reduce((nodo, parte) => nodo?.[parte], dic) === 'string';
  // Separador de miles también en las cifras de cuatro dígitos (1.332), como en el resto del atlas.
  t.numero = (x, decimales = 0) =>
    formato({ minimumFractionDigits: decimales, maximumFractionDigits: decimales, useGrouping: 'always' }).format(x);
  t.porcentaje = (x) => formato({ style: 'percent', maximumFractionDigits: 1 }).format(x);
  // Periodos: un año tal cual; un mes («2024-11»), escrito («noviembre de 2024», «November 2024»).
  let meses = null;   // al primer uso: crearlo carga los datos de fechas de ICU
  t.periodo = (p) => {
    const m = /^(\d{4})-(\d{2})$/.exec(String(p ?? ''));
    if (!m) return String(p ?? '');
    meses ??= new Intl.DateTimeFormat(LOCALES[idioma], { month: 'long', year: 'numeric', timeZone: 'UTC' });
    return meses.format(new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1)));
  };
  return t;
}

// Rellena los elementos marcados en el HTML: data-i18n (texto), data-i18n-aria (aria-label),
// data-i18n-title (title) y data-i18n-placeholder (placeholder). Los enlaces del menú a otras
// páginas llevan data-href-es y data-href-en (la página «Método» tiene un fichero por idioma).
// Los textos que no están en los diccionarios porque salen de un CSV del inventario (las casillas
// de la portada) llevan los dos idiomas en data-texto-es y data-texto-en.
export function traducirPagina(t, raiz = document) {
  document.documentElement.lang = t.idioma;
  for (const el of raiz.querySelectorAll('[data-href-es]')) el.href = t.idioma === 'en' ? el.dataset.hrefEn : el.dataset.hrefEs;
  for (const el of raiz.querySelectorAll('[data-texto-es]')) el.textContent = t.idioma === 'en' ? el.dataset.textoEn : el.dataset.textoEs;
  for (const el of raiz.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of raiz.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  for (const el of raiz.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle);
  for (const el of raiz.querySelectorAll('[data-i18n-placeholder]')) el.placeholder = t(el.dataset.i18nPlaceholder);
}
