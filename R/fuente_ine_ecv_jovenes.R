# Comparativas europeas por comunidad con la ECV (decisiones del autor del 18-dic-2026): población en alquiler
# (indicador 58, como ilc_lvho02 de Eurostat) y jóvenes que viven con sus padres (indicador 57, como ilc_lvps08), por
# ola, en España y cada comunidad, y los grupos de edad de los jóvenes por comunidad con tres olas (agrupar_trienios()).
# Lector propio (leer_ine_ecv_jovenes()), con solo las columnas que hacen falta, para no rehacer lo que cuelga de
# leer_ine_ecv().
#
#   - Tenencia: HH021 del hogar → OWN_NL, OWN_L, RENT_MKT y RENT_FR (TENENCIA_EUROSTAT); el alquiler (RENT), la suma
#     de las dos de alquiler. Porcentaje de las personas (factor RB050) con tenencia declarada.
#   - Jóvenes con sus padres: la persona tiene en el hogar a su padre o a su madre (RB220 o RB230, el identificador del
#     padre o de la madre si vive en el hogar). Edad en el momento de la entrevista, la de Eurostat en ilc_lvps08
#     (comprobado con la ola de 2025: con RB082 sale 68,7 % de 18 a 34 años, como Eurostat; con RB081, la del final del
#     año de ingresos, 67,1): RB082 desde 2021 y, antes, el año de la entrevista (HB060) menos el de nacimiento
#     (RB080), menos uno si el trimestre de nacimiento (RB070) es posterior al de la entrevista (HB050).
# Fiabilidad, como la sobrecarga: con las personas del grupo (fiabilidad_eusilc()).

GRUPOS_JOVENES <- list(`Y18-34` = c(18L, 34L), `Y18-24` = c(18L, 24L), `Y25-29` = c(25L, 29L), `Y25-34` = c(25L, 34L))

leer_ine_ecv_jovenes <- function(rutas) {
  ruta <- function(letra) {
    r <- rutas[grepl(sprintf("esudb\\d{2}%s\\.csv$", letra), rutas, ignore.case = TRUE)]
    if (length(r) != 1) stop("Falta el CSV del fichero T", toupper(letra), call. = FALSE)
    r
  }
  leer <- function(r, columnas) {
    cab <- names(readr::read_csv(r, n_max = 0, col_types = readr::cols(.default = "c"), progress = FALSE))
    readr::read_csv(r, col_select = dplyr::all_of(intersect(columnas, cab)),
                    col_types = readr::cols(.default = readr::col_character()), progress = FALSE)
  }
  d <- leer(ruta("d"), c("DB010", "DB030", "DB040"))
  h <- leer(ruta("h"), c("HB030", "HB050", "HB060", "HH021"))
  r <- leer(ruta("r"), c("RB010", "RB030", "RB050", "RB070", "RB080", "RB082", "RB220", "RB230"))
  hogares <- inner_join(d, h, by = c("DB030" = "HB030"))
  if (nrow(hogares) != nrow(d)) stop("Td y Th no casan hogar a hogar", call. = FALSE)
  numero <- function(x) suppressWarnings(as.integer(x))
  hay <- function(x) !is.na(x) & nzchar(trimws(x))
  columna <- function(d, k) if (k %in% names(d)) d[[k]] else rep(NA_character_, nrow(d))   # las que no trae la ola, NA
  p <- r |>
    mutate(id_hogar = substr(RB030, 1, nchar(RB030) - 2)) |>
    inner_join(hogares, by = c("id_hogar" = "DB030"))
  if (nrow(p) != nrow(r)) stop(nrow(r) - nrow(p), " personas sin hogar en Td/Th", call. = FALSE)
  edad_rb082 <- numero(columna(p, "RB082"))
  edad_rehecha <- numero(columna(p, "HB060")) - numero(columna(p, "RB080")) -
    as.integer(numero(columna(p, "RB070")) > numero(columna(p, "HB050")))
  tibble::tibble(
    anio = as.integer(p$DB010),
    id_persona = p$RB030,
    id_hogar = p$id_hogar,
    region = p$DB040,
    peso = as.numeric(p$RB050),
    tenencia_eurostat = unname(TENENCIA_EUROSTAT[as.character(numero(p$HH021))]),
    edad = dplyr::coalesce(edad_rb082, edad_rehecha),
    con_padres = hay(columna(p, "RB220")) | hay(columna(p, "RB230"))
  ) |>
    filter(!is.na(peso))
}

