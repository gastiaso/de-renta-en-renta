// Especial del Sorteo de Navidad (gordo.html; decisiones del autor, 22-dic-2026): dónde paga un piso un
// décimo del Gordo. Una sola vara en todas las escalas: la superficie del piso (50, 70 o 90 m², a
// elegir) por el valor tasado por m² del MIVAU, de España, de cada provincia y de cada municipio de más
// de 25.000 habitantes. Un selector de sorteo (2005 al último) mueve las cifras, el mapa y las listas;
// debajo, el histórico: el premio neto frente a lo que cuesta el piso en España y en las provincias, y
// en las capitales. El mapa baja de las provincias a los municipios al acercar; los demás municipios,
// sin dato. No baja a sección censal: no hay valor publicado por debajo del municipio.
// Datos: datos/gordo/gordo.json (R/especial_gordo.R); lógica sin DOM en gordo_datos.js. Ninguna cifra
// del texto se escribe a mano: todas salen de ese fichero.

import * as maplibregl from 'maplibre-gl';
import { cargarIdioma, traducirPagina } from './i18n.js';
import * as G from './gordo_datos.js';

const $ = (id) => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
const css = (nombre) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Colores de los tramos (rampa del tablero; donde no llega, tinta con trama) y de las series de los
// gráficos (fichas del tablero y un paso de la rampa: comprobados dos a dos para daltonismo sobre la
// placa; el más claro va siempre con su nombre al final de la línea).
const VAR_TRAMOS = ['--rampa-1', '--rampa-3', '--rampa-5', '--rampa-6', '--color-tinta'];
const VAR_SERIES = ['--ficha-llave', '--ficha-mochila', '--ficha-transistor', '--rampa-2'];
const ZOOM_MUNICIPIOS = 6.5;   // desde aquí el mapa pinta municipios; por debajo, provincias
const VISTA_ESPANA = [[-18.4, 27.4], [4.6, 43.95]];
const PROVINCIAS_DESTACADAS = 3;   // las más caras del último sorteo, con color en su gráfico
const CAPITALES_DESTACADAS = 4;

let t;            // traductor del idioma activo
let datos;        // gordo.json
let modelo;       // G.preparar(datos, estado.piso)
let hechos;       // G.resumen(modelo)
let estado;       // { idioma, anio, piso, capital }
let mapa = null;  // MapLibre (null si no se pudo crear)
let capasMapa = null;
let reloj = null;
const coloresFijos = {};   // color de cada territorio destacado, común a los dos gráficos (por provincia)

// --- Formatos -----------------------------------------------------------------------------------

const num = (x, decimales = 0) => t.numero(x, decimales);
const eur = (x) => (t.idioma === 'en' ? `€${num(Math.round(x))}` : `${num(Math.round(x))} €`);
const eurM2 = (x) => (t.idioma === 'en' ? `€${num(Math.round(x))}/m²` : `${num(Math.round(x))} €/m²`);
const veces = (x) => num(x, 2);
const metros = (x) => `${num(Math.round(x))} m²`;
const lista = (a) => new Intl.ListFormat(t.idioma === 'en' ? 'en-GB' : 'es-ES', { style: 'long', type: 'conjunction' }).format(a);
const etiqueta = (anio) => (modelo.periodo(anio).parcial ? `${anio}*` : String(anio));
function periodoTexto(anio) {
  const p = modelo.periodo(anio);
  if (!p.parcial) return String(anio);
  const m = G.mesesDelPeriodo(p);
  return t('gordo.periodo_parcial', { desde: t.periodo(m.desde), hasta: t.periodo(m.hasta) });
}
const nombres = (filas) => lista(filas.map((f) => f.nombre));
// «de 2011 a 2018 y en 2020»
const tramosDeAnios = (anios) => lista(G.rangos(anios).map(([a, b]) => (a === b ? t('gordo.rango_uno', { anio: a }) : t('gordo.rango_varios', { desde: a, hasta: b }))));

function svg(etiquetaSvg, atributos = {}, padre = null, texto = null) {
  const e = document.createElementNS(SVG, etiquetaSvg);
  for (const [k, v] of Object.entries(atributos)) if (v !== null && v !== undefined) e.setAttribute(k, String(v));
  if (texto !== null) e.textContent = texto;
  if (padre) padre.append(e);
  return e;
}

// --- Arranque -----------------------------------------------------------------------------------

