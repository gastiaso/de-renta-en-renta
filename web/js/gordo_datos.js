// Especial del Sorteo de Navidad (gordo.html; 22-dic-2026): lógica sin DOM, para el navegador y para
// las pruebas de node (pruebas/web/gordo.test.mjs). Datos: datos/gordo/gordo.json (R/especial_gordo.R):
// por sorteo, el premio de un décimo del primer premio (bruto, gravamen y neto) y el valor tasado medio
// por m² de la vivienda libre (MIVAU) de España, de cada provincia y de cada municipio de más de 25.000
// habitantes.
//
// Una sola vara en todas las escalas (decisión del autor, 22-dic-2026): lo que cuesta un piso es su
// superficie por el valor tasado por m² del territorio, y la cuenta, premio neto / ese coste. La
// superficie se elige entre las de «Tu sueldo» (js/supuestos.js: 50, 70 y 90 m²); por defecto, la mayor.

import { SUPUESTOS } from './supuestos.js';

export const RUTA_DATOS = 'datos/gordo/gordo.json';
export const ESPANA = '00';
export const PISOS = [...SUPUESTOS.superficies];
export const PISO_DEFECTO = Math.max(...PISOS);

// Tramos del mapa y de las listas: pisos que paga el décimo. Del más claro (más pisos) al más oscuro;
// donde no llega a uno, tinta con trama (no depende solo del color).
export const TRAMOS = [
  { clave: 'tres', desde: 3 },
  { clave: 'dos', desde: 2 },
  { clave: 'uno_y_medio', desde: 1.5 },
  { clave: 'uno', desde: 1 },
  { clave: 'no_llega', desde: -Infinity, trama: true },
];
export const tramo = (veces) => TRAMOS.findIndex((t) => veces >= t.desde);

// «Balears, Illes» → «Illes Balears»; «Palmas de Gran Canaria, Las» → «Las Palmas de Gran Canaria».
export function nombreNatural(nombre) {
  const partes = String(nombre ?? '').split(', ');
  return partes.length === 2 ? `${partes[1]} ${partes[0]}` : String(nombre ?? '');
}

// Meses del año móvil de un periodo sin cuarto trimestre: { desde: '2025-07', hasta: '2026-06' }.
export function mesesDelPeriodo(periodo) {
  const fin = periodo.trimestre * 3;
  const dos = (n) => String(n).padStart(2, '0');
  const inicio = fin === 12 ? { anio: periodo.anio, mes: 1 } : { anio: periodo.anio - 1, mes: fin + 1 };
  return { desde: `${inicio.anio}-${dos(inicio.mes)}`, hasta: `${periodo.anio}-${dos(fin)}` };
}

// Años seguidos, en tramos: [2011, 2012, 2013, 2016] → [[2011, 2013], [2016, 2016]].
export function rangos(anios) {
  const salida = [];
  for (const a of [...anios].sort((x, y) => x - y)) {
    const ultimo = salida.at(-1);
    if (ultimo && a === ultimo[1] + 1) ultimo[1] = a;
    else salida.push([a, a]);
  }
  return salida;
}

// Modelo de la página a partir del JSON y de la superficie del piso: consultas por sorteo, con la
// cuenta hecha. Cada fila: { id, nombre, m2 (valor tasado), importe (el piso), veces (pisos que paga el
// décimo), metros (los que compra), sobra, alcanza } o { id, nombre, sinDato }.
export function preparar(datos, piso = PISO_DEFECTO) {
  const anios = datos.periodos.map((p) => p.anio);
  const periodos = Object.fromEntries(datos.periodos.map((p) => [p.anio, p]));
  const premios = Object.fromEntries(datos.premios.map((p) => [p.anio, p]));
  const orden = (a, b) => a.nombre.localeCompare(b.nombre, 'es');
  const provincias = Object.entries(datos.provincias).map(([id, n]) => ({ id, nombre: nombreNatural(n) })).sort(orden);
  const nombreProvincia = Object.fromEntries(provincias.map((p) => [p.id, p.nombre]));
  const nombreMunicipio = Object.fromEntries(Object.entries(datos.municipios).map(([id, n]) => [id, nombreNatural(n)]));
  const capitales = Object.entries(datos.capitales)
    .map(([provincia, municipio]) => ({ id: municipio, provincia, nombre: nombreMunicipio[municipio] ?? municipio })).sort(orden);

  const fila = (anio, id, nombre, m2) => {
    if (m2 === undefined || m2 === null) return { id, nombre, sinDato: true };
    const neto = premios[anio].neto, importe = m2 * piso;
    return { id, nombre, m2, importe, veces: neto / importe, metros: neto / m2, sobra: neto - importe, alcanza: neto >= importe };
  };
  const espana = (anio) => fila(anio, ESPANA, null, datos.espana[anio]);
  const provincia = (anio, id) => (id === ESPANA ? espana(anio) : fila(anio, id, nombreProvincia[id] ?? null, datos.valores[anio]?.[id]));
  const municipio = (anio, id) => fila(anio, id, nombreMunicipio[id] ?? null, datos.tasado[anio]?.[id]);
  const carasPrimero = (a, b) => b.importe - a.importe;
  const provinciasDe = (anio) => provincias.map((p) => provincia(anio, p.id));
  const capitalesDe = (anio) => capitales.map((c) => municipio(anio, c.id));
  const municipiosDe = (anio) => Object.keys(datos.tasado[anio] ?? {}).map((id) => municipio(anio, id));
  const conDato = (filas) => filas.filter((f) => !f.sinDato);
  const noLlega = (filas) => conDato(filas).filter((f) => !f.alcanza).sort(carasPrimero);

  // Escala común de las barras y de los gráficos: el mayor coste del piso o premio de toda la serie
  let maximo = 0;
  for (const a of anios) {
    maximo = Math.max(maximo, premios[a].neto, ...conDato(provinciasDe(a)).map((f) => f.importe), ...conDato(capitalesDe(a)).map((f) => f.importe));
  }

  return {
    datos, piso, anios, primero: anios[0], ultimo: anios.at(-1), provincias, capitales, nombreProvincia, nombreMunicipio,
    periodo: (anio) => periodos[anio], premio: (anio) => premios[anio],
    espana, provincia, municipio,
    capitalDe: (anio, idProvincia) => (datos.capitales[idProvincia] ? municipio(anio, datos.capitales[idProvincia]) : null),
    provinciasDe, capitalesDe, municipiosDe, conDato,
    provinciasNoLlega: (anio) => noLlega(provinciasDe(anio)),
    capitalesNoLlega: (anio) => noLlega(capitalesDe(anio)),
    municipiosNoLlega: (anio) => noLlega(municipiosDe(anio)),
    // Las más caras del último sorteo, para destacarlas en los gráficos
    provinciasCaras: (n) => conDato(provinciasDe(anios.at(-1))).sort(carasPrimero).slice(0, n),
    capitalesCaras: (n) => conDato(capitalesDe(anios.at(-1))).sort(carasPrimero).slice(0, n),
    escala: maximo * 1.04,
  };
}

