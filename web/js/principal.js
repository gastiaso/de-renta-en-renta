// Arranque del mapa (mapa.html) y coordinación: estado de la vista (URL), idioma, datos, barra de
// la vista (mapa, año, tipología y descargas), mapa, leyenda, «Tu sueldo», ficha de sección o de
// territorio (municipio, provincia o comunidad; tarea 26), etiqueta al pasar el ratón (tarea 25),
// comparador, buscador, «Compartir» y recorridos guiados (?historia=…&paso=…; tarea 49).

import {
  leerEstado, guardarEstado, vistaATexto, textoAVista, leerSueldoCompartido, enlaceVista, leerTerritorio, territorioATexto,
} from './estado.js';
import { cargarIdioma, traducirPagina, ordinalIngles } from './i18n.js';
import {
  cargarManifiesto, cargarSecciones, cargarTerritorios, cargarPerfiles, cargarCajas, cargarSalarios,
  cargarIndice, cargarValores, cargarSeries, valorDe, periodoPara, periodosDe, fueraDeSerie,
  serieDeTipologia, tipologiaDe, tieneTipologia, cargarDetalle, cargarCodigosPostales, cargarOtrosGastos,
  zoomSecciones, cuartilesSc, cargarLineasResidual, geoRefDe, tramosGeoRef,
} from './datos.js';
import {
  reglaDe, lineaDe, reglaEn, residualEnLlave, hogarDe, lineaDelAnio, residualFicha, enLimiteResidual, colorResidual, resumenResidual,
  sueldoConLinea, distanciaLinea, esInicioImv,
} from './residual.js';
import { crearMapa, coloresMapa, coloresContorno, prepararTeselas } from './mapa.js';
import { pintarLeyenda, plegarLeyenda, ajustarCortes, causaSinDato, textoCobertura } from './leyenda.js';
import {
  fichaVacia, fichaSeccion, fichaSeries, fichaError, fichaSinSeccion, fichaContexto, fichaTerritorio, nombresTerritorio,
  fichaDeclaraciones, textoResto, fichaResidentes, textoLineaResidual, TEXTOS_RESIDUAL, celdaLinea,
} from './ficha.js';
import { formulaDe, daSueldo, minimoDe, textoSupuestos, textoOtrosGastos, fijoDe, otrosConFactor, usaAhorro, ahorroDe, AHORRO_DEFECTO } from './formulas.js';
import {
  modoDe, superficieDe, umbralDe, calculoLlega, colorLlega, colorNecesario, resumenLlega, resumenLlegaReal,
  marcasRegla, tramoLlega, ingresoPeon, intervaloMargen, enLimiteLlega, fijoLlega, estadoLlega, perfilesDelAnio,
  eurosQueQuedan, superficieTipica, SUPERFICIE_TIPICA, gastosDelAnio, supuestosEn, otrosGastosEn, rangoOtrosGastos,
  corteComunidadesLlega, limitesLlega, etiquetasTramosLlega,
} from './sueldo.js';
import {
  admiteRelativa, municipioQueManda, cortesRelativos, soloEnMunicipio, MINIMO_SECCIONES_RELATIVA,
} from './escala_municipio.js';
import { seriesFiabilidad, fiabilidadFicha, umbralPocos } from './fiabilidad.js';
import { percentilSalarial } from './percentil.js';
import { crearPanelSueldo } from './panel_sueldo.js';
import { crearCompartir } from './compartir.js';
import {
  codigoComparado, nombreTerritorio, filasComparador, pintarComparador, nivelesSuperiores, territorioEnNivel,
} from './comparador.js';
import { crearBuscador, formasDeNombre, hayCifras, etiquetaMunicipio } from './buscador.js';
import { ordenNatural, distritoConNombre } from './nombres.js';
import { crearBarraVista, ordenarPorMenu } from './barra_vista.js';
import { tablaCsv, textoCsv, nombreFichero, descargar, nivelParaExportar, decimalesDeEscala, descargaPermitida } from './exportar.js';
import { imagenMapa } from './imagen.js';
import { pasosDeRampa, decimalesDeCortes, juegoDe, coloresLlega } from './colores.js';
import { crearAvisoImagen } from './aviso_imagen.js';
import { opcionProximamente } from './familias.js';
import { mostrarFicha, mostrarHistoria, esPantallaEstrecha, prepararPlegado } from './movil.js';
import { crearFichaFlotante, huecoSobreMapa, formaLeyenda, desplazamientoCentro } from './ficha_flotante.js';   // la ficha sobre el mapa (28-nov-2026)
import {
  ANCLA_SUELDO, modoDeDireccion, entradaDelMenu, puertaDelModo, apartarSueldo, devolverSueldo, tieneClavesSueldo, fragmentoDelModo,
  MAPAS_POR_DEFECTO, mapaPorDefecto, mapaAlCambiarModo,
} from './modos.js';   // «Mapa», «Tu sueldo» y el modo historia (28-nov-2026); la puerta de cada modo (2-dic-2026)
import { lineaTransparencia } from './transparencia.js';
import { pintarCisFicha } from './cis_ccaa.js';   // tarea 63: la vivienda como problema por comunidad (CIS)
import {
  variaciones, bandaMargen, pocosContratos, variacionIpc, enEuros, textosVariacion, notasEvolucion, graficoEvolucion, cargarIpc,
  anioBaseIpc, deflactarSerie,
} from './evolucion.js';
import { cargarHistorias, buscarHistoria, pasoDe, cambiosDePaso } from './historias.js';
import { crearPanelHistoria } from './panel_historia.js';
import { crearTablaVista, codigosEnVista, estadoDeFila } from './tabla_vista.js';   // «Ver como tabla» (29-nov-2026)
import { notaFoto, avisoSinDescarga, periodoFoto, textoSecretoNotariado, esNotariado } from './notariado.js';   // capa del Notariado (19-nov-2026)

const estado = { idioma: 'es', ...leerEstado() };
// ¿Eligió alguien el mapa (la dirección, la barra o un paso)? Si no, cada modo pinta el suyo por defecto:
// «Mapa», el alquiler mensual; «Tu sueldo», el sueldo necesario (modos.js; 29-nov-2026)
let mapaElegido = Boolean(estado.mapa);
let sueldo = leerSueldoCompartido();   // solo en memoria; en el enlace, solo con «Compartir»
// Desde el botón «¿Te llega?» de la portada (decisión del autor, 23-nov-2026): el resumen abre con la
// cifra del alquiler real, la que da la portada, hasta que se cambie el sueldo o la ficha
let desdePortada = Boolean(sueldo?.desdePortada);
if (sueldo && !estado.ficha) estado.ficha = 'peon';
if (!estado.historia) estado.paso = undefined;   // tarea 49: un paso sin historia no dice nada

const el = {
  explorador: document.querySelector('main.explorador'),   // su data-modo dice qué se ve (modos.js)
  sueldoTarjeta: document.getElementById('tu-sueldo'),
  mapa: document.getElementById('mapa'),
  leyenda: document.getElementById('leyenda'),
  ficha: document.getElementById('ficha'),
  ejemplo: document.getElementById('aviso-ejemplo'),
  escala: document.getElementById('aviso-escala'),
  privado: document.getElementById('aviso-privado'),   // F5: etiqueta de dato privado de oferta
  periodo: document.getElementById('aviso-periodo'),
  cargando: document.getElementById('mapa-cargando'),   // tarea 51: indicador de carga
  error: document.getElementById('aviso-error'),        // datos que no llegan o historia que no abre
  errorTexto: document.getElementById('aviso-error-texto'),
  errorBoton: document.getElementById('aviso-error-boton'),
  pie: document.getElementById('mapa-pie'),   // tarea 53: fecha de los datos y transparencia
  barra: document.getElementById('barra-vista'),
  anuncio: document.getElementById('ficha-anuncio'),   // lo que se lee de la ficha al cambiar
  idiomas: [...document.querySelectorAll('[data-idioma]')],
};

let t;             // traductor del idioma activo
let m;             // manifiesto
let secciones = null;   // códigos de sección en el orden de los valores (tarea 62: null hasta que hacen falta)
let indice = null;      // código → posición
let pedirSecciones = null;   // tarea 62: promesa del índice de las secciones, que se pide una sola vez
let territorios;   // nombres por nivel
let perfiles;      // ingresos de las fichas
let salarios;      // curvas del percentil salarial (datos/salarios.json)
let otrosGastos = null;   // otros gastos de vivienda de la ECV (datos/otros_gastos.json), o null
let lineasResidual = null;   // tarea 65: líneas de ingreso residual (datos/lineas_residual.json), o null
let mapa;          // funciones del mapa (mapa.js)
let colores;       // colores del mapa (tokens.css)
let colorPlaca;    // secciones fuera del municipio en la escala relativa: sin color
let contornos;     // colores del contorno de cada tramo
let panel;         // tarjeta «Tu sueldo»
let barra;         // barra de la vista
let plegado;       // botón que pliega la barra en pantallas estrechas (tarea 50)
let compartir;     // diálogo «Compartir»
let tablaVista;    // diálogo «Ver como tabla» (tabla_vista.js; 29-nov-2026)
let flotante;      // ficha flotante en escritorio: foco, Escape y hueco sobre el mapa (ficha_flotante.js)
let modoPagina;    // «mapa», «sueldo» o «historia» (modos.js; decisión del autor, 28-nov-2026)
let leyendaEntera = false;  // «Ver toda la leyenda»: no se compacta hasta que se cierre la ficha (29-nov-2026)
let sueldoApartado = null;   // en «Mapa», lo del sueldo que se deja a un lado para volver a «Tu sueldo» como estaba
let avisoImagen;   // aviso antes de la imagen de «¿te llega?» con «Tu ficha»
const columnas = {};            // serie → { valores, estados, periodo, clave } del periodo activo
let eligiendoComparada = false; // el siguiente clic en el mapa elige la sección con que comparar
let sinSeccion = null;          // suelo sin sección pulsado: atributosSinSeccion() (sin sección elegida)
let turno = 0;                  // descarta cálculos superados por otro más reciente
let ultimaLeyenda = null;       // tarea 51: datos de la última leyenda, para cambiar de juego al acercar o alejar
let causaActual = null;         // { series, texto }: la causa del gris del mapa que se ve, para la etiqueta (29-nov-2026)
let esperaCarga = null;
let cargaInicial = true;        // tarea 51: el aviso de carga sigue hasta que el mapa queda pintado
let turnoFicha = 0;
let turnoIdioma = 0;            // descarta un cambio de idioma superado por otro
let aviso = null;               // aviso de error sobre el mapa: { tipo, clave, boton, accion }
let centro = null;              // municipio en el centro de la vista (escala relativa y superficie típica, sin ficha)
let tipica = null;              // superficie típica del territorio que manda: { clave, nivel, codigo, nombre, valor, anio }
let historias = null;           // tarea 49: datos/historias.json (solo con ?historia=…), o null
let historiaActiva = null;      // la historia del recorrido abierto, o null
let panelHistoria;              // panel del recorrido (panel_historia.js)

const mapaDef = () => m.mapas[estado.mapa];
const indiceEstado = (nombre) => m.codificacion.estados.indexOf(nombre);
const esSeccion = (x) => /^\d{10}$/.test(x ?? '');
// ¿Usa el mapa sus supuestos? (el sueldo necesario, con la superficie y el umbral, y los años de ahorro
// para la entrada, con el ahorro de la barra; los «directo», no). La superficie y el umbral de «Tu
// sueldo», solo los del sueldo necesario (usaSueldo).
const usaSupuestos = (def) => (def.formula ?? 'directo') !== 'directo';
const usaSueldo = (def) => usaSupuestos(def) && !usaAhorro(def);
// Serie de la tipología elegida (vivienda colectiva por defecto; decisión 12).
const serieTipo = (serie) => serieDeTipologia(m, serie, estado.tipologia);
const nivelesDe = (serie) => m.indicadores[serie]?.niveles ?? ['sc'];

// --- F5: mapas sin sección (indicador 20 y los de F4), de categorías y de datos privados (portales) ---
// Nivel más fino del mapa activo: «municipio» en los mapas sin sección y «provincia» en los que
// tampoco tienen municipio, como el 11 (tarea 46); nivel_minimo del manifiesto.
const nivelMinimoDe = (v) => (v.modo === 'necesario' ? v.mapa.nivel_minimo ?? 'sc' : 'sc');
// Indicador de los textos de un mapa: el suyo, o el `indicador` de los mapas por grupo (portales).
const idTextos = (id) => m.mapas[id]?.indicador ?? id;
// Operación y portal de un mapa por grupo (indicador 13), o null.
const grupoDe = (def) => (def?.corte && def?.grupo ? t(`vocabulario.${def.corte}.${def.grupo}`) : null);
// Nombre de un mapa en la barra: el del indicador y, en los mapas por grupo, su grupo.
const nombreMapa = (id) => [t(`indicadores.${idTextos(id)}.nombre`), grupoDe(m.mapas[id])].filter(Boolean).join(' · ');
// Etiqueta de dato privado de una serie: la de su fuente (vocabulario.etiqueta.<fuente>), o null.
function etiquetaPrivada(serie) {
  const fuente = m.indicadores[serie]?.fuente;
  return fuente && t.existe(`vocabulario.etiqueta.${fuente}`) ? t(`vocabulario.etiqueta.${fuente}`) : null;
}
const etiquetaVista = (v) => (v.modo === 'necesario' ? etiquetaPrivada(v.seriesColor[0]) : null);

// Lo que se pinta, a partir del estado: modo, superficie, umbral, cálculo, mapa con la serie de
// la tipología, series necesarias, periodo activo y tipología. Si el año elegido es anterior a
// toda la serie que da color, `periodo` es null y `fuera` dice desde cuándo hay serie (pregunta
// abierta 32); `referencia` es el periodo con que se buscan las demás series (comparador, llave).
function vista() {
  const modo = modoDe(estado, sueldo, perfiles);
  const superficie = superficieDe(estado, sueldo, perfiles, tipica?.valor);   // con «típica», la del territorio que manda
  const umbral = umbralDe(estado);
  let calculo = modo === 'llega' ? calculoLlega({ ficha: estado.ficha, perfiles, sueldo, superficie, serie: serieTipo }) : null;
  const def = mapaDef();
  const mapaTipo = { ...def, base: serieTipo(def.base) };
  const seriesColor = calculo ? calculo.series : [mapaTipo.base];
  // El periodo lo marca la serie que da color (la primera; en «¿te llega?», el alquiler).
  const periodo = periodoPara(m.indicadores[seriesColor[0]], estado.anio);
  const fuera = fueraDeSerie(m.indicadores[seriesColor[0]], estado.anio);
  // Ingreso de las fichas del año del alquiler (regla 4): la tartera y el transistor tienen serie.
  const perfilesAnio = perfilesDelAnio(perfiles, periodo ?? estado.anio);
  // Otros gastos de vivienda (decisión del autor, 12-nov-2026): los de la ola de la ECV del año del
  // alquiler que se ve (o la más cercana), si el selector está encendido; van en los supuestos
  const gastos = gastosEnAnio(periodo ?? fuera?.anio ?? estado.anio);
  const supuestos = { superficie_m2: superficie ?? m.supuestos.superficie_m2, umbral, gastos, ahorro: ahorroDe(estado) };   // ahorro: el 33 (1-dic-2026)
  if (calculo) calculo = calculoLlega({ ficha: estado.ficha, perfiles: perfilesAnio, sueldo, superficie, serie: serieTipo, gastos });
  // En el sueldo necesario, las fichas de una persona y la llave van en la regla de la leyenda.
  const enSueldo = !calculo && daSueldo(def);
  // Tarea 65: línea de ingreso residual del año del alquiler (regla 4) y del tipo de hogar de la ficha;
  // en el sueldo necesario (remates), la de una persona, para la segunda cifra de la ficha
  const anioLinea = periodo ?? fuera?.anio ?? estado.anio;
  const residual = calculo ? residualDeVista(anioLinea) : enSueldo ? residualDeVista(anioLinea, 'una_persona') : null;
  const series = [...seriesColor];
  const renta = perfiles.llave?.ingreso.serie;
  // Banda de la llave en la regla: de los cuartiles del manifiesto (tarea 62) o, sin ellos, de los valores
  if (enSueldo && renta && m.indicadores[renta] && !m.indicadores[renta].cuartiles_sc) series.push(renta);
  // Tarea 40: la serie de la segunda cifra (el mínimo de 50 m² del sueldo necesario; en «¿te llega?»,
  // el alquiler mensual real), para la ficha y el resumen
  const segunda = calculo ? calculo.serieReal : !calculo && def.minimo ? serieTipo(def.minimo.base) : null;
  if (segunda && m.indicadores[segunda]) series.push(segunda);
  // Indicador 32 (1-dic-2026): las dos cifras de al lado (renovar y mudarse; `al_lado` del manifiesto),
  // para la ficha. Son series propias, sin tipología: no pasan por serieTipo()
  series.push(...seriesAlLado(def, modo));
  // Contratos y margen de la mediana de la serie que da color, para la ficha (preguntas 12 y 15 ampliadas)
  const fiabilidad = seriesFiabilidad(m, seriesColor[0]);
  if (fiabilidad) series.push(...Object.values(fiabilidad).filter((s) => m.indicadores[s]));
  return {
    modo, superficie, umbral, supuestos, gastos, calculo, mapa: mapaTipo, seriesColor, periodo, fuera, fiabilidad,
    referencia: periodo ?? estado.anio, enSueldo, tipologia: tipologiaDe(m, seriesColor[0]), series: [...new Set(series)],
    perfiles: perfilesAnio, residual,
  };
}

// Línea de ingreso residual (tarea 65; residual.js) de un año del alquiler: { regla, linea, hogar,
// activa (la regla residual pinta el mapa), enLlave («Lo que queda» elegido con la llave: el mapa va con
// la proporción y una nota lo dice; decisiones del 17-nov-2026), datos (lineaDelAnio(): la cifra, o
// `sin` si ese año no la tiene; null en la llave) }. Sin el fichero de las líneas, la regla del porcentaje.
function residualDeVista(anio, hogar = hogarDe(estado.ficha, sueldo)) {
  const linea = lineaDe(estado);
  const datos = lineasResidual ? lineaDelAnio(lineasResidual, linea, anio, hogar) : null;
  return {
    regla: reglaDe(estado), linea, hogar, datos,
    activa: Boolean(lineasResidual) && reglaEn(estado) === 'residual',
    enLlave: Boolean(lineasResidual) && residualEnLlave(estado),
  };
}

// Tarea 65 (decisiones del 17-nov-2026): con la llave y «Lo que queda», la nota que dice que el mapa va
// con la proporción y por qué (la llave no tiene línea).
const textoReglaLlave = (v) => t('interfaz.residual.llave_proporcion', { umbral: t.porcentaje(v.umbral) });

// Valor de la ficha en «¿te llega?» (sección o territorio): los términos de calcular(), el tramo de la
// regla que pinta el mapa (con «Lo que queda», el de la regla residual), lo que queda frente a la línea
// (tarea 65) y si el margen de la mediana del alquiler cruza un corte.
function valorLlega(v, r, margen) {
  if (!r) return { valor: null, enLimite: false };
  const res = v.residual;
  const linea = res ? residualFicha(r, estado.ficha, res.datos) : null;
  const porResidual = Boolean(res?.activa) && Number.isFinite(linea?.tramo);
  const limites = limitesLlega(estado.ficha);   // con la llave, cinco tramos (segunda tanda, 29-nov-2026)
  const valor = { ...r, tramo: porResidual ? linea.tramo : tramoLlega(r.ratio, limites), limites, residual: linea, reglaResidual: porResidual };
  // El margen solo toca el alquiler: los otros gastos, fijos (fijoLlega())
  const enLimite = porResidual ? enLimiteResidual(r, margen, linea.linea.valor) : enLimiteLlega(r.ratio, margen, fijoLlega(r), limites);
  return { valor, enLimite };
}

