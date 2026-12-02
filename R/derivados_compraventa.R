# Indicadores derivados de compraventa (F4; plan §5 C):
#   16 anios_salario_compra: valor tasado por m² × superficie tipo (80 m²) / salario medio anual
#      bruto por asalariado (indicador 7, AEAT), en años;
#   17 esfuerzo_hipotecario: cuota del primer año de una hipoteca francesa sobre el 80 % del valor
#      de la vivienda tipo, al tipo de los préstamos nuevos para vivienda del Banco de España del año
#      (D_IMVTIPLV, media de sus doce meses), dividida entre la renta neta media por hogar del ADRH
#      (indicador 2), en % (plan §11, pregunta 45 d y e revisadas, 10-nov-2026). Desde la revisión del
#      18-nov-2026 (decisión del autor: copiar los supuestos del esfuerzo teórico del Banco de
#      España), la vivienda tipo y el plazo son los del Banco (`terminos_17`): superficie media de las
#      compraventas de vivienda de Registradores en España, media de tres años
#      (compraventa_superficie_registradores()), y plazo medio de las hipotecas nuevas, media de doce
#      trimestres (compraventa_plazo_bde()). La renta sigue siendo la neta: el Banco usa la renta
#      bruta disponible (después de impuestos), y la neta del ADRH es la que más se le parece; el
#      Banco toma la del hogar mediano y aquí es la media (no hay mediana por hogar en el ADRH), así
#      que el atlas queda por debajo (compraventa_esfuerzo_bde(), alerta). Sin `terminos_17`, 80 m² y
#      25 años (supuestos superficie_compra y plazo_hipoteca). Sin `renta_hogar`, el salario del 16.
# El precio es el valor tasado del MIVAU (indicador 12): las webs del Notariado reservan sus
# derechos y piden autorización expresa (inventario/fuentes.csv, notariado), y el 11 sale de
# Registradores, por provincia. Niveles: municipio (de más de 25.000 habitantes,
# con el salario de su provincia), provincia, comunidad y España, con el salario publicado en ese
# nivel; sin salario (País Vasco y Navarra, domicilio fiscal foral), «ausente». Mismo año en los
# dos términos (regla 4). Términos redondeados como se publican (termino_publicado(); el tipo, con
# sus dos decimales). Estado, el peor de sus términos (peor_estado(), R/derivados.R).

# Supuestos de la compraventa: inventario/supuestos.csv (R/comun_supuestos.R, tarea 48).
SUPERFICIE_COMPRA <- supuesto("superficie_compra")        # superficie de la vivienda tipo, en m2 (plan, 5 C)
FINANCIACION_COMPRA <- supuesto("financiacion_compra")    # parte del valor financiada
PLAZO_HIPOTECA <- supuesto("plazo_hipoteca")           # en anios

# Cuota mensual de un préstamo francés: capital, tipo anual en % y plazo en años.
cuota_hipoteca <- function(capital, tipo_anual, anios = PLAZO_HIPOTECA) {
  r <- tipo_anual / 100 / 12
  n <- anios * 12
  ifelse(r == 0, capital / n, capital * r / (1 - (1 + r)^(-n)))
}

# Salario medio anual bruto (indicador 7, total) desde filas en formato de la tabla larga:
# nivel, geo_id, anio, salario y su estado.
salario_referencia <- function(larga_salarios) {
  larga_salarios |>
    dplyr::filter(indicador == "salario_medio", corte == "total") |>
    dplyr::transmute(nivel, geo_id, anio, salario = termino_publicado(valor), e_salario = estado)
}

# Tipo de interés del 17 (pregunta 45 e): el de los préstamos nuevos para adquisición de vivienda de
# los hogares del Banco de España (D_IMVTIPLV, serie tipo_prestamos de series_bde, R/fuente_bde.R),
# el mismo con que calcula su esfuerzo teórico. Año: media simple de sus doce meses, a dos decimales
# (como los publica) con los empates hacia arriba sobre la cifra decimal (la media de 2024 es
# exactamente 3,465: 3,47, y no el 3,46 de sprintf(); decisión del autor, 11-nov-2026, plan §11,
# pregunta 59 b); sin los doce meses, el año no entra.
compraventa_tipo_bde <- function(series_bde, serie = "tipo_prestamos") {
  d <- series_bde[series_bde$serie == serie & !is.na(series_bde$valor), ]
  d |>
    dplyr::group_by(anio) |>
    dplyr::summarise(n = dplyr::n(), tipo = mean(valor), .groups = "drop") |>
    dplyr::filter(n == 12L) |>
    dplyr::transmute(anio = as.integer(anio), tipo = redondear_empate_arriba(tipo, 2L)) |>
    dplyr::arrange(anio)
}