async function iniciar() {
  estado = G.leerEstado(location.search);
  t = await cargarIdioma(estado.idioma);
  traducir();
  for (const boton of document.querySelectorAll('[data-idioma]')) {
    boton.addEventListener('click', () => cambiarIdioma(boton.dataset.idioma));
  }
  try {
    const respuesta = await fetch(G.RUTA_DATOS, { cache: 'no-cache' });
    if (!respuesta.ok) throw new Error(`${G.RUTA_DATOS}: ${respuesta.status}`);
    datos = await respuesta.json();
  } catch (error) {
    console.error(error);
    const aviso = $('go-estado');
    aviso.removeAttribute('data-i18n');
    aviso.textContent = t('gordo.error_carga');
    aviso.classList.add('go-estado-error');
    return;
  }
  modelo = G.preparar(datos, estado.piso);
  estado = G.leerEstado(location.search, modelo);
  hechos = G.resumen(modelo);
  $('go-estado').hidden = true;
  $('go-contenido').hidden = false;

  const control = $('go-anio');
  control.min = modelo.primero;
  control.max = modelo.ultimo;
  control.addEventListener('input', () => { parar(); elegirSorteo(Number(control.value)); });
  $('go-reproducir').addEventListener('click', reproducir);
  $('go-pisos').innerHTML = G.PISOS.map((p) => `<button type="button" data-piso="${p}" aria-pressed="${p === estado.piso}">${p} m²</button>`).join('');
  $('go-pisos').addEventListener('click', (e) => {
    const boton = e.target.closest('[data-piso]');
    if (boton) elegirPiso(Number(boton.dataset.piso));
  });
  $('go-capital').addEventListener('change', (e) => {
    estado.capital = e.target.value || null;
    guardarEstado();
    pintarGraficoCapitales();
  });
  $('go-tabla').addEventListener('click', (e) => {
    const fila = e.target.closest('tr[data-anio]');
    if (!fila) return;
    parar();
    elegirSorteo(Number(fila.dataset.anio));
    const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('go-mapa-titulo').scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
  });
  for (const id of ['go-lista', 'go-lista-capitales']) {
    $(id).addEventListener('pointerover', (e) => resaltar(e.target.closest('[data-provincia]')?.dataset.provincia ?? null));
    $(id).addEventListener('pointerleave', () => resaltar(null));
  }
  pintarTodo();
  crearMapa().catch((error) => {
    console.error(error);
    $('go-mapa').hidden = true;
    $('go-mapa-aviso').hidden = false;
  });
}

function traducir() {
  traducirPagina(t);
  document.title = t('gordo.titulo_pagina');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('gordo.descripcion'));
  for (const boton of document.querySelectorAll('[data-idioma]')) {
    boton.setAttribute('aria-pressed', String(boton.dataset.idioma === estado.idioma));
  }
  for (const enlace of document.querySelectorAll('[data-enlace]')) {
    enlace.href = `${enlace.dataset.pagina ?? './'}${estado.idioma === 'en' ? '?idioma=en' : ''}${enlace.dataset.enlace}`;
  }
}

async function cambiarIdioma(idioma) {
  if (idioma === estado.idioma) return;
  estado.idioma = idioma;
  t = await cargarIdioma(idioma);
  traducir();
  guardarEstado();
  if (modelo) pintarTodo();
  nombrarControlesMapa();
}

// Los controles de MapLibre toman su nombre al crearse: al cambiar de idioma se les pone el nuevo.
function nombrarControlesMapa() {
  if (!mapa) return;
  const marco = mapa.getContainer();
  for (const [selector, clave] of [['.maplibregl-ctrl-zoom-in', 'acercar'], ['.maplibregl-ctrl-zoom-out', 'alejar'], ['.maplibregl-ctrl-attrib-button', 'atribucion']]) {
    const boton = marco.querySelector(selector);
    if (!boton) continue;
    boton.title = t(`interfaz.mapa.${clave}`);
    boton.setAttribute('aria-label', t(`interfaz.mapa.${clave}`));
  }
  mapa.getCanvas().setAttribute('aria-label', t('gordo.mapa.aria'));
}

function guardarEstado() {
  history.replaceState(null, '', `${location.pathname}${G.consulta(estado, modelo)}${location.hash}`);
}

function elegirSorteo(anio) {
  estado.anio = anio;
  guardarEstado();
  pintarSorteo();
}

// Otra superficie: cambia lo que cuesta el piso en todas partes, así que se rehace todo.
function elegirPiso(piso) {
  if (piso === estado.piso) return;
  estado.piso = piso;
  modelo = G.preparar(datos, piso);
  hechos = G.resumen(modelo);
  guardarEstado();
  pintarTodo();
}

function parar() {
  if (!reloj) return;
  clearInterval(reloj);
  reloj = null;
  $('go-reproducir').textContent = t('gordo.sorteo.ver', { n: modelo.anios.length });
}

function reproducir() {
  if (reloj) { parar(); return; }
  elegirSorteo(modelo.primero);
  $('go-reproducir').textContent = t('gordo.sorteo.parar');
  reloj = setInterval(() => {
    if (estado.anio >= modelo.ultimo) { parar(); return; }
    elegirSorteo(estado.anio + 1);
  }, 900);
}

function pintarTodo() {
  for (const boton of $('go-pisos').querySelectorAll('[data-piso]')) boton.setAttribute('aria-pressed', String(Number(boton.dataset.piso) === estado.piso));
  pintarEntrada();
  pintarSorteo();
  pintarHistorico();
  pintarCapitalesTexto();
  pintarSelectorCapital();
  pintarGraficos();
  pintarTabla();
  pintarMetodo();
}

// --- Entrada ------------------------------------------------------------------------------------

function pintarEntrada() {
  const a = modelo.ultimo, p = modelo.premio(a), malas = modelo.provinciasNoLlega(a);
  const total = modelo.conDato(modelo.provinciasDe(a)).length;
  $('go-entrada').textContent = t('gordo.entrada', {
    bruto: eur(p.bruto), neto: eur(p.neto), anio: a, piso: estado.piso, llega: total - malas.length, total,
  }) + (malas.length ? t('gordo.entrada_no_llega', { lista: nombres(malas) }) : '');
  $('go-historico-titulo').textContent = t('gordo.historico.titulo', { n: modelo.anios.length });
  $('go-grafico-titulo').textContent = t('gordo.grafico.titulo', { piso: estado.piso });
  $('go-grafico-capitales-titulo').textContent = t('gordo.capitales.grafico_titulo', { piso: estado.piso });
  if (!reloj) $('go-reproducir').textContent = t('gordo.sorteo.ver', { n: modelo.anios.length });
}

// --- El sorteo elegido: cifras, leyenda, mapa y listas ----------------------------------------------

