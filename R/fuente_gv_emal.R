# Indicador 44 (decisiones del autor, 15-dic-2026): en el País Vasco, la Estadística del Mercado
# del Alquiler (EMAL) del Gobierno Vasco, que explota el depósito de fianzas (fuente `gv_emal`;
# licencia CC BY 4.0). Dos libros de Open Data Euskadi: el general (comunidad y territorios
# históricos) y el de barrios y municipios (municipios de más de 5.000 habitantes y barrios de las
# capitales). El nombre lleva el último año con datos y cambia cada año: EMAL_ULTIMO_ANIO.

EMAL_ULTIMO_ANIO <- 2026
EMAL_URL <- "https://www.euskadi.eus/contenidos/estadistica/122417_emal_tablas_estad/opendata/"
emal_ficheros <- function(ultimo = EMAL_ULTIMO_ANIO) {
  c(general = sprintf("EMAL-2016-%d_es.xlsx", ultimo),
    municipios = sprintf("EMAL.-Barrios-Municipios.-2016-%d_es.xlsx", ultimo))
}

emal_descargar <- function(dir = file.path("datos", "brutos", "gv_emal"), forzar = FALSE) {
  f <- emal_ficheros()
  vapply(f, function(x) descargar_con_cache(paste0(EMAL_URL, x), file.path(dir, x), forzar), character(1))
}

# Lectura (comprobado el 15-dic-2026): tablas anuales T2.1 (número de fianzas depositadas) y T2.2
# (renta mensual media, €) de los dos libros, «según año de inicio del contrato» y de vivienda
# habitual colectiva. Los años son las columnas cuya cabecera es un año (2016…), en la primera fila
# que tiene alguno; las de la derecha («Alquileres vigentes a fecha») no entran. «-»: «No disponible.
# No hay oferta suficiente» → renta NA y estado «secreto».
#   - Libro de municipios: filas con el código del INE de cinco dígitos en la primera columna.
#     Galdakao (48036) sale dos veces, sin Usansolo (1) y con Usansolo (2), que se segregó en 2022:
#     se toma la (2), el término de 2021, y en los años en que solo hay la (1), esa, con estado
#     «estimado». Cualquier otro código repetido detiene la lectura.
#   - Libro general: la fila «Euskadi» (comunidad 16) y las de los tres territorios históricos.
EMAL_TERRITORIOS <- c("\u00c1lava" = "01", "Gipuzkoa" = "20", "Bizkaia" = "48")
EMAL_HOJAS <- c(contratos = "T2.1", renta = "T2.2")

# Una hoja leída como texto, sin nombres de columna: los valores de las columnas de años, por fila.
emal_tabla <- function(x, hoja = "") {
  fila_anios <- which(apply(x, 1, function(f) any(grepl("^20[0-9]{2}$", f))))[1]
  if (is.na(fila_anios)) stop("EMAL ", hoja, ": no se encuentra la fila de los a\u00f1os", call. = FALSE)
  cabecera <- unlist(x[fila_anios, ], use.names = FALSE)
  cols <- which(grepl("^20[0-9]{2}$", cabecera))
  largo <- lapply(cols, function(j) tibble::tibble(fila = seq_len(nrow(x)), anio = as.integer(cabecera[j]), texto = x[[j]]))
  list(x = x, valores = bind_rows(largo) |> filter(.data$fila > fila_anios))
}

emal_leer <- function(rutas) {
  ruta_de <- function(patron) {
    r <- rutas[grepl(patron, basename(rutas))]
    if (length(r) != 1) stop("EMAL: falta el libro ", patron, call. = FALSE)
    r
  }
  libro <- function(ruta) {
    lapply(EMAL_HOJAS, function(h) readxl::read_excel(ruta, sheet = h, col_names = FALSE, col_types = "text", .name_repair = "minimal"))
  }
  emal_armar(municipios = libro(ruta_de("Municipios")), general = libro(ruta_de("^EMAL-2016")))
}

