# Fuente ine_vut: Medición del número de viviendas turísticas en España y su capacidad (INE,
# estadística experimental). Tabla 5, distritos y secciones: un xlsx por periodo, solo para
# descarga. Hoja de secciones: código de 10 dígitos, viviendas turísticas, plazas, plazas por
# vivienda y porcentaje de viviendas turísticas sobre el total de viviendas. El INE publica las
# viviendas turísticas de todas las secciones y protege el porcentaje de algunas («Dato protegido
# por secreto estadístico»): las que tienen en secreto sus viviendas en el Censo 2021.
# Periodos semestrales con mes de referencia: febrero y agosto hasta agosto de 2024; mayo y
# noviembre desde noviembre de 2024 (inventario/rupturas.csv, vut_calendario_2024).
#
# Seccionado y denominador de cada periodo (comprobado el 8-nov-2026 con los códigos de cada
# fichero frente a los seccionados de 2016–2025; inventario/rupturas.csv, vut_seccionado_2024):
#   - agosto de 2020 a febrero de 2023: las 35.960 secciones del Censo 2011 y, como denominador,
#     sus viviendas (nota 4 de los ficheros). No hay tabla de paso de 2011 a 2021: fuera.
#   - agosto de 2023: 37.063 códigos, mezcla de las secciones de 2011 y de seccionados
#     posteriores (6.097 viviendas turísticas en códigos que no son de 2024): fuera.
#   - febrero de 2024 en adelante: el seccionado de 2024 (febrero de 2024 trae además 258 códigos
#     antiguos, todos sin viviendas turísticas) y, como denominador, las viviendas del Censo 2021
#     (t18_1): en las secciones que no cambian, el porcentaje del INE es exactamente
#     100 * viviendas turísticas / t18_1.
# El indicador 19 en el seccionado de 2021 (reproyectar_ine_vut): las viviendas turísticas pasan
# por la tabla de paso combinada 2024 -> 2021 y se dividen por las viviendas del Censo 2021 de la
# sección de destino, el mismo denominador que usa el INE; donde la sección de 2021 recibe una
# sola sección de 2024 entera, se copia el porcentaje publicado.
# Compuerta: tabla 39364 de jaxiT3 (viviendas turísticas por provincia). Las cifras de España, de
# las comunidades y de las provincias de la tabla larga son los porcentajes publicados en la tabla
# 39365 (territorios_ine_vut).

PERIODOS_VUT <- c("AGO2020", "FEB2021", "AGO2021", "FEB2022", "AGO2022", "FEB2023", "AGO2023",
                  "FEB2024", "AGO2024", "NOV2024", "MAY2025", "NOV2025", "MAY2026")
# Periodos en el seccionado de 2024, los que entran en el indicador
PERIODOS_VUT_2024 <- c("FEB2024", "AGO2024", "NOV2024", "MAY2025", "NOV2025", "MAY2026")
MESES_VUT <- c(FEB = "M02", MAY = "M05", AGO = "M08", NOV = "M11")
TABLAS_VUT_PROVINCIAS <- c(viviendas = "39364", porcentaje = "39365")
# Ruptura vut_denominador_2024 (inventario/rupturas.csv): desde este periodo, el porcentaje de España,
# las comunidades y las provincias divide por las viviendas del Censo 2021 del territorio, con las de
# las secciones en secreto (tabla 59521); antes, por las de sus secciones con dato.
DENOMINADOR_TABLA_VUT_DESDE <- "2024M11"

url_ine_vut_tabla5 <- function(periodo) {
  sprintf("https://www.ine.es/experimental/viv_turistica/exp_viv_turistica_tabla5_%s.xlsx", periodo)
}

descargar_ine_vut <- function(periodo, dir = file.path("datos", "brutos", "ine_vut"), forzar = FALSE) {
  descargar_con_cache(url_ine_vut_tabla5(periodo),
                      file.path(dir, sprintf("exp_viv_turistica_tabla5_%s.xlsx", periodo)), forzar)
}

# Tablas provinciales de jaxiT3 (CSV separado por «;», coma decimal).
descargar_ine_vut_provincias <- function(id, dir = file.path("datos", "brutos", "ine_vut"), forzar = FALSE) {
  descargar_con_cache(sprintf("https://www.ine.es/jaxiT3/files/t/es/csv_bdsc/%s.csv?nocab=1", id),
                      file.path(dir, sprintf("%s.csv", id)), forzar)
}

# «AGO2020» -> año 2020 y mes «M08»; «2024M11» (jaxiT3) -> 2024 y «M11».
periodo_vut <- function(periodo) {
  jaxi <- grepl("^[0-9]{4}M[0-9]{2}$", periodo)
  tibble::tibble(
    anio = as.integer(ifelse(jaxi, substr(periodo, 1, 4), substr(periodo, 4, 7))),
    mes  = ifelse(jaxi, substr(periodo, 5, 7), unname(MESES_VUT[substr(periodo, 1, 3)]))
  )
}

