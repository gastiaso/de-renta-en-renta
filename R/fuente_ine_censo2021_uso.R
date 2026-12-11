# Fuente ine_censo2021: uso de las viviendas en el Censo 2021 (indicadores 34 a 36; 10-dic-2026).
#
# Dos clasificaciones del INE que no se mezclan:
#   - Viviendas no principales (34): sin nadie empadronado a 1 de enero de 2021. Por sección, el CSV
#     de indicadores (t18_1 viviendas, t19_1 principales, t19_2 no principales); el municipio suma
#     sus secciones (regla 1: es un cociente de recuentos), y España, las comunidades y las
#     provincias son las cifras publicadas en la tabla 59521 (viviendas por tipo, principal o no).
#   - Viviendas vacías (35) y de uso esporádico (36): por el consumo eléctrico de 2020 (tabla 59531,
#     «Viviendas según su intensidad de uso», actualizada el 22-11-2024). Vacía: sin contrato de
#     suministro o con un consumo menor que el de 15 días al año de una vivienda media de su
#     municipio; uso esporádico: de 251 a 750 kWh al año. Las dos sobre el total de viviendas. La
#     clasificación no depende del padrón: una vivienda principal puede salir vacía por su consumo,
#     y una no principal, con consumo de vivienda habitual. Solo municipios de más de 1.000
#     habitantes (3.139); los demás van juntos en una fila «Resto de <provincia>» (código pp999), que
#     cuenta en la provincia y no se reparte entre sus municipios (regla 1): esos municipios quedan
#     «ausente».

TABLA_CENSO2021_CONSUMO <- "59531"
# Cifras de España de la tabla 59531 (edición del 22-11-2024; la nota de prensa del 30-6-2023, con
# datos provisionales, daba 3.837.328 vacías y 2.514.511 de uso esporádico).
CONSUMO_REFERENCIA_ESPANA <- c(viviendas = 26623708, vacias = 3828307, esporadicas = 2517628)
INDICADORES_CONSUMO_CENSO2021 <- c(vacias = "viviendas_vacias", esporadicas = "viviendas_uso_esporadico")

# --- Viviendas no principales (34) -------------------------------------------------------------

# Una fila por sección: código de 10 dígitos, viviendas (t18_1), principales (t19_1) y no
# principales (t19_2). Una celda que no es un número queda en NA (secreto).
leer_ine_censo2021_uso <- function(ruta, ambito = "") {
  ruta <- ruta[grepl("[.]csv$", ruta)][1]
  d <- readr::read_csv(ruta, col_types = readr::cols(.default = readr::col_character()),
                       col_select = c("cpro", "cmun", "dist", "secc", "t18_1", "t19_1", "t19_2"),
                       locale = readr::locale(encoding = "UTF-8"), progress = FALSE)
  d |>
    transmute(seccion = codigo_seccion(cpro, cmun, dist, secc),
              viviendas = suppressWarnings(as.numeric(t18_1)),
              principales = suppressWarnings(as.numeric(t19_1)),
              no_principales = suppressWarnings(as.numeric(t19_2))) |>
    filter(startsWith(seccion, ambito))
}

# Tabla 59521 con el tipo de vivienda: una fila por territorio (nacional, ccaa, provincia) con su
# comunidad y las viviendas familiares convencionales en total, principales y no principales (el
# total de años de construcción).
leer_ine_censo2021_viviendas_tipo <- function(ruta) {
  d <- readr::read_delim(ruta, delim = ";", col_types = readr::cols(.default = readr::col_character()),
                         locale = readr::locale(encoding = "UTF-8"), progress = FALSE)
  names(d) <- c("tipo", "territorio", "construccion", "valor")
  d <- d |>
    filter(startsWith(construccion, "Total")) |>
    mutate(valor = suppressWarnings(as.numeric(gsub(".", "", valor, fixed = TRUE))),
           tipo = case_when(startsWith(tipo, "Total") ~ "viviendas",
                            tipo == "Vivienda principal" ~ "principales",
                            tipo == "Vivienda no principal" ~ "no_principales",
                            TRUE ~ NA_character_))
  if (anyNA(d$tipo) || !setequal(unique(d$tipo), c("viviendas", "principales", "no_principales"))) {
    stop("La tabla 59521 no trae los tipos Total, Vivienda principal y Vivienda no principal", call. = FALSE)
  }
  niveles <- nivel_territorios_ine(d$territorio)
  d |>
    select(territorio, tipo, valor) |>
    tidyr::pivot_wider(names_from = tipo, values_from = valor) |>
    inner_join(niveles, by = "territorio") |>
    select(nivel, codigo, ccaa, territorio, viviendas, principales, no_principales)
}

