# Indicador 32, renovar_mudarse (decisiones del autor, 1-dic-2026): qué cuesta mudarse frente a
# renovar para quien firmó su contrato de alquiler en 2021. Para cada sección, y cada distrito,
# municipio, provincia y comunidad con alquiler del SERPAVI, el alquiler mensual mediano de la vivienda
# colectiva de 2021 (indicador 8, como lo recibe la web: termino_publicado()) llevado a cada año de 2022
# a 2024 con el IPVA del INE por antigüedad del contrato (tablas 59004 y 59005; tarea 36):
#   renovar (corte contrato, grupo existente) = alquiler de 2021 × índice de los contratos existentes
#     del año / el de 2021: lo que subieron de media los contratos que siguen (no el máximo legal);
#   mudarse (corte contrato, grupo nuevo) = alquiler de 2021 × índice de los contratos nuevos del año /
#     el de 2021: lo que subió el alquiler de los contratos firmados cada año, en viviendas comparables;
#   diferencia (corte total) = mudarse − renovar, en € al mes: la cifra del mapa.
# Los índices son los publicados (base 2015, tres decimales) de la provincia del territorio; en la
# comunidad, los suyos. Un índice no se desagrega (regla 1): dentro de una provincia, la diferencia en
# porcentaje es la misma y solo cambia el nivel del alquiler. El IPVA no cubre País Vasco ni Navarra
# (régimen foral): sus territorios, «ausente». Estado: el del alquiler de 2021 (los índices son «dato»).
# Las dos fuentes miden lo mismo, alquileres declarados en el IRPF (regla 5). El alquiler mediano de
# 2021 mezcla contratos de todas las edades y queda por debajo del de los firmados ese año: las dos
# cifras y su diferencia se quedan cortas, y la ficha lo dice (inventario/indicadores.csv, lectura).

RENOVAR_ANIO_FIRMA <- 2021L
RENOVAR_INDICADOR <- "renovar_mudarse"
RENOVAR_NIVELES_PROVINCIA <- c("sc", "distrito", "municipio", "provincia")

# Factores de cada territorio del IPVA (España, comunidades y provincias) y año posterior a la firma:
# f_nuevo y f_existente, el índice del año entre el de `anio_firma`, cada nivel desde su tabla (España y
# comunidades, 59004; provincias, 59005). Sin los dos índices del año de firma, el territorio no sale.
renovar_factores_ipva <- function(ipva, anio_firma = RENOVAR_ANIO_FIRMA) {
  tabla_de <- c(nacional = TABLAS_IPVA[["ccaa_contrato"]], ccaa = TABLAS_IPVA[["ccaa_contrato"]],
                provincia = TABLAS_IPVA[["provincia_contrato"]])
  x <- ipva |>
    dplyr::filter(medida == "indice", tipologia == "total", contrato %in% c("nuevo", "existente"),
                  nivel %in% names(tabla_de)) |>
    dplyr::filter(tabla == tabla_de[nivel])
  if (anyDuplicated(x[c("nivel", "geo_id", "contrato", "anio")])) {
    stop("IPVA: \u00edndices por contrato repetidos", call. = FALSE)
  }
  base <- x |> dplyr::filter(anio == anio_firma) |> dplyr::select(nivel, geo_id, contrato, base = valor)
  f <- x |>
    dplyr::filter(anio > anio_firma) |>
    dplyr::inner_join(base, by = c("nivel", "geo_id", "contrato")) |>
    dplyr::mutate(factor = valor / base)
  nuevo <- f |> dplyr::filter(contrato == "nuevo") |> dplyr::select(nivel, geo_id, anio, f_nuevo = factor)
  existente <- f |> dplyr::filter(contrato == "existente") |> dplyr::select(nivel, geo_id, anio, f_existente = factor)
  dplyr::full_join(nuevo, existente, by = c("nivel", "geo_id", "anio")) |> dplyr::arrange(nivel, geo_id, anio)
}

