// Colores de los mapas a partir de la rampa de tokens.css (diseno/tokens.json): qué paso de la
// rampa lleva cada tramo y de qué color va el contorno de las secciones. Sin DOM, salvo
// `rampaDeCss()`, para que las pruebas usen las mismas cuentas.
//
// La rampa tiene un paso por tramo del mapa más detallado (siete desde la tarea 51, decisión 15).
// Un mapa con menos tramos toma pasos repartidos de punta a punta, y «¿te llega?», con tres
// tramos, el primero, el del medio y el último (con siete pasos, el 1, el 4 y el 7); con la llave,
// cinco: el 1, el 2, el 3, el 4 y el 7 (pasosLlega()).

export const TRAMOS_LLEGA = 3;

// Tarea 51 (decisión 14): cada escala del mapa se pinta con su juego de cortes (`juegos` del
// manifiesto): la sección, el municipio, y la provincia y la comunidad. Sin juegos, o sin el del
// nivel, los `cortes` del mapa. `metodo` y `anio`: cómo se fijaron los cortes y el año de anclaje.
export const JUEGO_DE_NIVEL = { sc: 'seccion', municipio: 'municipio', provincia: 'provincia_ccaa', ccaa: 'provincia_ccaa' };

export function juegoDe(mapaDef, nivel) {
  const nombre = JUEGO_DE_NIVEL[nivel] ?? null;
  const juego = nombre ? mapaDef?.juegos?.[nombre] : null;
  if (juego) return { nombre, cortes: juego.cortes, metodo: juego.metodo ?? null, anio: juego.anio ?? null };
  return { nombre: null, cortes: mapaDef?.cortes ?? [], metodo: null, anio: null };
}

// El mapa cambia de tramos al cambiar de escala (tiene más de un juego).
export const cambiaConLaEscala = (mapaDef) => Object.keys(mapaDef?.juegos ?? {}).length > 1;

// Cortes fijados con el último año (decisión 13): los juegos «anclado» y «anclado_septiles».
export const anclado = (juego) => Boolean(juego?.metodo?.startsWith('anclado'));

// Índices (desde 0) de los pasos de una rampa de `pasos` colores para un mapa de `tramos` tramos.
export function pasosDeRampa(tramos, pasos) {
  if (!(tramos >= 1) || tramos > pasos) throw new Error(`La rampa tiene ${pasos} pasos y el mapa pide ${tramos} tramos`);
  if (tramos === 1) return [0];
  return Array.from({ length: tramos }, (_, i) => Math.round((i * (pasos - 1)) / (tramos - 1)));
}

// Clases .tramo-N de tokens.css de cada tramo de un mapa (N desde 1, como los pasos de la rampa).
export const clasesTramos = (tramos, pasos) => pasosDeRampa(tramos, pasos).map((i) => `tramo-${i + 1}`);

// Pasos de los tramos de «¿te llega?». Con tres, los de siempre (el primero, el del medio y el último).
// Con más (la llave, que parte en tres el primero; segunda tanda, 29-nov-2026), los que se añaden
// por debajo del primer corte toman los pasos que siguen al primero, y los dos de arriba conservan
// los suyos: «del 30 al 40 %» y «más del 40 %» van del mismo color con cualquier ficha. Si no caben
// entre el primero y el del medio, pasos repartidos de punta a punta.
export function pasosLlega(tramos, pasos) {
  const base = pasosDeRampa(TRAMOS_LLEGA, pasos);
  const bajo = tramos - TRAMOS_LLEGA + 1;   // tramos por debajo del primer corte de siempre
  if (bajo <= 1) return base;
  if (bajo > base[1]) return pasosDeRampa(tramos, pasos);
  return [...Array.from({ length: bajo }, (_, i) => base[0] + i), base[1], base[2]];
}

export const clasesLlega = (tramos, pasos) => pasosLlega(tramos, pasos).map((i) => `tramo-${i + 1}`);

// Colores de `tramos` tramos de «¿te llega?» en una paleta (paletaDe() o paletaContorno()): con tres,
// los de `llega`; con más, los pasos de pasosLlega() en la rampa.
export function coloresLlega(paleta, tramos) {
  if (tramos === TRAMOS_LLEGA || !paleta.rampa) return paleta.llega;
  return pasosLlega(tramos, paleta.rampa.length).map((i) => paleta.rampa[i]);
}

// Decimales de las etiquetas de los cortes (leyenda e imagen): los que necesiten los cortes, sin
// pasar de los del mapa y, si el mapa lleva decimales, al menos uno. Con dos decimales (las
// viviendas turísticas, pregunta abierta 24), «0,5 · 1,0 · 2,5 · 5,0», no «0,50 · 1,00…».
export function decimalesDeCortes(cortes, decimales = 0) {
  const necesarios = Math.max(0, ...cortes.map((c) => (String(c).split('.')[1] ?? '').length));
  return Math.min(decimales, Math.max(Math.min(decimales, 1), necesarios));
}

// Contraste WCAG 2 entre dos colores «#rrggbb» (como contraste_wcag() en R/web_estilo.R).
function luminancia(hex) {
  const n = parseInt(hex.trim().slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255]
    .map((c) => c / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((suma, c, i) => suma + c * [0.2126, 0.7152, 0.0722][i], 0);
}

export function contraste(a, b) {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

// Contorno de sección sobre un paso: tinta mientras contraste con ella al menos 3:1 (mínimo WCAG de
// los elementos gráficos); en los pasos más oscuros, placa.
export const contornoDe = (color, tinta, placa) => (contraste(color, tinta) >= 3 ? tinta : placa);

// Colores del mapa: la rampa entera, los tres pasos de «¿te llega?» y el color de fuera del ámbito.
export function paletaDe(rampa, fuera) {
  return { rampa, llega: pasosDeRampa(TRAMOS_LLEGA, rampa.length).map((i) => rampa[i]), fuera };
}

// La misma paleta con el color del contorno de cada paso: tinta en todos, también fuera del ámbito
// (decisión del autor, 1-dic-2026: ninguna línea blanca en los mapas). Hasta entonces, contornoDe():
// placa sobre los pasos oscuros, donde la tinta no llega a 3:1.
export function paletaContorno(paleta, tinta) {
  const de = () => tinta;
  return { rampa: paleta.rampa.map(de), llega: paleta.llega.map(de), fuera: tinta };
}

// Pasos de la rampa en tokens.css (--rampa-1, --rampa-2…), en el navegador.
export function rampaDeCss() {
  const estilo = getComputedStyle(document.documentElement);
  const rampa = [];
  for (let i = 1; ; i++) {
    const color = estilo.getPropertyValue(`--rampa-${i}`).trim();
    if (!color) return rampa;
    rampa.push(color);
  }
}
