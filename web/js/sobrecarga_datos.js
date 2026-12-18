// Lógica de la sección «Sobrecarga», sin DOM ni MapLibre: estado de la URL, vistas del mapa, tramos,
// bloques de «la escalera», nombres, formatos y trazado de la serie. La usan sobrecarga.js y las
// pruebas (pruebas/web/sobrecarga.test.mjs).
//
// Datos: datos/sobrecarga/sobrecarga.json, de exportar_web_sobrecarga() (R/web_sobrecarga.R). Cada
// vista del mapa (corte, grupo y año) es una lista de filas con su puesto, que el mapa pinta y la
// escalera ordena: la escalera muestra lo mismo que el mapa. Las cifras van × 10 en enteros
// (`escala`), como en el resto de la web; las del INE llevan su muestra (`n`, `hogares`) y la
// marca de fiabilidad de EU-SILC; las de Eurostat, su tabla.
//
// Medidas: la sobrecarga (indicador 22), con sus años, olas, cortes y grupos en la raíz del fichero; el
// riesgo de pobreza tras los gastos de vivienda (24; tarea 65, parte B), con los mismos campos en
// `pobreza`; y las comparativas europeas (decisiones del autor del 18-dic-2026), cada una en su bloque:
// la población en alquiler (`alquiler`, 58), los jóvenes que viven con sus padres (`jovenes`, 57), la
// edad de emancipación (`emancipacion`, 56) y la vivienda social en alquiler (`vivienda_social`, 59).
// Cada bloque lleva su `unidad` («pc», por ciento, o «anios»). Cada vista lleva su `medida` (sin ella, la
// sobrecarga).

export const RUTA_DATOS = 'datos/sobrecarga/sobrecarga.json';
// El grado de urbanización (18-nov-2026), solo con la sobrecarga: la pobreza no lo trae en `grupos_mapa`.
export const CORTES = ['total', 'tenencia', 'edad', 'urbanizacion'];
export const COMPARATIVAS = ['alquiler', 'jovenes', 'emancipacion', 'vivienda_social'];
export const MEDIDAS = ['sobrecarga', 'pobreza', ...COMPARATIVAS];
export const esComparativa = (medida) => COMPARATIVAS.includes(medida);

// Años, olas, cortes y grupos de una medida: la raíz para la sobrecarga; su bloque para las demás.
export const confMedida = (datos, medida = 'sobrecarga') => (medida !== 'sobrecarga' && datos?.[medida] ? datos[medida] : datos);
export const medidaDe = (vista) => vista?.medida ?? 'sobrecarga';
// Medidas que ofrece el fichero (sin su bloque, una medida no se ofrece; la sobrecarga, siempre).
export const medidasCon = (datos) => MEDIDAS.filter((m) => m === 'sobrecarga' || datos?.[m]);
// Unidad de las cifras de una medida: «pc» (por ciento) o «anios»
export const unidadDe = (datos, medida = 'sobrecarga') => (medida === 'sobrecarga' ? 'pc' : datos?.[medida]?.unidad ?? 'pc');
// Olas de la ECV de una medida (las de los desgloses); sin ellas, sus años (las medidas solo de Eurostat o de la OCDE)
export const olasAnuales = (datos, medida = 'sobrecarga') => confMedida(datos, medida).olas?.anuales ?? confMedida(datos, medida).anios;

