# MIVAU, Boletín especial Vivienda social 2024 (Observatorio de Vivienda y Suelo, enero de 2025):
# parque de vivienda de titularidad pública en 2023, de la Encuesta sobre vivienda social que el
# Ministerio envió en noviembre de 2023 a las comunidades y a los ayuntamientos de más de 20.000
# habitantes. Solo hay PDF, y la web del Ministerio no deja bajarlo de forma automática: se baja a
# mano (inventario/descargas_manuales.csv) y se lee con pdftools. Decisiones del autor
# (17-dic-2026): dos indicadores, el parque de titularidad autonómica (tabla 2.2) y el de
# titularidad municipal (tabla 2.8), cada uno con su titular; por 10.000 habitantes de 2023; los
# municipios que no respondieron en 2023 entran con la cifra del boletín de 2020, marcados.
#
# Las dos tablas dan, por fila, el número de viviendas y su % en seis columnas y el total:
#   1.1 de titularidad pública y 1.2 sujetas a modelos de colaboración público-privada, que suman
#   1, en régimen de arrendamiento (incluye cesión a bajo precio y alojamiento temporal); 2, en
#   arrendamiento con opción de compra; 3, destinadas a la venta; 4, otras (precario y acceso
#   diferido); y el total del parque. «-» es una celda sin cifra.
# Tabla 2.2: una fila por comunidad o ciudad autónoma y la fila «TOTAL».
# Tabla 2.8 (siete páginas): la comunidad en mayúsculas, la provincia debajo (en las comunidades
# de una provincia, ninguna) y sus municipios de más de 20.000 habitantes con la población de 2023;
# sin cifras, los que no respondieron y no estaban en el boletín de 2020; con asterisco, los que
# repiten la cifra de ese boletín. Un nombre largo puede partirse en dos líneas, encima y debajo de
# la de las cifras.

VSOCIAL_DIR <- file.path("datos", "brutos", "mivau_vivienda_social")
VSOCIAL_FICHERO <- "observatoriodeviviendaysueloboletnespecialviviendasocial2024_0.pdf"
VSOCIAL_URL <- paste0("https://www.mivau.gob.es/recursos_mfom/comodin/recursos/",
                      "observatoriodeviviendaysueloboletnespecialviviendasocial2024_0.pdf")
VSOCIAL_ANIO <- 2023L
VSOCIAL_COLUMNAS <- c("publica", "colaboracion", "arrendamiento", "opcion_compra", "venta", "otras", "total")

descargar_mivau_vivienda_social <- function(dir = VSOCIAL_DIR) {
  ruta <- file.path(dir, VSOCIAL_FICHERO)
  if (file.exists(ruta)) return(ruta)
  stop("Falta el Bolet\u00edn especial Vivienda social 2024 (fichero manual).\n",
       "  Hay que descargar el PDF desde ", VSOCIAL_URL, "\n  y guardarlo como ", ruta, call. = FALSE)
}

# Número de una celda: «1.962» -> 1962, «1565» -> 1565; «-» y vacío -> NA.
vsocial_numero <- function(x) suppressWarnings(as.numeric(gsub(".", "", x, fixed = TRUE)))

# Las siete cifras de una fila a partir de sus celdas: seis pares (viviendas, %) y el total. Una
# celda vacía no deja palabra: si donde va el número de viviendas hay un %, ese número falta.
vsocial_celdas <- function(celdas) {
  es_pct <- function(x) grepl("%$", x)
  out <- rep(NA_real_, 7L)
  i <- 1L
  for (k in 1:6) {
    if (i <= length(celdas) && !es_pct(celdas[i])) {
      out[k] <- vsocial_numero(celdas[i])
      i <- i + 1L
    }
    if (i <= length(celdas) && (es_pct(celdas[i]) || celdas[i] == "-")) i <- i + 1L
  }
  if (i == length(celdas)) out[7] <- vsocial_numero(celdas[i]) else out[] <- NA_real_
  out
}

