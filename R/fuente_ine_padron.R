# INE, Cifras oficiales de población de los municipios españoles: Revisión del Padrón Municipal
# (operación 22 de la API JSON del INE). Población de España y de cada provincia a 1 de enero, desde
# 1996: la de 1996 es la de la renovación del padrón (1 de mayo) y no hay cifra de 1997 (el padrón
# continuo empieza el 1 de enero de 1998). Las comunidades y España suman sus provincias (regla 1:
# una suma).
# Decisión del autor (16-dic-2026): denominador de las tasas por 10.000 habitantes de la vivienda
# protegida (indicadores 50, 51 y 53), con el padrón del mismo año (regla 4).
#
# La tabla 2852 («Población por provincias y sexo») dejó de actualizarse en 2021, pero sus series
# (códigos DPOP…) siguen al día: el INE publica el total de cada provincia en la tabla de municipios
# de esa provincia con el mismo código. Por eso se leen la lista de series de la tabla 2852
# (SERIES_TABLA) y después cada serie del total (DATOS_SERIE), con caché en datos/brutos/ine_padron/.
# Licencia: CC BY 4.0 (aviso legal del INE).

PADRON_TABLA_PROVINCIAS <- "2852"
URL_INE_SERIES_TABLA <- "https://servicios.ine.es/wstempus/js/ES/SERIES_TABLA/%s"
URL_INE_DATOS_SERIE <- "https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/%s?nult=%d"
DIR_INE_PADRON <- file.path("datos", "brutos", "ine_padron")
PADRON_PERIODOS <- 60L   # periodos que se piden de cada serie (de 1996 al último, con holgura)

# Series del total de habitantes (ambos sexos) de España y de cada provincia, según la lista de la
# tabla: COD y nombre del territorio (lo que va antes de «. Total. Total habitantes»).
ine_padron_series <- function(ruta_series) {
  s <- jsonlite::fromJSON(ruta_series)
  patron <- "^(.*)\\. Total\\. Total habitantes\\. Personas\\.\\s*$"
  s <- s[grepl(patron, s$Nombre), , drop = FALSE]
  tibble::tibble(cod = s$COD, territorio = sub(patron, "\\1", s$Nombre))
}

# Lista de series y una serie por territorio; devuelve las rutas (la lista primero).
descargar_ine_padron_provincias <- function(dir = DIR_INE_PADRON, forzar = FALSE, descargar = descargar_con_cache) {
  lista <- descargar(sprintf(URL_INE_SERIES_TABLA, PADRON_TABLA_PROVINCIAS),
                     file.path(dir, paste0("series_", PADRON_TABLA_PROVINCIAS, ".json")), forzar)
  series <- ine_padron_series(lista)
  if (nrow(series) < 53L) stop("Padr\u00f3n del INE: la tabla ", PADRON_TABLA_PROVINCIAS, " trae ", nrow(series),
                               " series del total, no las 53 de Espa\u00f1a y sus provincias", call. = FALSE)
  rutas <- vapply(series$cod, function(cod) {
    descargar(sprintf(URL_INE_DATOS_SERIE, cod, PADRON_PERIODOS), file.path(dir, paste0(cod, ".json")), forzar)
  }, character(1))
  c(lista, unname(rutas))
}

# Población a 1 de enero de España y de las provincias: nivel, geo_id, anio, poblacion. Los nombres
# del INE se casan con los de geo/territorios_2021.csv por su forma normalizada
# (normalizar_nombre(), R/fuente_mivau_valor_tasado.R); un nombre sin código detiene la lectura.
leer_ine_padron_provincias <- function(rutas, territorios) {
  series <- ine_padron_series(rutas[1])
  prov <- territorios[territorios$nivel == "provincia", ]
  claves <- variantes_nombre(prov$codigo, prov$nombre)
  filas <- lapply(rutas[-1], function(r) {
    s <- jsonlite::fromJSON(r)
    if (!length(s$Data)) return(NULL)
    d <- s$Data
    tibble::tibble(cod = s$COD, anio = as.integer(d$Anyo), poblacion = as.numeric(d$Valor))
  })
  x <- dplyr::bind_rows(filas) |>
    dplyr::inner_join(series, by = "cod")
  terr <- unique(x$territorio)
  partes <- strsplit(terr, "/", fixed = TRUE)   # nombre bilingue: el entero y cada parte
  nombres <- tibble::tibble(territorio = rep(terr, lengths(partes) + 1L),
                            clave = normalizar_nombre(unlist(mapply(c, terr, partes, SIMPLIFY = FALSE, USE.NAMES = FALSE)))) |>
    dplyr::distinct() |>
    dplyr::left_join(claves, by = "clave", relationship = "many-to-many") |>
    dplyr::group_by(territorio) |>
    dplyr::summarise(geo_id = if (dplyr::n_distinct(codigo, na.rm = TRUE) == 1L) dplyr::first(stats::na.omit(codigo)) else NA_character_,
                     .groups = "drop") |>
    dplyr::mutate(geo_id = dplyr::if_else(normalizar_nombre(territorio) == "totalnacional", "00", geo_id))
  sin <- nombres$territorio[is.na(nombres$geo_id)]
  if (length(sin)) stop("Padr\u00f3n del INE: territorios sin c\u00f3digo: ", paste(sin, collapse = ", "), call. = FALSE)
  x |>
    dplyr::inner_join(nombres, by = "territorio") |>
    dplyr::transmute(nivel = dplyr::if_else(geo_id == "00", "nacional", "provincia"), geo_id, anio, poblacion) |>
    dplyr::filter(!is.na(poblacion)) |>
    dplyr::arrange(nivel, geo_id, anio)
}

# Población de las provincias, de las comunidades y de España: las dos últimas, la suma de sus
# provincias, solo en los años con todas. La serie de España del INE (DPOP1) no pasa de 2021: no se
# usa, y la compuerta comprueba que la suma de las provincias la reproduce (padron_espana()).
padron_territorios <- function(padron, territorios) {
  prov <- territorios |> dplyr::filter(nivel == "provincia") |> dplyr::select(geo_id = codigo, ccaa = superior)
  p <- padron |> dplyr::filter(nivel == "provincia") |> dplyr::inner_join(prov, by = "geo_id")
  suma <- function(x, por, total) {
    x |>
      dplyr::group_by(dplyr::across(dplyr::all_of(c(por, "anio")))) |>
      dplyr::summarise(poblacion = sum(poblacion), n = dplyr::n(), .groups = "drop") |>
      dplyr::inner_join(total, by = por) |>
      dplyr::filter(n == provincias)
  }
  ccaa <- suma(p, "ccaa", dplyr::count(prov, ccaa, name = "provincias")) |>
    dplyr::transmute(nivel = "ccaa", geo_id = ccaa, anio, poblacion)
  nac <- suma(dplyr::mutate(p, pais = "00"), "pais", tibble::tibble(pais = "00", provincias = nrow(prov))) |>
    dplyr::transmute(nivel = "nacional", geo_id = pais, anio, poblacion)
  dplyr::bind_rows(dplyr::select(p, nivel, geo_id, anio, poblacion), ccaa, nac)
}

# España del INE (DPOP1, hasta 2021) frente a la suma de las provincias: anio, ine, suma.
padron_espana <- function(padron, territorios) {
  padron |>
    dplyr::filter(nivel == "nacional") |>
    dplyr::select(anio, ine = poblacion) |>
    dplyr::inner_join(padron_territorios(padron, territorios) |> dplyr::filter(nivel == "nacional") |>
                        dplyr::select(anio, suma = poblacion), by = "anio")
}
