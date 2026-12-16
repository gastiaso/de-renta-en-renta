# Indicadores 45 a 49 (decisiones del autor, 16-dic-2026): uso del parque, rentabilidad y alquiler
# declarados en el IRPF (AEAT, «Estadística de viviendas declaradas en el IRPF»; lectura en
# R/fuente_aeat_irpf_vivienda.R). Ediciones 2023 y 2024; municipios de más de 20.000 habitantes,
# provincias, comunidades y España (territorio de régimen común: sin País Vasco ni Navarra).
#   45 viviendas a disposición de su titular, 46 alquiladas como vivienda habitual y 47 alquiladas
#      para otros usos: % de las viviendas declaradas con valor catastral (las de «Vivienda habitual»
#      Sí y No de las tablas de alquiler, que suman las de la tabla de uso). En cada nivel, con las
#      cifras de ese nivel: el % de 45, y el de 46 + 47, son los publicados en la tabla de uso, al
#      céntimo (compuerta irpfviv_uso). Al lado, el número de viviendas de ese uso (corte
#      «viviendas_irpf», grupo «numero»).
#   48 rentabilidad bruta y 49 alquiler mensual medio de las viviendas alquiladas como vivienda
#      habitual: las cifras publicadas (medias de la AEAT).
# Decisiones del autor: los tres repartos del parque y la rentabilidad; el alquiler medio declarado,
# también como indicador, separado de la mediana del SERPAVI (8), que sale de la misma base (IRPF y
# Catastro) y queda como contraste en la compuerta.

IRPFVIV_INDICADORES <- c(disposicion = "viviendas_a_disposicion", habitual = "viviendas_alquiladas_habitual",
                         otros = "viviendas_alquiladas_otros_usos", rentabilidad = "rentabilidad_alquiler",
                         alquiler = "alquiler_mes_declarado")
IRPFVIV_CORTE_NUMERO <- c(corte = "viviendas_irpf", grupo = "numero")

irpfviv_porcentaje <- function(parte, total) redondear_con_na(100 * parte / total, function(v) as.numeric(sprintf("%.2f", v)))

# Cifras de los cinco indicadores, una fila por año y territorio: viviendas (con valor catastral),
# los tres %, sus números (n_*), rentabilidad y alquiler.
irpfviv_cifras <- function(ancho) {
  dplyr::transmute(ancho, anio, nivel, geo_id,
                   viviendas = total_si + total_no,
                   disposicion = irpfviv_porcentaje(disposicion_no, viviendas), n_disposicion = disposicion_no,
                   habitual = irpfviv_porcentaje(arrendadas_si, viviendas), n_habitual = arrendadas_si,
                   otros = irpfviv_porcentaje(arrendadas_no, viviendas), n_otros = arrendadas_no,
                   rentabilidad = rentabilidad_si, alquiler = alquiler_si)
}

# Filas de la tabla larga. Solo territorios del seccionado de 2021 (la compuerta irpfviv_territorios
# cuenta los que no), más España («00»), que la tabla de territorios no trae.
irpfviv_validos <- function(territorios) {
  dplyr::bind_rows(dplyr::select(territorios, nivel, geo_id = codigo), tibble::tibble(nivel = "nacional", geo_id = "00"))
}

armonizar_irpf_vivienda <- function(ancho, territorios, version) {
  d <- irpfviv_cifras(ancho) |>
    dplyr::semi_join(irpfviv_validos(territorios), by = c("nivel", "geo_id"))
  totales <- dplyr::bind_rows(lapply(names(IRPFVIV_INDICADORES), function(k) {
    dplyr::transmute(d, geo_id, nivel, anio = as.integer(anio), indicador = IRPFVIV_INDICADORES[[k]],
                     corte = "total", grupo = "total", valor = .data[[k]])
  }))
  numeros <- dplyr::bind_rows(lapply(c("disposicion", "habitual", "otros"), function(k) {
    dplyr::transmute(d, geo_id, nivel, anio = as.integer(anio), indicador = IRPFVIV_INDICADORES[[k]],
                     corte = IRPFVIV_CORTE_NUMERO[["corte"]], grupo = IRPFVIV_CORTE_NUMERO[["grupo"]],
                     valor = .data[[paste0("n_", k)]])
  }))
  dplyr::bind_rows(totales, numeros) |>
    dplyr::mutate(estado = dplyr::if_else(is.na(valor), "ausente", "dato"), fuente = "aeat_irpf_vivienda",
                  geo_ref = "2021", version = version) |>
    dplyr::arrange(indicador, nivel, geo_id, anio, corte) |>
    dplyr::select(dplyr::all_of(COLUMNAS_TABLA_LARGA))
}

