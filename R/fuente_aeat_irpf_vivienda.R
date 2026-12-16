# Indicadores 45 a 49 (decisiones del autor, 16-dic-2026): AEAT, «Estadística de viviendas
# declaradas en el IRPF» (`aeat_irpf_vivienda`), bloque I, viviendas por ubicación del inmueble.
#   - Universo: viviendas de uso residencial (Catastro) de las personas físicas que presentan el
#     modelo 100 del IRPF, solo en territorio de régimen común: sin País Vasco ni Navarra. «España»
#     es el territorio de régimen común, como en el indicador 7.
#   - Cuatro usos: vivienda habitual del titular, arrendada como vivienda habitual, arrendada para
#     otros usos (de temporada, turística y otros) y a disposición del titular (vacías, segundas
#     residencias y cedidas). Si una vivienda tiene varios usos en el año, prevalece el de vivienda
#     habitual.
#   - Alquiler medio mensual: ingresos elevados al año, como si la vivienda entera hubiera estado
#     arrendada todo el año, entre 12. Rentabilidad bruta: media, vivienda a vivienda, del ingreso de
#     los días arrendados entre el valor de referencia del Catastro (%). Medias, no medianas.
#   - Ediciones en tablas HTML (jrubik<hash>.html; el hash cambia cada año): 2023 y 2024, las únicas
#     publicadas (16-dic-2026). Metodología de 1-jul-2026.
# Se bajan cinco páginas por edición, desde el mapa de la estadística:
#   - «Valor catastral y uso de las viviendas clasificadas por Comunidad autónoma y provincia» (uso);
#   - «Rentabilidad y precios de alquiler [como vivienda habitual] por Comunidad autónoma y
#     provincia», con «Vivienda habitual» Sí y No (provincia);
#   - «… para municipios de más de 20.000 habitantes», tramo de población «Total», con «Vivienda
#     habitual» Sí y No (municipio).
# En las tablas de alquiler, «Sí» son las arrendadas como vivienda habitual y «No», las arrendadas
# para otros usos; el número de viviendas con valor catastral de «Sí» suma las habituales del
# titular y las arrendadas como habitual, y el de «No», las arrendadas para otros usos y las que
# están a disposición. Las dos páginas suman el total de la tabla de uso (comprobado en las dos
# ediciones, España y provincias; compuerta irpfviv_uso).
# Lector y menús: los de la estadística de mercado de trabajo (R/fuente_aeat_mercado.R).

AEAT_IRPFVIV_URL <- paste0("https://sede.agenciatributaria.gob.es/AEAT/Contenidos_Comunes/La_Agencia_Tributaria/",
                           "Estadisticas/Publicaciones/sites/irpfvivienda/%d/%s")
AEAT_IRPFVIV_DIR <- file.path("datos", "brutos", "aeat_irpf_vivienda")
AEAT_IRPFVIV_ANIOS <- 2023:2024
# Tablas, por el principio de su título en el mapa (cambia algo entre ediciones).
AEAT_IRPFVIV_TABLAS <- c(uso = "^Valor catastral y uso de las viviendas",
                         provincia = "^Rentabilidad y precios de alquiler (como vivienda habitual )?por Comunidad",
                         municipio = "^Rentabilidad y precios de alquiler (como vivienda habitual )?para municipios")

aeat_irpfviv_pagina <- function(anio, pagina, dir = AEAT_IRPFVIV_DIR) {
  destino <- file.path(dir, anio, pagina)
  nueva <- !file.exists(destino)
  ruta <- descargar_con_cache(sprintf(AEAT_IRPFVIV_URL, anio, pagina), destino)
  if (nueva) Sys.sleep(0.3)
  ruta
}

