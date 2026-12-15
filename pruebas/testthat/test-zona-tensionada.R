# Indicadores 41 a 43 (criterio b del art. 18.3 de la Ley 12/2023: la subida del precio en cinco años
# frente a la del IPC de la comunidad; R/derivados_tensionada.R) y el IPC por comunidades (tabla 76150;
# R/fuente_ine_ipc.R), con datos inventados. Decisiones del autor, 12-dic-2026.
# Ejecutar desde la raíz del proyecto: testthat::test_dir("pruebas/testthat")

REFERENCIAS_TENSIONADA <- readr::read_csv(file.path("..", "..", "inventario", "referencias_validacion.csv"),
                                          show_col_types = FALSE, col_types = readr::cols(.default = "c"))
leer_inventario_tensionada <- function(f) {
  readr::read_csv(file.path("..", "..", "inventario", f), show_col_types = FALSE, col_types = readr::cols(.default = "c"))
}

# IPC: España sube un 2 % al año y Madrid un 1 %, de 2015 a 2025
ipc_ccaa_prueba <- function() {
  dplyr::bind_rows(
    tibble::tibble(geo_id = "00", anio = 2015:2025, indice = 80 * 1.02^(0:10)),
    tibble::tibble(geo_id = "13", anio = 2015:2025, indice = 85 * 1.01^(0:10))
  ) |> dplyr::mutate(variacion = NA_real_)
}

territorios_prueba <- tibble::tibble(nivel = c("ccaa", "provincia", "municipio"), codigo = c("13", "28", "28079"),
                                     nombre = c("Madrid", "Madrid", "Madrid"), superior = c(NA, "13", "28"))

test_that("IPC por comunidades: lee la tabla 76150 con Espa\u00f1a y el c\u00f3digo de cada comunidad, y se para si falta un a\u00f1o", {
  f <- tempfile(fileext = ".csv")
  filas <- c("\ufeffComunidades y Ciudades Aut\u00f3nomas;Grupos ECOICOP ver.2;Tipo de dato;Periodo;Total",
             "Nacional;\u00cdndice general;Media anual;2025;100",
             "Nacional;\u00cdndice general;Media anual;2024;97,397",
             "Nacional;\u00cdndice general;Variaci\u00f3n de las medias anuales;2025;2,7",
             "13 Madrid, Comunidad de;\u00cdndice general;Media anual;2025;100",
             "13 Madrid, Comunidad de;\u00cdndice general;Media anual;2024;97,137",
             "13 Madrid, Comunidad de;Alimentos y bebidas no alcoh\u00f3licas;Media anual;2025;100")
  writeLines(enc2utf8(filas), f, useBytes = TRUE)
  x <- ipc_leer_ccaa(f)
  expect_equal(sort(unique(x$geo_id)), c("00", "13"))
  expect_equal(x$indice[x$geo_id == "13" & x$anio == 2024L], 97.137)
  expect_equal(x$variacion[x$geo_id == "00" & x$anio == 2025L], 2.7)
  writeLines(enc2utf8(filas[-6]), f, useBytes = TRUE)   # Madrid sin 2024
  expect_error(ipc_leer_ccaa(f), "serie cortada en 13")
})

test_that("compuerta del IPC por comunidades: territorios, Espa\u00f1a igual que la tabla nacional y la subida de Madrid", {
  ipc_ccaa <- tibble::tibble(geo_id = c("00", "00", "13", "13"), anio = c(2020L, 2025L, 2020L, 2025L),
                             indice = c(81.915, 100, 83.078, 100), variacion = NA_real_)
  ipc <- tibble::tibble(anio = c(2020L, 2025L), indice = c(81.915, 100), variacion = NA_real_)
  r <- ipc_comprobar_ccaa(ipc_ccaa, ipc)
  expect_equal(r$calculado[r$id == "ipc_ccaa_territorios"], 18)   # faltan 18 de las 19 comunidades
  expect_equal(r$calculado[r$id == "ipc_ccaa_nacional"], 0)
  expect_equal(r$calculado[r$id == "ipc_ccaa_madrid"], 100 * (100 / 83.078 - 1))
  expect_silent(validar_referencias(r[r$id %in% c("ipc_ccaa_nacional", "ipc_ccaa_madrid"), ], REFERENCIAS_TENSIONADA))
  expect_error(validar_referencias(r[r$id == "ipc_ccaa_territorios", ], REFERENCIAS_TENSIONADA), "ipc_ccaa_territorios")
})