# Páginas de una tabla: desde la que lleva su título («Tabla 2.8.») hasta la primera que contiene
# `fin` (incluida). Devuelve sus líneas.
vsocial_lineas <- function(paginas, titulo, fin) {
  ini <- which(vapply(paginas, function(p) any(startsWith(trimws(strsplit(p, "\n")[[1]]), titulo)), TRUE))[1]
  if (is.na(ini)) stop("Bolet\u00edn de vivienda social: sin ", titulo, call. = FALSE)
  ult <- ini - 1L + which(vapply(paginas[ini:length(paginas)], function(p) grepl(fin, p, fixed = TRUE), TRUE))[1]
  if (is.na(ult)) stop("Bolet\u00edn de vivienda social: ", titulo, " sin final", call. = FALSE)
  unlist(lapply(paginas[ini:ult], function(p) strsplit(p, "\n")[[1]]))
}

# Tabla 2.2: nombre y las siete cifras de cada comunidad y de «TOTAL».
leer_vsocial_ccaa <- function(paginas) {
  l <- vsocial_lineas(paginas, "Tabla 2.2.", "TOTAL")
  ini <- which(grepl("^\\s*uds\\.", l))[1]
  fin <- which(grepl("^\\s*TOTAL\\s", l))[1]
  if (is.na(ini) || is.na(fin)) stop("Tabla 2.2: sin cabecera de unidades o sin fila TOTAL", call. = FALSE)
  l <- l[(ini + 1L):fin]
  patron <- "^\\s*([^0-9]+?)\\s{2,}([0-9].*)$"
  l <- l[grepl(patron, l, perl = TRUE)]
  nombre <- sub(patron, "\\1", l, perl = TRUE)
  cifras <- t(vapply(strsplit(trimws(sub(patron, "\\2", l, perl = TRUE)), "\\s+"), vsocial_celdas, numeric(7)))
  colnames(cifras) <- VSOCIAL_COLUMNAS
  dplyr::bind_cols(tibble::tibble(nombre = trimws(nombre)), tibble::as_tibble(cifras))
}

# Tabla 2.8: comunidad y provincia (las cabeceras, en la columna 0: en mayúsculas, la comunidad; si
# no, la provincia, que puede ocupar dos líneas), municipio (sin el asterisco), boletin_2020 (con
# asterisco), poblacion (2023), responde (con cifras) y las siete cifras. En las comunidades de una
# provincia, la provincia es la cabecera de la comunidad.
leer_vsocial_municipios <- function(paginas) {
  l <- vsocial_lineas(paginas, "Tabla 2.8.", "* Los datos mostrados")
  fin <- which(startsWith(l, "* Los datos mostrados"))[1]
  l <- l[seq_len(fin - 1L)]
  ini <- which(grepl("^[[:upper:]]{4,}", l) & !grepl("[0-9]", l))[1]
  l <- l[ini:length(l)]
  pie <- grepl("^\\s*(OBSERVATORIO|DIRECCI|SECRETAR)", l)
  con_pob <- "^\\s*(\\S.*?\\S)?\\s{2,}([0-9]{1,3}(?:\\.[0-9]{3})+)(?:\\s+(.*))?$"
  datos <- !pie & grepl(con_pob, l, perl = TRUE)
  solo_cifras <- datos & grepl("^\\s+[0-9]", l)
  cabecera <- !pie & !datos & grepl("^\\S", l) & !grepl("[0-9]", l)
  trozo <- !pie & !datos & grepl("^\\s+\\S", l) & !grepl("[0-9]", l)
  filas <- list()
  comunidad <- NA_character_
  provincia <- NA_character_
  ultima_cab <- ""
  for (i in seq_along(l)) {
    if (cabecera[i]) {
      x <- trimws(l[i])
      if (x == toupper(x)) {
        comunidad <- x
        provincia <- x
      } else if (ultima_cab == "provincia" && i > 1L && cabecera[i - 1L]) {
        provincia <- paste(provincia, x)                       # la provincia sigue en la linea de abajo
      } else {
        provincia <- x
      }
      ultima_cab <- if (x == toupper(x)) "comunidad" else "provincia"
      next
    }
    if (!datos[i]) next
    ultima_cab <- ""
    nombre <- sub(con_pob, "\\1", l[i], perl = TRUE)
    if (solo_cifras[i]) {                                        # nombre partido: arriba y abajo
      arriba <- if (i > 1L && trozo[i - 1L]) trimws(l[i - 1L]) else ""
      abajo <- if (i < length(l) && trozo[i + 1L]) trimws(l[i + 1L]) else ""
      nombre <- trimws(paste(arriba, abajo))
    }
    resto <- trimws(sub(con_pob, "\\3", l[i], perl = TRUE))
    celdas <- if (nzchar(resto)) strsplit(resto, "\\s+")[[1]] else character()
    cifras <- if (length(celdas)) vsocial_celdas(celdas) else rep(NA_real_, 7L)
    nombre <- trimws(nombre)
    filas[[length(filas) + 1L]] <- c(list(comunidad = comunidad, provincia = provincia, municipio = sub("\\s*\\*$", "", nombre),
                                          boletin_2020 = grepl("\\*$", nombre), poblacion = vsocial_numero(sub(con_pob, "\\2", l[i], perl = TRUE)),
                                          responde = length(celdas) > 0L, celdas = length(celdas)),
                                     stats::setNames(as.list(cifras), VSOCIAL_COLUMNAS))
  }
  dplyr::bind_rows(lapply(filas, tibble::as_tibble))
}