# Renta neta media por hogar del ADRH (indicador 2), denominador del 17 (pregunta 45 d): en el
# municipio, la cifra publicada («dato»); en la provincia, la comunidad y España, la cifra que
# publica el INE en su tabla de totales (53689, `publicada`: leer_ine_adrh_totales() con «Renta
# neta media por hogar»), también «dato» (regla 1: hay cifra publicada y manda, 11-nov-2026). Donde
# el INE no la publica (territorios forales antes de entrar enteros en el ADRH: Navarra de 2015 a
# 2020, Álava de 2015 a 2019 y Gipuzkoa en 2015, y con ellos su comunidad y España), la provincia y
# la comunidad quedan «ausente», sin cifra: su cobertura municipal es parcial (Navarra de 2017 a
# 2019, unos 60 de sus 272 municipios); España sigue con la media de sus municipios, «estimado»
# (decisión del autor, 11-nov-2026). Sin `publicada`, en los tres niveles, la media de sus
# municipios ponderada por sus hogares (suma de los de sus secciones: población / tamaño medio del
# hogar), «estimado». `renta_adrh`: leer_ine_adrh_renta(); `pesos`: pesos_adrh(); `territorios`:
# territorios_2021 (comunidad de cada provincia).
compraventa_renta_hogar <- function(renta_adrh, pesos, territorios, publicada = NULL) {
  mun <- renta_adrh |>
    dplyr::filter(nivel == "municipio", indicador == "renta_hogar", !is.na(valor)) |>
    dplyr::transmute(anio, municipio = codigo, renta = valor)
  hog <- pesos |>
    dplyr::filter(!is.na(hogares)) |>
    dplyr::mutate(municipio = substr(seccion, 1, 5)) |>
    dplyr::group_by(anio, municipio) |>
    dplyr::summarise(hogares = sum(hogares), .groups = "drop")
  prov <- territorios[territorios$nivel == "provincia", c("codigo", "superior")]
  m <- dplyr::inner_join(mun, hog, by = c("anio", "municipio")) |>
    dplyr::filter(hogares > 0) |>
    dplyr::mutate(provincia = substr(municipio, 1, 2), ccaa = prov$superior[match(provincia, prov$codigo)], nacional = "00")
  agregar <- function(clave, nivel) {
    m |>
      dplyr::filter(!is.na(.data[[clave]])) |>
      dplyr::group_by(anio, geo_id = .data[[clave]]) |>
      dplyr::summarise(renta = sum(renta * hogares) / sum(hogares), .groups = "drop") |>
      dplyr::mutate(nivel = nivel, e_renta = "estimado")
  }
  superiores <- dplyr::bind_rows(agregar("provincia", "provincia"), agregar("ccaa", "ccaa"), agregar("nacional", "nacional")) |>
    dplyr::mutate(anio = as.integer(anio))
  if (!is.null(publicada)) {
    p <- publicada |>
      dplyr::filter(estado == "dato", !is.na(valor), nivel %in% c("provincia", "ccaa", "nacional")) |>
      dplyr::transmute(nivel, geo_id = codigo, anio = as.integer(anio), publicada = valor)
    superiores <- dplyr::full_join(superiores, p, by = c("nivel", "geo_id", "anio")) |>
      dplyr::mutate(e_renta = dplyr::case_when(!is.na(publicada) ~ "dato", nivel == "nacional" ~ e_renta,
                                               TRUE ~ "ausente"),
                    renta = dplyr::if_else(e_renta %in% "ausente", NA_real_, dplyr::coalesce(publicada, renta))) |>
      dplyr::select(-publicada)
  }
  dplyr::bind_rows(
    dplyr::transmute(mun, nivel = "municipio", geo_id = municipio, anio = as.integer(anio), renta, e_renta = "dato"),
    superiores
  ) |>
    dplyr::transmute(nivel, geo_id, anio = as.integer(anio), renta, e_renta)
}

