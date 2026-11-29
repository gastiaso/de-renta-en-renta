// Ficha flotante (decisión del autor, 28-nov-2026). En escritorio la ficha (sección, municipio,
// provincia, comunidad o suelo sin sección) ya no va al pie de la columna lateral, donde aparecía sin
// que se notase, sino en un panel que flota sobre el mapa, a la derecha (sitio.css). Aquí:
//   - el foco: al elegir un territorio (clic, Intro en el mapa, buscador, sección con que comparar),
//     el foco va al panel; al cerrarlo (× o Escape), vuelve a donde estaba. Al abrir la página con
//     una ficha en la dirección o al pasar un paso de una historia, el foco no se mueve;
//   - Escape cierra la ficha, con el foco en el panel o en el mapa;
//   - el hueco que tapa el panel (y la leyenda abierta), para encuadrar lo elegido en la parte del
//     mapa que se ve y apartarlo si el clic cae donde va a abrirse el panel (mapa.js).
// En pantallas estrechas no hace nada: la ficha va debajo del mapa, como antes (movil.js).

import { esPantallaEstrecha } from './movil.js';

// Hueco sobre el mapa, en px desde cada borde: a la derecha, el panel de la ficha con su margen; a
// la izquierda, la leyenda si está abierta y ocupa más de un tercio del alto del mapa (abajo a la
// izquierda, con poco alto, no estorba). Si los dos juntos dejan menos de `minimo` px libres, solo
// cuenta el panel. Rectángulos de getBoundingClientRect(): `marco` (el mapa), `ficha` y `leyenda`.
// A 1280 px de ancho, con la leyenda abierta, quedan unos 140 px entre ella y el panel.
export function huecoSobreMapa(marco, ficha, leyenda = null, { margen = 10, minimo = 60 } = {}) {
  if (!marco || !ficha || !(marco.width > 0) || !(ficha.width > 0)) return null;
  const derecha = Math.max(0, Math.round(marco.right - ficha.left)) + margen;
  let izquierda = leyenda && leyenda.width > 0 && leyenda.height > marco.height / 3
    ? Math.max(0, Math.round(leyenda.right - marco.left)) + margen : 0;
  if (marco.width - derecha - izquierda < minimo) izquierda = 0;
  if (marco.width - derecha < minimo) return null;   // el panel lo tapa casi todo: sin hueco
  return { izquierda, derecha };
}

// Relleno de fitBounds() de MapLibre con el hueco: `base` arriba y abajo, y el hueco más `base` a
// izquierda y derecha. Si no quedan `minimo` px en medio, el margen de los lados se estrecha (hasta
// 4 px); si aun así no caben, el hueco de la leyenda se deja; y si tampoco, el de siempre (`base`).
export function rellenoConHueco(base, hueco, ancho, minimo = 60) {
  if (!hueco || !(ancho > 0)) return base;
  for (const izquierda of [hueco.izquierda, 0]) {
    const lado = Math.min(base, Math.floor((ancho - izquierda - hueco.derecha - minimo) / 2));
    if (lado >= 4) return { top: base, bottom: base, left: izquierda + lado, right: hueco.derecha + lado };
  }
  return base;
}

// Cuánto hay que mover el mapa (px en horizontal, para panBy) para que el punto pulsado quede en
// medio de la parte libre, si cae debajo del panel; 0 si se ve. `punto`: { x, y } en el mapa.
export function desplazamientoApartar(punto, hueco, ancho) {
  if (!punto || !hueco || !(ancho > 0)) return 0;
  const libre = ancho - hueco.derecha;
  if (punto.x <= libre - 8) return 0;
  return Math.round(punto.x - (hueco.izquierda + libre) / 2);
}

// Modo historia (29-nov-2026): cuánto correr el centro de un paso, en px, para el `offset` de flyTo() y
// easeTo() de MapLibre, para que quede en medio de la parte del mapa que deja libre la ficha flotante (y la
// leyenda abierta y alta), y no debajo del panel. Sin hueco (sin ficha, en el móvil), [0, 0]. El offset no se
// queda en el mapa, a diferencia del `padding`: lo que se toque después va como siempre.
export const desplazamientoCentro = (hueco) => (hueco ? [Math.round((hueco.izquierda - hueco.derecha) / 2), 0] : [0, 0]);

// Lo que espera el foco a que se pinte la ficha elegida (sus datos pueden tardar en llegar).
export const PLAZO_FOCO = 4000;

// ¿Hay que devolver el foco al cerrar? Solo si estaba en el panel o se ha quedado en ninguna parte
// (el botón de cierre desaparece al repintar). `activo`: document.activeElement.
export const hayQueDevolverFoco = (activo, ficha, cuerpo) => !activo || activo === cuerpo || Boolean(ficha?.contains?.(activo));

// Mapa libre (px) por debajo del cual, al abrirse el panel, la leyenda se pliega sola (a 1280 px de
// ancho quedan unos 140 px entre la leyenda abierta y el panel; a 1440, unos 290).
export const LIBRE_MINIMO = 200;

