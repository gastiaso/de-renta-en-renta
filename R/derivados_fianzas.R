# Indicador 44 (decisiones del autor, 15-dic-2026): alquiler mensual medio de los contratos de
# vivienda firmados en el año, según los registros autonómicos de fianzas (art. 36.1 de la LAU: la
# fianza de vivienda es una mensualidad de renta). Familia «entrar» (backlog, decisión 1): contratos
# nuevos, que nunca se mezclan con la mediana de los vigentes del SERPAVI («quedarse»).
#
# Un indicador con la fuente de cada comunidad en cada fila (decisión del autor), todas con la media:
#   - Cataluña: Incasòl (`incasol_fianzas`), contratos y renta media publicados, desde 2007;
#   - Comunitat Valenciana: GVA (`gva_fianzas`), media del importe de las fianzas, calculada aquí con
#     una fila por fianza, desde 2020; con menos de 6 fianzas, sin cifra (decisión del autor: el
#     umbral del Incasòl). Solo el régimen general: sirve como precio, no como volumen, y su número
#     de fianzas no se publica;
#   - País Vasco: EMAL (`gv_emal`), contratos y renta media de vivienda habitual colectiva, desde
#     2016, en municipios de más de 5.000 habitantes.
# Illes Balears (IBAVI, `ibavi_fianzas`) no se publica: entra solo en la compuerta, como contraste.
# Niveles: municipio, provincia y comunidad, con la cifra que publica cada fuente (en la GVA, la de
# sus fianzas); sin España, que no tiene registro común. Años naturales.
#
# Tabla larga: corte «total» (renta media, € al mes) y, donde la fuente lo publica, corte «fianzas»,
# grupo «contratos» (número de contratos con fianza depositada en el año), que la web da al lado en
# la ficha (`al_lado`). Estado: «dato»; «secreto» sin renta por pocos contratos; «estimado» en
# Galdakao 2024 y 2025 (sin Usansolo; fuente_gv_emal.R).

FIANZAS_INDICADOR <- "alquiler_mes_nuevos"
FIANZAS_CORTE_CONTRATOS <- c(corte = "fianzas", grupo = "contratos")

# Une las tres fuentes publicadas: nivel, geo_id, anio, contratos, renta, estado y fuente.
fianzas_unir <- function(incasol, gva, emal) {
  dplyr::bind_rows(
    dplyr::mutate(incasol, estado = dplyr::if_else(is.na(renta), "secreto", "dato"), fuente = "incasol_fianzas"),
    dplyr::transmute(gva, nivel, geo_id, anio, contratos = NA_real_, renta = media, estado, fuente = "gva_fianzas"),
    dplyr::mutate(emal, fuente = "gv_emal")
  ) |>
    dplyr::select(nivel, geo_id, anio, contratos, renta, estado, fuente)
}

# Filas de la tabla larga. Solo territorios del seccionado de 2021 (todos lo son: comprobado el
# 15-dic-2026; la compuerta fianzas_territorios cuenta los que no).
armonizar_fianzas <- function(unidas, territorios, version) {
  d <- dplyr::semi_join(unidas, dplyr::select(territorios, nivel, geo_id = codigo), by = c("nivel", "geo_id"))
  total <- dplyr::transmute(d, geo_id, nivel, anio = as.integer(anio), indicador = FIANZAS_INDICADOR,
                            corte = "total", grupo = "total",
                            valor = dplyr::if_else(estado %in% c("dato", "estimado"), renta, NA_real_), estado, fuente)
  contratos <- d |>
    dplyr::filter(!is.na(contratos)) |>
    dplyr::transmute(geo_id, nivel, anio = as.integer(anio), indicador = FIANZAS_INDICADOR,
                     corte = FIANZAS_CORTE_CONTRATOS[["corte"]], grupo = FIANZAS_CORTE_CONTRATOS[["grupo"]],
                     valor = contratos, estado = "dato", fuente)
  dplyr::bind_rows(total, contratos) |>
    dplyr::mutate(geo_ref = "2021", version = version) |>
    dplyr::arrange(nivel, geo_id, anio, corte) |>
    dplyr::select(dplyr::all_of(COLUMNAS_TABLA_LARGA))
}