# Referencias de la compuerta: cifras publicadas por la AEAT, leídas en sus tablas el 16-dic-2026 (los
# % de España, en la tabla de uso; el resto, en las de alquiler). «medida»: columna de irpfviv_cifras()
# o, para el % de arrendadas de la tabla de uso, «arrendadas» (46 + 47).
IRPFVIV_REFERENCIAS <- tibble::tribble(
  ~nivel,      ~geo_id, ~anio, ~medida,         ~referencia, ~detalle,
  "nacional",  "00",    2024L, "disposicion",   26.69,       "Espa\u00f1a 2024: % a disposici\u00f3n",
  "nacional",  "00",    2024L, "arrendadas",    15.41,       "Espa\u00f1a 2024: % arrendadas (46 + 47)",
  "nacional",  "00",    2024L, "n_habitual",    2455248,     "Espa\u00f1a 2024: alquiladas como vivienda habitual",
  "nacional",  "00",    2024L, "alquiler",      691,         "Espa\u00f1a 2024: alquiler medio mensual",
  "nacional",  "00",    2024L, "rentabilidad",  5.4,         "Espa\u00f1a 2024: rentabilidad bruta",
  "nacional",  "00",    2023L, "disposicion",   26.81,       "Espa\u00f1a 2023: % a disposici\u00f3n",
  "nacional",  "00",    2023L, "arrendadas",    15.20,       "Espa\u00f1a 2023: % arrendadas (46 + 47)",
  "nacional",  "00",    2023L, "n_habitual",    2409689,     "Espa\u00f1a 2023: alquiladas como vivienda habitual",
  "nacional",  "00",    2023L, "alquiler",      657,         "Espa\u00f1a 2023: alquiler medio mensual",
  "nacional",  "00",    2023L, "rentabilidad",  5.1,         "Espa\u00f1a 2023: rentabilidad bruta",
  "municipio", "28079", 2024L, "n_habitual",    310601,      "Madrid 2024: alquiladas como vivienda habitual",
  "municipio", "28079", 2024L, "n_disposicion", 132784,      "Madrid 2024: a disposici\u00f3n",
  "municipio", "28079", 2024L, "alquiler",      1012,        "Madrid 2024: alquiler medio mensual",
  "municipio", "35028", 2024L, "n_otros",       1171,        "T\u00edas 2024: alquiladas para otros usos"
)

# Rangos habituales (alerta irpfviv_rango) y contraste con el SERPAVI (alerta irpfviv_serpavi).
IRPFVIV_RANGO_RENTABILIDAD <- c(2, 10)
IRPFVIV_RANGO_ALQUILER <- c(200, 3000)
IRPFVIV_SERPAVI <- c(0.9, 1.3)

