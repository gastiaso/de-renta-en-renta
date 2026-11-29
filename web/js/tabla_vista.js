// «Ver como tabla» (decisión del autor, 29-nov-2026; revisión de accesibilidad del 28-nov, «Por decidir», a): una
// alternativa en texto a lo que solo dice el mapa. Un diálogo con una tabla de los territorios del nivel que se ve
// (comunidades y provincias, todas; municipios y secciones, los de la parte de España que se ve), con la misma
// cifra que da color al mapa, su estado y su código, ordenable por cualquier columna con el teclado (un botón en
// cada cabecera, aria-sort) y con lo que cambia el orden anunciado a los lectores de pantalla.
//   - Lógica sin DOM: qué territorios entran (codigosEnVista()), cómo se ordenan (ordenarFilas()) y cuántos se pintan
//     (LIMITE_FILAS); principal.js arma las columnas y las filas con los datos de la vista.
//   - crearTablaVista(): el diálogo (<dialog id="tabla-vista"> de mapa.html).

// Más filas de las que caben con soltura en una tabla: se pintan las primeras en el orden elegido y una nota
// remite a acercar el mapa o al CSV.
export const LIMITE_FILAS = 5000;

// ¿Toca la caja [oeste, sur, este, norte] a los límites de la vista (los mismos cuatro números)?
export const cajaToca = (caja, limites) => Boolean(caja && limites)
  && caja[0] <= limites[2] && caja[2] >= limites[0] && caja[1] <= limites[3] && caja[3] >= limites[1];

// Posiciones de `codigos` (el índice del nivel) que entran en la tabla: en las comunidades, las provincias y España,
// todas; en los municipios, los que tienen caja y tocan la vista; en las secciones, las de esos municipios (los
// cinco primeros dígitos). Sin cajas o sin límites, todas.
export function codigosEnVista(nivel, codigos, { limites = null, cajas = null } = {}) {
  const todas = codigos.map((_, i) => i);
  if (!['municipio', 'sc'].includes(nivel) || !limites || !cajas) return todas;
  const dentro = new Map();
  const toca = (municipio) => {
    if (!dentro.has(municipio)) dentro.set(municipio, cajaToca(cajas[municipio], limites));
    return dentro.get(municipio);
  };
  return todas.filter((i) => toca(String(codigos[i]).slice(0, 5)));
}

// Estado de una fila, como el gris del mapa: secreto si alguna de sus series lo es; si no, sin dato si a alguna le
// falta; si no, estimado si alguna lo es; si no, dato. `nombres`: el de cada serie (codificacion.estados).
export function estadoDeFila(nombres) {
  for (const e of ['secreto', 'ausente', 'estimado']) if (nombres.includes(e)) return e;
  return nombres.includes('dato') ? 'dato' : 'ausente';
}

// Orden de las filas: por una columna (su `id`), «asc» o «desc». Las columnas de número ordenan por `orden` (el
// número sin redondear) y las de texto por `texto`, con el orden del idioma (números dentro del texto como
// números). Sin valor, siempre al final. A igualdad, por el código. No cambia `filas`.
export function ordenarFilas(filas, { columna, sentido = 'asc', tipo = 'texto', idioma = 'es' }) {
  const cotejo = new Intl.Collator(idioma === 'en' ? 'en' : 'es', { numeric: true, sensitivity: 'base' });
  const signo = sentido === 'desc' ? -1 : 1;
  const celda = (f) => f.celdas[columna] ?? {};
  const vacio = (c) => (tipo === 'numero' ? !Number.isFinite(c.orden) : !c.texto);
  return [...filas].sort((a, b) => {
    const ca = celda(a);
    const cb = celda(b);
    if (vacio(ca) !== vacio(cb)) return vacio(ca) ? 1 : -1;
    let r = 0;
    if (!vacio(ca)) r = tipo === 'numero' ? ca.orden - cb.orden : cotejo.compare(ca.texto, cb.texto);
    return r !== 0 ? signo * r : cotejo.compare(String(a.codigo), String(b.codigo));
  });
}

// Cómo se dice el orden: de mayor a menor (o al revés) en los números; de la A a la Z (o al revés) en el texto.
export const claveSentido = ({ tipo, sentido }) => (tipo === 'numero' ? (sentido === 'desc' ? 'de_mayor' : 'de_menor') : sentido === 'desc' ? 'z_a' : 'a_z');

// Sentido de aria-sort de una columna.
export const ariaSort = (columna, orden) => (orden.columna !== columna ? 'none' : orden.sentido === 'desc' ? 'descending' : 'ascending');