test_that("criterio b: subida del precio en cinco a\u00f1os menos la del IPC de su comunidad (Espa\u00f1a, el nacional)", {
  precios <- tibble::tibble(nivel = c(rep("nacional", 2), rep("municipio", 2), "provincia"),
                            geo_id = c("00", "00", "28079", "28079", "28"),
                            anio = c(2020L, 2025L, 2020L, 2025L, 2025L),
                            precio = c(1000, 1300, 2000, 3000, 2500))
  t <- tensionada_terminos(precios, ipc_ccaa_prueba(), territorios_prueba, anios = 2025L)
  es <- t[t$geo_id == "00", ]
  expect_equal(es$subida_precio, 30)
  expect_equal(es$subida_ipc, 100 * (1.02^5 - 1))
  expect_equal(es$diferencia, 30 - 100 * (1.02^5 - 1))
  mun <- t[t$geo_id == "28079", ]
  expect_equal(mun$ccaa_ipc, "13")
  expect_equal(mun$subida_ipc, 100 * (1.01^5 - 1))
  expect_equal(mun$diferencia, 50 - 100 * (1.01^5 - 1))
  # sin el precio de cinco años antes, ausente
  expect_equal(t$estado[t$geo_id == "28"], "ausente")
  expect_true(is.na(t$diferencia[t$geo_id == "28"]))
  # solo los años pedidos
  expect_equal(unique(t$anio), 2025L)
})

test_that("en la tabla larga: la diferencia sin corte y las dos subidas con el corte subida", {
  precios <- tibble::tibble(nivel = "nacional", geo_id = "00", anio = c(2020L, 2025L), precio = c(1000, 1300))
  t <- tensionada_terminos(dplyr::bind_rows(precios, tibble::tibble(nivel = "provincia", geo_id = "28", anio = 2025L, precio = 1)),
                           ipc_ccaa_prueba(), territorios_prueba, anios = 2025L)
  l <- armonizar_tensionada(t, "subida_compra_ipc", version = "v")
  expect_named(l, COLUMNAS_TABLA_LARGA)
  expect_equal(nrow(l), 6L)
  v <- function(corte, grupo, geo = "00") l$valor[l$corte == corte & l$grupo == grupo & l$geo_id == geo]
  expect_equal(v("total", "total"), v("subida", "precio") - v("subida", "ipc"))
  expect_equal(v("subida", "precio"), 30)
  expect_true(all(is.na(l$valor[l$geo_id == "28"])))
  expect_equal(unique(l$estado[l$geo_id == "28"]), "ausente")
  expect_equal(unique(l$fuente), "calculo_propio")
  expect_no_error(validar_tabla_larga(l, leer_inventario_tensionada("indicadores.csv"), leer_inventario_tensionada("fuentes.csv"),
                                      leer_inventario_tensionada("vocabulario.csv")))
})

