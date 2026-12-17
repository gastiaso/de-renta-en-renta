# Indicadores 50 a 53 (decisiones del autor, 16-dic-2026): vivienda protegida del boletín del MIVAU
# (lectura en R/fuente_mivau_vivienda_protegida.R) y padrón del INE (R/fuente_ine_padron.R). España,
# comunidades y provincias.
#   50 calificaciones_protegidas: viviendas protegidas con calificación definitiva en el año (planes
#      estatales y autonómicos, todos los regímenes) por 10.000 habitantes del padrón a 1 de enero de
#      ese año; 1996 y de 1998 en adelante (sin padrón de 1997). Al lado, las calificaciones
#      definitivas y las provisionales del año (corte «vivienda_protegida»).
#   51 calificaciones_protegidas_alquiler: lo mismo, solo las de alquiler sin opción a compra, desde
#      2014 (el año, la suma de sus doce meses). Al lado, definitivas y provisionales.
#   52 protegidas_terminadas: % de las viviendas terminadas del año que son protegidas: calificaciones
#      definitivas / (definitivas + viviendas libres terminadas), desde 1991. Al lado, las terminadas.
#   53 rehabilitacion_protegida: viviendas con aprobación definitiva de rehabilitación protegida por
#      10.000 habitantes, desde 2011. Al lado, el número.
# Un territorio y año que el Ministerio da como «ND» en la tabla anual de calificaciones no tiene
# cifra en la de alquiler aunque esta, que es mensual, traiga ceros (Canarias en 2024): el alquiler
# es una parte de esas calificaciones. En la rehabilitación, el País Vasco lleva la nota «Datos no
# recogidos» y ceros de 2011 a 2016: en los años en que la comunidad suma 0, ni ella ni sus
# provincias tienen cifra. Sin cifra, «ausente».

VPROT_INDICADORES <- c(definitivas = "calificaciones_protegidas", alquiler = "calificaciones_protegidas_alquiler",
                       terminadas = "protegidas_terminadas", rehabilitacion = "rehabilitacion_protegida")
VPROT_CORTE <- "vivienda_protegida"
VPROT_POR_HABITANTES <- 10000
VPROT_ANIOS <- list(definitivas = 1991:2025, alquiler = 2014:2025, terminadas = 1991:2025, rehabilitacion = 2011:2025)
VPROT_SIN_RECOGER <- c(ccaa = "16", provincias = "01;20;48")   # País Vasco: rehabilitación «no recogida»

vprot_redondear <- function(x) redondear_con_na(x, function(v) as.numeric(sprintf("%.2f", v)))
vprot_tasa <- function(n, poblacion) {
  vprot_redondear(dplyr::if_else(!is.na(poblacion) & poblacion > 0, VPROT_POR_HABITANTES * n / poblacion, NA_real_))
}

# Cifras de los cuatro indicadores, una fila por territorio y año: los números de cada tabla, la
# población y las tasas. `codificadas`: leer_mivau_vivienda_protegida()$codificadas; `padron`:
# padron_territorios().
vprot_cifras <- function(codificadas, padron) {
  tabla <- function(k) dplyr::rename(codificadas[[k]], !!k := valor)
  claves <- c("nivel", "geo_id", "anio")
  x <- Reduce(function(a, b) dplyr::full_join(a, b, by = claves),
              lapply(c("provisionales", "definitivas", "alquiler_provisionales", "alquiler_definitivas",
                       "rehabilitacion", "libres_terminadas"), tabla))
  nd <- function(anual) anual %in% NA & x$anio %in% VPROT_ANIOS$definitivas
  sin_recoger <- x$anio[x$nivel == "ccaa" & x$geo_id == VPROT_SIN_RECOGER[["ccaa"]] & x$rehabilitacion %in% 0]
  pv <- (x$nivel == "ccaa" & x$geo_id == VPROT_SIN_RECOGER[["ccaa"]]) |
    (x$nivel == "provincia" & x$geo_id %in% strsplit(VPROT_SIN_RECOGER[["provincias"]], ";")[[1]])
  x |>
    dplyr::mutate(alquiler_provisionales = dplyr::if_else(nd(provisionales), NA_real_, alquiler_provisionales),
                  alquiler_definitivas = dplyr::if_else(nd(definitivas), NA_real_, alquiler_definitivas),
                  rehabilitacion = dplyr::if_else(pv & anio %in% sin_recoger, NA_real_, rehabilitacion)) |>
    dplyr::left_join(dplyr::select(padron, dplyr::all_of(claves), poblacion), by = claves) |>
    dplyr::mutate(terminadas = definitivas + libres_terminadas,
                  tasa_definitivas = vprot_tasa(definitivas, poblacion),
                  tasa_alquiler = vprot_tasa(alquiler_definitivas, poblacion),
                  peso_terminadas = vprot_redondear(dplyr::if_else(terminadas > 0, 100 * definitivas / terminadas, NA_real_)),
                  tasa_rehabilitacion = vprot_tasa(rehabilitacion, poblacion)) |>
    dplyr::arrange(nivel, geo_id, anio)
}

