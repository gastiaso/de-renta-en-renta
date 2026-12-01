# MIVAU, Transacciones inmobiliarias (compraventa): las escrituras de compraventa de vivienda ante
# notario que el Consejo General del Notariado remite al Ministerio, en el Boletín estadístico en
# línea (mismo acceso y mismas condiciones de reutilización que el valor tasado:
# R/fuente_mivau_valor_tasado.R). Decisión del autor (1-dic-2026): las series históricas del precio
# escriturado salen de aquí, y no del Portal Estadístico del Notariado, que solo las da a usuarios
# registrados. Al contrario que la capa del Notariado (indicadores 25 a 29, solo web), estas cifras
# las publica el Ministerio con licencia abierta: entran en la tabla larga, las descargas y el release.
#
# Tablas (trimestrales desde 2004):
#   34010110: número total de compraventas de vivienda (libre y protegida), España, comunidades y
#     provincias (ya se bajaba para el aviso de coherencia del Notariado);
#   34010120: número de compraventas de vivienda libre, mismos territorios;
#   34020110: valor total (miles de euros) de las compraventas de vivienda libre, mismos territorios;
#   34020150: valor medio (€) de las compraventas de vivienda libre (compuerta de la media);
#   34010210: número total de compraventas de vivienda por municipio, todos los municipios, en una
#     columna de nombres con la comunidad (en mayúsculas) y la provincia encima de sus municipios.
#
# Indicadores (inventario/indicadores.csv):
#   30 valor_escriturado_vivienda: valor medio escriturado de la compraventa de vivienda libre (€), de
#     España a las provincias. El año: valor total de sus cuatro trimestres entre el número de
#     compraventas de vivienda libre de esos trimestres (una media ponderada: regla 1); sin los cuatro
#     trimestres, «ausente».
#   31 compraventas_vivienda: compraventas de vivienda (libres y protegidas) en el año, de España a los
#     municipios: suma de los cuatro trimestres; sin los cuatro, «ausente». Los municipios, solo en los
#     años en que su término es el de 2021 (MIVAU_DESDE_MUNICIPIO): los que nacen o cambian después de
#     2004 no tienen serie anterior comparable.

FICHEROS_MIVAU_TRANSACCIONES <- c(numero = "34010110", numero_libre = "34010120", valor_total = "34020110",
                                  valor_medio = "34020150", numero_municipios = "34010210")
DIR_MIVAU_TRANSACCIONES <- file.path("datos", "brutos", "mivau_transacciones")
ANIOS_MIVAU_TRANSACCIONES <- 2004:2025

