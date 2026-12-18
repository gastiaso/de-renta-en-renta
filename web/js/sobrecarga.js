// Sección «Sobrecarga» (sobrecarga.html, v0.0): un solo mapa de Europa con MapLibre que cambia de
// escala según el corte, «la escalera», la serie y los desgloses de España, el módulo de acceso y
// la caja de método. El mapa, la escalera, la tabla de comunidades y los desgloses cambian con la
// medida: la sobrecarga (22), el riesgo de pobreza tras los gastos de vivienda (24; tarea 65, parte B) y las
// comparativas europeas (56 a 59; decisiones del autor del 18-dic-2026: la población en alquiler, los jóvenes que viven
// con sus padres, la edad de emancipación y la vivienda social en alquiler), estas con sus textos en
// sobrecarga.medidas.<medida>. Datos: datos/sobrecarga/ (R/web_sobrecarga.R y R/web_sobrecarga_comparativas.R); lógica
// sin DOM en sobrecarga_datos.js.
//
// El mapa no lleva teselas de fondo: el mar es el color de fondo y la tierra, las geometrías NUTS
// de GISCO (© EuroGeographics para los límites administrativos), en la proyección de Europa de
// Eurostat (ver R/web_sobrecarga.R). Los valores van como estado de cada territorio
// (feature-state) y el color sale de una expresión de estilo, como en el explorador.

import * as maplibregl from 'maplibre-gl';
import { cargarIdioma, traducirPagina } from './i18n.js';
import { rampaDeCss, pasosDeRampa } from './colores.js';
import { ordenNatural } from './nombres.js';
import * as S from './sobrecarga_datos.js';

const css = (nombre) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
const $ = (id) => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';

let t;                      // traductor del idioma activo
let datos;                  // sobrecarga.json
let estado;                 // { idioma, medida, corte, grupo, anio, geo }
let anioTotal;              // último año elegido con toda la población (para volver a él)
let anioDesgloses;          // ola de los desgloses de España
let escaleraCompleta = false;
let mapa;
let mapaListo;
let atribucion;
let popup;
let versionPintada = null;
let turno = 0;
let anchoSerie = 0;         // ancho con que se dibujó la serie (se redibuja si cambia)
const geometrias = new Map(); // versión NUTS → promesa del GeoJSON

// Crea un elemento con atributos e hijos (texto siempre con textContent: los nombres son datos).
function el(etiqueta, atributos = {}, ...hijos) {
  const e = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') e.setAttribute('style', v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const h of hijos.flat()) {
    if (h === null || h === undefined || h === false) continue;
    e.append(h instanceof Node ? h : document.createTextNode(String(h)));
  }
  return e;
}

function svg(etiqueta, atributos = {}, texto = null) {
  const e = document.createElementNS(SVG, etiqueta);
  for (const [k, v] of Object.entries(atributos)) if (v !== null && v !== undefined) e.setAttribute(k, String(v));
  if (texto !== null) e.textContent = texto;
  return e;
}

const vista = () => S.vistaDe(datos, estado);
const esc = (fila) => S.valorDe(fila, datos.escala);
const unidad = () => S.unidadDe(datos, estado.medida);
const pct = (v) => S.cifra(v, t, unidad());   // en la unidad de la medida: «26,4 %» o «30,2 años»
const nombre = (geo, opciones) => S.nombreDe(geo, datos, t, ordenNatural, opciones);
const conf = () => S.confMedida(datos, estado.medida);
const pobreza = () => estado.medida === 'pobreza';
const comparativa = () => S.esComparativa(estado.medida);
// Texto propio de una comparativa europea (sobrecarga.medidas.<medida>.<clave>)
const tm = (clave, parametros) => t(`sobrecarga.medidas.${estado.medida}.${clave}`, parametros);
const tieneTm = (clave) => comparativa() && t.existe(`sobrecarga.medidas.${estado.medida}.${clave}`);
// Vista sin países: la pobreza tras la vivienda por tenencia (Eurostat no la publica por tenencia).
// Por edad, la pobreza va como la sobrecarga: países de Eurostat (ilc_li45) y comunidades agrupadas.
const soloEspana = (v) => pobreza() && v.corte === 'tenencia';
const olas = () => ({ desde: conf().olas?.agrupadas?.[0], hasta: conf().olas?.agrupadas?.[1] });
// Olas de las comunidades de una vista de las comparativas (las agrupadas llevan `olas`: [desde, hasta])
const olasVista = (v) => (v.olas ? { desde: v.olas[0], hasta: v.olas[1] } : olas());
// Marcas de Eurostat con su significado: «b (ruptura de serie), u (poca fiabilidad)»
const textoMarcas = (bandera) => S.marcasDe(bandera)
  .map((l) => (t.existe(`sobrecarga.marcas.${l}`) ? `${l} (${t(`sobrecarga.marcas.${l}`)})` : l)).join(', ');
const marca = (bandera) => (S.marcasDe(bandera).length
  ? el('sup', { class: 'sc-marca', title: textoMarcas(bandera) }, S.marcasDe(bandera).join('')) : null);

// --- Arranque -----------------------------------------------------------------------------------

async function iniciar() {
  estado = S.leerEstado(location.search);
  t = await cargarIdioma(estado.idioma);
  traducir();
  for (const boton of document.querySelectorAll('[data-idioma]')) {
    boton.addEventListener('click', () => cambiarIdioma(boton.dataset.idioma));
  }
  try {
    const respuesta = await fetch(S.RUTA_DATOS);
    if (!respuesta.ok) throw new Error(`${S.RUTA_DATOS}: ${respuesta.status}`);
    datos = await respuesta.json();
  } catch (error) {
    console.error(error);
    const aviso = $('sc-estado');
    aviso.removeAttribute('data-i18n');
    aviso.textContent = t('sobrecarga.error_carga');
    aviso.classList.add('sc-estado-error');
    return;
  }
  estado = S.leerEstado(location.search, datos);
  anioTotal = estado.corte === 'total' ? estado.anio : S.ultimoAnio(datos, estado.medida);
  anioDesgloses = Math.max(...S.olasAnuales(datos, estado.medida));
  $('sc-estado').hidden = true;
  $('sc-contenido').hidden = false;
  $('sc-escalera-modo').addEventListener('click', () => {
    escaleraCompleta = !escaleraCompleta;
    pintarEscalera();
  });
  crearMapa();
  pintarTodo();
  new ResizeObserver(() => {
    if (Math.abs($('sc-serie').clientWidth - anchoSerie) > 24) pintarSerie();
  }).observe($('sc-serie'));
  // Un ancla del enlace (la casilla de la portada que lleva al módulo de acceso, #sc-acceso-titulo)
  // apunta a contenido que estaba oculto mientras cargaban los datos: se baja hasta ella ahora.
  const ancla = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  if (ancla) ancla.scrollIntoView();
}

function traducir() {
  traducirPagina(t);
  document.title = t('sobrecarga.titulo_pagina');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('sobrecarga.descripcion'));
  for (const boton of document.querySelectorAll('[data-idioma]')) {
    boton.setAttribute('aria-pressed', String(boton.dataset.idioma === estado.idioma));
  }
  // Enlaces a las otras páginas (la portada y el mapa, mapa.html) con el idioma activo
  for (const enlace of document.querySelectorAll('[data-enlace]')) {
    enlace.href = `${enlace.dataset.pagina ?? './'}${estado.idioma === 'en' ? '?idioma=en' : ''}${enlace.dataset.enlace}`;
  }
  // Y el del menú a esta misma página: sin el idioma, en inglés recargaría en castellano
  const propio = document.querySelector('.navegacion a[aria-current="page"]');
  if (propio) propio.href = `sobrecarga.html${estado.idioma === 'en' ? '?idioma=en' : ''}`;
}