# Recuentos de las secciones sumados por municipio, con `completo` si todas traen los tres.
sumar_uso_municipios <- function(uso) {
  uso |>
    mutate(codigo = substr(seccion, 1, 5),
           completa = !is.na(viviendas) & !is.na(no_principales)) |>
    group_by(codigo) |>
    summarise(completo = all(completa), viviendas = sum(viviendas), no_principales = sum(no_principales),
              .groups = "drop")
}

# Indicador 34 en formato largo: 100 * no principales / viviendas.
#   - secciones: dato; secreto sin los recuentos; ausente sin viviendas;
#   - municipios (`municipios_2021`, sus códigos): suma de sus secciones; secreto si alguna está en
#     secreto (el INE no publica la cifra del municipio); ausente sin secciones o sin viviendas;
#   - España, comunidades y provincias: la cifra publicada en la tabla 59521 (sin seccionado de
#     referencia, como las del 18). Ceuta y Melilla salen como comunidad y como provincia.
armonizar_ine_censo2021_no_principales <- function(uso, viviendas_tipo, municipios_2021,
                                                   version_secciones, version_tabla) {
  cociente <- function(x, niv, ref, ver) {
    x |>
      transmute(geo_id = codigo, nivel = niv, anio = 2021L, indicador = "viviendas_no_principales",
                estado = case_when(is.na(viviendas) | is.na(no_principales) ~ "secreto",
                                   viviendas == 0 ~ "ausente",
                                   TRUE ~ "dato"),
                valor = if_else(estado == "dato", 100 * no_principales / viviendas, NA_real_)) |>
      sin_desglose() |>
      mutate(fuente = "ine_censo2021", geo_ref = ref, version = ver)
  }
  secciones <- cociente(rename(uso, codigo = seccion), "sc", "2021", version_secciones)
  municipios <- tibble::tibble(codigo = unique(municipios_2021)) |>
    left_join(sumar_uso_municipios(uso), by = "codigo") |>
    mutate(viviendas = if_else(completo %in% TRUE, viviendas, NA_real_)) |>
    cociente("municipio", "2021", version_secciones) |>
    mutate(estado = if_else(geo_id %in% setdiff(unique(municipios_2021), substr(uso$seccion, 1, 5)),
                            "ausente", estado))
  territorios <- viviendas_tipo |>
    group_split(nivel) |>
    lapply(function(x) cociente(x, x$nivel[1], NA_character_, version_tabla) |>
             mutate(estado = if_else(estado == "secreto", "ausente", estado))) |>
    bind_rows()
  bind_rows(secciones, municipios, territorios) |>
    select(all_of(COLUMNAS_TABLA_LARGA))
}