function pintarSorteo() {
  const a = estado.anio, p = modelo.premio(a), per = modelo.periodo(a), piso = estado.piso;
  const filas = modelo.provinciasDe(a), esp = modelo.espana(a), malas = modelo.provinciasNoLlega(a);
  const caps = modelo.capitalesDe(a), malasCap = modelo.capitalesNoLlega(a);
  const muns = modelo.municipiosDe(a), malasMun = modelo.municipiosNoLlega(a);
  const con = (x) => modelo.conDato(x).length;
  const control = $('go-anio');
  control.value = a;
  control.setAttribute('aria-valuetext', String(a));
  $('go-anio-salida').textContent = a;
  $('go-anio-nota').textContent = per.parcial
    ? t('gordo.sorteo.nota_parcial', { anio: a, periodo: periodoTexto(a) })
    : t('gordo.sorteo.nota', { anio: a });

  const tarjeta = (clave, filasNivel, malasNivel, conNombres = true) => [
    t(`gordo.cifras.${clave}`, { piso }), t('gordo.cifras.de', { a: con(filasNivel) - malasNivel.length, b: con(filasNivel) }),
    !malasNivel.length ? t('gordo.cifras.todas')
      : conNombres ? t('gordo.cifras.no_llega', { lista: nombres(malasNivel) }) : t('gordo.cifras.no_llega_n', { n: malasNivel.length }),
  ];
  const tarjetas = [
    [t('gordo.cifras.decimo'), eur(p.neto),
      p.gravamen > 0 ? t('gordo.cifras.decimo_gravamen', { bruto: eur(p.bruto), gravamen: eur(p.gravamen) }) : t('gordo.cifras.decimo_sin', { bruto: eur(p.bruto) })],
    [t('gordo.cifras.espana'), metros(esp.metros), t('gordo.cifras.espana_nota', { m2: eurM2(esp.m2), piso, importe: eur(esp.importe) })],
    tarjeta('provincias', filas, malas),
    tarjeta('capitales', caps, malasCap),
    tarjeta('municipios', muns, malasMun, false),
  ];
  $('go-cifras').innerHTML = tarjetas.map(([que, valor, nota]) =>
    `<div class="go-cifra"><span class="go-cifra-que">${esc(que)}</span><b>${esc(valor)}</b><span class="go-cifra-nota">${esc(nota)}</span></div>`).join('');

  $('go-lista-titulo').textContent = t('gordo.lista.provincias_titulo', { n: filas.length, piso, anio: etiqueta(a) });
  $('go-lista-leer').textContent = t('gordo.lista.leer', { piso });
  $('go-lista').innerHTML = htmlLista(filas, p.neto, t('gordo.lista.provincia'), esp);
  $('go-capitales-titulo').textContent = t('gordo.lista.capitales_titulo', { n: caps.length, piso, anio: etiqueta(a) });
  $('go-lista-capitales').innerHTML = htmlLista(caps, p.neto, t('gordo.lista.capital'), null,
    Object.fromEntries(modelo.capitales.map((c) => [c.id, c.provincia])));

  for (const fila of $('go-tabla').querySelectorAll('tbody tr')) fila.classList.toggle('go-actual', Number(fila.dataset.anio) === a);
  pintarLeyenda();
  pintarMapa();
}

// Lista ordenada de la más cara a la más barata, en dos mitades (dos columnas en pantallas anchas): la
// barra es lo que cuesta el piso y la raya, el premio neto, con la misma escala en todos los sorteos.
function htmlLista(filas, neto, rotulo, pie = null, provinciaDe = null) {
  const orden = [...filas.filter((f) => !f.sinDato).sort((x, y) => y.importe - x.importe), ...filas.filter((f) => f.sinDato)];
  const pos = (100 * neto / modelo.escala).toFixed(2);
  const fila = (f, clase = '') => {
    const provincia = f.id === G.ESPANA ? '' : provinciaDe ? provinciaDe[f.id] ?? '' : f.id;
    const nombre = f.nombre ?? t('gordo.grafico.espana');
    if (f.sinDato) {
      return `<div class="go-fila" data-provincia="${esc(provincia)}"><span class="go-fila-nombre">${esc(nombre)}</span><span></span><span class="go-fila-num">${esc(t('gordo.lista.sin_dato'))}</span><span></span></div>`;
    }
    const k = G.tramo(f.veces);
    return `<div class="go-fila ${clase}" data-provincia="${esc(provincia)}" title="${esc(t('gordo.lista.fila_title', { nombre, m2: eurM2(f.m2), veces: veces(f.veces), piso: estado.piso }))}">` +
      `<span class="go-fila-nombre">${esc(nombre)}</span>` +
      `<span class="go-pista"><span class="go-barra go-tramo-${k}" style="width:${(100 * f.importe / modelo.escala).toFixed(2)}%"></span><span class="go-raya" style="left:${pos}%"></span></span>` +
      `<span class="go-fila-num">${esc(eur(f.importe))}</span><span class="go-fila-veces">${esc(num(Math.round(f.metros)))}</span></div>`;
  };
  const cabecera = `<div class="go-fila go-fila-cabecera"><span>${esc(rotulo)}</span><span>${esc(t('gordo.lista.barra', { piso: estado.piso }))}</span><span class="go-fila-num">${esc(t('gordo.lista.importe'))}</span><span class="go-fila-veces">${esc(t('gordo.lista.metros'))}</span></div>`;
  const mitad = Math.ceil(orden.length / 2);
  return cabecera + orden.slice(0, mitad).map((f) => fila(f)).join('') + cabecera + orden.slice(mitad).map((f) => fila(f)).join('') +
    (pie ? fila(pie, 'go-fila-espana') : '');
}