async function cambiarIdioma(idioma) {
  if (idioma === estado.idioma) return;
  estado.idioma = idioma;
  t = await cargarIdioma(idioma);
  traducir();
  if (!datos) return;
  if (mapa && atribucion) {
    mapa.removeControl(atribucion);
    atribucion = new maplibregl.AttributionControl({ compact: true, customAttribution: t('sobrecarga.mapa.licencia') });
    mapa.addControl(atribucion, 'bottom-right');
  }
  pintarTodo();
}

function guardarEstado() {
  const nueva = S.consulta(estado, datos);
  if (nueva !== location.search) history.replaceState(null, '', `${location.pathname}${nueva}`);
}

function pintarTodo() {
  // El mapa se nombra por la medida que enseña (23-nov-2026): la sobrecarga o la pobreza tras la vivienda
  document.getElementById('sc-mapa')?.setAttribute('aria-label', comparativa() ? tm('region')
    : t(pobreza() ? 'sobrecarga.mapa.region_pobreza' : 'sobrecarga.mapa.region'));
  pintarControles();
  pintarCifras();
  pintarCabeceraMapa();
  pintarLeyenda();
  pintarMapa();
  pintarDetalle();
  pintarComunidades();
  pintarEscalera();
  pintarSerie();
  pintarDesgloses();
  pintarAcceso();
  guardarEstado();
}

// --- Controles ----------------------------------------------------------------------------------

function botones(contenedor, opciones, alElegir) {
  contenedor.replaceChildren(...opciones.map((o) => el('button', {
    type: 'button', 'aria-pressed': String(Boolean(o.activo)), disabled: o.desactivado || null, title: o.titulo ?? null,
    onclick: () => alElegir(o.valor),
  }, o.texto)));
}

// Año de la encuesta como deslizador (decisión del autor, 28-nov-2026: «que sea un slider en lugar de
// cajas»): un <input type="range"> por posiciones, porque los años de una medida pueden no ser
// seguidos, con el año elegido al lado y las marcas de los años debajo. Se crea una vez y después se
// actualiza en su sitio (rehacerlo en cada pintado le quitaría el foco a quien lo mueve con el
// teclado); por eso la función que elige se guarda aparte y se renueva en cada llamada. Elige al
// moverlo (evento input), como los botones al pulsarlos.
const eligeDeslizador = new WeakMap();

function deslizador(contenedor, anios, valor, alElegir, { etiqueta = null, desactivado = false } = {}) {
  eligeDeslizador.set(contenedor, alElegir);
  const clave = anios.join(',');
  let rango = contenedor.querySelector('input[type="range"]');
  if (!rango || contenedor.dataset.anios !== clave) {
    const id = `${contenedor.id}-rango`;
    const ultimo = Math.max(anios.length - 1, 1);
    rango = el('input', { type: 'range', id, min: 0, max: Math.max(anios.length - 1, 0), step: 1 });
    rango.addEventListener('input', () => eligeDeslizador.get(contenedor)?.(anios[Number(rango.value)]));
    contenedor.className = 'sc-deslizador';
    contenedor.dataset.anios = clave;
    contenedor.style.setProperty('--anios', String(anios.length));   // el ancho crece con los años
    contenedor.classList.toggle('sc-deslizador-muchos', anios.length > 6);
    contenedor.replaceChildren(
      el('div', { class: 'sc-deslizador-fila' }, rango, el('output', { class: 'sc-deslizador-valor', for: id, 'aria-hidden': 'true' })),
      el('div', { class: 'sc-deslizador-marcas', 'aria-hidden': 'true' },
        anios.map((a, i) => el('span', { style: `--pos:${(i / ultimo).toFixed(4)}` }, String(a)))),
    );
  }
  let i = anios.indexOf(valor);
  if (i < 0) i = anios.length - 1;
  rango.value = String(i);
  rango.disabled = desactivado;
  rango.setAttribute('aria-valuetext', String(anios[i] ?? ''));
  if (etiqueta) rango.setAttribute('aria-label', etiqueta);
  contenedor.querySelector('.sc-deslizador-valor').textContent = String(anios[i] ?? '');
  contenedor.querySelectorAll('.sc-deslizador-marcas span').forEach((s, k) => s.classList.toggle('sc-deslizador-elegido', k === i));
}

function elegir(corte, grupo) {
  if (grupo === 'total') {
    if (estado.corte !== corte) return;
    Object.assign(estado, { corte: 'total', grupo: 'total', anio: anioTotalEn(conf()) });
  } else {
    Object.assign(estado, { corte, grupo, anio: conf().anio_desgloses });
  }
  pintarTodo();
}

// Año de toda la población en la medida de `c` (conf()): el último elegido, si esa medida lo tiene; si
// no, su último año. `anioTotal` no se reescribe: al volver a la medida que lo tiene, se recupera
// (revisión del 17-nov-2026: de la pobreza en 2018 a la sobrecarga, que empieza en 2021, y vuelta).
const anioTotalEn = (c) => (c.anios.includes(anioTotal) ? anioTotal : S.ultimoAnio(datos, estado.medida));

// Cambio de medida: se conservan el corte y el grupo si la otra medida los tiene; si no, toda la
// población. El año de toda la población, si la otra medida no lo tiene, pasa al último sin olvidar el
// elegido (anioTotalEn()).
function elegirMedida(medida) {
  if (medida === estado.medida) return;
  estado.medida = medida;
  const c = conf();
  if (estado.corte !== 'total' && !S.gruposCon(datos, estado.corte, medida).includes(estado.grupo)) {
    Object.assign(estado, { corte: 'total', grupo: 'total' });
  }
  estado.anio = estado.corte === 'total' ? anioTotalEn(c) : c.anio_desgloses;
  if (!S.olasAnuales(datos, medida).includes(anioDesgloses)) anioDesgloses = Math.max(...S.olasAnuales(datos, medida));
  pintarTodo();
}