# Número en texto, con punto decimal y sin separador de miles (lo que da readxl en texto).
numero_vut <- function(x) suppressWarnings(as.numeric(sub(",", ".", trimws(x), fixed = TRUE)))

# Hoja de secciones de la tabla 5 de un periodo. Devuelve una fila por sección: periodo, año,
# mes, viviendas turísticas y porcentaje sobre el total de viviendas (NA si la celda no es un
# número: secreto estadístico).
leer_ine_vut <- function(ruta, periodo, ambito = "") {
  hojas <- readxl::excel_sheets(ruta)
  hoja <- hojas[grepl("secci", hojas, ignore.case = TRUE)][1]
  if (is.na(hoja)) stop("La tabla 5 de ", periodo, " no tiene hoja de secciones: ", paste(hojas, collapse = ", "),
                        call. = FALSE)
  bruto <- readxl::read_excel(ruta, sheet = hoja, col_names = FALSE, col_types = "text", .name_repair = "minimal")
  secciones_vut(bruto, periodo, ambito)
}

# La hoja de secciones ya leída como texto, sin nombres de columna (separada para probarla sin
# xlsx). Busca la fila de cabecera (código «CODIGO» o «cusec» y alguna columna de plazas) y las
# columnas por su nombre.
secciones_vut <- function(bruto, periodo, ambito = "") {
  es_cabecera <- apply(bruto, 1, function(f) any(grepl("^(codigo|cusec)$", trimws(f), ignore.case = TRUE)) &&
                         any(grepl("plaza", f, ignore.case = TRUE)))
  fila <- which(es_cabecera)[1]
  if (is.na(fila)) stop("No se encuentra la cabecera en la hoja de secciones de ", periodo, call. = FALSE)
  cabecera <- tolower(trimws(as.character(unlist(bruto[fila, ]))))
  cabecera[is.na(cabecera)] <- ""
  columna <- function(patron, excluir = "^$") {
    i <- which(grepl(patron, cabecera) & !grepl(excluir, cabecera))
    if (length(i) != 1) stop("Columna ambigua o ausente (", patron, ") en ", periodo, ": ",
                             paste(cabecera, collapse = " | "), call. = FALSE)
    i
  }
  i_codigo <- columna("^(codigo|cusec)$")
  i_viviendas <- columna("^vivienda", "plaza|porcentaje")
  i_porcentaje <- columna("^porcentaje")
  datos <- bruto[-seq_len(fila), c(i_codigo, i_viviendas, i_porcentaje)]
  names(datos) <- c("seccion", "viviendas", "porcentaje")
  p <- periodo_vut(periodo)
  datos |>
    mutate(seccion = trimws(seccion)) |>
    filter(grepl("^[0-9]{10}$", seccion), startsWith(seccion, ambito)) |>
    transmute(periodo = periodo, anio = p$anio, mes = p$mes, seccion,
              viviendas = numero_vut(viviendas), porcentaje = numero_vut(porcentaje))
}

# Tablas 39364 y 39365: una fila por territorio (nacional, ccaa o provincia) y periodo, con las
# viviendas turísticas y el porcentaje publicados. Códigos del INE (los de geo/); `ccaa`: la
# comunidad de cada provincia y el propio código en las comunidades. Ceuta y Melilla vienen en los
# dos niveles con la misma cifra (comunidades 18 y 19, provincias 51 y 52).
leer_ine_vut_provincias <- function(ruta_viviendas, ruta_porcentaje) {
  leer <- function(ruta) {
    d <- readr::read_delim(ruta, delim = ";", col_types = readr::cols(.default = readr::col_character()),
                           locale = readr::locale(encoding = "UTF-8"), progress = FALSE)
    n <- ncol(d)
    names(d)[c(1:3, n - 1, n)] <- c("nacional", "comunidad", "provincia", "periodo_ine", "valor")
    if (n == 6) names(d)[4] <- "medida" else d$medida <- "porcentaje"
    d |>
      filter(!is.na(comunidad) | is.na(provincia)) |>
      mutate(nivel = case_when(is.na(comunidad) ~ "nacional", is.na(provincia) ~ "ccaa", TRUE ~ "provincia"),
             codigo = case_when(nivel == "nacional" ~ "00", nivel == "ccaa" ~ substr(comunidad, 1, 2),
                                TRUE ~ substr(provincia, 1, 2)),
             ccaa = substr(comunidad, 1, 2),
             territorio = coalesce(provincia, comunidad, nacional),
             valor = suppressWarnings(as.numeric(sub(",", ".", gsub(".", "", valor, fixed = TRUE), fixed = TRUE)))) |>
      select(nivel, codigo, ccaa, territorio, periodo_ine, medida, valor)
  }
  viviendas <- leer(ruta_viviendas) |>
    filter(grepl("^viviendas tur", medida, ignore.case = TRUE)) |>
    select(nivel, codigo, ccaa, territorio, periodo_ine, viviendas = valor)
  porcentaje <- leer(ruta_porcentaje) |>
    select(nivel, codigo, ccaa_p = ccaa, territorio_p = territorio, periodo_ine, porcentaje = valor)
  t <- full_join(viviendas, porcentaje, by = c("nivel", "codigo", "periodo_ine")) |>
    mutate(ccaa = coalesce(ccaa, ccaa_p), territorio = coalesce(territorio, territorio_p)) |>
    select(nivel, codigo, ccaa, territorio, periodo_ine, viviendas, porcentaje)
  bind_cols(t, periodo_vut(t$periodo_ine))
}