// Serie de España de cada medida: la de la sobrecarga (ilc_lvho07a e ilc_lvho07c: toda la población e
// inquilinos a precio de mercado, España y UE-27) o, con la pobreza, la de ilc_li48 (toda la población,
// España y UE-27; `pobreza.serie`). Sin `pobreza.serie`, la de la sobrecarga.
export const LINEAS_SERIE = {
  sobrecarga: [
    { clave: 'ES_TOTAL', grupo: 'total', zona: 'espana' },
    { clave: 'ES_RENT_MKT', grupo: 'mercado', zona: 'espana' },
    { clave: 'EU27_TOTAL', grupo: 'total', zona: 'ue27' },
    { clave: 'EU27_RENT_MKT', grupo: 'mercado', zona: 'ue27' },
  ],
  pobreza: [
    { clave: 'ES_TOTAL', grupo: 'total', zona: 'espana' },
    { clave: 'EU27_TOTAL', grupo: 'total', zona: 'ue27' },
  ],
};
// Las comparativas europeas, como la pobreza: España y la UE-27 (la vivienda social, sin serie).
const conSeriePropia = (datos, medida) => medida !== 'sobrecarga' && Boolean(datos?.[medida]?.serie);
export const tieneSerie = (datos, medida = 'sobrecarga') => !esComparativa(medida) || conSeriePropia(datos, medida);
export const serieDe = (datos, medida = 'sobrecarga') => (conSeriePropia(datos, medida) ? datos[medida].serie : datos.espana.serie);
export const lineasSerie = (datos, medida = 'sobrecarga') => LINEAS_SERIE[conSeriePropia(datos, medida) ? 'pobreza' : 'sobrecarga'];

// Grupos de los desgloses de España, en orden, por corte. La pobreza tras la vivienda (24) trae
// edad (los grupos de ilc_li45, con 18 y más) y grado de urbanización; la sobrecarga, edad (con 15 a
// 29) y quintil. Cada medida pinta los cortes que traen sus filas.
export const ORDEN_DESGLOSES = {
  tenencia: ['OWN_NL', 'OWN_L', 'OWN', 'RENT_MKT', 'RENT_FR', 'RENT'],
  edad: ['Y_LT18', 'Y18-64', 'Y_GE65', 'Y_GE18', 'Y15-29', 'Y18-24', 'Y25-29', 'Y25-34'],   // las tres últimas, los jóvenes (57)
  urbanizacion: ['DEG1', 'DEG2', 'DEG3'],
  quintil: ['QU1', 'QU2', 'QU3', 'QU4', 'QU5'],
};
// Filas de los desgloses de España de una medida y una ola.
export const filasDesgloses = (datos, medida, anio) =>
  ((medida === 'sobrecarga' ? datos.espana.anual : datos[medida]?.espana) ?? []).filter((f) => f.anio === anio);
// Cortes con alguna fila, en el orden de ORDEN_DESGLOSES.
export const cortesDesgloses = (filas) =>
  Object.keys(ORDEN_DESGLOSES).filter((c) => filas.some((f) => f.corte === c && ORDEN_DESGLOSES[c].includes(f.grupo)));
// Notas bajo los desgloses (claves de sobrecarga.desgloses.*; la página las tiene todas y enseña las de
// la medida): la pobreza, la suya; la sobrecarga, la de los grupos y la del quintil.
// Las comparativas llevan la suya (sobrecarga.medidas.<medida>.nota_desgloses), en otro sitio.
export const NOTAS_DESGLOSES = ['nota', 'nota_quintil', 'nota_pobreza'];
export const notasDesgloses = (medida) => (medida === 'pobreza' ? ['nota_pobreza'] : esComparativa(medida) ? [] : ['nota', 'nota_quintil']);

// Valor real de una cifra (null si no hay).
export const valorDe = (fila, escala = 10) => (fila?.v === null || fila?.v === undefined ? null : fila.v / escala);

// --- Estado de la URL: ?idioma=en&medida=pobreza&corte=tenencia&grupo=RENT_MKT&anio=2024&geo=ES30 ---

const GEO = /^[A-Z]{2}[A-Z0-9_]{0,7}$/;