function pintarControles() {
  const medidas = S.medidasCon(datos);
  $('sc-medida-grupo').hidden = medidas.length < 2;
  botones($('sc-medida'), medidas.map((m) => ({
    valor: m, texto: t(`sobrecarga.controles.medidas.${m}`), activo: m === estado.medida,
  })), elegirMedida);
  const opcionesDe = (corte, textoTodos) => [
    { valor: 'total', texto: t(textoTodos), activo: estado.corte !== corte },
    ...S.gruposCon(datos, corte, estado.medida).map((g) => ({
      valor: g, texto: t(`sobrecarga.controles.grupos.${g}`), titulo: t(`vocabulario.${corte}.${g}`),
      activo: estado.corte === corte && estado.grupo === g,
    })),
  ];
  // «Todos»: el de la medida si lo tiene (los jóvenes: de 18 a 34 años; la población en alquiler: en alquiler)
  const todos = (k) => (tieneTm(k) ? `sobrecarga.medidas.${estado.medida}.${k}` : `sobrecarga.controles.${k}`);
  botones($('sc-tenencia'), opcionesDe('tenencia', todos('toda_poblacion')), (g) => elegir('tenencia', g));
  $('sc-tenencia-grupo').hidden = !S.gruposCon(datos, 'tenencia', estado.medida).length;
  botones($('sc-edad'), opcionesDe('edad', todos('todas_edades')), (g) => elegir('edad', g));
  $('sc-edad-grupo').hidden = !S.gruposCon(datos, 'edad', estado.medida).length;   // sin grupos de edad, sin el selector
  // Grado de urbanización (18-nov-2026): solo la sobrecarga lo trae en el mapa
  botones($('sc-urbanizacion'), opcionesDe('urbanizacion', 'sobrecarga.controles.todos_grados'), (g) => elegir('urbanizacion', g));
  $('sc-urbanizacion-grupo').hidden = !S.gruposCon(datos, 'urbanizacion', estado.medida).length;
  const total = estado.corte === 'total';
  // Con un solo año (la vivienda social: el último de cada país), sin deslizador
  $('sc-anio').closest('fieldset').hidden = conf().anios.length < 2;
  // Con un desglose elegido, el año es el de los desgloses y el deslizador se queda quieto (la nota lo dice)
  deslizador($('sc-anio'), conf().anios, estado.anio, (a) => {
    if (!total || a === estado.anio) return;
    estado.anio = anioTotal = a;
    pintarTodo();
  }, { etiqueta: t('sobrecarga.controles.anio'), desactivado: !total });
  if (comparativa()) {
    const notasC = [tm('nota_controles', { anio: estado.anio })];
    if (!total) notasC.push(tm('nota_desglose', { anio: conf().anio_desgloses, ...olasVista(vista()) }));
    $('sc-nota-controles').textContent = notasC.join(' ');
    return;
  }
  const notas = [t('sobrecarga.controles.nota_rentas', { anio: estado.anio, anterior: estado.anio - 1 })];
  if (pobreza()) {
    const umbral = S.umbralDe(datos, estado.anio);
    if (umbral !== null) notas.push(t('sobrecarga.controles.nota_pobreza', { umbral: t.numero(umbral), anio: estado.anio }));
  }
  const notaDesglose = !pobreza() ? 'sobrecarga.controles.nota_desglose'
    : (estado.corte === 'edad' ? 'sobrecarga.controles.nota_desglose_pobreza_edad' : 'sobrecarga.controles.nota_desglose_pobreza');
  if (!total) notas.push(t(notaDesglose, { anio: conf().anio_desgloses, ...olas() }));
  $('sc-nota-controles').textContent = notas.join(' ');
}

function pintarCifras() {
  const v = vista();
  const cifra = (clase, etiqueta, fila, nota) => [
    el('div', { class: `sc-cifra ${clase}` },
      el('dt', {}, etiqueta),
      el('dd', {}, pct(esc(fila))),
      nota ? el('dd', { class: 'sc-cifra-nota' }, nota) : null),
  ];
  // De dónde sale cada cifra: la muestra de la ECV, Eurostat o la OCDE (con el año de su dato)
  const origen = (fila) => (fila.n ? t('sobrecarga.cifras.muestra', { n: t.numero(fila.n) })
    : fila.fuente?.startsWith('ocde') ? t(fila.a ? 'sobrecarga.cifras.ocde_anio' : 'sobrecarga.cifras.ocde', { anio: fila.a })
      : t('sobrecarga.cifras.eurostat'));
  // España y la UE-27; con la vivienda social, las medias de la OCDE (la de sus países de la UE y la de todos)
  const referencias = [['ES', 'sc-cifra-espana', 'espana'], ['EU27_2020', 'sc-cifra-ue', 'ue27'],
    ['EU_OCDE', 'sc-cifra-ue', 'ue_ocde'], ['OCDE', 'sc-cifra-ue', 'ocde_media']];
  $('sc-cifras').replaceChildren(...referencias.flatMap(([geo, clase, clave]) => {
    const fila = S.referencia(v, geo);
    return fila ? cifra(clase, t(`sobrecarga.cifras.${clave}`), fila, origen(fila)) : [];
  }));
}

// --- Mapa ---------------------------------------------------------------------------------------

function crearMapa() {
  const [o, s, e, n] = datos.limites;
  const margen = Math.max(e - o, n - s) * 0.15;
  mapa = new maplibregl.Map({
    container: 'sc-mapa',
    style: { version: 8, sources: {}, layers: [{ id: 'mar', type: 'background', paint: { 'background-color': css('--color-mar') } }] },
    bounds: datos.limites,
    fitBoundsOptions: { padding: 8 },
    maxBounds: [o - margen, s - margen, e + margen, n + margen],
    renderWorldCopies: false,
    attributionControl: false,
    cooperativeGestures: true,       // en una página que se desplaza, la rueda sola no amplía el mapa
    dragRotate: false,
    pitchWithRotate: false,
    maxPitch: 0,
    locale: {
      'NavigationControl.ZoomIn': t('sobrecarga.mapa.acercar'),
      'NavigationControl.ZoomOut': t('sobrecarga.mapa.alejar'),
      'AttributionControl.ToggleAttribution': t('interfaz.mapa.atribucion'),   // 23-nov-2026: no en inglés
      'Map.Title': t('sobrecarga.mapa.lienzo'),
      'CooperativeGesturesHandler.WindowsHelpText': t('sobrecarga.mapa.gesto_windows'),
      'CooperativeGesturesHandler.MacHelpText': t('sobrecarga.mapa.gesto_mac'),
      'CooperativeGesturesHandler.MobileHelpText': t('sobrecarga.mapa.gesto_movil'),
    },
  });
  mapa.touchZoomRotate.disableRotation();
  mapa.keyboard.disableRotation();
  mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  atribucion = new maplibregl.AttributionControl({ compact: true, customAttribution: t('sobrecarga.mapa.licencia') });
  mapa.addControl(atribucion, 'bottom-right');
  popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, className: 'sc-popup', offset: 12, maxWidth: '280px' });
  // Las capas se añaden en cuanto el estilo (solo el fondo) está listo, sin esperar a «load», que
  // espera también a los trabajadores de MapLibre; la geometría ya se está descargando.
  cargarGeometria(vista().nuts);
  mapaListo = new Promise((resolver) => {
    if (mapa.isStyleLoaded()) resolver();
    else mapa.once('style.load', resolver);
  }).then(anadirCapas);
}

// Trama de líneas finas de placa sobre el color del tramo: horizontales para el dato de un nivel
// más grueso (país o NUTS 1) y diagonales para la muestra pequeña (como .muestra-pequena).
function trama(diagonal) {
  const lado = 12;
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = lado;
  const ctx = lienzo.getContext('2d');
  ctx.strokeStyle = css('--color-placa');
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (diagonal) {
    for (const d of [-lado, 0, lado]) { ctx.moveTo(d, lado); ctx.lineTo(d + lado, 0); }
  } else {
    for (const y of [1, 1 + lado / 2]) { ctx.moveTo(0, y); ctx.lineTo(lado, y); }
  }
  ctx.stroke();
  return ctx.getImageData(0, 0, lado, lado);
}

function coloresTramos(tramos) {
  const rampa = rampaDeCss();
  return pasosDeRampa(tramos, rampa.length).map((i) => rampa[i]);
}

