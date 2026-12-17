# Indicadores 54 y 55 (decisiones del autor, 17-dic-2026): parque público de vivienda en alquiler en
# 2023, del Boletín especial Vivienda social 2024 del MIVAU (lectura en
# R/fuente_mivau_vivienda_social.R). Cada titular por separado: la cifra de una comunidad no
# incluye las viviendas de sus ayuntamientos.
#   54 parque_autonomico_alquiler: viviendas de titularidad de la comunidad o ciudad autónoma y sus
#      entes dependientes en régimen de arrendamiento (tabla 2.2, columna 1: titularidad pública y
#      colaboración público-privada), por 10.000 habitantes del padrón a 1 de enero de 2023
#      (R/fuente_ine_padron.R). Comunidades y España (la fila «TOTAL», su suma).
#   55 parque_municipal_alquiler: lo mismo, de titularidad del ayuntamiento (tabla 2.8), por 10.000
#      habitantes de la población de 2023 que da la tabla. Municipios de más de 20.000 habitantes
#      con cifra; los que no respondieron en 2023 repiten la del boletín de 2020 y van marcados: al
#      lado, el número de viviendas va en el grupo «parque_2020» y no en «parque». Ceuta y Melilla
#      salen en las dos tablas con las mismas cifras.

VSOCIAL_INDICADORES <- c(autonomico = "parque_autonomico_alquiler", municipal = "parque_municipal_alquiler")
VSOCIAL_RANGO <- c(0, 600)   # viviendas por 10.000 habitantes: fuera, aviso

# Filas de la tabla larga de los dos indicadores. `cod`: codificar_mivau_vivienda_social();
# `padron`: padron_territorios() (comunidades y España en 2023).
armonizar_vivienda_social <- function(cod, padron, version, anio = VSOCIAL_ANIO) {
  pob <- padron |> dplyr::filter(anio == .env$anio) |> dplyr::select(nivel, geo_id, poblacion)
  cc <- cod$ccaa |>
    dplyr::filter(!is.na(geo_id)) |>
    dplyr::left_join(pob, by = c("nivel", "geo_id"))
  mu <- cod$municipios |> dplyr::filter(!is.na(geo_id), !is.na(arrendamiento))
  fila <- function(d, indicador, corte, grupo, valor, fuente) {
    tibble::tibble(geo_id = d$geo_id, nivel = d$nivel, anio = as.integer(anio), indicador = indicador, corte = corte,
                   grupo = grupo, valor = valor, fuente = fuente)
  }
  mu$nivel <- rep("municipio", nrow(mu))
  dplyr::bind_rows(
    fila(cc, VSOCIAL_INDICADORES[["autonomico"]], "total", "total", vprot_tasa(cc$arrendamiento, cc$poblacion), "calculo_propio"),
    fila(cc, VSOCIAL_INDICADORES[["autonomico"]], VPROT_CORTE, "parque", cc$arrendamiento, "mivau_vivienda_social"),
    fila(mu, VSOCIAL_INDICADORES[["municipal"]], "total", "total", vprot_tasa(mu$arrendamiento, mu$poblacion), "mivau_vivienda_social"),
    fila(mu, VSOCIAL_INDICADORES[["municipal"]], VPROT_CORTE, ifelse(mu$boletin_2020, "parque_2020", "parque"), mu$arrendamiento,
         "mivau_vivienda_social")) |>
    dplyr::mutate(estado = dplyr::if_else(is.na(valor), "ausente", "dato"), geo_ref = "2021", version = version) |>
    dplyr::arrange(indicador, nivel, geo_id, corte, grupo) |>
    dplyr::select(dplyr::all_of(COLUMNAS_TABLA_LARGA))
}

# Referencias de la compuerta: cifras del boletín (tablas 2.2 y 2.8), leídas el 17-dic-2026.
VSOCIAL_REFERENCIAS <- tibble::tribble(
  ~detalle, ~referencia,
  "Espa\u00f1a, parque auton\u00f3mico en arrendamiento (tabla 2.2)", 196842,
  "Espa\u00f1a, parque auton\u00f3mico total (tabla 2.2)", 251937,
  "Madrid, parque municipal en arrendamiento (tabla 2.8)", 9082,
  "Barcelona, parque municipal en arrendamiento (tabla 2.8)", 8520,
  "Bilbao, parque municipal en arrendamiento (tabla 2.8)", 4223,
  "municipios de la tabla 2.8", 411,
  "municipios con cifra (2023 o bolet\u00edn de 2020)", 183,
  "viviendas en arrendamiento de los municipios con cifra", 61447)

