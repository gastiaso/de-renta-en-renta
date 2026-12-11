# Fuente ine_ecv: la carga de la vivienda con el umbral del 30 % de la Ley 12/2023 (indicadores 37 a 40;
# decisiones del autor, 11-dic-2026), con los microdatos de la ECV (ficheros de hogares, Td y Th):
#   37 carga_alquiler_renta: carga media del alquiler sobre la renta media de los hogares que alquilan a
#      precio de mercado (HH021 = 3): 100 × Σ w · 12 · HH070 / Σ w · HY020, un cociente de medias
#      ponderadas por DB090, como pide el criterio a) del art. 18.3 («la carga media … supere el treinta
#      por ciento de los ingresos o de la renta media de los hogares»). HH070 es el alquiler más los gastos
#      y suministros de la vivienda (decisión del autor; HH060, solo el alquiler, no se usa);
#   38 carga_hipoteca_renta: lo mismo en los propietarios con hipoteca (HH021 = 2), con la cuota completa
#      (cuotahip: capital e intereses) y sin los demás gastos: HH070 solo trae los intereses, y sumar los dos
#      contaría los intereses dos veces. Sin cuota declarada (cuotahip_F = −2), el hogar queda fuera;
#   39 sobreesfuerzo_alquiler: % de esos inquilinos cuya carga pasa del 30 % de su renta;
#   40 sobreesfuerzo_hipoteca: % de esos hipotecados cuya cuota pasa del 30 % de su renta.
# Una renta de 0 o negativa cuenta por encima del umbral (como en la tasa de Eurostat del 22) y entra tal
# cual en el cociente de medias. España, ola a ola (2016–2025). Comunidades (DB040, NUTS 2), por trienios
# de olas, como los cruces del 22 y el 24 (decisión del autor): cada ola pesa lo mismo (su factor / 3),
# `anio` es el último año y la muestra son los hogares distintos estimados (n_distintas_rotacion()). Con
# menos de 20 hogares, secreto (convención de EU-SILC, fiabilidad_eusilc()). El INE y Eurostat no publican
# estas cifras: la compuerta comprueba que los inquilinos son los mismos hogares que los del 22 (contrastado
# con Eurostat) y la muestra, el rango y la cuota (comprobar_carga_ecv()).

UMBRAL_CARGA_LEY <- 0.30
CARGAS_ECV <- tibble::tribble(
  ~indicador,               ~tenencia, ~medida,
  "carga_alquiler_renta",   3L,        "carga_media",
  "carga_hipoteca_renta",   2L,        "carga_media",
  "sobreesfuerzo_alquiler", 3L,        "sobre_umbral",
  "sobreesfuerzo_hipoteca", 2L,        "sobre_umbral"
)

# Hogares de una ola (rutas del Td y el Th, las de obtener_csv_ine_ecv(anio, c("d", "h"))): año, hogar,
# región, factor, tenencia, gasto de la vivienda (HH070) y cuota de la hipoteca (cuotahip) al mes, y renta
# disponible del año anterior (HY020).
leer_ine_ecv_carga <- function(rutas) {
  ruta <- function(letra) {
    r <- rutas[grepl(sprintf("esudb\\d{2}%s\\.csv$", letra), rutas, ignore.case = TRUE)]
    if (length(r) != 1) stop("Falta el CSV del fichero T", toupper(letra), call. = FALSE)
    r
  }
  leer <- function(r, columnas) {
    readr::read_csv(r, col_select = dplyr::all_of(columnas), col_types = readr::cols(.default = readr::col_character()),
                    progress = FALSE)
  }
  d <- leer(ruta("d"), c("DB010", "DB030", "DB040", "DB090"))
  h <- leer(ruta("h"), c("HB030", "HH021", "HH070", "HY020", "cuotahip", "cuotahip_F"))
  x <- inner_join(d, h, by = c("DB030" = "HB030"))
  if (nrow(x) != nrow(d)) stop("Td y Th no casan hogar a hogar", call. = FALSE)
  x |>
    transmute(anio = as.integer(DB010), id_hogar = DB030, region = DB040, peso_hogar = as.numeric(DB090),
              tenencia = as.integer(HH021), gasto_vivienda_mes = as.numeric(HH070),
              renta_disponible = as.numeric(HY020), cuota_hipoteca_mes = as.numeric(cuotahip), cuota_marca = cuotahip_F)
}