// Lee y valida el estado contra los datos (sin datos, solo el idioma).
export function leerEstado(busqueda, datos = null) {
  const p = new URLSearchParams(busqueda);
  const estado = { idioma: p.get('idioma') === 'en' ? 'en' : 'es', medida: 'sobrecarga', corte: 'total', grupo: 'total', anio: null, geo: null };
  if (!datos) return estado;
  const medida = p.get('medida');
  if (MEDIDAS.includes(medida) && medidasCon(datos).includes(medida)) estado.medida = medida;
  const c = confMedida(datos, estado.medida);
  const corte = p.get('corte');
  const grupo = p.get('grupo');
  if (CORTES.includes(corte) && corte !== 'total' && c.grupos_mapa?.[corte]?.includes(grupo)) {
    estado.corte = corte;
    estado.grupo = grupo;
  }
  const anio = Number(p.get('anio'));
  estado.anio = estado.corte === 'total' && c.anios.includes(anio) ? anio : ultimoAnio(datos, estado.medida);
  const geo = p.get('geo');
  if (geo && GEO.test(geo)) estado.geo = geo;
  if (!vistaDe(datos, estado)) Object.assign(estado, { corte: 'total', grupo: 'total', anio: ultimoAnio(datos, estado.medida) });
  return estado;
}

// Consulta de la URL, sin lo que vale por defecto.
export function consulta(estado, datos) {
  const partes = [];
  const medida = estado.medida ?? 'sobrecarga';
  if (estado.idioma === 'en') partes.push('idioma=en');
  if (medida !== 'sobrecarga') partes.push(`medida=${medida}`);
  if (estado.corte !== 'total') partes.push(`corte=${estado.corte}`, `grupo=${estado.grupo}`);
  else if (datos && estado.anio !== ultimoAnio(datos, medida)) partes.push(`anio=${estado.anio}`);
  if (estado.geo && GEO.test(estado.geo)) partes.push(`geo=${estado.geo}`);
  return partes.length ? `?${partes.join('&')}` : '';
}

export const ultimoAnio = (datos, medida = 'sobrecarga') => Math.max(...confMedida(datos, medida).anios);

// --- Vistas -----------------------------------------------------------------------------------

// Vista del estado: toda la población, el año elegido; con tenencia o edad, el año de los desgloses.
// Cada medida, con sus vistas.
export function vistaDe(datos, { medida = 'sobrecarga', corte = 'total', grupo = 'total', anio = null } = {}) {
  const a = corte === 'total' ? anio ?? ultimoAnio(datos, medida) : confMedida(datos, medida).anio_desgloses;
  return datos.vistas.find((v) => medidaDe(v) === medida && v.corte === corte && v.grupo === grupo && v.anio === a) ?? null;
}

// Grupos con vista (los botones que se ofrecen).
export const gruposCon = (datos, corte, medida = 'sobrecarga') =>
  (confMedida(datos, medida).grupos_mapa?.[corte] ?? []).filter((g) => vistaDe(datos, { medida, corte, grupo: g }));

// Filas que pinta el mapa (las referencias, UE-27 y España, no tienen geometría propia).
export const pintables = (vista) => vista.filas.filter((f) => f.bloque !== 'referencia');

// Territorios con el dato de un nivel más grueso que NUTS 2 (país o NUTS 1): van con trama. Solo
// en la sobrecarga de toda la población, la única que Eurostat publica por regiones.
export const conTramaGruesa = (vista) =>
  vista.corte === 'total' && medidaDe(vista) === 'sobrecarga' ? pintables(vista).filter((f) => f.nivel < 2).map((f) => f.geo) : [];

// Marcas de Eurostat de una cifra, una letra cada una («bu» → ['b', 'u']); sin marca, [].
export const marcasDe = (bandera) => (typeof bandera === 'string' ? [...bandera.replace(/[^a-z]/g, '')] : []);

// Territorios con muestra pequeña o poco fiables (marca «baja» de EU-SILC en las cifras del INE;
// marca «u» de Eurostat en las suyas): van con la trama de muestra pequeña.
export const pocoFiable = (fila) => fila.fiabilidad === 'baja' || marcasDe(fila.bandera).includes('u');
export const conMuestraPequena = (vista) => pintables(vista).filter(pocoFiable).map((f) => f.geo);

// Años de una serie con marca de ruptura («b»): la línea se corta antes de ellos.
export const rupturasDe = (anios, marcas = []) => anios.filter((_, i) => marcasDe(marcas[i]).includes('b'));