# Municipios (34010210): en cada hoja, la fila de los años («Año 2004») y la de los trimestres
# («1º»…); la columna de los nombres es la de «ANDALUCÍA». Una fila sin ninguna cifra es una
# comunidad (en mayúsculas) o una provincia; las filas con cifras, municipios de la última provincia.
# Ceuta y Melilla vienen en mayúsculas y con cifras: son municipio y provincia a la vez.
# Devuelve provincia_mivau, municipio_mivau, anio, trimestre y valor.
leer_mivau_transacciones_municipios <- function(ruta) {
  hojas <- readxl::excel_sheets(ruta)
  filas <- list()
  for (h in seq_along(hojas)) {
    m <- hoja_texto(ruta, h)
    es_anio <- matrix(grepl("^A.o [0-9]{4}", m), nrow = nrow(m))
    fila_anio <- which(rowSums(es_anio) > 0)[1]
    if (is.na(fila_anio)) next
    col_anio <- which(es_anio[fila_anio, ])
    anios <- as.integer(sub("^.*?([0-9]{4}).*$", "\\1", m[fila_anio, col_anio]))
    fila_q <- fila_anio + which(apply(m[(fila_anio + 1):min(nrow(m), fila_anio + 4), , drop = FALSE], 1,
                                      function(r) any(grepl("^[1-4]\\D?$", r))))[1]
    if (is.na(fila_q)) stop("Hoja ", hojas[h], " de ", basename(ruta), ": sin fila de trimestres", call. = FALSE)
    primera <- which(toupper(m) == "ANDALUC\u00cdA", arr.ind = TRUE)
    if (!nrow(primera)) stop("Hoja ", hojas[h], " de ", basename(ruta), ": sin la fila de Andaluc\u00eda", call. = FALSE)
    col_nombre <- primera[1, "col"]
    r <- primera[1, "row"]:nrow(m)
    nombres <- m[r, col_nombre]
    fin <- c(col_anio[-1], ncol(m) + 1L)
    cols <- unlist(lapply(seq_along(col_anio), function(k) {
      cc <- col_anio[k]:min(col_anio[k] + 3L, fin[k] - 1L)
      cc[grepl("^[1-4]\\D?$", m[fila_q, cc])]
    }))
    anio_col <- unlist(lapply(seq_along(col_anio), function(k) {
      cc <- col_anio[k]:min(col_anio[k] + 3L, fin[k] - 1L)
      rep(anios[k], sum(grepl("^[1-4]\\D?$", m[fila_q, cc])))
    }))
    valores <- matrix(numero_mivau(m[r, cols], 0L), nrow = length(r))
    con_cifra <- rowSums(!is.na(valores)) > 0
    mayus <- nombres == toupper(nombres) & grepl("[A-Z\u00c1\u00c9\u00cd\u00d3\u00da\u00d1]", nombres)
    # provincia de cada fila: la última fila sin cifras; la de la comunidad (en mayúsculas) vale en
    # las de una provincia, que no repiten la provincia debajo. Ceuta y Melilla, su propio nombre.
    provincia <- rep(NA_character_, length(r))
    actual <- NA_character_
    for (i in seq_along(r)) {
      if (!nzchar(nombres[i])) next
      if (!con_cifra[i]) actual <- nombres[i]
      provincia[i] <- if (con_cifra[i] && mayus[i]) nombres[i] else actual
    }
    es_mun <- con_cifra & nzchar(nombres) & !is.na(provincia) & !grepl("^\\(", nombres)
    if (!any(es_mun)) next
    filas[[length(filas) + 1]] <- tibble::tibble(
      provincia_mivau = rep(provincia[es_mun], times = length(cols)),
      municipio_mivau = rep(nombres[es_mun], times = length(cols)),
      anio = rep(anio_col, each = sum(es_mun)),
      trimestre = rep(as.integer(substr(m[fila_q, cols], 1, 1)), each = sum(es_mun)),
      valor = as.vector(valores[es_mun, , drop = FALSE]))
  }
  dplyr::bind_rows(filas) |>
    dplyr::distinct(provincia_mivau, municipio_mivau, anio, trimestre, .keep_all = TRUE)
}

# Compraventas por municipio con su código del INE: `casados`, niveles_mivau() de los nombres casados
# con casar_nombres_mivau() (territorios de 34010110 y municipios de 34010210). Devuelve nivel
# («municipio»), geo_id, anio, trimestre y valor.
codificar_mivau_municipios <- function(municipios, casados) {
  provincia_de <- casados |>
    dplyr::filter(nivel == "territorio", nivel_atlas == "provincia") |>
    dplyr::distinct(nombre_mivau, provincia = codigo)
  mun <- casados |>
    dplyr::filter(nivel == "municipio", !is.na(codigo)) |>
    dplyr::distinct(provincia, nombre_mivau, geo_id = codigo)
  municipios |>
    dplyr::inner_join(provincia_de, by = c("provincia_mivau" = "nombre_mivau"), relationship = "many-to-many") |>
    dplyr::inner_join(mun, by = c("provincia", "municipio_mivau" = "nombre_mivau")) |>
    dplyr::transmute(nivel = "municipio", geo_id, anio, trimestre, valor)
}