# Compuerta del 34 (inventario/referencias_validacion.csv):
#   censo2021_no_principales_suma: secciones en que t19_1 + t19_2 no da t18_1, y territorios de la
#     tabla 59521 en que principales + no principales no da el total (recuentos).
#   censo2021_no_principales: % de España, de cada comunidad y de cada provincia publicados (los de
#     la tabla larga) frente al cociente de las sumas de sus secciones. Las viviendas de las
#     secciones en secreto (publicadas menos sumadas, si es positivo) pueden ser todas principales o
#     todas no principales: eso da un intervalo, y se compara su punto más cercano a la cifra
#     publicada (puntos). La tabla cuenta solo viviendas convencionales: en algunas provincias las
#     secciones suman algo más.
#   censo2021_no_principales_nacional: % de España publicado frente a la media ponderada de las
#     provincias y, aparte, de las comunidades de la misma tabla (puntos).
comprobar_ine_censo2021_no_principales <- function(uso, viviendas_tipo) {
  completas <- uso |> filter(!is.na(viviendas), !is.na(principales), !is.na(no_principales))
  suma <- tibble::tibble(
    id = "censo2021_no_principales_suma", anio = 2021L,
    detalle = c("secciones en que t19_1 + t19_2 no da t18_1",
                "territorios de la tabla 59521 en que principales + no principales no da el total"),
    calculado = c(sum(completas$principales + completas$no_principales != completas$viviendas),
                  sum(viviendas_tipo$principales + viviendas_tipo$no_principales != viviendas_tipo$viviendas)),
    referencia = 0
  )
  sumas <- uso |>
    mutate(codigo = substr(seccion, 1, 2), completa = !is.na(viviendas) & !is.na(no_principales)) |>
    group_by(codigo) |>
    summarise(viviendas = sum(viviendas[completa]), no_principales = sum(no_principales[completa]),
              .groups = "drop") |>
    sumar_territorios_ine(filter(viviendas_tipo, nivel == "provincia"))
  publicado <- viviendas_tipo |>
    select(nivel, codigo, territorio, viviendas_ref = viviendas, no_principales_ref = no_principales)
  t <- inner_join(sumas, publicado, by = c("nivel", "codigo")) |>
    mutate(faltan = pmax(viviendas_ref - viviendas, 0),
           minimo = 100 * no_principales / (viviendas + faltan),
           maximo = 100 * (no_principales + faltan) / (viviendas + faltan),
           publicado = 100 * no_principales_ref / viviendas_ref)
  espana <- filter(viviendas_tipo, nivel == "nacional")
  nacional <- viviendas_tipo |>
    filter(nivel %in% c("provincia", "ccaa")) |>
    group_by(nivel) |>
    summarise(calculado = 100 * sum(no_principales) / sum(viviendas), .groups = "drop") |>
    transmute(id = "censo2021_no_principales_nacional", anio = 2021L,
              detalle = if_else(nivel == "ccaa", "media ponderada de las comunidades",
                                "media ponderada de las provincias"),
              calculado,
              referencia = if (nrow(espana) == 1) 100 * espana$no_principales / espana$viviendas else NA_real_)
  bind_rows(
    suma,
    t |> transmute(id = "censo2021_no_principales", anio = 2021L, detalle = territorio,
                   calculado = pmin(pmax(publicado, minimo), maximo), referencia = publicado),
    nacional
  )
}

# --- Viviendas vacías (35) y de uso esporádico (36) --------------------------------------------

