# Indicadores 41 a 43 (decisiones del autor, 12-dic-2026): el criterio b) del art. 18.3 de la Ley
# 12/2023, por el derecho a la vivienda, para declarar una zona de mercado residencial tensionado: que
# el precio de compra o alquiler haya crecido en los cinco años anteriores al menos tres puntos más que
# el IPC de la comunidad autónoma. Para cada territorio con precio y cada año t:
#   subida del precio (corte subida, grupo precio) = 100 × (precio de t / precio de t − 5 − 1);
#   subida del IPC (corte subida, grupo ipc) = 100 × (IPC de t / IPC de t − 5 − 1), con la media anual
#     del índice general de la comunidad del territorio (tabla 76150 del INE) y, en España, la nacional;
#   diferencia (corte total) = subida del precio − subida del IPC, en puntos: la cifra del mapa.
# Una fuente por indicador, sin mezclarlas (regla 5): 41, el alquiler con el índice del IPVA del INE
# (alquileres declarados en el IRPF; sin País Vasco ni Navarra); 42, la compra con el valor tasado del
# MIVAU (media anual de sus cuatro trimestres, ponderada por las tasaciones, como el indicador 12); 43,
# la compra con el precio por m² de Registradores (el cuarto trimestre, que acumula el año, como el 11).
# Cada fuente, en sus niveles nativos (regla 1): el cociente es de la serie del propio territorio.
# Ventanas de años naturales (la ley cuenta desde la fecha de cada declaración). La diferencia se
# calcula con las dos subidas sin redondear: la que da la ficha puede no ser, en una décima, la resta
# de las dos que da al lado. No se da veredicto («cumple»): la leyenda marca los tres puntos, y el
# resultado puede cambiar con la fuente (decisiones del autor, 12-dic-2026).
# Estado: «dato» con los dos precios y los dos índices; si falta alguno, «ausente».

TENSIONADA_VENTANA <- 5L
TENSIONADA_PUNTOS <- 3
TENSIONADA <- tibble::tribble(
  ~indicador,            ~fuente_precio,
  "subida_alquiler_ipc", "ine_ipva",
  "subida_tasado_ipc",   "mivau_valor_tasado",
  "subida_compra_ipc",   "registradores"
)
TENSIONADA_ANIOS <- list(subida_alquiler_ipc = 2016:2024, subida_tasado_ipc = 2015:2025, subida_compra_ipc = 2015:2025)
TENSIONADA_NIVELES <- c("nacional", "ccaa", "provincia", "municipio", "distrito")

# Precio de cada fuente: una fila por nivel, territorio y año (nivel, geo_id, anio, precio).
#   IPVA: el índice general (base 2015) de cada nivel desde su tabla, como el indicador 10;
#   valor tasado: valor_tasado_anual() (NA sin los cuatro trimestres), como el 12;
#   Registradores: registradores_anual(), como el 11.
tensionada_precios_ipva <- function(ipva) {
  propia <- c(ccaa = TABLAS_IPVA[["ccaa"]], nacional = TABLAS_IPVA[["ccaa"]], provincia = TABLAS_IPVA[["provincia"]],
              municipio = TABLAS_IPVA[["municipio"]], distrito = TABLAS_IPVA[["distrito"]])
  x <- ipva |>
    dplyr::filter(medida == "indice", tipologia == "total", contrato == "total", nivel %in% names(propia)) |>
    dplyr::filter(tabla == propia[nivel]) |>
    dplyr::transmute(nivel, geo_id, anio, precio = valor)
  if (anyDuplicated(x[c("nivel", "geo_id", "anio")])) stop("IPVA: \u00edndices repetidos", call. = FALSE)
  x
}

tensionada_precios_tasado <- function(anual) {
  dplyr::transmute(anual, nivel, geo_id, anio, precio = valor)
}

tensionada_precios_registradores <- function(registradores) {
  a <- registradores_anual(registradores)
  dplyr::transmute(a, nivel, geo_id, anio, precio = precio_m2)
}

# Código de la comunidad cuyo IPC va con cada territorio: España, «00»; una comunidad, el suyo; una
# provincia, un municipio o un distrito, la comunidad de su provincia (las dos primeras cifras del
# código), según territorios_2021 (columna `superior` de las provincias). Sin comunidad, NA.
tensionada_ccaa_ipc <- function(nivel, geo_id, territorios) {
  prov <- territorios[territorios$nivel == "provincia", ]
  ccaa_de <- stats::setNames(prov$superior, prov$codigo)
  dplyr::case_when(nivel == "nacional" ~ "00",
                   nivel == "ccaa" ~ geo_id,
                   nivel %in% c("provincia", "municipio", "distrito") ~ unname(ccaa_de[substr(geo_id, 1, 2)]),
                   TRUE ~ NA_character_)
}