# Suma de los cuatro trimestres de cada año; sin los cuatro, NA. nivel, geo_id, anio, valor, trimestres.
mivau_suma_anual <- function(trimestral) {
  trimestral |>
    dplyr::group_by(nivel, geo_id, anio) |>
    dplyr::summarise(trimestres = sum(!is.na(valor)),
                     valor = if (trimestres == 4) sum(valor) else NA_real_, .groups = "drop")
}

# Valor medio anual de la vivienda libre (€): valor total (miles de euros) de los cuatro trimestres
# entre el número de compraventas de vivienda libre de esos trimestres. nivel, geo_id, anio, valor,
# compraventas (las de vivienda libre del año).
mivau_valor_medio_anual <- function(valor_total, numero_libre) {
  valor_total |>
    dplyr::rename(total = valor) |>
    dplyr::inner_join(dplyr::rename(numero_libre, n = valor), by = c("nivel", "geo_id", "anio", "trimestre")) |>
    dplyr::group_by(nivel, geo_id, anio) |>
    dplyr::summarise(trimestres = sum(!is.na(total) & !is.na(n) & n > 0),
                     valor = if (trimestres == 4) 1000 * sum(total) / sum(n) else NA_real_,
                     compraventas = sum(n, na.rm = TRUE), .groups = "drop")
}

# Municipios que cambian de término entre 2004 y el último año (inventario/mivau_segregaciones.csv:
# municipio, nombre, origen, nombre_origen, nota). El primer año completo del municipio nuevo en la
# tabla del Ministerio (`desde`) separa los años: si el nuevo está en el seccionado de 2021, su
# origen tiene otro término antes de `desde` (lo incluía); si no está (nace después), el origen lo
# tiene desde `desde` (ya no lo incluye). Esos años del origen, «ausente». Devuelve geo_id y anio de
# los años que se quitan.
mivau_anios_otro_termino <- function(anual_municipios, segregaciones, municipios_2021) {
  if (!nrow(segregaciones)) return(tibble::tibble(geo_id = character(), anio = integer()))
  desde <- anual_municipios |>
    dplyr::filter(!is.na(valor)) |>
    dplyr::group_by(geo_id) |>
    dplyr::summarise(desde = min(anio), .groups = "drop")
  s <- segregaciones |>
    dplyr::left_join(desde, by = c("municipio" = "geo_id"))
  if (any(is.na(s$desde))) {
    stop("mivau_segregaciones.csv: municipios sin ning\u00fan a\u00f1o completo en la tabla del Ministerio: ",
         paste(s$municipio[is.na(s$desde)], collapse = ", "), call. = FALSE)
  }
  anios <- sort(unique(anual_municipios$anio))
  dplyr::bind_rows(lapply(seq_len(nrow(s)), function(i) {
    quitar <- if (s$municipio[i] %in% municipios_2021) anios[anios < s$desde[i]] else anios[anios >= s$desde[i]]
    tibble::tibble(geo_id = s$origen[i], anio = as.integer(quitar))
  })) |>
    dplyr::distinct()
}