test_that("compuerta: las referencias, el enlace con las variaciones del IPVA y los territorios sin IPC", {
  # IPVA de España: +3 % al año de 2015 a 2025, con la variación publicada a un decimal
  idx <- 100 * 1.03^(0:10)
  ipva <- dplyr::bind_rows(
    tibble::tibble(tabla = TABLAS_IPVA[["ccaa"]], nivel = "nacional", geo_id = "00", tipologia = "total", contrato = "total",
                   anio = 2015:2025, medida = "indice", valor = idx),
    tibble::tibble(tabla = TABLAS_IPVA[["ccaa"]], nivel = "nacional", geo_id = "00", tipologia = "total", contrato = "total",
                   anio = 2016:2025, medida = "variacion", valor = 3.0))
  terminos <- list(subida_alquiler_ipc = tensionada_terminos(tensionada_precios_ipva(ipva), ipc_ccaa_prueba(), territorios_prueba,
                                                            anios = 2020:2025))
  l <- armonizar_tensionada_todos(terminos, version = "v")
  ref <- tibble::tibble(indicador = "subida_alquiler_ipc", nivel = "nacional", geo_id = "00", anio = 2025L,
                        referencia = 100 * (1.03^5 - 1.02^5), detalle = "prueba")
  r <- comprobar_tensionada(terminos, l, ipva, referencias = ref)
  expect_equal(r$calculado[r$id == "tensionada_referencia"], ref$referencia)
  expect_equal(max(r$calculado[r$id == "tensionada_enlace"]), 0, tolerance = 1e-9)
  expect_equal(r$calculado[r$id == "tensionada_ipc"], 0)
  expect_equal(r$calculado[r$id == "tensionada_estado"], 0)
  expect_silent(validar_referencias(r[r$id %in% c("tensionada_enlace", "tensionada_ipc", "tensionada_estado"), ], REFERENCIAS_TENSIONADA))
  # una comunidad sin IPC
  sin <- tensionada_terminos(tibble::tibble(nivel = "ccaa", geo_id = "14", anio = c(2020L, 2025L), precio = c(1, 2)),
                             ipc_ccaa_prueba(), territorios_prueba, anios = 2025L)
  r2 <- comprobar_tensionada(list(subida_alquiler_ipc = sin), armonizar_tensionada(sin, "subida_alquiler_ipc", "v"), ipva,
                             referencias = ref[0, ])
  expect_equal(r2$calculado[r2$id == "tensionada_ipc"], 1)
})

test_that("web: mapa del men\u00fa \u00abZona tensionada\u00bb con una d\u00e9cima y las dos subidas al lado", {
  larga <- tibble::tibble(geo_id = "28", nivel = "provincia", anio = 2025L, indicador = "subida_compra_ipc",
                          corte = c("total", "subida", "subida"), grupo = c("total", "precio", "ipc"),
                          valor = c(8.04, 30.12, 22.08), estado = "dato", fuente = "calculo_propio", geo_ref = "2021", version = "v")
  ind <- leer_inventario_tensionada("indicadores.csv")
  s <- series_web(larga, ind)
  expect_setequal(s$clave, c("subida_compra_ipc", "subida_compra_ipc_precio", "subida_compra_ipc_ipc"))
  cat <- catalogo_web(s)
  m <- mapas_web(cat, ind, leer_inventario_tensionada("vocabulario.csv"))
  def <- m$subida_compra_ipc
  expect_equal(def$nivel_minimo, "provincia")
  expect_equal(def$menu, "zona_tensionada")
  expect_equal(def$decimales, 1L)
  expect_equal(def$al_lado, list(precio = "subida_compra_ipc_precio", ipc = "subida_compra_ipc_ipc"))
  expect_null(m$subida_compra_ipc_precio)
})

test_that("inventario: los tres indicadores, el men\u00fa nuevo con el 20, el corte subida y las compuertas", {
  ind <- leer_inventario_tensionada("indicadores.csv")
  f <- ind[ind$codigo %in% TENSIONADA$indicador, ]
  expect_equal(f$id, c("41", "42", "43"))
  expect_equal(unique(f$menu), "zona_tensionada")
  expect_equal(ind$menu[ind$codigo == "zona_tensionada"], "zona_tensionada")
  expect_true(all(vapply(strsplit(f$cortes_web, ";"), function(x) "3" %in% x, TRUE)))   # la leyenda marca los 3 puntos
  voc <- leer_inventario_tensionada("vocabulario.csv")
  expect_true("subida" %in% voc$clave[voc$grupo == "corte"])
  expect_setequal(voc$clave[voc$grupo == "subida"], c("precio", "ipc"))
  ids <- c("ipc_ccaa_territorios", "ipc_ccaa_nacional", "ipc_ccaa_variacion", "ipc_ccaa_madrid", "tensionada_referencia",
           "tensionada_enlace", "tensionada_ipc", "tensionada_estado", "tensionada_rango")
  expect_true(all(ids %in% REFERENCIAS_TENSIONADA$id))
})