# Hogares de la cuenta, con su carga anual (`carga`) y la marca de pasar del umbral (`sobre_umbral`):
# inquilinos a precio de mercado con gasto y renta, e hipotecados con cuota y renta; con factor.
hogares_carga_ecv <- function(hogares, umbral = UMBRAL_CARGA_LEY) {
  hogares |>
    filter(tenencia %in% c(2L, 3L), !is.na(peso_hogar), !is.na(renta_disponible)) |>
    mutate(carga = case_when(tenencia == 3L ~ 12 * gasto_vivienda_mes,
                             cuota_hipoteca_mes > 0 ~ 12 * cuota_hipoteca_mes,
                             TRUE ~ NA_real_)) |>
    filter(!is.na(carga)) |>
    mutate(sobre_umbral = renta_disponible <= 0 | carga > umbral * renta_disponible)
}

resumir_carga <- function(d) {
  summarise(d, carga_media = 100 * sum(peso_hogar * carga) / sum(peso_hogar * renta_disponible),
            sobre_umbral = 100 * sum(peso_hogar[sobre_umbral]) / sum(peso_hogar),
            n_hogares = n(), .groups = "drop")
}

# Cifras de España por ola y de cada comunidad por trienio (`hogares`: las olas juntas, una fila por hogar
# y ola). Una fila por ámbito («ES» o la región NUTS 2), tenencia y año, con `anio_inicio` (el primer año
# del trienio; en España, el propio), los hogares de la cuenta (`n_hogares`, sumados por olas) y la muestra
# (`n`: en España, los hogares de la ola; en las comunidades, los distintos estimados).
calcular_carga_ecv <- function(hogares, olas = OLAS_POR_AGRUPACION) {
  h <- hogares_carga_ecv(hogares)
  espana <- h |>
    group_by(anio, tenencia) |>
    resumir_carga() |>
    mutate(ambito = "ES", anio_inicio = anio, n = n_hogares)
  anios <- sort(unique(h$anio))
  finales <- anios[vapply(anios, function(a) all(seq(a - olas + 1L, a) %in% anios), TRUE)]
  comunidades <- bind_rows(lapply(finales, function(a) {
    d <- h |>
      filter(anio %in% seq(a - olas + 1L, a)) |>
      mutate(peso_hogar = peso_hogar / olas)
    distintos <- d |>
      count(ambito = region, tenencia, anio, name = "por_ola") |>
      arrange(anio) |>
      group_by(ambito, tenencia) |>
      summarise(n = floor(n_distintas_rotacion(por_ola)), .groups = "drop")
    d |>
      group_by(ambito = region, tenencia) |>
      resumir_carga() |>
      left_join(distintos, by = c("ambito", "tenencia")) |>
      mutate(anio = a, anio_inicio = a - olas + 1L)
  }))
  bind_rows(espana, comunidades) |>
    select(ambito, tenencia, anio_inicio, anio, carga_media, sobre_umbral, n_hogares, n)
}

# Indicadores 37 a 40 en la tabla larga: España («00», nacional) y comunidades (código del INE, desde la
# región NUTS 2 de `ccaa`), sin desglose. Con menos de 20 hogares, secreto.
armonizar_carga_ecv <- function(carga, ccaa, version) {
  base <- carga |>
    left_join(select(ccaa, codigo, nuts2), by = c("ambito" = "nuts2")) |>
    mutate(geo_id = if_else(ambito == "ES", "00", codigo), nivel = if_else(ambito == "ES", "nacional", "ccaa"),
           estado = if_else(fiabilidad_eusilc(n) == "no publicable", "secreto", "dato"))
  lapply(seq_len(nrow(CARGAS_ECV)), function(i) {
    k <- CARGAS_ECV[i, ]
    base |>
      filter(tenencia == k$tenencia, !is.na(geo_id)) |>
      transmute(geo_id, nivel, anio, indicador = k$indicador, estado,
                valor = if_else(estado == "dato", .data[[k$medida]], NA_real_))
  }) |>
    bind_rows() |>
    sin_desglose() |>
    mutate(fuente = "ine_ecv", geo_ref = NA_character_, version = version) |>
    select(all_of(COLUMNAS_TABLA_LARGA))
}