# `municipios` y `general`: listas con las hojas T2.1 (contratos) y T2.2 (renta) de cada libro, como
# las lee emal_leer() (texto, sin nombres de columna).
emal_armar <- function(municipios, general) {
  una <- function(x, medida) {
    t <- emal_tabla(x, medida)
    etiqueta <- tibble::tibble(fila = seq_len(nrow(t$x)), c1 = t$x[[1]], c2 = t$x[[2]])
    t$valores |> left_join(etiqueta, by = "fila") |> mutate(medida = medida)
  }
  leer_libro <- function(libro) {
    bind_rows(una(libro[["contratos"]], "contratos"), una(libro[["renta"]], "renta"))
  }
  mun <- leer_libro(municipios) |>
    filter(grepl("^[0-9]{5}$", .data$c1)) |>
    mutate(nivel = "municipio", geo_id = .data$c1,
           variante = case_when(grepl("\\(1\\)\\s*$", .data$c2) ~ "sin", grepl("\\(2\\)\\s*$", .data$c2) ~ "con", TRUE ~ "unica"))
  gen <- leer_libro(general) |>
    filter(.data$c1 %in% "Euskadi" | .data$c2 %in% names(EMAL_TERRITORIOS)) |>
    mutate(nivel = if_else(.data$c1 %in% "Euskadi", "ccaa", "provincia"),
           geo_id = if_else(.data$nivel == "ccaa", "16", unname(EMAL_TERRITORIOS[.data$c2])), variante = "unica")
  d <- bind_rows(mun, gen) |>
    mutate(valor = suppressWarnings(as.numeric(.data$texto)),
           secreto = .data$texto %in% "-")
  raro <- d |> filter(is.na(.data$valor) & !.data$secreto & !is.na(.data$texto))
  if (nrow(raro)) stop("EMAL: valores que no son cifras: ", paste(head(unique(raro$texto), 5), collapse = ", "), call. = FALSE)
  dobles <- d |> distinct(.data$geo_id, .data$variante) |> count(.data$geo_id) |> filter(.data$n > 1)
  if (any(dobles$geo_id != "48036")) stop("EMAL: c\u00f3digos repetidos inesperados: ", paste(dobles$geo_id, collapse = ", "), call. = FALSE)
  ancho <- d |> filter(!is.na(.data$valor) | .data$secreto) |>
    select("nivel", "geo_id", "variante", "anio", "medida", "valor", "secreto") |>
    tidyr::pivot_wider(names_from = "medida", values_from = c("valor", "secreto"))
  if (!"valor_renta" %in% names(ancho)) ancho$valor_renta <- NA_real_
  if (!"valor_contratos" %in% names(ancho)) ancho$valor_contratos <- NA_real_
  ancho <- ancho |>
    transmute(nivel = .data$nivel, geo_id = .data$geo_id, variante = .data$variante, anio = .data$anio,
              contratos = .data$valor_contratos,
              renta = fianzas_dos_decimales(.data$valor_renta)) |>
    mutate(estado = if_else(is.na(.data$renta), "secreto", "dato"))
  # Galdakao: la fila con Usansolo; los anios que no tiene, la otra, como estimado
  con <- filter(ancho, .data$variante == "con")
  sin <- filter(ancho, .data$variante == "sin", !.data$anio %in% con$anio[!is.na(con$renta)]) |>
    mutate(estado = if_else(.data$estado == "dato", "estimado", .data$estado))
  out <- bind_rows(filter(ancho, .data$variante == "unica"), filter(con, !is.na(.data$renta)), sin) |> select(-"variante")
  rep <- out |> count(.data$nivel, .data$geo_id, .data$anio) |> filter(.data$n > 1)
  if (nrow(rep)) stop("EMAL: filas repetidas, como ", rep$geo_id[1], " de ", rep$anio[1], call. = FALSE)
  out
}
