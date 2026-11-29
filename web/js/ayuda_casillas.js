// Ayuda de las casillas de la portada (decisión del autor, 28-nov-2026: «cuando paso el cursor por
// encima de una casilla, quiero un tooltip que te explique a dónde te lleva. Tooltip siempre por el
// exterior del tablero, con formato cartas del atlas»). Un solo elemento con role="tooltip" por página
// (#casilla-ayuda, en index.html), con el formato de las «Cartas del atlas» (.carta), la banda del color
// de la familia de la casilla, su texto como título y su ayuda como cuerpo. Los textos los escribe R en
// cada <li class="casilla"> (data-ayuda-es, data-ayuda-en; html_casillas_portada()).
//   - Sale al pasar el ratón por una casilla (también las inactivas) y al enfocar con el teclado el
//     enlace de una casilla; se cierra al salir (con un respiro para poder pasar el ratón por encima de
//     él) y con Escape. Los enlaces la llevan como descripción (aria-describedby, solo el cuerpo).
//   - Por fuera del tablero: la fila de arriba, encima; la columna derecha, a la derecha; la fila de
//     abajo, debajo; la columna izquierda, a la izquierda; las esquinas, por su lado, alineadas con el
//     borde. Si no cabe en la ventana, el lado de fuera más cercano que quepa; nunca encima del tablero,
//     salvo la fila de arriba (segunda tanda, 29-nov-2026, decisión del autor): si no cabe encima (a
//     1280 × 800 hay 80 px sobre el tablero), va sobre el tablero, justo debajo de su casilla y dentro del
//     hueco del centro, sin tapar otras casillas, antes que a un lado: así queda pegada a su casilla y se
//     llega a ella sin pasar por otras, que cambiarían la ayuda.
//   - En pantallas táctiles (el toque sigue el enlace) y con el tablero en lista (pantallas estrechas),
//     no sale; la descripción para los lectores de pantalla sigue.

export const LADOS = ['arriba', 'derecha', 'abajo', 'izquierda'];
// Sobre el tablero, debajo de la fila de arriba (solo para sus casillas)
export const SOBRE = 'sobre';
const OPUESTO = { arriba: 'abajo', abajo: 'arriba', izquierda: 'derecha', derecha: 'izquierda' };

// Lado natural de la casilla `posicion` (1 a 24, en el sentido de las agujas del reloj desde la
// esquina de arriba a la izquierda: 1–7 arriba, 8–12 a la derecha, 13–19 abajo, 20–24 a la izquierda).
export function ladoNatural(posicion) {
  if (posicion <= 7) return 'arriba';
  if (posicion <= 12) return 'derecha';
  if (posicion <= 19) return 'abajo';
  return 'izquierda';
}

export const esEsquina = (posicion) => [1, 7, 13, 19].includes(posicion);

// Lados por orden de preferencia: el natural, los dos de su costado (primero el más cercano a la
// casilla) y el opuesto; en la fila de arriba, sobre el tablero justo después del natural. `casilla` y
// `tablero`: rectángulos de getBoundingClientRect().
export function preferencias(posicion, casilla, tablero) {
  const natural = ladoNatural(posicion);
  const dx = casilla.left + casilla.width / 2 - (tablero.left + tablero.width / 2);
  const dy = casilla.top + casilla.height / 2 - (tablero.top + tablero.height / 2);
  const costado = natural === 'arriba' || natural === 'abajo'
    ? (dx <= 0 ? ['izquierda', 'derecha'] : ['derecha', 'izquierda'])
    : (dy <= 0 ? ['arriba', 'abajo'] : ['abajo', 'arriba']);
  return natural === 'arriba' ? [natural, SOBRE, ...costado, OPUESTO[natural]] : [natural, ...costado, OPUESTO[natural]];
}

// Hueco del centro del tablero, por dentro del marco de casillas (la rejilla es de 7 × 7 iguales: el
// marco mide lo que la fila de arriba; `casilla`, una de ella).
export function huecoCentral(casilla, tablero) {
  const marco = casilla.bottom - tablero.top;
  return { left: tablero.left + marco, right: tablero.right - marco, top: tablero.top + marco, bottom: tablero.bottom - marco };
}

const entre = (x, min, max) => Math.min(Math.max(x, min), Math.max(min, max));