// Tarea 65 (remates): segunda cifra del sueldo necesario (indicador 21) con la línea de ingreso residual de
// una persona: el alquiler mensual de la cifra principal (`alquiler`), más los otros gastos de vivienda si
// están (los de su comunidad, `supuestos.otros`), más la línea del año. { valor, linea, gastos }; sin la
// línea de ese año, { linea }; fuera de esa cifra o sin el fichero de las líneas, null.
function sueldoLineaDe(v, alquiler, supuestos) {
  const datos = v.residual?.datos;
  if (v.modo !== 'necesario' || v.mapa.formula !== 'alquiler_mes_a_sueldo' || v.fuera || !datos) return null;
  if (datos.sin) return { linea: datos };
  const valor = sueldoConLinea(alquiler, supuestos?.otros, datos.valor);
  return valor === null ? null : { valor, linea: datos, gastos: Number.isFinite(supuestos?.otros) };
}

// Otros gastos de vivienda de un año del alquiler (gastosDelAnio() de sueldo.js), con el selector
// encendido y el fichero de la ECV cargado; si no, null.
const gastosEnAnio = (anio) => (estado.gastos && otrosGastos
  ? gastosDelAnio(otrosGastos, anio, territorios?.ccaa_de_provincia, nombresCcaa())
  : null);
const nombresCcaa = () => Object.fromEntries(Object.entries(territorios?.ccaa ?? {}).map(([c, n]) => [c, ordenNatural(n)]));
// Supuestos de un territorio (la cifra de los otros gastos de su comunidad) y, con `periodo`, los de
// ese año del alquiler (la evolución de la ficha).
function supuestosDe(v, codigo, nivel, periodo = null) {
  const s = periodo === null || !v.gastos ? v.supuestos : { ...v.supuestos, gastos: gastosEnAnio(periodo) };
  return supuestosEn(s, codigo, nivel);
}

// «Sin datos de 2020: la serie empieza en febrero de 2024.»
const textoFuera = (fuera) => t('interfaz.vista.fuera', { anio: t.periodo(fuera.anio), desde: t.periodo(fuera.desde) });

// Columna vacía (todo sin dato) de una serie en un nivel que tiene, para un año anterior a la serie.
const vacia = (serie, nivel, n) => (nivelesDe(serie).includes(nivel)
  ? { valores: new Array(n).fill(null), estados: new Uint8Array(n).fill(indiceEstado('ausente')) }
  : null);

// Tarea 62: el índice de las secciones (y con él sus valores) solo cuando hacen falta: con el zoom en
// que el mapa base trae secciones (zoomSecciones(): el manifiesto lo dice; sin la clave, desde el
// principio, como con los datos de la v1.1.0), con una sección elegida o con que comparar, y en «¿te
// llega?», cuyo resumen cuenta las secciones de toda España. Se pide una vez; si falla, se reintenta.
function prepararSecciones() {
  pedirSecciones ??= cargarSecciones(m).then((codigos) => {
    secciones = codigos ?? [];
    indice = new Map(secciones.map((codigo, i) => [codigo, i]));
    return secciones;
  }).catch((error) => {
    pedirSecciones = null;
    throw error;
  });
  return pedirSecciones;
}

const necesitaSecciones = (v) => Boolean(estado.seccion) || esSeccion(estado.comparar) || v?.modo === 'llega'
  || (mapa ? mapa.mapa.getZoom() : 0) >= zoomSecciones(m);

// Carga las series del periodo activo que falten, en cada nivel que pinta el mapa (secciones y,
// con poco zoom, municipios y provincias), y las guarda en sus elementos. Una serie que no llega
// al año pedido (empieza después) se pinta sin dato.
//
// En dos tiempos, para que el mapa no quede a medias: primero se pide todo y nada se escribe; después,
// solo si este cálculo sigue siendo el último (`yo` es su turno), se vuelca de una vez. Así, dos
// cambios de año seguidos no dejan pintado el primero bajo la barra del segundo, y si un fichero no
// llega no queda apuntada como cargada ninguna serie que el mapa no tenga. Devuelve si ha volcado.
const otrosNiveles = {};   // nivel → serie → clave cargada
const estadosNivel = {};   // nivel → serie → { codigos, estados }: la trama del secreto y la causa del gris fuera de las secciones (29-nov-2026)
async function cargarColumnas(series, referencia, yo) {
  const pedidos = await Promise.all(mapa.rellenos.map(async ({ capa, nivel }) => {
    const codigos = nivel === 'sc' ? secciones : await cargarIndice(m, nivel);
    if (!codigos) return null;   // las secciones, mientras no hacen falta (tarea 62)
    const cargadas = await Promise.all(series.map(async (serie) => {
      const def = m.indicadores[serie];
      if (!def) return null;
      const periodo = periodoPara(def, referencia);
      const clave = `${serie}@${periodo}`;
      const cargada = nivel === 'sc' ? columnas[serie]?.clave : otrosNiveles[nivel]?.[serie];
      if (cargada === clave) return null;
      const datos = periodo === null ? vacia(serie, nivel, codigos.length) : await cargarValores(m, serie, nivel, periodo);
      return datos ? { serie, datos, periodo, clave } : null;
    }));
    return { capa, nivel, codigos, cargadas: cargadas.filter(Boolean) };
  }));
  if (yo !== turno) return false;
  for (const pedido of pedidos) {
    if (!pedido) continue;
    const { capa, nivel, codigos, cargadas } = pedido;
    mapa.ponerSeries(capa, codigos, Object.fromEntries(cargadas.map((c) => [c.serie, c.datos.valores])));
    for (const { serie, datos, periodo, clave } of cargadas) {
      if (nivel === 'sc') columnas[serie] = { ...datos, periodo, clave };
      else {
        (otrosNiveles[nivel] ??= {})[serie] = clave;
        (estadosNivel[nivel] ??= {})[serie] = { codigos, estados: datos.estados };
      }
    }
  }
  return true;
}

const valorEn = (serie, i) => (i === undefined ? null : columnas[serie]?.valores[i] ?? null);

function secretos(series) {
  const secreto = indiceEstado('secreto');
  return (secciones ?? []).filter((_, i) => series.some((s) => columnas[s]?.estados[i] === secreto));
}

// Textos de «¿te llega?»: qué vivienda y qué ingreso. `sinCifra`: el sueldo escrito por el
// usuario, sin la cantidad (para las descargas).
function textosLlega(v, { sinCifra = false } = {}) {
  const ficha = estado.ficha;
  const vivienda = ficha === 'llave'
    ? t('interfaz.sueldo.vivienda_llave')
    : t('interfaz.sueldo.vivienda_m2', { superficie: t.numero(v.superficie) });
  let ingreso;
  if (ficha === 'llave') ingreso = t('interfaz.sueldo.ingreso_llave');
  else if (ficha === 'peon') ingreso = sinCifra ? t('interfaz.exportar.ingreso_peon') : t('interfaz.sueldo.ingreso_euros', { euros: t.numero(ingresoPeon(sueldo)) });
  else if (v.perfiles[ficha]?.nivel === 'provincia') ingreso = t('interfaz.sueldo.ingreso_provincia', { ficha: t(`fichas.${ficha}`) });
  else {
    // Ingreso nacional (la tartera) del año del alquiler y, si no es el último, también el vigente
    const p = v.perfiles[ficha];
    const ultimo = perfiles[ficha];
    ingreso = p && ultimo && p.anio !== ultimo.anio
      ? t('interfaz.sueldo.ingreso_euros_anio', {
        euros: t.numero(p.neto_mensual?.['00'] ?? 0), anio: p.anio,
        ultimo: ultimo.anio, euros_ultimo: t.numero(ultimo.neto_mensual?.['00'] ?? 0),
      })
      : t('interfaz.sueldo.ingreso_euros', { euros: t.numero(p?.neto_mensual?.['00'] ?? 0) });
  }
  return { vivienda, ingreso };
}

// Regla 4: si el ingreso de la ficha y el alquiler no son del mismo año, se dice.
function avisoAnios(v) {
  if (v.modo !== 'llega') return null;
  const alquiler = columnas[v.calculo.series[0]]?.periodo;
  let ingreso = null;
  if (estado.ficha === 'llave') ingreso = columnas[perfiles.llave.ingreso.serie]?.periodo;
  else if (estado.ficha !== 'peon') ingreso = v.perfiles[estado.ficha]?.anio;
  if (!ingreso || !alquiler || String(ingreso) === String(alquiler)) return null;
  return t('interfaz.sueldo.anios_distintos', { ingreso, alquiler });
}

// Barra de la vista: mapas del manifiesto (y, en «¿te llega?», esa opción delante), periodos de
// la serie que da color (y, delante, el año elegido si es anterior a la serie) y tipología.
function pintarBarra(v) {
  const llega = v.modo === 'llega';
  // F5: con el grupo; 1-dic-2026: agrupados por su `menu` (alquiler, compra…), en el orden del manifiesto
  const rotuloMenu = (menu) => (menu && t.existe(`vocabulario.menu.${menu}`) ? t(`vocabulario.menu.${menu}`) : null);
  let mapas = Object.keys(m.mapas).map((id) => ({ valor: id, texto: nombreMapa(id), menu: m.mapas[id].menu ?? null }));
  if (llega) mapas.unshift({ valor: '', texto: t('interfaz.vista.llega_opcion', { ficha: t(`fichas.${estado.ficha}`) }) });
  const proximamente = opcionProximamente(t, m.mapas);   // la oferta de Idealista, sin su capa
  if (proximamente) mapas.push(proximamente);
  mapas = ordenarPorMenu(mapas, m.menus ?? []).map(({ menu, ...o }) => (rotuloMenu(menu) ? { ...o, grupo: rotuloMenu(menu) } : o));
  const periodos = periodosDe(m.indicadores[v.seriesColor[0]]).map((p) => ({ valor: String(p), texto: t.periodo(p) }));
  if (v.fuera) periodos.unshift({ valor: String(v.fuera.anio), texto: t('interfaz.vista.anio_fuera', { anio: t.periodo(v.fuera.anio) }) });
  barra.pintar({
    mapas,
    mapa: llega ? '' : estado.mapa,
    periodos,
    periodo: String(v.periodo ?? v.fuera?.anio ?? ''),
    tipologia: v.tipologia,
    ahorro: !llega && usaAhorro(v.mapa) ? Math.round(100 * (v.supuestos.ahorro ?? AHORRO_DEFECTO)) : null,   // el 33 (1-dic-2026)
  });
}

// Avisos sobre el mapa: el año es anterior a la serie (desde cuándo hay datos) o la serie no
// llega al nivel que se ve (por ejemplo, una serie solo por sección con el mapa de toda España).
function avisarMapa(v = vista()) {
  const nivel = mapa.nivelVisible();
  el.periodo.hidden = !v.fuera;
  el.periodo.textContent = v.fuera ? textoFuera(v.fuera) : '';
  el.escala.hidden = Boolean(v.fuera) || v.seriesColor.every((s) => nivelesDe(s).includes(nivel));
}

// --- Superficie típica y escala relativa al municipio (decisiones del autor, 11-nov-2026) ---------

// Superficie típica de los pisos alquilados de un territorio en el periodo de referencia: alquiler
// mensual mediano / alquiler por m² mediano del SERPAVI, vivienda colectiva (backlog, decisión 5;
// superficie_tipica_serpavi() en R). { valor, anio }, con valor null si falta algún término; null si
// las series no llegan al nivel o al año.
const SERIES_TIPICA = ['alquiler_mes', 'alquiler_m2'];
async function superficieTipicaEn(nivel, codigo, referencia) {
  const defs = SERIES_TIPICA.map((s) => m.indicadores[s]);
  if (defs.some((d) => !d?.niveles?.includes(nivel))) return null;
  const periodo = periodoPara(defs[0], referencia);
  if (periodo === null) return null;
  const conValor = [indiceEstado('dato'), indiceEstado('estimado')];
  const [mes, m2] = await Promise.all(SERIES_TIPICA.map((s) => valorDe(m, s, nivel, codigo, periodo)));
  const termino = (x) => (x && conValor.includes(x.estado) ? x.valor : null);
  return { valor: superficieTipica(termino(mes), termino(m2)), anio: periodo };
}

// Territorio cuya superficie típica usa «Tu ficha»: el municipio de la sección de la ficha, el
// territorio elegido (municipio, provincia o comunidad) o, sin ficha, el municipio del centro de la
// vista. Las secciones toman la de su municipio, no la suya (backlog, decisión 5: «del municipio»).
function territorioTipica() {
  if (estado.seccion) return { nivel: 'municipio', codigo: estado.seccion.slice(0, 5) };
  return leerTerritorio(estado.territorio) ?? (centro ? { nivel: 'municipio', codigo: centro } : null);
}

async function prepararTipica(referencia) {
  if (estado.superficie !== SUPERFICIE_TIPICA) { tipica = null; return; }
  const terr = territorioTipica();
  const clave = terr ? `${terr.nivel}:${terr.codigo}@${referencia}` : `@${referencia}`;
  if (tipica?.clave === clave) return;
  const r = terr ? await superficieTipicaEn(terr.nivel, terr.codigo, referencia).catch(() => null) : null;
  tipica = { clave, ...terr, nombre: terr ? nombreTerritorio(t, terr.nivel, terr.codigo, territorios) : null, valor: r?.valor ?? null, anio: r?.anio ?? null };
}

// Texto de la superficie típica elegida (panel, leyenda e imagen), o null si no está elegida o no
// se usa (las fichas de perfil y la llave tienen la suya).
function textoTipica(v) {
  if (estado.superficie !== SUPERFICIE_TIPICA || !tipica) return null;
  const usa = v.modo === 'llega' ? estado.ficha === 'peon' : usaSueldo(v.mapa);
  if (!usa) return null;
  const superficie = t.numero(v.superficie);
  if (!tipica.nombre) return t('interfaz.sueldo.tipica_elegir', { superficie });
  if (tipica.valor === null) return t('interfaz.sueldo.tipica_sin', { territorio: tipica.nombre, superficie });
  return t('interfaz.sueldo.tipica_nota', { territorio: tipica.nombre, superficie, anio: t.periodo(tipica.anio) });
}

// Texto junto al selector «Añadir otros gastos de vivienda» (decisión del autor, 12-nov-2026), a la
// vista también con el selector apagado: la cifra de la comunidad del territorio que manda (la
// sección, el territorio elegido o, sin ficha, el municipio del centro de la vista) o, sin él, la
// horquilla de las comunidades y la de España; qué cuenta, y si la ola no es del año del alquiler.
// Sin el fichero de la ECV (la muestra de ejemplo), por qué no hay.
function notaGastos(v) {
  const g = otrosGastos
    ? v.gastos ?? gastosDelAnio(otrosGastos, v.periodo ?? v.fuera?.anio ?? estado.anio, territorios?.ccaa_de_provincia, nombresCcaa())
    : null;
  if (!g) return t('interfaz.sueldo.gastos_sin');
  const terr = estado.seccion
    ? { nivel: 'sc', codigo: estado.seccion }
    : leerTerritorio(estado.territorio) ?? (centro ? { nivel: 'municipio', codigo: centro } : null);
  const anio = g.anio_ecv;
  const euros = (x) => t.numero(Math.round(x));
  const partes = [];
  if (terr) {
    const x = otrosGastosEn(g, terr.codigo, terr.nivel);
    const territorio = x.ccaa === '00' ? t('vocabulario.nivel.nacional') : g.nombres[x.ccaa] ?? x.ccaa;
    // España, su mediana; una comunidad, la de España ajustada con su factor (o tal cual, sin muestra)
    if (x.ccaa === '00') partes.push(t('interfaz.sueldo.gastos_nota_pais', { euros: euros(x.valor), territorio, anio }));
    else if (x.espana) partes.push(t('interfaz.sueldo.gastos_nota_espana', { euros: euros(x.valor), territorio, anio, minimo: t.numero(g.minimo ?? 0) }));
    else partes.push(t('interfaz.sueldo.gastos_nota', { euros: euros(x.valor), territorio, anio, ola_desde: g.olas.desde, ola_hasta: g.olas.hasta }));
  } else {
    const r = rangoOtrosGastos(g);
    partes.push(r
      ? t('interfaz.sueldo.gastos_nota_rango', { desde: euros(r.desde), hasta: euros(r.hasta), euros: euros(g.espana.v), anio })
      : t('interfaz.sueldo.gastos_nota_pais', { euros: euros(g.espana.v), territorio: t('vocabulario.nivel.nacional'), anio }));
  }
  partes.push(t('interfaz.sueldo.gastos_que'));
  if (g.anio && g.anio !== g.anio_ecv) partes.push(t('interfaz.sueldo.gastos_anio', { alquiler: g.anio, anio: g.anio_ecv }));
  return partes.join(' ');
}

// Escala relativa al municipio (escala_municipio.js): null si el mapa no la admite; si no, { ofrecida,
// elegida, activa, municipio, nombre, n, cortes, anio, motivo, minimo }, con los septiles de las
// secciones del municipio que manda en el año y la serie que se ven, en la unidad del mapa.
function escalaRelativa(v) {
  if (!admiteRelativa(v.mapa, { modo: v.modo, nivelMinimo: nivelMinimoDe(v), privado: Boolean(etiquetaVista(v)) })) return null;
  const municipio = municipioQueManda({ seccion: estado.seccion, territorio: leerTerritorio(estado.territorio), centro });
  const r = {
    ofrecida: true, elegida: estado.escala === 'municipio', activa: false, municipio, minimo: MINIMO_SECCIONES_RELATIVA,
    nombre: municipio ? nombreTerritorio(t, 'municipio', municipio, territorios) : null, n: 0, cortes: null, anio: null,
    motivo: municipio ? 'pocas' : 'sin_municipio',
  };
  const columna = columnas[v.mapa.base];
  if (!municipio || !columna || v.fuera) return r;
  const formula = formulaDe(v.mapa);
  const supuestos = supuestosDe(v, municipio, 'municipio');   // con otros gastos, los de su comunidad
  const valores = [];
  for (let i = 0; i < (secciones?.length ?? 0); i++) {
    const x = columna.valores[i];
    if (x !== null && x !== undefined && secciones[i].startsWith(municipio)) valores.push(formula.calcular(x, supuestos));
  }
  const { n, cortes } = cortesRelativos(valores, { decimales: v.mapa.decimales ?? 0 });
  return { ...r, n, cortes, anio: columna.periodo, activa: r.elegida && Boolean(cortes), motivo: cortes ? null : 'pocas' };
}

function alCambiarEscala(valor) {
  estado.escala = valor === 'municipio' ? 'municipio' : undefined;
  actualizar();
}

// Sin ficha de sección ni de municipio, la escala relativa y la superficie típica siguen al
// municipio del centro de la vista: al mover el mapa, si cambia y alguna lo usa, se repinta.
function seguirCentro() {
  const nuevo = mapa.municipioEnCentro();
  if (nuevo === centro) return;
  centro = nuevo;
  const terr = leerTerritorio(estado.territorio);
  const relativa = estado.escala === 'municipio' && !estado.seccion && terr?.nivel !== 'municipio';
  const conTipica = estado.superficie === SUPERFICIE_TIPICA && !estado.seccion && !terr;
  if (relativa || conTipica) actualizar();
  else if (!estado.seccion && !terr && panel) panel.notaGastos(notaGastos(vista()));   // la cifra del municipio del centro
}

// Tarea 51: al acercar o alejar el mapa, si la escala que se ve tiene otro juego de cortes, la
// leyenda cambia de regla y lo avisa (el mapa ya pinta cada escala con el suyo). Con la escala
// relativa al municipio, también al entrar o salir de la escala de sección (su selector solo va en ella).
function leyendaAEscala() {
  if (!ultimaLeyenda) return;
  const nivel = mapa.nivelVisible();
  // La línea de cobertura es de la escala que se ve (29-nov-2026), en los dos modos
  const cobertura = coberturaLeyenda(ultimaLeyenda.origenCobertura, nivel);
  const otraCobertura = cobertura !== ultimaLeyenda.cobertura;
  if (ultimaLeyenda.modo !== 'necesario') {
    ultimaLeyenda = { ...ultimaLeyenda, nivel, cobertura };
    if (otraCobertura) pintarLeyenda(el.leyenda, t, ultimaLeyenda);
    return;
  }
  const antes = juegoDe(ultimaLeyenda.mapaDef, ultimaLeyenda.nivel).nombre;
  const cruzaSeccion = Boolean(ultimaLeyenda.relativa) && (ultimaLeyenda.nivel === 'sc') !== (nivel === 'sc');
  ultimaLeyenda = { ...ultimaLeyenda, nivel, cobertura };
  if (juegoDe(ultimaLeyenda.mapaDef, nivel).nombre === antes && !cruzaSeccion && !otraCobertura) return;
  pintarLeyenda(el.leyenda, t, { ...ultimaLeyenda, cambioJuego: juegoDe(ultimaLeyenda.mapaDef, nivel).nombre !== antes });
}