# Secciones de 2024 que caen enteras y solas en una sección de 2021 (la sección de destino no
# recibe nada más): ahí el porcentaje del INE vale tal cual en el seccionado de 2021.
secciones_1a1_vut <- function(paso, umbral = 0.99) {
  geo_estado_paso(paso, umbral) |>
    filter(n_origenes == 1, enteros) |>
    transmute(seccion, origen = origen_dominante)
}

# Indicador 19 en el seccionado de 2021, una fila por sección del Censo y periodo de `periodos`:
#   viviendas: viviendas turísticas reproyectadas (geo_reproyectar_recuento);
#   valor: el porcentaje del INE si la sección recibe una sola sección de 2024 entera; si no,
#     100 * viviendas / viviendas del Censo 2021 (t18_1) de la sección;
#   estado: dato (sección 1:1 o suma de secciones enteras), estimado (alguna sección repartida),
#     secreto (porcentaje protegido por el INE o viviendas del Censo en secreto) o ausente (la
#     sección no recibe nada de la tabla de paso).
# `paso`: tabla de paso combinada del seccionado de 2024 al de 2021; `censo`: leer_ine_censo2021().
reproyectar_ine_vut <- function(vut, paso, censo, periodos = PERIODOS_VUT_2024) {
  unoauno <- secciones_1a1_vut(paso)
  por_periodo <- lapply(periodos, function(p) {
    v <- filter(vut, periodo == p, seccion %in% paso$origen)
    r <- geo_reproyectar_recuento(select(v, seccion, valor = viviendas), paso)
    copia <- unoauno |>
      left_join(select(v, origen = seccion, porcentaje_ine = porcentaje), by = "origen") |>
      select(seccion, porcentaje_ine)
    censo |>
      select(seccion, viviendas_censo = viviendas) |>
      left_join(rename(r, viviendas = valor, estado_paso = estado), by = "seccion") |>
      left_join(copia, by = "seccion") |>
      mutate(
        unoauno = seccion %in% unoauno$seccion,
        valor = if_else(unoauno, porcentaje_ine, 100 * viviendas / viviendas_censo),
        estado = case_when(is.na(viviendas) ~ "ausente",
                           is.na(valor) ~ "secreto",
                           TRUE ~ estado_paso),
        valor = if_else(estado %in% c("dato", "estimado"), valor, NA_real_),
        periodo = p
      ) |>
      bind_cols(periodo_vut(p)) |>
      select(periodo, anio, mes, seccion, viviendas, viviendas_censo, unoauno, valor, estado)
  })
  bind_rows(por_periodo)
}

# Indicador 19 en formato largo. `anio`: año del mes de referencia; `corte` «mes» y `grupo` el
# mes («M02», «M05», «M08», «M11»; inventario/vocabulario.csv).
armonizar_ine_vut <- function(vut_2021, version) {
  vut_2021 |>
    transmute(geo_id = seccion, nivel = "sc", anio, indicador = "viviendas_turisticas",
              corte = "mes", grupo = mes, valor, estado,
              fuente = "ine_vut", geo_ref = "2021", version = version) |>
    select(all_of(COLUMNAS_TABLA_LARGA))
}