# Compuerta de la renta por hogar publicada (tabla 53689 del ADRH) frente a la media de los
# municipios ponderada por hogares (inventario/referencias_validacion.csv):
#   compraventa_renta_cobertura (bloqueo): por año, provincias, comunidades o España que faltan en
#     la tabla (con cifra o sin ella) y filas repetidas. Las filas sin cifra cuentan como presentes:
#     ahí la provincia y la comunidad dejan el 17 «ausente» y España sigue con la media de sus
#     municipios, «estimado» (compraventa_renta_hogar(); decisión del autor, 11-nov-2026);
#   compraventa_renta_publicada (bloqueo, ±0,5 %): por año y nivel, mediana de la desviación
#     absoluta entre la media agregada y la publicada (prueba la lectura y el casado de nombres);
#   compraventa_renta_publicada_detalle (alerta, ±1 %): cada territorio y año (la diferencia
#     esperable: hogares aproximados, municipios sin cifra y el redondeo del tamaño del hogar).
comprobar_renta_hogar_publicada <- function(renta_adrh, pesos, territorios, publicada) {
  agregada <- compraventa_renta_hogar(renta_adrh, pesos, territorios) |> dplyr::filter(nivel != "municipio")
  esperados <- dplyr::bind_rows(
    tibble::tibble(nivel = "provincia", codigo = territorios$codigo[territorios$nivel == "provincia"]),
    tibble::tibble(nivel = "ccaa", codigo = territorios$codigo[territorios$nivel == "ccaa"]),
    tibble::tibble(nivel = "nacional", codigo = "00"))
  anios <- sort(unique(agregada$anio))
  cobertura <- dplyr::bind_rows(lapply(anios, function(a) {
    q <- publicada[publicada$anio == a, ]
    faltan <- nrow(dplyr::anti_join(esperados, q, by = c("nivel", "codigo")))
    tibble::tibble(id = "compraventa_renta_cobertura", anio = as.integer(a),
                   detalle = "provincias, comunidades o Espa\u00f1a que faltan y filas repetidas",
                   calculado = as.numeric(faltan + sum(duplicated(q[c("nivel", "codigo")]))), referencia = 0)
  }))
  j <- agregada |>
    dplyr::inner_join(publicada |> dplyr::filter(estado == "dato", !is.na(valor)) |>
                        dplyr::transmute(nivel, geo_id = codigo, anio = as.integer(anio), publicada = valor),
                      by = c("nivel", "geo_id", "anio")) |>
    dplyr::mutate(desviacion = 100 * (renta / publicada - 1))
  resumen <- j |>
    dplyr::group_by(anio, detalle = nivel) |>
    dplyr::summarise(calculado = stats::median(abs(desviacion)), .groups = "drop") |>
    dplyr::transmute(id = "compraventa_renta_publicada", anio = as.integer(anio), detalle, calculado, referencia = 0)
  detalle <- j |>
    dplyr::transmute(id = "compraventa_renta_publicada_detalle", anio = as.integer(anio),
                     detalle = paste(nivel, geo_id), calculado = desviacion, referencia = 0)
  dplyr::bind_rows(cobertura, resumen, detalle)
}

# Superficie de la vivienda tipo del 17 (revisión del 18-nov-2026), como la del Banco de España:
# tamaño medio de las viviendas compraventadas de Registradores en España, aquí el importe medio por
# operación / el precio medio por m² del cuarto trimestre (que acumula el año), y de cada año la media
# de ese año y los dos anteriores (`anios_media`; sin los tres, NA). `registradores`: registradores_leer().
compraventa_superficie_registradores <- function(registradores, anios_media = 3L) {
  a <- registradores_anual(registradores)
  a <- a[a$nivel == "nacional" & !is.na(a$importe_medio) & !is.na(a$precio_m2) & a$precio_m2 > 0, ]
  a <- a[order(a$anio), ]
  s <- stats::setNames(a$importe_medio / a$precio_m2, a$anio)
  anios <- sort(unique(a$anio))
  tibble::tibble(anio = as.integer(anios), superficie = vapply(anios, function(t) {
    v <- s[as.character(seq(t - anios_media + 1L, t))]
    if (anyNA(v)) NA_real_ else redondear_empate_arriba(mean(v), 2L)
  }, numeric(1)))
}

# Plazo del 17 (revisión del 18-nov-2026), como el del Banco de España: plazo medio de las hipotecas
# nuevas (Registradores, serie plazo_hipotecas de series_bde), media de los doce trimestres que
# acaban en el cuarto del año; sin los doce, NA. El Banco lo publica en meses («Plazo medio de las
# hipotecas. Meses»; 294,58 de media en 2022–2024): se pasa a años, que es lo que pide
# cuota_hipoteca(). A dos decimales, con el empate hacia arriba (como el tipo del 17), igual que la
# superficie: round() va al par y el binario puede dejar un empate por debajo.
compraventa_plazo_bde <- function(series_bde, serie = "plazo_hipotecas", trimestres = 12L) {
  d <- series_bde[series_bde$serie == serie, ]
  if (!nrow(d)) return(tibble::tibble(anio = integer(), plazo = numeric()))
  d <- d[order(d$anio, d$subperiodo), ]
  clave <- d$anio * 4L + d$subperiodo
  anios <- sort(unique(d$anio[d$subperiodo == 4L]))
  tibble::tibble(anio = as.integer(anios), plazo = vapply(anios, function(t) {
    fin <- t * 4L + 4L
    v <- d$valor[match(seq(fin - trimestres + 1L, fin), clave)]
    if (anyNA(v)) NA_real_ else redondear_empate_arriba(mean(v) / 12, 2L)
  }, numeric(1)))
}