function resaltar(provincia) {
  for (const n of document.querySelectorAll('.go-fila[data-provincia]')) n.classList.toggle('go-activa', Boolean(provincia) && n.dataset.provincia === provincia);
  if (mapa?.getLayer('provincias-resalte')) mapa.setFilter('provincias-resalte', ['==', ['get', capasMapa.provincias], provincia ?? '']);
}

// --- Mapa ---------------------------------------------------------------------------------------

const enMunicipios = () => Boolean(mapa) && mapa.getZoom() >= ZOOM_MUNICIPIOS;

function pintarLeyenda() {
  const a = estado.anio;
  const municipios = enMunicipios();
  const filas = modelo.conDato(municipios ? modelo.municipiosDe(a) : modelo.provinciasDe(a));
  const cuenta = G.TRAMOS.map((_, k) => filas.filter((f) => G.tramo(f.veces) === k).length);
  $('go-leyenda').innerHTML =
    `<span class="go-leyenda-titulo">${esc(t(municipios ? 'gordo.leyenda.titulo_municipios' : 'gordo.leyenda.titulo_provincias', { piso: estado.piso, anio: etiqueta(a) }))}</span>` +
    G.TRAMOS.map((tr, k) => `<span><i class="go-tramo-${k}"></i>${esc(t(`gordo.leyenda.tramos.${tr.clave}`))} (${cuenta[k]})</span>`).join('') +
    `<span><i class="go-tramo-sin"></i>${esc(t('gordo.leyenda.sin_dato'))}</span>`;
  $('go-mapa-nivel').textContent = t(municipios ? 'gordo.mapa.nivel_municipios' : 'gordo.mapa.nivel_provincias');
}

// Expresión de color de MapLibre: cada tramo, con la lista de sus territorios.
function colorPorTramo(filas, propiedad, colores, resto) {
  const grupos = G.TRAMOS.map(() => []);
  for (const f of filas) if (!f.sinDato) grupos[G.tramo(f.veces)].push(f.id);
  const expresion = ['match', ['get', propiedad]];
  grupos.forEach((ids, k) => { if (ids.length) expresion.push(ids, colores[k]); });
  if (expresion.length === 2) return { color: resto, noLlega: [] };
  expresion.push(resto);
  return { color: expresion, noLlega: grupos.at(-1) };
}

function pintarMapa() {
  if (!mapa?.getLayer('provincias-relleno')) return;
  const a = estado.anio;
  const colores = VAR_TRAMOS.map(css);
  const prov = colorPorTramo(modelo.provinciasDe(a), capasMapa.provincias, colores, css('--color-fuera'));
  const mun = colorPorTramo(modelo.municipiosDe(a), capasMapa.municipios, colores, css('--color-fuera'));
  mapa.setPaintProperty('provincias-relleno', 'fill-color', prov.color);
  mapa.setFilter('provincias-trama', ['in', ['get', capasMapa.provincias], ['literal', prov.noLlega]]);
  mapa.setPaintProperty('municipios-relleno', 'fill-color', mun.color);
  mapa.setFilter('municipios-trama', ['in', ['get', capasMapa.municipios], ['literal', mun.noLlega]]);
}

// Trama de «no llega»: tinta con rayas en diagonal del color de la crema (8 × 8 px, se repite).
function imagenTrama() {
  const lado = 8;
  const lienzo = document.createElement('canvas');
  lienzo.width = lado; lienzo.height = lado;
  const c = lienzo.getContext('2d');
  c.fillStyle = css('--color-tinta');
  c.fillRect(0, 0, lado, lado);
  c.strokeStyle = css('--color-crema');
  c.globalAlpha = 0.8;
  c.lineWidth = 1.6;
  c.beginPath();
  for (const d of [-lado, 0, lado]) { c.moveTo(d, lado); c.lineTo(d + lado, 0); }
  c.stroke();
  return c.getImageData(0, 0, lado, lado);
}