# Indicador 19 de España, de las comunidades y de las provincias: el porcentaje publicado en la
# tabla 39365, con dos decimales, en los mismos periodos que las secciones (`periodos`) y con el mes
# en `corte` y `grupo`; un periodo que la tabla no trae sale «ausente». Los periodos anteriores a
# febrero de 2024 no entran, como en las secciones; hasta febrero de 2023, además, el denominador
# del INE eran las viviendas del Censo 2011 (rupturas.csv, vut_seccionado_2024). Sin seccionado de
# referencia (geo_ref NA). España sale siempre, aunque la tabla no la traiga.
# `provincias`: leer_ine_vut_provincias().
territorios_ine_vut <- function(provincias, version, periodos = PERIODOS_VUT_2024,
                                niveles = c("nacional", "ccaa", "provincia")) {
  territorios <- provincias |>
    filter(nivel %in% niveles) |>
    distinct(nivel, codigo)
  if ("nacional" %in% niveles) territorios <- distinct(bind_rows(tibble::tibble(nivel = "nacional", codigo = "00"), territorios))
  tidyr::expand_grid(territorios, periodo_vut(periodos)) |>
    left_join(select(provincias, nivel, codigo, anio, mes, porcentaje), by = c("nivel", "codigo", "anio", "mes")) |>
    transmute(geo_id = codigo, nivel, anio, indicador = "viviendas_turisticas",
              corte = "mes", grupo = mes, valor = porcentaje,
              estado = if_else(is.na(porcentaje), "ausente", "dato"),
              fuente = "ine_vut", geo_ref = NA_character_, version = version) |>
    select(all_of(COLUMNAS_TABLA_LARGA))
}

# Solo las filas de España.
nacional_ine_vut <- function(provincias, version, periodos = PERIODOS_VUT_2024) {
  territorios_ine_vut(provincias, version, periodos, niveles = "nacional")
}

# --- Municipios (29-nov-2026) ----------------------------------------------------------------
# Tablas municipales de jaxiT3: 39363 (viviendas turísticas, plazas y plazas por vivienda) y 39366
# (porcentaje sobre el total de viviendas), con España, comunidades, provincias y municipios en los
# 13 periodos. Lista de municipios fija: los 8.131 del Censo 2021 más cuatro códigos fusionados antes
# (15026, 15063, 36011 y 36012), con cifra solo hasta agosto de 2023. Hasta agosto de 2023 el INE da
# los municipios con su territorio de 2011 (el denominador es el Censo 2011): los creados después
# vienen vacíos y los municipios de los que se segregaron traen también su parte. Desde febrero de
# 2024, la cifra de cada municipio es la suma de sus secciones (comprobado el 29-nov-2026 en los
# 8.131: compuerta vut_municipios_secciones).
TABLAS_VUT_MUNICIPIOS <- c(viviendas = "39363", porcentaje = "39366")
# Periodos del indicador 19 con nivel de municipio: los mismos que las secciones (agosto de 2023
# no entra: su tabla 5 mezcla seccionados).
PERIODOS_VUT_MUNICIPIOS <- c("AGO2020", "FEB2021", "AGO2021", "FEB2022", "AGO2022", "FEB2023", PERIODOS_VUT_2024)

# Tablas 39363 y 39366: una fila por territorio (nacional, ccaa, provincia o municipio) y periodo,
# con las viviendas turísticas y el porcentaje publicados (NA si la celda no trae un número) y el
# `estado` del porcentaje por su marca, como en el ADRH (estado_marca_adrh(): «.» secreto; «..» y
# vacío, ausente). Códigos del INE: «00», dos dígitos para comunidades y provincias, cinco para
# municipios. La 39366 trae «..» de agosto de 2023 a agosto de 2024 en los municipios con alguna
# sección en secreto en el Censo 2021 (unos 1.360; su API los da sin la marca de secreto), y vacío en
# los municipios que no existen en el periodo.
leer_ine_vut_municipios <- function(ruta_viviendas, ruta_porcentaje) {
  leer <- function(ruta) {
    d <- readr::read_delim(ruta, delim = ";", col_types = readr::cols(.default = readr::col_character()),
                           locale = readr::locale(encoding = "UTF-8"), progress = FALSE)
    n <- ncol(d)
    if (!n %in% c(6, 7)) stop("La tabla ", basename(ruta), " no tiene la forma de 39363 o 39366: ",
                              paste(names(d), collapse = " | "), call. = FALSE)
    names(d)[c(1:4, n - 1, n)] <- c("nacional", "comunidad", "provincia", "municipio", "periodo_ine", "valor")
    if (n == 7) names(d)[5] <- "medida" else d$medida <- "porcentaje"
    d |>
      filter(!is.na(comunidad) | is.na(provincia)) |>
      mutate(nivel = case_when(is.na(comunidad) ~ "nacional", is.na(provincia) ~ "ccaa",
                               is.na(municipio) ~ "provincia", TRUE ~ "municipio"),
             codigo = case_when(nivel == "nacional" ~ "00", nivel == "ccaa" ~ substr(comunidad, 1, 2),
                                nivel == "provincia" ~ substr(provincia, 1, 2), TRUE ~ substr(municipio, 1, 5)),
             estado = estado_marca_adrh(valor),
             valor = if_else(estado == "dato", suppressWarnings(as.numeric(
               sub(",", ".", gsub(".", "", valor, fixed = TRUE), fixed = TRUE))), NA_real_)) |>
      select(nivel, codigo, periodo_ine, medida, valor, estado)
  }
  viviendas <- leer(ruta_viviendas)
  porcentaje <- leer(ruta_porcentaje)
  mal <- c(viviendas$codigo[viviendas$nivel == "municipio"], porcentaje$codigo[porcentaje$nivel == "municipio"])
  mal <- unique(mal[!grepl("^[0-9]{5}$", mal)])
  if (length(mal)) stop("Municipios sin c\u00f3digo de cinco d\u00edgitos en las tablas 39363 y 39366: ",
                        paste(utils::head(mal, 5), collapse = ", "), call. = FALSE)
  viviendas <- viviendas |>
    filter(grepl("^viviendas tur", medida, ignore.case = TRUE)) |>
    select(nivel, codigo, periodo_ine, viviendas = valor)
  t <- full_join(viviendas, select(porcentaje, nivel, codigo, periodo_ine, porcentaje = valor, estado),
                 by = c("nivel", "codigo", "periodo_ine"))
  bind_cols(t, periodo_vut(t$periodo_ine))
}