# Referencias de la compuerta (cifras publicadas, leídas a mano el 15-dic-2026, salvo Alicante, que
# es la media calculada a mano con las fianzas del fichero de ese día; la ficha del 2-dic daba 886,1
# y el portal reescribe todos los años cada mes: tolerancia de ±1 €).
FIANZAS_REFERENCIAS <- tibble::tribble(
  ~id,               ~fuente,           ~nivel,      ~geo_id, ~anio, ~medida,     ~referencia, ~detalle,
  "fianzas_incasol", "incasol_fianzas", "ccaa",      "09",    2025L, "contratos", 108057,      "Catalu\u00f1a 2025: contratos",
  "fianzas_incasol", "incasol_fianzas", "ccaa",      "09",    2025L, "renta",     860.67,      "Catalu\u00f1a 2025: renta media",
  "fianzas_incasol", "incasol_fianzas", "municipio", "08019", 2025L, "contratos", 30789,       "Barcelona 2025: contratos",
  "fianzas_incasol", "incasol_fianzas", "municipio", "08019", 2025L, "renta",     1134.61,     "Barcelona 2025: renta media",
  "fianzas_gva",     "gva_fianzas",     "municipio", "03014", 2025L, "renta",     885.84,      "Alicante/Alacant 2025: media de las fianzas",
  "fianzas_emal",    "gv_emal",         "ccaa",      "16",    2025L, "contratos", 16301,       "Euskadi 2025: fianzas",
  "fianzas_emal",    "gv_emal",         "ccaa",      "16",    2025L, "renta",     868.54,      "Euskadi 2025: renta media",
  "fianzas_emal",    "gv_emal",         "municipio", "01059", 2025L, "contratos", 2072,        "Vitoria-Gasteiz 2025: fianzas",
  "fianzas_emal",    "gv_emal",         "municipio", "01059", 2025L, "renta",     832.56,      "Vitoria-Gasteiz 2025: renta media",
  "fianzas_ibavi",   "ibavi_fianzas",   "ccaa",      "04",    2025L, "contratos", 4510,        "Illes Balears 2025: fianzas",
  "fianzas_ibavi",   "ibavi_fianzas",   "ccaa",      "04",    2025L, "renta",     1390.38,     "Illes Balears 2025: media",
  "fianzas_ibavi",   "ibavi_fianzas",   "ccaa",      "04",    2024L, "contratos", 4764,        "Illes Balears 2024: fianzas",
  "fianzas_ibavi",   "ibavi_fianzas",   "ccaa",      "04",    2024L, "renta",     1046.42,     "Illes Balears 2024: media"
)

# Rango habitual de la renta media de un municipio (alerta fianzas_rango), € al mes.
FIANZAS_RANGO <- c(200, 3000)

