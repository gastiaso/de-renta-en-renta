# MIVAU, Estadística de vivienda protegida y viviendas libres terminadas, del Boletín estadístico en
# línea del Ministerio (mismo acceso y mismas condiciones de reutilización que el valor tasado:
# R/fuente_mivau_valor_tasado.R). Decisiones del autor (16-dic-2026): las calificaciones de vivienda
# protegida, todas y las de alquiler sin opción a compra, la rehabilitación protegida y el peso de la
# protegida en las viviendas terminadas; las tres primeras por 10.000 habitantes con el padrón del
# mismo año (R/fuente_ine_padron.R).
#
# Tablas (España, comunidades y provincias, en una columna de nombres con la comunidad encima de
# sus provincias; las comunidades de una provincia, una sola vez):
#   31303000 y 31306000: viviendas con calificación provisional y definitiva (planes estatales y
#     autonómicos, de nueva construcción), anuales desde 1991. Hasta 2009 se titulaban viviendas
#     protegidas iniciadas y terminadas; de 2003 a 2005 las definitivas son estimadas;
#   31202000 y 31205000: las mismas, mensuales desde 2008 (solo para la compuerta: sus meses suman
#     la serie anual);
#   31203520 y 31206520: calificaciones provisionales y definitivas de vivienda protegida para
#     alquiler sin opción a compra, mensuales desde 2014 (el año, la suma de sus doce meses);
#   31606000: viviendas con aprobación definitiva de rehabilitación protegida, anuales desde 2011;
#   32201000: viviendas libres terminadas (estimación del Ministerio a partir de los certificados de
#     fin de obra), anuales desde 1991.
# La calificación no es la obra: la provisional se da al proyecto, que no siempre se empieza ese año,
# y la definitiva al terminarla. «ND» (no proporciona datos) y las celdas vacías van como NA.

FICHEROS_MIVAU_VPROT <- c(provisionales = "31303000", definitivas = "31306000",
                          provisionales_mes = "31202000", definitivas_mes = "31205000",
                          alquiler_provisionales = "31203520", alquiler_definitivas = "31206520",
                          rehabilitacion = "31606000", libres_terminadas = "32201000")
DIR_MIVAU_VPROT <- file.path("datos", "brutos", "mivau_vivienda_protegida")
MESES_MIVAU <- c("ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic")

# Filas de los territorios: desde la de «TOTAL NACIONAL» hasta la última con alguna cifra (las notas
# al pie no tienen ninguna). Devuelve la fila y la columna de los nombres y las filas.
mivau_filas_territorio <- function(m, ruta) {
  nac <- which(toupper(m) == "TOTAL NACIONAL", arr.ind = TRUE)
  if (!nrow(nac)) stop(basename(ruta), ": sin fila TOTAL NACIONAL", call. = FALSE)
  list(inicio = nac[1, "row"], col = nac[1, "col"])
}

# Tabla anual (31303000, 31306000, 31606000, 32201000): una fila de años encima de «TOTAL NACIONAL».
# Devuelve nombre (tal cual), orden (fila), anio y valor. `m`: la hoja como texto (en las pruebas,
# una matriz inventada).
leer_mivau_anual <- function(ruta, m = hoja_texto(ruta, 1)) {
  t <- mivau_filas_territorio(m, ruta)
  es_anio <- matrix(grepl("^(19|20)[0-9]{2}$", m[seq_len(t$inicio - 1), , drop = FALSE]), nrow = t$inicio - 1)
  fila_anio <- utils::tail(which(rowSums(es_anio) >= 1), 1)
  if (!length(fila_anio)) stop(basename(ruta), ": sin fila de a\u00f1os", call. = FALSE)
  cols <- which(es_anio[fila_anio, ])
  r <- t$inicio:nrow(m)
  x <- dplyr::bind_rows(lapply(cols, function(k) {
    tibble::tibble(nombre = m[r, t$col], orden = r - t$inicio + 1L, anio = as.integer(m[fila_anio, k]),
                   valor = numero_mivau(m[r, k], 0L))
  }))
  x |>
    dplyr::filter(nzchar(nombre)) |>
    dplyr::group_by(orden) |>
    dplyr::filter(any(!is.na(valor))) |>
    dplyr::ungroup()
}