# Indicador 19 de los municipios del Censo 2021 (`municipios_2021`, sus códigos): el porcentaje
# publicado en la tabla 39366, con dos decimales, en `periodos` y con el mes en `corte` y `grupo`.
# Estado, el de la marca de la celda (sin fila, «ausente»). Hasta febrero de 2023 (los periodos de
# PERIODOS_VUT_2011) el INE da los municipios con su término de 2011: en los que cambiaron entre 2011 y
# 2021 (`grupos`, geo_grupos_municipio() del seccionado de 2011 y el de 2021: segregaciones, fusiones
# y cambios de límites, con sus municipios de origen) la cifra es la de ese término. Decisión del autor
# (29-nov-2026): llevan la cifra del INE, con geo_ref «2011» (GEO_REF_VUT_TERMINO_2011), que la web
# muestra como nota (geo_ref_web()); los que la tabla no trae en esos periodos (los creados después),
# «ausente». Antes iban todos «ausente». Los códigos que no son del Censo 2021 no entran.
# `municipios`: leer_ine_vut_municipios().
GEO_REF_VUT_TERMINO_2011 <- "2011"
municipios_ine_vut <- function(municipios, municipios_2021, grupos, version, periodos = PERIODOS_VUT_MUNICIPIOS) {
  cambiados <- unique(grupos$municipio)
  p11 <- periodo_vut(intersect(periodos, PERIODOS_VUT_2011))
  tidyr::expand_grid(codigo = unique(municipios_2021), periodo_vut(periodos)) |>
    left_join(select(filter(municipios, nivel == "municipio"), codigo, anio, mes, porcentaje, estado),
              by = c("codigo", "anio", "mes")) |>
    mutate(estado = if_else(is.na(estado), "ausente", estado),
           termino_2011 = paste0(anio, mes) %in% paste0(p11$anio, p11$mes) & codigo %in% cambiados & estado == "dato") |>
    transmute(geo_id = codigo, nivel = "municipio", anio, indicador = "viviendas_turisticas",
              corte = "mes", grupo = mes, valor = if_else(estado == "dato", porcentaje, NA_real_), estado,
              fuente = "ine_vut", geo_ref = if_else(termino_2011, GEO_REF_VUT_TERMINO_2011, "2021"),
              version = version) |>
    select(all_of(COLUMNAS_TABLA_LARGA))
}

# Compuerta vut_municipios_termino_2011 (bloqueo), sobre las filas de municipios_ine_vut(): hasta
# febrero de 2023, (1) los municipios cuyo término cambió desde 2011 (`grupos`) con cifra en la tabla
# 39366 la llevan tal cual, como «dato» y con geo_ref «2011»; (2) los que la tabla no trae siguen sin
# valor y sin esa marca; (3) ninguna otra fila lleva geo_ref «2011». `municipios`: leer_ine_vut_municipios().
comprobar_vut_termino_2011 <- function(larga, municipios, grupos, periodos = PERIODOS_VUT_MUNICIPIOS) {
  p11 <- periodo_vut(intersect(periodos, PERIODOS_VUT_2011))
  fuente <- municipios |>
    filter(nivel == "municipio") |>
    select(geo_id = codigo, anio, grupo = mes, porcentaje, estado_fuente = estado)
  l <- larga |>
    filter(nivel == "municipio", indicador == "viviendas_turisticas") |>
    left_join(fuente, by = c("geo_id", "anio", "grupo")) |>
    mutate(en_2011 = paste0(anio, grupo) %in% paste0(p11$anio, p11$mes), cambiado = geo_id %in% unique(grupos$municipio),
           marca = geo_ref %in% GEO_REF_VUT_TERMINO_2011)
  con <- filter(l, en_2011, cambiado, estado_fuente %in% "dato")
  sin <- filter(l, en_2011, cambiado, !estado_fuente %in% "dato")
  tibble::tibble(
    id = "vut_municipios_termino_2011", anio = NA_integer_,
    detalle = c("termino cambiado con cifra en la tabla 39366: sin ella, con otro estado o sin geo_ref 2011",
                "termino cambiado sin cifra en la tabla 39366: con valor o con geo_ref 2011",
                "geo_ref 2011 fuera de esos municipios y periodos"),
    calculado = as.numeric(c(
      sum(con$estado != "dato" | is.na(con$valor) | abs(con$valor - con$porcentaje) > 1e-9 | !con$marca),
      sum(!is.na(sin$valor) | sin$marca),
      sum(l$marca & !(l$en_2011 & l$cambiado)))),
    referencia = 0
  )
}