// ¿Plegar la leyenda al abrirse el panel? Sí si está abierta y entre ella y el panel quedan menos de
// `minimo` px del mapa, o si tapa los controles del mapa. Rectángulos: `marco`, `ficha`, `leyenda`
// y `controles` (el grupo de arriba a la derecha), o null.
export function hayQuePlegarLeyenda(marco, ficha, leyenda, controles = null, minimo = LIBRE_MINIMO) {
  if (!marco || !ficha || !leyenda || !(leyenda.width > 0) || !(ficha.width > 0)) return false;
  if (ficha.left - leyenda.right < minimo) return true;
  return Boolean(controles && controles.width > 0 && leyenda.right > controles.left && leyenda.top < controles.bottom);
}

// Cómo va la leyenda abierta con el panel abierto (29-nov-2026: compacta en lugar de plegarla): «completa» si
// cabe (deja `minimo` px de mapa hasta el panel y no tapa los controles); si no, «compacta» (título, unidad,
// regla, cortes y claves, más estrecha; sitio.css) si así cabe; y si tampoco, «plegada», como antes.
// `completa` y `compacta`: los rectángulos de la leyenda en cada forma (la compacta, o null si no se midió).
export function formaLeyenda(marco, ficha, completa, compacta = null, controles = null, minimo = LIBRE_MINIMO) {
  if (!hayQuePlegarLeyenda(marco, ficha, completa, controles, minimo)) return 'completa';
  if (compacta && !hayQuePlegarLeyenda(marco, ficha, compacta, controles, minimo)) return 'compacta';
  return 'plegada';
}

// `ficha`: el panel (#ficha, con tabindex="-1"); `mapa`: el contenedor del mapa (#mapa), donde
// Escape también cierra; `abierta()`: si hay ficha que cerrar (un territorio elegido); `alAbrir()`:
// cuando el panel pasa de vacío a tener algo que enseñar (en escritorio); `alCerrar()`: cuando vuelve a
// quedar vacío (la leyenda recupera su forma entera; 29-nov-2026).
export function crearFichaFlotante({ ficha, mapa = null, abierta = () => true, alAbrir = null, alCerrar = null, ventana = globalThis }) {
  let vuelta = null;   // donde estaba el foco antes de abrir el panel
  let pendiente = 0;   // hasta cuándo (ms) hay que llevar el foco al panel en cuanto se pinte
  const flotante = () => Boolean(ficha) && !esPantallaEstrecha(ventana);
  const doc = ventana.document;
  const cerrar = () => ficha?.querySelector?.('.ficha-cerrar')?.click();
  // La ficha de un territorio se pinta cuando llegan sus datos: mientras está vacía, el panel no se ve
  // ni puede tener el foco, que espera (como mucho, PLAZO_FOCO ms) a que cambie su estado.
  const pintada = () => ficha?.dataset?.estado && ficha.dataset.estado !== 'vacia';
  const enfocarSiToca = () => {
    if (!pendiente || Date.now() > pendiente || !pintada()) return;
    pendiente = 0;
    ficha.focus({ preventScroll: true });
  };
  let antes = ficha?.dataset?.estado ?? 'vacia';
  const alCambiarEstado = () => {
    const ahora = ficha.dataset.estado ?? 'vacia';
    if (antes === 'vacia' && ahora !== 'vacia' && flotante()) alAbrir?.();
    if (antes !== 'vacia' && ahora === 'vacia') alCerrar?.();
    antes = ahora;
    enfocarSiToca();
  };
  if (ficha && typeof ventana.MutationObserver === 'function') {
    new ventana.MutationObserver(alCambiarEstado).observe(ficha, { attributes: true, attributeFilter: ['data-estado'] });
  }

  const alTeclear = (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || !flotante() || !abierta()) return;
    if (!ficha.querySelector?.('.ficha-cerrar')) return;
    e.preventDefault();
    cerrar();
  };
  ficha?.addEventListener?.('keydown', alTeclear);
  mapa?.addEventListener?.('keydown', alTeclear);

  return {
    flotante,
    // Tras una elección de quien visita: el foco, al panel (después de pintarlo).
    enfocar() {
      if (!flotante()) return;
      const activo = doc?.activeElement;
      if (activo && activo !== doc.body && !ficha.contains(activo)) vuelta = activo;
      pendiente = Date.now() + PLAZO_FOCO;
      ventana.requestAnimationFrame(enfocarSiToca);
    },
    // Tras cerrar con × o Escape: el foco, a donde estaba (o al mapa).
    devolverFoco() {
      if (!flotante() || !hayQueDevolverFoco(doc?.activeElement, ficha, doc?.body)) return;
      const destino = vuelta?.isConnected ? vuelta : mapa?.querySelector?.('canvas');
      vuelta = null;
      pendiente = 0;
      destino?.focus?.({ preventScroll: true });
    },
  };
}