# Las cinco páginas de una edición (rutas, para format = "file"): la de inicio de cada tabla y, en
# las de alquiler, la de «Vivienda habitual: No» con los demás filtros iguales.
aeat_irpfviv_descargar <- function(anio, dir = AEAT_IRPFVIV_DIR) {
  mapa <- xml2::read_html(aeat_irpfviv_pagina(anio, "mapa.html", dir))
  enlaces <- xml2::xml_find_all(mapa, "//a[starts-with(@href, 'jrubik')]")
  textos <- espacios(xml2::xml_text(enlaces))
  rutas <- character(0)
  for (tabla in names(AEAT_IRPFVIV_TABLAS)) {
    i <- grep(AEAT_IRPFVIV_TABLAS[[tabla]], textos)
    if (length(i) != 1) stop("No se encuentra una sola tabla ", tabla, " en el mapa de ", anio, call. = FALSE)
    ruta <- aeat_irpfviv_pagina(anio, xml2::xml_attr(enlaces[i], "href"), dir)
    rutas <- c(rutas, ruta)
    if (tabla == "uso") next
    html <- xml2::read_html(ruta)
    filtros <- aeat_titulo(html)$filtros
    esperados <- c("Vivienda habitual" = "Si", if (tabla == "municipio") c("Tramo de Poblaci\u00f3n" = "Total"))
    if (!identical(filtros[names(esperados)], esperados)) {
      stop("La tabla ", tabla, " de ", anio, " no empieza en ", paste(names(esperados), esperados, sep = ": ", collapse = ", "),
           call. = FALSE)
    }
    m <- aeat_menus(html)
    no <- m$pagina[m$dimension == "Vivienda habitual" & m$valor == "No"]
    if (length(no) != 1) stop("Sin enlace a \u00abVivienda habitual: No\u00bb en la tabla ", tabla, " de ", anio, call. = FALSE)
    rutas <- c(rutas, aeat_irpfviv_pagina(anio, no, dir))
  }
  rutas
}

# Medida de cada columna de las tablas (NA: columna que no se usa).
aeat_irpfviv_medida <- function(columna) {
  dplyr::case_when(
    grepl("Viviendas con valor catastral \u00b7 N\u00famero$", columna) ~ "total",
    grepl("Vivienda habitual \u00b7 N\u00famero$", columna) ~ "habitual",
    grepl("Vivienda habitual \u00b7 %$", columna) ~ "p_habitual",
    grepl("Arrendadas \u00b7 N\u00famero$", columna) ~ "arrendadas",
    grepl("Arrendadas \u00b7 %$", columna) ~ "p_arrendadas",
    grepl("A disposici\u00f3n \u00b7 N\u00famero$", columna) ~ "disposicion",
    grepl("A disposici\u00f3n \u00b7 %$", columna) ~ "p_disposicion",
    grepl("^N\u00famero de viviendas con valor catastral$", columna) ~ "total",
    grepl("N\u00famero viviendas arrendadas$", columna) ~ "arrendadas",
    grepl("Alquiler medio mensual$", columna) ~ "alquiler",
    grepl("Alquiler m2 mensual$", columna) ~ "alquiler_m2",
    grepl("m2 medios$", columna) ~ "m2",
    grepl("D\u00edas alquiler medios$", columna) ~ "dias",
    grepl("Valor referencia medio$", columna) ~ "valor_referencia",
    grepl("Rentabilidad bruta %$", columna) ~ "rentabilidad",
    grepl("^N\u00famero de viviendas a disposici\u00f3n$", columna) ~ "disposicion",
    TRUE ~ NA_character_
  )
}

# Lectura en largo: anio, tabla (uso, provincia, municipio), habitual («si», «no»; NA en la de uso),
# fila, nivel_fila, medida y valor. El año sale de la carpeta (dir/<año>/<página>).
aeat_irpfviv_leer <- function(rutas) {
  rutas <- rutas[basename(rutas) != "mapa.html"]
  dplyr::bind_rows(lapply(rutas, function(ruta) {
    html <- xml2::read_html(ruta)
    meta <- aeat_titulo(html)
    tipo <- names(AEAT_IRPFVIV_TABLAS)[vapply(AEAT_IRPFVIV_TABLAS, grepl, logical(1), x = meta$tabla)]
    if (length(tipo) != 1) stop("Tabla de la AEAT no esperada en ", ruta, ": ", meta$tabla, call. = FALSE)
    vh <- if (tipo == "uso") NA_character_ else tolower(unname(meta$filtros["Vivienda habitual"]))
    leer_aeat_mercado(ruta) |>
      dplyr::mutate(medida = aeat_irpfviv_medida(columna)) |>
      dplyr::filter(!is.na(medida)) |>
      dplyr::transmute(anio = as.integer(basename(dirname(ruta))), tabla = .env$tipo, habitual = .env$vh,
                       fila, nivel_fila, medida, valor)
  }))
}

