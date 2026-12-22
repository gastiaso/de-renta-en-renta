# Especial del Sorteo de Navidad (R/especial_gordo.R, 22-dic-2026): premio neto de un décimo del Gordo
# frente al valor tasado por m² del MIVAU de España, las provincias y los municipios, con la misma vara
# en todas las escalas. Datos inventados: ninguna cifra es de las fuentes.

PREMIOS_INVENTADOS <- tibble::tibble(
  desde = c(2020L, 2022L, 2023L), premio_decimo = c(300000, 400000, 400000),
  exento = c(NA, NA, 40000), tipo_gravamen = c(0, 0, 20), norma = c("a", "b", "c")
)
CAPITALES_INVENTADAS <- tibble::tibble(provincia = c("04", "28"), municipio = c("04013", "28079"))
TERRITORIOS_GORDO <- tibble::tibble(
  nivel = c("provincia", "provincia", "municipio", "municipio", "municipio"),
  codigo = c("04", "28", "04013", "28079", "28005"),
  nombre = c("Almer\u00eda", "Madrid", "Almer\u00eda", "Madrid", "Alcal\u00e1 de Henares")
)
# Valor tasado trimestral, 2022 completo y 2023 hasta el segundo trimestre (año móvil). España y Madrid
# (provincia y capital), con todos los trimestres, y España con un trimestre de 2004, anterior al primer sorteo; la provincia de Almería, sin uno de 2022, y su capital,
# completa; Alcalá, solo desde 2022-T3; una comunidad, que no entra.
tasado_inventado <- function() {
  una <- function(nivel, geo_id, anio, trimestre, valor, tasaciones) {
    tibble::tibble(nivel = nivel, geo_id = geo_id, anio = as.integer(anio), trimestre = as.integer(trimestre),
                   valor = valor, tasaciones = tasaciones)
  }
  dplyr::bind_rows(
    una("nacional", "00", 2022, 1:4, c(1500, 1500, 1700, 1700), c(1000, 1000, 1000, 1000)),
    una("nacional", "00", 2023, 1:2, c(2000, 2000), c(1000, 1000)),
    una("nacional", "00", 2004, 4, 1400, 1000),
    una("provincia", "28", 2022, 1:4, c(2500, 2500, 3500, 3500), c(200, 200, 200, 200)),
    una("provincia", "28", 2023, 1:2, c(4000, 4000), c(200, 200)),
    una("provincia", "04", 2022, c(1, 2, 4), c(1000, 1000, 1000), c(50, 50, 50)),
    una("provincia", "04", 2022, 3, NA_real_, NA_real_),
    una("provincia", "04", 2023, 1:2, c(1100, 1100), c(50, 50)),
    una("municipio", "28079", 2022, 1:4, c(3000, 3000, 4000, 4000), c(100, 100, 300, 300)),
    una("municipio", "28079", 2023, 1:2, c(5000, 5000), c(100, 100)),
    una("municipio", "04013", 2022, 1:4, c(1200, 1200, 1200, 1200), c(10, 10, 10, 10)),
    una("municipio", "04013", 2023, 1:2, c(1300, 1300), c(10, 10)),
    una("municipio", "28005", 2022, 3:4, c(2000, 2000), c(50, 50)),
    una("municipio", "28005", 2023, 1:2, c(2000, 3000), c(50, 140)),
    una("ccaa", "13", 2022, 1:4, 9999, 1)
  )
}
gordo_inventado <- function() {
  gordo_armar(tasado_inventado(), PREMIOS_INVENTADOS, CAPITALES_INVENTADAS, TERRITORIOS_GORDO,
              versiones = c(mivau_valor_tasado = "2023-09-01"))
}