# Filas de la tabla larga: el indicador (corte total) y, al lado, sus números (corte
# vivienda_protegida), en los años de VPROT_ANIOS; las tasas, solo en los años con padrón.
VPROT_FILAS <- list(
  definitivas = list(valor = "tasa_definitivas", fuente = "calculo_propio", padron = TRUE,
                     al_lado = c(definitivas = "definitivas", provisionales = "provisionales")),
  alquiler = list(valor = "tasa_alquiler", fuente = "calculo_propio", padron = TRUE,
                  al_lado = c(definitivas = "alquiler_definitivas", provisionales = "alquiler_provisionales")),
  terminadas = list(valor = "peso_terminadas", fuente = "mivau_vivienda_protegida", padron = FALSE,
                    al_lado = c(terminadas = "terminadas")),
  rehabilitacion = list(valor = "tasa_rehabilitacion", fuente = "calculo_propio", padron = TRUE,
                        al_lado = c(aprobaciones = "rehabilitacion")))

armonizar_vivienda_protegida <- function(cifras, version) {
  filas <- lapply(names(VPROT_FILAS), function(k) {
    f <- VPROT_FILAS[[k]]
    d <- cifras |> dplyr::filter(anio %in% VPROT_ANIOS[[k]])
    if (f$padron) d <- dplyr::filter(d, !is.na(poblacion))
    total <- dplyr::transmute(d, geo_id, nivel, anio = as.integer(anio), indicador = VPROT_INDICADORES[[k]],
                              corte = "total", grupo = "total", valor = .data[[f$valor]], fuente = f$fuente)
    lado <- dplyr::bind_rows(lapply(names(f$al_lado), function(g) {
      dplyr::transmute(d, geo_id, nivel, anio = as.integer(anio), indicador = VPROT_INDICADORES[[k]],
                       corte = VPROT_CORTE, grupo = g, valor = .data[[f$al_lado[[g]]]], fuente = "mivau_vivienda_protegida")
    }))
    dplyr::bind_rows(total, lado)
  })
  dplyr::bind_rows(filas) |>
    dplyr::mutate(estado = dplyr::if_else(is.na(valor), "ausente", "dato"), geo_ref = "2021", version = version) |>
    dplyr::arrange(indicador, nivel, geo_id, anio, corte, grupo) |>
    dplyr::select(dplyr::all_of(COLUMNAS_TABLA_LARGA))
}

# Referencias de la compuerta: cifras de las tablas del Ministerio (boletín consultado el 16-dic-2026,
# ficheros del 9-10-2026) y del INE. Las calificaciones de 1991 y las de alquiler de 2025 se leen
# en tablas distintas de las que dan las del indicador 50 en esos años, y el % de 2025, de dos tablas.
VPROT_REFERENCIAS <- tibble::tribble(
  ~id, ~nivel, ~geo_id, ~anio, ~cifra, ~referencia, ~detalle,
  "vprot_referencias", "nacional", "00", 1991L, "provisionales", 57640, "Espa\u00f1a 1991, calificaciones provisionales",
  "vprot_referencias", "nacional", "00", 1991L, "definitivas", 44514, "Espa\u00f1a 1991, calificaciones definitivas",
  "vprot_referencias", "nacional", "00", 2025L, "alquiler_provisionales", 5651, "Espa\u00f1a 2025, alquiler sin opci\u00f3n a compra, provisionales",
  "vprot_referencias", "nacional", "00", 2025L, "alquiler_definitivas", 4151, "Espa\u00f1a 2025, alquiler sin opci\u00f3n a compra, definitivas",
  "vprot_referencias", "ccaa", "13", 2025L, "alquiler_provisionales", 1681, "Comunidad de Madrid 2025, alquiler, provisionales",
  "vprot_referencias", "ccaa", "13", 2025L, "alquiler_definitivas", 783, "Comunidad de Madrid 2025, alquiler, definitivas",
  "vprot_referencias", "nacional", "00", 2025L, "peso_terminadas", 13.73, "Espa\u00f1a 2025, % de protegidas en las terminadas")
