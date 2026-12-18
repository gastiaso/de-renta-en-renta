// Controlador de mapa.html, el atlas de la puerta Explora (tarea 67, decisiones del autor del 18-dic-2026): el núcleo
// (principal.js) en el modo «mapa», coloreado solo por el indicador de la barra de la vista, sin la columna lateral
// ni nada del sueldo, y «Ver como tabla», cuyo módulo (tabla_vista.js) se pide al pulsar el botón. Los enlaces de
// mapa.html con algo del juego (claves del sueldo, un recorrido, #tu-sueldo o un sueldo tras «#») ya han ido a
// sueldo.html antes de pintar nada (redireccion.js); si aun así llega algo de eso, se quita.

import { iniciar } from './principal.js';
import { CLAVES_SUELDO, PAGINAS } from './modos.js';

let tabla = null;          // diálogo «Ver como tabla» (tabla_vista.js), al primer uso
let preparando = false;    // sin desactivar el botón: conserva el foco, al que vuelve al cerrar la tabla

async function abrirTabla(api, boton) {
  if (!api.listo || preparando) return;
  preparando = true;
  try {
    const modulo = await import('./tabla_vista.js');
    tabla ??= modulo.crearTablaVista({ dialogo: document.getElementById('tabla-vista'), origen: boton });
    tabla.abrir({ t: api.t, ...(await api.datosTabla(modulo.codigosEnVista)) });
  } catch (error) {
    console.error(error);
    api.avisarBarra(api.t('interfaz.tabla.error'), true);
  } finally {
    preparando = false;
  }
}

iniciar({
  nombre: 'atlas',
  archivo: PAGINAS.atlas,
  titulo: 'nav.mapa',
  alEmpezar(api) {
    for (const k of CLAVES_SUELDO) api.estado[k] = undefined;
    api.estado.historia = undefined;
    api.estado.paso = undefined;
    api.ponerSueldo(null);
    api.ponerDesdePortada(false);
  },
  preparar(api) {
    const boton = document.getElementById('vista-tabla');
    boton?.addEventListener('click', () => abrirTabla(api, boton));
  },
});