# Tabla mensual (31202000, 31205000, 31203520, 31206520): una fila con «AAAA por meses» encima de cada
# bloque y la de los meses («Ene.» … «Dic.») debajo. Devuelve nombre, orden, anio, mes y valor.
leer_mivau_mensual <- function(ruta, m = hoja_texto(ruta, 1)) {
  t <- mivau_filas_territorio(m, ruta)
  cab <- m[seq_len(t$inicio - 1), , drop = FALSE]
  es_anio <- matrix(grepl("^(19|20)[0-9]{2} por meses$", cab), nrow = nrow(cab))
  fila_anio <- which(rowSums(es_anio) > 0)[1]
  if (is.na(fila_anio)) stop(basename(ruta), ": sin fila de a\u00f1os por meses", call. = FALSE)
  col_anio <- which(es_anio[fila_anio, ])
  meses <- match(substr(tolower(m[fila_anio + 1L, ]), 1, 3), MESES_MIVAU)
  fin <- c(col_anio[-1] - 1L, ncol(m))
  r <- t$inicio:nrow(m)
  x <- dplyr::bind_rows(lapply(seq_along(col_anio), function(k) {
    cols <- col_anio[k]:fin[k]
    cols <- cols[!is.na(meses[cols])]
    dplyr::bind_rows(lapply(cols, function(cm) {
      tibble::tibble(nombre = m[r, t$col], orden = r - t$inicio + 1L,
                     anio = as.integer(substr(m[fila_anio, col_anio[k]], 1, 4)), mes = meses[cm],
                     valor = numero_mivau(m[r, cm], 0L))
    }))
  }))
  x |>
    dplyr::filter(nzchar(nombre)) |>
    dplyr::group_by(orden) |>
    dplyr::filter(any(!is.na(valor))) |>
    dplyr::ungroup()
}

# Año de una tabla mensual: la suma de sus doce meses; sin los doce, NA (el año en curso).
mivau_anual_de_meses <- function(mensual) {
  mensual |>
    dplyr::group_by(nombre, orden, anio) |>
    dplyr::summarise(meses = sum(!is.na(valor)), valor = if (meses == 12L) sum(valor) else NA_real_, .groups = "drop") |>
    dplyr::select(nombre, orden, anio, valor)
}

# Una tabla anual con su nivel y su código del INE (niveles_mivau()): nivel, geo_id, anio, valor.
# Una comunidad de una provincia sale en los dos niveles.
codificar_mivau_anual <- function(anual, casados) {
  terr <- casados |> dplyr::filter(nivel == "territorio") |> dplyr::select(nombre_mivau, nivel = nivel_atlas, geo_id = codigo)
  anual |>
    dplyr::inner_join(terr, by = c("nombre" = "nombre_mivau"), relationship = "many-to-many") |>
    dplyr::select(nivel, geo_id, anio, valor)
}

# Las ocho tablas leídas, con sus nombres casados (casar_nombres_mivau(), con
# inventario/nombres_mivau.csv): lista con `tablas` (las anuales y los años de las mensuales, sin
# codificar, por su nombre en FICHEROS_MIVAU_VPROT), `casados` (para la compuerta de nombres) y
# `codificadas` (nivel, geo_id, anio, valor de cada una).
leer_mivau_vivienda_protegida <- function(rutas, territorios, manual) {
  stopifnot(length(rutas) == length(FICHEROS_MIVAU_VPROT))
  names(rutas) <- names(FICHEROS_MIVAU_VPROT)
  mensuales <- grepl("_mes$|^alquiler_", names(rutas))
  tablas <- lapply(names(rutas), function(k) {
    if (mensuales[k == names(rutas)]) mivau_anual_de_meses(leer_mivau_mensual(rutas[[k]])) else leer_mivau_anual(rutas[[k]])
  })
  names(tablas) <- names(rutas)
  sin_municipios <- tibble::tibble(provincia_mivau = character(), municipio_mivau = character())
  casados <- casar_nombres_mivau(unique(unlist(lapply(tablas, `[[`, "nombre"))), sin_municipios, territorios, manual)
  niveles <- niveles_mivau(casados, territorios)
  list(tablas = tablas, casados = casados,
       codificadas = lapply(tablas, codificar_mivau_anual, casados = niveles))
}