# Compuerta. `ancho`: aeat_irpfviv_ancho(); `filas`: armonizar_irpf_vivienda(); `serpavi`: filas del
# alquiler mensual (8) del SERPAVI. Comprobaciones:
#   irpfviv_referencias (bloqueo, exacto): IRPFVIV_REFERENCIAS;
#   irpfviv_uso (bloqueo): por año, cifras de las tablas de alquiler que no reproducen la de uso
#     (viviendas, a disposición, arrendadas, habituales del titular, % a disposición y % arrendadas);
#   irpfviv_no (bloqueo): por año, territorios donde las viviendas de «Vivienda habitual: No» no son
#     las alquiladas para otros usos más las que están a disposición;
#   irpfviv_cobertura (bloqueo): por año, 48 provincias (con Ceuta y Melilla), 17 comunidades,
#     España y al menos 400 municipios, con las cinco cifras;
#   irpfviv_territorios (alerta): filas fuera del seccionado de 2021;
#   irpfviv_serpavi (alerta): por año, provincias y comunidades cuyo alquiler medio declarado queda
#     fuera de 0,9–1,3 veces la mediana del SERPAVI de la vivienda colectiva (misma base; media frente a
#     mediana);
#   irpfviv_rango (alerta): municipios y años con rentabilidad fuera de 2–10 % o alquiler fuera de
#     200–3.000 € al mes.
comprobar_irpf_vivienda <- function(ancho, filas, serpavi, territorios, referencias = IRPFVIV_REFERENCIAS) {
  fila <- function(id, detalle, calculado, anio = NA_integer_, referencia = 0) {
    tibble::tibble(id = id, anio = as.integer(anio), detalle = detalle, calculado = as.numeric(calculado),
                   referencia = as.numeric(referencia))
  }
  cif <- irpfviv_cifras(ancho) |>
    dplyr::mutate(arrendadas = irpfviv_porcentaje(n_habitual + n_otros, viviendas))
  ref <- referencias
  ref$calculado <- vapply(seq_len(nrow(ref)), function(i) {
    x <- cif[cif$nivel == ref$nivel[i] & cif$geo_id == ref$geo_id[i] & cif$anio == ref$anio[i], ref$medida[i], drop = TRUE]
    if (length(x) == 1L) x else NA_real_
  }, 0)
  out <- list(fila("irpfviv_referencias", ref$detalle, ref$calculado, ref$anio, ref$referencia))

  uso <- dplyr::filter(ancho, !is.na(total_uso)) |>
    dplyr::mutate(viviendas = total_si + total_no,
                  mal = (total_uso != viviendas) + (disposicion_uso != disposicion_no) +
                    (arrendadas_uso != arrendadas_si + arrendadas_no) + (habitual_uso != total_si - arrendadas_si) +
                    (p_disposicion_uso != irpfviv_porcentaje(disposicion_no, viviendas)) +
                    (p_arrendadas_uso != irpfviv_porcentaje(arrendadas_si + arrendadas_no, viviendas))) |>
    dplyr::group_by(anio) |>
    dplyr::summarise(mal = sum(mal), .groups = "drop")
  out <- c(out, list(fila("irpfviv_uso", "cifras de las tablas de alquiler que no reproducen la tabla de uso", uso$mal, uso$anio)))

  no <- dplyr::group_by(ancho, anio) |>
    dplyr::summarise(mal = sum(total_no != arrendadas_no + disposicion_no), .groups = "drop")
  out <- c(out, list(fila("irpfviv_no", "territorios con \u00abVivienda habitual: No\u00bb distinto de otros usos + a disposici\u00f3n",
                          no$mal, no$anio)))

  completos <- irpfviv_cifras(ancho) |>
    dplyr::filter(!is.na(disposicion), !is.na(habitual), !is.na(otros), !is.na(rentabilidad), !is.na(alquiler))
  for (a in sort(unique(ancho$anio))) {
    n <- table(factor(completos$nivel[completos$anio == a], levels = c("nacional", "ccaa", "provincia", "municipio")))
    falta <- (n[["nacional"]] != 1) + (n[["ccaa"]] != 17) + (n[["provincia"]] != 48) + (n[["municipio"]] < 400)
    out <- c(out, list(fila("irpfviv_cobertura", paste0(a, ": ", n[["municipio"]], " municipios, ", n[["provincia"]], " provincias, ",
                                                        n[["ccaa"]], " comunidades y ", n[["nacional"]], " Espa\u00f1a"), falta, a)))
  }

  fuera <- dplyr::anti_join(dplyr::distinct(ancho, nivel, geo_id), irpfviv_validos(territorios), by = c("nivel", "geo_id"))
  out <- c(out, list(fila("irpfviv_territorios", paste0("territorios fuera del seccionado de 2021",
                                                               if (nrow(fuera)) paste0(": ", paste(fuera$geo_id, collapse = ", ")) else ""),
                          nrow(fuera))))

  med <- serpavi |>
    dplyr::filter(indicador == "alquiler_mes", corte == "tipologia", grupo == "VC", !is.na(valor)) |>
    dplyr::select(nivel, geo_id, anio, mediana = valor)
  con <- irpfviv_cifras(ancho) |>
    dplyr::filter(nivel %in% c("provincia", "ccaa")) |>
    dplyr::inner_join(med, by = c("nivel", "geo_id", "anio")) |>
    dplyr::group_by(anio) |>
    dplyr::summarise(fuera = sum(alquiler / mediana < IRPFVIV_SERPAVI[1] | alquiler / mediana > IRPFVIV_SERPAVI[2]),
                     n = dplyr::n(), .groups = "drop")
  out <- c(out, list(fila("irpfviv_serpavi", paste0("provincias y comunidades (", con$n, ") con el alquiler medio declarado fuera de ",
                                                    IRPFVIV_SERPAVI[1], "-", IRPFVIV_SERPAVI[2], " veces la mediana del SERPAVI (VC)"),
                          con$fuera, con$anio)))

  mun <- dplyr::filter(irpfviv_cifras(ancho), nivel == "municipio")
  raros <- dplyr::filter(mun, rentabilidad < IRPFVIV_RANGO_RENTABILIDAD[1] | rentabilidad > IRPFVIV_RANGO_RENTABILIDAD[2] |
                           alquiler < IRPFVIV_RANGO_ALQUILER[1] | alquiler > IRPFVIV_RANGO_ALQUILER[2])
  out <- c(out, list(fila("irpfviv_rango", paste0("municipios y a\u00f1os con rentabilidad fuera de 2-10 % o alquiler fuera de 200-3000 \u20ac",
                                                  if (nrow(raros)) paste0(": ", paste(utils::head(paste(raros$geo_id, raros$anio), 5), collapse = ", ")) else ""),
                          nrow(raros))))
  dplyr::bind_rows(out)
}