function anadirCapas() {
  const tinta = css('--color-tinta');
  const fuera = css('--color-fuera');
  mapa.addSource('nuts', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, promoteId: 'id' });
  mapa.addImage('trama-grueso', trama(false), { pixelRatio: 2 });
  mapa.addImage('trama-muestra', trama(true), { pixelRatio: 2 });
  const region = ['==', ['get', 'tipo'], 'region'];
  const paises = ['all', region, ['==', ['get', 'nivel'], 0]];
  const ninguno = ['in', ['get', 'id'], ['literal', []]];
  // Seis tramos como mucho (cinco cortes): el color y el contorno de cada uno, por su número
  const colores = coloresTramos(6);
  const porTramo = (valores, otro) => ['match', ['coalesce', ['feature-state', 'tramo'], -1],
    ...valores.flatMap((c, i) => [i, c]), otro];
  mapa.addLayer({ id: 'tierra', type: 'fill', source: 'nuts', filter: paises, paint: { 'fill-color': fuera } });
  mapa.addLayer({ id: 'relleno', type: 'fill', source: 'nuts', filter: ninguno, paint: { 'fill-color': porTramo(colores, fuera) } });
  mapa.addLayer({ id: 'trama-grueso', type: 'fill', source: 'nuts', filter: ninguno, paint: { 'fill-pattern': 'trama-grueso' } });
  mapa.addLayer({ id: 'trama-muestra', type: 'fill', source: 'nuts', filter: ninguno, paint: { 'fill-pattern': 'trama-muestra' } });
  mapa.addLayer({
    id: 'contorno', type: 'line', source: 'nuts', filter: ninguno,
    paint: { 'line-color': tinta, 'line-width': 0.5 },   // tinta en todos los tramos (1-dic-2026: ninguna línea blanca)
  });
  mapa.addLayer({ id: 'fronteras', type: 'line', source: 'nuts', filter: paises, paint: { 'line-color': tinta, 'line-width': 0.9 } });
  mapa.addLayer({
    id: 'recuadros', type: 'line', source: 'nuts', filter: ['==', ['get', 'tipo'], 'recuadro'],
    paint: { 'line-color': tinta, 'line-width': 1.2 },
  });
  mapa.addLayer({ id: 'seleccion-halo', type: 'line', source: 'nuts', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': tinta, 'line-width': 5, 'line-opacity': 0.45 } });
  mapa.addLayer({ id: 'seleccion', type: 'line', source: 'nuts', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': tinta, 'line-width': 2 } });

  mapa.on('mousemove', 'relleno', (e) => {
    const geo = e.features?.[0]?.properties?.id;
    const fila = geo && vista().filas.find((f) => f.geo === geo);
    if (!fila) return;
    mapa.getCanvas().style.cursor = 'pointer';
    popup.setLngLat(e.lngLat).setDOMContent(el('div', {},
      el('b', {}, nombre(geo)), el('br'),
      `${pct(esc(fila))}${fila.puesto ? ` · ${t('sobrecarga.detalle.puesto', { p: fila.puesto, n: S.puestos(vista()) })}` : ''}`,
    )).addTo(mapa);
  });
  mapa.on('mouseleave', 'relleno', () => {
    mapa.getCanvas().style.cursor = '';
    popup.remove();
  });
  mapa.on('click', 'relleno', (e) => {
    const geo = e.features?.[0]?.properties?.id;
    if (geo) seleccionar(geo);
  });
}

function cargarGeometria(version) {
  if (!geometrias.has(version)) {
    geometrias.set(version, fetch(datos.geometrias[version]).then((r) => {
      if (!r.ok) throw new Error(`${datos.geometrias[version]}: ${r.status}`);
      return r.json();
    }));
  }
  return geometrias.get(version);
}

async function pintarMapa() {
  const mio = ++turno;
  const v = vista();
  await mapaListo;
  const geojson = await cargarGeometria(v.nuts);
  if (mio !== turno) return;   // otra vista más reciente
  if (versionPintada !== v.nuts) {
    mapa.getSource('nuts').setData(geojson);
    versionPintada = v.nuts;
  }
  mapa.removeFeatureState({ source: 'nuts' });
  const cortes = S.cortesDe(datos, v.grupo, estado.medida);
  const ids = [];
  for (const fila of S.pintables(v)) {
    ids.push(fila.geo);
    const tramo = S.tramoDe(esc(fila), cortes);
    if (tramo !== null) mapa.setFeatureState({ source: 'nuts', id: fila.geo }, { tramo });
  }
  const filtro = ['in', ['get', 'id'], ['literal', ids]];
  mapa.setFilter('relleno', filtro);
  mapa.setFilter('contorno', filtro);
  mapa.setFilter('trama-grueso', ['in', ['get', 'id'], ['literal', S.conTramaGruesa(v)]]);
  mapa.setFilter('trama-muestra', ['in', ['get', 'id'], ['literal', S.conMuestraPequena(v)]]);
  marcarSeleccion();
  pintarNotaMapa(geojson);
}

function marcarSeleccion() {
  if (!mapa?.getLayer('seleccion')) return;
  const filtro = ['==', ['get', 'id'], estado.geo ?? ''];
  mapa.setFilter('seleccion', filtro);
  mapa.setFilter('seleccion-halo', filtro);
}

function seleccionar(geo) {
  estado.geo = estado.geo === geo ? null : geo;
  marcarSeleccion();
  pintarDetalle();
  pintarEscalera();
  guardarEstado();
}

function pintarCabeceraMapa() {
  const v = vista();
  const total = v.corte === 'total';
  if (comparativa()) {
    const conComunidades = v.filas.some((f) => f.bloque === 'comunidad');
    $('sc-mapa-titulo').textContent = t(conComunidades ? 'sobrecarga.mapa.titulo_paises' : 'sobrecarga.mapa.titulo_solo_paises');
    $('sc-mapa-fuente').textContent = tm(total ? 'fuente_mapa' : 'fuente_mapa_grupo', { anio: v.anio, ...olasVista(v) });
    return;
  }
  if (pobreza() && v.corte !== 'edad') {
    // Eurostat publica la pobreza tras la vivienda solo por país y sin tenencia (por edad, como la sobrecarga)
    $('sc-mapa-titulo').textContent = t(total ? 'sobrecarga.mapa.titulo_paises' : 'sobrecarga.mapa.titulo_pobreza_tenencia');
    $('sc-mapa-fuente').textContent = t(total ? 'sobrecarga.mapa.fuente_pobreza' : 'sobrecarga.mapa.fuente_pobreza_tenencia',
      { anio: v.anio, ...olas() });
    return;
  }
  $('sc-mapa-titulo').textContent = t(total ? 'sobrecarga.mapa.titulo_regiones' : 'sobrecarga.mapa.titulo_paises');
  const conIne = v.filas.some((f) => f.fuente === 'ine_ecv');
  const tabla = v.filas.find((f) => f.tabla && f.bloque === 'europa')?.tabla ?? '';
  $('sc-mapa-fuente').textContent = total
    ? t(conIne ? 'sobrecarga.mapa.fuente_regiones' : 'sobrecarga.mapa.fuente_regiones_eurostat', { anio: v.anio })
    : t('sobrecarga.mapa.fuente_paises', { tabla, anio: v.anio, ...olas() });
}

// Nota bajo el mapa: qué publica Eurostat en cada caso y qué territorios de la escalera no tienen
// geometría en el mapa.
function pintarNotaMapa(geojson) {
  const v = vista();
  const ids = new Set(geojson.features.map((f) => f.properties.id));
  const sinMapa = S.pintables(v).filter((f) => !ids.has(f.geo)).map((f) => nombre(f.geo));
  const clave = pobreza()
    ? ({ total: 'sobrecarga.mapa.nota_pobreza', edad: 'sobrecarga.mapa.nota_pobreza_edad' }[v.corte] ?? 'sobrecarga.mapa.nota_pobreza_tenencia')
    : (v.corte === 'total' ? 'sobrecarga.mapa.nota_regiones' : 'sobrecarga.mapa.nota_paises');
  const partes = [comparativa() ? tm(v.corte === 'total' ? 'nota_mapa' : 'nota_mapa_grupo', olasVista(v)) : t(clave, olas())];
  if (sinMapa.length) partes.push(t('sobrecarga.mapa.sin_mapa', { lista: sinMapa.join(', ') }));
  $('sc-nota-mapa').textContent = partes.join(' ');
}

function pintarLeyenda() {
  const v = vista();
  const cortes = S.cortesDe(datos, v.grupo, estado.medida);
  const colores = coloresTramos(cortes.length + 1);
  const etiquetas = S.etiquetasTramos(cortes, t, t.numero, unidad());
  const muestra = (clase, estilo = null) => el('span', { class: `sc-muestra ${clase}`, style: estilo, 'aria-hidden': 'true' });
  const items = etiquetas.map((texto, i) => el('li', {}, muestra('', `background:${colores[i]}`), texto));
  items.push(el('li', {}, muestra('sc-muestra-sin-dato'), t('sobrecarga.leyenda.sin_dato')));
  if (S.conTramaGruesa(v).length) items.push(el('li', {}, muestra('sc-muestra-grueso'), t('sobrecarga.leyenda.grueso')));
  if (S.conMuestraPequena(v).length) items.push(el('li', {}, muestra('sc-muestra-pequena'), t('sobrecarga.leyenda.muestra')));
  $('sc-leyenda').replaceChildren(
    el('p', { class: 'sc-leyenda-titulo' }, comparativa() ? tm('leyenda_titulo') : t('sobrecarga.leyenda.titulo')),
    el('ul', { class: 'sc-leyenda-lista' }, items),
  );
}

// --- Territorio elegido -------------------------------------------------------------------------

// Bajo el puesto, en letra de nota (decisión del autor, 12-nov-2026): el orden no tiene márgenes de
// error (las cifras van sin intervalos) y sale de la lista de la vista (R/web_sobrecarga.R): con toda
// la población, todos los territorios del mismo año de encuesta (armar_escalera()); con tenencia o
// edad, los países y España con el último año y las comunidades con las olas agrupadas de la ECV (la
// pobreza por tenencia, sin países).
const notaPuesto = (v) => {
  // Las comparativas: la vivienda social, cada país con su año; las demás, con el año y, si sus comunidades van
  // agrupadas, con sus olas
  if (comparativa()) {
    if (tieneTm('puesto_nota')) return tm('puesto_nota');
    return v.olas ? t('sobrecarga.detalle.puesto_nota_olas', { anio: v.anio, ...olasVista(v) }) : t('sobrecarga.detalle.puesto_nota', { anio: v.anio });
  }
  return v.corte === 'total'
    ? t('sobrecarga.detalle.puesto_nota', { anio: v.anio })
    : t(soloEspana(v) ? 'sobrecarga.detalle.puesto_nota_pobreza_olas' : 'sobrecarga.detalle.puesto_nota_olas', { anio: v.anio, ...olas() });
};

function pintarDetalle() {
  const v = vista();
  const fila = estado.geo ? v.filas.find((f) => f.geo === estado.geo) : null;
  const caja = $('sc-detalle');
  if (!fila) {
    caja.replaceChildren(el('p', { class: 'sc-detalle-vacio' }, t('sobrecarga.detalle.vacio')));
    return;
  }
  const valor = esc(fila);
  const lineas = [];
  if (fila.fuente === 'ine_ecv') {
    lineas.push(t('sobrecarga.detalle.fuente_ine'));
    const agrupada = fila.bloque === 'comunidad' && v.corte !== 'total' && (!comparativa() || v.olas);
    lineas.push(agrupada ? t('sobrecarga.detalle.olas', comparativa() ? olasVista(v) : olas()) : t('sobrecarga.detalle.anio', { anio: v.anio }));
    if (fila.n) lineas.push(`${t('sobrecarga.detalle.muestra', { n: t.numero(fila.n), h: t.numero(fila.hogares) })} · ${t(`vocabulario.fiabilidad.${fila.fiabilidad}`)}`);
  } else if (fila.fuente?.startsWith('ocde')) {
    lineas.push(t('sobrecarga.detalle.fuente_ocde', { anio: fila.a ?? v.anio }));
  } else {
    lineas.push(`${t('sobrecarga.detalle.fuente_eurostat', { tabla: fila.tabla })} · ${t('sobrecarga.detalle.anio', { anio: v.anio })}`);
    if (fila.bandera) lineas.push(t('sobrecarga.detalle.bandera', { b: textoMarcas(fila.bandera) }));
  }
  // Pobreza tras la vivienda, toda la población: la comunidad también con el último trienio (18-nov-2026)
  const tri = pobreza() && v.corte === 'total' && fila.bloque === 'comunidad' ? S.trienioDe(datos, fila.geo) : null;
  if (tri) {
    lineas.push(t('sobrecarga.detalle.trienio', { ...olas(), v: pct(esc(tri)), n: t.numero(tri.n), fiabilidad: t(`vocabulario.fiabilidad.${tri.fiabilidad}`) }));
  }
  const deSobrecarga = estado.medida === 'sobrecarga';   // la única con regiones de Eurostat
  if (v.corte === 'total' && deSobrecarga && fila.nivel === 0) lineas.push(t('sobrecarga.detalle.nivel_pais'));
  if (v.corte === 'total' && deSobrecarga && fila.nivel === 1) lineas.push(t('sobrecarga.detalle.nivel_nuts1'));
  if (valor === null) lineas.unshift(t('sobrecarga.detalle.sin_valor'));
  caja.replaceChildren(
    el('div', { class: 'sc-detalle-cabecera' },
      el('p', { class: 'sc-detalle-nombre' }, nombre(fila.geo)),
      el('button', { type: 'button', class: 'sc-cerrar', 'aria-label': t('sobrecarga.detalle.cerrar'), onclick: () => seleccionar(fila.geo) }, '×')),
    el('p', { class: 'sc-detalle-cifra' },
      el('span', { class: 'sc-detalle-numero' }, pct(valor)),
      fila.puesto ? el('span', {}, t('sobrecarga.detalle.puesto', { p: fila.puesto, n: S.puestos(v) })) : null),
    fila.puesto ? el('p', { class: 'nota sc-detalle-puesto-nota' }, notaPuesto(v)) : null,
    el('ul', { class: 'sc-detalle-lista' }, lineas.map((l) => el('li', {}, l))),
  );
}

// Con la pobreza tras la vivienda y toda la población, dos columnas más, junto a la cifra de la
// encuesta del año (la que pinta el mapa y da el puesto): el total de cada comunidad con el último
// trienio de olas y sus personas distintas estimadas (18-nov-2026; decisión del autor: al lado del año).
function pintarComunidades() {
  const v = vista();
  const filas = v.filas.filter((f) => f.bloque === 'comunidad').sort((a, b) => (a.puesto ?? 1e9) - (b.puesto ?? 1e9));
  $('sc-comunidades').hidden = !filas.length;   // la edad de emancipación y la vivienda social, solo por país
  const c = (k) => t(`sobrecarga.comunidades.${k}`);
  const conTrienio = pobreza() && v.corte === 'total' && Boolean(datos.pobreza?.trienio?.length);
  const cifra = (fila) => (esc(fila) === null ? '—' : t.numero(esc(fila), 1));
  // Puesto, personas, hogares y fiabilidad son los de la encuesta del año
  const cabecera = [c('comunidad'), conTrienio ? t('sobrecarga.comunidades.valor_anio', { anio: v.anio }) : c('valor'),
    ...(conTrienio ? [t('sobrecarga.comunidades.valor_trienio', olas()), t('sobrecarga.comunidades.personas_trienio', olas())] : []),
    ...['puesto', 'personas', 'hogares', 'fiabilidad'].map(c)];
  const tri = (f) => (conTrienio ? S.trienioDe(datos, f.geo) : null);
  $('sc-comunidades').querySelector('.sc-tabla-marco').replaceChildren(el('table', { class: 'sc-tabla' },
    el('thead', {}, el('tr', {}, cabecera.map((texto) => el('th', { scope: 'col' }, texto)))),
    el('tbody', {}, filas.map((f) => el('tr', {},
      el('th', { scope: 'row' }, nombre(f.geo)),
      el('td', {}, cifra(f)),
      conTrienio ? el('td', {}, cifra(tri(f))) : null,
      conTrienio ? el('td', {}, tri(f)?.n ? t.numero(tri(f).n) : '—') : null,
      el('td', {}, f.puesto ?? '—'),
      el('td', {}, f.n ? t.numero(f.n) : '—'),
      el('td', {}, f.hogares ? t.numero(f.hogares) : '—'),
      el('td', {}, f.fiabilidad ? t(`vocabulario.fiabilidad.${f.fiabilidad}`) : t('sobrecarga.cifras.eurostat')))))));
  const nota = $('sc-comunidades-nota');
  nota.hidden = !conTrienio;
  nota.textContent = conTrienio ? t('sobrecarga.comunidades.nota_trienio', { anio: v.anio, ...olas() }) : '';
}

// --- La escalera --------------------------------------------------------------------------------

function pintarEscalera() {
  const v = vista();
  const cortes = S.cortesDe(datos, v.grupo, estado.medida);
  const colores = coloresTramos(cortes.length + 1);
  const valores = v.filas.map(esc).filter((x) => x !== null);
  const maximo = Math.max(...valores, 1);
  const periodo = comparativa()
    ? (tieneTm('periodo') ? tm('periodo') : v.olas ? t('sobrecarga.escalera.periodo_paises', { anio: v.anio, ...olasVista(v) }) : String(v.anio))
    : v.corte === 'total' ? String(v.anio)
      : t(soloEspana(v) ? 'sobrecarga.escalera.periodo_pobreza' : 'sobrecarga.escalera.periodo_paises', { anio: v.anio, ...olas() });
  $('sc-escalera-sub').textContent = t('sobrecarga.escalera.subtitulo', { n: t.numero(S.puestos(v)), periodo });

  const peldano = (fila) => {
    const valor = esc(fila);
    const tramo = S.tramoDe(valor, cortes);
    const tipo = S.tipoDe(fila);
    return el('li', { class: `sc-peldano${tipo === 'referencia' ? ' sc-peldano-referencia' : ''}` },
      el('button', { type: 'button', 'aria-current': fila.geo === estado.geo ? 'true' : null, onclick: () => seleccionar(fila.geo) },
        el('span', { class: 'sc-puesto' }, fila.puesto ? t('sobrecarga.formato.puesto', { p: fila.puesto }) : '—'),
        el('span', { class: 'sc-nombre' },
          el('span', { class: 'sc-nombre-texto', title: nombre(fila.geo) }, nombre(fila.geo)),
          el('span', { class: 'sc-barra', 'aria-hidden': 'true' },
            valor === null ? null : el('span', { style: `width:${((100 * valor) / maximo).toFixed(1)}%;background:${colores[tramo]}` }))),
        el('span', { class: `sc-etiqueta sc-etiqueta-${tipo}` }, t(`sobrecarga.escalera.etiquetas.${tipo}`)),
        el('span', { class: 'sc-valor' }, pct(valor), marca(fila.bandera),
          fila.a ? el('small', { class: 'sc-anio-dato' }, ` (${fila.a})`) : null)));   // la vivienda social: el año de cada país
  };
  const cuerpo = $('sc-escalera-cuerpo');
  if (escaleraCompleta) {
    cuerpo.replaceChildren(
      el('h3', { class: 'sc-bloque-titulo' }, t('sobrecarga.escalera.completa')),
      el('ol', { class: 'sc-peldanos' }, S.escaleraCompleta(v).map(peldano)));
  } else {
    const b = S.bloquesEscalera(v);
    const bloque = (clave, filas) => (filas.length
      ? [el('h3', { class: 'sc-bloque-titulo' }, t(`sobrecarga.escalera.${clave}`)), el('ol', { class: 'sc-peldanos' }, filas.map(peldano))]
      : []);
    cuerpo.replaceChildren(
      ...bloque(v.corte === 'total' && estado.medida === 'sobrecarga' ? 'europa_regiones' : 'europa_paises', b.europa),
      ...bloque('referencias', b.referencias),
      ...bloque('comunidades', b.comunidades));
  }
  $('sc-escalera-modo').textContent = t(escaleraCompleta ? 'sobrecarga.escalera.ver_bloques' : 'sobrecarga.escalera.ver_completa');
}

// --- Serie de España ----------------------------------------------------------------------------

// Con la pobreza tras la vivienda, la serie de ilc_li48 (España y UE-27, toda la población), con sus
// propios textos; con la sobrecarga, la de ilc_lvho07a e ilc_lvho07c.
function pintarSerie() {
  // La vivienda social no tiene serie: la sección no se ve
  const seccion = $('sc-serie').closest('section');
  seccion.hidden = !S.tieneSerie(datos, estado.medida);
  if (seccion.hidden) return;
  const s = S.serieDe(datos, estado.medida);
  const conPobreza = s !== datos.espana.serie;
  const propias = { 'sobrecarga.serie.titulo': 'serie_titulo', 'sobrecarga.serie.subtitulo': 'serie_subtitulo',
    'sobrecarga.serie.fuente': 'serie_fuente', 'sobrecarga.serie.grafico': 'serie_grafico' };
  const texto = (clave, parametros) => (comparativa() ? tm(propias[clave], parametros) : t(conPobreza ? `${clave}_pobreza` : clave, parametros));
  $('sc-serie-titulo').textContent = comparativa() ? tm('serie_titulo') : t('sobrecarga.serie.titulo');
  for (const clave of ['sobrecarga.serie.subtitulo', 'sobrecarga.serie.fuente']) {
    const nodo = document.querySelector(`[data-i18n="${clave}"]`);
    if (nodo) nodo.textContent = texto(clave);
  }
  const anios = s.anios;
  const series = S.lineasSerie(datos, estado.medida).map((x) => ({
    ...x,
    clase: x.grupo === 'mercado' ? 'serie-mercado' : 'serie-total',
    ue: x.zona === 'ue27',
    valores: s.valores[x.clave].map((v) => (v === null ? null : v / datos.escala)),
    marcas: s.marcas?.[x.clave] ?? [],
    rupturas: S.rupturasSerie(anios, s.marcas?.[x.clave], s.rupturas_atlas?.[x.clave]),
    rupturasEurostat: S.rupturasDe(anios, s.marcas?.[x.clave]),
    nombre: `${t(`sobrecarga.serie.${x.zona}`)} · ${comparativa() ? tm('serie_grupo') : t(`sobrecarga.serie.${x.grupo}`)}`,
  }));
  // Ancho del dibujo = ancho del contenedor, para que el texto salga a su tamaño en el móvil
  const caja = $('sc-serie');
  const ancho = Math.round(Math.max(300, Math.min(720, caja.clientWidth || 600)));
  anchoSerie = ancho;
  const alto = ancho < 480 ? 250 : 290;
  const m = { izq: 40, der: 118, arr: 14, aba: 30 };
  const techo = S.techoEje(series.map((x) => x.valores), 10);
  const x = S.escalaLineal(anios[0], anios.at(-1), m.izq, ancho - m.der);
  const y = S.escalaLineal(0, techo, alto - m.aba, m.arr);
  const grafico = svg('svg', { viewBox: `0 0 ${ancho} ${alto}`, role: 'img',
    'aria-label': texto('sobrecarga.serie.grafico', { desde: anios[0], hasta: anios.at(-1) }) });
  for (let v = 0; v <= techo; v += 10) {
    grafico.append(svg('line', { class: v === 0 ? 'eje' : 'rejilla', x1: m.izq, x2: ancho - m.der, y1: y(v), y2: y(v) }));
    grafico.append(svg('text', { class: 'texto-eje', x: m.izq - 6, y: y(v) + 4, 'text-anchor': 'end' },
                       unidad() === 'anios' ? t.numero(v, 0) : t('sobrecarga.formato.porcentaje', { x: t.numero(v, 0) })));
  }
  const cada = ancho < 480 ? 4 : 3;
  anios.forEach((a, i) => {
    if ((i % cada === 0 && anios.length - 1 - i >= cada / 2) || i === anios.length - 1) {
      grafico.append(svg('text', { class: 'texto-eje', x: x(a), y: alto - m.aba + 18, 'text-anchor': 'middle' }, String(a)));
    }
  });
  // Cada serie se corta en sus rupturas (marca «b» de Eurostat y rupturas del atlas, como la de 2013
  // en España): el primer año de la serie nueva lleva un punto hueco y la línea no lo une con el anterior
  for (const serie of series) {
    grafico.append(svg('path', {
      class: `linea ${serie.clase}${serie.ue ? ' linea-ue' : ''}`, d: S.trazado(anios, serie.valores, x, y, serie.rupturas),
    }));
    for (const a of serie.rupturas) {
      const v = serie.valores[anios.indexOf(a)];
      if (v === null) continue;
      const punto = svg('circle', { class: `ruptura ${serie.clase}`, cx: x(a), cy: y(v), r: 4.5 });
      const motivo = serie.rupturasEurostat.includes(a) ? textoMarcas('b') : t('sobrecarga.serie.ruptura_atlas');
      punto.append(svg('title', {}, `${serie.nombre}, ${a}: ${motivo}`));
      grafico.append(punto);
    }
  }
  // Etiquetas directas al final de cada línea, separadas para que no se pisen
  const finales = series.map((serie) => {
    const i = serie.valores.findLastIndex((v) => v !== null);
    return { serie, i, y: y(serie.valores[i]) };
  });
  const ys = S.separarEtiquetas(finales.map((f) => f.y), 14, m.arr, alto - m.aba);
  finales.forEach((f, k) => {
    grafico.append(svg('circle', { class: `punto ${f.serie.clase}`, cx: x(anios[f.i]), cy: f.y, r: 4 }));
    grafico.append(svg('text', { class: 'etiqueta-linea', x: x(anios[f.i]) + 8, y: ys[k] + 4 },
      `${f.serie.nombre.split(' · ')[0]} ${pct(f.serie.valores[f.i])}`));
  });
  // Capa de lectura: una guía vertical en el año más cercano y un globo con las cuatro cifras
  const guia = svg('line', { class: 'guia', y1: m.arr, y2: alto - m.aba, visibility: 'hidden' });
  const zona = svg('rect', { class: 'zona', x: m.izq, y: m.arr, width: ancho - m.der - m.izq, height: alto - m.aba - m.arr });
  grafico.append(guia, zona);
  const globo = el('div', { class: 'sc-globo', hidden: true });
  zona.addEventListener('pointermove', (e) => {
    const r = grafico.getBoundingClientRect();
    const xv = ((e.clientX - r.left) / r.width) * ancho;
    const i = Math.max(0, Math.min(anios.length - 1, Math.round(((xv - m.izq) / (ancho - m.der - m.izq)) * (anios.length - 1))));
    guia.setAttribute('x1', x(anios[i]));
    guia.setAttribute('x2', x(anios[i]));
    guia.setAttribute('visibility', 'visible');
    globo.replaceChildren(el('p', { class: 'sc-globo-titulo' }, String(anios[i])), el('ul', {}, series.map((serie) => el('li', {},
      el('span', { class: `sc-trazo ${serie.grupo === 'mercado' ? 'sc-trazo-mercado' : ''} ${serie.ue ? 'sc-trazo-ue' : ''}`, 'aria-hidden': 'true' }),
      el('b', {}, pct(serie.valores[i]), marca(serie.marcas[i])), serie.nombre))));
    globo.hidden = false;
    const izquierda = ((x(anios[i]) / ancho) * r.width) + 12;
    globo.style.left = `${Math.min(izquierda, r.width - globo.offsetWidth - 4)}px`;
    globo.style.top = '8px';
  });
  zona.addEventListener('pointerleave', () => {
    guia.setAttribute('visibility', 'hidden');
    globo.hidden = true;
  });
  const leyenda = el('ul', { class: 'sc-serie-leyenda' }, series.map((serie) => el('li', {},
    el('span', { class: `sc-trazo ${serie.grupo === 'mercado' ? 'sc-trazo-mercado' : ''} ${serie.ue ? 'sc-trazo-ue' : ''}`, 'aria-hidden': 'true' }),
    serie.nombre)));
  caja.replaceChildren(grafico, globo, leyenda);

  // Notas: rupturas de serie de Eurostat y del atlas y estimaciones de Eurostat, por serie
  const lista = (clave, partes) => (partes.length ? t(clave, { lista: partes.join('; ') }) : null);
  const rupturas = series.filter((serie) => serie.rupturasEurostat.length)
    .map((serie) => `${serie.nombre}, ${serie.rupturasEurostat.join(', ')}`);
  const delAtlas = series.map((serie) => [serie, serie.rupturas.filter((a) => !serie.rupturasEurostat.includes(a))])
    .filter(([, a]) => a.length).map(([serie, a]) => `${serie.nombre}, ${a.join(', ')}`);
  const estimados = series.map((serie) => [serie, S.tramosConMarca(anios, serie.marcas, 'e')]).filter(([, tr]) => tr.length)
    .map(([serie, tr]) => `${serie.nombre}, ${tr.map(([a, b]) => (a === b ? a : `${a}–${b}`)).join(', ')}`);
  $('sc-serie-notas').textContent = [lista('sobrecarga.serie.rupturas', rupturas),
    lista(conPobreza ? 'sobrecarga.serie.rupturas_atlas_pobreza' : 'sobrecarga.serie.rupturas_atlas', delAtlas),
    lista('sobrecarga.serie.estimados', estimados)].filter(Boolean).join(' ');

  // Tabla con todas las cifras
  $('sc-serie-tabla').querySelector('.sc-tabla-marco').replaceChildren(el('table', { class: 'sc-tabla' },
    el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, t('sobrecarga.serie.anio')), series.map((serie) => el('th', { scope: 'col' }, serie.nombre)))),
    el('tbody', {}, anios.map((a, i) => el('tr', {}, el('th', { scope: 'row' }, String(a)),
      series.map((serie) => el('td', {}, pct(serie.valores[i]), marca(serie.marcas[i]))))))));
}