# Términos de cada territorio con alquiler del SERPAVI y año: alquiler de 2021 (vivienda colectiva,
# redondeado como se publica) y los factores de su provincia (o de su comunidad), con NA si el IPVA no
# la cubre. Una fila por territorio y año de `anios` (los de los factores).
renovar_terminos <- function(larga_serpavi, factores, anio_firma = RENOVAR_ANIO_FIRMA) {
  anios <- sort(unique(factores$anio))
  alquiler <- alquiler_vc(larga_serpavi, "alquiler_mes") |>
    dplyr::filter(anio == anio_firma) |>
    dplyr::transmute(geo_id, nivel, alquiler = valor, e_alquiler = estado,
                     nivel_ipva = dplyr::if_else(nivel %in% RENOVAR_NIVELES_PROVINCIA, "provincia", nivel),
                     geo_ipva = dplyr::if_else(nivel %in% RENOVAR_NIVELES_PROVINCIA, substr(geo_id, 1, 2), geo_id))
  tidyr::crossing(alquiler, anio = anios) |>
    dplyr::left_join(dplyr::rename(factores, nivel_ipva = nivel, geo_ipva = geo_id), by = c("nivel_ipva", "geo_ipva", "anio")) |>
    dplyr::mutate(estado = dplyr::if_else(is.na(f_nuevo) | is.na(f_existente), "ausente", peor_estado(e_alquiler)),
                  con = con_valor(estado),
                  renovar = dplyr::if_else(con, alquiler * f_existente, NA_real_),
                  mudarse = dplyr::if_else(con, alquiler * f_nuevo, NA_real_))
}

# El indicador 32 en el formato de la tabla larga: tres filas por territorio y año (la diferencia, sin
# corte, y las dos cifras, con el corte contrato del IPVA).
armonizar_renovar_mudarse <- function(larga_serpavi, ipva, version, anio_firma = RENOVAR_ANIO_FIRMA) {
  t <- renovar_terminos(larga_serpavi, renovar_factores_ipva(ipva, anio_firma), anio_firma)
  fila <- function(corte, grupo, valor) {
    dplyr::transmute(t, geo_id, nivel, anio, indicador = RENOVAR_INDICADOR, corte = corte, grupo = grupo,
                     valor = valor, estado)
  }
  dplyr::bind_rows(fila("total", "total", t$mudarse - t$renovar),
                   fila("contrato", "existente", t$renovar),
                   fila("contrato", "nuevo", t$mudarse)) |>
    dplyr::mutate(fuente = "calculo_propio", geo_ref = "2021", version = version) |>
    dplyr::select(dplyr::all_of(COLUMNAS_TABLA_LARGA))
}

