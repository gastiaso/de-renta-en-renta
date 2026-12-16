# Indicador 44 (decisiones del autor, 15-dic-2026): en la Comunitat Valenciana, el Registro de
# Fianzas de Arrendamientos Urbanos de la Generalitat, en dadesobertes.gva.es (fuente `gva_fianzas`;
# licencia CC BY). Un conjunto por año, viv-reg-fia-<año>, con una fila por fianza depositada de
# vivienda del régimen general (el concertado de los grandes depositantes no está).
#
# Descarga: la dirección del CSV lleva identificadores que cambian al reescribir el conjunto, así que
# se pide a la API de CKAN (package_show) y se baja el único recurso en CSV.

GVA_FIANZAS_API <- "https://dadesobertes.gva.es/api/3/action/package_show?id=viv-reg-fia-%d"
GVA_FIANZAS_ANIOS <- 2020:2025

gva_fianzas_url_csv <- function(anio) {
  r <- httr2::request(sprintf(GVA_FIANZAS_API, anio)) |>
    httr2::req_user_agent("Mozilla/5.0 (compatible; de-renta-en-renta; R httr2)") |>
    httr2::req_retry(max_tries = 3) |>
    httr2::req_timeout(120) |>
    httr2::req_perform() |>
    httr2::resp_body_json()
  csv <- Filter(function(x) identical(toupper(x$format), "CSV"), r$result$resources)
  if (length(csv) != 1) stop("viv-reg-fia-", anio, ": se esperaba un recurso en CSV y hay ", length(csv), call. = FALSE)
  csv[[1]]$url
}

gva_fianzas_descargar <- function(anios = GVA_FIANZAS_ANIOS, dir = file.path("datos", "brutos", "gva_fianzas"),
                                  forzar = FALSE) {
  vapply(anios, function(a) {
    destino <- file.path(dir, sprintf("viv-reg-fia-%d.csv", a))
    if (file.exists(destino) && !forzar) return(destino)
    descargar_con_cache(gva_fianzas_url_csv(a), destino, forzar)
  }, character(1))
}

# Lectura: una fila por fianza, con el año, el código del municipio del INE (provincia y municipio),
# el código postal y el importe. Se detiene si faltan columnas, si el año del fichero no es uno solo
# o si un código no tiene la forma esperada. Las fianzas sin importe (unas 120 al año) quedan con
# importe NA y no cuentan en la media.
gva_fianzas_leer <- function(rutas) {
  necesarias <- c("anyo_datos", "cod_provincia", "cod_municipio", "cp", "importe_fianza")
  d <- bind_rows(lapply(rutas, function(r) {
    x <- readr::read_delim(r, delim = ";", col_types = readr::cols(.default = readr::col_character()),
                           locale = readr::locale(encoding = "UTF-8"), progress = FALSE)
    falta <- setdiff(necesarias, names(x))
    if (length(falta)) stop("GVA ", basename(r), ": faltan las columnas ", paste(falta, collapse = ", "), call. = FALSE)
    if (length(unique(x$anyo_datos)) != 1) stop("GVA ", basename(r), ": m\u00e1s de un a\u00f1o en el fichero", call. = FALSE)
    x
  }))
  d <- d |> transmute(anio = as.integer(.data$anyo_datos), geo_id = paste0(.data$cod_provincia, .data$cod_municipio),
                      cp = .data$cp, importe = as.numeric(.data$importe_fianza))
  mal <- unique(d$geo_id[!grepl("^(03|12|46)[0-9]{3}$", d$geo_id)])
  if (length(mal)) stop("GVA: c\u00f3digos de municipio inesperados: ", paste(head(mal, 5), collapse = ", "), call. = FALSE)
  if (anyNA(d$anio)) stop("GVA: fianzas sin a\u00f1o", call. = FALSE)
  d
}

# Agregación (decisiones del autor, 15-dic-2026): media del importe de las fianzas con importe por
# municipio, provincia y comunidad (10), y número de fianzas. Con menos de GVA_FIANZAS_UMBRAL fianzas
# (6, el umbral del Incasòl), sin cifra: estado «secreto». La media se guarda con dos decimales, como
# las del Incasòl y la EMAL. La mediana se calcula para la compuerta, no se publica.
GVA_FIANZAS_UMBRAL <- 6L

# Dos decimales, como publican el Incasòl y la EMAL; los NA siguen NA, sin aviso.
fianzas_dos_decimales <- function(x) redondear_con_na(x, function(v) as.numeric(sprintf("%.2f", v)))

gva_fianzas_agregar <- function(micro, umbral = GVA_FIANZAS_UMBRAL) {
  m <- filter(micro, !is.na(.data$importe), .data$importe > 0)
  una <- function(nivel, geo) {
    m |> mutate(nivel = nivel, geo_id = geo) |>
      group_by(.data$nivel, .data$geo_id, .data$anio) |>
      summarise(fianzas = n(), media = mean(.data$importe), mediana = stats::median(.data$importe), .groups = "drop")
  }
  bind_rows(una("municipio", m$geo_id), una("provincia", substr(m$geo_id, 1, 2)), una("ccaa", "10")) |>
    mutate(estado = if_else(.data$fianzas >= umbral, "dato", "secreto"),
           media = if_else(.data$estado == "dato", fianzas_dos_decimales(.data$media), NA_real_),
           mediana = if_else(.data$estado == "dato", .data$mediana, NA_real_))
}