# Compuerta. `unidas`: fianzas_unir(); `filas`: armonizar_fianzas(); `incasol`: la lectura del
# Incasòl (para la suma); `gva`: gva_fianzas_agregar(); `ibavi`: ibavi_fianzas_leer(); `serpavi`:
# filas del alquiler mensual (8) del SERPAVI. Comprobaciones:
#   fianzas_incasol, fianzas_emal, fianzas_ibavi (bloqueo, exacto) y fianzas_gva (bloqueo, ±1 €): las
#     cifras de FIANZAS_REFERENCIAS;
#   fianzas_umbral (bloqueo): cifras de renta con menos de 6 contratos (CV) o fianzas (Incasòl);
#   fianzas_estado (bloqueo): filas con valor y estado «secreto», o sin valor y estado «dato»;
#   fianzas_territorios (alerta): filas fuera del seccionado de 2021;
#   fianzas_suma (alerta, ±1): por año, diferencia en % entre la suma de los contratos de los
#     municipios catalanes y los de Cataluña;
#   fianzas_serpavi (alerta, 1,5 ± 0,5): por comunidad, en el último año con mediana del SERPAVI
#     (vivienda colectiva), la media de los contratos nuevos entre esa mediana: los nuevos, por
#     encima de los vigentes y sin llegar al doble. Con Illes Balears, del IBAVI;
#   fianzas_rango (alerta): municipios y años con renta fuera de FIANZAS_RANGO.
comprobar_fianzas <- function(unidas, filas, incasol, gva, ibavi, serpavi, territorios, referencias = FIANZAS_REFERENCIAS) {
  fila <- function(id, detalle, calculado, anio = NA_integer_, referencia = 0) {
    tibble::tibble(id = id, anio = as.integer(anio), detalle = detalle, calculado = as.numeric(calculado),
                   referencia = as.numeric(referencia))
  }
  todas <- dplyr::bind_rows(unidas, dplyr::mutate(ibavi, estado = "dato", fuente = "ibavi_fianzas"))
  ref <- referencias
  ref$calculado <- vapply(seq_len(nrow(ref)), function(i) {
    x <- todas[todas$fuente == ref$fuente[i] & todas$nivel == ref$nivel[i] & todas$geo_id == ref$geo_id[i] &
                 todas$anio == ref$anio[i], ref$medida[i], drop = TRUE]
    if (length(x) == 1L) x else NA_real_
  }, 0)
  out <- list(fila(ref$id, ref$detalle, ref$calculado, ref$anio, ref$referencia))

  pocos_gva <- sum(!is.na(gva$media) & gva$fianzas < GVA_FIANZAS_UMBRAL)
  pocos_inc <- sum(!is.na(incasol$renta) & incasol$contratos < GVA_FIANZAS_UMBRAL)
  out <- c(out, list(fila("fianzas_umbral", "cifras de renta con menos de 6 fianzas (CV)", pocos_gva),
                     fila("fianzas_umbral", "cifras de renta con menos de 6 contratos (Catalu\u00f1a)", pocos_inc)))

  mal_estado <- sum((!is.na(filas$valor) & filas$estado %in% c("secreto", "ausente")) |
                      (is.na(filas$valor) & filas$estado %in% c("dato", "estimado")))
  out <- c(out, list(fila("fianzas_estado", "filas con valor y estado sin cifra, o sin valor y estado con cifra", mal_estado)))

  fuera <- dplyr::anti_join(unidas, dplyr::select(territorios, nivel, geo_id = codigo), by = c("nivel", "geo_id"))
  out <- c(out, list(fila("fianzas_territorios", "filas fuera del seccionado de 2021", nrow(fuera))))

  suma <- incasol |>
    dplyr::filter(nivel %in% c("municipio", "ccaa")) |>
    dplyr::group_by(anio) |>
    dplyr::summarise(municipios = sum(contratos[nivel == "municipio"]), total = sum(contratos[nivel == "ccaa"]), .groups = "drop") |>
    dplyr::filter(total > 0)
  out <- c(out, list(fila("fianzas_suma", "contratos de los municipios frente a Catalu\u00f1a (%)",
                          100 * (suma$municipios / suma$total - 1), suma$anio)))

  med <- serpavi |>
    dplyr::filter(indicador == "alquiler_mes", nivel == "ccaa", corte == "tipologia", grupo == "VC", !is.na(valor)) |>
    dplyr::select(geo_id, anio, mediana = valor)
  nuevos <- dplyr::bind_rows(dplyr::filter(unidas, nivel == "ccaa", !is.na(renta)), dplyr::mutate(ibavi, fuente = "ibavi_fianzas")) |>
    dplyr::filter(nivel == "ccaa") |>
    dplyr::inner_join(med, by = c("geo_id", "anio")) |>
    dplyr::group_by(geo_id) |>
    dplyr::filter(anio == max(anio)) |>
    dplyr::ungroup()
  out <- c(out, list(fila("fianzas_serpavi", paste0("comunidad ", nuevos$geo_id, ": media de los nuevos entre la mediana del SERPAVI"),
                          nuevos$renta / nuevos$mediana, nuevos$anio, 1.5)))

  mun <- dplyr::filter(filas, nivel == "municipio", corte == "total", !is.na(valor))
  raros <- dplyr::filter(mun, valor < FIANZAS_RANGO[1] | valor > FIANZAS_RANGO[2])
  out <- c(out, list(fila("fianzas_rango", paste0("municipios y a\u00f1os con renta fuera de ", FIANZAS_RANGO[1], "-",
                                                    FIANZAS_RANGO[2], " \u20ac", if (nrow(raros)) paste0(": ", paste(head(paste(raros$geo_id, raros$anio), 5), collapse = ", ")) else ""),
                          nrow(raros))))
  dplyr::bind_rows(out)
}