async function crearMapa() {
  const respuesta = await fetch('datos/manifiesto.json', { cache: 'no-cache' });
  if (!respuesta.ok) throw new Error(`datos/manifiesto.json: ${respuesta.status}`);
  const base = (await respuesta.json()).mapa_base;
  if (base?.tipo !== 'pmtiles' || !globalThis.pmtiles) throw new Error('Sin mapa base PMTiles');
  capasMapa = { provincias: base.capas.provincias.id, municipios: base.capas.municipios.id };
  maplibregl.addProtocol('pmtiles', new globalThis.pmtiles.Protocol().tile);
  mapa = new maplibregl.Map({
    container: $('go-mapa'),
    style: { version: 8, sources: {}, layers: [{ id: 'mar', type: 'background', paint: { 'background-color': css('--color-mar') } }] },
    attributionControl: false, dragRotate: false, pitchWithRotate: false, maxPitch: 0, maxZoom: 10, cooperativeGestures: true,
    bounds: VISTA_ESPANA, fitBoundsOptions: { padding: 12 },
    locale: {
      'NavigationControl.ZoomIn': t('interfaz.mapa.acercar'),
      'NavigationControl.ZoomOut': t('interfaz.mapa.alejar'),
      'AttributionControl.ToggleAttribution': t('interfaz.mapa.atribucion'),
      'CooperativeGesturesHandler.WindowsHelpText': t('interfaz.mapa.gesto_windows'),
      'CooperativeGesturesHandler.MacHelpText': t('interfaz.mapa.gesto_mac'),
      'CooperativeGesturesHandler.MobileHelpText': t('interfaz.mapa.gesto_movil'),
    },
  });
  mapa.touchZoomRotate.disableRotation();
  mapa.keyboard.disableRotation();
  mapa.getCanvas().setAttribute('aria-label', t('gordo.mapa.aria'));
  mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  mapa.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
  await new Promise((listo) => mapa.once('load', listo));

  const tinta = css('--color-tinta'), placa = css('--color-placa');
  mapa.addSource('base', {
    type: 'vector', url: `pmtiles://${new URL(base.url, document.baseURI).href}`,
    promoteId: { provincias: capasMapa.provincias, municipios: capasMapa.municipios }, attribution: base.atribucion,
  });
  mapa.addImage('trama', imagenTrama());
  const capa = (nombre) => ({ source: 'base', 'source-layer': nombre });
  const nada = (id) => ['in', ['get', id], ['literal', []]];
  mapa.addLayer({ id: 'provincias-relleno', type: 'fill', ...capa('provincias'), maxzoom: ZOOM_MUNICIPIOS, paint: { 'fill-color': placa } });
  mapa.addLayer({ id: 'provincias-trama', type: 'fill', ...capa('provincias'), maxzoom: ZOOM_MUNICIPIOS, filter: nada(capasMapa.provincias), paint: { 'fill-pattern': 'trama' } });
  mapa.addLayer({ id: 'municipios-relleno', type: 'fill', ...capa('municipios'), minzoom: ZOOM_MUNICIPIOS, paint: { 'fill-color': placa } });
  mapa.addLayer({ id: 'municipios-trama', type: 'fill', ...capa('municipios'), minzoom: ZOOM_MUNICIPIOS, filter: nada(capasMapa.municipios), paint: { 'fill-pattern': 'trama' } });
  mapa.addLayer({ id: 'municipios-borde', type: 'line', ...capa('municipios'), minzoom: ZOOM_MUNICIPIOS, paint: { 'line-color': placa, 'line-width': 0.5 } });
  mapa.addLayer({ id: 'provincias-borde', type: 'line', ...capa('provincias'), paint: { 'line-color': placa, 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.8, 8, 1.8] } });
  mapa.addLayer({ id: 'provincias-resalte', type: 'line', ...capa('provincias'), filter: ['==', ['get', capasMapa.provincias], ''], paint: { 'line-color': tinta, 'line-width': 2.2 } });
  mapa.addLayer({ id: 'municipios-resalte', type: 'line', ...capa('municipios'), minzoom: ZOOM_MUNICIPIOS, filter: ['==', ['get', capasMapa.municipios], ''], paint: { 'line-color': tinta, 'line-width': 2.2 } });
  pintarMapa();

  let nivelPintado = enMunicipios();
  mapa.on('zoom', () => {
    if (enMunicipios() === nivelPintado) return;
    nivelPintado = enMunicipios();
    pintarLeyenda();
    ocultarGlobo();
  });
  const globo = $('go-globo');
  const sobre = (e) => {
    const municipios = enMunicipios();
    const f = mapa.queryRenderedFeatures(e.point, { layers: [municipios ? 'municipios-relleno' : 'provincias-relleno'] })[0];
    if (!f) { ocultarGlobo(); return; }
    const id = String(f.properties[municipios ? capasMapa.municipios : capasMapa.provincias]);
    mapa.getCanvas().style.cursor = 'pointer';
    if (municipios) {
      mapa.setFilter('municipios-resalte', ['==', ['get', capasMapa.municipios], id]);
      globo.innerHTML = htmlGlobo(modelo.municipio(estado.anio, id), f.properties.nombre);
    } else {
      resaltar(id);
      globo.innerHTML = htmlGlobo(modelo.provincia(estado.anio, id), f.properties.nombre, modelo.capitalDe(estado.anio, id));
    }
    globo.hidden = false;
    const caja = $('go-mapa-marco').getBoundingClientRect(), lienzo = mapa.getCanvas().getBoundingClientRect();
    const x = e.point.x + lienzo.left - caja.left, y = e.point.y + lienzo.top - caja.top;
    globo.style.left = `${Math.max(0, Math.min(caja.width - globo.offsetWidth, x + 14))}px`;
    globo.style.top = `${y + globo.offsetHeight + 20 > caja.height ? Math.max(0, y - globo.offsetHeight - 12) : y + 16}px`;
  };
  function ocultarGlobo() {
    globo.hidden = true;
    mapa.getCanvas().style.cursor = '';
    resaltar(null);
    mapa.setFilter('municipios-resalte', ['==', ['get', capasMapa.municipios], '']);
  }
  mapa.on('mousemove', sobre);
  mapa.on('click', sobre);
  mapa.on('mouseout', ocultarGlobo);
  mapa.on('movestart', () => { globo.hidden = true; });
  pintarLeyenda();
}

// Cifras de un territorio, las mismas en provincias y municipios; en las provincias, además, su capital.
function htmlGlobo(f, nombreTesela, capital = null) {
  const nombre = f.nombre ?? G.nombreNatural(nombreTesela) ?? f.id;
  if (f.sinDato) return `<b>${esc(nombre)}</b><p>${esc(t('gordo.globo.sin_dato'))}</p>`;
  const piso = estado.piso;
  const filas = [
    [t('gordo.globo.tasado'), eurM2(f.m2)],
    [t('gordo.globo.piso', { piso }), eur(f.importe)],
    [t(f.sobra >= 0 ? 'gordo.globo.sobran' : 'gordo.globo.faltan'), eur(Math.abs(f.sobra))],
    [t('gordo.globo.metros'), metros(f.metros)],
  ];
  if (capital && !capital.sinDato) filas.push([t('gordo.globo.piso_en', { piso, nombre: capital.nombre }), eur(capital.importe)]);
  return `<b>${esc(nombre)}</b><table>${filas.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table>`;
}