// --- Causa del gris, cobertura y trama del secreto fuera de las secciones (29-nov-2026) --------------------------

// Indicador cuya causa del gris lleva el mapa (`indicadores.<id>.sin_dato`): el del mapa en «necesario»; en «¿te llega?»,
// el de la vivienda (el alquiler), que es lo que falta cuando la sección sale en gris.
const idCausa = (v) => (v.modo === 'necesario' ? idTextos(estado.mapa) : m.indicadores[v.seriesColor[0]]?.indicador ?? v.seriesColor[0]);

// Línea de cobertura de la escala que se ve: `origen`, { def, periodo } de la serie que da color (null fuera de la serie).
const coberturaLeyenda = (origen, nivel) => (origen ? textoCobertura(t, origen.def, nivel, origen.periodo) : null);

// Estado de un territorio en las series que dan color, como el gris del mapa (secreto, ausente, estimado, dato), o null
// si no se sabe (la serie no llega a ese nivel o aún no se ha cargado).
const posicionesNivel = new WeakMap();   // códigos de un nivel → Map código → posición
function estadoEn(nivel, codigo, series) {
  const nombres = m.codificacion.estados;
  if (nivel === 'sc') {
    const i = indice?.get(codigo);
    if (i === undefined || !series.every((s) => columnas[s])) return null;
    return estadoDeFila(series.map((s) => nombres[columnas[s].estados[i]] ?? 'ausente'));
  }
  const datos = series.map((s) => estadosNivel[nivel]?.[s]);
  if (!datos.length || datos.some((d) => !d)) return null;
  if (!posicionesNivel.has(datos[0].codigos)) posicionesNivel.set(datos[0].codigos, new Map(datos[0].codigos.map((c, i) => [c, i])));
  const i = posicionesNivel.get(datos[0].codigos).get(codigo);
  return i === undefined ? null : estadoDeFila(datos.map((d) => nombres[d.estados[i]] ?? 'ausente'));
}

// Códigos en secreto de un nivel que no es el de las secciones, para su trama (antes, solo en las secciones: F3).
function secretosNivel(nivel, series) {
  const secreto = indiceEstado('secreto');
  const datos = series.map((s) => estadosNivel[nivel]?.[s]).filter(Boolean);
  if (!datos.length) return [];
  return datos[0].codigos.filter((_, i) => datos.some((d) => d.estados[i] === secreto));
}

// La causa del gris en la ficha de lo que sale sin dato: no con 0 contratos (tiene su texto) ni fuera de la serie.
function notaCausa(v, estadoIndice, fiabilidad) {
  if (v.fuera || fiabilidad?.tipo === 'sin_contratos' || m.codificacion.estados[estadoIndice] !== 'ausente') return [];
  const causa = causaSinDato(t, idCausa(v));
  return causa ? [causa] : [];
}

// Nota de una cifra de otro término (29-nov-2026; geoRefDe() de datos.js): la de la serie que da color, en su
// periodo, con el texto del vocabulario (vocabulario.geo_ref.<geo_ref>, de inventario/vocabulario.csv). Sin el
// texto o sin la clave en el manifiesto, nada.
function notaGeoRef(v, nivel, codigo) {
  if (v.fuera) return [];
  const notas = new Set();
  for (const serie of v.seriesColor) {
    const def = m.indicadores[serie];
    const ref = geoRefDe(def, nivel, periodoPara(def, v.referencia), codigo);
    if (ref && t.existe(`vocabulario.geo_ref.${ref}`)) notas.add(t(`vocabulario.geo_ref.${ref}`));
  }
  return [...notas];
}

// En la evolución, la misma nota si alguno de sus periodos es de otro término, con cuáles (tramos seguidos):
// la serie puede dar un salto al pasar al término actual (contrato de datos-tanda2, 29-nov-2026).
function notasGeoRefEvolucion(v, nivel, codigo, periodos) {
  const notas = [];
  for (const serie of v.seriesColor) {
    for (const [ref, tramos] of Object.entries(tramosGeoRef(m.indicadores[serie], nivel, codigo, periodos))) {
      if (!t.existe(`vocabulario.geo_ref.${ref}`)) continue;
      const cuando = tramos.map(([desde, hasta]) => (desde === hasta ? t.periodo(desde)
        : t('interfaz.ficha.geo_ref_tramo', { desde: t.periodo(desde), hasta: t.periodo(hasta) }))).join(', ');
      notas.push(t('interfaz.ficha.geo_ref_evolucion', { nota: t(`vocabulario.geo_ref.${ref}`), periodos: cuando }));
    }
  }
  return [...new Set(notas)];
}

// Aviso de error sobre el mapa, con un botón: los datos de una vista que no llegan («Reintentar») o
// un recorrido que no se puede abrir («Cerrar»). Va sobre el mapa y no en la ficha, que en una
// pantalla estrecha queda debajo. `nuevo`: { tipo, clave, boton, accion }, o null para quitarlo.
function avisar(nuevo) {
  aviso = nuevo;
  pintarAviso();
}

function pintarAviso() {
  if (!el.error) return;
  el.error.hidden = !aviso;
  if (!aviso || !t) return;
  el.errorTexto.textContent = t(aviso.clave);
  el.errorBoton.textContent = t(aviso.boton);
}

// Tarea 51: indicador de carga sobre el mapa. Al entrar se ve hasta que el mapa queda pintado; después,
// solo si los datos de una vista nueva tardan más de un cuarto de segundo.
function mostrarCarga(si) {
  if (!el.cargando || cargaInicial) return;
  clearTimeout(esperaCarga);
  if (si) esperaCarga = setTimeout(() => { el.cargando.hidden = false; }, 250);
  else el.cargando.hidden = true;
}

async function actualizar() {
  // Antes de que el mapa esté listo (un sueldo escrito mientras carga) no hay con qué pintar: lo
  // escrito queda en el estado y lo recoge el primer repintado, al acabar de arrancar.
  if (!mapa) return;
  const yo = ++turno;
  if (estado.superficie === SUPERFICIE_TIPICA || tipica) {
    await prepararTipica(vista().referencia);   // la superficie típica del territorio que manda, antes del cálculo
    if (yo !== turno) return;
  }
  const v = vista();
  pintarBarra(v);
  mapa.ponerNivelMinimo(nivelMinimoDe(v));   // F5: sin sección, los municipios a toda escala
  mapa.ponerCorteComunidades(corteComunidadesLlega(v.modo, v.perfiles?.[estado.ficha]));   // ficha de ingreso provincial: sin comunidades
  const etiqueta = etiquetaVista(v);         // F5: dato privado de oferta, también sobre el mapa
  el.privado.hidden = !etiqueta;
  el.privado.textContent = etiqueta ?? '';
  mostrarCarga(true);
  let volcado = false;
  try {
    if (!secciones && necesitaSecciones(v)) {
      await prepararSecciones();   // tarea 62
      if (yo !== turno) return;
    }
    volcado = await cargarColumnas(v.series, v.referencia, yo);
  } catch (error) {
    // Un fichero que no llega: el mapa y la ficha siguen con la vista anterior, y se dice sobre el mapa
    console.error(error);
    if (yo === turno) {
      mostrarCarga(false);
      avisar({ tipo: 'vista', clave: 'interfaz.error_vista', boton: 'interfaz.reintentar', accion: actualizar });
    }
    return;
  }
  if (!volcado || yo !== turno) return;
  mostrarCarga(false);
  if (aviso?.tipo === 'vista') avisar(null);

  // Escala relativa al municipio (decisión del autor, 11-nov-2026): solo las secciones, con los
  // septiles de su municipio; las de fuera, sin color (placa) y con el contorno de tinta
  const relativa = escalaRelativa(v);
  for (const { capa, id, nivel } of mapa.rellenos) {
    const propia = relativa?.activa && capa === 'secciones' ? relativa : null;
    const pintura = (paleta, fueraColor) => {
      const color = v.modo === 'necesario'
        ? colorNecesario(v.mapa, v.supuestos, paleta, nivel, propia?.cortes, id)   // tarea 51: el juego de cortes de cada escala
        : v.residual?.activa ? colorResidual(v.calculo, id, paleta, nivel, v.residual.datos?.valor)   // tarea 65
          : colorLlega(v.calculo, id, paleta, nivel);
      return propia ? soloEnMunicipio(color, { municipio: propia.municipio, idSeccion: id, fueraColor }) : color;
    };
    const ocultos = capa === 'secciones' ? secretos(v.seriesColor).filter((c) => !propia || c.startsWith(propia.municipio)) : secretosNivel(nivel, v.seriesColor);
    // Contorno: tinta fija, sin depender del estado (1-dic-2026: ninguna línea blanca; el de cada tramo
    // daba placa sobre los oscuros), así que poner los valores ya no recalcula la capa del contorno.
    mapa.colorear(capa, pintura(colores, colorPlaca), contornos.fuera, ocultos);
  }
  avisarMapa(v);

  const leyenda = {
    modo: v.modo, mapaId: idTextos(estado.mapa), mapaDef: v.mapa, superficie: v.supuestos.superficie_m2, umbral: v.umbral,
    nivel: mapa.nivelVisible(),   // tarea 51: la regla, con el juego de la escala que se ve
    grupo: v.modo === 'necesario' ? grupoDe(v.mapa) : null, etiqueta,   // F5
    periodo: v.fuera ? v.fuera.anio : columnas[v.seriesColor[0]]?.periodo ?? v.periodo, tipologia: v.tipologia,
    conSupuestos: usaSupuestos(v.mapa), fuera: v.fuera ? textoFuera(v.fuera) : null,
    supuestos: v.supuestos,   // tarea 40: con el mínimo al lado, el texto de los supuestos lo dice
    relativa, alCambiarEscala, tipica: textoTipica(v),   // decisiones del autor del 11-nov-2026
    periodoTexto: v.modo === 'necesario' && !v.fuera ? periodoFoto(t, m.indicadores[v.seriesColor[0]], 'interfaz.leyenda.periodo_foto') : null,
    // La causa del gris y la línea de cobertura (contrato de datos-ine, 29-nov-2026; sin ellas, como antes)
    sinDato: v.fuera ? null : causaSinDato(t, idCausa(v)),
    origenCobertura: v.fuera ? null : { def: m.indicadores[v.seriesColor[0]], periodo: columnas[v.seriesColor[0]]?.periodo ?? v.periodo },
  };
  leyenda.cobertura = coberturaLeyenda(leyenda.origenCobertura, leyenda.nivel);
  causaActual = { series: v.seriesColor, texto: leyenda.sinDato };
  let resumen = null;
  let detalle = null;
  if (v.modo === 'necesario') {
    // La provincia de las fichas provinciales: la de la sección o la del municipio o provincia elegidos
    const terr = leerTerritorio(estado.territorio);
    const enProvincia = estado.seccion ?? (terr && terr.nivel !== 'ccaa' ? terr.codigo : undefined);
    const renta = perfiles.llave?.ingreso.serie;
    const cuartiles = renta ? cuartilesSc(m, renta, periodoPara(m.indicadores[renta], v.referencia)) : null;
    if (v.enSueldo) Object.assign(leyenda, marcasRegla({ perfiles: v.perfiles, seccion: enProvincia, rentaHogar: columnas[renta]?.valores, cuartiles }));
  } else {
    const { vivienda, ingreso } = textosLlega(v);
    // Otros gastos de vivienda (12-nov-2026): el subtítulo y una línea de la leyenda lo dicen, con la cifra
    const conGastos = Boolean(v.gastos);
    leyenda.limites = limitesLlega(estado.ficha);   // con la llave, cinco tramos (segunda tanda, 29-nov-2026)
    leyenda.vivienda = t(conGastos ? 'interfaz.leyenda.llega_sub_gastos' : 'interfaz.leyenda.llega_sub', { vivienda, ingreso });
    leyenda.otros = conGastos ? t('interfaz.leyenda.llega_gastos', { otros: textoOtrosGastos(t, v.supuestos) }) : null;
    // Decisión del autor (12-nov-2026): el resultado dice qué y cuánto («El alquiler de 50 m² no pasa
    // del 30 % de tus ingresos en el 48 % de las secciones con dato»); la misma frase en la portada
    if (v.residual?.activa) {
      // Tarea 65: con «Lo que queda», los tramos, la línea y el resultado son los de la regla residual
      const d = v.residual.datos;
      leyenda.residual = {
        texto: d && !d.sin ? t('interfaz.residual.leyenda', { linea: textoLinea(d, { conCifra: true }) })
          : textoLinea(d) ?? t('interfaz.residual.sin_linea_corto'),
      };
      resumen = resumenConResidual(v, vivienda);
    } else {
      const r = resumenLlega(v.calculo, secciones ?? [], valorEn, v.umbral);
      const clave = `interfaz.sueldo.${estado.ficha === 'peon' ? 'resumen_peon' : 'resumen_ficha'}${conGastos ? '_gastos' : ''}`;
      // Tarea 40: al lado, la misma proporción con el alquiler mensual mediano real de cada sección
      const real = r.con ? resumenLlegaReal(v.calculo, secciones ?? [], valorEn, v.umbral) : null;
      const cifras = (x) => ({ pct: t.porcentaje(x.proporcion), caben: t.numero(x.caben), total: t.numero(x.con) });
      if (desdePortada && real && estado.ficha === 'peon' && !conGastos) {
        // Desde la portada: primero la cifra que dio ella (el alquiler real) y después la de la superficie
        resumen = `${t('interfaz.sueldo.resumen_real_primero', { umbral: t.porcentaje(v.umbral), ...cifras(real) })} ${
          t('interfaz.sueldo.resumen_minimo_despues', { vivienda, ...cifras(r) })}`;
      } else {
        resumen = !r.con ? t('interfaz.sueldo.sin_datos') : t(clave, {
          vivienda, umbral: t.porcentaje(v.umbral), ...cifras(r), ficha: t(`fichas.${estado.ficha}`),
        });
        if (real) resumen += ` ${t('interfaz.sueldo.resumen_real', { vivienda, ...cifras(real) })}`;
      }
      // Tarea 65 (decisiones del 17-nov-2026): «Lo que queda» con la llave va con la proporción y lo dice
      if (v.residual?.enLlave) leyenda.avisoRegla = textoReglaLlave(v);
    }
    // Tarea 44: qué estadístico usa la ficha y de quién, en una línea
    const metodo = t.existe(`fichas_metodo.${estado.ficha}`) ? t(`fichas_metodo.${estado.ficha}`) : null;
    detalle = [metodo, t('interfaz.sueldo.detalle', { vivienda, ingreso, umbral: t.porcentaje(v.umbral) }), avisoAnios(v),
      estado.ficha === 'transistor' ? t('interfaz.sueldo.nota_transistor') : null]
      .filter(Boolean).join(' ');
  }
  pintarLeyenda(el.leyenda, t, leyenda);
  ultimaLeyenda = leyenda;
  panel.pintar({
    t, estado, sueldo, perfiles, modo: v.modo, superficie: v.superficie, umbral: v.umbral, resumen, detalle,
    sinEfecto: v.modo === 'necesario' && !usaSueldo(v.mapa),
    soloMinimo: v.modo === 'necesario' && Boolean(v.mapa.minimo),   // tarea 40: la superficie solo cambia el mínimo
    tipica: textoTipica(v),
    gastos: { activo: Boolean(v.gastos), disponible: Boolean(otrosGastos), nota: notaGastos(v) },
    residual: { regla: reglaDe(estado), linea: lineaDe(estado), disponible: Boolean(lineasResidual), nota: notaLinea(v),   // tarea 65
      soloLinea: v.modo === 'necesario' && Boolean(v.residual) },   // remates: en el sueldo necesario, solo «Línea»
  });
  pintarFicha(v);
  ajustarFragmento();   // en «Tu sueldo» sin claves del sueldo, #tu-sueldo (modos.js)
  guardarEstado(estado);
}

// --- Ficha, evolución y comparador ---------------------------------------------------------

// Series de una sección para la ficha: las de su municipio (fichas/<municipio>.json) y, si falta
// alguna de las que dan color (la vivienda unifamiliar no va en esos ficheros), la misma serie
// sacada de los ficheros de cada periodo.
async function seriesDeSeccion(codigo, v) {
  const series = { ...(await cargarSeries(m, codigo)) };
  await Promise.all(v.seriesColor.filter((s) => !series[s] && m.indicadores[s]).map(async (serie) => {
    const periodos = periodosDe(m.indicadores[serie]);
    const valores = await Promise.all(periodos.map((p) => valorDe(m, serie, 'sc', codigo, p)));
    series[serie] = {
      anios: periodos,
      valores: valores.map((x) => x?.valor ?? null),
      estados: Uint8Array.from(valores, (x) => x?.estado ?? indiceEstado('ausente')),
    };
  }));
  return series;
}

// Estado de la cifra de la ficha: en el modo «necesario», el peor de las series que dan color; en
// «¿te llega?», el del alquiler, o «ausente» si falta el ingreso de la ficha (pregunta 15 ampliada).
function estadoCifra(v, codigo, x, estadoDe) {
  if (v.modo !== 'llega') return Math.max(...v.seriesColor.map(estadoDe));
  return estadoLlega(estadoDe(v.seriesColor[0]), v.calculo.ingreso(codigo, x), indiceEstado('ausente'));
}