// Al pulsar una cabecera: la misma columna invierte el sentido; otra empieza de menor a mayor en el texto y de
// mayor a menor en los números (lo primero que se busca: dónde es más alto).
export function siguienteOrden(orden, columna, tipo) {
  if (orden.columna === columna) return { columna, tipo, sentido: orden.sentido === 'asc' ? 'desc' : 'asc' };
  return { columna, tipo, sentido: tipo === 'numero' ? 'desc' : 'asc' };
}

const crear = (doc, etiqueta, clase, texto) => {
  const el = doc.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
};

// `dialogo`: <dialog id="tabla-vista"> con #tabla-vista-titulo, #tabla-vista-resumen, #tabla-vista-marco,
// #tabla-vista-estado (región viva) y #tabla-vista-cerrar; `origen`: el botón que lo abre, al que vuelve el foco al
// cerrarlo (con «Cerrar» o con Escape).
export function crearTablaVista({ dialogo, origen = null }) {
  if (!dialogo) return { abrir() {}, abierta: () => false };
  const doc = dialogo.ownerDocument;
  const $ = (id) => doc.getElementById(id);
  const marco = $('tabla-vista-marco');
  const estado = $('tabla-vista-estado');
  let actual = null;   // { t, columnas, filas, orden }
  $('tabla-vista-cerrar')?.addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('close', () => origen?.focus?.());

  function pintarCuerpo() {
    const { t, columnas, filas, orden } = actual;
    const ordenadas = ordenarFilas(filas, { ...orden, idioma: t.idioma });
    const visibles = ordenadas.slice(0, LIMITE_FILAS);
    const tabla = crear(doc, 'table', 'tabla-vista-tabla');
    const leyenda = crear(doc, 'caption', 'oculto', $('tabla-vista-titulo')?.textContent ?? '');
    const cabeza = crear(doc, 'thead');
    const filaCabeza = crear(doc, 'tr');
    for (const c of columnas) {
      const th = crear(doc, 'th', c.tipo === 'numero' ? 'tabla-vista-numero' : null);
      th.scope = 'col';
      th.setAttribute('aria-sort', ariaSort(c.id, orden));
      const boton = crear(doc, 'button', 'tabla-vista-ordenar', c.titulo);
      boton.type = 'button';
      boton.dataset.columna = c.id;
      const flecha = crear(doc, 'span', 'tabla-vista-flecha', orden.columna !== c.id ? '' : orden.sentido === 'desc' ? '▼' : '▲');
      flecha.setAttribute('aria-hidden', 'true');
      boton.append(flecha);
      boton.addEventListener('click', () => {
        actual.orden = siguienteOrden(actual.orden, c.id, c.tipo);
        pintarCuerpo();
        marco.querySelector(`button[data-columna="${c.id}"]`)?.focus();
        estado.textContent = t('interfaz.tabla.ordenada', { columna: c.titulo, sentido: t(`interfaz.tabla.${claveSentido(actual.orden)}`) });
      });
      th.append(boton);
      filaCabeza.append(th);
    }
    cabeza.append(filaCabeza);
    const cuerpo = crear(doc, 'tbody');
    for (const f of visibles) {
      const tr = crear(doc, 'tr');
      columnas.forEach((c, k) => {
        const celda = crear(doc, k === 0 ? 'th' : 'td', c.tipo === 'numero' ? 'tabla-vista-numero' : null, f.celdas[c.id]?.texto ?? '');
        if (k === 0) celda.scope = 'row';
        tr.append(celda);
      });
      cuerpo.append(tr);
    }
    tabla.append(leyenda, cabeza, cuerpo);
    const partes = [tabla];
    if (!filas.length) partes.push(crear(doc, 'p', 'nota', t('interfaz.tabla.sin_filas')));
    if (filas.length > visibles.length) {
      partes.push(crear(doc, 'p', 'nota', t('interfaz.tabla.limite', { n: t.numero(visibles.length), total: t.numero(filas.length) })));
    }
    marco.replaceChildren(...partes);
  }

  return {
    abierta: () => dialogo.open,
    // `titulo`, `resumen` (y `notas`, líneas más bajo el resumen): textos ya traducidos; `columnas`: [{ id, titulo,
    // tipo: 'texto' | 'numero' }], la primera, el nombre del territorio (cabecera de fila); `filas`: [{ codigo,
    // celdas: { <id>: { texto, orden } } }]; `orden`: el de entrada.
    abrir({ t, titulo, resumen, notas = [], columnas, filas, orden }) {
      actual = { t, columnas, filas, orden };
      $('tabla-vista-titulo').textContent = titulo;
      $('tabla-vista-resumen').replaceChildren(...[resumen, ...notas].filter(Boolean).map((x) => crear(doc, 'p', null, x)));
      estado.textContent = '';
      pintarCuerpo();
      if (!dialogo.open) dialogo.showModal();
      marco.scrollTop = 0;
      $('tabla-vista-cerrar')?.focus();
    },
  };
}