# Compuerta de los municipios (inventario/referencias_validacion.csv):
#   vut_municipios_provincias: porcentaje de España, de cada comunidad y de cada provincia de la
#     tabla 39366 (fila «Total» de los municipios) frente a la 39365, el que va a la tabla larga, en
#     los periodos de las dos tablas (puntos; un territorio que falta en una de las dos no pasa).
#   vut_municipios_viviendas: viviendas turísticas de los municipios de la 39363 sumadas por provincia
#     frente a la 39364, en los periodos de las dos tablas (desviación en %).
#   vut_municipios_secciones: en cada periodo de `periodos`, municipios con cifra en la 39363 que no
#     son la suma de las viviendas turísticas de las secciones de la tabla 5 con su código (`vut`).
#     Solo las provincias que trae `vut` (con PROVINCIA, una).
#   vut_municipios_denominador: en los periodos desde febrero de 2024, municipios con las viviendas
#     del Censo 2021 publicadas en todas sus secciones: mediana de la diferencia entre el porcentaje
#     de la 39366 y 100 * viviendas turísticas de la 39363 / viviendas del Censo 2021 (t18_1 sumado),
#     por periodo (puntos; el porcentaje va con dos decimales).
#   vut_municipios_denominador_detalle (alerta): los mismos municipios, uno a uno; solo salen los
#     que se apartan más de media unidad del último decimal (desde noviembre de 2024, seis o siete
#     por periodo, casi todos de Almería y Huelva, hasta 0,043 puntos: el INE revisó sus viviendas,
#     como en las secciones de vut_denominador_detalle).
comprobar_ine_vut_municipios <- function(municipios, provincias, vut, censo, periodos = PERIODOS_VUT_MUNICIPIOS) {
  comunes <- intersect(unique(paste0(municipios$anio, municipios$mes)), unique(paste0(provincias$anio, provincias$mes)))
  en_comunes <- function(d) filter(d, paste0(anio, mes) %in% comunes)
  territorios <- full_join(
    en_comunes(select(filter(municipios, nivel != "municipio"), nivel, codigo, anio, mes, porcentaje)),
    en_comunes(select(provincias, nivel, codigo, territorio, anio, mes, referencia = porcentaje)),
    by = c("nivel", "codigo", "anio", "mes")) |>
    transmute(id = "vut_municipios_provincias", anio,
              detalle = paste(mes, coalesce(territorio, paste(nivel, codigo))),
              calculado = porcentaje, referencia = coalesce(referencia, -1))
  viviendas <- en_comunes(filter(municipios, nivel == "municipio")) |>
    group_by(anio, mes, codigo = substr(codigo, 1, 2)) |>
    summarise(suma = sum(viviendas, na.rm = TRUE), .groups = "drop") |>
    full_join(en_comunes(select(filter(provincias, nivel == "provincia"), codigo, territorio, anio, mes, viviendas)),
              by = c("anio", "mes", "codigo")) |>
    transmute(id = "vut_municipios_viviendas", anio, detalle = paste(mes, coalesce(territorio, codigo)),
              calculado = 100 * (suma - viviendas) / viviendas, referencia = 0)
  p <- periodo_vut(periodos)
  en_periodos <- function(d) semi_join(d, p, by = c("anio", "mes"))
  secciones <- en_periodos(vut) |>
    group_by(anio, mes, codigo = substr(seccion, 1, 5)) |>
    summarise(suma = sum(viviendas, na.rm = TRUE), .groups = "drop")
  provincias_vut <- unique(substr(vut$seccion, 1, 2))
  mun <- en_periodos(filter(municipios, nivel == "municipio", !is.na(viviendas), substr(codigo, 1, 2) %in% provincias_vut))
  descuadres <- mun |>
    left_join(secciones, by = c("anio", "mes", "codigo")) |>
    mutate(descuadre = abs(viviendas - coalesce(suma, 0)) > 0.5)
  secc <- p |>
    left_join(group_by(descuadres, anio, mes) |> summarise(calculado = sum(descuadre), .groups = "drop"),
              by = c("anio", "mes")) |>
    transmute(id = "vut_municipios_secciones", anio, detalle = mes, calculado, referencia = 0)
  censo_mun <- censo |>
    group_by(codigo = substr(seccion, 1, 5)) |>
    summarise(viviendas_censo = if (anyNA(viviendas)) NA_real_ else sum(viviendas), .groups = "drop") |>
    filter(!is.na(viviendas_censo), viviendas_censo > 0)
  denominador <- municipios |>
    filter(nivel == "municipio", !is.na(porcentaje), !is.na(viviendas)) |>
    semi_join(periodo_vut(intersect(periodos, PERIODOS_VUT_2024)), by = c("anio", "mes")) |>
    inner_join(censo_mun, by = "codigo") |>
    mutate(diferencia = abs(porcentaje - 100 * viviendas / viviendas_censo))
  bind_rows(
    territorios, viviendas, secc,
    denominador |> group_by(anio, mes) |>
      summarise(calculado = stats::median(diferencia), .groups = "drop") |>
      transmute(id = "vut_municipios_denominador", anio, detalle = mes, calculado, referencia = 0),
    denominador |> filter(diferencia > 0.005 + 1e-9) |>
      transmute(id = "vut_municipios_denominador_detalle", anio, detalle = paste(mes, codigo),
                calculado = diferencia, referencia = 0)
  )
}