# Compuerta de las transacciones (inventario/referencias_validacion.csv):
#   mivau_transacciones_nombres (bloqueo): nombres de municipio de 34010210 (y de territorio) sin
#     código del INE, salvo los marcados «ninguno» en inventario/nombres_mivau.csv, y municipios con
#     dos nombres en un mismo trimestre;
#   mivau_transacciones_media (bloqueo): por año, diferencia máxima (%) entre el valor medio
#     trimestral recalculado (valor total entre número de la vivienda libre) y el publicado
#     (34020150), en todos los territorios;
#   mivau_transacciones_suma (bloqueo): por año, diferencia máxima entre las compraventas de cada
#     comunidad de varias provincias y de España y la suma de las de sus provincias (34010110);
#   mivau_transacciones_municipios (alerta): por año, diferencia máxima (%) entre las compraventas
#     de una provincia y la suma de sus municipios (34010210 frente a 34010110);
#   mivau_transacciones_segregaciones (bloqueo): municipios cuya serie empieza después del primer año
#     sin fila en inventario/mivau_segregaciones.csv;
#   mivau_transacciones_fuera (alerta): municipios casados que no están en el seccionado de 2021 ni
#     en esa tabla;
#   mivau_transacciones_espana (bloqueo): desviación (%) de las compraventas de vivienda de España en
#     el año de referencia frente a la cifra anotada (el Ministerio revisa sus últimos trimestres).
# Consulta del boletín del 1-dic-2026 (34010110, suma de los cuatro trimestres de 2025).
REFERENCIA_COMPRAVENTAS_ESPANA <- c("2025" = 751907)
comprobar_mivau_transacciones <- function(numero, numero_libre, valor_total, valor_medio, municipios_trim,
                                          casados_municipios, segregaciones, territorios,
                                          referencia = REFERENCIA_COMPRAVENTAS_ESPANA) {
  fila <- function(id, anio, detalle, calculado, referencia = 0) {
    tibble::tibble(id = id, anio = as.integer(anio), detalle = detalle, calculado = as.numeric(calculado),
                   referencia = as.numeric(referencia))
  }
  sin <- nombres_sin_codigo_mivau(casados_municipios, "mivau_transacciones_nombres")
  # media recalculada frente a la publicada
  media <- valor_total |>
    dplyr::inner_join(dplyr::rename(numero_libre, n = valor), by = c("nivel", "geo_id", "anio", "trimestre")) |>
    dplyr::inner_join(dplyr::rename(valor_medio, publicada = valor), by = c("nivel", "geo_id", "anio", "trimestre")) |>
    dplyr::filter(!is.na(valor), !is.na(n), n > 0, !is.na(publicada)) |>
    dplyr::mutate(dif = 100 * abs(1000 * valor / n - publicada) / publicada) |>
    dplyr::group_by(anio) |>
    dplyr::summarise(calculado = max(dif), .groups = "drop")
  media <- fila("mivau_transacciones_media", media$anio, "valor medio recalculado frente al publicado (%)", media$calculado)
  # comunidades y España frente a sus provincias
  prov <- territorios |> dplyr::filter(nivel == "provincia") |> dplyr::select(provincia = codigo, ccaa = superior)
  varias <- prov |> dplyr::count(ccaa) |> dplyr::filter(n > 1)
  p <- numero |> dplyr::filter(nivel == "provincia") |> dplyr::inner_join(prov, by = c("geo_id" = "provincia"))
  arriba <- dplyr::bind_rows(
    p |> dplyr::filter(ccaa %in% varias$ccaa) |> dplyr::group_by(nivel = "ccaa", geo_id = ccaa, anio, trimestre) |>
      dplyr::summarise(suma = sum(valor), .groups = "drop"),
    p |> dplyr::group_by(nivel = "nacional", geo_id = "00", anio, trimestre) |> dplyr::summarise(suma = sum(valor), .groups = "drop")
  ) |>
    dplyr::inner_join(numero, by = c("nivel", "geo_id", "anio", "trimestre")) |>
    dplyr::filter(!is.na(valor), !is.na(suma)) |>
    dplyr::group_by(anio) |>
    dplyr::summarise(calculado = max(abs(valor - suma)), .groups = "drop")
  suma <- fila("mivau_transacciones_suma", arriba$anio, "comunidades y Espa\u00f1a frente a sus provincias", arriba$calculado)
  # provincias frente a sus municipios
  m <- municipios_trim |>
    dplyr::mutate(provincia = substr(geo_id, 1, 2)) |>
    dplyr::group_by(provincia, anio, trimestre) |>
    dplyr::summarise(suma = sum(valor, na.rm = TRUE), .groups = "drop") |>
    dplyr::inner_join(dplyr::filter(numero, nivel == "provincia"), by = c("provincia" = "geo_id", "anio", "trimestre")) |>
    dplyr::filter(!is.na(valor), valor > 0) |>
    dplyr::group_by(anio) |>
    dplyr::summarise(calculado = max(100 * abs(valor - suma) / valor), .groups = "drop")
  mun <- fila("mivau_transacciones_municipios", m$anio, "provincias frente a la suma de sus municipios (%)", m$calculado)
  # municipios que empiezan tarde sin fila de segregación
  mun_2021 <- territorios$codigo[territorios$nivel == "municipio"]
  tarde <- municipios_trim |>
    dplyr::filter(!is.na(valor)) |>
    dplyr::group_by(geo_id) |>
    dplyr::summarise(primero = min(anio), .groups = "drop") |>
    dplyr::filter(primero > min(municipios_trim$anio))
  sin_fila <- setdiff(tarde$geo_id, segregaciones$municipio)
  seg <- fila("mivau_transacciones_segregaciones", NA,
              if (length(sin_fila)) paste(utils::head(sin_fila, 8), collapse = "; ") else "todos con fila", length(sin_fila))
  fuera <- setdiff(unique(municipios_trim$geo_id), c(mun_2021, segregaciones$municipio))
  fue <- fila("mivau_transacciones_fuera", NA, if (length(fuera)) paste(utils::head(fuera, 8), collapse = "; ") else "ninguno",
              length(fuera))
  # España, año de referencia
  esp <- mivau_suma_anual(dplyr::filter(numero, nivel == "nacional"))
  anios_ref <- as.integer(names(referencia))
  ref <- fila("mivau_transacciones_espana", anios_ref,
              paste0("compraventas de vivienda de Espa\u00f1a (%) frente a ", format(unname(referencia), big.mark = ".", decimal.mark = ",")),
              100 * (esp$valor[match(anios_ref, esp$anio)] / unname(referencia) - 1))
  repetidos <- fila("mivau_transacciones_nombres", NA, "municipios con dos nombres en un mismo trimestre",
                    sum(duplicated(municipios_trim[c("geo_id", "anio", "trimestre")])))
  dplyr::bind_rows(sin, repetidos, media, suma, mun, seg, fue, ref)
}