# Porcentaje ponderado de `si` sobre las personas de `d`, por ámbito: España (ES) y cada comunidad (su NUTS 2).
porcentaje_ecv <- function(d, si, corte, grupo) {
  d$si <- si
  bind_rows(
    d |> mutate(ambito = "ES"),
    d |> mutate(ambito = region)
  ) |>
    group_by(anio, ambito) |>
    summarise(valor = 100 * sum(peso[si]) / sum(peso), n_personas = n(), n_hogares = n_distinct(id_hogar),
              peso = sum(peso), .groups = "drop") |>
    mutate(corte = corte, grupo = grupo, .before = valor)
}

# Indicador 58, una ola: el alquiler (corte total, grupo RENT) y cada tenencia (corte tenencia), España y comunidades.
calcular_tenencia_ecv <- function(x) {
  t <- filter(x, !is.na(tenencia_eurostat))
  bind_rows(
    porcentaje_ecv(t, t$tenencia_eurostat %in% c("RENT_MKT", "RENT_FR"), "total", "RENT"),
    bind_rows(lapply(c("RENT_MKT", "RENT_FR", "OWN_L", "OWN_NL"), function(g) porcentaje_ecv(t, t$tenencia_eurostat == g, "tenencia", g)))
  )
}

# Indicador 57, una ola: de 18 a 34 años (corte total) y cada grupo de edad (corte edad), España y comunidades.
calcular_jovenes_padres_ecv <- function(x) {
  en <- function(g) filter(x, !is.na(edad), edad >= GRUPOS_JOVENES[[g]][1], edad <= GRUPOS_JOVENES[[g]][2])
  bind_rows(lapply(names(GRUPOS_JOVENES), function(g) {
    d <- en(g)
    porcentaje_ecv(d, d$con_padres, if (g == "Y18-34") "total" else "edad", g)
  }))
}

# Comunidad × edad con tres olas (decisión del autor, 18-nov-2026, para los cruces por comunidad): cada ola pesa lo
# mismo (su factor entre el número de olas) y `n_personas` cuenta personas distintas (contar_distintas()). `olas`:
# lista de leer_ine_ecv_jovenes() de olas seguidas. Solo comunidades; sin España.
calcular_jovenes_padres_agrupada <- function(olas) {
  n <- length(olas)
  x <- bind_rows(olas) |> mutate(peso = peso / n)
  anios <- sort(unique(x$anio))
  bind_rows(lapply(setdiff(names(GRUPOS_JOVENES), "Y18-34"), function(g) {
    d <- filter(x, !is.na(edad), edad >= GRUPOS_JOVENES[[g]][1], edad <= GRUPOS_JOVENES[[g]][2])
    v <- d |>
      group_by(region) |>
      summarise(valor = 100 * sum(peso[con_padres]) / sum(peso), n_personas_olas = n(),
                n_hogares = n_distinct(paste(anio, id_hogar)), peso = sum(peso), .groups = "drop")
    distintas <- contar_distintas(d, "edad", g, d$region) |> select(region = ambito, n_personas = n_distintas)
    v |> left_join(distintas, by = "region") |> mutate(corte = "edad", grupo = g, .after = region)
  })) |>
    mutate(anio_inicio = min(anios), anio_fin = max(anios))
}

# Agrupaciones de tres olas seguidas de los jóvenes (como agrupar_trienios(), con las olas de leer_ine_ecv_jovenes()).
agrupar_trienios_jovenes <- function(olas, n = OLAS_POR_AGRUPACION) {
  anios <- vapply(olas, function(o) unique(o$anio), 0L)
  finales <- anios[vapply(anios, function(a) all(seq(a - n + 1L, a) %in% anios), TRUE)]
  if (!length(finales)) stop("No hay ", n, " olas seguidas de la ECV para agrupar", call. = FALSE)
  bind_rows(lapply(sort(finales), function(a) calcular_jovenes_padres_agrupada(olas[anios %in% seq(a - n + 1L, a)])))
}