# Compuerta del indicador 32 (inventario/referencias_validacion.csv):
#   renovar_enlace (bloqueo): por territorio del IPVA, contrato y año, diferencia máxima (puntos) entre la
#     subida acumulada desde 2021 con los índices publicados y con las variaciones anuales publicadas (un
#     decimal); vigila que los índices y las variaciones de la misma tabla se encadenen;
#   renovar_terminos (bloqueo): desviación máxima (%) por año y cifra entre cada valor y el recalculado;
#   renovar_estado (bloqueo): cifras cuyo estado no es el de su alquiler de 2021 (o «ausente» sin IPVA),
#     o con valor y estado sin valor (o al revés);
#   renovar_cobertura (bloqueo): secciones con alquiler de 2021 en una provincia con IPVA y sin cifra;
#   renovar_nuevo_menor (alerta): provincias y años en que los contratos nuevos suben menos que los
#     existentes (mudarse sale más barato que renovar).
comprobar_renovar_mudarse <- function(renovar, larga_serpavi, ipva, anio_firma = RENOVAR_ANIO_FIRMA) {
  fila <- function(id, detalle, calculado, anio = NA_integer_) {
    tibble::tibble(id = id, anio = as.integer(anio), detalle = detalle, calculado = as.numeric(calculado), referencia = 0)
  }
  factores <- renovar_factores_ipva(ipva, anio_firma)
  # 1. Enlace: índices frente a variaciones encadenadas
  var <- ipva |>
    dplyr::filter(medida == "variacion", tipologia == "total", contrato %in% c("nuevo", "existente"),
                  nivel %in% c("nacional", "ccaa", "provincia"), anio > anio_firma) |>
    dplyr::filter(tabla == ifelse(nivel == "provincia", TABLAS_IPVA[["provincia_contrato"]], TABLAS_IPVA[["ccaa_contrato"]])) |>
    dplyr::arrange(anio) |>
    dplyr::group_by(nivel, geo_id, contrato) |>
    dplyr::mutate(encadenado = cumprod(1 + valor / 100)) |>
    dplyr::ungroup()
  largo <- dplyr::bind_rows(
    dplyr::transmute(factores, nivel, geo_id, anio, contrato = "nuevo", factor = f_nuevo),
    dplyr::transmute(factores, nivel, geo_id, anio, contrato = "existente", factor = f_existente))
  enlace <- largo |>
    dplyr::inner_join(dplyr::select(var, nivel, geo_id, anio, contrato, encadenado), by = c("nivel", "geo_id", "anio", "contrato")) |>
    dplyr::group_by(anio) |>
    dplyr::summarise(calculado = max(100 * abs(factor - encadenado)), .groups = "drop")
  out <- list(fila("renovar_enlace", "puntos de subida acumulada desde 2021: \u00edndices frente a variaciones",
                   enlace$calculado, enlace$anio))
  # 2 y 3. Términos y estado
  t <- renovar_terminos(larga_serpavi, factores, anio_firma)
  clave <- c("geo_id", "nivel", "anio")
  x <- renovar |>
    dplyr::filter(indicador == RENOVAR_INDICADOR) |>
    dplyr::mutate(cifra = ifelse(corte == "total", "diferencia", grupo)) |>
    dplyr::left_join(dplyr::select(t, dplyr::all_of(clave), alquiler, e_alquiler, f_nuevo, f_existente, esperado = estado),
                     by = clave) |>
    dplyr::mutate(recalculado = alquiler * dplyr::case_when(cifra == "diferencia" ~ f_nuevo - f_existente,
                                                             cifra == "nuevo" ~ f_nuevo, TRUE ~ f_existente),
                  desviacion = ifelse(abs(recalculado) > 0, 100 * abs(valor - recalculado) / abs(recalculado), abs(valor)))
  terminos <- x |> dplyr::filter(!is.na(valor)) |>
    dplyr::group_by(anio, cifra) |>
    dplyr::summarise(calculado = max(desviacion), .groups = "drop")
  out[[2]] <- fila("renovar_terminos", paste("desviaci\u00f3n m\u00e1xima (%) de", terminos$cifra), terminos$calculado, terminos$anio)
  estado <- x |>
    dplyr::group_by(anio) |>
    dplyr::summarise(calculado = sum(is.na(esperado) | estado != esperado | is.na(valor) == con_valor(estado)), .groups = "drop")
  out[[3]] <- fila("renovar_estado", "estado distinto del de su alquiler de 2021, o valor y estado que no casan",
                   estado$calculado, estado$anio)
  # 4. Cobertura de las secciones
  con_ipva <- unique(factores$geo_id[factores$nivel == "provincia" & !is.na(factores$f_nuevo) & !is.na(factores$f_existente)])
  sec <- t |> dplyr::filter(nivel == "sc", con_valor(e_alquiler), substr(geo_id, 1, 2) %in% con_ipva)
  sin <- sec |>
    dplyr::anti_join(dplyr::filter(renovar, indicador == RENOVAR_INDICADOR, corte == "total", nivel == "sc", !is.na(valor)),
                     by = clave) |>
    dplyr::count(anio, name = "calculado")
  sin <- dplyr::right_join(sin, tibble::tibble(anio = sort(unique(t$anio))), by = "anio") |>
    dplyr::mutate(calculado = dplyr::coalesce(calculado, 0L))
  out[[4]] <- fila("renovar_cobertura", "secciones con alquiler de 2021 en una provincia con IPVA y sin cifra",
                   sin$calculado, sin$anio)
  # 5. Mudarse, más barato que renovar
  menor <- factores |> dplyr::filter(nivel == "provincia", f_nuevo < f_existente)
  out[[5]] <- if (nrow(menor)) {
    fila("renovar_nuevo_menor", paste("provincia", menor$geo_id, sprintf("nuevos %+.1f %%, existentes %+.1f %%",
                                                                         100 * (menor$f_nuevo - 1), 100 * (menor$f_existente - 1))),
         1, menor$anio)
  } else fila("renovar_nuevo_menor", "provincias y a\u00f1os con los contratos nuevos por debajo de los existentes", 0)
  dplyr::bind_rows(out)
}

# Resumen para la nota y el CHANGELOG: España (de las comunidades no sale; la subida, de sus índices) y la
# mediana de las secciones con cifra, por año.
resumen_renovar_mudarse <- function(renovar, ipva, anio_firma = RENOVAR_ANIO_FIRMA) {
  f <- renovar_factores_ipva(ipva, anio_firma) |> dplyr::filter(nivel == "nacional")
  sc <- renovar |>
    dplyr::filter(indicador == RENOVAR_INDICADOR, nivel == "sc", !is.na(valor)) |>
    dplyr::mutate(cifra = ifelse(corte == "total", "diferencia", grupo)) |>
    dplyr::group_by(anio, cifra) |>
    dplyr::summarise(mediana = stats::median(valor), secciones = dplyr::n(), .groups = "drop")
  list(espana = f, secciones = sc)
}