// --- Histórico: textos ----------------------------------------------------------------------------

function pintarHistorico() {
  const h = hechos, ult = h.ultimo, pri = h.primero, piso = estado.piso;
  const p = [];
  if (h.subida && h.gravamen) {
    p.push(t('gordo.historico.p1', {
      bruto: eur(ult.premio.bruto), anio_subida: h.subida.anio, bruto_antes: eur(pri.premio.bruto), anio_gravamen: h.gravamen.anio,
      tipo: num(ult.premio.tipo), exento: eur(ult.premio.exento ?? 0), neto: eur(ult.premio.neto), anio_neto: h.netoDesde,
    }));
  }
  p.push((ult.provincias.length
    ? t('gordo.historico.p2_no', { anio: ult.anio, piso, n: ult.provincias.length, total: ult.provinciasCon, lista: nombres(ult.provincias) })
    : t('gordo.historico.p2_si', { anio: ult.anio, piso })) +
    (ult.provincias.length && h.todasProvincias.length ? t('gordo.historico.p2_todas', { tramos: tramosDeAnios(h.todasProvincias) }) : ''));
  p.push(t('gordo.historico.p3', {
    anio_max: h.maximo.anio, m_max: metros(h.maximo.espana.metros), anio_ult: etiqueta(ult.anio), m_ult: metros(ult.espana.metros),
  }) + (h.minimo.anio === ult.anio
    ? t('gordo.historico.p3_minimo', { primero: pri.anio })
    : t('gordo.historico.p3_otro', { anio_min: h.minimo.anio, m_min: metros(h.minimo.espana.metros) })));
  $('go-historico-texto').innerHTML = p.map((x) => `<p>${esc(x)}</p>`).join('');
}

function pintarCapitalesTexto() {
  const h = hechos, ult = h.ultimo, piso = estado.piso;
  const caps = modelo.conDato(modelo.capitalesDe(ult.anio));
  const cara = caps.reduce((x, y) => (y.importe > x.importe ? y : x)), barata = caps.reduce((x, y) => (y.importe < x.importe ? y : x));
  let p2 = ult.capitales.length
    ? t('gordo.capitales.p2_no', { anio: ult.anio, piso, n: ult.capitales.length, total: caps.length, lista: nombres(ult.capitales) })
    : t('gordo.capitales.p2_si', { anio: ult.anio, piso });
  if (ult.capitales.length && h.todasCapitales.length) p2 += t('gordo.capitales.p2_todas', { tramos: tramosDeAnios(h.todasCapitales) });
  if (h.peorCapital) p2 += t('gordo.capitales.p2_peor', { nombre: modelo.nombreMunicipio[h.peorCapital.id], k: h.peorCapital.sorteos, n: modelo.anios.length });
  const p = [
    t('gordo.capitales.p1'),
    p2,
    t('gordo.capitales.p3', { cara: cara.nombre, m_cara: metros(cara.metros), barata: barata.nombre, m_barata: metros(barata.metros) }),
  ];
  $('go-capitales-texto').innerHTML = p.map((x) => `<p>${esc(x)}</p>`).join('');
}

