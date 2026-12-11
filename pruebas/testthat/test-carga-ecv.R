# Indicadores 37 a 40 (carga de la vivienda con el umbral del 30 % de la Ley 12/2023, con la ECV;
# R/fuente_ine_ecv_carga.R) y los mapas solo de comunidades de la web (nivel_minimo «ccaa»;
# R/web_exportar.R), con datos inventados. Decisiones del autor, 11-dic-2026.
# Ejecutar desde la raíz del proyecto: testthat::test_dir("pruebas/testthat")

REFERENCIAS_CARGA <- readr::read_csv(file.path("..", "..", "inventario", "referencias_validacion.csv"),
                                     show_col_types = FALSE, col_types = readr::cols(.default = "c"))

# Hogares de una ola: inquilinos de mercado (3) e hipotecados (2) de Madrid (ES30) y Ceuta (ES63), más
# un propietario sin hipoteca (1), que no cuenta.
hogares_carga_prueba <- function(anio = 2025L, region = c("ES30", "ES30", "ES30", "ES63", "ES30", "ES30", "ES30")) {
  tibble::tibble(
    anio = anio, id_hogar = paste0(anio, 1:7), region = region,
    peso_hogar = c(100, 300, 200, 50, 100, 100, 500),
    tenencia = c(3L, 3L, 2L, 2L, 3L, 2L, 1L),
    gasto_vivienda_mes = c(1000, 500, 300, 200, 700, 400, 100),
    renta_disponible = c(30000, 30000, 40000, 20000, -500, 50000, 20000),
    cuota_hipoteca_mes = c(NA, NA, 900, 600, NA, NA, NA),
    cuota_marca = c("", "", "1", "1", "", "-2", "")
  )
}

test_that("37 a 40: carga media (cociente de medias) y hogares por encima del 30 %, en Espa\u00f1a ola a ola", {
  h <- hogares_carga_ecv(hogares_carga_prueba())
  # fuera: el propietario sin hipoteca y el hipotecado sin cuota
  expect_equal(nrow(h), 5L)
  expect_equal(h$carga[h$tenencia == 3L], 12 * c(1000, 500, 700))
  expect_equal(h$carga[h$tenencia == 2L], 12 * c(900, 600))
  # 12 000 / 30 000 = 40 %: por encima; 6 000 / 30 000 = 20 %: por debajo; renta negativa: por encima
  expect_equal(h$sobre_umbral[h$tenencia == 3L], c(TRUE, FALSE, TRUE))
  c <- calcular_carga_ecv(hogares_carga_prueba())
  es <- c[c$ambito == "ES", ]
  alq <- es[es$tenencia == 3L, ]
  expect_equal(alq$carga_media, 100 * (100 * 12000 + 300 * 6000 + 100 * 8400) / (100 * 30000 + 300 * 30000 + 100 * -500))
  expect_equal(alq$sobre_umbral, 100 * (100 + 100) / 500)
  expect_equal(alq$n, 3)
  hip <- es[es$tenencia == 2L, ]
  expect_equal(hip$carga_media, 100 * (200 * 10800 + 50 * 7200) / (200 * 40000 + 50 * 20000))
  expect_equal(hip$sobre_umbral, 100 * 50 / 250)   # 7 200 / 20 000 = 36 %
  # una sola ola: sin trienio, sin comunidades
  expect_false(any(c$ambito != "ES"))
})

test_that("comunidades por trienios: cada ola con un tercio de su peso y los hogares distintos estimados", {
  olas <- dplyr::bind_rows(hogares_carga_prueba(2023L), hogares_carga_prueba(2024L), hogares_carga_prueba(2025L))
  c <- calcular_carga_ecv(olas)
  madrid <- c[c$ambito == "ES30" & c$tenencia == 3L, ]
  expect_equal(madrid$anio, 2025L)
  expect_equal(madrid$anio_inicio, 2023L)
  expect_equal(madrid$n_hogares, 9L)                 # 3 por ola
  expect_equal(madrid$n, floor(3 + 0.25 * 6))        # n_distintas_rotacion(): la primera ola y una cuarta parte de las demás
  # las tres olas iguales: la misma cifra que una sola
  una <- calcular_carga_ecv(hogares_carga_prueba())
  expect_equal(madrid$carga_media, una$carga_media[una$ambito == "ES" & una$tenencia == 3L])
  # España, una fila por ola
  expect_equal(sort(c$anio[c$ambito == "ES" & c$tenencia == 3L]), 2023:2025)
})

test_that("en la tabla larga: comunidades con el c\u00f3digo del INE, Espa\u00f1a \u00ab00\u00bb y secreto con menos de 20 hogares", {
  ccaa <- tibble::tibble(codigo = c("13", "18"), nombre_ine = c("Madrid", "Ceuta"), nuts2 = c("ES30", "ES63"))
  carga <- tibble::tibble(ambito = c("ES", "ES30", "ES63"), tenencia = 3L, anio_inicio = c(2025L, 2023L, 2023L),
                          anio = 2025L, carga_media = c(30, 32, 25), sobre_umbral = c(54, 56, 45),
                          n_hogares = c(3000L, 1400L, 30L), n = c(3000, 670, 19))
  l <- armonizar_carga_ecv(carga, ccaa, version = "v")
  expect_named(l, COLUMNAS_TABLA_LARGA)
  expect_setequal(unique(l$indicador), c("carga_alquiler_renta", "sobreesfuerzo_alquiler"))   # solo inquilinos en la prueba
  v <- function(ind, geo) l$valor[l$indicador == ind & l$geo_id == geo]
  expect_equal(v("carga_alquiler_renta", "00"), 30)
  expect_equal(v("sobreesfuerzo_alquiler", "13"), 56)
  expect_equal(l$estado[l$geo_id == "18"], c("secreto", "secreto"))
  expect_true(all(is.na(l$valor[l$geo_id == "18"])))
  expect_equal(unique(l$nivel[l$geo_id == "13"]), "ccaa")
  expect_equal(unique(l$fuente), "ine_ecv")
  inv <- function(f) readr::read_csv(file.path("..", "..", "inventario", f), show_col_types = FALSE)
  expect_no_error(validar_tabla_larga(l, inv("indicadores.csv"), inv("fuentes.csv"), inv("vocabulario.csv")))
})

