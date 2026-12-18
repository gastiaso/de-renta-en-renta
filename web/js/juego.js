// Controlador de sueldo.html, de la puerta Juega (tarea 67, decisiones del autor del 18-dic-2026): el núcleo
// (principal.js) con la columna lateral, en dos modos (modos.js):
//   - «sueldo»: la tarjeta «Tu sueldo» (panel_sueldo.js), con «Compartir» (compartir.js) y el aviso antes de la imagen
//     de «¿te llega?» con «Tu ficha» (aviso_imagen.js);
//   - «historia»: los recorridos guiados (?historia=…&paso=…; tarea 49; historias.js y panel_historia.js), con el
//     panel del paso y sin la tarjeta del sueldo. Al salir, «Tu sueldo».
// El sueldo escrito y sus claves van al almacenamiento de la pestaña (sessionStorage) al cambiarlos y al dejar la
// página, y vuelven al regresar (de mapa.html, del tablero o al salir de un recorrido) salvo que la dirección traiga
// los suyos: no salen del dispositivo y se borran al cerrar la pestaña. Lo que pone un paso no se guarda.

import { iniciar } from './principal.js';
import { enlaceVista, leerTerritorio, textoAVista } from './estado.js';
import { ingresoPeon } from './sueldo.js';
import { mostrarHistoria, esPantallaEstrecha } from './movil.js';
import { desplazamientoCentro } from './ficha_flotante.js';
import { plegarLeyenda } from './leyenda.js';
import {
  CLAVES_SUELDO, PAGINAS, MAPAS_POR_DEFECTO, mapaPorDefecto, guardarEnPestana, leerDePestana, reponerDePestana,
} from './modos.js';
import { crearPanelSueldo } from './panel_sueldo.js';
import { crearCompartir } from './compartir.js';
import { crearAvisoImagen } from './aviso_imagen.js';
import { cargarHistorias, buscarHistoria, pasoDe, cambiosDePaso } from './historias.js';
import { crearPanelHistoria } from './panel_historia.js';

let api;                     // lo que deja el núcleo (principal.js)
let panel;                   // tarjeta «Tu sueldo»
let compartir;               // diálogo «Compartir»
let avisoImagen;             // aviso antes de la imagen de «¿te llega?» con «Tu ficha»
let panelHistoria;           // panel del recorrido
let pedirHistorias = null;   // tarea 49: datos/historias.json, pedido al empezar (solo con ?historia=…)
let historias = null;        // las historias, o null
let historiaActiva = null;   // la historia del recorrido abierto, o null

// El almacenamiento de la pestaña, o null si el navegador no lo deja usar
function pestana() {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

// Lo de «Tu sueldo», en la pestaña; en un recorrido, nada (lo que se ve lo ha puesto un paso)
function guardarSueldo() {
  if (api?.modo === 'sueldo') guardarEnPestana(pestana(), { sueldo: api.sueldo, estado: api.estado });
}

// --- «Tu sueldo» --------------------------------------------------------------------------------------------------

function alCambiarSueldo(cambio) {
  const { estado } = api;
  if ('sueldo' in cambio || 'ficha' in cambio) api.ponerDesdePortada(false);
  if ('sueldo' in cambio) {
    api.ponerSueldo(cambio.sueldo);
    if (cambio.escrito) estado.ficha = cambio.sueldo ? 'peon' : estado.ficha === 'peon' ? undefined : estado.ficha;
  }
  if ('ficha' in cambio) estado.ficha = cambio.ficha ?? undefined;
  if ('superficie' in cambio) estado.superficie = cambio.superficie;
  if ('umbral' in cambio) estado.umbral = cambio.umbral;
  if ('gastos' in cambio) estado.gastos = cambio.gastos ? 1 : undefined;   // otros gastos de vivienda (12-nov-2026)
  // Tarea 65: regla de «¿te llega?» y línea de ingreso residual; las de por defecto no van en la dirección
  if ('regla' in cambio) estado.regla = cambio.regla === 'residual' ? 'residual' : undefined;
  if ('linea' in cambio) estado.linea = cambio.linea === 'ecv' ? 'ecv' : undefined;
  // «Ver el sueldo necesario»: vuelve a ese mapa, el de «Tu sueldo» por defecto.
  if (cambio.volver && api.m?.mapas[MAPAS_POR_DEFECTO.sueldo]) {
    estado.mapa = MAPAS_POR_DEFECTO.sueldo;
    api.ponerMapaElegido(false);
  }
  api.actualizar();
  guardarSueldo();
}

function abrirCompartir() {
  const { estado, sueldo, t } = api;
  const sinPeon = { ...estado, ficha: estado.ficha === 'peon' ? undefined : estado.ficha };
  const conSueldo = ingresoPeon(sueldo) ? enlaceVista({ ...estado, ficha: 'peon' }, sueldo) : null;
  // Sin el sueldo, el enlace abre sueldo.html, desde donde se comparte (antes, mapa.html con #tu-sueldo)
  compartir.abrir({ t, conSueldo, sinSueldo: enlaceVista(sinPeon), sueldo: ingresoPeon(sueldo) });
}

// La tarjeta «Tu sueldo», con el foco (el menú); en pantallas estrechas, la página baja hasta ella
const enfocarTarjeta = () => requestAnimationFrame(() => {
  document.getElementById('tu-sueldo')?.focus({ preventScroll: !esPantallaEstrecha() });
});

// «Tu sueldo» en el menú de esta misma página: sin recargar; en un recorrido, sale de él.
function prepararMenu() {
  document.querySelector('.navegacion a[data-i18n="nav.tu_sueldo"]')?.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (historiaActiva) salirHistoria({ enfocar: false });
    enfocarTarjeta();
  });
}