// Dónde va la ayuda (en px de la ventana) pegada a un lado del tablero y alineada con la casilla: en
// las esquinas, con su borde de fuera; en las demás, centrada. Dentro de la ventana a lo largo del lado.
export function posicionEnLado(lado, { casilla, tablero, ayuda, ventana, posicion, hueco = 10, margen = 8 }) {
  const { width: w, height: h } = ayuda;
  if (lado === SOBRE) {
    // Debajo de la casilla, centrada con ella y dentro del hueco del centro (las esquinas, contra su lado)
    const centro = huecoCentral(casilla, tablero);
    const left = casilla.left + casilla.width / 2 - w / 2;
    return { lado, left: Math.round(entre(left, centro.left + hueco, centro.right - hueco - w)), top: Math.round(centro.top + hueco) };
  }
  if (lado === 'arriba' || lado === 'abajo') {
    let left = casilla.left + casilla.width / 2 - w / 2;
    if (esEsquina(posicion)) left = casilla.left + casilla.width / 2 < tablero.left + tablero.width / 2 ? casilla.left : casilla.right - w;
    return {
      lado,
      left: Math.round(entre(left, margen, ventana.width - margen - w)),
      top: Math.round(lado === 'arriba' ? tablero.top - hueco - h : tablero.bottom + hueco),
    };
  }
  let top = casilla.top + casilla.height / 2 - h / 2;
  if (esEsquina(posicion)) top = casilla.top + casilla.height / 2 < tablero.top + tablero.height / 2 ? casilla.top : casilla.bottom - h;
  return {
    lado,
    left: Math.round(lado === 'izquierda' ? tablero.left - hueco - w : tablero.right + hueco),
    top: Math.round(entre(top, margen, ventana.height - margen - h)),
  };
}

// ¿Cabe entera en la ventana? Sobre el tablero (`centro`, de huecoCentral()), además dentro del hueco del centro.
export const cabe = (p, ayuda, ventana, margen = 8, centro = null, hueco = 10) =>
  p.left >= margen && p.top >= margen && p.left + ayuda.width <= ventana.width - margen && p.top + ayuda.height <= ventana.height - margen
  && (!centro || (p.left >= centro.left + hueco && p.left + ayuda.width <= centro.right - hueco && p.top + ayuda.height <= centro.bottom - hueco));

// Ancho que deja un lado: a la izquierda y a la derecha, lo que hay entre el tablero y el borde de la
// ventana; arriba y abajo, la ventana entera; sobre el tablero, el hueco del centro (`centro`).
export function anchoDisponible(lado, tablero, ventana, hueco = 10, margen = 8, centro = null) {
  if (lado === SOBRE) return centro ? Math.floor(centro.right - centro.left - 2 * hueco) : 0;
  if (lado === 'izquierda') return Math.floor(tablero.left - hueco - margen);
  if (lado === 'derecha') return Math.floor(ventana.width - tablero.right - hueco - margen);
  return Math.floor(ventana.width - 2 * margen);
}

// La colocación: el primer lado de las preferencias en que cabe, con el ancho que ese lado deja (entre
// `anchoMinimo` y `anchoMaximo`; `medir(ancho)` da el tamaño de la ayuda con ese ancho como máximo); si
// no cabe en ninguno, el natural. Devuelve { lado, left, top, ancho }.
export function colocarAyuda({ casilla, tablero, ventana, posicion, medir, anchoMaximo = 288, anchoMinimo = 160, hueco = 10, margen = 8 }) {
  const lados = preferencias(posicion, casilla, tablero);
  const comun = { casilla, tablero, ventana, posicion, hueco, margen };
  for (const lado of lados) {
    const centro = lado === SOBRE ? huecoCentral(casilla, tablero) : null;
    const ancho = Math.min(anchoMaximo, anchoDisponible(lado, tablero, ventana, hueco, margen, centro));
    if (ancho < anchoMinimo) continue;
    const ayuda = medir(ancho);
    const p = posicionEnLado(lado, { ...comun, ayuda });
    if (cabe(p, ayuda, ventana, margen, centro, hueco)) return { ...p, ancho };
  }
  const ancho = Math.min(anchoMaximo, anchoDisponible(lados[0], tablero, ventana, hueco, margen));
  return { ...posicionEnLado(lados[0], { ...comun, ayuda: medir(ancho) }), ancho };
}

// Familia de la casilla (la banda): ingresos, alquiler, compra, barrio, especial o inicio.
export function familiaDe(clases) {
  const lista = String(clases).split(/\s+/);
  if (lista.includes('casilla-inicio')) return 'inicio';
  for (const f of ['ingresos', 'alquiler', 'compra', 'barrio', 'especial']) if (lista.includes(`casilla-${f}`)) return f;
  return 'especial';
}