leer_mivau_vivienda_social <- function(ruta) {
  paginas <- pdftools::pdf_text(ruta)
  list(ccaa = leer_vsocial_ccaa(paginas), municipios = leer_vsocial_municipios(paginas))
}

# Códigos del INE (casar_nombres_mivau(), con inventario/nombres_mivau.csv): las comunidades de la
# tabla 2.2 (una de una provincia, por su provincia) y los municipios de la 2.8 dentro de su
# provincia. Devuelve list(ccaa = nivel, geo_id y las cifras, con España como «TOTAL»;
# municipios = geo_id y lo leído; casados).
codificar_mivau_vivienda_social <- function(leido, territorios, manual) {
  ccaa <- leido$ccaa
  mun <- leido$municipios
  con_cifra <- mun[mun$responde, ]
  casados <- casar_nombres_mivau(unique(c(setdiff(ccaa$nombre, "TOTAL"), con_cifra$provincia)),
                                 dplyr::transmute(con_cifra, provincia_mivau = provincia, municipio_mivau = municipio),
                                 territorios, manual)
  niveles <- niveles_mivau(casados, territorios)
  terr <- niveles |> dplyr::filter(nivel == "territorio", nivel_atlas == "ccaa") |> dplyr::distinct(nombre_mivau, geo_id = codigo)
  c_ccaa <- ccaa |>
    dplyr::left_join(terr, by = c("nombre" = "nombre_mivau")) |>
    dplyr::mutate(nivel = dplyr::if_else(nombre == "TOTAL", "nacional", "ccaa"),
                  geo_id = dplyr::if_else(nombre == "TOTAL", "00", geo_id))
  provincia_de <- niveles |> dplyr::filter(nivel == "territorio", nivel_atlas == "provincia") |>
    dplyr::distinct(nombre_mivau, cod_provincia = codigo)
  municipio_de <- casados |> dplyr::filter(nivel == "municipio", !is.na(codigo)) |>
    dplyr::distinct(provincia, nombre_mivau, geo_id = codigo)
  c_mun <- con_cifra |>
    dplyr::left_join(provincia_de, by = c("provincia" = "nombre_mivau")) |>
    dplyr::left_join(municipio_de, by = c("cod_provincia" = "provincia", "municipio" = "nombre_mivau"))
  list(ccaa = c_ccaa, municipios = c_mun, casados = casados)
}
