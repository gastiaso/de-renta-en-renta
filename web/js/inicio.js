// Inicio (index.html; docs/especificacion_portada.md, §1 bis): las tres puertas de la web (decisión del
// autor, 2-dic-2026): Juega (el tablero, «Tu sueldo» y el modo historia), Explora (el mapa, la Máquina
// del tiempo y «Sobrecarga») y Lee (los estudios; «próximamente» hasta el primero). Los enlaces y los
// textos están en el HTML (se ven sin JavaScript); aquí, el idioma y el pie con la fecha de los datos.
// Lo que no toca el DOM lo usan también las pruebas (pruebas/web/inicio.test.mjs).

import { cargarIdioma, traducirPagina } from './i18n.js';
import { fechaLarga, lineaTransparencia } from './transparencia.js';

// Idioma de la consulta: «en» con ?idioma=en; si no, castellano.
export const idiomaDeConsulta = (busqueda) => (new URLSearchParams(busqueda ?? '').get('idioma') === 'en' ? 'en' : 'es');

// Fecha de los datos del pie: la del release (descargas/version.json) o, sin él, la de la exportación
// del pipeline (`generado` del manifiesto); con la muestra de ejemplo, ninguna.
export function fechaDatos(version, manifiesto) {
  if (manifiesto?.ejemplo) return null;
  return version?.fecha ?? manifiesto?.generado ?? null;
}

const $ = (id) => document.getElementById(id);
let t;
let idioma = 'es';
let fecha = null;

async function pedirJson(ruta) {
  const respuesta = await fetch(ruta);
  if (!respuesta.ok) throw new Error(`${ruta}: ${respuesta.status}`);
  return respuesta.json();
}

function pintarPie() {
  const larga = fechaLarga(fecha, t.idioma);
  const p = $('inicio-pie-fecha');
  p.hidden = !larga;
  p.textContent = larga ? t('portada.pie.fecha', { fecha: larga }) : '';
  $('inicio-pie-transparencia').replaceChildren(...lineaTransparencia(t, { erratas: true }).childNodes);
}

function pintar() {
  traducirPagina(t);
  document.title = t('inicio.titulo_pagina');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('inicio.descripcion'));
  for (const b of document.querySelectorAll('[data-idioma]')) b.setAttribute('aria-pressed', String(b.dataset.idioma === t.idioma));
  pintarPie();
}

async function cambiarIdioma(nuevo) {
  if (nuevo === idioma) return;
  idioma = nuevo;
  t = await cargarIdioma(idioma);
  history.replaceState(null, '', `${location.pathname}${idioma === 'en' ? '?idioma=en' : ''}`);
  pintar();
}

async function iniciar() {
  idioma = idiomaDeConsulta(location.search);
  t = await cargarIdioma(idioma);
  pintar();
  for (const b of document.querySelectorAll('[data-idioma]')) b.addEventListener('click', () => cambiarIdioma(b.dataset.idioma));
  const [version, manifiesto] = await Promise.all([
    pedirJson('descargas/version.json').catch(() => null),
    pedirJson('datos/manifiesto.json').catch(() => null),
  ]);
  fecha = fechaDatos(version, manifiesto);
  pintarPie();
}

if (typeof document !== 'undefined' && document.querySelector('.inicio')) iniciar();