# Superficie y plazo del 17 por año (las dos funciones de arriba).
compraventa_terminos_17 <- function(superficie, plazo) {
  dplyr::full_join(superficie, plazo, by = "anio") |> dplyr::arrange(anio)
}

# Términos de los dos derivados: valor tasado de cada territorio y año, con el salario del mismo
# nivel (el municipio, el de su provincia), el tipo del año y, para el 17, la renta por hogar del
# mismo territorio (compraventa_renta_hogar(); sin ella, el salario) y, con `terminos_17`, la
# superficie y el plazo del año (sup17, plazo17; sin ellos, los supuestos).
terminos_compraventa <- function(larga_valor_tasado, larga_salarios, tipo, renta_hogar = NULL, terminos_17 = NULL,
                                 superficie = SUPERFICIE_COMPRA, plazo = PLAZO_HIPOTECA) {
  sal <- salario_referencia(larga_salarios)
  vt <- larga_valor_tasado |>
    dplyr::filter(indicador == "valor_tasado_m2", corte == "total") |>
    dplyr::transmute(geo_id, nivel, anio, valor_m2 = termino_publicado(valor), e_valor = estado,
                     nivel_sal = dplyr::if_else(nivel == "municipio", "provincia", nivel),
                     geo_sal = dplyr::if_else(nivel == "municipio", substr(geo_id, 1, 2), geo_id))
  vt |>
    dplyr::left_join(dplyr::rename(sal, nivel_sal = nivel, geo_sal = geo_id), by = c("nivel_sal", "geo_sal", "anio")) |>
    dplyr::left_join(dplyr::select(tipo, anio, tipo), by = "anio") |>
    (\(x) if (is.null(renta_hogar)) dplyr::mutate(x, renta = salario, e_renta = e_salario) else
      dplyr::left_join(x, dplyr::transmute(renta_hogar, nivel, geo_id, anio, renta = termino_publicado(renta), e_renta),
                       by = c("nivel", "geo_id", "anio")))() |>
    dplyr::mutate(e_renta = dplyr::coalesce(e_renta, "ausente")) |>
    (\(x) if (is.null(terminos_17)) dplyr::mutate(x, sup17 = superficie, plazo17 = plazo) else
      dplyr::left_join(x, dplyr::transmute(terminos_17, anio = as.integer(anio), sup17 = superficie, plazo17 = plazo),
                       by = "anio"))() |>
    dplyr::select(geo_id, nivel, anio, valor_m2, e_valor, salario, e_salario, tipo, renta, e_renta, sup17, plazo17)
}

# Los dos derivados en el formato de la tabla larga, en los años con salario (los demás no entran).
# El 17, además, solo en los años con renta del hogar: el ADRH sale casi un año después que los
# salarios de la AEAT, y sin ella el último año entraría entero «ausente» (y su mapa abriría vacío).
armonizar_derivados_compraventa <- function(larga_valor_tasado, larga_salarios, tipo, renta_hogar = NULL,
                                            version_renta = NULL,
                                            superficie = SUPERFICIE_COMPRA, financiacion = FINANCIACION_COMPRA,
                                            plazo = PLAZO_HIPOTECA, terminos_17 = NULL) {
  t <- terminos_compraventa(larga_valor_tasado, larga_salarios, tipo, renta_hogar, terminos_17, superficie, plazo) |>
    dplyr::filter(anio %in% unique(salario_referencia(larga_salarios)$anio))
  version <- max(c(unique(larga_valor_tasado$version), unique(larga_salarios$version), version_renta))
  t <- t |> dplyr::mutate(estado = peor_estado(e_valor, e_salario), con = con_valor(estado))
  anios <- t |>
    dplyr::transmute(geo_id, nivel, anio, indicador = "anios_salario_compra",
                     valor = dplyr::if_else(con, valor_m2 * superficie / salario, NA_real_), estado)
  anios_renta <- if (is.null(renta_hogar)) unique(t$anio) else unique(renta_hogar$anio[!is.na(renta_hogar$renta)])
  esfuerzo <- t |>
    dplyr::filter(anio %in% anios_renta) |>
    dplyr::mutate(estado = dplyr::if_else(is.na(tipo) | is.na(sup17) | is.na(plazo17), "ausente", peor_estado(e_valor, e_renta)),
                  con = con_valor(estado)) |>
    dplyr::transmute(geo_id, nivel, anio, indicador = "esfuerzo_hipotecario",
                     valor = dplyr::if_else(con, 100 * 12 * cuota_hipoteca(financiacion * valor_m2 * sup17, tipo, plazo17) /
                                              renta, NA_real_), estado)
  dplyr::bind_rows(anios, esfuerzo) |>
    dplyr::mutate(corte = "total", grupo = "total", fuente = "calculo_propio", geo_ref = "2021", version = version) |>
    dplyr::select(dplyr::all_of(COLUMNAS_TABLA_LARGA))
}