# Primera ola con la edad en la entrevista (RB082) en el fichero de personas
ANIO_RB082 <- 2021L

# --- Compuerta ----------------------------------------------------------------------------------------------------

# España calculada con la ECV frente a Eurostat, cada ola:
#   - alquiler_es_eurostat: cada tenencia (RENT_MKT, RENT_FR, OWN_L, OWN_NL) frente a ilc_lvho02;
#   - jovenes_es_eurostat: cada grupo de edad frente a ilc_lvps08 (ambos sexos), desde 2021 (edad en la entrevista,
#     RB082); jovenes_es_eurostat_rehecha, de 2016 a 2020, con la edad rehecha (año de la entrevista menos el de
#     nacimiento, un año menos si el trimestre de nacimiento es posterior al de la entrevista), que se aparta algo más.
# Sin cifra de Eurostat de una ola, para: la referencia no está todavía.
comprobar_juventud_tenencia <- function(tenencia, jovenes, eurostat_tenencia, eurostat_jovenes) {
  frente_a <- function(id, d, ref, tabla) {
    d <- d |> select(anio, grupo, calculado = valor) |> left_join(ref, by = c("anio", "grupo"))
    if (any(is.na(d$referencia))) {
      stop("Eurostat no publica todav\u00eda ", tabla, " de Espa\u00f1a de ",
           paste(unique(paste(d$anio[is.na(d$referencia)], d$grupo[is.na(d$referencia)])), collapse = ", "),
           ": no hay referencia para la compuerta", call. = FALSE)
    }
    transmute(d, id = id, anio, detalle = paste("ES,", grupo), calculado, referencia)
  }
  bind_rows(
    frente_a("alquiler_es_eurostat", filter(tenencia, ambito == "ES", corte == "tenencia"),
             filter(eurostat_tenencia, geo == "ES") |> select(anio, grupo = tenencia, referencia = valor), "ilc_lvho02"),
    frente_a("jovenes_es_eurostat", filter(jovenes, ambito == "ES"),
             filter(eurostat_jovenes, geo == "ES", sexo == "T") |> select(anio, grupo = edad, referencia = valor), "ilc_lvps08") |>
      mutate(id = if_else(anio < ANIO_RB082, "jovenes_es_eurostat_rehecha", id))
  )
}

# --- Tabla larga --------------------------------------------------------------------------------------------------

# Indicadores 57 y 58 de la ECV: España (00) y cada comunidad (su código del INE, desde la región NUTS 2), cada ola;
# el 57, también comunidad × edad con tres olas (`anio`, la última). Lo que EU-SILC no deja publicar, «secreto».
armonizar_ecv_comparativa <- function(anual, agrupada = NULL, ccaa, indicador, version) {
  nuts <- select(ccaa, codigo, nuts2)
  grupo_web <- function(corte, grupo) if_else(corte == "total", "total", grupo)
  espana <- anual |> filter(ambito == "ES") |>
    transmute(geo_id = "00", nivel = "nacional", anio, corte, grupo = grupo_web(corte, grupo), valor, n_personas)
  comunidades <- anual |> filter(ambito != "ES") |> left_join(nuts, by = c("ambito" = "nuts2")) |>
    transmute(geo_id = codigo, nivel = "ccaa", anio, corte, grupo = grupo_web(corte, grupo), valor, n_personas)
  if (!is.null(agrupada)) {
    # Comunidad por edad: de las olas agrupadas; las de una sola ola, fuera (solo el total va por ola)
    comunidades <- filter(comunidades, corte == "total")
    cruces <- agrupada |> left_join(nuts, by = c("region" = "nuts2")) |>
      transmute(geo_id = codigo, nivel = "ccaa", anio = anio_fin, corte, grupo, valor, n_personas)
    comunidades <- bind_rows(comunidades, cruces)
  }
  x <- bind_rows(espana, comunidades)
  if (anyNA(x$geo_id)) stop("Regiones de la ECV sin comunidad en la tabla ccaa", call. = FALSE)
  x |>
    mutate(estado = if_else(fiabilidad_eusilc(n_personas) == "no publicable", "secreto", "dato"),
           valor = if_else(estado == "secreto", NA_real_, valor),
           indicador = .env$indicador, fuente = "ine_ecv", geo_ref = NA_character_, version = version) |>
    select(-n_personas)
}