# Compuerta (inventario/referencias_validacion.csv):
#   vut_viviendas_provincia: viviendas turísticas de las secciones sumadas por provincia y
#     España frente a la tabla 39364, todos los periodos (desviación en %).
#   vut_seccionado: en cada periodo de PERIODOS_VUT_2024, secciones del seccionado de 2024 que
#     faltan en el fichero más secciones con viviendas turísticas fuera de ese seccionado.
#   vut_paso_2021: viviendas turísticas reproyectadas al seccionado de 2021, sumadas por
#     provincia y España, frente a la tabla 39364 (desviación en %).
#   vut_denominador: en las secciones 1:1 con el mismo código en 2024 y 2021 y viviendas del Censo
#     publicadas, mediana de |porcentaje del INE - 100 * viviendas turísticas / t18_1| (puntos).
#   vut_denominador_detalle (alerta): las mismas secciones, una a una (solo salen las que se
#     apartan más de 0,001 puntos).
#   vut_nacional_viviendas: viviendas turísticas de las provincias de la tabla 39364 sumadas
#     frente a las de España de la misma tabla, todos los periodos (desviación en %).
#   vut_nacional_porcentaje: en cada periodo de `periodos`, media ponderada de los porcentajes
#     provinciales de la tabla 39365 con las viviendas del Censo 2021 de cada provincia (t18_1
#     sumado de sus secciones con dato) frente al porcentaje de España de esa tabla, el que va a
#     la tabla larga (puntos). Solo con todas las provincias en `censo`. Las secciones en secreto
#     del Censo no entran en el peso y los porcentajes van con dos decimales: no es exacto.
#   vut_territorios: porcentajes de España, las comunidades y las provincias frente a sus
#     viviendas turísticas y viviendas del Censo 2021 (territorios_vut, con `viviendas_territorios`,
#     la tabla 59521: leer_ine_censo2021_viviendas()).
comprobar_ine_vut <- function(vut, vut_2021, provincias, censo, secciones_2024, paso, viviendas_territorios,
                              periodos = PERIODOS_VUT_2024) {
  sumar <- function(d) {
    s <- d |> group_by(anio, mes, codigo = substr(seccion, 1, 2)) |>
      summarise(suma = sum(viviendas, na.rm = TRUE), .groups = "drop")
    # España solo si están todas las provincias de la tabla (con PROVINCIA, el pipeline lee una)
    todas <- unique(provincias$codigo[provincias$nivel == "provincia"])
    espana <- s |> group_by(anio, mes) |> filter(all(todas %in% codigo)) |>
      summarise(codigo = "00", suma = sum(suma), .groups = "drop")
    bind_rows(s, espana) |>
      inner_join(filter(provincias, nivel != "ccaa"), by = c("anio", "mes", "codigo"))
  }
  frente_39364 <- function(d, id) {
    sumar(d) |> transmute(id = id, anio, detalle = paste(mes, territorio),
                          calculado = 100 * (suma - viviendas) / viviendas, referencia = 0)
  }
  usados <- filter(vut, periodo %in% periodos)
  seccionado <- usados |>
    group_by(anio, mes) |>
    summarise(calculado = sum(!secciones_2024 %in% seccion) +
                sum(viviendas > 0 & !seccion %in% secciones_2024, na.rm = TRUE), .groups = "drop") |>
    transmute(id = "vut_seccionado", anio, detalle = mes, calculado, referencia = 0)
  mismo_codigo <- secciones_1a1_vut(paso) |> filter(seccion == origen)
  denominador <- usados |>
    filter(seccion %in% mismo_codigo$seccion, !is.na(porcentaje)) |>
    inner_join(select(censo, seccion, viviendas_censo = viviendas), by = "seccion") |>
    filter(!is.na(viviendas_censo)) |>
    mutate(diferencia = abs(porcentaje - 100 * viviendas / viviendas_censo))
  bind_rows(
    frente_39364(vut, "vut_viviendas_provincia"),
    seccionado,
    frente_39364(vut_2021, "vut_paso_2021"),
    denominador |> group_by(anio, mes) |>
      summarise(calculado = stats::median(diferencia), .groups = "drop") |>
      transmute(id = "vut_denominador", anio, detalle = mes, calculado, referencia = 0),
    denominador |> filter(diferencia > 0.001) |>
      transmute(id = "vut_denominador_detalle", anio, detalle = paste(mes, seccion), calculado = diferencia,
                referencia = 0),
    nacional_vut(provincias, censo, periodos),
    territorios_vut(vut_2021, provincias, viviendas_territorios, periodos)
  )
}

