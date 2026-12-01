# Transacciones inmobiliarias del MIVAU (indicadores 30 y 31; R/fuente_mivau_transacciones.R) y
# nombres de los distritos (R/geo_nombres_distritos.R), con datos inventados.
# Ejecutar desde la raíz del proyecto: testthat::test_dir("pruebas/testthat")

test_that("mivau_suma_anual y mivau_valor_medio_anual: los cuatro trimestres o nada", {
  t <- tibble::tibble(nivel = "provincia", geo_id = rep(c("28", "41"), each = 4), anio = 2024L,
                      trimestre = rep(1:4, 2), valor = c(10, 20, 30, 40, 5, NA, 5, 5))
  s <- mivau_suma_anual(t)
  expect_equal(s$valor[s$geo_id == "28"], 100)
  expect_true(is.na(s$valor[s$geo_id == "41"]))
  # valor total en miles de euros entre número: media ponderada, no media de medias
  total <- tibble::tibble(nivel = "nacional", geo_id = "00", anio = 2025L, trimestre = 1:4, valor = c(100, 300, 200, 400))
  n <- tibble::tibble(nivel = "nacional", geo_id = "00", anio = 2025L, trimestre = 1:4, valor = c(1, 1, 2, 4))
  m <- mivau_valor_medio_anual(total, n)
  expect_equal(m$valor, 1000 * 1000 / 8)
  expect_equal(m$compraventas, 8)
  n$valor[2] <- NA
  expect_true(is.na(mivau_valor_medio_anual(total, n)$valor))
})

test_that("mivau_anios_otro_termino: el origen pierde los años con otro término que el de 2021", {
  anual <- tibble::tibble(geo_id = rep(c("29084", "29903", "14030", "14901", "18020", "18999"), each = 4),
                          anio = rep(2018:2021, 6),
                          valor = c(10, 10, 10, 10,  NA, NA, 3, 3,  5, 5, 5, 5,  NA, NA, NA, NA,  1, 1, 1, 1,  NA, NA, 2, 2))
  seg <- tibble::tibble(municipio = c("29903", "18999"), origen = c("29084", "18020"))
  # 29903 está en el seccionado de 2021: su origen tenía otro término antes de 2020
  q <- mivau_anios_otro_termino(anual, seg, municipios_2021 = c("29084", "29903", "18020"))
  expect_equal(q$anio[q$geo_id == "29084"], 2018:2019)
  # 18999 nace después de 2021 (no está en el seccionado): su origen cambia desde 2020
  expect_equal(q$anio[q$geo_id == "18020"], 2020:2021)
  # un municipio de la tabla de segregaciones sin ningún año completo detiene el proceso
  expect_error(mivau_anios_otro_termino(anual, tibble::tibble(municipio = "14901", origen = "14030"), "14030"),
               "ning")
})

test_that("armonizar_mivau_transacciones: indicadores 30 y 31, años completos y municipios de 2021", {
  vm <- tibble::tibble(nivel = c("nacional", "provincia", "provincia"), geo_id = c("00", "29", "29"), anio = c(2025L, 2025L, 2026L),
                       valor = c(200000, 180000, NA))
  n <- tibble::tibble(nivel = c("nacional", "municipio", "municipio", "municipio"), geo_id = c("00", "29084", "29084", "99999"),
                      anio = c(2025L, 2017L, 2025L, 2025L), valor = c(750000, 120, 300, 5))
  quitar <- tibble::tibble(geo_id = "29084", anio = 2017L)
  l <- armonizar_mivau_transacciones(vm, n, quitar, municipios_2021 = "29084", version = "v", anios = 2017:2025)
  expect_setequal(unique(l$indicador), c("valor_escriturado_vivienda", "compraventas_vivienda"))
  expect_false("99999" %in% l$geo_id)                       # fuera del seccionado de 2021
  expect_false(2026L %in% l$anio)                           # año sin completar
  expect_equal(l$estado[l$geo_id == "29084" & l$anio == 2017], "ausente")
  expect_equal(l$valor[l$geo_id == "29084" & l$anio == 2025], 300)
  expect_true(all(l$fuente == "mivau_transacciones"))
  expect_equal(names(l), COLUMNAS_TABLA_LARGA)
})