test_that("compuerta: los inquilinos son los del 22, todos con comunidad, y la cuota sin declarar avisa", {
  ccaa <- tibble::tibble(codigo = c("13", "18"), nombre_ine = c("Madrid", "Ceuta"), nuts2 = c("ES30", "ES63"))
  hog <- hogares_carga_prueba()
  c <- calcular_carga_ecv(hog)
  sobrecarga <- tibble::tibble(anio = 2025L, corte = c("tenencia", "tenencia"), grupo = c("RENT_MKT", "OWN_L"),
                               n_hogares = c(3L, 2L))
  r <- comprobar_carga_ecv(hog, c, sobrecarga, ccaa)
  expect_setequal(unique(r$id), c("carga_ecv_universo", "carga_ecv_regiones", "carga_ecv_rango", "carga_ecv_cuota"))
  expect_equal(r$calculado[r$id == "carga_ecv_universo"], 3)
  expect_equal(r$calculado[r$id == "carga_ecv_regiones"], 0)
  expect_equal(r$calculado[r$id == "carga_ecv_cuota"], 100 / 3)   # uno de los tres hipotecados sin cuota
  bloqueo <- r[r$id != "carga_ecv_cuota", ]
  expect_silent(validar_referencias(bloqueo, REFERENCIAS_CARGA))
  expect_warning(validar_referencias(r, REFERENCIAS_CARGA), "carga_ecv_cuota")
  # un inquilino que el 22 no tiene, y un hogar de una región que no es comunidad
  mal <- comprobar_carga_ecv(hogares_carga_prueba(region = c("ES30", "ES30", "ES30", "ES63", "ESZZ", "ES30", "ES30")),
                             c, dplyr::mutate(sobrecarga, n_hogares = n_hogares - 1L), ccaa)
  expect_equal(mal$calculado[mal$id == "carga_ecv_regiones"], 1)
  expect_error(validar_referencias(mal[mal$id != "carga_ecv_cuota", ], REFERENCIAS_CARGA), "carga_ecv_universo")
})

test_that("web: un indicador solo de comunidades tiene mapa con nivel_minimo \u00abccaa\u00bb; los de la familia E, no", {
  catalogo <- tibble::tibble(clave = c("carga_alquiler_renta", "sobrecarga", "precio_compra_m2"),
                             indicador = clave, corte = "total", grupo_web = "total",
                             niveles = list(c("ccaa", "nacional"), c("ccaa", "nacional"), c("provincia", "ccaa", "nacional")))
  ind <- tibble::tibble(id = c(37, 22, 11), codigo = c("carga_alquiler_renta", "sobrecarga", "precio_compra_m2"),
                        familia = c("C esfuerzo", "E sobrecarga y acceso", "B coste de la vivienda"),
                        unidad_es = c("% de la renta media", "% de la poblaci\u00f3n", "\u20ac por m\u00b2"),
                        cortes_web = c("27;28;30;32;34;36", "4;6;8;10;15", "1000;1250;1500;2000;2500"))
  m <- mapas_web(catalogo, ind)
  expect_equal(m$carga_alquiler_renta$nivel_minimo, "ccaa")
  expect_equal(m$precio_compra_m2$nivel_minimo, "provincia")
  expect_null(m$sobrecarga)
  expect_true("ccaa" %in% NIVELES_MAPA_WEB)
})

test_that("inventario: los cuatro indicadores, con su men\u00fa, sus cortes de comunidad y sus compuertas", {
  ind <- readr::read_csv(file.path("..", "..", "inventario", "indicadores.csv"), show_col_types = FALSE,
                         col_types = readr::cols(.default = "c"))
  f <- ind[ind$codigo %in% CARGAS_ECV$indicador, ]
  expect_equal(f$id, c("37", "38", "39", "40"))
  expect_equal(f$menu, c("alquiler", "compra", "alquiler", "compra"))
  expect_true(all(startsWith(f$familia, "C")))
  cortes <- leer_cortes_niveles(file.path("..", "..", "inventario", "cortes_web_niveles.csv"))
  j <- cortes[cortes$indicador %in% CARGAS_ECV$indicador, ]
  expect_equal(nrow(j), 4L)
  expect_equal(unique(j$juego), "provincia_ccaa")
  ids <- c("carga_ecv_universo", "carga_ecv_regiones", "carga_ecv_rango", "carga_ecv_cuota", "carga_ecv_salto", "carga_ecv_fiabilidad")
  expect_true(all(ids %in% REFERENCIAS_CARGA$id))
})