test_that("el premio neto descuenta el gravamen de lo que pasa de la cuantía exenta, y antes no hay gravamen", {
  p <- gordo_premios(PREMIOS_INVENTADOS, 2020:2024)
  expect_equal(p$bruto, c(300000, 300000, 400000, 400000, 400000))
  expect_equal(p$gravamen, c(0, 0, 0, 72000, 72000))
  expect_equal(p$neto, c(300000, 300000, 400000, 328000, 328000))
  expect_true(all(is.na(p$exento[1:3])))
  expect_error(gordo_premios(PREMIOS_INVENTADOS, 2019L), "no llega al sorteo")
})

test_that("el inventario de premios del proyecto da las cifras conocidas de 2005 a 2026", {
  tabla <- gordo_leer_premios(file.path("..", "..", "inventario", "premios_gordo.csv"))
  p <- gordo_premios(tabla, 2005:2026)
  expect_equal(p$neto[p$anio %in% c(2005, 2010, 2011, 2012)], c(300000, 300000, 400000, 400000))
  expect_equal(p$neto[p$anio %in% c(2013, 2017, 2018, 2019, 2020, 2026)], c(320500, 320500, 322000, 324000, 328000, 328000))
  capitales <- gordo_leer_capitales(file.path("..", "..", "inventario", "capitales_provincia.csv"))
  expect_equal(nrow(capitales), 52L)
  expect_equal(capitales$provincia, sprintf("%02d", 1:52))
})

test_that("un periodo por sorteo: el cuarto trimestre de España y, para el último año sin él, el último publicado", {
  per <- gordo_periodos(tasado_inventado())
  expect_equal(per$anio, c(2022L, 2023L))     # 2004 queda antes del primer sorteo (GORDO_DESDE)
  expect_equal(per$trimestre, c(4L, 2L))
  expect_equal(per$parcial, c(FALSE, TRUE))
  expect_error(gordo_periodos(tasado_inventado(), desde = 2030L), "no trae trimestres")
})

test_that("el valor tasado del periodo pondera sus cuatro trimestres por las tasaciones, en todas las escalas; sin los cuatro, sin cifra", {
  per <- gordo_periodos(tasado_inventado())
  t <- gordo_tasado(tasado_inventado(), per)
  de <- function(anio, nivel, id) t$valor[t$anio == anio & t$nivel == nivel & t$geo_id == id]
  expect_equal(de(2022L, "nacional", "00"), 1600)
  expect_equal(de(2023L, "nacional", "00"), 1850)                      # 2022-T3 y T4 y 2023-T1 y T2
  expect_equal(de(2022L, "provincia", "28"), 3000)
  expect_equal(de(2022L, "municipio", "28079"), (3000 * 200 + 4000 * 600) / 800)
  expect_equal(de(2023L, "municipio", "28079"), (4000 * 600 + 5000 * 200) / 800)
  expect_equal(de(2023L, "municipio", "28005"), (2000 * 150 + 3000 * 140) / 290)
  expect_length(de(2022L, "municipio", "28005"), 0)   # solo dos trimestres
  expect_length(de(2022L, "provincia", "04"), 0)      # falta uno
  expect_length(de(2023L, "provincia", "04"), 0)      # el que falta entra en el año móvil
  expect_setequal(unique(t$nivel), c("nacional", "provincia", "municipio"))   # sin comunidades
})

test_that("el módulo junta periodos, premios, valor tasado y nombres, con las capitales aunque les falte la cifra", {
  g <- gordo_armar(tasado_inventado(), PREMIOS_INVENTADOS, CAPITALES_INVENTADAS, TERRITORIOS_GORDO)
  expect_equal(g$periodos$anio, c(2022L, 2023L))
  expect_equal(g$premios$neto, c(400000, 328000))
  expect_equal(g$provincias$nombre, c("Almer\u00eda", "Madrid"))
  expect_setequal(g$municipios$codigo, c("04013", "28005", "28079"))
})