function pintarFicha(v = vista()) {
  const yo = ++turnoFicha;
  const terr = leerTerritorio(estado.territorio);
  // F5: en un mapa sin sección, la sección elegida se ve en la ficha de su municipio (o de su
  // provincia, en los mapas sin municipio: tarea 46); y, generalizado con `nivel_minimo` (decisión
  // del autor, 11-nov-2026), también un municipio elegido en un mapa sin municipio, con el
  // territorio de la ficha resaltado en el mapa.
  const nivelFicha = nivelMinimoDe(v);
  const porTerritorio = Boolean(estado.seccion) && nivelFicha !== 'sc';
  if ((!estado.seccion && terr) || porTerritorio) {
    const propio = territorioEnNivel(porTerritorio ? { nivel: 'sc', codigo: estado.seccion } : terr, nivelFicha, territorios);
    mapa.seleccionarTerritorio(propio);
    pintarFichaTerritorio(v, propio, yo)
      .catch((error) => console.error(error));
    return;
  }
  if (estado.seccion) mapa.seleccionarTerritorio(null);
  if (!estado.seccion) {
    if (sinSeccion) return fichaSinSeccion(el.ficha, { t, ...sinSeccion, territorios, alCerrar: cerrarFicha(() => elegirSeccion(null)) });
    return fichaVacia(el.ficha, { t, comparar: NIVELES_COMPARAR_VACIA.includes(estado.comparar) ? estado.comparar : null });
  }
  const codigo = estado.seccion;
  const i = indice?.get(codigo);
  const x = (serie) => valorEn(serie, i);
  const estadoDe = (serie) => (i === undefined ? indiceEstado('ausente') : columnas[serie]?.estados[i] ?? indiceEstado('ausente'));
  // Fiabilidad de la mediana del alquiler que da color (sin serie de fiabilidad o fuera de la serie, nada)
  const fia = v.fiabilidad && !v.fuera ? v.fiabilidad : null;
  const margen = fia?.margen ? x(fia.margen) : null;
  const fiabilidad = fia?.contratos
    ? fiabilidadFicha({ contratos: x(fia.contratos), margen, estado: m.codificacion.estados[estadoDe(v.seriesColor[0])], umbral: umbralPocos(m) })
    : null;
  let valor = null;
  let intervalo = null;
  let enLimite = false;
  let minimo = null;
  let conLinea = null;   // tarea 65 (remates): el sueldo necesario con la línea
  const supuestos = supuestosDe(v, codigo, 'sc');   // con otros gastos de vivienda, los de su comunidad
  if (v.modo === 'necesario') {
    const base = x(v.mapa.base);
    valor = base === null ? null : formulaDe(v.mapa).calcular(base, supuestos);
    // El intervalo, en los mapas que son el alquiler en alguna unidad (no en el esfuerzo, con la renta)
    // El margen solo toca el alquiler, no los otros gastos de vivienda (fijoDe())
    if (tieneTipologia(m, v.mapa.base)) intervalo = intervaloMargen(valor, margen, fijoDe(v.mapa, supuestos));
    // Tarea 40: al lado, el mínimo teórico con la superficie elegida (fuera de la serie, nada)
    if (!v.fuera) minimo = minimoDe(v.mapa, x, supuestos, serieTipo);
    conLinea = sueldoLineaDe(v, base, supuestos);   // tarea 65 (remates)
  } else {
    ({ valor, enLimite } = valorLlega(v, v.calculo.calcular(codigo, x), margen));   // tarea 65: con la línea residual
  }
  const estadoSeccion = estadoCifra(v, codigo, x, estadoDe);
  const { huecoContexto, huecoSerie, huecoComparador, huecoResidentes } = fichaSeccion(el.ficha, {
    t, codigo, territorios, modo: v.modo, mapaId: idTextos(estado.mapa), mapaDef: v.mapa, ficha: estado.ficha,
    supuestos, anio: v.fuera ? v.fuera.anio : columnas[v.seriesColor[0]]?.periodo ?? v.periodo,
    tipologia: v.tipologia, valor, estado: estadoSeccion, estados: m.codificacion.estados, ejemplo: m.ejemplo,
    aviso: [v.fuera && textoFuera(v.fuera), avisoAnios(v)].filter(Boolean).join(' ') || null, alCerrar: cerrarFicha(() => elegirSeccion(null)),
    fiabilidad, intervalo, enLimite, sueldo, minimo, conLinea,
    notas: [...notaCausa(v, estadoSeccion, fiabilidad), ...notaGeoRef(v, 'sc', codigo), ...notaPercentil(v, valor, columnas[v.seriesColor[0]]?.periodo ?? v.periodo, 'sc', codigo), ...notaGastosFicha(v, supuestos), ...notaAlLado(v, x)],
  });
  if (valor === null && !v.fuera) {
    contextoSinMediana(v, codigo, x)
      .then((filas) => { if (yo === turnoFicha) fichaContexto(huecoContexto, { t, filas }); })
      .catch((error) => console.error(error));
  }
  const series = seriesDeSeccion(codigo, v).catch((error) => { console.error(error); return null; });
  series.then((s) => { if (yo === turnoFicha && s) pintarEvolucion(huecoSerie, s, v, codigo); });
  series.then((s) => pintarComparadorFicha(huecoComparador, s, v, codigo, yo)).catch((error) => console.error(error));
  series.then((s) => { if (yo === turnoFicha && s) pintarResidentes(huecoResidentes, v, 'sc', codigo, s); })
    .catch((error) => console.error(error));
}

// Tarea 41 (decisión 10): el indicador 14, fuera del selector del mapa, en la ficha de la sección (de
// sus series, fichas/<municipio>.json) y del municipio (del fichero del periodo), en el periodo de
// referencia de la vista y con su aviso de lectura. No va en «¿te llega?» con la llave, que ya da
// ese mismo cociente como cifra principal (con el aviso).
const SERIE_RESIDENTES = 'esfuerzo_residentes';
async function pintarResidentes(hueco, v, nivel, codigo, series = null) {
  const def = m.indicadores[SERIE_RESIDENTES];
  if (!hueco || !def || !nivelesDe(SERIE_RESIDENTES).includes(nivel) || (v.modo === 'llega' && estado.ficha === 'llave')) return;
  const periodo = periodoPara(def, v.referencia);
  if (periodo === null) return;
  let lectura = null;
  const s = series?.[SERIE_RESIDENTES];
  if (s) {
    const k = s.anios.findIndex((p) => String(p) === String(periodo));
    lectura = k < 0 ? null : { valor: s.valores[k], estado: s.estados[k] };
  } else lectura = await valorDe(m, SERIE_RESIDENTES, nivel, codigo, periodo);
  if (!hueco.isConnected) return;
  fichaResidentes(hueco, { t, valor: lectura?.valor ?? null, estado: lectura?.estado, estados: m.codificacion.estados, anio: periodo });
}

// Contexto de una sección sin mediana del alquiler de su tipología (pregunta 12 ampliada): la
// mediana de la otra tipología en la sección y la de la misma tipología en su municipio, en la
// unidad del mapa. Rotulado como contexto, nunca se pinta en el mapa (regla 1). Solo en los mapas
// del alquiler (los que tienen tipología) y en «¿te llega?».
async function contextoSinMediana(v, codigo, x) {
  const base = v.seriesColor[0];
  if (!tieneTipologia(m, base)) return [];
  const periodo = columnas[base]?.periodo ?? v.periodo;
  if (periodo === null || periodo === undefined) return [];
  const tipologia = v.tipologia ?? 'VC';
  const otra = tipologia === 'VU' ? 'VC' : 'VU';
  const serieOtra = serieDeTipologia(m, base, otra);
  const municipio = codigo.slice(0, 5);
  const [enSeccion, enMunicipio] = await Promise.all([
    serieOtra !== base ? valorDe(m, serieOtra, 'sc', codigo, periodo) : null,
    valorDe(m, base, 'municipio', municipio, periodo),
  ]);
  // Cifra en la unidad del mapa: el sueldo necesario o el alquiler, o la proporción del ingreso
  const enUnidad = (alquiler) => {
    if (alquiler === null || alquiler === undefined) return null;
    if (v.modo === 'necesario') {
      const d = v.mapa.decimales ?? 0;
      return `${t.numero(formulaDe(v.mapa).calcular(alquiler, supuestosDe(v, codigo, 'sc')), d)} ${t(`indicadores.${estado.mapa}.unidad`)}`;
    }
    const r = v.calculo.calcular(codigo, (s) => (s === base ? alquiler : x(s)));
    return r ? `${t.porcentaje(r.ratio)} ${t(Number.isFinite(r.otros) ? 'interfaz.ficha.del_ingreso_gastos' : 'interfaz.ficha.del_ingreso')}` : null;
  };
  const filas = [];
  const cifraSeccion = enUnidad(enSeccion?.valor);
  if (cifraSeccion) filas.push({ texto: t('interfaz.ficha.contexto_tipologia', { tipologia: t(`vocabulario.tipologia.${otra}`) }), cifra: cifraSeccion });
  const cifraMunicipio = enUnidad(enMunicipio?.valor);
  if (cifraMunicipio) {
    filas.push({
      texto: t('interfaz.ficha.contexto_municipio', {
        tipologia: t(`vocabulario.tipologia.${tipologia}`),
        municipio: ordenNatural(territorios.municipio?.[municipio] ?? municipio),
      }),
      cifra: cifraMunicipio,
    });
  }
  return filas;
}

// `nivel`: el del territorio ('sc' en la ficha de sección); en una comunidad, las fichas con ingreso
// por provincia quedan sin dato (calculoLlega).
function pintarEvolucion(hueco, series, v, codigo, nivel = 'sc') {
  const base = v.seriesColor[0];
  const periodos = series[base]?.anios;
  // Con un solo periodo (la foto del Notariado) no hay evolución que enseñar, ni euros que elegir (23-nov-2026)
  if (!periodos || periodos.length < 2) return;
  // Valor de cada serie en un periodo (si la serie no lo tiene, sin dato).
  const en = (serie, p) => {
    const s = series[serie];
    const k = s ? s.anios.findIndex((q) => String(q) === String(p)) : -1;
    return k < 0 ? { valor: null, estado: indiceEstado('ausente') } : { valor: s.valores[k], estado: s.estados[k] };
  };
  // En «¿te llega?», cada año con el ingreso de la ficha de ese año si lo tiene (la tartera, la
  // mochila y el transistor; regla 4); si no («Tu ficha»), con el de hoy.
  const ficha = estado.ficha;
  const conSerie = (p) => Boolean(perfiles[ficha]?.anios?.[String(p)]);
  const calculoNivel = nivel === 'sc' || !v.calculo
    ? v.calculo
    : calculoLlega({ ficha, perfiles: v.perfiles, sueldo, superficie: v.superficie, serie: serieTipo, nivel, gastos: v.gastos });
  const calculoDe = (p) => (ficha !== 'llave' && conSerie(p)
    ? calculoLlega({ ficha, perfiles: perfilesDelAnio(perfiles, p), sueldo, superficie: v.superficie, serie: serieTipo, nivel, gastos: v.gastos && gastosEnAnio(p) })
    : v.gastos ? calculoLlega({ ficha, perfiles: v.perfiles, sueldo, superficie: v.superficie, serie: serieTipo, nivel, gastos: gastosEnAnio(p) }) : calculoNivel);
  const filas = periodos.map((p) => {
    const estadoPeor = v.modo !== 'llega'
      ? Math.max(...v.seriesColor.map((s) => en(s, p).estado))
      : estadoLlega(en(base, p).estado, calculoDe(p).ingreso(codigo, (serie) => en(serie, p).valor), indiceEstado('ausente'));
    let texto = '—';
    let resto = null;
    let cifra = null;   // la cifra sin formato, para el gráfico y las variaciones (tareas 43 y 45)
    let linea = null;   // tarea 65 (remates): la línea de ingreso residual del año, al lado de lo que queda
    let fijo = 0;       // la parte de la cifra que no es el alquiler (otros gastos): la banda no la toca, como la ficha
    if (v.modo === 'necesario') {
      const b = en(base, p).valor;
      const cat = v.mapa.categorias;   // F5: en los mapas de categorías, su texto
      if (b !== null && !cat) {
        const s = supuestosDe(v, codigo, nivel, p);   // otros gastos: los del año
        cifra = formulaDe(v.mapa).calcular(b, s);
        fijo = fijoDe(v.mapa, s);
      }
      if (b !== null) texto = cat ? t(`vocabulario.${cat.vocabulario}.${b}`) : t.numero(cifra, v.mapa.decimales ?? 0);
    } else {
      const r = calculoDe(p).calcular(codigo, (serie) => en(serie, p).valor);
      if (r) { texto = t.porcentaje(r.ratio); cifra = r.ratio; fijo = fijoLlega(r); }
      resto = textoResto(t, eurosQueQuedan(r), { corto: true })?.texto ?? null;   // tarea 34
      linea = celdaLinea(t, lineaEvolucion(v, p));
    }
    return { periodo: p, texto, estado: estadoPeor, resto, cifra, linea, fijo };
  });
  let nota = null;
  if (v.modo === 'llega' && ficha !== 'llave') {
    nota = periodos.every(conSerie) ? t('interfaz.ficha.ingreso_anio') : t('interfaz.ficha.ingreso_fijo');
    const notaL = notaLineaEvolucion(v, periodos);   // tarea 65 (remates)
    if (notaL) nota = `${nota} ${notaL}`;
  }
  const datosSerie = {
    t, filas, estados: m.codificacion.estados, periodo: columnas[base]?.periodo,
    titulo: v.modo === 'necesario' ? t('interfaz.ficha.evolucion') : t('interfaz.ficha.evolucion_llega'),
    nota,
    notas: notasGeoRefEvolucion(v, nivel, codigo, periodos),   // periodos de otro término (29-nov-2026)
  };
  fichaSeries(hueco, datosSerie);
  // Tareas 43 y 45: cuando llegan los contratos y el margen de cada año y el IPC, el gráfico con la
  // banda, las variaciones con la regla de los contratos y el aviso de euros corrientes.
  completarEvolucion(hueco, datosSerie, v, codigo, nivel, periodos, series).catch((error) => console.error(error));
}

// Tarea 65 (remates): la línea de ingreso residual de un año de la evolución (lineaDelAnio(); la línea
// cambia por año, y antes de 2020 es la pensión no contributiva), con la línea y el hogar de la vista. En
// la llave (no se aplica) o sin el fichero de las líneas, null.
const lineaEvolucion = (v, p) => (lineasResidual && v.residual?.hogar
  ? lineaDelAnio(lineasResidual, v.residual.linea, p, v.residual.hogar) : null);

// Nota de la columna de la línea en la evolución: qué línea es, para qué hogar y, si sale algún año
// anterior al ingreso mínimo vital, que esos años llevan la pensión no contributiva; si sale 2020, que
// el IMV va desde el 1 de junio de ese año, con la misma cifra (decisiones del 17-nov-2026).
function notaLineaEvolucion(v, periodos) {
  const datos = periodos.map((p) => lineaEvolucion(v, p)).filter(Boolean);
  if (!datos.length) return null;
  const partes = [t(`interfaz.residual.evolucion_nota.${v.residual.linea}`, { hogar: t(`interfaz.residual.hogar.${v.residual.hogar}`) })];
  if (datos.some((d) => d.tipo === 'pnc')) partes.push(t('interfaz.residual.evolucion_pnc'));
  if (datos.some(esInicioImv)) partes.push(t('interfaz.residual.evolucion_2020'));
  return partes.join(' ');
}

// Contratos y margen de la mediana del alquiler de cada periodo en un territorio (tarea 43): de las
// series de la ficha si los traen (`series`: las de una sección, de fichas/; tarea 62) y, si no (la
// vivienda unifamiliar, los territorios, los datos de la v1.1.0), de los ficheros de cada periodo.
// { contratos, margen }, con un valor (o null) por periodo; null sin series de fiabilidad.
async function fiabilidadEnPeriodos(v, nivel, codigo, periodos, series = null) {
  const fia = v.fiabilidad;
  if (!fia || v.fuera) return null;
  const leer = async (serie) => {
    const def = m.indicadores[serie];
    if (!serie || !def || !nivelesDe(serie).includes(nivel)) return null;
    const propios = new Set(periodosDe(def).map(String));
    const deFicha = series?.[serie];
    if (deFicha) {
      return periodos.map((p) => {
        const k = propios.has(String(p)) ? deFicha.anios.findIndex((q) => String(q) === String(p)) : -1;
        return k >= 0 && deFicha.estados[k] === indiceEstado('dato') ? deFicha.valores[k] : null;
      });
    }
    return Promise.all(periodos.map(async (p) => {
      if (!propios.has(String(p))) return null;
      const x = await valorDe(m, serie, nivel, codigo, p);
      return x && x.estado === indiceEstado('dato') ? x.valor : null;
    }));
  };
  const [contratos, margen] = await Promise.all([leer(fia.contratos), leer(fia.margen)]);
  return contratos || margen ? { contratos, margen } : null;
}

// Euros de la evolución en las series en euros (decisión del autor, 12-nov-2026): «corrientes»
// (euros de cada año, como el mapa, la leyenda y las historias; con lo que abre) o «constantes»
// (euros del año base del IPC). Se recuerda mientras dura la página, no en la dirección: un enlace o
// el paso de una historia abren siempre en euros de cada año.
let eurosEvolucion = 'corrientes';

async function completarEvolucion(hueco, datosSerie, v, codigo, nivel, periodos, series = null) {
  const [fia, ipc] = await Promise.all([fiabilidadEnPeriodos(v, nivel, codigo, periodos, series), cargarIpc()]);
  if (!hueco.isConnected) return;   // la ficha ya es otra
  pintarGraficoEvolucion(hueco, datosSerie, v, periodos, fia, ipc);
}

// Gráfico, variaciones y notas de la evolución, con los euros elegidos (se vuelve a llamar al cambiarlos).
function pintarGraficoEvolucion(hueco, datosSerie, v, periodos, fia, ipc) {
  const { filas } = datosSerie;
  const corrientes = filas.map((f) => f.cifra ?? null);
  const umbral = umbralPocos(m);
  // La banda, donde la ficha da el intervalo: los mapas que son el alquiler en alguna unidad y «¿te
  // llega?» (no en el esfuerzo, con la renta)
  const conBanda = v.modo === 'llega' || tieneTipologia(m, v.seriesColor[0]);
  const mapaId = idTextos(estado.mapa);
  const unidad = v.modo === 'necesario' ? t(`indicadores.${mapaId}.unidad`) : '';
  const euros = v.modo === 'necesario' ? (enEuros(unidad) ? 'cifra' : null) : (filas.some((f) => f.resto) ? 'resto' : null);
  // Euros del año base: solo en las series en euros y con el IPC; la tabla, el gráfico y las
  // variaciones pasan a euros del año base, y los periodos sin media anual del IPC quedan sin cifra
  const base = euros === 'cifra' ? anioBaseIpc(ipc) : null;
  const constantes = base !== null && eurosEvolucion === 'constantes';
  const cifras = constantes ? deflactarSerie(periodos, corrientes, ipc, base) : corrientes;
  const fuera = constantes ? periodos.filter((p, i) => corrientes[i] !== null && cifras[i] === null) : [];
  // El margen solo toca el alquiler, como el intervalo de la ficha: los otros gastos (la parte fija de
  // cada fila), aparte y en las mismas unidades que la cifra (revisión independiente del 19-nov-2026)
  const fijosCorrientes = filas.map((f) => f.fijo ?? 0);
  const fijos = constantes ? deflactarSerie(periodos, fijosCorrientes, ipc, base) : fijosCorrientes;
  const banda = conBanda ? bandaMargen(cifras, fia?.margen ?? null, fijos) : [];
  const pocos = pocosContratos(cifras, fia?.contratos ?? null, umbral);
  // Variaciones de un año: solo en las series del alquiler (con contratos) y en el modo «necesario»
  const lista = v.modo === 'necesario' && fia?.contratos ? variaciones({ periodos, valores: cifras, contratos: fia.contratos, umbral }) : [];
  const textos = textosVariacion(t, lista);
  const conCifra = periodos.filter((p, i) => cifras[i] !== null);
  const formato = v.modo === 'necesario' ? (x) => t.numero(x, v.mapa.decimales ?? 0) : (x) => t.porcentaje(x);
  const selector = base === null ? null : selectorEuros(base, () => pintarGraficoEvolucion(hueco, datosSerie, v, periodos, fia, ipc));
  const grafico = graficoEvolucion({
    t, periodos, valores: cifras, banda, pocos, activo: datosSerie.periodo, formato,
    etiqueta: t('interfaz.ficha.evolucion_grafico', {
      titulo: v.modo === 'necesario' ? t(`indicadores.${mapaId}.nombre`) : datosSerie.titulo,
      desde: t.periodo(periodos[0]), hasta: t.periodo(periodos.at(-1)),
    }),
  });
  fichaSeries(hueco, {
    ...datosSerie,
    filas: filas.map((f, i) => ({ ...f, variacion: textos[i] || null,
      ...(constantes ? { texto: cifras[i] === null ? (corrientes[i] === null ? f.texto : '—') : formato(cifras[i]) } : {}) })),
    grafico,
    selector,
    cabeceras: { periodo: t('interfaz.ficha.cabecera_periodo'),
      cifra: constantes ? t('interfaz.ficha.euros_cabecera_constantes', { unidad, anio: base }) : unidad,
      variacion: t('interfaz.ficha.cabecera_variacion') },
    notas: [...notasEvolucion(t, {
      banda: Boolean(grafico) && banda.some(Boolean), pocos: Boolean(grafico) && pocos.some(Boolean), umbral, lista, euros,
      ipc: euros && conCifra.length > 1 ? variacionIpc(ipc, conCifra[0], conCifra.at(-1)) : null,
      unidad: constantes ? 'constantes' : 'corrientes', base, fuera,
    }), ...(datosSerie.notas ?? [])],
  });
}

// Selector «Euros de {año base} · Euros de cada año» de la evolución: dos botones con el elegido
// marcado; al cambiar, se recuerda en la página y se vuelve a pintar la evolución.
function selectorEuros(base, repintar) {
  const grupo = document.createElement('div');
  grupo.className = 'evo-euros';
  grupo.setAttribute('role', 'group');
  grupo.setAttribute('aria-label', t('interfaz.ficha.euros_grupo'));
  for (const [valor, texto] of [['constantes', t('interfaz.ficha.euros_boton_constantes', { anio: base })],
    ['corrientes', t('interfaz.ficha.euros_boton_corrientes')]]) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.textContent = texto;
    boton.setAttribute('aria-pressed', String(eurosEvolucion === valor));
    boton.addEventListener('click', () => {
      if (eurosEvolucion === valor) return;
      eurosEvolucion = valor;
      repintar();
      // El selector se ha vuelto a crear: el foco, al botón elegido del nuevo
      if (!grupo.isConnected) document.querySelector('.evo-euros [aria-pressed="true"]')?.focus();
    });
    grupo.append(boton);
  }
  return grupo;
}