function pintarSelectorCapital() {
  $('go-capital').innerHTML = `<option value="">${esc(t('gordo.capitales.ninguna'))}</option>` +
    modelo.capitales.map((c) => `<option value="${esc(c.id)}"${c.id === estado.capital ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('');
}

// --- Histórico: gráficos ---------------------------------------------------------------------------

const corta = (s) => (s.length > 27 ? `${s.slice(0, 26)}…` : s);

// Líneas en euros con el eje de los sorteos: `series` ({ nombre, color, clase, v(anio) }; null sin
// cifra) con su nombre al final de la línea, y `fondo` (líneas grises sin nombre). El premio lleva un
// punto por sorteo. Al pasar el cursor (o con las flechas), las cifras del sorteo.
function graficar(contenedor, { series, fondo = [], aria }) {
  contenedor.replaceChildren();
  const W = 860, H = 420, m = { t: 30, r: 178, b: 30, l: 62 };
  const { primero, ultimo, anios } = modelo;
  const lienzo = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': aria });
  const paso = modelo.escala > 400000 ? 100000 : 50000;
  const yMax = Math.ceil(modelo.escala / paso) * paso;
  const x = (a) => m.l + (a - primero) / Math.max(1, ultimo - primero) * (W - m.l - m.r);
  const y = (v) => H - m.b - v / yMax * (H - m.t - m.b);
  const eje = svg('g', { class: 'go-eje' }, lienzo);
  for (let v = 0; v <= yMax; v += paso) {
    svg('line', { class: v ? 'go-rejilla' : 'go-base', x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, eje);
    svg('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, eje, v ? num(v) : eur(0));
  }
  for (const a of anios) {
    if (!((a - primero) % 3 === 0 || a === ultimo) || (a !== ultimo && ultimo - a < 2)) continue;
    svg('text', { x: x(a), y: H - m.b + 18, 'text-anchor': 'middle' }, eje, etiqueta(a));
  }
  const camino = (v) => {
    let d = '', abierto = false;
    for (const a of anios) {
      const valor = v(a);
      if (valor === null || valor === undefined) { abierto = false; continue; }
      d += `${abierto ? 'L' : 'M'}${x(a).toFixed(1)} ${y(valor).toFixed(1)}`;
      abierto = true;
    }
    return d;
  };
  for (const s of fondo) svg('path', { class: 'go-linea go-linea-fondo', d: camino(s.v) }, lienzo);
  const hitos = [];
  if (hechos.subida) hitos.push([hechos.subida.anio, t('gordo.grafico.hito_subida', { anio: hechos.subida.anio, importe: eur(hechos.subida.premio.bruto) })]);
  if (hechos.gravamen) hitos.push([hechos.gravamen.anio, t('gordo.grafico.hito_gravamen', { anio: hechos.gravamen.anio, tipo: num(hechos.gravamen.premio.tipo) })]);
  hitos.forEach(([a, texto], k) => {
    svg('line', { class: 'go-hito-linea', x1: x(a), x2: x(a), y1: m.t - 14 + k * 16, y2: y(modelo.premio(a).neto) - 6 }, lienzo);
    svg('text', { class: 'go-hito', x: x(a) + 5, y: m.t - 8 + k * 16 }, lienzo, texto);
  });
  for (const s of series) {
    const linea = svg('path', { class: `go-linea ${s.clase ?? ''}`, d: camino(s.v) }, lienzo);
    if (s.color) linea.style.stroke = s.color;
    if (s.clase === 'go-linea-premio') for (const a of anios) svg('circle', { class: 'go-punto', cx: x(a), cy: y(s.v(a)), r: 4 }, lienzo);
  }
  // Nombres al final de cada línea, sin pisarse
  const fines = series.filter((s) => s.v(ultimo) !== null && s.v(ultimo) !== undefined)
    .map((s) => ({ s, y0: y(s.v(ultimo)), y: y(s.v(ultimo)) })).sort((p, q) => p.y - q.y);
  for (let k = 1; k < fines.length; k++) if (fines[k].y - fines[k - 1].y < 16) fines[k].y = fines[k - 1].y + 16;
  for (const f of fines) {
    const color = f.s.color ?? css('--color-tinta');
    svg('line', { x1: x(ultimo) + 4, x2: x(ultimo) + 12, y1: f.y0, y2: f.y, 'stroke-width': 1.5 }, lienzo).style.stroke = color;
    svg('rect', { x: x(ultimo) + 14, y: f.y - 5, width: 8, height: 8, rx: 2 }, lienzo).style.fill = color;
    svg('text', { class: 'go-fin', x: x(ultimo) + 26, y: f.y + 4 }, lienzo, corta(f.s.nombre));
  }
  const cursor = svg('line', { class: 'go-cursor', y1: m.t, y2: H - m.b, visibility: 'hidden' }, lienzo);
  const zona = svg('rect', { class: 'go-zona', x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, tabindex: 0, 'aria-label': t('gordo.grafico.recorre') }, lienzo);
  const globo = document.createElement('div');
  globo.className = 'go-globo';
  globo.hidden = true;
  contenedor.append(lienzo, globo);
  let foco = ultimo;
  const mostrar = (a) => {
    foco = a;
    cursor.setAttribute('x1', x(a)); cursor.setAttribute('x2', x(a)); cursor.setAttribute('visibility', 'visible');
    const filas = series.filter((s) => s.v(a) !== null && s.v(a) !== undefined).sort((p, q) => q.v(a) - p.v(a));
    globo.innerHTML = `<b>${esc(periodoTexto(a))}</b><table>${filas.map((s) =>
      `<tr><td><span class="go-clave" style="background:${esc(s.color ?? css('--color-tinta'))}"></span>${esc(s.nombre)}</td><td>${esc(eur(s.v(a)))}</td></tr>`).join('')}</table>`;
    globo.hidden = false;
    const ancho = lienzo.getBoundingClientRect().width, px = x(a) / W * ancho;
    globo.style.left = `${Math.max(0, Math.min(ancho - globo.offsetWidth, px > ancho / 2 ? px - globo.offsetWidth - 12 : px + 12))}px`;
    globo.style.top = '8%';
  };
  const ocultar = () => { globo.hidden = true; cursor.setAttribute('visibility', 'hidden'); };
  const deRaton = (e) => {
    const caja = lienzo.getBoundingClientRect();
    const vx = (e.clientX - caja.left) / caja.width * W;
    mostrar(Math.max(primero, Math.min(ultimo, Math.round(primero + (vx - m.l) / (W - m.l - m.r) * (ultimo - primero)))));
  };
  zona.addEventListener('pointermove', deRaton);
  zona.addEventListener('pointerdown', deRaton);
  zona.addEventListener('pointerleave', ocultar);
  zona.addEventListener('blur', ocultar);
  zona.addEventListener('focus', () => mostrar(foco));
  zona.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') mostrar(Math.max(primero, foco - 1));
    if (e.key === 'ArrowRight') mostrar(Math.min(ultimo, foco + 1));
  });
}

const seriePremio = () => ({ clase: 'go-linea-premio', nombre: t('gordo.grafico.premio'), color: null, v: (a) => modelo.premio(a).neto });
const notaUltimo = () => (modelo.periodo(modelo.ultimo).parcial ? t('gordo.grafico.nota_ultimo', { anio: modelo.ultimo, periodo: periodoTexto(modelo.ultimo) }) : '');
const valorDe = (f) => (f.sinDato ? null : f.importe);

function pintarGraficos() {
  const paleta = VAR_SERIES.map(css);
  const caras = modelo.provinciasCaras(PROVINCIAS_DESTACADAS);
  const color = G.repartirColores(caras.map((f) => f.id), paleta, coloresFijos);
  graficar($('go-grafico'), {
    aria: t('gordo.grafico.aria', { piso: estado.piso }),
    series: [
      { clase: 'go-linea-espana', nombre: t('gordo.grafico.espana'), color: css('--color-tenue'), v: (a) => valorDe(modelo.espana(a)) },
      ...caras.map((f) => ({ nombre: f.nombre, color: color[f.id], v: (a) => valorDe(modelo.provincia(a, f.id)) })),
      seriePremio(),
    ],
    fondo: modelo.provincias.filter((p) => !caras.some((f) => f.id === p.id)).map((p) => ({ v: (a) => valorDe(modelo.provincia(a, p.id)) })),
  });
  $('go-grafico-pie').textContent = t('gordo.grafico.pie', { piso: estado.piso, n: caras.length }) + notaUltimo();
  pintarGraficoCapitales();
}

function pintarGraficoCapitales() {
  const paleta = VAR_SERIES.map(css);
  const caras = modelo.capitalesCaras(Math.min(CAPITALES_DESTACADAS, paleta.length));
  const provinciaDe = Object.fromEntries(modelo.capitales.map((c) => [c.id, c.provincia]));
  const color = G.repartirColores(caras.map((f) => provinciaDe[f.id]), paleta, coloresFijos);
  const v = (id) => (a) => valorDe(modelo.municipio(a, id));
  const series = caras.map((f) => ({ nombre: f.nombre, color: color[provinciaDe[f.id]], v: v(f.id) }));
  const elegida = estado.capital && !caras.some((f) => f.id === estado.capital) ? estado.capital : null;
  if (elegida) series.unshift({ clase: 'go-linea-elegida', nombre: modelo.nombreMunicipio[elegida], color: null, v: v(elegida) });
  series.push(seriePremio());
  graficar($('go-grafico-capitales'), {
    aria: t('gordo.capitales.grafico_aria', { piso: estado.piso }), series,
    fondo: modelo.capitales.filter((c) => c.id !== elegida && !caras.some((f) => f.id === c.id)).map((c) => ({ v: v(c.id) })),
  });
  $('go-capitales-pie').textContent = t('gordo.capitales.pie', { piso: estado.piso, n: caras.length }) + notaUltimo();
}

// --- Tabla y método --------------------------------------------------------------------------------

function pintarTabla() {
  const columnas = ['sorteo', 'decimo', 'gravamen', 'queda', 'tasado', 'metros', 'provincias', 'capitales'];
  const conLista = (filas) => (filas.length ? t('gordo.tabla.n_lista', { n: filas.length, lista: nombres(filas) }) : t('gordo.tabla.ninguna'));
  $('go-tabla').innerHTML =
    `<thead><tr>${columnas.map((c, k) => `<th scope="col"${k >= columnas.length - 2 ? ' class="go-izq"' : ''}>${esc(t(`gordo.tabla.col.${c}`, { piso: estado.piso }))}</th>`).join('')}</tr></thead><tbody>` +
    [...hechos.serie].reverse().map((s) =>
      `<tr data-anio="${s.anio}"${s.anio === estado.anio ? ' class="go-actual"' : ''}><td>${esc(etiqueta(s.anio))}</td><td>${esc(eur(s.premio.bruto))}</td>` +
      `<td>${s.premio.gravamen ? esc(eur(s.premio.gravamen)) : '—'}</td><td>${esc(eur(s.premio.neto))}</td><td>${esc(num(Math.round(s.espana.m2)))}</td>` +
      `<td>${esc(num(Math.round(s.espana.metros)))}</td>` +
      `<td class="go-izq">${esc(conLista(s.provincias))}</td><td class="go-izq">${esc(conLista(s.capitales))}</td></tr>`).join('') + '</tbody>';
}

function pintarMetodo() {
  const ult = modelo.ultimo, per = modelo.periodo(ult), h = hechos;
  const exentos = [];
  let previo = null;
  for (const s of h.serie) {
    if (s.premio.exento === null || s.premio.exento === undefined || s.premio.exento === previo) continue;
    exentos.push(t('gordo.metodo.exento_item', { exento: eur(s.premio.exento), anio: s.anio }));
    previo = s.premio.exento;
  }
  const puntos = [
    t('gordo.metodo.precio'),
    t('gordo.metodo.escalas'),
    t('gordo.metodo.piso', { pisos: new Intl.ListFormat(t.idioma === 'en' ? 'en-GB' : 'es-ES', { style: 'long', type: 'disjunction' }).format(G.PISOS.map(String)), defecto: G.PISO_DEFECTO }),
    t('gordo.metodo.anio') + (per.parcial ? t('gordo.metodo.anio_parcial', { anio: ult, periodo: periodoTexto(ult) }) : ''),
    t('gordo.metodo.premio', {
      bruto_antes: eur(h.primero.premio.bruto), primero: modelo.primero, anio_antes: h.subida ? h.subida.anio - 1 : modelo.ultimo,
      bruto: eur(h.ultimo.premio.bruto), anio_subida: h.subida?.anio ?? modelo.primero, anio_gravamen: h.gravamen?.anio ?? '',
      tipo: num(h.ultimo.premio.tipo), lista: lista(exentos),
    }),
    t('gordo.metodo.fuera'),
    t('gordo.metodo.compuerta'),
  ];
  $('go-metodo').innerHTML = puntos.map((x) => `<li>${esc(x)}</li>`).join('');
  $('go-pie-version').textContent = t('gordo.pie.version', { tasado: datos.versiones?.mivau_valor_tasado ?? '', fecha: datos.version });
}

iniciar();
