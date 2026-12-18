// Páginas y modos del explorador (tarea 67, decisiones del autor del 18-dic-2026). El núcleo, principal.js, es común
// a las dos páginas y lleva el cálculo de «¿te llega?»; encima, un controlador por página:
//   - mapa.html (atlas.js), de Explora: modo «mapa», el mapa a todo el ancho, coloreado solo por el indicador de la
//     barra de la vista y con los supuestos de por defecto (decisión del autor, 28-nov-2026: «la de mapa es para
//     explorar, solo coloreado por los indicadores que vas marcando, no por el sueldo»), sin la columna lateral;
//   - sueldo.html (juego.js), de Juega: modo «sueldo», la columna lateral con «Tu sueldo» (el sueldo, las fichas de
//     perfil, la superficie, el umbral, los otros gastos y la regla) y el mapa coloreado por ellos; y modo «historia»,
//     un recorrido guiado (?historia=…), con el panel del paso y sin la tarjeta del sueldo.
// Los enlaces ya compartidos de mapa.html que traen claves del sueldo, un recorrido, el ancla #tu-sueldo o un sueldo
// tras «#» van a sueldo.html antes de pintar nada (redireccion.js, que repite CLAVES_JUEGO). Al pasar de una página a
// la otra, la vista viaja en el enlace (enlaceDePagina) y el sueldo escrito y sus claves, en el almacenamiento de la
// pestaña (guardarEnPestana): no sale del dispositivo y se borra al cerrarla. Sin `mapa=`, cada modo abre con su mapa
// por defecto (MAPAS_POR_DEFECTO; 29-nov-2026). Lógica sin DOM.

import { consulta, esValida } from './estado.js';
import { SUPUESTOS } from './supuestos.js';

export const ANCLA_SUELDO = '#tu-sueldo';
export const CLAVES_SUELDO = ['ficha', 'superficie', 'umbral', 'gastos', 'regla', 'linea'];
// Las del juego: las del sueldo y el recorrido (redireccion.js lleva la misma lista)
export const CLAVES_JUEGO = [...CLAVES_SUELDO, 'historia'];
// Las de la vista que viajan de una página a la otra: ni las del sueldo ni las del recorrido
export const CLAVES_VISTA = ['idioma', 'mapa', 'anio', 'tipologia', 'ahorro', 'seccion', 'comparar', 'vista', 'territorio', 'escala'];
export const MODOS = ['mapa', 'sueldo', 'historia'];
export const PAGINAS = { atlas: 'mapa.html', juego: 'sueldo.html' };

// Mapa con que abre cada modo cuando la dirección no trae `mapa=` (decisión del autor, 29-nov-2026): «Mapa»,
// el alquiler mensual mediano (SERPAVI), para explorar sin cuentas propias; «Tu sueldo» y los recorridos, el
// sueldo necesario, como hasta ahora. Una dirección con `mapa=` manda siempre.
export const MAPAS_POR_DEFECTO = { mapa: 'alquiler_mes', sueldo: 'sueldo_necesario', historia: 'sueldo_necesario' };

// Mapa por defecto del modo, de los que trae el manifiesto (`mapas`): si falta, el del sueldo y, si
// tampoco está, el primero. Sin `mapas`, el nombre tal cual.
export function mapaPorDefecto(modo, mapas = null) {
  const propio = MAPAS_POR_DEFECTO[modo] ?? MAPAS_POR_DEFECTO.mapa;
  if (!mapas) return propio;
  if (mapas[propio]) return propio;
  return mapas[MAPAS_POR_DEFECTO.sueldo] ? MAPAS_POR_DEFECTO.sueldo : Object.keys(mapas)[0];
}

// Al cambiar de modo: si el mapa no lo eligió nadie (ni la dirección, ni la barra, ni un paso), pasa al
// mapa por defecto del modo nuevo; si lo eligió alguien, se queda. Devuelve el mapa que toca.
export function mapaAlCambiarModo({ mapa, elegido = false, nuevo, mapas = null }) {
  if (elegido && mapa && (!mapas || mapas[mapa])) return mapa;
  return mapaPorDefecto(nuevo, mapas);
}

const conValor = (x) => x !== undefined && x !== null && x !== '';

// ¿Lleva el estado alguna clave del sueldo?
export const tieneClavesSueldo = (estado) => CLAVES_SUELDO.some((k) => conValor(estado?.[k]));

// ¿Es del juego una dirección? Alguna clave del sueldo o un recorrido en la consulta, el ancla de «Tu sueldo» o un
// sueldo tras «#». Lo mismo que destinoRedireccion() de redireccion.js, con el estado ya leído.
export function esDelJuego({ estado = {}, hash = '' } = {}) {
  return CLAVES_JUEGO.some((k) => conValor(estado[k])) || hash === ANCLA_SUELDO || /^#(?:.*&)?sueldo=/.test(hash);
}