async function pintarComparadorFicha(hueco, seriesA, v, codigo, yo) {
  const municipio = codigo.slice(0, 5);
  const provincia = codigo.slice(0, 2);
  const ccaa = territorios.ccaa_de_provincia?.[provincia];
  // Solo los niveles que tiene alguna serie del manifiesto.
  const hay = (nivel) => Object.values(m.indicadores).some((d) => d.niveles?.includes(nivel));
  const opciones = [
    hay('distrito') && { valor: 'distrito', texto: t('interfaz.comparador.su_distrito', { nombre: distritoConNombre(codigo, territorios) }) },
    hay('municipio') && { valor: 'municipio', texto: t('interfaz.comparador.su_municipio', { nombre: nombreTerritorio(t, 'municipio', municipio, territorios) }) },
    hay('provincia') && { valor: 'provincia', texto: t('interfaz.comparador.su_provincia', { nombre: nombreTerritorio(t, 'provincia', provincia, territorios) }) },
    hay('ccaa') && ccaa && { valor: 'ccaa', texto: t('interfaz.comparador.su_ccaa', { nombre: nombreTerritorio(t, 'ccaa', ccaa, territorios) }) },
    hay('nacional') && { valor: 'nacional', texto: t('vocabulario.nivel.nacional') },
    { valor: 'seccion', texto: esSeccion(estado.comparar) ? t('interfaz.ficha.seccion', { codigo: estado.comparar }) : t('interfaz.comparador.otra_seccion') },
  ].filter(Boolean);
  const eleccion = eligiendoComparada || esSeccion(estado.comparar) ? 'seccion' : estado.comparar ?? '';
  const comparado = estado.comparar && !eligiendoComparada ? codigoComparado(codigo, estado.comparar, territorios) : null;
  const filas = comparado
    ? await filasComparador({ m, seccion: codigo, comparado, anio: v.referencia, supuestos: supuestosComparador(v), seriesA, serieDe: serieTipo })
    : null;
  if (yo !== turnoFicha) return;
  pintarComparador(hueco, {
    t, eleccion, opciones, filas, eligiendo: eligiendoComparada, supuestos: v.supuestos, estados: m.codificacion.estados,
    nombreA: t('interfaz.comparador.esta_seccion'),
    nombreB: comparado ? nombreTerritorio(t, comparado.nivel, comparado.codigo, territorios) : '',
    alElegir: (valor) => {
      eligiendoComparada = valor === 'seccion';
      estado.comparar = valor && valor !== 'seccion' ? valor : undefined;
      mapa.comparar(null);
      pintarFicha();
      guardarEstado(estado);
    },
    alCancelar: () => {
      eligiendoComparada = false;
      pintarFicha();
    },
  });
}

// --- Ficha de territorio (tarea 26) ---------------------------------------------------------

// Niveles con que comparar que se pueden dejar elegidos sin sección (la casilla «Mudanza» de la
// portada abre el mapa con ?comparar=municipio: se aplica a la sección que se pulse).
const NIVELES_COMPARAR_VACIA = ['distrito', 'municipio', 'provincia', 'ccaa', 'nacional'];

// Valores de unas series en un territorio y su periodo: { serie: { valor, estado } | null }.
async function lecturasTerritorio(series, nivel, codigo, referencia) {
  const pares = await Promise.all(series.map(async (serie) => {
    const periodo = periodoPara(m.indicadores[serie], referencia);
    return [serie, periodo === null ? null : await valorDe(m, serie, nivel, codigo, periodo)];
  }));
  return Object.fromEntries(pares);
}

// Series de un territorio en todos sus periodos, para la evolución (como las de una sección).
async function seriesDeTerritorio(nivel, codigo, v) {
  const series = {};
  await Promise.all(v.seriesColor.filter((s) => m.indicadores[s] && nivelesDe(s).includes(nivel)).map(async (serie) => {
    const periodos = periodosDe(m.indicadores[serie]);
    const valores = await Promise.all(periodos.map((p) => valorDe(m, serie, nivel, codigo, p)));
    series[serie] = {
      anios: periodos,
      valores: valores.map((x) => x?.valor ?? null),
      estados: Uint8Array.from(valores, (x) => x?.estado ?? indiceEstado('ausente')),
    };
  }));
  return series;
}

// Otros gastos de vivienda en la ficha de «¿te llega?» (12-nov-2026): cuáles y cuántos, en una nota (en
// el sueldo necesario lo dicen los supuestos de la cifra). Sin el selector, nada.
function notaGastosFicha(v, supuestos) {
  if (v.modo !== 'llega' || !v.gastos) return [];
  return [t('interfaz.sueldo.gastos_ficha', { otros: textoOtrosGastos(t, supuestos) })];
}

// --- Línea de ingreso residual (tarea 65; residual.js) ---------------------------------------------
// Nombre de la línea, con o sin la cifra (textoLineaResidual() de ficha.js).
const textoLinea = (datos, opciones) => textoLineaResidual(t, datos, opciones);

// Resultado de «Tu sueldo» con la regla residual: en cuántas secciones lo que queda tras pagar la
// vivienda no baja de la línea, y lo mismo con el alquiler mensual mediano real (tarea 40).
function resumenConResidual(v, vivienda) {
  const datos = v.residual.datos;
  if (!datos || datos.sin) return textoLinea(datos) ?? t('interfaz.residual.sin_linea_corto');
  const r = resumenResidual(v.calculo, secciones ?? [], valorEn, datos.valor);
  if (!r.con) return t('interfaz.sueldo.sin_datos');
  const linea = textoLinea(datos, { conCifra: true });
  let texto = t(`interfaz.residual.resumen${v.gastos ? '_gastos' : ''}`, {
    vivienda, linea, pct: t.porcentaje(r.proporcion), encima: t.numero(r.encima), total: t.numero(r.con),
  });
  const real = resumenResidual(v.calculo, secciones ?? [], valorEn, datos.valor, { real: true });
  if (real) texto += ` ${t('interfaz.residual.resumen_real', { vivienda, pct: t.porcentaje(real.proporcion), encima: t.numero(real.encima), total: t.numero(real.con) })}`;
  return texto;
}

// Texto bajo el selector «Línea» de «Tu sueldo»: la línea de la vista con su cifra y de dónde sale; en la
// llave, por qué no aplica; fuera de «¿te llega?» y del sueldo necesario (remates de la tarea 65), nada.
function notaLinea(v) {
  if (v.modo !== 'llega' && !v.residual) return null;
  if (!lineasResidual) return t('interfaz.residual.sin_fichero');
  const datos = v.residual?.datos;
  if (!datos) return v.residual?.enLlave ? textoReglaLlave(v) : null;   // la llave: va con la proporción (17-nov-2026)
  const partes = [datos.sin ? textoLinea(datos) : t('interfaz.residual.nota_linea', { linea: textoLinea(datos, { conCifra: true }) })];
  if (!datos.sin) partes.push(t(`interfaz.residual.nota.${datos.tipo}`, { ola: datos.ola ?? '', anio: datos.anio }));
  return partes.join(' ');
}

// El comparador pone dos territorios, quizá de comunidades distintas: con los otros gastos de vivienda
// encendidos, cada columna suma los de su comunidad en el año de la fila y el texto da las dos cifras
// (decisión del autor, 12-nov-2026; supuestosDeColumnas() de comparador.js).
const supuestosComparador = (v) => (codigo, nivel, periodo) => supuestosDe(v, codigo, nivel, periodo);

// Indicador 32 (decisiones del autor, 1-dic-2026): series de las cifras que el mapa da al lado de la suya
// (`al_lado` del manifiesto: {renovar, mudarse}; desde el 12-dic-2026, {precio, ipc} en los indicadores 41
// a 43), las que existen en el manifiesto; en «¿te llega?», ninguna.
const seriesAlLado = (def, modo) => (modo === 'necesario' && def?.al_lado ? Object.values(def.al_lado).filter((s) => m.indicadores[s]) : []);

// Nota de la ficha con las cifras de al lado, con el texto interfaz.ficha.<papeles unidos por «_»> y los
// decimales de cada serie (desde el 16-dic-2026; antes, los del mapa, que son los mismos salvo en el número
// de viviendas de 45 a 47): «Con el contrato de 2021 renovado, 820 € al mes; con uno nuevo para una vivienda
// parecida, 914 € al mes» (renovar_mudarse); «Subida en cinco años: precio, 41,6 %; IPC, 20,4 %»
// (precio_ipc). Sin todas las cifras, la de las que hay solo si tienen texto propio (17-dic-2026: el
// parque municipal, 55, lleva «parque» o «parque_2020», nunca las dos); si no, o fuera de la serie, nada.
function notaAlLado(v, x) {
  const al = v.modo === 'necesario' && !v.fuera ? v.mapa.al_lado : null;
  if (!al) return [];
  const papeles = Object.keys(al);
  const cifras = Object.fromEntries(papeles.map((p) => [p, x(al[p])]));
  const presentes = papeles.filter((p) => Number.isFinite(cifras[p]));
  const clave = `interfaz.ficha.${presentes.join('_')}`;
  if (!presentes.length || (presentes.length < papeles.length && !t.existe(clave))) return [];
  const decimales = (p) => m.indicadores[al[p]]?.decimales ?? v.mapa.decimales ?? 0;
  return [t(clave, Object.fromEntries(presentes.map((p) => [p, t.numero(cifras[p], decimales(p))])))];
}

// Percentil salarial del sueldo necesario (F3; web/js/percentil.js): una nota de la ficha, solo en el
// mapa del sueldo necesario, con la curva de los salarios de la comunidad del territorio y del año
// del alquiler (País Vasco y Navarra, que la AEAT no cubre, y España, con la de España).
function notaPercentil(v, valor, anio, nivel, codigo) {
  if (v.modo !== 'necesario' || estado.mapa !== 'sueldo_necesario' || v.fuera || !Number.isFinite(valor)) return [];
  const ccaa = nivel === 'nacional' ? '00' : nivel === 'ccaa' ? codigo : territorios.ccaa_de_provincia?.[codigo.slice(0, 2)];
  const p = percentilSalarial(salarios, { valor, anio, ccaa });
  if (!p) return [];
  if (p.sinCurva) return p.desde ? [t('interfaz.ficha.percentil_desde', { anio: p.desde })] : [];
  const ambito = p.ambito === '00' ? t('vocabulario.nivel.nacional') : ordenNatural(territorios.ccaa?.[p.ambito] ?? p.ambito);
  const clave = p.percentil <= 0 ? 'percentil_bajo' : p.percentil >= 100 ? 'percentil_alto' : 'percentil';
  // En inglés, ordinal («the 94th percentile»; decisión del autor, 23-nov-2026)
  const n = Math.round(p.percentil);
  return [t(`interfaz.ficha.${clave}`, { percentil: t.idioma === 'en' ? ordinalIngles(n) : t.numero(n), ambito, anio: p.anio })];
}

// Ficha de un municipio, una provincia o una comunidad: la cifra del mapa activo publicada en su
// nivel (regla 1: si alguna serie que da color no llega a él, «sin dato en este nivel»; nunca se
// suman secciones), su evolución y el comparador con los territorios que lo contienen.
async function pintarFichaTerritorio(v, { nivel, codigo }, yo) {
  const base = v.seriesColor[0];
  const tieneNivel = v.seriesColor.every((s) => nivelesDe(s).includes(nivel));
  const calculo = v.modo === 'llega'
    ? calculoLlega({ ficha: estado.ficha, perfiles: v.perfiles, sueldo, superficie: v.superficie, serie: serieTipo, nivel, gastos: v.gastos })
    : null;
  const supuestos = supuestosDe(v, codigo, nivel);   // con otros gastos de vivienda, los de su comunidad
  const fia = v.fiabilidad && !v.fuera ? v.fiabilidad : null;
  const auxiliares = fia ? Object.values(fia).filter((s) => m.indicadores[s] && nivelesDe(s).includes(nivel)) : [];
  // Tarea 40: la serie de la segunda cifra (mínimo de 50 m² o alquiler mensual real), si llega al nivel
  const segunda = (calculo ? calculo.serieReal : v.mapa.minimo ? serieTipo(v.mapa.minimo.base) : null);
  if (segunda && m.indicadores[segunda] && nivelesDe(segunda).includes(nivel)) auxiliares.push(segunda);
  if (!v.fuera) auxiliares.push(...seriesAlLado(v.mapa, v.modo).filter((s) => nivelesDe(s).includes(nivel)));   // el 32 (1-dic-2026)
  // Decisión del autor (11-nov-2026): en la ficha de municipio, su superficie típica (SERPAVI)
  // Fuera de las fichas del Notariado (decisión del autor, 23-nov-2026): junto al precio escriturado por
  // m² invitaba a multiplicarlos, y son fuentes y viviendas distintas
  const conTipica = nivel === 'municipio' && !(v.modo === 'necesario' && esNotariado(m.indicadores[v.seriesColor[0]]));
  const pedirTipica = conTipica ? superficieTipicaEn(nivel, codigo, v.referencia).catch(() => null) : null;
  const lecturas = tieneNivel && !v.fuera ? await lecturasTerritorio([...v.seriesColor, ...auxiliares], nivel, codigo, v.referencia) : {};
  const tipicaFicha = await pedirTipica;
  if (yo !== turnoFicha) return;
  const x = (serie) => lecturas[serie]?.valor ?? null;
  const estadoDe = (serie) => lecturas[serie]?.estado ?? indiceEstado('ausente');
  const margen = fia?.margen ? x(fia.margen) : null;
  const fiabilidad = fia?.contratos && lecturas[fia.contratos]
    ? fiabilidadFicha({ contratos: x(fia.contratos), margen, estado: m.codificacion.estados[estadoDe(base)], umbral: umbralPocos(m) })
    : null;
  let valor = null;
  let intervalo = null;
  let enLimite = false;
  let minimo = null;
  let conLinea = null;   // tarea 65 (remates)
  if (tieneNivel && v.modo === 'necesario') {
    const b = x(v.mapa.base);
    valor = b === null ? null : formulaDe(v.mapa).calcular(b, supuestos);
    if (tieneTipologia(m, v.mapa.base)) intervalo = intervaloMargen(valor, margen, fijoDe(v.mapa, supuestos));
    if (!v.fuera) minimo = minimoDe(v.mapa, x, supuestos, serieTipo);   // tarea 40
    conLinea = sueldoLineaDe(v, b, supuestos);   // tarea 65 (remates)
  } else if (tieneNivel) {
    ({ valor, enLimite } = valorLlega(v, calculo.calcular(codigo, x), margen));   // tarea 65: con la línea residual
  }
  const notas = [];
  if (calculo && nivel === 'ccaa' && v.perfiles[estado.ficha]?.nivel === 'provincia') {
    notas.push(t('interfaz.ficha.sin_ingreso_nivel', { ficha: t(`fichas.${estado.ficha}`) }));
  }
  const estadoCifraT = calculo
    ? estadoLlega(estadoDe(base), calculo.ingreso(codigo, x), indiceEstado('ausente'))
    : Math.max(...v.seriesColor.map(estadoDe));
  const periodoBase = periodoPara(m.indicadores[base], v.referencia);
  if (tieneNivel) notas.push(...notaCausa(v, estadoCifraT, fiabilidad), ...notaGeoRef(v, nivel, codigo), ...notaPercentil(v, valor, periodoBase ?? v.periodo, nivel, codigo), ...notaGastosFicha(v, supuestos), ...notaAlLado(v, x));
  // F5: en los mapas sin sección, cómo se lee el indicador (el 20: política pública, no mercado)
  if (nivelMinimoDe(v) !== 'sc') notas.push(t(`indicadores.${idTextos(estado.mapa)}.lectura`));
  // Notariado (19-nov-2026): de cuándo es la foto de 12 meses y el umbral del precio
  const foto = v.modo === 'necesario' ? notaFoto(t, m.indicadores[base]) : null;
  if (foto) notas.push(foto);
  if (Number.isFinite(tipicaFicha?.valor)) {
    notas.push(t('interfaz.ficha.superficie_tipica', { superficie: t.numero(tipicaFicha.valor), anio: t.periodo(tipicaFicha.anio) }));
  }
  const { huecoSerie, huecoComparador, huecoDetalle, huecoResidentes } = fichaTerritorio(el.ficha, {
    t, nivel, codigo, territorios, sinNivel: !tieneNivel, modo: v.modo, mapaId: idTextos(estado.mapa), mapaDef: v.mapa, ficha: estado.ficha,
    grupo: v.modo === 'necesario' ? grupoDe(v.mapa) : null, etiqueta: etiquetaVista(v),   // F5
    supuestos, anio: v.fuera ? v.fuera.anio : periodoBase ?? v.periodo, tipologia: v.tipologia, valor,
    estado: estadoCifraT, estados: m.codificacion.estados, ejemplo: m.ejemplo,
    aviso: [v.fuera && textoFuera(v.fuera), avisoAnios(v)].filter(Boolean).join(' ') || null, alCerrar: cerrarFicha(() => elegirTerritorio(null)),
    fiabilidad, intervalo, enLimite, sueldo, notas, minimo, conLinea,
    periodoTexto: v.modo === 'necesario' && !v.fuera ? periodoFoto(t, m.indicadores[base]) : null,   // Notariado (23-nov-2026)
    textoSecreto: v.modo === 'necesario' ? textoSecretoNotariado(t, m.indicadores[base]) : null,
  });
  pintarResidentes(huecoResidentes, v, nivel, codigo).catch((error) => console.error(error));   // tarea 41
  // F5: declaraciones de zona tensionada del municipio (indicador 20; datos/zonas_tensionadas.json)
  if (v.modo === 'necesario' && v.mapa.detalle && nivel === 'municipio') {
    cargarDetalle(v.mapa.detalle)
      .then((d) => { if (yo === turnoFicha) fichaDeclaraciones(huecoDetalle, { t, declaraciones: d?.[codigo] ?? [], fecha: fechaLarga }); })
      .catch((error) => console.error(error));
  }
  // Tarea 63: en la ficha de comunidad, la vivienda como problema (CIS por comunidad; cis_ccaa.js)
  if (nivel === 'ccaa') pintarCisFicha(huecoDetalle, codigo, t, () => yo === turnoFicha).catch((error) => console.error(error));
  if (tieneNivel) {
    seriesDeTerritorio(nivel, codigo, v)
      .then((s) => { if (yo === turnoFicha) pintarEvolucion(huecoSerie, s, v, codigo, nivel); })
      .catch((error) => console.error(error));
  }
  pintarComparadorTerritorio(huecoComparador, nivel, codigo, v, yo).catch((error) => console.error(error));
}

async function pintarComparadorTerritorio(hueco, nivel, codigo, v, yo) {
  const provincia = nivel === 'ccaa' ? null : codigo.slice(0, 2);
  const ccaa = nivel === 'ccaa' ? null : territorios.ccaa_de_provincia?.[provincia];
  const hay = (n) => Object.values(m.indicadores).some((d) => d.niveles?.includes(n));
  const superiores = nivelesSuperiores(nivel);
  const opciones = [
    superiores.includes('provincia') && hay('provincia') && { valor: 'provincia', texto: t('interfaz.comparador.su_provincia', { nombre: nombreTerritorio(t, 'provincia', provincia, territorios) }) },
    superiores.includes('ccaa') && hay('ccaa') && ccaa && { valor: 'ccaa', texto: t('interfaz.comparador.su_ccaa', { nombre: nombreTerritorio(t, 'ccaa', ccaa, territorios) }) },
    superiores.includes('nacional') && hay('nacional') && { valor: 'nacional', texto: t('vocabulario.nivel.nacional') },
  ].filter(Boolean);
  const eleccion = opciones.some((o) => o.valor === estado.comparar) ? estado.comparar : '';
  const comparado = eleccion ? codigoComparado(codigo, eleccion, territorios, nivel) : null;
  const filas = comparado
    ? await filasComparador({ m, seccion: codigo, nivelA: nivel, comparado, anio: v.referencia, supuestos: supuestosComparador(v), seriesA: null, serieDe: serieTipo })
    : null;
  if (yo !== turnoFicha) return;
  pintarComparador(hueco, {
    t, eleccion, opciones, filas, eligiendo: false, supuestos: v.supuestos, estados: m.codificacion.estados,
    nombreA: t(`interfaz.comparador.este.${nivel}`),
    nombreB: comparado ? nombreTerritorio(t, comparado.nivel, comparado.codigo, territorios) : '',
    alElegir: (valor) => {
      estado.comparar = valor || undefined;
      pintarFicha();
      guardarEstado(estado);
    },
    alCancelar: () => {},
  });
}