// Lo que cuenta el texto del histórico, sorteo a sorteo y en resumen.
export function resumen(modelo) {
  const serie = modelo.anios.map((anio) => ({
    anio, premio: modelo.premio(anio), espana: modelo.espana(anio),
    provincias: modelo.provinciasNoLlega(anio), capitales: modelo.capitalesNoLlega(anio),
    provinciasCon: modelo.conDato(modelo.provinciasDe(anio)).length, capitalesCon: modelo.conDato(modelo.capitalesDe(anio)).length,
  }));
  const ultimo = serie.at(-1), primero = serie[0];
  // Los metros que compra el décimo en España no dependen del piso elegido
  const mayor = (a, b) => (b.espana.metros > a.espana.metros ? b : a);
  const menor = (a, b) => (b.espana.metros < a.espana.metros ? b : a);
  // Capital en la que menos veces ha llegado
  const fallos = {};
  for (const s of serie) for (const f of s.capitales) fallos[f.id] = (fallos[f.id] ?? 0) + 1;
  const peor = Object.entries(fallos).sort((a, b) => b[1] - a[1])[0] ?? null;
  return {
    serie, ultimo, primero,
    maximo: serie.reduce(mayor), minimo: serie.reduce(menor),
    subida: serie.find((s) => s.premio.bruto > primero.premio.bruto) ?? null,
    gravamen: serie.find((s) => s.premio.gravamen > 0) ?? null,
    netoDesde: serie.find((s) => s.premio.neto === ultimo.premio.neto).anio,
    // Sorteos en que el décimo pagó el piso en todas las provincias (o capitales) con dato
    todasProvincias: serie.filter((s) => s.provincias.length === 0).map((s) => s.anio),
    todasCapitales: serie.filter((s) => s.capitales.length === 0).map((s) => s.anio),
    peorCapital: peor ? { id: peor[0], sorteos: peor[1] } : null,
  };
}

// Estado de la dirección: idioma, sorteo (por defecto, el último), superficie del piso (por defecto, la
// mayor) y capital resaltada en su gráfico.
export function leerEstado(busqueda, modelo = null) {
  const p = new URLSearchParams(busqueda);
  const idioma = p.get('idioma') === 'en' ? 'en' : 'es';
  let anio = Number(p.get('sorteo'));
  if (!Number.isInteger(anio) || (modelo && !modelo.anios.includes(anio))) anio = modelo ? modelo.ultimo : null;
  const piso = PISOS.includes(Number(p.get('piso'))) ? Number(p.get('piso')) : PISO_DEFECTO;
  let capital = p.get('capital');
  if (!capital || !/^\d{5}$/.test(capital) || (modelo && !modelo.capitales.some((c) => c.id === capital))) capital = null;
  return { idioma, anio, piso, capital };
}

export function consulta(estado, modelo = null) {
  const p = new URLSearchParams();
  if (estado.idioma === 'en') p.set('idioma', 'en');
  if (estado.anio && (!modelo || estado.anio !== modelo.ultimo)) p.set('sorteo', String(estado.anio));
  if (estado.piso && estado.piso !== PISO_DEFECTO) p.set('piso', String(estado.piso));
  if (estado.capital) p.set('capital', estado.capital);
  const s = p.toString();
  return s ? `?${s}` : '';
}

// Colores de las series: el color sigue al territorio. `fijos` ({ clave: color }) se respeta y se
// amplía: Madrid lleva el mismo color en el gráfico de provincias y en el de capitales si se llama con
// su clave común (la provincia).
export function repartirColores(claves, paleta, fijos = {}) {
  const usados = new Set(claves.map((c) => fijos[c]).filter(Boolean));
  const libres = paleta.filter((c) => !usados.has(c));
  const reparto = {};
  for (const c of claves) {
    reparto[c] = fijos[c] ?? libres.shift() ?? null;
    if (reparto[c] && !fijos[c]) fijos[c] = reparto[c];
  }
  return reparto;
}