// Modo con que abre una página: mapa.html, siempre «mapa»; sueldo.html, «historia» con un recorrido y si no, «sueldo».
export const modoDeDireccion = ({ pagina = 'juego', estado = {} } = {}) => (pagina === 'atlas' ? 'mapa' : estado.historia ? 'historia' : 'sueldo');

// Entrada del menú marcada en cada modo
export const entradaDelMenu = (modo) => ({ sueldo: 'nav.tu_sueldo', historia: 'nav.historias' }[modo] ?? 'nav.mapa');

// Puerta de cada modo (tres puertas, decisión del autor, 2-dic-2026): «Mapa» es de Explora; «Tu sueldo» y
// el modo historia, de Juega. Marca la puerta de la cabecera y elige el menú que se ve (body[data-puerta]).
export const puertaDelModo = (modo) => (modo === 'sueldo' || modo === 'historia' ? 'juega' : 'explora');

// Enlace a la otra página (`pagina`: «atlas» o «juego») con la vista del estado (CLAVES_VISTA). El mapa, solo si
// lo eligió alguien: si no, la otra página abre con el suyo (MAPAS_POR_DEFECTO); el castellano, sin clave.
export function enlaceDePagina(pagina, estado = {}, { mapaElegido = false } = {}) {
  const vista = {};
  for (const k of CLAVES_VISTA) if (conValor(estado[k])) vista[k] = estado[k];
  if (!mapaElegido) delete vista.mapa;
  if (vista.idioma === 'es') delete vista.idioma;
  return `${PAGINAS[pagina]}${consulta(vista)}`;
}

// --- El sueldo en la pestaña (decisión del autor, 18-dic-2026) --------------------------------------------------

export const CLAVE_PESTANA = 'de-renta-en-renta.sueldo';

// Guarda en `almacen` (sessionStorage) el sueldo escrito ({ neto, pagas, segundo }) y las claves del sueldo del
// estado; sin nada que guardar, lo borra. Sin almacenamiento (o si lo rechaza), nada: como al recargar.
export function guardarEnPestana(almacen, { sueldo = null, estado = {} } = {}) {
  if (!almacen) return;
  const claves = {};
  for (const k of CLAVES_SUELDO) if (conValor(estado[k])) claves[k] = estado[k];
  const s = sueldo?.neto ? { neto: sueldo.neto, pagas: sueldo.pagas === 14 ? 14 : 12, segundo: sueldo.segundo ?? null } : null;
  try {
    if (!s && !Object.keys(claves).length) almacen.removeItem(CLAVE_PESTANA);
    else almacen.setItem(CLAVE_PESTANA, JSON.stringify({ sueldo: s, claves }));
  } catch {
    // sin almacenamiento de la pestaña: el sueldo sigue solo en memoria
  }
}

// Lo guardado en la pestaña, con las mismas reglas que la dirección (estado.js) y el tope del sueldo: { sueldo,
// claves }, o null si no hay nada que valga.
export function leerDePestana(almacen) {
  let guardado = null;
  try {
    guardado = JSON.parse(almacen?.getItem(CLAVE_PESTANA) ?? 'null');
  } catch {
    return null;
  }
  if (!guardado || typeof guardado !== 'object') return null;
  const claves = {};
  for (const k of CLAVES_SUELDO) {
    const valor = guardado.claves?.[k];
    if (conValor(valor) && esValida(k, valor)) claves[k] = valor;
  }
  const neto = Number(guardado.sueldo?.neto);
  const segundo = Number(guardado.sueldo?.segundo);
  const sueldo = Number.isFinite(neto) && neto > 0 && neto <= SUPUESTOS.sueldo_maximo
    ? { neto, pagas: guardado.sueldo.pagas === 14 ? 14 : 12, segundo: Number.isFinite(segundo) && segundo > 0 && segundo <= SUPUESTOS.sueldo_maximo ? segundo : null }
    : null;
  return sueldo || Object.keys(claves).length ? { sueldo, claves } : null;
}

// Al abrir sueldo.html, lo guardado en la pestaña, salvo con un sueldo en la dirección (tras «#») o un recorrido:
//   - una entrada sin vista propia (ni `mapa=` ni claves del sueldo: el menú, el inicio, una casilla con #tu-sueldo):
//     «Tu sueldo» como se dejó, con sus claves y el sueldo escrito;
//   - con vista o claves propias (un enlace compartido, una casilla con su ficha, «atrás»), mandan ellas, y el sueldo
//     escrito vuelve solo si la dirección pide «Tu ficha» (`ficha=peon`, que no lleva la cifra).
// Pone las claves en `estado` y devuelve el sueldo que toca (el de la dirección, el guardado o null).
export function reponerDePestana(estado, sueldo, guardado) {
  if (!guardado || sueldo || estado.historia) return sueldo;
  if (!tieneClavesSueldo(estado) && !conValor(estado.mapa)) {
    Object.assign(estado, guardado.claves);
    return guardado.sueldo;
  }
  return estado.ficha === 'peon' ? guardado.sueldo : null;
}