# Subida en `ventana` años de una serie (geo, anio, valor): 100 × (valor de t / valor de t − ventana − 1),
# con NA si falta alguno de los dos o el de partida no es positivo.
subida_ventana <- function(actual, inicial) {
  ifelse(is.na(actual) | is.na(inicial) | inicial <= 0, NA_real_, 100 * (actual / inicial - 1))
}

# Términos de cada territorio con precio y año de `anios`: los dos precios, la comunidad del IPC, sus
# dos índices, las dos subidas, la diferencia y el estado.
tensionada_terminos <- function(precios, ipc_ccaa, territorios, anios, ventana = TENSIONADA_VENTANA) {
  precios <- precios[precios$nivel %in% TENSIONADA_NIVELES, ]
  base <- dplyr::transmute(precios, nivel, geo_id, anio = anio + ventana, precio_inicial = precio)
  idx <- dplyr::select(ipc_ccaa, ccaa_ipc = geo_id, anio, ipc = indice)
  idx_inicial <- dplyr::transmute(ipc_ccaa, ccaa_ipc = geo_id, anio = anio + ventana, ipc_inicial = indice)
  precios |>
    dplyr::filter(anio %in% anios) |>
    dplyr::left_join(base, by = c("nivel", "geo_id", "anio")) |>
    dplyr::mutate(ccaa_ipc = tensionada_ccaa_ipc(nivel, geo_id, territorios)) |>
    dplyr::left_join(idx, by = c("ccaa_ipc", "anio")) |>
    dplyr::left_join(idx_inicial, by = c("ccaa_ipc", "anio")) |>
    dplyr::mutate(subida_precio = subida_ventana(precio, precio_inicial),
                  subida_ipc = subida_ventana(ipc, ipc_inicial),
                  diferencia = subida_precio - subida_ipc,
                  estado = ifelse(is.na(diferencia), "ausente", "dato")) |>
    dplyr::arrange(nivel, geo_id, anio)
}

# Un indicador en el formato de la tabla larga: tres filas por territorio y año (la diferencia, sin
# corte, y las dos subidas, con el corte subida). Sin diferencia, las tres van «ausente» y sin valor.
armonizar_tensionada <- function(terminos, indicador, version) {
  fila <- function(corte, grupo, valor) {
    dplyr::transmute(terminos, geo_id, nivel, anio, indicador = indicador, corte = corte, grupo = grupo,
                     valor = ifelse(terminos$estado == "dato", valor, NA_real_), estado)
  }
  dplyr::bind_rows(fila("total", "total", terminos$diferencia),
                   fila("subida", "precio", terminos$subida_precio),
                   fila("subida", "ipc", terminos$subida_ipc)) |>
    dplyr::mutate(fuente = "calculo_propio", geo_ref = "2021", version = version) |>
    dplyr::select(dplyr::all_of(COLUMNAS_TABLA_LARGA))
}

# Los tres indicadores: lista de términos con el nombre de cada indicador.
tensionada_todos <- function(ipva, valor_tasado_anual, registradores, ipc_ccaa, territorios) {
  precios <- list(subida_alquiler_ipc = tensionada_precios_ipva(ipva),
                  subida_tasado_ipc = tensionada_precios_tasado(valor_tasado_anual),
                  subida_compra_ipc = tensionada_precios_registradores(registradores))
  lapply(stats::setNames(TENSIONADA$indicador, TENSIONADA$indicador), function(ind) {
    tensionada_terminos(precios[[ind]], ipc_ccaa, territorios, TENSIONADA_ANIOS[[ind]])
  })
}

armonizar_tensionada_todos <- function(terminos, version) {
  dplyr::bind_rows(lapply(names(terminos), function(ind) armonizar_tensionada(terminos[[ind]], ind, version)))
}

# Referencias de la compuerta (tensionada_referencia; comprobadas a mano con las cifras
# publicadas): diferencia en puntos.
#   Comunidad de Madrid 2025, valor tasado: con el año del indicador 12 (los cuatro trimestres ponderados
#     por las tasaciones), +41,77 % (de 2.601,3 a 3.687,8 €/m²) frente a +20,37 % del IPC de la
#     comunidad: 21,40 puntos. Con la media simple de los trimestres (2.602,5 y 3.685,6 €/m², +41,62 %),
#     que no es la del atlas, saldrían 21,25;
#   España 2025, Registradores: +30,12 % frente a +22,08 % del IPC nacional: 8,04 puntos.
TENSIONADA_REFERENCIAS <- tibble::tribble(
  ~indicador,          ~nivel,     ~geo_id, ~anio, ~referencia, ~detalle,
  "subida_tasado_ipc", "ccaa",     "13",    2025L, 21.40,       "Comunidad de Madrid, 2025, valor tasado (puntos)",
  "subida_compra_ipc", "nacional", "00",    2025L, 8.04,        "Espa\u00f1a, 2025, Registradores (puntos)"
)