// Caja [oeste, sur, este, norte] de un territorio: la de su municipio o la que reúne las de los
// municipios de su provincia o comunidad (cajas.json solo trae municipios).
function cajaTerritorio(cajas, { nivel, codigo }) {
  const todos = cajas?.municipio ?? {};
  if (nivel === 'municipio') return todos[codigo] ?? null;
  const dentro = (municipio) => (nivel === 'provincia'
    ? municipio.startsWith(codigo)
    : territorios.ccaa_de_provincia?.[municipio.slice(0, 2)] === codigo);
  const caja = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [municipio, c] of Object.entries(todos)) {
    if (!dentro(municipio)) continue;
    caja[0] = Math.min(caja[0], c[0]); caja[1] = Math.min(caja[1], c[1]);
    caja[2] = Math.max(caja[2], c[2]); caja[3] = Math.max(caja[3], c[3]);
  }
  return Number.isFinite(caja[0]) ? caja : null;
}

// Etiqueta del mapa al pasar el ratón (tarea 25): lo mismo que dice la ficha. En las secciones, el
// municipio, el distrito (su número y, donde el atlas lo tiene, su nombre: distritoConNombre()) y el código; en los
// municipios y las provincias, su nombre y el del territorio superior; en las comunidades, su nombre.
function etiquetaDe(nivel, codigo, datos = null) {
  if (!t || !territorios) return [];
  // Con el territorio en gris, la causa del mapa en una línea más (contrato de datos-ine, 29-nov-2026)
  const causa = causaActual?.texto && estadoEn(nivel, codigo, causaActual.series) === 'ausente' ? [causaActual.texto] : [];
  if (nivel === 'sc') {
    return [
      ordenNatural(territorios.municipio?.[codigo.slice(0, 5)] ?? codigo.slice(0, 5)),
      t('interfaz.etiqueta.distrito', { distrito: distritoConNombre(codigo, territorios) }),
      t('interfaz.etiqueta.seccion', { codigo }),
      ...causa,
    ];
  }
  if (nivel === 'sin_seccion') return datos?.nombre ? [datos.nombre, t('interfaz.ficha.sin_seccion')] : [t('interfaz.ficha.sin_seccion')];
  return [...nombresTerritorio(nivel, codigo, territorios).slice(0, 2).map((x) => x.nombre), ...causa];
}

// --- Descargas ------------------------------------------------------------------------------

// Nombre de un territorio en el CSV (las secciones y los distritos, con su municipio).
function nombreParaExportar(nivel, codigo) {
  if (nivel === 'sc' || nivel === 'distrito') {
    const municipio = ordenNatural(territorios.municipio?.[codigo.slice(0, 5)] ?? codigo.slice(0, 5));
    return nivel === 'sc'
      ? t('interfaz.exportar.nombre_seccion', { municipio, distrito: distritoConNombre(codigo, territorios), seccion: codigo.slice(7) })
      : t('interfaz.exportar.nombre_distrito', { municipio, distrito: distritoConNombre(codigo, territorios) });
  }
  return nombreTerritorio(t, nivel, codigo, territorios);
}

// Fecha de los datos («2026-11-08» → «8 de noviembre de 2026», «8 November 2026»).
function fechaLarga(fecha) {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(fecha ?? '') ? new Date(`${fecha}T00:00:00Z`) : null;
  if (!d) return fecha ?? '';
  return new Intl.DateTimeFormat(t.idioma === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
}

// Fuentes de las series (y «cálculo propio» si el mapa transforma la serie).
function fuentesDe(series, calculado) {
  const ids = [...new Set(series.map((s) => m.indicadores[s]?.fuente).filter(Boolean))];
  if (calculado && !ids.includes('calculo_propio')) ids.push('calculo_propio');
  return ids.map((id) => (t.existe(`fuentes.${id}`) ? t(`fuentes.${id}`) : id)).join('; ');
}

// Tarea 65 (remates): columnas de la línea de ingreso residual del CSV de «¿te llega?» (tablaCsv(),
// `linea`): su nombre y su cifra del año y del hogar de la ficha; en la llave, «no se aplica». Con las
// fichas de una persona, también lo que queda menos la línea en cada fila, con los términos del mapa
// (calcular() de calculoLlega() en el nivel del CSV); con «Tu ficha», no (despejaría el sueldo escrito).
function lineaCsv(v, nivel, valores, serie) {
  if (v.modo !== 'llega' || !lineasResidual || !v.residual) return null;
  const mayuscula = (x) => (x ? x[0].toUpperCase() + x.slice(1) : x);
  if (estado.ficha === 'llave') return { nombre: t('interfaz.residual.no_aplica_corto'), valor: null, distancia: null };
  const datos = v.residual.datos;
  if (!datos) return null;
  const nombre = mayuscula(textoLinea(datos));
  if (datos.sin) return { nombre, valor: null, distancia: null };
  const calculo = estado.ficha !== 'peon' && !v.fuera
    ? calculoLlega({ ficha: estado.ficha, perfiles: v.perfiles, sueldo, superficie: v.superficie, serie: serieTipo, nivel, gastos: v.gastos })
    : null;
  const distancia = calculo
    ? (codigo, i) => distanciaLinea(calculo.calcular(codigo, (s) => (s === serie ? valores[i] ?? null : null)), datos.valor)
    : null;
  return { nombre, valor: datos.valor, distancia };
}

// CSV de la serie del mapa en el nivel que se ve. En «¿te llega?», el alquiler que usa el mapa
// (sin el ingreso: con «Tu ficha», es el sueldo escrito por el usuario). Con un año anterior a la
// serie, las filas van sin valor y el estado dice desde cuándo hay serie.
async function exportarCsv(v) {
  const serie = v.seriesColor[0];
  const def = m.indicadores[serie];
  const derivado = v.modo === 'necesario' && usaSupuestos(v.mapa);
  const idMapa = v.modo === 'necesario' ? estado.mapa : def.indicador ?? def.por_defecto ?? serie;
  const id = idTextos(idMapa);   // F5: los mapas por grupo toman los textos de su indicador
  const grupo = v.modo === 'necesario' ? grupoDe(v.mapa) : null;
  const categorias = v.modo === 'necesario' ? v.mapa.categorias : null;
  const nivel = nivelParaExportar(mapa.nivelVisible(), nivelesDe(serie));
  const periodo = v.fuera ? v.fuera.anio : v.periodo;
  const codigos = await cargarIndice(m, nivel);
  const datos = v.fuera ? vacia(serie, nivel, codigos?.length ?? 0) : await cargarValores(m, serie, nivel, periodo);
  if (!codigos || !datos) throw new Error(`Sin datos de ${serie} en ${nivel} (${periodo})`);
  const formula = derivado ? formulaDe(v.mapa) : null;
  // Contratos y margen de la mediana de la serie, si los tiene (columnas contratos y margen_pct)
  const fia = seriesFiabilidad(m, serie);
  const columnaDe = async (s) => (s && !v.fuera ? (await cargarValores(m, s, nivel, periodo))?.valores ?? null : null);
  const fiabilidad = fia ? { contratos: await columnaDe(fia.contratos), margen: await columnaDe(fia.margen) } : null;
  // Tarea 40: en el sueldo necesario, el mínimo teórico con la superficie elegida, en una columna más
  const defMinimo = derivado ? v.mapa.minimo : null;
  const serieMinimo = defMinimo ? serieTipo(defMinimo.base) : null;
  const minimo = serieMinimo && nivelesDe(serieMinimo).includes(nivel)
    ? { valores: await columnaDe(serieMinimo), transformar: (x, codigo) => formulaDe(defMinimo).calcular(x, supuestosDe(v, codigo, nivel)) }
    : defMinimo ? { valores: null, transformar: null } : null;
  const { cabecera, filas } = tablaCsv({
    t, codigos, valores: datos.valores, estados: datos.estados, nombresEstado: m.codificacion.estados,
    nivel, nombreDe: (codigo) => nombreParaExportar(nivel, codigo),
    indicador: [t(`indicadores.${id}.nombre`), grupo].filter(Boolean).join(' · '), unidad: t(`indicadores.${id}.unidad`),
    tipologia: v.tipologia ? t(`vocabulario.tipologia.${v.tipologia}`) : '', periodo,
    fuente: fuentesDe([serie], derivado),
    transformar: formula ? (x, codigo) => formula.calcular(x, supuestosDe(v, codigo, nivel)) : null,
    decimales: decimalesDeEscala(m.indicadores[serie]?.escala ?? m.codificacion.escala),
    supuestos: derivado && !usaAhorro(v.mapa) ? v.supuestos : null,
    ahorro: derivado && usaAhorro(v.mapa) ? v.supuestos.ahorro : null,   // el 33 (1-dic-2026): el ahorro elegido
    desde: v.fuera ? v.fuera.desde : null,
    fiabilidad,
    minimo,
    // Otros gastos de vivienda (12-nov-2026): la cifra sumada en cada fila (en «¿te llega?», la que
    // usa el mapa con el alquiler de la columna valor: con «Tu ficha» y otra superficie, × el factor,
    // como calculoLlega(); la llave, tal cual). En el sueldo necesario, la de la cifra con el alquiler
    // real (tal cual) y, en otra columna, la del mínimo teórico, con el factor (19-nov-2026)
    otros: v.gastos && ((derivado && !usaAhorro(v.mapa)) || v.modo === 'llega')
      ? (codigo) => otrosConFactor(otrosGastosEn(v.gastos, codigo, nivel)?.valor, v.modo === 'llega' && estado.ficha !== 'llave' ? v.superficie : null)
      : null,
    otrosMinimo: v.gastos && derivado && defMinimo
      ? (codigo) => otrosConFactor(otrosGastosEn(v.gastos, codigo, nivel)?.valor, v.supuestos?.superficie_m2)
      : null,
    linea: lineaCsv(v, nivel, datos.valores, serie),   // tarea 65 (remates): la línea de ingreso residual
    etiqueta: etiquetaPrivada(serie),   // F5: columna «etiqueta» (dato privado de oferta)
    categoria: categorias ? (x) => t(`vocabulario.${categorias.vocabulario}.${x}`) : null,   // F5: indicador 20
  });
  const nombre = nombreFichero({ mapa: idMapa, periodo, tipologia: v.tipologia, nivel, extension: 'csv' });
  descargar(new Blob([textoCsv(cabecera, filas)], { type: 'text/csv;charset=utf-8' }), nombre);
  return nombre;
}

// PNG del mapa tal como se ve, con su leyenda y la fuente. Con «Tu ficha», el ingreso se nombra
// sin la cifra. Con un año anterior a la serie, el mapa sale sin dato y el subtítulo dice desde
// cuándo hay serie.
async function exportarPng(v) {
  const llega = v.modo === 'llega';
  const periodo = v.fuera ? v.fuera.anio : columnas[v.seriesColor[0]]?.periodo ?? v.periodo;
  const titulo = llega ? `${t('interfaz.leyenda.llega_titulo')} · ${t(`fichas.${estado.ficha}`)}` : nombreMapa(estado.mapa);
  const etiqueta = etiquetaVista(v);   // F5: dato privado de oferta, en el subtítulo y al pie
  const partes = etiqueta ? [etiqueta] : [];
  if (llega) {
    const { vivienda, ingreso } = textosLlega(v, { sinCifra: true });
    partes.push(t(v.gastos ? 'interfaz.leyenda.llega_sub_gastos' : 'interfaz.leyenda.llega_sub', { vivienda, ingreso }));
  } else partes.push(t(`indicadores.${idTextos(estado.mapa)}.unidad`));
  partes.push(t.periodo(periodo));
  if (v.fuera) partes.push(t('interfaz.exportar.estados.fuera', { desde: t.periodo(v.fuera.desde) }));
  if (v.tipologia) partes.push(t(`vocabulario.tipologia.${v.tipologia}`));
  if (!llega && usaSupuestos(v.mapa)) partes.push(textoSupuestos(t, v.mapa, v.supuestos));   // tarea 40: con el mínimo, lo dice
  const residualPng = llega && v.residual?.activa;   // tarea 65: con «Lo que queda», la línea en lugar del umbral
  if (residualPng) {
    const d = v.residual.datos;
    partes.push(d && !d.sin ? t('interfaz.residual.frente', { linea: textoLinea(d, { conCifra: true }) }) : textoLinea(d) ?? t('interfaz.residual.sin_linea_corto'));
  }
  else if (llega) partes.push(t('interfaz.exportar.umbral', { umbral: t.porcentaje(v.umbral) }));
  if (llega && v.residual?.enLlave) partes.push(textoReglaLlave(v));   // tarea 65: la llave, con la proporción
  if (llega && v.gastos) partes.push(t('interfaz.leyenda.llega_gastos', { otros: textoOtrosGastos(t, v.supuestos) }));   // 12-nov-2026
  const tipicaTexto = textoTipica(v);   // la superficie típica elegida, de qué territorio
  if (tipicaTexto) partes.push(tipicaTexto);
  // Escala relativa al municipio, si se ve: sus cortes, y lo dice el subtítulo
  const relativa = escalaRelativa(v);
  const propia = relativa?.activa && mapa.nivelVisible() === 'sc' ? relativa : null;
  if (propia) {
    partes.push(t('interfaz.leyenda.relativa.linea', { municipio: propia.nombre, n: t.numero(propia.n), anio: t.periodo(propia.anio) }));
  }

  const tramosColor = (n) => pasosDeRampa(n, colores.rampa.length).map((i) => colores.rampa[i]);
  const cortes = propia ? propia.cortes : juegoDe(v.mapa, mapa.nivelVisible()).cortes;   // tarea 51: los de la escala que se ve
  const cat = !llega && v.mapa.categorias;   // F5: mapa de categorías (indicador 20)
  const leyenda = llega
    ? residualPng
      ? { tipo: 'lista', elementos: colores.llega.map((color, i) => ({ color, texto: t(TEXTOS_RESIDUAL[i]) })) }
      : (() => {   // los tramos de la ficha (con la llave, cinco; segunda tanda, 29-nov-2026)
        const textos = etiquetasTramosLlega(t, limitesLlega(estado.ficha));
        const tonos = coloresLlega(colores, textos.length);
        return { tipo: 'lista', elementos: textos.map((texto, i) => ({ color: tonos[i], texto })) };
      })()
    : cat ? {
      tipo: 'lista',
      elementos: [...cat.valores].reverse().map((valor) => ({
        color: tramosColor(v.mapa.cortes.length + 1)[v.mapa.cortes.filter((c) => valor >= c).length],
        texto: t(`vocabulario.${cat.vocabulario}.${valor}`),
      })),
    } : {
      tipo: 'tramos',
      colores: pasosDeRampa(cortes.length + 1, colores.rampa.length).map((i) => colores.rampa[i]),
      etiquetas: cortes.map((corte) => t.numero(corte, decimalesDeCortes(cortes, v.mapa.decimales ?? 0))),
    };
  const calculado = llega || usaSupuestos(v.mapa);
  const blob = await imagenMapa({
    mapa: mapa.mapa,
    titulo,
    subtitulo: partes.join(' · '),
    leyenda,
    claves: { sinDato: t('interfaz.leyenda.sin_dato'), secreto: t('interfaz.leyenda.secreto') },
    pie: [
      ...(etiqueta ? [etiqueta] : []),
      t('interfaz.exportar.fuente', { fuente: fuentesDe(v.seriesColor, calculado) }),
      t('interfaz.exportar.pie', { atribucion: m.mapa_base?.atribucion ?? '', fecha: fechaLarga(m.generado) }),
    ],
    ejemplo: m.ejemplo ? t('avisos.ejemplo') : null,
  });
  const nombre = nombreFichero({ mapa: llega ? `te_llega_${estado.ficha}` : estado.mapa, periodo, tipologia: v.tipologia, extension: 'png' });
  descargar(blob, nombre);
  return nombre;
}

async function exportar(formato) {
  if (!mapa) return;
  // Pregunta abierta 23: con «Tu ficha», los colores de la imagen dejan deducir el sueldo de forma
  // aproximada; antes de descargarla, el mismo aviso que con «Compartir». El CSV no lo necesita.
  if (formato === 'png' && vista().modo === 'llega' && estado.ficha === 'peon') {
    if (!(await avisoImagen.pedir({ t, sueldo: ingresoPeon(sueldo) }))) {
      barra.avisar(t('interfaz.exportar.cancelado'));
      return;
    }
  }
  const v = vista();
  // Decisión 3: los datos privados de oferta (capa de portales) no se descargan en CSV; las cifras del
  // Notariado tampoco (licencia propia no comercial, 19-nov-2026)
  if (!descargaPermitida(formato, etiquetaPrivada(v.seriesColor[0]))) {
    barra.avisar(avisoSinDescarga(t, m.indicadores[v.seriesColor[0]]), true);
    return;
  }
  barra.ocupado(formato, true);
  barra.avisar(t('interfaz.exportar.preparando'));
  try {
    const nombre = formato === 'csv' ? await exportarCsv(v) : await exportarPng(v);
    barra.avisar(t('interfaz.exportar.hecho', { fichero: nombre }));
  } catch (error) {
    console.error(error);
    barra.avisar(t('interfaz.exportar.error'), true);
  } finally {
    barra.ocupado(formato, false);
  }
}

// --- «Ver como tabla» (29-nov-2026; tabla_vista.js) -------------------------------------------

// Columnas y filas de la tabla: los territorios del nivel que se ve (el del CSV), los de la parte de España a la
// vista en los municipios y las secciones, con la cifra que da color al mapa. En «¿te llega?», la parte del
// ingreso que se iría en la vivienda y lo que queda al mes, como la ficha (con «Tu ficha» la tabla no sale de la
// página: no es una descarga).
async function datosTabla(v) {
  const serie = v.seriesColor[0];
  const llega = v.modo === 'llega' && v.calculo;
  const nivel = nivelParaExportar(mapa.nivelVisible(), nivelesDe(serie));
  const codigos = await cargarIndice(m, nivel);
  if (!codigos) throw new Error(`Sin índice de ${nivel}`);
  const b = mapa.mapa.getBounds();
  const enVista = ['municipio', 'sc'].includes(nivel);
  const cajas = enVista ? (await cargarCajas(m).catch(() => null))?.municipio ?? null : null;
  const posiciones = codigosEnVista(nivel, codigos, { limites: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], cajas });
  // Las series de la cifra (en «¿te llega?», las del cálculo), cada una en su periodo, como cargarColumnas()
  const series = llega ? v.calculo.series : [serie];
  const cargadas = {};
  for (const s of series) {
    const periodo = v.fuera ? null : periodoPara(m.indicadores[s], v.referencia);
    cargadas[s] = periodo === null ? vacia(s, nivel, codigos.length) : await cargarValores(m, s, nivel, periodo);
  }
  const nombresEstado = m.codificacion.estados;
  const textoEstado = (e) => (v.fuera ? t('interfaz.exportar.estados.fuera', { desde: t.periodo(v.fuera.desde) }) : t(`interfaz.exportar.estados.${e}`));
  const idMapa = v.modo === 'necesario' ? estado.mapa : null;
  const id = idMapa ? idTextos(idMapa) : null;
  const categorias = v.modo === 'necesario' ? v.mapa.categorias : null;
  const formula = v.modo === 'necesario' && usaSupuestos(v.mapa) ? formulaDe(v.mapa) : null;
  const decimales = v.mapa.decimales ?? 0;
  const calculo = llega
    ? calculoLlega({ ficha: estado.ficha, perfiles: v.perfiles, sueldo, superficie: v.superficie, serie: serieTipo, nivel, gastos: v.gastos })
    : null;
  const columnasTabla = [
    { id: 'territorio', titulo: t('interfaz.tabla.columnas.territorio'), tipo: 'texto' },
    ...(llega
      ? [{ id: 'del_ingreso', titulo: t('interfaz.tabla.columnas.del_ingreso'), tipo: 'numero' },
        { id: 'quedan', titulo: t('interfaz.tabla.columnas.quedan'), tipo: 'numero' }]
      : categorias
        ? [{ id: 'valor', titulo: t('interfaz.tabla.columnas.categoria'), tipo: 'numero' }]
        : [{ id: 'valor', titulo: t('interfaz.tabla.columnas.valor', { unidad: t(`indicadores.${id}.unidad`) }), tipo: 'numero' }]),
    { id: 'estado', titulo: t('interfaz.tabla.columnas.estado'), tipo: 'texto' },
    { id: 'codigo', titulo: t('interfaz.tabla.columnas.codigo'), tipo: 'texto' },
  ];
  const refsTabla = new Set();   // geo_ref de las filas de otro término
  const filas = posiciones.map((i) => {
    const codigo = codigos[i];
    const x = (s) => cargadas[s]?.valores[i] ?? null;
    const estadoFila = estadoDeFila(series.map((s) => nombresEstado[cargadas[s]?.estados[i]] ?? 'ausente'));
    // Cifra de otro término (29-nov-2026): la marca en el estado, y la nota bajo el resumen
    const ref = v.fuera ? null : series.map((s) => geoRefDe(m.indicadores[s], nivel, periodoPara(m.indicadores[s], v.referencia), codigo)).find(Boolean) ?? null;
    if (ref && t.existe(`vocabulario.geo_ref.${ref}`)) refsTabla.add(ref);
    const celdas = {
      territorio: { texto: nombreParaExportar(nivel, codigo) },
      estado: { texto: ref ? t('interfaz.tabla.estado_geo_ref', { estado: textoEstado(estadoFila), ref }) : textoEstado(estadoFila) },
      codigo: { texto: String(codigo) },
    };
    if (llega) {
      const r = v.fuera ? null : calculo.calcular(codigo, x);
      const queda = r ? r.ingreso - r.alquiler - (r.otros ?? 0) : null;
      celdas.del_ingreso = r ? { orden: r.ratio, texto: t.porcentaje(r.ratio) } : { orden: null, texto: '—' };
      celdas.quedan = Number.isFinite(queda) ? { orden: queda, texto: t.numero(Math.round(queda)) } : { orden: null, texto: '—' };
    } else {
      const base = v.fuera ? null : x(serie);
      const valor = base === null ? null : formula ? formula.calcular(base, supuestosDe(v, codigo, nivel)) : base;
      celdas.valor = !Number.isFinite(valor) ? { orden: null, texto: '—' }
        : categorias ? { orden: valor, texto: t(`vocabulario.${categorias.vocabulario}.${valor}`) }
          : { orden: valor, texto: t.numero(valor, decimales) };
    }
    return { codigo, celdas, estado: estadoFila };
  });
  const periodo = v.fuera ? v.fuera.anio : v.periodo;
  const titulo = t('interfaz.tabla.titulo', {
    mapa: llega ? `${t('interfaz.leyenda.llega_titulo')} · ${t(`fichas.${estado.ficha}`)}` : nombreMapa(estado.mapa),
    periodo: t.periodo(periodo),
  });
  const nombreNivel = t(`interfaz.tabla.${filas.length === 1 ? 'niveles_uno' : 'niveles'}.${nivel}`);
  const claveResumen = nivel === 'sc' ? 'resumen_secciones' : enVista ? 'resumen_vista' : 'resumen_todos';
  const resumen = t(`interfaz.tabla.${claveResumen}`, { n: t.numero(filas.length), nivel: nombreNivel });
  const notas = [];
  if (v.tipologia) notas.push(t(`vocabulario.tipologia.${v.tipologia}`));
  if (llega) notas.push(t(v.gastos ? 'interfaz.leyenda.llega_sub_gastos' : 'interfaz.leyenda.llega_sub', textosLlega(v)));
  else if (formula) notas.push(textoSupuestos(t, v.mapa, v.supuestos));
  const etiqueta = etiquetaVista(v);   // dato privado de oferta (portales) o licencia propia (Notariado)
  if (etiqueta) notas.push(etiqueta);
  const causa = v.fuera ? null : causaSinDato(t, idCausa(v));   // la causa del gris, si hay filas sin dato (29-nov-2026)
  if (causa && filas.some((f) => f.estado === 'ausente')) notas.push(causa);
  for (const ref of refsTabla) notas.push(t(`vocabulario.geo_ref.${ref}`));   // filas de otro término (29-nov-2026)
  // De entrada, por la cifra, de mayor a menor (dónde es más alto); en las categorías, por territorio
  const porCifra = !categorias;
  const orden = porCifra
    ? { columna: llega ? 'del_ingreso' : 'valor', tipo: 'numero', sentido: 'desc' }
    : { columna: 'territorio', tipo: 'texto', sentido: 'asc' };
  return { titulo, resumen, notas, columnas: columnasTabla, filas, orden };
}