test_that("comprobar_mivau_transacciones: media recalculada, sumas y segregaciones", {
  terr <- tibble::tibble(nivel = c("ccaa", "provincia", "provincia", "municipio", "municipio", "municipio"),
                         codigo = c("01", "04", "29", "04029", "29084", "29903"), nombre = "x",
                         superior = c(NA, "01", "01", "04", "29", "29"))
  q <- function(nivel, geo_id, valor) tibble::tibble(nivel = nivel, geo_id = geo_id, anio = 2025L, trimestre = 1L, valor = valor)
  numero <- dplyr::bind_rows(q("nacional", "00", 30), q("ccaa", "01", 30), q("provincia", "04", 10), q("provincia", "29", 20))
  libre <- dplyr::bind_rows(q("nacional", "00", 25))
  total <- dplyr::bind_rows(q("nacional", "00", 5000))     # miles de euros: 200.000 € por compraventa
  media <- dplyr::bind_rows(q("nacional", "00", 200000))
  mun <- dplyr::bind_rows(q("municipio", "04029", 10), q("municipio", "29084", 15), q("municipio", "29903", 5)) |>
    dplyr::mutate(anio = c(2025L, 2025L, 2025L))
  # 2024: todos con cifra salvo 29903, que empieza en 2025
  mun_tarde <- dplyr::bind_rows(mun, dplyr::bind_rows(q("municipio", "04029", 9), q("municipio", "29084", 20),
                                                      q("municipio", "29903", NA)) |> dplyr::mutate(anio = 2024L))
  casados <- tibble::tibble(nivel = "municipio", provincia = "29", nombre_mivau = "x", codigo = "29903", nivel_ine = "municipio", origen = "auto")
  seg <- tibble::tibble(municipio = character(), origen = character())
  c0 <- comprobar_mivau_transacciones(numero, libre, total, media, mun_tarde, casados, seg, terr, referencia = c("2024" = 1))
  v <- function(id) c0$calculado[c0$id == id]
  expect_equal(v("mivau_transacciones_media"), 0)
  expect_equal(v("mivau_transacciones_suma"), c(0))
  expect_equal(max(v("mivau_transacciones_municipios")), 0)
  expect_equal(v("mivau_transacciones_segregaciones"), 1)   # 29903 empieza en 2025 sin fila
  c1 <- comprobar_mivau_transacciones(numero, libre, total, media, mun_tarde, casados,
                                      tibble::tibble(municipio = "29903", origen = "29084"), terr, referencia = c("2024" = 1))
  expect_equal(c1$calculado[c1$id == "mivau_transacciones_segregaciones"], 0)
})

test_that("nombres de los distritos: compuerta y exportación", {
  jer <- tibble::tibble(seccion = c("2807901001", "2807902001", "2807902002", "0801901001"),
                        distrito = c("2807901", "2807902", "2807902", "0801901"))
  d <- tibble::tibble(municipio = c("28079", "28079"), distrito = c("01", "02"), nombre = c("Centro", "Arganzuela"),
                      fuente = "https://ejemplo", comprobacion = "geometría")
  c0 <- comprobar_nombres_distritos(d, jer)
  expect_true(all(c0$calculado == 0))
  c1 <- comprobar_nombres_distritos(d[1, ], jer)             # Madrid a medias
  expect_equal(c1$calculado[c1$id == "nombres_distritos_completos"], 1)
  d2 <- dplyr::bind_rows(d, tibble::tibble(municipio = "28079", distrito = "07", nombre = "", fuente = "", comprobacion = ""))
  c2 <- comprobar_nombres_distritos(d2, jer)
  expect_equal(c2$calculado[c2$id == "nombres_distritos_codigos"], 1)
  expect_equal(c2$calculado[c2$id == "nombres_distritos_filas"], 1)
  terr <- tibble::tibble(nivel = c("ccaa", "provincia", "municipio"), codigo = c("13", "28", "28079"),
                         nombre = c("Madrid, Comunidad de", "Madrid", "Madrid"), superior = c(NA, "13", "28"))
  w <- territorios_web(terr, d)
  expect_equal(w$distrito[["2807902"]], "Arganzuela")
  expect_null(territorios_web(terr)$distrito)
})
