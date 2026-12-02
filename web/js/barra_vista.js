// Barra de la vista, encima del mapa: qué mapa, qué año (o periodo, «noviembre de 2024»), qué
// tipología de vivienda y las descargas. El marcado está en mapa.html; aquí se rellenan las
// opciones y se conectan los controles.
//
// Mapa y año son <select> nativos: se manejan con el teclado y, en el móvil, con el selector del
// sistema, sin código propio. La tipología son dos botones con aria-pressed, como los de «Tu
// sueldo», y solo se ve si la serie del mapa tiene variante (decisión 12: colectiva por defecto,
// sin mezclar las dos).

const $ = (id) => document.getElementById(id);

// Opciones del desplegable de mapas en el orden de sus grupos (`menu` de cada mapa; decisión del
// autor, 1-dic-2026: alquiler, compra, renta y salarios, turismo y regulación): primero las que no
// tienen grupo (la de «¿te llega?»), después cada grupo en el orden de `orden` (los `menus` del
// manifiesto) y, al final, los grupos que no están en la lista. Dentro de cada grupo, el orden de
// llegada. Las «próximamente», sin grupo, siempre al final.
export function ordenarPorMenu(opciones, orden = []) {
  const puesto = (o) => {
    if (o.desactivada && !o.menu) return Infinity;
    if (!o.menu) return -1;
    const i = orden.indexOf(o.menu);
    return i < 0 ? orden.length : i;
  };
  return opciones.map((o, i) => ({ o, i, p: puesto(o) })).sort((a, b) => a.p - b.p || a.i - b.i).map(({ o }) => o);
}

// Nodos de un <select>: las opciones seguidas con el mismo `grupo` van juntas en un <optgroup>.
export function nodosOpciones(opciones, documento = document) {
  const nodos = [];
  let grupo = null;
  for (const { valor: v, texto, desactivada, grupo: rotulo } of opciones) {
    const opcion = documento.createElement('option');
    opcion.value = v;
    opcion.textContent = texto;
    if (desactivada) opcion.disabled = true;   // «próximamente» (familias.js)
    if (!rotulo) {
      grupo = null;
      nodos.push(opcion);
      continue;
    }
    if (!grupo || grupo.label !== rotulo) {
      grupo = documento.createElement('optgroup');
      grupo.label = rotulo;
      nodos.push(grupo);
    }
    grupo.append(opcion);
  }
  return nodos;
}

// Rellena un <select> solo si cambian sus opciones (rehacerlas con el foco dentro lo descoloca).
function rellenar(select, opciones, valor) {
  const clave = JSON.stringify(opciones);
  if (select.dataset.opciones !== clave) {
    select.replaceChildren(...nodosOpciones(opciones));
    select.dataset.opciones = clave;
  }
  select.value = valor;
  select.disabled = opciones.filter((o) => !o.desactivada).length < 2;
}

export function crearBarraVista({ alCambiar, alExportar }) {
  const el = {
    mapa: $('vista-mapa'),
    anio: $('vista-anio'),
    tipologia: $('vista-tipologia'),
    ahorro: $('vista-ahorro'),   // indicador 33 (1-dic-2026); sin él en la página, nada
    csv: $('exportar-csv'),
    png: $('exportar-png'),
    estado: $('exportar-estado'),
  };
  el.mapa.addEventListener('change', () => alCambiar({ mapa: el.mapa.value }));
  el.anio.addEventListener('change', () => alCambiar({ anio: el.anio.value }));
  el.tipologia.addEventListener('click', (e) => {
    const boton = e.target.closest('button[data-tipologia]');
    if (boton && boton.getAttribute('aria-pressed') !== 'true') alCambiar({ tipologia: boton.dataset.tipologia });
  });
  el.ahorro?.addEventListener('click', (e) => {
    const boton = e.target.closest('button[data-ahorro]');
    if (boton && boton.getAttribute('aria-pressed') !== 'true') alCambiar({ ahorro: Number(boton.dataset.ahorro) });
  });
  el.csv.addEventListener('click', () => alExportar('csv'));
  el.png.addEventListener('click', () => alExportar('png'));

  return {
    // mapas y periodos: [{ valor, texto }]; tipologia: 'VC' | 'VU' | null (la serie no tiene);
    // ahorro: el % elegido en los mapas que lo usan (el 33) o null (el selector se oculta).
    pintar({ mapas, mapa, periodos, periodo, tipologia, ahorro = null }) {
      rellenar(el.mapa, mapas, mapa);
      rellenar(el.anio, periodos, periodo);
      el.tipologia.hidden = !tipologia;
      for (const b of el.tipologia.querySelectorAll('button[data-tipologia]')) {
        b.setAttribute('aria-pressed', String(b.dataset.tipologia === tipologia));
      }
      if (el.ahorro) {
        el.ahorro.hidden = ahorro === null;
        for (const b of el.ahorro.querySelectorAll('button[data-ahorro]')) {
          b.setAttribute('aria-pressed', String(Number(b.dataset.ahorro) === ahorro));
        }
      }
    },
    // Botón de descarga ocupado mientras se prepara el fichero.
    ocupado(formato, si) {
      const boton = formato === 'csv' ? el.csv : el.png;
      boton.disabled = si;
      boton.setAttribute('aria-busy', String(si));
    },
    // Aviso para lectores de pantalla (y, si hay error, también a la vista).
    avisar(texto, error = false) {
      el.estado.textContent = texto;
      el.estado.classList.toggle('oculto', !error);
    },
  };
}