// --- Desgloses de España ------------------------------------------------------------------------

const etiquetaDesglose = (corte, grupo) =>
  (corte === 'quintil' ? t(`sobrecarga.desgloses.quintiles.${grupo}`) : t(`vocabulario.${corte}.${grupo}`));

// Lista de barras: cada elemento { texto, valor, nota, titulo, clase }; escala común `maximo`.
function barras(items, maximo, formato = pct) {
  return el('ul', { class: 'sc-barras' }, items.map((it) => el('li', { title: it.titulo ?? null },
    el('span', { class: 'sc-barras-nombre' }, el('span', {}, it.texto), it.nota ? el('span', { class: 'sc-barras-n' }, it.nota) : null),
    el('span', { class: `sc-barras-pista ${it.clase ?? ''}`, 'aria-hidden': 'true' },
      it.valor === null ? null : el('span', { class: it.fiabilidad === 'baja' ? 'muestra-pequena' : null, style: `width:${((100 * it.valor) / maximo).toFixed(1)}%` })),
    el('span', { class: 'sc-valor' }, formato(it.valor)))));
}

function pintarDesgloses() {
  // Las comparativas sin desgloses de España (la edad de emancipación y la vivienda social): la sección no se ve
  const seccion = $('sc-desgloses').closest('section');
  seccion.hidden = comparativa() && !(conf().espana?.length);
  if (seccion.hidden) return;
  deslizador($('sc-desgloses-anio'), S.olasAnuales(datos, estado.medida), anioDesgloses, (a) => {
    if (a === anioDesgloses) return;
    anioDesgloses = a;
    pintarDesgloses();
  }, { etiqueta: t('sobrecarga.desgloses.anio') });
  // Con la pobreza tras la vivienda, España en total y por tenencia, edad (ilc_li45) y grado de
  // urbanización, sin quintil; cada medida con su nota de los grupos
  $('sc-desgloses-titulo').textContent = comparativa() ? tm('desgloses_titulo')
    : t(pobreza() ? 'sobrecarga.desgloses.titulo_pobreza' : 'sobrecarga.desgloses.titulo');
  const visibles = S.notasDesgloses(estado.medida);
  for (const n of S.NOTAS_DESGLOSES) document.querySelector(`[data-i18n="sobrecarga.desgloses.${n}"]`).hidden = !visibles.includes(n);
  const filas = S.filasDesgloses(datos, estado.medida, anioDesgloses);
  const total = filas.find((f) => f.corte === 'total');
  const item = (f, texto, clase) => ({
    texto, valor: esc(f), clase, fiabilidad: f.fiabilidad,
    nota: t('sobrecarga.desgloses.muestra_corta', { n: t.numero(f.n) }),
    titulo: `${t('sobrecarga.detalle.muestra', { n: t.numero(f.n), h: t.numero(f.hogares) })} · ${t(`vocabulario.fiabilidad.${f.fiabilidad}`)}`,
  });
  const maximo = Math.max(...filas.map(esc).filter((v) => v !== null), 1);
  const bloque = (corte) => {
    const grupos = S.ORDEN_DESGLOSES[corte]
      .map((g) => filas.find((f) => f.corte === corte && f.grupo === g))
      .filter(Boolean)
      .map((f) => item(f, etiquetaDesglose(corte, f.grupo), f.grupo === 'RENT_MKT' ? 'sc-barras-mercado' : null));
    if (!grupos.length) return null;
    return el('div', { class: 'sc-desglose' },
      el('h3', {}, t(`sobrecarga.desgloses.${corte}`)),
      barras([...(total ? [item(total, t('sobrecarga.desgloses.total'), 'sc-barras-total')] : []), ...grupos], maximo));
  };
  $('sc-desgloses').replaceChildren(...S.cortesDesgloses(filas).map(bloque).filter(Boolean),
    comparativa() ? el('p', { class: 'nota' }, tm('nota_desgloses')) : null);
}

