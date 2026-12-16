# Indicador 44 (decisiones del autor, 15-dic-2026): renta media de los contratos de alquiler de
# vivienda firmados en el año según el registro de fianzas. En Cataluña, la explotación estadística
# del registro de fianzas del Incasòl, en Dades obertes de Catalunya (fuente `incasol_fianzas`):
#   - municipios: conjunto qww9-bvhh («Registre de les fiances de lloguer d'habitatges per municipi»);
#   - Cataluña y provincias: conjunto hepw-33ik («... per àmbits supramunicipals»).
# Licencia: Llicència oberta d'ús d'informació - Catalunya, que pide no alterar la información ni su
# sentido, citar «Generalitat de Catalunya. Departament de Territori, Habitatge i Transició
# Ecològica. Institut Català del Sòl (Incasòl)» e informar de la fecha de la última actualización.
#
# Descarga directa por la API de Socrata, en CSV (una petición por conjunto, sin paginar: unas
# 50.000 filas; comprobado el 15-dic-2026). Columnas: ambit_territorial, codi_territorial,
# nom_territori, any, periode, habitatges (contratos), renda (renta media en €/mes) y tram_preus.

INCASOL_FIANZAS_CONJUNTOS <- c(municipios = "qww9-bvhh", ambitos = "hepw-33ik")
INCASOL_FIANZAS_URL <- "https://analisi.transparenciacatalunya.cat/resource/%s.csv?$limit=1000000"

incasol_fianzas_descargar <- function(dir = file.path("datos", "brutos", "incasol_fianzas"), forzar = FALSE) {
  vapply(INCASOL_FIANZAS_CONJUNTOS, function(id) {
    descargar_con_cache(sprintf(INCASOL_FIANZAS_URL, id), file.path(dir, paste0(id, ".csv")), forzar)
  }, character(1))
}

# Lectura: solo el año natural (periode «gener-desembre»). Municipios con su código del INE de cinco
# dígitos; de los ámbitos, las provincias (código sin ceros: 8, 17, 25, 43) y Cataluña (99, que pasa
# al 09 de la comunidad). La fuente no publica la renta con menos de 6 contratos (comprobado el
# 15-dic-2026: todas las filas anuales sin renta tienen de 1 a 5): renta NA. Se detiene si faltan
# columnas, si una fila sale dos veces o si un código no tiene la forma esperada.
INCASOL_FIANZAS_PERIODO_ANUAL <- "gener-desembre"

incasol_fianzas_leer <- function(rutas) {
  ruta_de <- function(id) {
    r <- rutas[grepl(id, basename(rutas), fixed = TRUE)]
    if (length(r) != 1) stop("Incasol: falta el fichero del conjunto ", id, call. = FALSE)
    r
  }
  leer <- function(id) {
    d <- readr::read_csv(ruta_de(id), col_types = readr::cols(.default = readr::col_character()), progress = FALSE)
    necesarias <- c("ambit_territorial", "codi_territorial", "any", "periode", "habitatges", "renda")
    falta <- setdiff(necesarias, names(d))
    if (length(falta)) stop("Incasol ", id, ": faltan las columnas ", paste(falta, collapse = ", "), call. = FALSE)
    d
  }
  m <- leer(INCASOL_FIANZAS_CONJUNTOS[["municipios"]]) |>
    filter(.data$ambit_territorial == "Municipi") |>
    mutate(nivel = "municipio", geo_id = .data$codi_territorial)
  a <- leer(INCASOL_FIANZAS_CONJUNTOS[["ambitos"]]) |>
    filter(.data$ambit_territorial %in% c("Prov\u00edncia", "Catalunya")) |>
    mutate(nivel = if_else(.data$ambit_territorial == "Catalunya", "ccaa", "provincia"),
           geo_id = if_else(.data$nivel == "ccaa", "09", sprintf("%02d", as.integer(.data$codi_territorial))))
  d <- bind_rows(m, a) |>
    filter(.data$periode == INCASOL_FIANZAS_PERIODO_ANUAL) |>
    transmute(nivel = .data$nivel, geo_id = .data$geo_id, anio = as.integer(.data$any),
              contratos = as.numeric(.data$habitatges), renta = as.numeric(.data$renda))
  mal <- d$geo_id[(d$nivel == "municipio" & !grepl("^[0-9]{5}$", d$geo_id)) |
                    (d$nivel == "provincia" & !d$geo_id %in% c("08", "17", "25", "43"))]
  if (length(mal)) stop("Incasol: c\u00f3digos inesperados: ", paste(head(unique(mal), 5), collapse = ", "), call. = FALSE)
  if (anyNA(d$anio) || anyNA(d$contratos)) stop("Incasol: filas sin a\u00f1o o sin contratos", call. = FALSE)
  rep <- d |> count(.data$nivel, .data$geo_id, .data$anio) |> filter(.data$n > 1)
  if (nrow(rep)) stop("Incasol: filas repetidas, como ", rep$geo_id[1], " de ", rep$anio[1], call. = FALSE)
  d
}