test_that("la compuerta pasa con todo en su sitio y cuenta lo que falta", {
  g <- gordo_inventado()
  ref <- tibble::tibble(anio = c(2022L, 2023L), referencia = c(400000, 328000), detalle = c("a", "b"))
  x <- gordo_comprobar(g, ref)
  expect_setequal(unique(x$id), c("gordo_lectura", "gordo_premio"))
  expect_equal(x$calculado[x$id == "gordo_premio"], c(400000, 328000))
  # La provincia de Almería no tiene cifra en el último sorteo: una falta en 2023; en 2022 no cuenta
  expect_equal(x$calculado[x$id == "gordo_lectura"], c(0, 1))
  # Sin la cifra de España en 2022 y con una capital de menos en 2023
  roto <- g
  roto$tasado <- roto$tasado[!(roto$tasado$anio == 2022L & roto$tasado$nivel == "nacional") &
                               !(roto$tasado$anio == 2023L & roto$tasado$geo_id == "28079"), ]
  y <- gordo_comprobar(roto, ref)
  expect_equal(y$calculado[y$id == "gordo_lectura"], c(1, 2))
  # Una provincia que no está en el inventario de capitales
  raro <- g
  raro$tasado$geo_id[raro$tasado$anio == 2022L & raro$tasado$nivel == "provincia"] <- "99"
  expect_equal(gordo_comprobar(raro, ref)$calculado[1], 1)
  # Un sorteo de referencia que no está: sin cifra, no pasa
  expect_true(is.na(gordo_comprobar(g, tibble::tibble(anio = 2001L, referencia = 1, detalle = "x"))$calculado[3]))
})

test_that("la exportación escribe datos/gordo/gordo.json y la ida y vuelta no encuentra diferencias", {
  g <- gordo_inventado()
  dir <- withr::local_tempdir()
  ruta <- gordo_exportar_web(g, dir_web = dir, fecha = "2023-12-22")
  expect_equal(ruta, file.path(dir, "datos", "gordo", "gordo.json"))
  w <- jsonlite::read_json(ruta)
  expect_equal(w$version, "2023-12-22")
  expect_equal(w$versiones$mivau_valor_tasado, "2023-09-01")
  expect_equal(w$espana[["2022"]], 1600)
  expect_equal(w$espana[["2023"]], 1850)
  expect_equal(w$valores[["2022"]][["28"]], 3000)
  expect_null(w$valores[["2022"]][["04"]])
  expect_equal(w$tasado[["2023"]][["28079"]], 4250)
  expect_equal(w$tasado[["2023"]][["28005"]], 2482.8)   # un decimal
  expect_null(w$premios[[1]]$exento)
  expect_equal(w$premios[[2]]$exento, 40000)
  expect_equal(w$capitales[["04"]], "04013")
  expect_equal(w$periodos[[2]]$parcial, TRUE)
  expect_equal(gordo_comprobar_web(g, ruta)$calculado, 0)
  # Si el módulo cambia y el fichero no, la compuerta lo cuenta
  otro <- g
  otro$tasado$valor[otro$tasado$geo_id == "28" & otro$tasado$anio == 2023L] <- 1
  otro$tasado$valor[otro$tasado$geo_id == "28079" & otro$tasado$anio == 2022L] <- 1
  otro$tasado$valor[otro$tasado$nivel == "nacional" & otro$tasado$anio == 2022L] <- 1
  expect_equal(gordo_comprobar_web(otro, ruta)$calculado, 3)
})

test_that("el inventario se lee con sus comprobaciones", {
  dir <- withr::local_tempdir()
  mala <- file.path(dir, "premios.csv")
  writeLines(c("desde,premio_decimo,exento,tipo_gravamen", "2005,300000,,0"), mala)
  expect_error(gordo_leer_premios(mala), "sin las columnas norma")
  writeLines(c("desde,premio_decimo,exento,tipo_gravamen,norma", "2005,300000,,0,a", "2005,400000,,0,b"), mala)
  expect_error(gordo_leer_premios(mala), "repetidos")
  cap <- file.path(dir, "capitales.csv")
  writeLines(c("provincia,municipio", "01,02003"), cap)
  expect_error(gordo_leer_capitales(cap), "otra provincia")
})