# Rangos de la compuerta: fuera de [minimo, maximo], bloqueo; fuera de [aviso_min, aviso_max], alerta.
RANGOS_COMPRAVENTA <- tibble::tribble(
  ~indicador,             ~minimo, ~maximo, ~aviso_min, ~aviso_max,
  "anios_salario_compra",  0.5,     60,      2,          25,
  "esfuerzo_hipotecario",  1,       300,     5,          100
)

# Compuerta de los derivados de compraventa (inventario/referencias_validacion.csv):
#   compraventa_terminos (bloqueo): desviación máxima (%) por año e indicador entre cada cifra y la
#     recalculada con sus términos (la cuota, por la suma de los intereses y la amortización del primer mes);
#   compraventa_estado (bloqueo): cifras cuyo estado no es el peor de sus términos, o con valor y
#     estado sin valor (o al revés);
#   compraventa_rango (bloqueo) y compraventa_rango_detalle (alerta): RANGOS_COMPRAVENTA.
comprobar_derivados_compraventa <- function(derivados, larga_valor_tasado, larga_salarios, tipo, renta_hogar = NULL,
                                            superficie = SUPERFICIE_COMPRA, financiacion = FINANCIACION_COMPRA,
                                            plazo = PLAZO_HIPOTECA, rangos = RANGOS_COMPRAVENTA, terminos_17 = NULL) {
  t <- terminos_compraventa(larga_valor_tasado, larga_salarios, tipo, renta_hogar, terminos_17, superficie, plazo)
  x <- derivados |>
    dplyr::left_join(t, by = c("geo_id", "nivel", "anio")) |>
    dplyr::mutate(
      capital = financiacion * valor_m2 * sup17,
      r = tipo / 100 / 12,
      # comprobacion independiente de la cuota: el capital es el valor actual de las cuotas
      recalculado = dplyr::if_else(indicador == "anios_salario_compra", valor_m2 * superficie / salario,
                                   100 * 12 * capital * r * (1 + r)^(plazo17 * 12) / ((1 + r)^(plazo17 * 12) - 1) / renta),
      esperado = dplyr::if_else(indicador == "esfuerzo_hipotecario",
                                dplyr::if_else(is.na(tipo) | is.na(sup17) | is.na(plazo17), "ausente", peor_estado(e_valor, e_renta)),
                                peor_estado(e_valor, e_salario)),
      desviacion = 100 * abs(valor - recalculado) / abs(recalculado))
  terminos <- x |> dplyr::filter(!is.na(valor)) |>
    dplyr::group_by(anio, detalle = indicador) |>
    dplyr::summarise(calculado = max(desviacion), .groups = "drop") |>
    dplyr::transmute(id = "compraventa_terminos", anio, detalle, calculado, referencia = 0)
  estado <- x |>
    dplyr::group_by(anio, detalle = indicador) |>
    dplyr::summarise(calculado = sum(estado != esperado | is.na(valor) == con_valor(estado)), .groups = "drop") |>
    dplyr::transmute(id = "compraventa_estado", anio, detalle, calculado, referencia = 0)
  con_rango <- derivados |> dplyr::filter(!is.na(valor)) |> dplyr::inner_join(rangos, by = "indicador")
  fuera <- con_rango |>
    dplyr::group_by(anio, detalle = indicador) |>
    dplyr::summarise(calculado = sum(valor < minimo | valor > maximo), .groups = "drop") |>
    dplyr::transmute(id = "compraventa_rango", anio, detalle, calculado, referencia = 0)
  aviso <- con_rango |> dplyr::filter(valor < aviso_min | valor > aviso_max) |>
    dplyr::transmute(id = "compraventa_rango_detalle", anio, detalle = paste(indicador, nivel, geo_id, sprintf("%.1f", valor)),
                     calculado = 1, referencia = 0)
  dplyr::bind_rows(terminos, estado, fuera, aviso) |>
    dplyr::mutate(calculado = as.numeric(calculado), referencia = as.numeric(referencia))
}