// Todas las rupturas de una serie: las de Eurostat («b») y las del atlas, que Eurostat no marca
// (inventario/rupturas.csv; en España, 2013), sin repetir y en orden.
export const rupturasSerie = (anios, marcas = [], atlas = []) =>
  anios.filter((a, i) => marcasDe(marcas[i]).includes('b') || (atlas ?? []).includes(a));

// Tramos seguidos de años con una marca dada, para describirlos: [[2010, 2018], [2021, 2021]].
export function tramosConMarca(anios, marcas = [], letra = 'e') {
  const tramos = [];
  anios.forEach((a, i) => {
    if (!marcasDe(marcas[i]).includes(letra)) return;
    const ultimo = tramos.at(-1);
    if (ultimo && ultimo[1] === anios[i - 1]) ultimo[1] = a;
    else tramos.push([a, a]);
  });
  return tramos;
}

export const referencia = (vista, geo) => vista.filas.find((f) => f.geo === geo) ?? null;

// Número de puestos de la vista (todas las filas con valor, referencias incluidas).
export const puestos = (vista) => vista.filas.filter((f) => f.puesto !== null && f.puesto !== undefined).length;

// --- Tramos -----------------------------------------------------------------------------------

export const cortesDe = (datos, grupo, medida = 'sobrecarga') => {
  const c = confMedida(datos, medida).cortes;
  return c[grupo] ?? c.general;
};

// Total de una comunidad con el último trienio de olas (pobreza tras la vivienda; `pobreza.trienio`,
// 18-nov-2026): la fila con su valor y su muestra, o null.
export const trienioDe = (datos, geo) => datos?.pobreza?.trienio?.find((f) => f.geo === geo) ?? null;

// Umbral de riesgo de pobreza de una ola (euros al año por unidad de consumo); null si no está.
export const umbralDe = (datos, anio) => datos?.pobreza?.umbrales?.find((u) => u.anio === anio)?.euros ?? null;

// Tramo de un valor (0 = por debajo del primer corte); null sin valor.
export function tramoDe(valor, cortes) {
  if (valor === null || valor === undefined) return null;
  let k = 0;
  while (k < cortes.length && valor >= cortes[k]) k++;
  return k;
}

// Etiquetas de la leyenda: menos de c0, c0–c1, …, cN o más. `t` da el texto y `numero` el formato; con la unidad
// «anios» (la edad de emancipación), los textos en años (sobrecarga.leyenda.*_anios).
export function etiquetasTramos(cortes, t, numero, unidad = 'pc') {
  const n = (x) => numero(x, Number.isInteger(x) ? 0 : 1);
  const s = unidad === 'anios' ? '_anios' : '';
  return Array.from({ length: cortes.length + 1 }, (_, k) => {
    if (k === 0) return t(`sobrecarga.leyenda.menos_de${s}`, { x: n(cortes[0]) });
    if (k === cortes.length) return t(`sobrecarga.leyenda.o_mas${s}`, { x: n(cortes[k - 1]) });
    return t(`sobrecarga.leyenda.entre${s}`, { a: n(cortes[k - 1]), b: n(cortes[k]) });
  });
}

// --- La escalera --------------------------------------------------------------------------------

const porPuesto = (a, b) => (a.puesto ?? Infinity) - (b.puesto ?? Infinity);

// Tres bloques, cada fila con su puesto en la lista completa: lo más alto de Europa (sin
// comunidades), las referencias (UE-27 y España) y todas las comunidades.
export function bloquesEscalera(vista, arriba = 10) {
  const de = (bloque) => vista.filas.filter((f) => f.bloque === bloque).sort(porPuesto);
  return {
    europa: de('europa').filter((f) => f.puesto !== null && f.puesto !== undefined).slice(0, arriba),
    referencias: de('referencia'),
    comunidades: de('comunidad'),
    total: puestos(vista),
  };
}

// La lista completa, por puesto (sin valor, al final).
export const escaleraCompleta = (vista) => [...vista.filas].sort(porPuesto);