# Tabla 59531 (CSV separado por «;»; columnas: España, comunidad, provincia, municipio, categoría de
# consumo y valor). Una fila por territorio con `nivel` (nacional, ccaa, provincia, municipio o
# resto: la fila «Resto de <provincia>», código pp999), `codigo`, `ccaa` (la de las provincias),
# `provincia` (la de los municipios y el resto), `territorio` y los recuentos: viviendas (total),
# vacias, bajo_consumo (del umbral de vacía a 250 kWh), esporadicas (de 251 a 750 kWh),
# esporadicas_tramos (la suma de sus dos tramos) y resto_tramos (la suma de los tramos de más de
# 750 kWh). La mediana del consumo no se lee.
leer_ine_censo2021_consumo <- function(ruta) {
  d <- readr::read_delim(ruta, delim = ";", col_types = readr::cols(.default = readr::col_character()),
                         locale = readr::locale(encoding = "UTF-8"), progress = FALSE)
  if (ncol(d) != 6) stop("La tabla 59531 no tiene seis columnas: ", paste(names(d), collapse = " | "), call. = FALSE)
  names(d) <- c("nacional", "ccaa", "provincia", "municipio", "categoria", "valor")
  d <- d |>
    mutate(nivel = case_when(!is.na(municipio) & grepl("^[0-9]{2}999 ", municipio) ~ "resto",
                             !is.na(municipio) ~ "municipio",
                             !is.na(provincia) ~ "provincia",
                             !is.na(ccaa) ~ "ccaa",
                             TRUE ~ "nacional"),
           territorio = coalesce(municipio, provincia, ccaa, nacional),
           codigo = case_when(nivel %in% c("municipio", "resto") ~ substr(municipio, 1, 5),
                              nivel == "provincia" ~ substr(provincia, 1, 2),
                              nivel == "ccaa" ~ substr(ccaa, 1, 2),
                              TRUE ~ "00"),
           ccaa = if_else(nivel == "provincia", substr(ccaa, 1, 2), NA_character_),
           provincia = if_else(nivel %in% c("municipio", "resto"), substr(provincia, 1, 2), NA_character_),
           valor = suppressWarnings(as.numeric(gsub(".", "", valor, fixed = TRUE))),
           clave = case_when(categoria == "Viviendas totales" ~ "viviendas",
                             startsWith(categoria, "Viviendas vac") ~ "vacias",
                             categoria == "Viviendas con bajo consumo" ~ "bajo_consumo",
                             grepl("^Viviendas de uso espor.dico$", categoria) ~ "esporadicas",
                             grepl("^Viviendas de uso espor.dico [(]", categoria) ~ "esporadicas_tramos",
                             startsWith(categoria, "Viviendas con consumo") ~ "resto_tramos",
                             startsWith(categoria, "Mediana") ~ "mediana",
                             TRUE ~ NA_character_))
  if (anyNA(d$clave)) {
    stop("Categor\u00edas desconocidas en la tabla 59531: ", paste(unique(d$categoria[is.na(d$clave)]), collapse = " | "),
         call. = FALSE)
  }
  if (anyNA(d$valor[d$clave != "mediana"])) stop("La tabla 59531 trae recuentos que no son n\u00fameros", call. = FALSE)
  d |>
    filter(clave != "mediana") |>
    group_by(nivel, codigo, ccaa, provincia, territorio, clave) |>
    summarise(valor = sum(valor), .groups = "drop") |>
    tidyr::pivot_wider(names_from = clave, values_from = valor, values_fill = 0) |>
    select(nivel, codigo, ccaa, provincia, territorio, viviendas, vacias, bajo_consumo, esporadicas,
           esporadicas_tramos, resto_tramos)
}

# Indicadores 35 y 36 en formato largo: 100 * vacías (o de uso esporádico) / viviendas.
#   - municipios (`municipios_2021`, sus códigos): la cifra de la tabla; sin ella (municipios de
#     1.000 habitantes o menos, que van en el resto de su provincia), «ausente»;
#   - España, comunidades y provincias: la de la tabla (sin seccionado de referencia). Ceuta y
#     Melilla salen como comunidad (18 y 19) y como provincia (51 y 52).
# Las filas «Resto de» no entran.
armonizar_ine_censo2021_consumo <- function(consumo, municipios_2021, version) {
  base <- bind_rows(
    tibble::tibble(nivel = "municipio", codigo = unique(municipios_2021)) |>
      left_join(filter(consumo, nivel == "municipio") |> select(-nivel), by = "codigo"),
    filter(consumo, nivel %in% c("provincia", "ccaa", "nacional"))
  )
  lapply(names(INDICADORES_CONSUMO_CENSO2021), function(k) {
    base |>
      transmute(geo_id = codigo, nivel, anio = 2021L, indicador = INDICADORES_CONSUMO_CENSO2021[[k]],
                estado = if_else(is.na(viviendas) | viviendas == 0, "ausente", "dato"),
                valor = if_else(estado == "dato", 100 * .data[[k]] / viviendas, NA_real_)) |>
      sin_desglose() |>
      mutate(fuente = "ine_censo2021", geo_ref = if_else(nivel == "municipio", "2021", NA_character_),
             version = version)
  }) |>
    bind_rows() |>
    select(all_of(COLUMNAS_TABLA_LARGA))
}