# Compuerta (inventario/referencias_validacion.csv):
#   vsocial_nombres (bloqueo): comunidades y municipios con cifra sin código del INE;
#   vsocial_filas (bloqueo): filas de las dos tablas cuyas columnas no suman (1.1 + 1.2 = 1 y
#     1 + 2 + 3 + 4 = total), o con cifras que no se han podido leer;
#   vsocial_total (bloqueo): columnas en que la fila «TOTAL» de la tabla 2.2 no es la suma de las
#     comunidades;
#   vsocial_referencias (bloqueo): VSOCIAL_REFERENCIAS;
#   vsocial_poblacion (bloqueo): comunidades y España sin población de 2023;
#   vsocial_rango (alerta): tasas fuera de VSOCIAL_RANGO.
comprobar_vivienda_social <- function(leido, cod, larga, referencias = VSOCIAL_REFERENCIAS) {
  sin <- nombres_sin_codigo_mivau(cod$casados, "vsocial_nombres")
  mal_fila <- function(x) {
    a <- !is.na(x$publica) & !is.na(x$colaboracion) & x$publica + x$colaboracion != x$arrendamiento
    b <- rowSums(cbind(x$arrendamiento, x$opcion_compra, x$venta, x$otras), na.rm = TRUE) != x$total
    sum(a | b | is.na(x$total))
  }
  mu <- leido$municipios[leido$municipios$responde, ]
  filas <- tibble::tibble(id = "vsocial_filas", anio = VSOCIAL_ANIO, detalle = c("tabla 2.2", "tabla 2.8"),
                          calculado = c(mal_fila(leido$ccaa), mal_fila(mu)), referencia = 0)
  cc <- leido$ccaa[leido$ccaa$nombre != "TOTAL", VSOCIAL_COLUMNAS]
  tot <- leido$ccaa[leido$ccaa$nombre == "TOTAL", VSOCIAL_COLUMNAS]
  total <- tibble::tibble(id = "vsocial_total", anio = VSOCIAL_ANIO, detalle = "columnas de TOTAL distintas de la suma (tabla 2.2)",
                          calculado = if (nrow(tot) == 1L) sum(colSums(cc, na.rm = TRUE) != unlist(tot)) else NA_real_, referencia = 0)
  arr_mun <- function(n) {
    v <- mu$arrendamiento[mu$municipio == n]
    if (length(v) == 1L) v else NA_real_
  }
  calc <- c(if (nrow(tot) == 1L) tot$arrendamiento else NA_real_, if (nrow(tot) == 1L) tot$total else NA_real_,
            arr_mun("Madrid"), arr_mun("Barcelona"), arr_mun("Bilbao"), nrow(leido$municipios), nrow(mu),
            sum(mu$arrendamiento, na.rm = TRUE))
  refs <- dplyr::transmute(referencias, id = "vsocial_referencias", anio = VSOCIAL_ANIO, detalle, calculado = calc, referencia)
  aut <- larga[larga$indicador == VSOCIAL_INDICADORES[["autonomico"]] & larga$corte == "total", ]
  pob <- tibble::tibble(id = "vsocial_poblacion", anio = VSOCIAL_ANIO, detalle = "comunidades y Espa\u00f1a sin tasa",
                        calculado = sum(is.na(aut$valor)) + (20L - nrow(aut)), referencia = 0)
  t_ <- larga[larga$corte == "total" & !is.na(larga$valor), ]
  fuera <- t_[t_$valor < VSOCIAL_RANGO[1] | t_$valor > VSOCIAL_RANGO[2], ]
  rango <- if (nrow(fuera)) {
    tibble::tibble(id = "vsocial_rango", anio = VSOCIAL_ANIO, detalle = paste(fuera$indicador, fuera$nivel, fuera$geo_id, fuera$valor),
                   calculado = 1, referencia = 0)
  } else tibble::tibble(id = "vsocial_rango", anio = VSOCIAL_ANIO, detalle = "todas dentro", calculado = 0, referencia = 0)
  dplyr::bind_rows(sin, filas, total, refs, pob, rango) |>
    dplyr::mutate(calculado = as.numeric(calculado), referencia = as.numeric(referencia))
}