// --- Recorridos guiados (tarea 49; historias.js y panel_historia.js) ----------------------------------------------

// Pone en el estado el paso `n` de la historia activa: sus claves (mapa, año, vista, territorio,
// escala y, si la trae, la ficha de perfil con que se pinta «¿te llega?»), sin las que no trae, y
// sin sección, comparación ni tipología. Sin ficha en el paso, el mapa queda en el modo «necesario»
// aunque haya un sueldo escrito; «Tu ficha» (el sueldo de quien visita) nunca la pone un paso.
function ponerPaso(n) {
  const { estado, m } = api;
  const r = pasoDe(historiaActiva, n);
  Object.assign(estado, cambiosDePaso(r.paso), { historia: historiaActiva.id, paso: r.n });
  const elegido = Boolean(m?.mapas[estado.mapa]);
  api.ponerMapaElegido(elegido);
  if (m && !elegido) estado.mapa = mapaPorDefecto('historia', m.mapas);
}

// Aplica un paso con el mapa ya en marcha: el territorio (con su marca en el mapa), el encuadre de
// su vista y un solo repintado. Si la persona ha movido el mapa, el paso vuelve a su vista.
function irAPaso(n) {
  if (!historiaActiva || !api.mapa) return;
  ponerPaso(n);
  const terr = leerTerritorio(api.estado.territorio);
  api.elegirTerritorio(terr?.nivel, terr?.codigo, { pintar: false });
  encuadrarPaso();
  api.actualizar();
  pintarHistoria();
  mostrarHistoria(api.el.barra);
}

// Encuadre del paso (29-nov-2026): su vista, con el centro en medio de lo que deja libre la ficha flotante
// cuando el paso elige un territorio (a 1280 px el panel tapa algo más de un tercio del mapa); sin ficha o en
// pantallas estrechas, la vista tal cual. Con `animar: false`, al abrir la página en un paso.
function encuadrarPaso({ animar = true } = {}) {
  const { estado, mapa } = api;
  if (!estado.vista) return;
  api.dejarSitioFicha();   // la leyenda, ya en la forma que tendrá con la ficha abierta (compacta o plegada)
  const camara = { ...textoAVista(estado.vista), offset: desplazamientoCentro(api.huecoFicha()) };
  if (animar) mapa.mapa.flyTo(camara);   // sin animación con «reducir movimiento» (MapLibre)
  else mapa.mapa.easeTo({ ...camara, duration: 0 });
}

function pintarHistoria() {
  if (historiaActiva && api.modo !== 'historia') api.ponerModo('historia', { pintar: false });
  api.marcarMenu();   // «Modo historia» en el menú, mientras haya recorrido
  // En pantallas estrechas, con recorrido, el mapa queda fijo arriba y el paso debajo (sitio.css)
  document.body.classList.toggle('con-historia', Boolean(historiaActiva));
  if (!panelHistoria) return;
  if (!historiaActiva) { panelHistoria.ocultar(); return; }
  panelHistoria.pintar({ t: api.t, historias: historias.historias, historia: historiaActiva, n: pasoDe(historiaActiva, api.estado.paso).n });
}