armonizar_jovenes_padres <- function(anual, agrupada, ccaa, version) {
  armonizar_ecv_comparativa(anual, agrupada, ccaa, "jovenes_con_padres", version)
}

armonizar_poblacion_alquiler <- function(anual, ccaa, version) {
  armonizar_ecv_comparativa(anual, NULL, ccaa, "poblacion_alquiler", version)
}

# Indicador 56 (Eurostat, por país): España, cada año, en total (ambos sexos).
armonizar_edad_emancipacion <- function(eurostat, version) {
  eurostat |>
    filter(geo == "ES", sexo == "T") |>
    transmute(geo_id = "00", nivel = "nacional", anio, corte = "total", grupo = "total", valor, estado = "dato",
              indicador = "edad_emancipacion", fuente = "eurostat_yth_demo_030", geo_ref = NA_character_, version = version)
}

# Indicador 59 (OCDE, por país): España, el año de su dato.
armonizar_vivienda_social_alquiler <- function(ocde, version) {
  ocde |>
    filter(geo == "ES") |>
    transmute(geo_id = "00", nivel = "nacional", anio, corte = "total", grupo = "total", valor = round(valor, 2),
              estado = "dato", indicador = "vivienda_social_alquiler", fuente = "ocde_vivienda_social", geo_ref = NA_character_,
              version = version)
}

# --- Cifras de control de la lectura ------------------------------------------------------------------------------

# Cifras publicadas que la lectura de cada fuente tiene que dar (comparativas_referencias): Eurostat (consultas del
# 18-dic-2026) y la ficha PH4.2 de la OCDE (24-nov-2025).
COMPARATIVAS_REFERENCIAS <- tibble::tribble(
  ~tabla,          ~geo,        ~grupo,    ~anio, ~referencia,
  "yth_demo_030",  "ES",        "T",       2025L, 30.2,
  "yth_demo_030",  "EU27_2020", "T",       2025L, 26.3,
  "ilc_lvps08",    "ES",        "Y18-34",  2025L, 68.7,
  "ilc_lvps08",    "ES",        "Y25-34",  2025L, 50.2,
  "ilc_lvho02",    "ES",        "RENT",    2025L, 26.4,
  "ilc_lvho02",    "ES",        "RENT_MKT", 2025L, 17.4,
  "ilc_lvho02",    "EU27_2020", "RENT",    2025L, 31.5,
  "PH4.2",         "ES",        "total",   2019L, 1.13,
  "PH4.2",         "EU_OCDE",   "total",   NA,    7.99,
  "PH4.2",         "OCDE",      "total",   NA,    7.07
)

comprobar_referencias_comparativas <- function(emancipacion, jovenes, tenencia, ocde, referencias = COMPARATIVAS_REFERENCIAS) {
  valor <- function(tabla, geo, grupo, anio) {
    d <- switch(tabla,
      yth_demo_030 = emancipacion[emancipacion$geo == geo & emancipacion$sexo == grupo & emancipacion$anio == anio, ],
      ilc_lvps08 = jovenes[jovenes$geo == geo & jovenes$edad == grupo & jovenes$sexo == "T" & jovenes$anio == anio, ],
      ilc_lvho02 = tenencia[tenencia$geo == geo & tenencia$tenencia == grupo & tenencia$anio == anio, ],
      PH4.2 = ocde[ocde$geo == geo & (is.na(anio) | ocde$anio %in% anio), ])
    if (nrow(d) == 1) d$valor else NA_real_
  }
  tibble::tibble(
    id = "comparativas_referencias",
    anio = referencias$anio,
    detalle = paste(referencias$tabla, referencias$geo, referencias$grupo),
    calculado = round(unname(mapply(valor, referencias$tabla, referencias$geo, referencias$grupo, referencias$anio)), 2),
    referencia = referencias$referencia
  )
}