let preparandoTabla = false;
async function abrirTabla() {
  if (!mapa || !m || preparandoTabla) return;
  preparandoTabla = true;   // sin desactivar el botón: conserva el foco, al que vuelve al cerrar la tabla
  try {
    tablaVista.abrir({ t, ...(await datosTabla(vista())) });
  } catch (error) {
    console.error(error);
    barra.avisar(t('interfaz.tabla.error'), true);
  } finally {
    preparandoTabla = false;
  }
}

// --- Acciones -------------------------------------------------------------------------------

// `hueco`: el suelo sin sección pulsado (atributosSinSeccion), que ocupa la ficha sin elegir sección.
function elegirSeccion(codigo, hueco = null) {
  sinSeccion = codigo ? null : hueco;
  estado.seccion = codigo ?? undefined;
  estado.territorio = undefined;
  mapa.seleccionarTerritorio(null);
  if (!codigo || estado.comparar === codigo) {
    estado.comparar = undefined;
    eligiendoComparada = false;
  }
  mapa.seleccionar(codigo);
  mapa.comparar(esSeccion(estado.comparar) ? estado.comparar : null);
  actualizar();
}

// Un municipio, una provincia o una comunidad (tarea 26): su ficha sustituye a la de la sección.
// Se queda el nivel con que comparar si lo contiene; otra sección o un nivel menor, no. Con
// `pintar: false`, sin repintar (un paso de una historia cambia más cosas y repinta una vez).
function elegirTerritorio(nivel, codigo, { pintar = true } = {}) {
  sinSeccion = null;
  eligiendoComparada = false;
  estado.seccion = undefined;
  estado.territorio = codigo ? territorioATexto(nivel, codigo) : undefined;
  if (!codigo || !nivelesSuperiores(nivel).includes(estado.comparar)) estado.comparar = undefined;
  mapa.seleccionar(null);
  mapa.comparar(null);
  mapa.seleccionarTerritorio(codigo ? { nivel, codigo } : null);
  if (pintar) actualizar();
}

// --- Recorridos guiados (tarea 49; historias.js y panel_historia.js) -------------------------

// Pone en el estado el paso `n` de la historia activa: sus claves (mapa, año, vista, territorio,
// escala y, si la trae, la ficha de perfil con que se pinta «¿te llega?»), sin las que no trae, y
// sin sección, comparación ni tipología. Sin ficha en el paso, el mapa queda en el modo «necesario»
// aunque haya un sueldo escrito; «Tu ficha» (el sueldo de quien visita) nunca la pone un paso.
function ponerPaso(n) {
  const r = pasoDe(historiaActiva, n);
  Object.assign(estado, cambiosDePaso(r.paso), { historia: historiaActiva.id, paso: r.n });
  mapaElegido = Boolean(m?.mapas[estado.mapa]);
  if (m && !mapaElegido) estado.mapa = mapaPorDefecto('historia', m.mapas);
}

// Aplica un paso con el mapa ya en marcha: el territorio (con su marca en el mapa), el encuadre de
// su vista y un solo repintado. Si la persona ha movido el mapa, el paso vuelve a su vista.
function irAPaso(n) {
  if (!historiaActiva || !mapa) return;
  ponerPaso(n);
  const terr = leerTerritorio(estado.territorio);
  elegirTerritorio(terr?.nivel, terr?.codigo, { pintar: false });
  encuadrarPaso();
  actualizar();
  pintarHistoria();
  mostrarHistoria(el.barra);
}

// Encuadre del paso (29-nov-2026): su vista, con el centro en medio de lo que deja libre la ficha flotante
// cuando el paso elige un territorio (a 1280 px el panel tapa algo más de un tercio del mapa); sin ficha o en
// pantallas estrechas, la vista tal cual. Con `animar: false`, al abrir la página en un paso.
function encuadrarPaso({ animar = true } = {}) {
  if (!estado.vista) return;
  dejarSitioFicha();   // la leyenda, ya en la forma que tendrá con la ficha abierta (compacta o plegada)
  const camara = { ...textoAVista(estado.vista), offset: desplazamientoCentro(huecoFicha()) };
  if (animar) mapa.mapa.flyTo(camara);   // sin animación con «reducir movimiento» (MapLibre)
  else mapa.mapa.easeTo({ ...camara, duration: 0 });
}

function pintarHistoria() {
  if (historiaActiva && modoPagina !== 'historia') ponerModo('historia', { pintar: false });
  marcarMenu();   // «Modo historia» en el menú, mientras haya recorrido
  // En pantallas estrechas, con recorrido, el mapa queda fijo arriba y el paso debajo (sitio.css)
  document.body.classList.toggle('con-historia', Boolean(historiaActiva));
  if (!panelHistoria) return;
  if (!historiaActiva) { panelHistoria.ocultar(); return; }
  panelHistoria.pintar({ t, historias: historias.historias, historia: historiaActiva, n: pasoDe(historiaActiva, estado.paso).n });
}

// Salir: fuera `historia` y `paso` de la dirección y fuera el panel; la vista se queda como está. Después,
// «Tu sueldo» si el paso dejó algo del sueldo (una ficha de perfil) o había un sueldo escrito y, si no,
// «Mapa» (28-nov-2026); con `modo`, el que se pide (desde el menú).
function salirHistoria({ modo = null, enfocar = true } = {}) {
  historiaActiva = null;
  estado.historia = undefined;
  estado.paso = undefined;
  pintarHistoria();
  ponerModo(modo ?? modoDeDireccion({ estado, sueldo }));
  guardarEstado(estado);
  if (enfocar) el.mapa.querySelector('canvas')?.focus();
}

// --- Modos «Mapa» y «Tu sueldo» (decisión del autor, 28-nov-2026; modos.js) --------------------

// Pone un modo: en «Mapa», lo del sueldo (las claves de la dirección y el sueldo escrito) se aparta y
// el mapa se colorea solo por el indicador de la barra; al volver a «Tu sueldo», vuelve como estaba. La
// columna lateral se ve o no según el modo (sitio.css, main[data-modo]). Con `enfocar` (el menú), el
// foco va a la tarjeta «Tu sueldo»; con `pintar: false`, sin repintar.
function ponerModo(nuevo, { enfocar = false, pintar = true } = {}) {
  const antes = modoPagina;
  if (nuevo === 'mapa' && antes !== 'mapa') {
    sueldoApartado = { claves: apartarSueldo(estado), sueldo, desdePortada };
    sueldo = null;
    desdePortada = false;
  } else if (nuevo !== 'mapa' && antes === 'mapa' && sueldoApartado) {
    devolverSueldo(estado, sueldoApartado.claves);
    sueldo = sueldo ?? sueldoApartado.sueldo;
    desdePortada = sueldoApartado.desdePortada;
    sueldoApartado = null;
    panel?.ponerSueldo(sueldo);
  }
  modoPagina = nuevo;
  // Sin mapa elegido, el del modo nuevo (29-nov-2026); antes de tener el manifiesto, lo pone iniciar()
  if (m && antes !== nuevo) estado.mapa = mapaAlCambiarModo({ mapa: estado.mapa, elegido: mapaElegido, nuevo, mapas: m.mapas });
  if (el.explorador) el.explorador.dataset.modo = nuevo;
  ajustarFragmento();
  marcarMenu();
  if (antes !== undefined && antes !== nuevo && mapa) {
    requestAnimationFrame(() => mapa.mapa.resize());   // la columna del mapa cambia de ancho
    if (pintar) actualizar();
  }
  if (enfocar && nuevo === 'sueldo' && el.sueldoTarjeta) {
    requestAnimationFrame(() => el.sueldoTarjeta.focus({ preventScroll: !esPantallaEstrecha() }));
  }
}

// La dirección dice el modo (modos.js): #tu-sueldo en «Tu sueldo» si no hay ninguna clave del sueldo
// en la consulta, y sin él en «Mapa».
function ajustarFragmento() {
  const fragmento = fragmentoDelModo(modoPagina, estado, location.hash);
  if (fragmento !== null && fragmento !== location.hash) history.replaceState(null, '', `${location.pathname}${location.search}${fragmento}`);
}

// Menú de esta misma página: «Mapa» cambia de modo sin recargar (y sale del recorrido, si lo hay);
// «Tu sueldo» es el ancla #tu-sueldo, y su cambio en la dirección (también con «atrás») pone el modo.
// La puerta «Explora» de la cabecera hace lo mismo que «Mapa»: desde «Tu sueldo» o el modo historia, pasa al
// atlas sin recargar (2-dic-2026).
function prepararModos() {
  const aMapa = [document.querySelector('.navegacion a[data-i18n="nav.mapa"]'), document.querySelector('.puertas a[data-puerta="explora"]')];
  for (const enlace of aMapa) enlace?.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (historiaActiva) salirHistoria({ modo: 'mapa', enfocar: false });
    else ponerModo('mapa');
    guardarEstado(estado);
  });
  window.addEventListener('hashchange', () => {
    if (location.hash === ANCLA_SUELDO) {
      if (historiaActiva) salirHistoria({ modo: 'sueldo', enfocar: false });
      if (modoPagina === 'sueldo') el.sueldoTarjeta?.focus({ preventScroll: !esPantallaEstrecha() });
      else ponerModo('sueldo', { enfocar: true });
    } else if (!location.hash && modoPagina === 'sueldo' && !tieneClavesSueldo(estado)) ponerModo('mapa');
    marcarMenu();
  });
  // «Saltar al contenido» sin cambiar el fragmento, que aquí dice el modo
  document.querySelector('.saltar')?.addEventListener('click', (e) => {
    e.preventDefault();
    el.explorador?.focus();
  });
}

function elegirHistoria(id) {
  const elegida = buscarHistoria(historias, id);
  if (!elegida || elegida === historiaActiva) return;
  historiaActiva = elegida;
  irAPaso(1);
}

// Hay ficha que enseñar: una sección, un territorio o un trozo de suelo sin sección.
const hayFicha = () => Boolean(estado.seccion || estado.territorio || sinSeccion);

// Ficha flotante (28-nov-2026): lo que tapan sobre el mapa el panel de la ficha y la leyenda abierta,
// para encuadrar lo elegido en la parte que se ve (mapa.js); null en pantallas estrechas o sin ficha.
function huecoFicha() {
  if (!flotante?.flotante() || !hayFicha()) return null;
  const leyenda = !el.leyenda.hidden && el.leyenda.querySelector('details[open]') ? el.leyenda.getBoundingClientRect() : null;
  return huecoSobreMapa(el.mapa.getBoundingClientRect(), el.ficha.getBoundingClientRect(), leyenda);
}

// Tras una elección de quien visita (clic o Intro en el mapa, buscador, sección con que comparar; no al
// abrir la página ni en un paso de una historia): en una pantalla estrecha, la página baja hasta la
// ficha (tarea 50; movil.js); en escritorio, el foco va al panel flotante y, si lo pulsado queda debajo
// de él, el mapa se aparta (28-nov-2026). `punto`: dónde se ha pulsado, en px del mapa.
function verFicha(punto = null) {
  mostrarFicha(el.ficha);
  flotante?.enfocar();
  dejarSitioFicha();
  if (punto && mapa) mapa.apartar(punto);
}

// En escritorio, al abrirse la ficha (y al cambiar el ancho de la ventana): si entre la leyenda abierta y
// el panel no quedan 200 px de mapa (a 1280 px de ancho, o menos) o la leyenda tapa los controles, pasa a
// compacta (29-nov-2026; antes se plegaba: 28-nov-2026); si ni así cabe, se pliega, y quien la quiera la
// vuelve a abrir. Sin ficha, en pantallas estrechas o tras «Ver toda la leyenda», entera.
function dejarSitioFicha() {
  const ley = el.leyenda;
  if (!flotante?.flotante() || !hayFicha() || leyendaEntera) { ley.classList.remove('leyenda-compacta'); return; }
  if (ley.hidden || !ley.querySelector('details[open]')) return;
  const rect = (x) => x?.getBoundingClientRect() ?? null;
  const controles = rect(el.mapa.querySelector('.maplibregl-ctrl-top-right'));
  ley.classList.remove('leyenda-compacta');
  const completa = rect(ley);
  ley.classList.add('leyenda-compacta');
  const forma = formaLeyenda(rect(el.mapa), rect(el.ficha), completa, rect(ley), controles);
  ley.classList.toggle('leyenda-compacta', forma === 'compacta');
  if (forma === 'plegada') plegarLeyenda(ley);
  ajustarCortes(ley);   // más estrecha, los cortes pueden pisarse
}

// Al cerrar la ficha, la leyenda vuelve a ser entera; «Ver toda la leyenda» la amplía hasta entonces.
function prepararLeyenda() {
  el.leyenda.addEventListener('click', (e) => {
    if (!e.target.closest?.('.leyenda-ampliar')) return;
    leyendaEntera = true;
    el.leyenda.classList.remove('leyenda-compacta');
    ajustarCortes(el.leyenda);
    el.leyenda.querySelector('.leyenda-titulo')?.focus?.();
  });
  let espera = null;
  window.addEventListener('resize', () => {
    clearTimeout(espera);
    espera = setTimeout(dejarSitioFicha, 150);
  });
}
const alCerrarFicha = () => {
  leyendaEntera = false;
  el.leyenda.classList.remove('leyenda-compacta');
  ajustarCortes(el.leyenda);
};

// Cierre de la ficha (× o Escape): la acción y, en escritorio, el foco de vuelta a donde estaba.
const cerrarFicha = (accion) => () => {
  accion();
  flotante?.devolverFoco();
};

const alPulsarTerritorio = (nivel, codigo, punto) => {
  elegirTerritorio(nivel, codigo);
  verFicha(punto);
};

function alPulsar(codigo, punto) {
  if (eligiendoComparada && estado.seccion && codigo !== estado.seccion) {
    eligiendoComparada = false;
    estado.comparar = codigo;
    mapa.comparar(codigo);
    pintarFicha();
    guardarEstado(estado);
    verFicha(punto);
    return;
  }
  elegirSeccion(codigo);
  verFicha(punto);
}

// Suelo sin sección: su ficha sustituye a la de la sección elegida y cancela la elección de la
// sección con que comparar (no tiene datos que comparar).
function alPulsarSinSeccion(hueco, punto) {
  eligiendoComparada = false;
  elegirSeccion(null, hueco);
  verFicha(punto);
}

