// Modos de mapa.html (decisión del autor, 28-nov-2026: «la de mapa es para explorar, solo coloreado por
// los indicadores que vas marcando, no por el sueldo»; la columna lateral, solo en «Tu sueldo»):
//   - «mapa»: el mapa a todo el ancho, coloreado solo por el indicador de la barra de la vista, con los
//     supuestos de por defecto (los de la tabla larga), sin la columna lateral; la ficha flotante sigue;
//   - «sueldo»: la columna lateral con «Tu sueldo» (el sueldo, las fichas de perfil, la superficie, el
//     umbral, los otros gastos y la regla) y el mapa coloreado por ellos, como antes;
//   - «historia»: un recorrido guiado (?historia=…): la columna lateral con el panel del paso y sin la
//     tarjeta del sueldo; cada paso pinta lo suyo, también «¿te llega?» con su ficha de perfil.
// En la dirección no hay clave nueva: «Tu sueldo» es el ancla #tu-sueldo (la del menú, la portada y los
// enlaces ya compartidos) o cualquier clave del sueldo en la consulta (ficha, superficie, umbral,
// gastos, regla, línea) o un sueldo compartido tras «#»; sin nada de eso, «Mapa». Sin `mapa=`, cada modo
// abre con su mapa por defecto (MAPAS_POR_DEFECTO; 29-nov-2026). Lógica sin DOM.

export const ANCLA_SUELDO = '#tu-sueldo';
export const CLAVES_SUELDO = ['ficha', 'superficie', 'umbral', 'gastos', 'regla', 'linea'];
export const MODOS = ['mapa', 'sueldo', 'historia'];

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

// Modo de una dirección: el estado leído de la consulta, el sueldo compartido (o null) y el fragmento.
export function modoDeDireccion({ estado = {}, sueldo = null, hash = '' } = {}) {
  if (estado.historia) return 'historia';
  return hash === ANCLA_SUELDO || Boolean(sueldo) || tieneClavesSueldo(estado) ? 'sueldo' : 'mapa';
}

// Entrada del menú marcada en cada modo
export const entradaDelMenu = (modo) => ({ sueldo: 'nav.tu_sueldo', historia: 'nav.historias' }[modo] ?? 'nav.mapa');

// Puerta de cada modo (tres puertas, decisión del autor, 2-dic-2026): «Mapa» es de Explora; «Tu sueldo» y
// el modo historia, de Juega. Marca la puerta de la cabecera y elige el menú que se ve (body[data-puerta]).
export const puertaDelModo = (modo) => (modo === 'sueldo' || modo === 'historia' ? 'juega' : 'explora');

// Al pasar a «Mapa»: quita del estado las claves del sueldo y las devuelve aparte (para volver a «Tu
// sueldo» como se dejó). Cambia `estado`.
export function apartarSueldo(estado) {
  const apartadas = {};
  for (const k of CLAVES_SUELDO) {
    if (conValor(estado[k])) apartadas[k] = estado[k];
    estado[k] = undefined;
  }
  return apartadas;
}

// Al volver a «Tu sueldo»: repone las claves apartadas que el estado no haya vuelto a fijar entretanto.
export function devolverSueldo(estado, apartadas) {
  for (const [k, valor] of Object.entries(apartadas ?? {})) if (!conValor(estado[k])) estado[k] = valor;
  return estado;
}

// En «Tu sueldo» sin ninguna clave del sueldo en la consulta, la dirección lleva #tu-sueldo para que al
// volver a abrirla siga en ese modo; con alguna, no hace falta (y un sueldo compartido no se deja: se
// borra al leerlo). Devuelve el fragmento que debe llevar, o null si no hay que tocarlo.
export function fragmentoDelModo(modo, estado, hash) {
  if (modo === 'sueldo') return !hash && !tieneClavesSueldo(estado) ? ANCLA_SUELDO : null;
  if (modo === 'mapa') return hash === ANCLA_SUELDO ? '' : null;
  return null;
}