// --- Módulo de acceso (indicador 23) ------------------------------------------------------------

function pintarAcceso() {
  const porc = (x) => S.porcentaje(x, t);   // el módulo de acceso, siempre en % (sea cual sea la medida)
  const m = datos.modulo;
  $('sc-acceso-sub').textContent = t('sobrecarga.acceso.subtitulo', { anio: m.anio });
  const v = (x) => (x.v === null ? null : x.v / datos.escala);
  const todos = [...m.ccaa, ...m.edad, ...m.tenencia, ...m.sexo];
  const maximo = Math.max(...todos.map(v).filter((x) => x !== null), 1);
  const comunidades = [...m.ccaa].sort((a, b) => b.v - a.v).map((x) => ({ texto: nombre(x.geo), valor: v(x) }));
  const precio = m.razones.find((r) => r.grupo === 'precio');
  $('sc-acceso').replaceChildren(
    el('p', {}, t('sobrecarga.acceso.definicion')),
    el('p', { class: 'sc-acceso-cifra' }, el('span', {}, t('sobrecarga.acceso.espana')), el('b', {}, S.porcentaje(m.total / datos.escala, t))),
    precio ? el('p', {}, t('sobrecarga.acceso.razon', { x: t.numero(v(precio), 1) })) : null,
    el('h3', {}, t('sobrecarga.acceso.comunidades')),
    barras(comunidades.slice(0, 5), maximo, porc),
    el('details', { class: 'sc-plegable' },
      el('summary', {}, t('sobrecarga.acceso.mas', { n: comunidades.length })),
      barras(comunidades.slice(5), maximo, porc)),
    el('h3', {}, t('sobrecarga.acceso.edad')),
    barras(m.edad.map((x) => ({ texto: t(`vocabulario.edad.${x.grupo}`), valor: v(x) })), maximo, porc),
    el('h3', {}, t('sobrecarga.acceso.tenencia')),
    barras(m.tenencia.map((x) => ({ texto: t(`vocabulario.tenencia.${x.grupo}`), valor: v(x) })), maximo, porc),
    el('h3', {}, t('sobrecarga.acceso.sexo')),
    barras(m.sexo.map((x) => ({ texto: t(`vocabulario.sexo.${x.grupo}`), valor: v(x) })), maximo, porc),
    el('p', { class: 'nota' }, t('sobrecarga.acceso.fuente', { anio: m.anio })),
  );
}

iniciar();
