// Controlador de mapa.html, el atlas de la puerta Explora (tarea 67, decisiones del autor del 18-dic-2026): el núcleo
// (principal.js) en el modo «mapa», coloreado solo por el indicador de la barra de la vista, sin la columna lateral
// ni nada del sueldo. «Ver como tabla» es del núcleo (las dos páginas). Los enlaces de mapa.html con algo del juego
// (claves del sueldo, un recorrido, #tu-sueldo o un sueldo tras «#») ya han ido a sueldo.html antes de pintar nada
// (la regla en línea de su <head>); si aun así llega algo de eso, se quita.

import { iniciar } from './principal.js';
import { CLAVES_SUELDO, PAGINAS } from './modos.js';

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
});