# Contraste con el esfuerzo teórico del Banco de España (compraventa_esfuerzo_bde, alerta; revisión
# del 18-nov-2026): el 17 de España de cada año frente a la media de los cuatro trimestres del
# esfuerzo teórico (serie esfuerzo_teorico de series_bde). Mismos supuestos (80 % financiado, préstamo
# francés, tipo de las operaciones nuevas, superficie de Registradores y plazo medio de doce
# trimestres), pero el Banco divide por la renta bruta disponible del hogar mediano (Encuesta
# Financiera de las Familias) y valora la vivienda con su precio medio, y el atlas, por la renta neta
# media por hogar del ADRH con el valor tasado: no cuadra, y la alerta mide cuánto se separa (en %).
# Banda razonada (decisión del 19-nov-2026, «por decidir» de la revisión de 4354766): con referencia 0
# avisaba los diez años y no vigilaba nada. La diferencia es de fondo y estable (de −25,3 % en 2015 a
# −36,9 % en 2024, media −31,1 %): la referencia es DIFERENCIA_ESFUERZO_BDE y la tolerancia (±10
# puntos, en el inventario) deja holgura a la deriva lenta de la renta y del precio. Lo que vigila: el
# plazo sin pasar a años (con 3.500 meses la cuota baja a poco más que los intereses: unos −65 %), la
# superficie de otra serie o la renta de otra unidad.
DIFERENCIA_ESFUERZO_BDE <- -31
compraventa_esfuerzo_bde <- function(derivados, series_bde, referencia = DIFERENCIA_ESFUERZO_BDE) {
  e <- derivados[derivados$indicador == "esfuerzo_hipotecario" & derivados$nivel == "nacional" & !is.na(derivados$valor), ]
  if (!nrow(e)) return(tibble::tibble(id = character(), anio = integer(), detalle = character(), calculado = numeric(),
                                      referencia = numeric()))
  bde <- vapply(e$anio, function(a) hist_valor_en(series_bde, "esfuerzo_teorico", "00", as.character(a)), numeric(1))
  tibble::tibble(id = "compraventa_esfuerzo_bde", anio = as.integer(e$anio),
                 detalle = sprintf("Espa\u00f1a: atlas %.1f %% frente a %.1f %% del Banco de Espa\u00f1a (media del a\u00f1o)", e$valor, bde),
                 calculado = 100 * (e$valor / bde - 1), referencia = referencia)
}

# Compuerta de coherencia entre la tasación y las escrituras (el «hecho cuando» de F4). Las webs
# del Notariado reservan sus derechos y piden autorización expresa, pero el MIVAU publica, con sus propias
# condiciones de reutilización, el valor medio de las compraventas de vivienda libre escrituradas
# ante notario (34020150). Las dos cifras no tienen la misma unidad (€ por vivienda frente a € por
# m²): su cociente es la superficie que tendría la vivienda media vendida si se pagara al valor
# tasado, la «superficie implícita». Si las dos fuentes miden el mismo mercado, cae cerca de la
# superficie media de las viviendas que se venden (unos 90–100 m² construidos), algo por debajo,
# porque el precio escriturado suele quedar por debajo de la tasación. Un error de lectura o de
# casado (otra columna, otra provincia, otra unidad) la saca de golpe de ese entorno.
# Umbral razonado (SUPERFICIE_IMPLICITA): de 50 a 150 m² en cada provincia y trimestre (la
# vivienda unifamiliar rural y la costa turística separan las dos fuentes, pero no al doble) y de
# 70 a 110 m² en España, cada año.
#   compraventa_coherencia_espana (bloqueo): España fuera de su intervalo, por año (media de los
#     cuatro trimestres; 0 o 1);
#   compraventa_coherencia_provincias (bloqueo): % de provincias y trimestres fuera de su intervalo,
#     por año; tolerancia en referencias_validacion.csv;
#   compraventa_coherencia_detalle (alerta): cada provincia y año con la media de sus trimestres
#     fuera del intervalo.
SUPERFICIE_IMPLICITA <- list(espana = c(70, 110), provincia = c(50, 150))