# Compuerta (inventario/referencias_validacion.csv):
#   carga_ecv_universo (bloqueo): inquilinos a precio de mercado de cada ola frente a los hogares de esa
#     tenencia del 22 (`sobrecarga`, sobrecarga_ecv: n_hogares de RENT_MKT), cuya tasa reproduce la de
#     Eurostat; deben ser los mismos.
#   carga_ecv_regiones (bloqueo): hogares de la cuenta cuya región no es una comunidad de `ccaa`.
#   carga_ecv_rango (bloqueo): cifras fuera de 0 a 100.
#   carga_ecv_cuota (alerta): % de los hipotecados con renta sin cuota declarada, por ola (fuera de la cuenta).
#   carga_ecv_salto (alerta): cambio de una ola a la siguiente en las cifras de España (puntos).
#   carga_ecv_fiabilidad (alerta): cifras de comunidad publicadas con menos de 50 hogares distintos (poco
#     fiables según EU-SILC).
comprobar_carga_ecv <- function(hogares, carga, sobrecarga, ccaa) {
  h <- hogares_carga_ecv(hogares)
  ref <- sobrecarga |>
    filter(corte == "tenencia", grupo == "RENT_MKT") |>
    select(anio, referencia = n_hogares)
  universo <- h |>
    filter(tenencia == 3L) |>
    count(anio, name = "calculado") |>
    full_join(ref, by = "anio") |>
    transmute(id = "carga_ecv_universo", anio, detalle = "inquilinos a precio de mercado frente a los del 22",
              calculado, referencia)
  regiones <- h |>
    group_by(anio) |>
    summarise(calculado = sum(!region %in% ccaa$nuts2), .groups = "drop") |>
    transmute(id = "carga_ecv_regiones", anio, detalle = "hogares sin comunidad", calculado, referencia = 0)
  largo <- tidyr::pivot_longer(carga, c(carga_media, sobre_umbral), names_to = "medida", values_to = "valor")
  rango <- tibble::tibble(id = "carga_ecv_rango", anio = NA_integer_, detalle = "cifras fuera de 0 a 100",
                          calculado = sum(is.na(largo$valor) | largo$valor < 0 | largo$valor > 100), referencia = 0)
  cuota <- hogares |>
    filter(tenencia == 2L, !is.na(peso_hogar), !is.na(renta_disponible)) |>
    group_by(anio) |>
    summarise(calculado = 100 * mean(is.na(cuota_hipoteca_mes) | cuota_hipoteca_mes <= 0), .groups = "drop") |>
    transmute(id = "carga_ecv_cuota", anio, detalle = "% de hipotecados sin cuota declarada", calculado, referencia = 0)
  salto <- largo |>
    filter(ambito == "ES") |>
    arrange(tenencia, medida, anio) |>
    group_by(tenencia, medida) |>
    mutate(calculado = valor - lag(valor)) |>
    ungroup() |>
    filter(!is.na(calculado)) |>
    transmute(id = "carga_ecv_salto", anio, detalle = paste0("Espa\u00f1a, ", medida, ", tenencia ", tenencia),
              calculado, referencia = 0)
  fiabilidad <- largo |>
    filter(ambito != "ES", fiabilidad_eusilc(n) == "baja") |>
    transmute(id = "carga_ecv_fiabilidad", anio, detalle = paste0(ambito, ", ", medida, ", tenencia ", tenencia, " (n = ", n, ")"),
              calculado = 1, referencia = 0)
  bind_rows(universo, regiones, rango, cuota, salto, fiabilidad)
}