# Compuerta del 35 y el 36 (inventario/referencias_validacion.csv), sobre la tabla entera:
#   censo2021_consumo_espana: viviendas, vacías y de uso esporádico de España frente a las de la
#     edición de la tabla que se usa (CONSUMO_REFERENCIA_ESPANA; recuentos).
#   censo2021_consumo_suma: territorios en que las categorías de consumo, que se excluyen entre sí,
#     no suman las viviendas, y en que el uso esporádico no es la suma de sus dos tramos.
#   censo2021_consumo_territorios: comunidades que no suman sus provincias, España que no suma sus
#     comunidades o sus provincias, y provincias que no suman sus municipios y su resto (viviendas,
#     vacías y de uso esporádico).
#   censo2021_consumo_viviendas: territorios cuyas viviendas no son las de la tabla 59521 (España,
#     comunidades y provincias).
#   censo2021_consumo_municipios: municipios de la tabla (sin el resto) que no son del Censo 2021.
comprobar_ine_censo2021_consumo <- function(consumo, viviendas_tipo, municipios_2021) {
  cuenta <- function(x) sum(x, na.rm = TRUE) + sum(is.na(x))
  espana <- filter(consumo, nivel == "nacional")
  claves <- c("viviendas", "vacias", "esporadicas")
  sumar <- function(x, por) {
    x |> group_by(codigo = .data[[por]]) |> summarise(across(all_of(claves), sum), .groups = "drop")
  }
  distinto <- function(a, b) {
    x <- full_join(a, b, by = "codigo", suffix = c("_a", "_b"))
    sum(Reduce(`|`, lapply(claves, function(k) is.na(x[[paste0(k, "_a")]]) | is.na(x[[paste0(k, "_b")]]) |
                                                  x[[paste0(k, "_a")]] != x[[paste0(k, "_b")]])))
  }
  provincias <- filter(consumo, nivel == "provincia")
  comunidades <- filter(consumo, nivel == "ccaa") |> select(codigo, all_of(claves))
  pais <- select(espana, codigo, all_of(claves))
  publicadas <- viviendas_tipo |> select(nivel, codigo, viviendas_ref = viviendas)
  # con PROVINCIA, solo los municipios de las provincias que lee el pipeline
  municipios <- consumo$codigo[consumo$nivel == "municipio"]
  municipios <- municipios[substr(municipios, 1, 2) %in% substr(municipios_2021, 1, 2)]
  v <- consumo |>
    filter(nivel %in% c("nacional", "ccaa", "provincia")) |>
    full_join(publicadas, by = c("nivel", "codigo"))
  bind_rows(
    tibble::tibble(id = "censo2021_consumo_espana", anio = 2021L,
                   detalle = paste("Espa\u00f1a,", names(CONSUMO_REFERENCIA_ESPANA)),
                   calculado = if (nrow(espana) == 1) unname(unlist(espana[names(CONSUMO_REFERENCIA_ESPANA)])) else NA_real_,
                   referencia = unname(CONSUMO_REFERENCIA_ESPANA)),
    tibble::tibble(id = "censo2021_consumo_suma", anio = 2021L,
                   detalle = c("territorios cuyas categor\u00edas de consumo no suman las viviendas",
                               "territorios cuyo uso espor\u00e1dico no es la suma de sus dos tramos"),
                   calculado = c(cuenta(consumo$vacias + consumo$bajo_consumo + consumo$esporadicas +
                                          consumo$resto_tramos != consumo$viviendas),
                                 cuenta(consumo$esporadicas != consumo$esporadicas_tramos)),
                   referencia = 0),
    tibble::tibble(id = "censo2021_consumo_territorios", anio = 2021L,
                   detalle = c("comunidades que no suman sus provincias", "Espa\u00f1a frente a sus comunidades",
                               "Espa\u00f1a frente a sus provincias", "provincias que no suman sus municipios y su resto"),
                   calculado = c(distinto(sumar(provincias, "ccaa"), comunidades),
                                 distinto(mutate(comunidades, codigo = "00") |> sumar("codigo"), pais),
                                 distinto(mutate(provincias, codigo = "00") |> sumar("codigo"), pais),
                                 distinto(sumar(filter(consumo, nivel %in% c("municipio", "resto")), "provincia"),
                                          select(provincias, codigo, all_of(claves)))),
                   referencia = 0),
    tibble::tibble(id = "censo2021_consumo_viviendas", anio = 2021L,
                   detalle = "territorios cuyas viviendas no son las de la tabla 59521",
                   calculado = cuenta(v$viviendas != v$viviendas_ref), referencia = 0),
    tibble::tibble(id = "censo2021_consumo_municipios", anio = 2021L,
                   detalle = "municipios de la tabla 59531 que no son del Censo 2021",
                   calculado = sum(!municipios %in% municipios_2021), referencia = 0)
  )
}