function alCambiarSueldo(cambio) {
  if (modoPagina === 'mapa') ponerModo('sueldo', { pintar: false });   // lo del sueldo solo se toca en «Tu sueldo»
  if ('sueldo' in cambio || 'ficha' in cambio) desdePortada = false;
  if ('sueldo' in cambio) {
    sueldo = cambio.sueldo;
    if (cambio.escrito) estado.ficha = sueldo ? 'peon' : estado.ficha === 'peon' ? undefined : estado.ficha;
  }
  if ('ficha' in cambio) estado.ficha = cambio.ficha ?? undefined;
  if ('superficie' in cambio) estado.superficie = cambio.superficie;
  if ('umbral' in cambio) estado.umbral = cambio.umbral;
  if ('gastos' in cambio) estado.gastos = cambio.gastos ? 1 : undefined;   // otros gastos de vivienda (12-nov-2026)
  // Tarea 65: regla de «¿te llega?» y línea de ingreso residual; las de por defecto no van en la dirección
  if ('regla' in cambio) estado.regla = cambio.regla === 'residual' ? 'residual' : undefined;
  if ('linea' in cambio) estado.linea = cambio.linea === 'ecv' ? 'ecv' : undefined;
  // «Ver el sueldo necesario»: vuelve a ese mapa, el de «Tu sueldo» por defecto.
  if (cambio.volver && m?.mapas[MAPAS_POR_DEFECTO.sueldo]) {
    estado.mapa = MAPAS_POR_DEFECTO.sueldo;
    mapaElegido = false;
  }
  actualizar();
}

// Cambios de la barra: mapa (sale de «¿te llega?»), año o periodo, tipología y ahorro (el 33).
function alCambiarVista(cambio) {
  if ('mapa' in cambio && m.mapas[cambio.mapa]) {
    estado.mapa = cambio.mapa;
    mapaElegido = true;
    if (modoDe(estado, sueldo, perfiles) === 'llega') estado.ficha = undefined;
  }
  if ('anio' in cambio) estado.anio = /^\d{4}$/.test(cambio.anio) ? Number(cambio.anio) : cambio.anio;
  if ('tipologia' in cambio) estado.tipologia = cambio.tipologia === 'VU' ? 'VU' : undefined;
  // Indicador 33: el ahorro de la barra; el de por defecto no va en la dirección (1-dic-2026)
  if ('ahorro' in cambio) estado.ahorro = Math.round(100 * AHORRO_DEFECTO) === cambio.ahorro ? undefined : cambio.ahorro;
  actualizar();
}

function abrirCompartir() {
  const sinPeon = { ...estado, ficha: estado.ficha === 'peon' ? undefined : estado.ficha };
  const conSueldo = ingresoPeon(sueldo) ? enlaceVista({ ...estado, ficha: 'peon' }, sueldo) : null;
  // Sin el sueldo, el enlace abre también «Tu sueldo» (#tu-sueldo), desde donde se comparte (28-nov-2026)
  const sinSueldo = enlaceVista(sinPeon) + (tieneClavesSueldo(sinPeon) ? '' : ANCLA_SUELDO);
  compartir.abrir({ t, conSueldo, sinSueldo, sueldo: ingresoPeon(sueldo) });
}

function prepararBuscador() {
  let fuentes = null;
  crearBuscador({
    entrada: document.getElementById('buscador-entrada'),
    lista: document.getElementById('buscador-lista'),
    sinResultados: () => t('interfaz.buscador.sin_resultados'),
    obtenerFuentes: async (texto) => {
      fuentes ??= {
        municipios: Object.entries(territorios.municipio ?? {}).map(([codigo, nombre]) => [codigo, nombre, formasDeNombre(nombre)]),
      };
      // Las secciones, desde seis cifras (antes, códigos postales); tarea 62: su índice se pide entonces
      if (hayCifras(texto) && texto.replace(/\s/g, '').length > 5) fuentes.secciones = await prepararSecciones().catch(() => null);
      // Los códigos postales, solo cuando se escriben cifras (12-nov-2026)
      if (hayCifras(texto) && !fuentes.codigosPostales) {
        fuentes.codigosPostales = await cargarCodigosPostales(m).catch(() => null);
      }
      return fuentes;
    },
    etiqueta: (o) => (o.tipo === 'municipio' ? etiquetaMunicipio(o, territorios.provincia) : t('interfaz.ficha.seccion', { codigo: o.codigo })),
    alElegir: async (o) => {
      const cajas = await cargarCajas(m).catch(() => ({}));
      const caja = cajas.municipio?.[o.codigo.slice(0, 5)];
      // Decisión del autor (11-nov-2026): en un mapa sin sección (o sin municipio, como el 11), un
      // municipio o una sección abren la ficha del territorio de su nivel más fino que los contiene,
      // y el mapa va a él (`nivel_minimo` del manifiesto)
      const minimo = nivelMinimoDe(vista());
      if (minimo !== 'sc') {
        const destino = territorioEnNivel({ nivel: o.tipo === 'municipio' ? 'municipio' : 'sc', codigo: o.codigo }, minimo, territorios);
        elegirTerritorio(destino.nivel, destino.codigo);
        verFicha();
        return mapa.irA(cajaTerritorio(cajas, destino));
      }
      if (o.tipo === 'municipio') {
        elegirTerritorio('municipio', o.codigo);   // su ficha (tarea 26)
        verFicha();                                // a la vista (23-nov-2026; flotante, 28-nov-2026)
        return mapa.irA(caja);
      }
      elegirSeccion(o.codigo);
      verFicha();
      if (caja) {
        // Antes de mover: con «reducir movimiento» el mapa llega sin animación y avisa en el acto
        mapa.mapa.once('moveend', () => mapa.encuadrarSeccion(o.codigo));
        mapa.irA(caja);
      } else mapa.encuadrarSeccion(o.codigo);
    },
  });
}

// Tarea 53: bajo el mapa, la fecha de los datos (la de la exportación, `generado` del manifiesto),
// «Método en dos páginas», la fe de erratas y «Avisar de un error».
function pintarPie() {
  if (el.pie) el.pie.replaceChildren(...lineaTransparencia(t, { fecha: m?.generado ?? null, erratas: true }).childNodes);
}

function marcarIdioma() {
  for (const boton of el.idiomas) boton.setAttribute('aria-pressed', String(boton.dataset.idioma === estado.idioma));
}

// Menú: «Mapa», «Tu sueldo» y «Modo historia» son esta misma página en tres modos (modos.js), así que
// la entrada marcada no puede ir fija en el HTML: la del modo, con aria-current="page". Las otras
// entradas del menú cargan otra página.
function marcarMenu() {
  const activa = entradaDelMenu(modoPagina);
  for (const enlace of document.querySelectorAll('.navegacion a[data-i18n]')) {
    if (enlace.dataset.i18n === activa) enlace.setAttribute('aria-current', 'page');
    else enlace.removeAttribute('aria-current');
  }
  // Tres puertas (2-dic-2026): la del modo, marcada en la cabecera; y en el cuerpo, para que se vea su menú
  // (sitio.css: .navegacion-grupo). «Lee» no se marca nunca.
  document.body.dataset.puerta = puertaDelModo(modoPagina);
  const puerta = document.body.dataset.puerta;
  for (const p of document.querySelectorAll('.puertas [data-puerta]')) {
    if (p.dataset.puerta === puerta) p.setAttribute('aria-current', 'true');
    else p.removeAttribute('aria-current');
  }
}

// Lectores de pantalla: la ficha se rehace entera en cada repintado, y otra vez al llegar la
// evolución y el comparador, así que no es región viva (se leería varias veces). Se anuncia solo
// qué territorio es y su cifra, y solo cuando cambian.
function anunciarFicha() {
  if (!el.anuncio) return;
  const texto = ['.ficha-codigo', '.ficha-cifra'].map((s) => el.ficha.querySelector(s)?.textContent.trim()).filter(Boolean).join(': ');
  if (texto !== el.anuncio.textContent) el.anuncio.textContent = texto;
}

// Cabecera en el idioma activo, lo que traducirPagina() no alcanza: el enlace del menú a esta misma
// página (sin esto, en inglés «Map» recargaría en castellano) y la descripción de <head>.
function traducirCabecera() {
  const propio = document.querySelector('.navegacion a[data-i18n="nav.mapa"]');
  if (propio) propio.href = t.idioma === 'en' ? 'mapa.html?idioma=en' : 'mapa.html';
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('sitio.subtitulo'));
}

// Diccionario del idioma pedido; si no llega, el del otro idioma (mejor la página en la otra lengua
// que sin textos). Si no llega ninguno, lanza el error.
async function cargarIdiomaInicial() {
  try {
    return await cargarIdioma(estado.idioma);
  } catch (error) {
    console.error(error);
    const otro = estado.idioma === 'en' ? 'es' : 'en';
    const traductor = await cargarIdioma(otro);
    estado.idioma = otro;
    return traductor;
  }
}

// El idioma solo cambia cuando su diccionario ha llegado: dos pulsaciones seguidas (ES, EN, ES) no
// dejan los textos en un idioma y la dirección en otro, y un diccionario que no llega no cambia nada.
async function cambiarIdioma(idioma) {
  const yo = ++turnoIdioma;
  if (idioma === estado.idioma) return;
  let nuevo;
  try {
    nuevo = await cargarIdioma(idioma);
  } catch (error) {
    console.error(error);
    return;
  }
  if (yo !== turnoIdioma) return;
  estado.idioma = idioma;
  t = nuevo;
  traducirPagina(t);
  document.title = `${t('nav.mapa')} · ${t('sitio.titulo')}`;
  traducirCabecera();
  marcarIdioma();
  plegado?.traducir(t);
  pintarPie();
  pintarAviso();
  pintarHistoria();   // tarea 49
  if (mapa) {
    mapa.traducir(t);
    actualizar();
  } else guardarEstado(estado);
}

// Rendimiento: los índices y los valores que pintará el primer actualizar(), pedidos antes de crear el
// mapa, cuyo constructor ocupa el hilo principal (contexto WebGL) mientras llegan; datos.js los
// recuerda y cargarColumnas() los recoge sin volver a pedirlos. Solo en la entrada sin ficha ni sueldo
// (la de casi todas las visitas), cuyas series no dependen de los perfiles; con ficha o sueldo,
// actualizar() los pide como siempre. Lo que falle aquí lo vuelve a pedir y lo dice actualizar().
function precargarVista() {
  if (estado.ficha || sueldo || perfiles) return;
  try {
    perfiles = {};
    const v = vista();
    for (const nivel of ['ccaa', 'provincia', 'municipio']) {
      cargarIndice(m, nivel).catch(() => null);
      for (const serie of v.series) {
        const def = m.indicadores[serie];
        const periodo = def ? periodoPara(def, v.referencia) : null;
        if (periodo !== null) cargarValores(m, serie, nivel, periodo).catch(() => null);
      }
    }
  } catch (error) {
    console.warn('Sin precarga de la vista inicial', error);
  } finally {
    perfiles = undefined;
  }
}

async function iniciar() {
  // El modo, antes que nada: la columna lateral se ve o no desde el primer pintado (28-nov-2026)
  ponerModo(modoDeDireccion({ estado, sueldo, hash: location.hash }));
  let vistaDelEnlace = Boolean(estado.vista);
  // Tarea 49: con ?historia=…, las historias se piden a la vez que el resto (sin el fichero, sin panel)
  const pedirHistorias = estado.historia ? cargarHistorias() : null;
  try {
    t = await cargarIdiomaInicial();
  } catch (error) {
    // Sin diccionario no hay textos que pintar: se dice en las dos lenguas en vez de «Cargando el mapa…»
    console.error(error);
    if (el.cargando) el.cargando.textContent = 'No se han podido cargar los textos de la página. · The page texts could not be loaded.';
    return;
  }
  traducirPagina(t);
  document.title = `${t('nav.mapa')} · ${t('sitio.titulo')}`;
  traducirCabecera();
  marcarIdioma();
  marcarMenu();
  prepararModos();   // «Mapa» y «Tu sueldo» desde el menú (28-nov-2026)
  el.errorBoton?.addEventListener('click', () => aviso?.accion?.());
  let esperaAnuncio = null;
  new MutationObserver(() => {
    clearTimeout(esperaAnuncio);
    esperaAnuncio = setTimeout(anunciarFicha, 400);
  }).observe(el.ficha, { childList: true, subtree: true });
  for (const boton of el.idiomas) boton.addEventListener('click', () => cambiarIdioma(boton.dataset.idioma));
  flotante = crearFichaFlotante({ ficha: el.ficha, mapa: el.mapa, abierta: hayFicha, alAbrir: dejarSitioFicha, alCerrar: alCerrarFicha });   // 28-nov-2026
  prepararLeyenda();   // leyenda compacta (29-nov-2026)
  panel = crearPanelSueldo({ alCambiar: alCambiarSueldo, alCompartir: abrirCompartir });
  panel.ponerSueldo(sueldo);
  barra = crearBarraVista({ alCambiar: alCambiarVista, alExportar: exportar });
  panelHistoria = crearPanelHistoria({
    alAnterior: () => irAPaso(estado.paso - 1),
    alSiguiente: () => irAPaso(estado.paso + 1),
    alSalir: salirHistoria,
    alElegir: elegirHistoria,
  });
  plegado = prepararPlegado(document.getElementById('barra-vista'), document.getElementById('vista-plegar'), t);   // tarea 50
  pintarPie();
  compartir = crearCompartir();
  tablaVista = crearTablaVista({ dialogo: document.getElementById('tabla-vista'), origen: document.getElementById('vista-tabla') });
  document.getElementById('vista-tabla')?.addEventListener('click', abrirTabla);
  avisoImagen = crearAvisoImagen();

  try {
    m = await cargarManifiesto();
    el.ejemplo.hidden = !m.ejemplo;
    pintarPie();
    // Tarea 49: el paso pedido (el 1 sin paso) manda sobre el resto de la dirección, vista incluida;
    // si falta el fichero o la historia, fuera las dos claves y la página sigue sin panel
    if (pedirHistorias) {
      historias = await pedirHistorias;
      historiaActiva = buscarHistoria(historias, estado.historia);
      if (historiaActiva) {
        ponerPaso(estado.paso);
        vistaDelEnlace = true;
      } else {
        // No se calla: quien llega por el menú «Modo historia» ve por qué solo hay mapa
        avisar({ tipo: 'historia', clave: 'interfaz.historia.no_disponible', boton: 'interfaz.compartir.cerrar', accion: () => avisar(null) });
        estado.historia = undefined;
        estado.paso = undefined;
        ponerModo(modoDeDireccion({ estado, sueldo, hash: location.hash }), { pintar: false });
      }
    }
    // Sin `mapa=` (o con uno que no existe), el del modo: «Mapa», el alquiler mensual; «Tu sueldo», el sueldo necesario
    if (!m.mapas[estado.mapa]) {
      estado.mapa = mapaPorDefecto(modoPagina, m.mapas);
      mapaElegido = false;
    }
    prepararTeselas(m);   // rendimiento: la cabecera del PMTiles, sin esperar al mapa
    colores = coloresMapa();
    contornos = coloresContorno();
    colorPlaca = getComputedStyle(document.documentElement).getPropertyValue('--color-placa').trim();

    const pedirSalarios = cargarSalarios(m).catch((error) => { console.error(error); return null; });
    const pedirGastos = cargarOtrosGastos(m);   // otros gastos de vivienda (12-nov-2026); null sin fichero
    const pedirLineas = cargarLineasResidual(m);   // tarea 65: líneas de ingreso residual; null sin fichero
    // Tarea 62: las secciones, ya desde el principio solo si se sabe que hacen falta (sección elegida
    // o con que comparar, «¿te llega?» con un sueldo o una ficha, vista o paso con zoom de secciones)
    const zoomInicial = estado.vista ? textoAVista(estado.vista).zoom : 0;
    const pedirSeccionesYa = zoomSecciones(m) <= 0 || Boolean(estado.seccion) || esSeccion(estado.comparar)
      || Boolean(sueldo) || Boolean(estado.ficha) || zoomInicial >= zoomSecciones(m);
    precargarVista();   // rendimiento: los valores del primer actualizar(), antes de crear el mapa
    [, territorios, perfiles, mapa] = await Promise.all([
      pedirSeccionesYa ? prepararSecciones() : null,
      cargarTerritorios(m),
      cargarPerfiles(m),
      crearMapa({
        contenedor: el.mapa,
        manifiesto: m,
        vista: estado.vista ? textoAVista(estado.vista) : null,
        t,
        alPulsar,
        alPulsarSinSeccion,
        alPulsarTerritorio,
        etiqueta: document.getElementById('mapa-etiqueta'),
        etiquetaDe,
        alMover: (mp) => {
          estado.vista = vistaATexto(mp);
          guardarEstado(estado);
          if (mapa) {
            avisarMapa();
            leyendaAEscala();   // tarea 51
            seguirCentro();     // escala relativa y superficie típica sin ficha: el municipio del centro
          }
        },
      }),
    ]);
    mapa.ponerHueco(huecoFicha);   // ficha flotante: encuadrar en lo que se ve (28-nov-2026)
    salarios = await pedirSalarios;
    otrosGastos = await pedirGastos;
    if (!otrosGastos) estado.gastos = undefined;
    lineasResidual = await pedirLineas;   // tarea 65; sin fichero, la regla del porcentaje
    if (!lineasResidual) { estado.regla = undefined; estado.linea = undefined; }
    if (estado.seccion || esSeccion(estado.comparar)) await prepararSecciones();
    // Tarea 62: al acercar el mapa hasta las secciones, su índice y sus valores
    mapa.mapa.on('zoom', () => {
      if (secciones || pedirSecciones || mapa.mapa.getZoom() < zoomSecciones(m)) return;
      prepararSecciones().then(() => actualizar(), () => actualizar());   // si falla, actualizar() lo reintenta y lo dice
    });

    if (estado.ficha === 'peon' ? !ingresoPeon(sueldo) : estado.ficha && !perfiles[estado.ficha]) estado.ficha = undefined;
    if (estado.seccion && !indice?.has(estado.seccion)) estado.seccion = undefined;
    // Territorio elegido (tarea 26): solo sin sección, en un nivel que el mapa pinta y con un código de su índice
    let terr = estado.seccion ? null : leerTerritorio(estado.territorio);
    if (terr && (!mapa.niveles.includes(terr.nivel) || !(await cargarIndice(m, terr.nivel).catch(() => null))?.includes(terr.codigo))) terr = null;
    estado.territorio = terr ? territorioATexto(terr.nivel, terr.codigo) : undefined;
    // Con qué comparar: otra sección, solo con sección; un nivel, el que contiene lo elegido o, sin
    // nada elegido, el que se aplicará a la sección que se pulse (casilla «Mudanza» de la portada)
    if (esSeccion(estado.comparar) ? !estado.seccion || !indice?.has(estado.comparar)
      : terr && !nivelesSuperiores(terr.nivel).includes(estado.comparar)) estado.comparar = undefined;
    if (estado.seccion) mapa.seleccionar(estado.seccion);
    if (terr) mapa.seleccionarTerritorio(terr);
    if (esSeccion(estado.comparar)) mapa.comparar(estado.comparar);
    prepararBuscador();
    // En una pantalla estrecha, con recorrido, la leyenda empieza plegada (deja sitio al paso)
    if (historiaActiva && esPantallaEstrecha()) plegarLeyenda(el.leyenda);
    pintarHistoria();   // tarea 49: el panel, antes de esperar a los datos del mapa
    if (historiaActiva) {
      mostrarHistoria(el.barra);
      encuadrarPaso({ animar: false });   // la vista del paso, a un lado de la ficha (29-nov-2026)
    }
    await actualizar();
    mapa.mapa.once('idle', () => { cargaInicial = false; mostrarCarga(false); seguirCentro(); });   // tarea 51: ya pintado
    // Sin vista en el enlace (desde la portada: el dado o el buscador), el mapa va a lo elegido
    if (!vistaDelEnlace && (estado.seccion || terr)) {
      const cajas = await cargarCajas(m).catch(() => ({}));
      if (estado.seccion) {
        const caja = cajas.municipio?.[estado.seccion.slice(0, 5)];
        const codigo = estado.seccion;
        if (caja) {
          mapa.mapa.once('moveend', () => mapa.encuadrarSeccion(codigo));   // antes de mover (ver el buscador)
          mapa.irA(caja);
        } else mapa.encuadrarSeccion(codigo);
      } else mapa.irA(cajaTerritorio(cajas, terr));
    }
  } catch (error) {
    cargaInicial = false;
    mostrarCarga(false);
    fichaError(el.ficha, { t, error });
    // También sobre el mapa: en una pantalla estrecha la ficha queda debajo y no se vería
    avisar({ tipo: 'arranque', clave: 'interfaz.error_carga', boton: 'interfaz.reintentar', accion: () => location.reload() });
  }
}

iniciar();