superficie_implicita <- function(tasado_trimestral, transacciones_trimestral) {
  tasado_trimestral |>
    dplyr::filter(nivel %in% c("nacional", "provincia")) |>
    dplyr::select(nivel, geo_id, anio, trimestre, valor_m2 = valor) |>
    dplyr::inner_join(dplyr::select(transacciones_trimestral, nivel, geo_id, anio, trimestre, valor_medio = valor),
                      by = c("nivel", "geo_id", "anio", "trimestre")) |>
    dplyr::filter(!is.na(valor_m2), !is.na(valor_medio)) |>
    dplyr::mutate(superficie = valor_medio / valor_m2)
}

comprobar_coherencia_compraventa <- function(tasado_trimestral, transacciones_trimestral, desde = 2015L,
                                             intervalos = SUPERFICIE_IMPLICITA) {
  s <- superficie_implicita(tasado_trimestral, transacciones_trimestral) |> dplyr::filter(anio >= desde)
  completos <- s |> dplyr::count(nivel, geo_id, anio) |> dplyr::filter(n == 4)
  e <- intervalos$espana
  p <- intervalos$provincia
  espana <- s |> dplyr::filter(nivel == "nacional") |>
    dplyr::semi_join(completos, by = c("nivel", "geo_id", "anio")) |>
    dplyr::group_by(anio) |>
    dplyr::summarise(m2 = mean(superficie), .groups = "drop") |>
    dplyr::transmute(id = "compraventa_coherencia_espana", anio,
                     detalle = sprintf("Espa\u00f1a: %.1f m\u00b2", m2), calculado = as.numeric(m2 < e[1] | m2 > e[2]), referencia = 0)
  prov <- s |> dplyr::filter(nivel == "provincia")
  provincias <- prov |>
    dplyr::group_by(anio) |>
    dplyr::summarise(calculado = 100 * mean(superficie < p[1] | superficie > p[2]), n = dplyr::n(), .groups = "drop") |>
    dplyr::transmute(id = "compraventa_coherencia_provincias", anio,
                     detalle = sprintf("%d provincias y trimestres", n), calculado, referencia = 0)
  detalle <- prov |>
    dplyr::group_by(geo_id, anio) |>
    dplyr::summarise(m2 = mean(superficie), .groups = "drop") |>
    dplyr::filter(m2 < p[1] | m2 > p[2]) |>
    dplyr::transmute(id = "compraventa_coherencia_detalle", anio,
                     detalle = sprintf("provincia %s: %.1f m\u00b2", geo_id, m2), calculado = 1, referencia = 0)
  dplyr::bind_rows(espana, provincias, detalle)
}

# Indicador 33, anios_ahorro_entrada (decisiones del autor, 1-dic-2026): años que tarda el hogar medio
# del territorio en ahorrar la entrada y los gastos de compra de la vivienda media escriturada:
#   (entrada + gastos) × valor escriturado medio de la compraventa de vivienda libre (30, MIVAU) /
#   (ahorro × renta neta media por hogar del ADRH), del mismo año y territorio (regla 4).
# Supuestos (inventario/supuestos.csv): entrada del 20 % (la parte que la cuota hipotecaria, 17, deja sin
# financiar), gastos del 10 % y ahorro del 20 % de la renta, que la web cambia al 10 y al 30 % (la cifra
# es proporcional a 1 / ahorro: formula ahorro_a_anios de web/js/formulas.js). Provincia, comunidad y
# España, en los años con renta (el ADRH, desde 2015); la renta es la del 17 (renta_hogar_17: la
# publicada en cada nivel y, sin ella, provincia y comunidad «ausente» y España estimada). Términos
# redondeados como se publican (termino_publicado()); estado, el peor de los dos. Cuenta sin intereses ni
# subida de precios mientras se ahorra.
ENTRADA_COMPRA <- supuesto("entrada_compra")
GASTOS_COMPRA <- supuesto("gastos_compra")
AHORRO_HOGAR <- supuesto("ahorro_hogar")
AHORRO_INDICADOR <- "anios_ahorro_entrada"

terminos_anios_ahorro <- function(larga_mivau_transacciones, renta_hogar) {
  precio <- larga_mivau_transacciones |>
    dplyr::filter(indicador == "valor_escriturado_vivienda", corte == "total") |>
    dplyr::transmute(geo_id, nivel, anio, precio = termino_publicado(valor), e_precio = estado)
  renta <- renta_hogar |>
    dplyr::filter(nivel %in% c("nacional", "ccaa", "provincia")) |>
    dplyr::transmute(geo_id, nivel, anio, renta = termino_publicado(renta), e_renta)
  dplyr::inner_join(precio, renta, by = c("geo_id", "nivel", "anio")) |>
    dplyr::mutate(estado = peor_estado(e_precio, e_renta))
}