# Códigos del INE: municipios por el código de su etiqueta («Adra-04003»; las filas de comunidad,
# provincia y total de esa tabla, que suman solo los municipios de más de 20.000 habitantes, no
# entran); en las de uso y provincia, nacional «00» (la fila «Total»), provincia por su nombre en
# inventario/provincias_aeat.csv (sangría 3; si no casa, por lo que va antes de la barra: las tablas
# de alquiler dicen «Alicante/Alacant» y «Valencia/València») y comunidad por su nombre en
# geo/ccaa.csv (las demás).
# En la de uso, las comunidades de una provincia (Asturias, Baleares, Cantabria, Madrid, Murcia, La
# Rioja) solo tienen fila de comunidad: es también la de su provincia (PROVINCIA_UNICA). Un nombre
# sin código detiene el proceso. Devuelve anio, tabla, habitual, nivel, geo_id, medida y valor.
aeat_irpfviv_codificar <- function(leidas, provincias_aeat, ccaa) {
  claves_ccaa <- stats::setNames(ccaa$codigo, clave_comunidad(ccaa$nombre_ine))
  claves_prov <- c(stats::setNames(provincias_aeat$provincia, clave_provincia_aeat(provincias_aeat$nombre_ine)),
                   stats::setNames(provincias_aeat$provincia[!is.na(provincias_aeat$nombre_aeat)],
                                   clave_provincia_aeat(stats::na.omit(provincias_aeat$nombre_aeat))))
  claves_prov <- claves_prov[!duplicated(names(claves_prov))]
  provincia_de <- function(x) {
    k <- unname(claves_prov[clave_provincia_aeat(x)])
    falta <- is.na(k)
    k[falta] <- unname(claves_prov[clave_provincia_aeat(sub("/.*$", "", x[falta]))])
    k
  }
  mun <- leidas |>
    dplyr::filter(tabla == "municipio", grepl("-[0-9]{5}$", fila)) |>
    dplyr::mutate(nivel = "municipio", geo_id = sub("^.*-", "", fila))
  resto <- leidas |>
    dplyr::filter(tabla != "municipio") |>
    dplyr::mutate(nivel = dplyr::case_when(fila == "Total" ~ "nacional", nivel_fila %in% 3L ~ "provincia", TRUE ~ "ccaa"),
                  geo_id = dplyr::case_when(nivel == "nacional" ~ "00",
                                            nivel == "provincia" ~ provincia_de(fila),
                                            TRUE ~ unname(claves_ccaa[clave_comunidad(fila)])))
  sin <- unique(resto$fila[is.na(resto$geo_id)])
  if (length(sin) > 0) stop("Territorios de la AEAT sin c\u00f3digo: ", paste(sin, collapse = ", "), call. = FALSE)
  provincias <- dplyr::distinct(dplyr::filter(resto, nivel == "provincia"), anio, tabla, habitual, geo_id)
  unicas <- resto |>
    dplyr::filter(nivel == "ccaa", geo_id %in% names(PROVINCIA_UNICA)) |>
    dplyr::mutate(nivel = "provincia", geo_id = unname(PROVINCIA_UNICA[geo_id])) |>
    dplyr::anti_join(provincias, by = c("anio", "tabla", "habitual", "geo_id"))
  dplyr::bind_rows(mun, resto, unicas) |>
    dplyr::select(anio, tabla, habitual, nivel, geo_id, medida, valor) |>
    dplyr::arrange(anio, tabla, habitual, nivel, geo_id, medida)
}

# Una fila por año y territorio, en ancho: de la tabla de uso, <medida>_uso (solo provincia, comunidad
# y España); de las de alquiler, <medida>_si y <medida>_no. Una medida repetida detiene el proceso.
aeat_irpfviv_ancho <- function(codificadas) {
  d <- codificadas |>
    dplyr::mutate(columna = paste0(medida, "_", dplyr::if_else(tabla == "uso", "uso", habitual)))
  rep <- dplyr::count(d, anio, nivel, geo_id, columna) |> dplyr::filter(n > 1)
  if (nrow(rep) > 0) {
    stop("Cifras repetidas en la AEAT: ", paste(utils::head(paste(rep$anio, rep$geo_id, rep$columna), 5), collapse = ", "), call. = FALSE)
  }
  d |>
    dplyr::select(anio, nivel, geo_id, columna, valor) |>
    tidyr::pivot_wider(names_from = columna, values_from = valor) |>
    dplyr::arrange(anio, nivel, geo_id)
}