# Compuerta de los indicadores 41 a 43 (inventario/referencias_validacion.csv):
#   tensionada_referencia (bloqueo, ±0,01): las cifras de TENSIONADA_REFERENCIAS;
#   tensionada_enlace (bloqueo, ±0,3): por territorio del IPVA y año, diferencia máxima (puntos) entre
#     la subida en cinco años con los índices publicados y con las cinco variaciones anuales publicadas
#     (un decimal cada una): vigila que el índice leído sea el de la serie;
#   tensionada_ipc (bloqueo): territorios con precio cuyo IPC no se encuentra (sin comunidad, o
#     comunidad sin índice en alguno de los dos años);
#   tensionada_estado (bloqueo): filas con valor y estado «ausente», o sin valor y estado «dato»;
#   tensionada_rango (alerta, ±60): por indicador y año, la diferencia más alejada de cero.
comprobar_tensionada <- function(terminos, larga, ipva, referencias = TENSIONADA_REFERENCIAS) {
  fila <- function(id, detalle, calculado, anio = NA_integer_, referencia = 0) {
    tibble::tibble(id = id, anio = as.integer(anio), detalle = detalle, calculado = as.numeric(calculado),
                   referencia = as.numeric(referencia))
  }
  maximo <- function(x) if (length(x)) max(x) else NA_real_   # sin filas, dplyr evalua igual una vez
  ref <- referencias
  ref$calculado <- vapply(seq_len(nrow(ref)), function(i) {
    t <- terminos[[ref$indicador[i]]]
    x <- t$diferencia[t$nivel == ref$nivel[i] & t$geo_id == ref$geo_id[i] & t$anio == ref$anio[i]]
    if (length(x) == 1L) x else NA_real_
  }, 0)
  out <- list(fila("tensionada_referencia", ref$detalle, ref$calculado, ref$anio, ref$referencia))
  # enlace del IPVA: índices frente a variaciones encadenadas
  propia <- c(ccaa = TABLAS_IPVA[["ccaa"]], nacional = TABLAS_IPVA[["ccaa"]], provincia = TABLAS_IPVA[["provincia"]],
              municipio = TABLAS_IPVA[["municipio"]], distrito = TABLAS_IPVA[["distrito"]])
  var <- ipva |>
    dplyr::filter(medida == "variacion", tipologia == "total", contrato == "total", nivel %in% names(propia)) |>
    dplyr::filter(tabla == propia[nivel]) |>
    dplyr::select(nivel, geo_id, anio, v = valor)
  t41 <- terminos[["subida_alquiler_ipc"]]
  enlace <- t41[!is.na(t41$subida_precio), c("nivel", "geo_id", "anio", "subida_precio")] |>
    dplyr::inner_join(dplyr::rename(var, anio_v = anio), by = c("nivel", "geo_id"), relationship = "many-to-many") |>
    dplyr::filter(anio_v > anio - TENSIONADA_VENTANA, anio_v <= anio) |>
    dplyr::group_by(nivel, geo_id, anio, subida_precio) |>
    dplyr::summarise(n = dplyr::n(), encadenada = 100 * (prod(1 + v / 100) - 1), .groups = "drop") |>
    dplyr::filter(n == TENSIONADA_VENTANA, !is.na(encadenada)) |>
    dplyr::group_by(anio) |>
    dplyr::summarise(calculado = maximo(abs(subida_precio - encadenada)), .groups = "drop")
  out <- c(out, list(fila("tensionada_enlace", "puntos de subida en cinco a\u00f1os: \u00edndices frente a variaciones",
                          enlace$calculado, enlace$anio)))
  for (ind in names(terminos)) {
    t <- terminos[[ind]]
    con_precio <- !is.na(t$subida_precio)
    out <- c(out, list(fila("tensionada_ipc", paste(ind, "territorios con precio y sin IPC"),
                            sum(con_precio & is.na(t$subida_ipc)))))
    r <- t[!is.na(t$diferencia), ] |>
      dplyr::group_by(anio) |>
      dplyr::summarise(calculado = maximo(abs(diferencia)), .groups = "drop")
    out <- c(out, list(fila("tensionada_rango", paste(ind, "diferencia m\u00e1s alejada de cero (puntos)"),
                            r$calculado, r$anio)))
  }
  l <- larga[larga$indicador %in% names(terminos), ]
  out <- c(out, list(fila("tensionada_estado", "filas con valor y estado que no casan",
                          sum((!is.na(l$valor) & l$estado == "ausente") | (is.na(l$valor) & l$estado == "dato")))))
  dplyr::bind_rows(out)
}