armonizar_anios_ahorro <- function(larga_mivau_transacciones, renta_hogar, version_renta = NULL,
                                   entrada = ENTRADA_COMPRA, gastos = GASTOS_COMPRA, ahorro = AHORRO_HOGAR) {
  version <- max(c(unique(larga_mivau_transacciones$version), version_renta))
  terminos_anios_ahorro(larga_mivau_transacciones, renta_hogar) |>
    dplyr::transmute(geo_id, nivel, anio, indicador = AHORRO_INDICADOR, corte = "total", grupo = "total",
                     valor = dplyr::if_else(con_valor(estado), (entrada + gastos) * precio / (ahorro * renta), NA_real_),
                     estado, fuente = "calculo_propio", geo_ref = "2021", version = version) |>
    dplyr::select(dplyr::all_of(COLUMNAS_TABLA_LARGA))
}

# Rango de la compuerta (con el ahorro por defecto): fuera de [minimo, maximo], bloqueo; fuera de
# [aviso_min, aviso_max], alerta.
RANGO_AHORRO <- c(minimo = 1, maximo = 60, aviso_min = 3, aviso_max = 20)

# Compuerta del indicador 33 (inventario/referencias_validacion.csv):
#   ahorro_supuestos (bloqueo): la entrada no es lo que el 17 deja sin financiar (1 − financiacion_compra),
#     o el ahorro por defecto no está entre sus opciones;
#   ahorro_terminos (bloqueo): desviación máxima (%) por año entre cada cifra y la recalculada;
#   ahorro_estado (bloqueo): estado distinto del peor de sus términos, o valor y estado que no casan;
#   ahorro_rango (bloqueo) y ahorro_rango_detalle (alerta): RANGO_AHORRO.
comprobar_anios_ahorro <- function(ahorro_larga, larga_mivau_transacciones, renta_hogar, entrada = ENTRADA_COMPRA,
                                   gastos = GASTOS_COMPRA, ahorro = AHORRO_HOGAR, rango = RANGO_AHORRO) {
  fila <- function(id, detalle, calculado, anio = NA_integer_) {
    tibble::tibble(id = id, anio = as.integer(anio), detalle = detalle, calculado = as.numeric(calculado), referencia = 0)
  }
  supuestos <- fila("ahorro_supuestos", "entrada distinta de 1 - financiaci\u00f3n del 17, o ahorro fuera de sus opciones",
                    as.numeric(abs(entrada + supuesto("financiacion_compra") - 1) > 1e-9) +
                      as.numeric(!any(abs(supuesto_opciones("ahorro_hogar") - ahorro) < 1e-9)))
  t <- terminos_anios_ahorro(larga_mivau_transacciones, renta_hogar)
  x <- ahorro_larga |>
    dplyr::filter(indicador == AHORRO_INDICADOR) |>
    dplyr::left_join(dplyr::select(t, geo_id, nivel, anio, precio, renta, esperado = estado), by = c("geo_id", "nivel", "anio")) |>
    dplyr::mutate(recalculado = precio * (entrada + gastos) / renta / ahorro,
                  desviacion = 100 * abs(valor - recalculado) / abs(recalculado))
  terminos <- x |> dplyr::filter(!is.na(valor)) |> dplyr::group_by(anio) |>
    dplyr::summarise(calculado = max(desviacion), .groups = "drop")
  estado <- x |> dplyr::group_by(anio) |>
    dplyr::summarise(calculado = sum(is.na(esperado) | estado != esperado | is.na(valor) == con_valor(estado)), .groups = "drop")
  con <- x |> dplyr::filter(!is.na(valor))
  fuera <- con |> dplyr::group_by(anio) |>
    dplyr::summarise(calculado = sum(valor < rango[["minimo"]] | valor > rango[["maximo"]]), .groups = "drop")
  aviso <- con |> dplyr::filter(valor < rango[["aviso_min"]] | valor > rango[["aviso_max"]])
  dplyr::bind_rows(
    supuestos,
    fila("ahorro_terminos", "desviaci\u00f3n m\u00e1xima (%) frente a la cifra recalculada", terminos$calculado, terminos$anio),
    fila("ahorro_estado", "estado distinto del peor de sus t\u00e9rminos, o valor y estado que no casan", estado$calculado, estado$anio),
    fila("ahorro_rango", sprintf("a\u00f1os fuera de %g a %g", rango[["minimo"]], rango[["maximo"]]), fuera$calculado, fuera$anio),
    if (nrow(aviso)) fila("ahorro_rango_detalle", sprintf("%s %s: %.1f a\u00f1os", aviso$nivel, aviso$geo_id, aviso$valor), 1, aviso$anio)
  )
}