// `tablero`: la lista de casillas (ol.casillas); `ayuda`: #casilla-ayuda; `idioma()`: 'es' o 'en'.
export function crearAyudaCasillas({ tablero, ayuda, idioma = () => 'es', ventana = globalThis, respiro = 250 }) {
  if (!tablero || !ayuda) return { cerrar() {} };
  const doc = ventana.document;
  const titulo = ayuda.querySelector('.casilla-ayuda-titulo');
  const texto = ayuda.querySelector('.casilla-ayuda-texto');
  const casillas = () => [...tablero.querySelectorAll(':scope > .casilla')];
  let actual = null;      // la casilla de la ayuda que se ve
  let descartada = null;  // cerrada con Escape: no vuelve a salir hasta cambiar de casilla
  let tactil = false;     // el último toque fue con el dedo
  let porFoco = false;    // la ayuda que se ve la abrió el foco del teclado
  let espera = null;
  const enLista = () => Boolean(ventana.matchMedia?.('(max-width: 699px)').matches);   // portada.css: el tablero, en lista

  // Los enlaces de las casillas llevan la ayuda como descripción (el cuerpo, sin repetir el título)
  for (const a of tablero.querySelectorAll('.casilla > a')) a.setAttribute('aria-describedby', texto.id);

  function rellenar(li) {
    const lengua = idioma() === 'en' ? 'en' : 'es';
    const nombre = li.querySelector('.casilla-texto');
    titulo.textContent = nombre?.dataset[`texto${lengua === 'en' ? 'En' : 'Es'}`] || nombre?.textContent.trim() || '';
    texto.textContent = li.dataset[lengua === 'en' ? 'ayudaEn' : 'ayudaEs'] ?? '';
    ayuda.dataset.familia = familiaDe(li.className);
    ayuda.classList.toggle('casilla-ayuda-inactiva', li.classList.contains('casilla-inactiva'));
  }

  function mostrar(li) {
    clearTimeout(espera);
    if (!li?.dataset.ayudaEs && !li?.dataset.ayudaEn) return;
    rellenar(li);   // también sin mostrarla: la descripción de los lectores de pantalla
    if (li === descartada || tactil || enLista()) return;
    descartada = null;
    actual = li;
    ayuda.style.visibility = 'hidden';
    ayuda.hidden = false;
    const medir = (ancho) => {
      ayuda.style.maxWidth = `${ancho}px`;
      const caja = ayuda.getBoundingClientRect();
      return { width: caja.width, height: caja.height };
    };
    const p = colocarAyuda({
      casilla: li.getBoundingClientRect(), tablero: tablero.getBoundingClientRect(), medir,
      ventana: { width: doc.documentElement.clientWidth, height: ventana.innerHeight },
      posicion: casillas().indexOf(li) + 1,
    });
    ayuda.style.maxWidth = `${p.ancho}px`;
    ayuda.dataset.lado = p.lado;
    ayuda.style.left = `${p.left + ventana.scrollX}px`;
    ayuda.style.top = `${p.top + ventana.scrollY}px`;
    ayuda.style.visibility = '';
  }

  function cerrar() {
    clearTimeout(espera);
    actual = null;
    porFoco = false;
    ayuda.hidden = true;
  }
  const cerrarLuego = () => { clearTimeout(espera); espera = ventana.setTimeout(cerrar, respiro); };
  const conRaton = (e) => e.pointerType === 'mouse' || e.pointerType === 'pen';

  doc.addEventListener('pointerdown', (e) => { tactil = e.pointerType === 'touch'; }, true);
  tablero.addEventListener('pointerover', (e) => {
    if (!conRaton(e)) return;
    // Con la ayuda abierta por el teclado, un ratón quieto no la cambia (al enfocar, la página puede
    // desplazarse y el navegador avisa de que el ratón está sobre otra casilla sin que se haya movido)
    if (porFoco && !e.movementX && !e.movementY) return;
    porFoco = false;
    tactil = false;
    const li = e.target.closest?.('.casilla');
    if (li && li !== actual) { if (li !== descartada) descartada = null; mostrar(li); } else if (li) clearTimeout(espera);
  });
  tablero.addEventListener('pointerout', (e) => {
    if (conRaton(e) && !tablero.contains(e.relatedTarget) && !ayuda.contains(e.relatedTarget)) cerrarLuego();
  });
  ayuda.addEventListener('pointerenter', () => clearTimeout(espera));
  ayuda.addEventListener('pointerleave', cerrarLuego);
  tablero.addEventListener('focusin', (e) => {
    const li = e.target.closest?.('.casilla');
    if (li) { if (li !== descartada) descartada = null; porFoco = true; mostrar(li); }
  });
  tablero.addEventListener('focusout', (e) => { if (!tablero.contains(e.relatedTarget)) cerrar(); });
  doc.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') tactil = false;   // con el teclado, la ayuda vuelve aunque antes se tocara la pantalla
    if (e.key !== 'Escape' || ayuda.hidden) return;
    descartada = actual;
    cerrar();
  });
  ventana.addEventListener('resize', cerrar);

  return { cerrar, mostrar };
}