// Salir: fuera `historia` y `paso` de la dirección y fuera el panel; la vista (mapa, año, encuadre) se queda como
// está y la página pasa a «Tu sueldo» (tarea 67), con el sueldo y sus claves de la pestaña, si los hay, en vez de
// lo que dejó el paso.
function salirHistoria({ enfocar = true } = {}) {
  historiaActiva = null;
  api.estado.historia = undefined;
  api.estado.paso = undefined;
  const guardado = leerDePestana(pestana());
  if (guardado) {
    for (const k of CLAVES_SUELDO) api.estado[k] = guardado.claves[k];
    api.ponerSueldo(guardado.sueldo);
    panel?.ponerSueldo(guardado.sueldo);
  }
  pintarHistoria();
  api.ponerModo('sueldo');
  api.guardar();
  if (enfocar) api.el.mapa.querySelector('canvas')?.focus();
}

function elegirHistoria(id) {
  const elegida = buscarHistoria(historias, id);
  if (!elegida || elegida === historiaActiva) return;
  historiaActiva = elegida;
  irAPaso(1);
}

// --- Arranque ----------------------------------------------------------------------------------------------------

iniciar({
  nombre: 'juego',
  archivo: PAGINAS.juego,
  titulo: 'nav.tu_sueldo',
  alEmpezar(nucleo) {
    api = nucleo;
    const { estado } = api;
    // Lo guardado en la pestaña, si la dirección no trae ni sueldo, ni claves del sueldo, ni recorrido (modos.js)
    const sueldo = reponerDePestana(estado, api.sueldo, leerDePestana(pestana()));
    api.ponerSueldo(sueldo);
    if (sueldo && !estado.ficha) estado.ficha = 'peon';
    // Tarea 49: con ?historia=…, las historias se piden a la vez que el resto (sin el fichero, sin panel)
    pedirHistorias = estado.historia ? cargarHistorias() : null;
    // Al dejar la página (a mapa.html, al tablero, a otra web), lo de «Tu sueldo», en la pestaña
    addEventListener('pagehide', guardarSueldo);
  },
  preparar() {
    panel = crearPanelSueldo({ alCambiar: alCambiarSueldo, alCompartir: abrirCompartir });
    panel.ponerSueldo(api.sueldo);
    panelHistoria = crearPanelHistoria({
      alAnterior: () => irAPaso(api.estado.paso - 1),
      alSiguiente: () => irAPaso(api.estado.paso + 1),
      alSalir: () => salirHistoria(),
      alElegir: elegirHistoria,
    });
    compartir = crearCompartir();
    avisoImagen = crearAvisoImagen();
    prepararMenu();
  },
  // Tarea 49: el paso pedido (el 1 sin paso) manda sobre el resto de la dirección, vista incluida;
  // si falta el fichero o la historia, fuera las dos claves y la página sigue en «Tu sueldo», con un aviso
  async alCargarManifiesto() {
    if (!pedirHistorias) return null;
    historias = await pedirHistorias;
    historiaActiva = buscarHistoria(historias, api.estado.historia);
    if (historiaActiva) {
      ponerPaso(api.estado.paso);
      return { vistaDelEnlace: true };
    }
    // No se calla: quien llega por el menú «Modo historia» ve por qué no hay recorrido
    api.avisar({ tipo: 'historia', clave: 'interfaz.historia.no_disponible', boton: 'interfaz.compartir.cerrar', accion: () => api.avisar(null) });
    api.estado.historia = undefined;
    api.estado.paso = undefined;
    api.ponerModo('sueldo', { pintar: false });
    return null;
  },
  antesDePintar() {
    // En una pantalla estrecha, con recorrido, la leyenda empieza plegada (deja sitio al paso)
    if (historiaActiva && esPantallaEstrecha()) plegarLeyenda(api.el.leyenda);
    pintarHistoria();   // el panel, antes de esperar a los datos del mapa
    if (historiaActiva) {
      mostrarHistoria(api.el.barra);
      encuadrarPaso({ animar: false });   // la vista del paso, a un lado de la ficha (29-nov-2026)
    }
    guardarSueldo();   // lo que trae la dirección (un enlace compartido, una casilla de la portada), ya validado
  },
  pintarPanel: (datos) => panel?.pintar(datos),
  notaGastos: (texto) => panel?.notaGastos(texto),
  pedirImagen: (datos) => avisoImagen.pedir(datos),
  alCambiarIdioma: () => pintarHistoria(),
});
