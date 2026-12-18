# Fuentes eurostat_yth_demo_030 y eurostat_ilc_lvps08 (comparativas europeas, indicadores 56 y 57; decisiones del
# autor del 18-dic-2026), y eurostat_ilc_lvho02 (indicador 58): de todos los países y agregados, para la sección
# «Sobrecarga» (medidas «Emancipación», «Con sus padres» y «En alquiler») y las compuertas de los indicadores 57 y 58,
# que la ECV calcula por comunidad (R/fuente_ine_ecv_jovenes.R). Se piden a la API de Eurostat en JSON-stat, como
# ilc_li48, para conservar las marcas, y se guardan en datos/brutos/eurostat/.
#
#   - yth_demo_030: edad media estimada a la que los jóvenes dejan el hogar de sus padres (Encuesta de Población
#     Activa de la UE), por sexo; en años.
#   - ilc_lvps08: personas de 18 a 34 años que viven con sus padres (EU-SILC), por grupo de edad y sexo; en % de las
#     personas del grupo.
#   - ilc_lvho02: distribución de la población por régimen de tenencia (EU-SILC), en % de las personas; solo el total
#     de hogares (hhcomp TOTAL) y de rentas (rskpovth TOTAL).

# Descarga una tabla de Eurostat en JSON-stat y la deja en `destino` con normalizar(tabla_jsonstat(j)).
descargar_eurostat_jsonstat <- function(tabla, destino, normalizar, forzar = FALSE) {
  if (file.exists(destino) && !forzar) return(destino)
  dir.create(dirname(destino), recursive = TRUE, showWarnings = FALSE)
  j <- httr2::request(paste0(URL_EUROSTAT_JSON, tabla)) |>
    httr2::req_url_query(format = "JSON", lang = "EN") |>
    httr2::req_user_agent("Mozilla/5.0 (compatible; de-renta-en-renta; R httr2)") |>
    httr2::req_retry(max_tries = 3) |>
    httr2::req_perform() |>
    httr2::resp_body_string(encoding = "UTF-8") |>
    jsonlite::fromJSON(simplifyVector = FALSE)
  readr::write_csv(normalizar(tabla_jsonstat(j)), destino)
  destino
}

# Comunes a las tres: frecuencia anual, la unidad pedida, la bandera vacía como NA y sin casillas sin valor.
filtrar_eurostat <- function(d, tabla, dims, unidad) {
  faltan <- setdiff(c(dims, "geo", "time"), names(d))
  if (length(faltan)) stop(tabla, ": dimensiones inesperadas (", paste(names(d), collapse = ", "), ")", call. = FALSE)
  if ("unit" %in% names(d)) d <- d[d$unit == unidad, , drop = FALSE]
  if ("freq" %in% names(d)) d <- d[d$freq == "A", , drop = FALSE]
  bandera <- trimws(as.character(d$bandera))
  d$bandera <- ifelse(is.na(bandera) | bandera == "", NA_character_, bandera)
  d[!is.na(d$valor), , drop = FALSE]
}

comprobar_eurostat <- function(datos, tabla, claves) {
  if (!nrow(datos)) stop("Eurostat no devuelve datos de ", tabla, call. = FALSE)
  if (anyDuplicated(datos[claves])) stop(tabla, ": filas repetidas", call. = FALSE)
  if (!any(datos$geo == "ES")) stop(tabla, " no trae Espa\u00f1a", call. = FALSE)
  arrange(datos, dplyr::across(all_of(claves)))
}

# --- yth_demo_030 (indicador 56) ----------------------------------------------------------------------------------

SEXOS_EUROSTAT <- c("T", "M", "F")