# vut_territorios: en cada periodo de `periodos`, porcentaje publicado de España, de cada comunidad
# y de cada provincia (tabla 39365, el que va a la tabla larga) frente a 100 * viviendas turísticas
# de sus secciones en el seccionado de 2021 (`vut_2021`) / viviendas del Censo 2021, con el
# denominador que usa el INE en cada periodo (ruptura vut_denominador_2024): en febrero y agosto de
# 2024, la suma de t18_1 de sus secciones con dato (las que están en secreto en el Censo traen
# viviendas turísticas, pero no viviendas); desde noviembre de 2024 (DENOMINADOR_TABLA_VUT_DESDE),
# las viviendas de la tabla 59521 (`viviendas_territorios`), que cuenta también las de esas
# secciones. Un territorio sin fila en la tabla sale sin cifra. España y las comunidades, solo con
# todas sus provincias en `vut_2021`.
territorios_vut <- function(vut_2021, provincias, viviendas_territorios, periodos = PERIODOS_VUT_2024) {
  vut_2021 |>
    filter(periodo %in% periodos) |>
    group_by(anio, mes, codigo = substr(seccion, 1, 2)) |>
    summarise(viviendas = sum(viviendas, na.rm = TRUE), viviendas_secciones = sum(viviendas_censo, na.rm = TRUE),
              .groups = "drop") |>
    sumar_territorios_ine(distinct(filter(provincias, nivel == "provincia"), codigo, ccaa), por = c("anio", "mes")) |>
    inner_join(select(provincias, nivel, codigo, territorio, anio, mes, porcentaje),
               by = c("nivel", "codigo", "anio", "mes")) |>
    left_join(select(viviendas_territorios, nivel, codigo, viviendas_tabla = viviendas), by = c("nivel", "codigo")) |>
    mutate(denominador = if_else(paste0(anio, mes) >= DENOMINADOR_TABLA_VUT_DESDE, viviendas_tabla,
                                 viviendas_secciones)) |>
    transmute(id = "vut_territorios", anio, detalle = paste(mes, territorio),
              calculado = 100 * viviendas / denominador, referencia = porcentaje)
}

# Las dos comprobaciones de España de comprobar_ine_vut() (vut_nacional_viviendas y
# vut_nacional_porcentaje). Un periodo sin cifra de España sale con NA y no pasa.
nacional_vut <- function(provincias, censo, periodos = PERIODOS_VUT_2024) {
  espana <- filter(provincias, nivel == "nacional")
  prov <- filter(provincias, nivel == "provincia")
  viviendas <- prov |>
    group_by(anio, mes) |>
    summarise(suma = sum(viviendas), .groups = "drop") |>
    left_join(select(espana, anio, mes, publicado = viviendas), by = c("anio", "mes")) |>
    transmute(id = "vut_nacional_viviendas", anio, detalle = mes,
              calculado = 100 * (suma - publicado) / publicado, referencia = 0)
  pesos <- censo |>
    group_by(codigo = substr(seccion, 1, 2)) |>
    summarise(viviendas_censo = sum(viviendas, na.rm = TRUE), .groups = "drop")
  if (!all(unique(prov$codigo) %in% pesos$codigo)) return(viviendas)
  media <- prov |>
    inner_join(pesos, by = "codigo") |>
    group_by(anio, mes) |>
    summarise(calculado = sum(porcentaje * viviendas_censo) / sum(viviendas_censo), .groups = "drop")
  porcentaje <- periodo_vut(periodos) |>
    left_join(media, by = c("anio", "mes")) |>
    left_join(select(espana, anio, mes, referencia = porcentaje), by = c("anio", "mes")) |>
    transmute(id = "vut_nacional_porcentaje", anio, detalle = mes, calculado, referencia)
  bind_rows(viviendas, porcentaje)
}