// Etiqueta de cada fila: comunidad, referencia, país o región.
export function tipoDe(fila) {
  if (fila.bloque === 'comunidad') return 'comunidad';
  if (fila.bloque === 'referencia') return 'referencia';
  return fila.nivel === 0 ? 'pais' : 'region';
}

// --- Nombres y formatos -----------------------------------------------------------------------

// Nombre de un territorio: comunidades por su nombre del INE (en orden natural), países y la UE-27
// por el diccionario, regiones por el nombre de GISCO con su país entre paréntesis.
export function nombreDe(geo, datos, t, ordenNatural = (x) => x, { conPais = true } = {}) {
  const comunidad = datos.comunidades?.[geo];
  if (comunidad) return ordenNatural(comunidad.nombre);
  const clavePais = (g) => `sobrecarga.paises.${g}`;
  if (t.existe(clavePais(geo))) return t(clavePais(geo));
  const pais = geo.slice(0, 2);
  const nombrePais = t.existe(clavePais(pais)) ? t(clavePais(pais)) : pais;
  const propio = datos.nombres?.[geo];
  if (!propio) return `${nombrePais} (${geo})`;
  return conPais ? `${propio} (${nombrePais})` : propio;
}

export const porcentaje = (valor, t, decimales = 1) =>
  valor === null || valor === undefined ? '—' : t('sobrecarga.formato.porcentaje', { x: t.numero(valor, decimales) });
// Una cifra en la unidad de su medida: «26,4 %» o «30,2 años»
export const cifra = (valor, t, unidad = 'pc', decimales = 1) => (unidad === 'anios'
  ? (valor === null || valor === undefined ? '—' : t('sobrecarga.formato.anios', { x: t.numero(valor, decimales) }))
  : porcentaje(valor, t, decimales));

// --- Serie --------------------------------------------------------------------------------------

export const escalaLineal = (d0, d1, r0, r1) => (x) => r0 + ((x - d0) / (d1 - d0)) * (r1 - r0);

// Trazado SVG de una serie con huecos: cada tramo seguido de años con valor es un «M … L …». En los
// años de `rupturas` la línea vuelve a empezar: no se une con el año anterior.
export function trazado(anios, valores, x, y, rupturas = []) {
  let d = '';
  let dentro = false;
  anios.forEach((a, i) => {
    const v = valores[i];
    if (v === null || v === undefined) {
      dentro = false;
      return;
    }
    if (rupturas.includes(a)) dentro = false;
    d += `${dentro ? 'L' : 'M'}${x(a).toFixed(1)},${y(v).toFixed(1)}`;
    dentro = true;
  });
  return d;
}

// Posiciones verticales de las etiquetas directas de varias líneas: separadas al menos `hueco`
// píxeles, en el mismo orden y dentro de [min, max]. Devuelve una posición por etiqueta.
export function separarEtiquetas(ys, hueco, min = -Infinity, max = Infinity) {
  const orden = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const pos = orden.map((o) => o.y);
  for (let k = 1; k < pos.length; k++) pos[k] = Math.max(pos[k], pos[k - 1] + hueco);
  if (pos.length && pos.at(-1) > max) pos[pos.length - 1] = max;
  for (let k = pos.length - 2; k >= 0; k--) pos[k] = Math.min(pos[k], pos[k + 1] - hueco);
  if (pos.length && pos[0] < min) {
    pos[0] = min;
    for (let k = 1; k < pos.length; k++) pos[k] = Math.max(pos[k], pos[k - 1] + hueco);
  }
  const resultado = new Array(ys.length);
  orden.forEach((o, k) => { resultado[o.i] = pos[k]; });
  return resultado;
}

// Máximo redondo para el eje: el múltiplo de `paso` que cubre todos los valores.
export function techoEje(series, paso = 10) {
  const max = Math.max(0, ...series.flat().filter((v) => v !== null && v !== undefined));
  return Math.max(paso, Math.ceil(max / paso) * paso);
}