# Indicadores 30 y 31 en la tabla larga (años completos de `anios`). `quitar`: geo_id y anio de los
# municipios con otro término (mivau_anios_otro_termino()), que van como «ausente». Los municipios
# que no están en el seccionado de 2021 no entran.
armonizar_mivau_transacciones <- function(valor_medio_anual, compraventas_anual, quitar, municipios_2021, version,
                                          anios = ANIOS_MIVAU_TRANSACCIONES) {
  quitar <- paste(quitar$geo_id, quitar$anio)
  v <- valor_medio_anual |>
    dplyr::filter(anio %in% anios, nivel %in% c("nacional", "ccaa", "provincia")) |>
    dplyr::mutate(indicador = "valor_escriturado_vivienda")
  n <- compraventas_anual |>
    dplyr::filter(anio %in% anios, nivel != "municipio" | geo_id %in% municipios_2021) |>
    dplyr::mutate(valor = dplyr::if_else(nivel == "municipio" & paste(geo_id, anio) %in% quitar, NA_real_, valor),
                  indicador = "compraventas_vivienda")
  dplyr::bind_rows(v, n) |>
    dplyr::transmute(geo_id, nivel, anio = as.integer(anio), indicador, corte = "total", grupo = "total",
                     valor, estado = dplyr::if_else(is.na(valor), "ausente", "dato"),
                     fuente = "mivau_transacciones", geo_ref = "2021", version = version) |>
    dplyr::distinct(geo_id, nivel, anio, indicador, .keep_all = TRUE) |>
    dplyr::select(dplyr::all_of(COLUMNAS_TABLA_LARGA))
}