normalizar_eurostat_yth_demo_030 <- function(d) {
  d <- filtrar_eurostat(d, "yth_demo_030", "sex", "AVG")
  datos <- tibble::tibble(conjunto = "yth_demo_030", geo = as.character(d$geo), sexo = as.character(d$sex),
                          anio = as.integer(d$time), valor = as.numeric(d$valor), bandera = d$bandera) |>
    filter(sexo %in% SEXOS_EUROSTAT)
  comprobar_eurostat(datos, "yth_demo_030", c("geo", "sexo", "anio"))
}

descargar_eurostat_yth_demo_030 <- function(dir = file.path("datos", "brutos", "eurostat"), forzar = FALSE) {
  descargar_eurostat_jsonstat("yth_demo_030", file.path(dir, "yth_demo_030_europa.csv"), normalizar_eurostat_yth_demo_030, forzar)
}

leer_eurostat_yth_demo_030 <- function(ruta) readr::read_csv(ruta, col_types = "cccidc", progress = FALSE)

# --- ilc_lvps08 (indicador 57) ------------------------------------------------------------------------------------

# Grupos de edad que usa el atlas: el total (de 18 a 34 años, el de la tabla) y los tres que la ECV sostiene por
# comunidad con tres olas.
EDADES_JOVENES <- c("Y18-34", "Y18-24", "Y25-29", "Y25-34")

normalizar_eurostat_ilc_lvps08 <- function(d) {
  d <- filtrar_eurostat(d, "ilc_lvps08", c("age", "sex"), "PC")
  datos <- tibble::tibble(conjunto = "ilc_lvps08", geo = as.character(d$geo), edad = as.character(d$age),
                          sexo = as.character(d$sex), anio = as.integer(d$time), valor = as.numeric(d$valor),
                          bandera = d$bandera) |>
    filter(edad %in% EDADES_JOVENES, sexo %in% SEXOS_EUROSTAT)
  comprobar_eurostat(datos, "ilc_lvps08", c("geo", "edad", "sexo", "anio"))
}

descargar_eurostat_ilc_lvps08 <- function(dir = file.path("datos", "brutos", "eurostat"), forzar = FALSE) {
  descargar_eurostat_jsonstat("ilc_lvps08", file.path(dir, "ilc_lvps08_europa.csv"), normalizar_eurostat_ilc_lvps08, forzar)
}

leer_eurostat_ilc_lvps08 <- function(ruta) readr::read_csv(ruta, col_types = "ccccidc", progress = FALSE)

# --- ilc_lvho02 (indicador 58) ------------------------------------------------------------------------------------

# Regímenes de tenencia de Eurostat que usa el atlas: el alquiler (RENT = RENT_MKT + RENT_FR) y sus partes, y la
# propiedad con y sin hipoteca (los de ilc_lvho07c).
TENENCIAS_ALQUILER <- c("RENT", "RENT_MKT", "RENT_FR", "OWN_L", "OWN_NL")

normalizar_eurostat_ilc_lvho02 <- function(d) {
  d <- filtrar_eurostat(d, "ilc_lvho02", c("tenure", "hhcomp", "rskpovth"), "PC")
  d <- d[d$hhcomp == "TOTAL" & d$rskpovth == "TOTAL", , drop = FALSE]
  datos <- tibble::tibble(conjunto = "ilc_lvho02", geo = as.character(d$geo), tenencia = as.character(d$tenure),
                          anio = as.integer(d$time), valor = as.numeric(d$valor), bandera = d$bandera) |>
    filter(tenencia %in% TENENCIAS_ALQUILER)
  comprobar_eurostat(datos, "ilc_lvho02", c("geo", "tenencia", "anio"))
}

descargar_eurostat_ilc_lvho02 <- function(dir = file.path("datos", "brutos", "eurostat"), forzar = FALSE) {
  descargar_eurostat_jsonstat("ilc_lvho02", file.path(dir, "ilc_lvho02_europa.csv"), normalizar_eurostat_ilc_lvho02, forzar)
}

leer_eurostat_ilc_lvho02 <- function(ruta) readr::read_csv(ruta, col_types = "cccidc", progress = FALSE)
