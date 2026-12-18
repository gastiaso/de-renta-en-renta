# Fuente ocde_vivienda_social (comparativas europeas, indicador 59; decisión del autor del 18-dic-2026): vivienda
# social en alquiler sobre el parque de viviendas, por país, de la Affordable Housing Database de la OCDE (indicador
# PH4.2, «Social rental housing stock»; ficha del 24-nov-2025, CC BY 4.0). Un dato por país, del último año que tiene
# cada uno («2022 or latest year available»: de 2013 a 2023), y las medias de la OCDE y de los países de la UE con
# dato, sin año. Se lee de la hoja «Figure PH4.2.1», columnas M a O (país en inglés, % del parque y año), y los
# nombres pasan a códigos de Eurostat con inventario/ocde_paises.csv (regla 7): un nombre que no está para el
# pipeline; los de fuera de Europa llevan el código vacío y se quedan fuera del mapa.

URL_OCDE_VIVIENDA_SOCIAL <- "https://webfs.oecd.org/Els-com/Affordable_Housing_Database/PH4-2-Social-rental-housing-stock.xlsx"
HOJA_OCDE_VIVIENDA_SOCIAL <- "Figure PH4.2.1"
RUTA_OCDE_PAISES <- file.path("inventario", "ocde_paises.csv")

descargar_ocde_vivienda_social <- function(dir = file.path("datos", "brutos", "ocde"), forzar = FALSE) {
  destino <- file.path(dir, "ph4-2-social-rental-housing-stock.xlsx")
  if (file.exists(destino) && !forzar) return(destino)
  dir.create(dir, recursive = TRUE, showWarnings = FALSE)
  httr2::request(URL_OCDE_VIVIENDA_SOCIAL) |>
    httr2::req_user_agent("Mozilla/5.0 (compatible; de-renta-en-renta; R httr2)") |>
    httr2::req_retry(max_tries = 3) |>
    httr2::req_perform(path = destino)
  destino
}

leer_ocde_paises <- function(ruta = RUTA_OCDE_PAISES) {
  p <- readr::read_csv(ruta, col_types = "ccc", na = character(), progress = FALSE)
  if (anyDuplicated(p$nombre_ocde)) stop("ocde_paises.csv: nombres repetidos", call. = FALSE)
  p
}

# geo (código de Eurostat; EU_OCDE y OCDE, las medias), pais (el nombre de la OCDE), valor (% del parque), anio
# (NA en las medias) y referencia (TRUE en las medias). Solo los países con código.
leer_ocde_vivienda_social <- function(ruta, paises = leer_ocde_paises()) {
  x <- suppressMessages(readxl::read_excel(ruta, sheet = HOJA_OCDE_VIVIENDA_SOCIAL, col_names = FALSE))
  if (ncol(x) < 15) stop("OCDE PH4.2: la hoja ", HOJA_OCDE_VIVIENDA_SOCIAL, " no trae las columnas M a O", call. = FALSE)
  m <- tibble::tibble(pais = as.character(x[[13]]), valor = suppressWarnings(as.numeric(x[[14]])),
                      anio = suppressWarnings(as.integer(x[[15]])))
  cabecera <- which(grepl("of total housing stock", x[[14]], fixed = TRUE))
  if (length(cabecera) != 1) stop("OCDE PH4.2: no encuentro la cabecera «% of total housing stock»", call. = FALSE)
  d <- m[seq(cabecera + 1L, nrow(m)), ]
  fin <- which(is.na(d$pais))
  if (length(fin)) d <- d[seq_len(fin[1] - 1L), ]
  if (any(is.na(d$valor))) stop("OCDE PH4.2: pa\u00edses sin cifra: ", paste(d$pais[is.na(d$valor)], collapse = ", "), call. = FALSE)
  sin_codigo <- setdiff(d$pais, paises$nombre_ocde)
  if (length(sin_codigo)) {
    stop("OCDE PH4.2: pa\u00edses que no est\u00e1n en ", RUTA_OCDE_PAISES, ": ", paste(sin_codigo, collapse = ", "), call. = FALSE)
  }
  d$geo <- paises$geo[match(d$pais, paises$nombre_ocde)]
  d <- d[nzchar(d$geo), ]
  d$referencia <- d$geo %in% c("EU_OCDE", "OCDE")
  if (!"ES" %in% d$geo) stop("OCDE PH4.2 no trae Espa\u00f1a", call. = FALSE)
  if (any(is.na(d$anio[!d$referencia]))) stop("OCDE PH4.2: pa\u00edses sin a\u00f1o", call. = FALSE)
  d$anio[d$referencia] <- NA_integer_
  arrange(d[c("geo", "pais", "valor", "anio", "referencia")], desc(valor))
}