# Viviendas por 10.000 habitantes y año: fuera, aviso. La rehabilitación protegida pasa de 180 en
# Bizkaia en 2022 (rehabilitación de edificios enteros).
VPROT_RANGO_TASA <- list(calificaciones_protegidas = c(0, 150), calificaciones_protegidas_alquiler = c(0, 50),
                         rehabilitacion_protegida = c(0, 250))

# Compuerta (inventario/referencias_validacion.csv):
#   vprot_nombres (bloqueo): nombres del Ministerio sin código del INE;
#   vprot_meses (bloqueo): por año, territorios en que la suma de los doce meses de 31202000 y
#     31205000 no es la cifra anual de 31303000 y 31306000;
#   vprot_suma (bloqueo): por tabla, territorios y años en que una comunidad de varias provincias o
#     España no es la suma de sus provincias (cuando todas tienen cifra);
#   vprot_referencias (bloqueo): VPROT_REFERENCIAS;
#   vprot_padron (bloqueo): diferencia máxima entre la población de España del INE (hasta 2021) y la
#     suma de las provincias, y años con calificaciones sin población (salvo 1991 a 1995 y 1997);
#   vprot_nd (alerta): territorios y años sin cifra, en una fila: «ND» en la tabla anual (también
#     en la de alquiler) o rehabilitación no recogida;
#   vprot_cobertura (bloqueo): por indicador, años sin las 52 provincias, las 19 comunidades y España;
#   vprot_rango (alerta): tasas fuera de VPROT_RANGO_TASA.
comprobar_vivienda_protegida <- function(vp, cifras, padron_bruto, larga, territorios, referencias = VPROT_REFERENCIAS) {
  sin <- nombres_sin_codigo_mivau(vp$casados, "vprot_nombres")
  cod <- vp$codificadas
  meses <- dplyr::bind_rows(lapply(list(c("provisionales", "provisionales_mes"), c("definitivas", "definitivas_mes")), function(p) {
    dplyr::inner_join(cod[[p[1]]], cod[[p[2]]], by = c("nivel", "geo_id", "anio"), suffix = c("_a", "_m")) |>
      dplyr::filter(!is.na(valor_a), !is.na(valor_m))
  })) |>
    dplyr::group_by(anio) |>
    dplyr::summarise(calculado = sum(valor_a != valor_m), .groups = "drop") |>
    dplyr::transmute(id = "vprot_meses", anio, detalle = "territorios con meses que no suman el a\u00f1o", calculado, referencia = 0)
  prov <- territorios |> dplyr::filter(nivel == "provincia") |> dplyr::select(geo_id = codigo, ccaa = superior)
  varias <- prov |> dplyr::count(ccaa) |> dplyr::filter(n > 1)
  suma <- dplyr::bind_rows(lapply(c("provisionales", "definitivas", "alquiler_provisionales", "alquiler_definitivas",
                                    "rehabilitacion", "libres_terminadas"), function(k) {
    p <- cod[[k]] |> dplyr::filter(nivel == "provincia") |> dplyr::inner_join(prov, by = "geo_id")
    arriba <- dplyr::bind_rows(
      p |> dplyr::filter(ccaa %in% varias$ccaa) |> dplyr::group_by(nivel = "ccaa", geo_id = ccaa, anio),
      p |> dplyr::group_by(nivel = "nacional", geo_id = "00", anio)) |>
      dplyr::summarise(suma = sum(valor), .groups = "drop") |>
      dplyr::inner_join(cod[[k]], by = c("nivel", "geo_id", "anio")) |>
      dplyr::filter(!is.na(suma), !is.na(valor))
    tibble::tibble(id = "vprot_suma", anio = NA_integer_, detalle = paste0(FICHEROS_MIVAU_VPROT[[k]], " (", k, ")"),
                   calculado = sum(arriba$valor != arriba$suma), referencia = 0)
  }))
  refs <- referencias |>
    dplyr::rowwise() |>
    dplyr::mutate(calculado = {
      v <- cifras[[cifra]][cifras$nivel == nivel & cifras$geo_id == geo_id & cifras$anio == anio]
      if (length(v) == 1L) v else NA_real_
    }) |>
    dplyr::ungroup() |>
    dplyr::transmute(id, anio, detalle, calculado, referencia)
  esp <- padron_espana(padron_bruto, territorios)
  anios_sin <- cifras |>
    dplyr::filter(nivel == "nacional", !is.na(definitivas), is.na(poblacion), !anio %in% c(1991:1995, 1997L))
  padron <- tibble::tibble(
    id = "vprot_padron", anio = NA_integer_,
    detalle = c(sprintf("Espa\u00f1a del INE (%d-%d) menos la suma de las provincias", min(esp$anio), max(esp$anio)),
                "a\u00f1os con calificaciones y sin poblaci\u00f3n"),
    calculado = c(if (nrow(esp)) max(abs(esp$ine - esp$suma)) else NA_real_, nrow(anios_sin)), referencia = 0)
  nd <- cifras |>
    dplyr::filter(anio %in% VPROT_ANIOS$definitivas,
                  is.na(definitivas) | is.na(provisionales) | (anio %in% VPROT_ANIOS$rehabilitacion & is.na(rehabilitacion))) |>
    dplyr::arrange(nivel, geo_id, anio) |>
    dplyr::group_by(nivel, geo_id) |>
    dplyr::summarise(n = dplyr::n(), anios = paste(range(anio), collapse = "-"), .groups = "drop") |>
    dplyr::summarise(calculado = sum(n), detalle = paste("territorios y a\u00f1os sin cifra (ND o no recogida):",
                                                         paste0(nivel, " ", geo_id, " (", anios, ")", collapse = ", "))) |>
    dplyr::transmute(id = "vprot_nd", anio = NA_integer_, detalle, calculado, referencia = 0)
  esperado <- c(nacional = 1L, ccaa = 19L, provincia = 52L)
  cobertura <- larga |>
    dplyr::filter(corte == "total") |>
    dplyr::count(indicador, anio, nivel) |>
    dplyr::mutate(falta = pmax(0L, esperado[nivel] - n)) |>
    dplyr::group_by(indicador) |>
    dplyr::summarise(calculado = sum(falta), .groups = "drop") |>
    dplyr::transmute(id = "vprot_cobertura", anio = NA_integer_, detalle = indicador, calculado, referencia = 0)
  minimo <- vapply(VPROT_RANGO_TASA, `[`, 0, 1)
  maximo <- vapply(VPROT_RANGO_TASA, `[`, 0, 2)
  rango <- larga |>
    dplyr::filter(corte == "total", indicador %in% names(VPROT_RANGO_TASA), !is.na(valor),
                  valor < minimo[indicador] | valor > maximo[indicador]) |>
    dplyr::transmute(id = "vprot_rango", anio, detalle = paste(indicador, nivel, geo_id, valor), calculado = 1, referencia = 0)
  if (!nrow(rango)) rango <- tibble::tibble(id = "vprot_rango", anio = NA_integer_, detalle = "todas dentro", calculado = 0, referencia = 0)
  if (!nrow(nd) || is.na(nd$calculado)) nd <- tibble::tibble(id = "vprot_nd", anio = NA_integer_, detalle = "ninguno", calculado = 0, referencia = 0)
  dplyr::bind_rows(sin, meses, suma, refs, padron, nd, cobertura, rango) |>
    dplyr::mutate(calculado = as.numeric(calculado), referencia = as.numeric(referencia))
}
