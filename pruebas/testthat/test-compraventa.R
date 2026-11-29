# F4, compraventa: IPVA (10), valor tasado (12), tipo hipotecario, derivados 16 y 17, coherencia
# entre tasación y escrituras y tabla de paso código postal ↔ municipio. Datos inventados.

escribir_tmp <- function(lineas, ext = ".csv") {
  ruta <- tempfile(fileext = ext)
  writeLines(enc2utf8(lineas), ruta, useBytes = TRUE)
  ruta
}

territorios_prueba <- tibble::tribble(
  ~nivel,      ~codigo,   ~nombre,                  ~superior, ~secciones,
  "ccaa",      "01",      "Andalucía",          NA,        30L,
  "ccaa",      "13",      "Madrid, Comunidad de",    NA,        40L,
  "provincia", "13",      "Ciudad Real",             "08",      10L,
  "provincia", "04",      "Almería",            "01",      12L,
  "provincia", "11",      "Cádiz",              "01",      18L,
  "provincia", "28",      "Madrid",                  "13",      40L,
  "municipio", "04902",   "Ejido, El",               "04",      12L,
  "municipio", "11020",   "Jerez de la Frontera",    "11",      18L,
  "municipio", "28079",   "Madrid",                  "28",      30L,
  "municipio", "28005",   "Alcalá de Henares",  "28",      10L,
  "distrito",  "2807901", NA,                        "28079",   10L
)

test_that("numero_jaxi lee coma decimal, miles y '..'", {
  expect_equal(numero_jaxi(c("3,5", "1.234,5", "..", "", "-0,7")), c(3.5, 1234.5, NA, NA, -0.7))
})

test_that("leer_ine_ipva descarta el resto de la provincia y detecta series cortadas", {
  lineas <- c("﻿Municipio;Tipo de dato;Periodo;Total",
              "Total Nacional;Índice;2024;110,0", "Total Nacional;Índice;2023;100,0",
              "Total Nacional;Variación anual;2024;10,0", "Total Nacional;Variación anual;2023;..",
              "28079 Madrid;Índice;2024;105,0", "28079 Madrid;Índice;2023;100,0",
              "28079 Madrid;Variación anual;2024;5,0", "28079 Madrid;Variación anual;2023;..",
              "Resto Madrid;Índice;2024;101,0", "Resto Madrid;Índice;2023;100,0")
  x <- leer_ine_ipva(escribir_tmp(lineas))
  expect_setequal(unique(x$geo_id), c("00", "28079"))
  expect_equal(unique(x$nivel[x$geo_id == "28079"]), "municipio")
  expect_equal(x$valor[x$geo_id == "28079" & x$medida == "variacion" & x$anio == 2024], 5)
  expect_error(leer_ine_ipva(escribir_tmp(lineas[-3])), "cortada")
})

test_that("leer_ine_ipva lee la antigüedad del contrato (tablas 59004 y 59005)", {
  lineas <- c("﻿Total Nacional;Comunidades y Ciudades Autónomas;Antigüedad del contrato de arrendamiento;Tipo de dato;Periodo;Total",
              "Total Nacional;;Total;Índice;2022;115,684", "Total Nacional;;Total;Índice;2021;112,694",
              "Total Nacional;;Nuevo contrato;Índice;2022;120,958", "Total Nacional;;Nuevo contrato;Índice;2021;114,871",
              "Total Nacional;;Contrato existente;Índice;2022;114,639", "Total Nacional;;Contrato existente;Índice;2021;112,229",
              "Total Nacional;13 Madrid, Comunidad de;Nuevo contrato;Índice;2022;121,0",
              "Total Nacional;13 Madrid, Comunidad de;Nuevo contrato;Índice;2021;115,0")
  x <- leer_ine_ipva(escribir_tmp(lineas))
  expect_setequal(unique(x$contrato), c("total", "nuevo", "existente"))
  expect_setequal(unique(x$geo_id), c("00", "13"))
  expect_equal(unique(x$nivel[x$geo_id == "13"]), "ccaa")
  expect_equal(x$valor[x$geo_id == "00" & x$contrato == "nuevo" & x$anio == 2021], 114.871)
  expect_true(all(x$tipologia == "total"))
  expect_error(leer_ine_ipva(escribir_tmp(sub("Contrato existente", "Otro", lineas))), "contrato desconocida")
  expect_error(leer_ine_ipva(escribir_tmp(lineas[-8])), "cortada")
})

ipva_prueba <- function() {
  base <- tibble::tribble(
    ~nivel,      ~geo_id,   ~anio, ~medida,      ~valor,
    "nacional",  "00",      2023L, "indice",     100,
    "nacional",  "00",      2024L, "indice",     103.5,
    "nacional",  "00",      2024L, "variacion",  3.5,
    "municipio", "28079",   2023L, "indice",     100,
    "municipio", "28079",   2024L, "indice",     103.6,
    "municipio", "28079",   2024L, "variacion",  3.6,
    "distrito",  "2807901", 2023L, "indice",     100,
    "distrito",  "2807901", 2024L, "indice",     102.04,
    "distrito",  "2807901", 2024L, "variacion",  2.0
  ) |> dplyr::mutate(tipologia = "total", contrato = "total", territorio = "x",
                     tabla = c(rep("59056", 3), rep("59060", 3), rep("59061", 3)))
  base
}

# España en la 59056 de ipva_prueba() y en la 59004, con el desglose por contrato desde 2024,
# encadenado desde el índice general de 2023 (100); el total de la 59004 repite el de la 59056
ipva_prueba_contrato <- function() {
  contrato <- tibble::tribble(
    ~contrato,   ~anio, ~medida,     ~valor,
    "total",     2024L, "indice",    103.5,
    "total",     2024L, "variacion", 3.5,
    "nuevo",     2024L, "indice",    105.02,
    "nuevo",     2024L, "variacion", 5.0,
    "existente", 2024L, "indice",    99.0,
    "existente", 2024L, "variacion", -1.0
  ) |> dplyr::mutate(nivel = "nacional", geo_id = "00", tipologia = "total", territorio = "x", tabla = "59004")
  dplyr::bind_rows(dplyr::filter(ipva_prueba(), tabla == "59056"), contrato)
}

test_that("comprobar_ine_ipva recalcula la variación y casa los territorios", {
  c0 <- comprobar_ine_ipva(ipva_prueba(), territorios_prueba)
  v <- c0[c0$id == "ipva_variacion", ]
  expect_true(all(v$calculado <= 0.05))
  expect_equal(c0$calculado[c0$id == "ipva_territorios"], c(0, 0))
  nota <- c0[c0$id == "ipva_nota" & c0$detalle %in% c("España", "Madrid"), ]
  expect_equal(nota$calculado, nota$referencia)
  expect_false("ipva_contrato_enlace" %in% c0$id)   # sin desglose por contrato
})

test_that("comprobar_ine_ipva encadena el desglose por contrato desde el índice general", {
  de <- function(c, id) c[c$id == id, ]
  c0 <- comprobar_ine_ipva(ipva_prueba_contrato(), territorios_prueba)
  enlace <- de(c0, "ipva_contrato_enlace")
  expect_equal(enlace$anio, 2024L)
  # nuevo: 105,02 / 100 da 5,02 frente a 5,0 publicado; existente: 99,0 / 100, -1,0 exacto
  expect_equal(enlace$calculado, 0.02, tolerance = 1e-6)
  # una comunidad sin índice general del año anterior: NA, y la compuerta no puede pasar
  sin_general <- dplyr::bind_rows(ipva_prueba_contrato(), tibble::tibble(
    nivel = "ccaa", geo_id = "13", tipologia = "total", contrato = "nuevo", anio = 2024L,
    medida = c("indice", "variacion"), valor = c(105, 5), territorio = "x", tabla = "59004"))
  e1 <- de(comprobar_ine_ipva(sin_general, territorios_prueba), "ipva_contrato_enlace")
  expect_true(is.na(e1$calculado[e1$detalle == "59004 ccaa"]))
  expect_equal(e1$calculado[e1$detalle == "59004 nacional"], 0.02, tolerance = 1e-6)
  # España repetida en la 59004 y en la 59056, con la misma cifra; si cambia, la compuerta lo ve
  expect_true(all(de(c0, "ipva_tablas")$calculado == 0))
  distinta <- ipva_prueba_contrato()
  distinta$valor[distinta$tabla == "59004" & distinta$contrato == "total" & distinta$medida == "indice"] <- 103.6
  expect_equal(sum(de(comprobar_ine_ipva(distinta, territorios_prueba), "ipva_tablas")$calculado), 1)
  # cifras de referencia de España: 2021 y 2022 no están en la prueba (NA)
  ref <- de(c0, "ipva_contrato")
  expect_equal(nrow(ref), nrow(REFERENCIAS_IPVA_CONTRATO))
  expect_true(all(is.na(ref$calculado[ref$anio != 2024L])))
  expect_equal(ref$calculado[ref$anio == 2024L & grepl("total", ref$detalle)], 103.5)
})

test_that("armonizar_ine_ipva da el indicador 10 de cada nivel desde su tabla", {
  l <- armonizar_ine_ipva(ipva_prueba(), version = "2026-05-11", anios = 2024L)
  expect_equal(nrow(l), 3)
  expect_true(all(l$indicador == "var_alquiler" & l$estado == "dato" & l$corte == "total"))
  expect_equal(names(l), COLUMNAS_TABLA_LARGA)
})

test_that("armonizar_ine_ipva añade el corte contrato desde las tablas por antigüedad", {
  l <- armonizar_ine_ipva(ipva_prueba_contrato(), version = "2026-05-11", anios = 2024L)
  contrato <- l[l$corte == "contrato", ]
  expect_setequal(contrato$grupo, c("nuevo", "existente"))
  expect_equal(contrato$valor[contrato$grupo == "nuevo"], 5.0)
  # el total de España sigue saliendo de la tabla general, una sola vez
  expect_equal(sum(l$nivel == "nacional" & l$corte == "total"), 1)
  expect_false(any(duplicated(l[CLAVE_TABLA_LARGA])))
})

test_that("tipo hipotecario: lectura, serie y coherencia anual frente a los meses", {
  anual <- escribir_tmp(c("﻿Tipo de interés;Naturaleza de la finca;Periodo;Total",
                          "Total;Viviendas;2024;3,26", "Total;Viviendas;2023;3,11",
                          "Total;Total fincas;2024;3,62", "Total;Total fincas;2023;3,50"))
  meses <- c("﻿Tipo de interés;Naturaleza de la finca;Periodo;Total",
             sprintf("Total;Viviendas;2024M%02d;%s", 1:12, "3,26"), sprintf("Total;Total fincas;2024M%02d;%s", 1:12, "3,6"))
  a <- leer_ine_hipotecas(anual)
  m <- leer_ine_hipotecas(escribir_tmp(meses))
  expect_equal(tipo_hipotecario(a)$tipo, c(3.11, 3.26))
  c0 <- comprobar_ine_hipotecas(a, m, 2023:2025)
  expect_equal(c0$calculado[c0$id == "hipotecas_tipo_anual"], 0, tolerance = 1e-9)
  expect_equal(c0$calculado[c0$id == "hipotecas_serie"], 1)   # 2025 falta
})

test_that("normalizar_nombre pone el artículo delante y quita tildes y paréntesis", {
  expect_equal(normalizar_nombre(c("Ejido (El)", "Ejido, El", "Asturias (Principado de )", "Córdoba",
                                   "Hospitalet de Llobregat (L')")),
               c("elejido", "elejido", "asturias", "cordoba", "lhospitaletdellobregat"))
})

test_that("casar_nombres_mivau: provincia antes que comunidad, manual y respaldo nacional", {
  manual <- tibble::tibble(nivel_ine = c("provincia", "ninguno"), provincia = NA_character_,
                           nombre_mivau = c("Cádiz (errata)", "Ceuta y Melilla"), codigo = c("11", NA), nota = "")
  mun <- tibble::tribble(
    ~provincia_mivau,     ~municipio_mivau,
    "Almería",       "Ejido (El)",
    "Cádiz (errata)", "Jerez de la Frontera",
    "Almería",       "Alcalá de Henares"      # provincia mal arrastrada
  )
  c0 <- casar_nombres_mivau(c("TOTAL NACIONAL", "Madrid (Comunidad de)", "Andalucía", "Ceuta y Melilla"),
                            mun, territorios_prueba, manual)
  cod <- function(n) c0$codigo[c0$nombre_mivau == n]
  expect_equal(cod("TOTAL NACIONAL"), "00")
  expect_equal(c0$nivel_ine[c0$nombre_mivau == "Madrid (Comunidad de)"], "provincia")
  expect_equal(cod("Madrid (Comunidad de)"), "28")
  expect_equal(cod("Andalucía"), "01")
  expect_equal(cod("Ejido (El)"), "04902")
  expect_equal(cod("Jerez de la Frontera"), "11020")
  expect_equal(cod("Alcalá de Henares"), "28005")
  expect_equal(c0$origen[c0$nombre_mivau == "Alcalá de Henares"], "nacional")
  n <- niveles_mivau(c0, territorios_prueba)
  expect_true(all(c("ccaa", "provincia") %in% n$nivel_atlas[n$nombre_mivau == "Madrid (Comunidad de)"]))
  expect_false("Ceuta y Melilla" %in% n$nombre_mivau)
})

test_that("valor_tasado_anual pondera por tasaciones y exige los cuatro trimestres", {
  t <- tibble::tibble(nivel = "municipio", geo_id = rep(c("28079", "28005"), each = 4), anio = 2024L,
                      trimestre = rep(1:4, 2), valor = c(1000, 2000, 1000, 2000, 1500, NA, 1500, 1500),
                      tasaciones = c(1, 3, 1, 3, 10, 10, 10, 10))
  a <- valor_tasado_anual(t)
  expect_equal(a$valor[a$geo_id == "28079"], (1000 * 2 + 2000 * 6) / 8)
  expect_true(is.na(a$valor[a$geo_id == "28005"]))
  t$valor[1] <- 15     # error de la fuente: fuera de rango, como si faltara
  a2 <- valor_tasado_anual(t)
  expect_true(is.na(a2$valor[a2$geo_id == "28079"]))
  l <- armonizar_mivau_valor_tasado(a, version = "x", anios = 2024L)
  expect_equal(sort(l$estado), c("ausente", "dato"))
})

test_that("comprobar_mivau_valor_tasado: comunidades dentro de sus provincias y tasaciones que suman", {
  t <- tibble::tibble(
    nivel = c("provincia", "provincia", "ccaa", "nacional", "provincia"),
    geo_id = c("04", "11", "01", "00", "28"), anio = 2026L, trimestre = 1L,
    valor = c(1000, 2000, 1600, 2315.7, 4000), tasaciones = c(10, 30, 40, 50, 10))
  cas <- tibble::tibble(nivel = "territorio", provincia = "", nombre_mivau = "x", codigo = "04", nivel_ine = "provincia", origen = "auto")
  c0 <- comprobar_mivau_valor_tasado(t, cas, territorios_prueba, desde = 2026L)
  expect_equal(c0$calculado[c0$id == "valor_tasado_ccaa"], 0)
  expect_equal(c0$calculado[c0$id == "valor_tasado_tasaciones"], 0)
  expect_equal(c0$calculado[c0$id == "valor_tasado_nota"], 2315.7)
  t$valor[3] <- 2500
  expect_equal(comprobar_mivau_valor_tasado(t, cas, territorios_prueba, desde = 2026L) |>
                 dplyr::filter(id == "valor_tasado_ccaa") |> dplyr::pull(calculado), 1)
})

test_that("nombres del Ministerio sin código: los del valor tasado (bloqueo) y los de la tabla 34010110 (alerta)", {
  cas <- tibble::tibble(nivel = c("territorio", "territorio", "territorio", "municipio"), provincia = c("", "", "", "04"),
                        nombre_mivau = c("Almería", "Provincia nueva", "Extranjero", "Pueblo raro"),
                        codigo = c("04", NA, NA, NA), nivel_ine = c("provincia", NA, "ninguno", NA), origen = "auto")
  s <- nombres_sin_codigo_mivau(cas, "notariado_mivau_nombres")
  expect_equal(s$detalle, c("municipio Pueblo raro", "territorio Provincia nueva"))   # «ninguno» no cuenta
  expect_equal(s$calculado, c(1, 1))
  expect_true(all(s$id == "notariado_mivau_nombres"))
  todos <- nombres_sin_codigo_mivau(cas[1, ], "notariado_mivau_nombres")
  expect_equal(c(todos$detalle, todos$calculado), c("todos casados", "0"))
  ref <- tibble::tibble(id = "notariado_mivau_nombres", tolerancia = "exacto", tipo = "alerta")
  expect_warning(validar_referencias(s, ref))
  # La compuerta del valor tasado sigue dando sus nombres con su propio identificador
  t <- tibble::tibble(
    nivel = c("provincia", "provincia", "ccaa", "nacional", "provincia"),
    geo_id = c("04", "11", "01", "00", "28"), anio = 2026L, trimestre = 1L,
    valor = c(1000, 2000, 1600, 2315.7, 4000), tasaciones = c(10, 30, 40, 50, 10))
  c0 <- comprobar_mivau_valor_tasado(t, cas, territorios_prueba, desde = 2026L)
  expect_equal(c0$calculado[c0$id == "valor_tasado_nombres" & c0$detalle == "territorio Provincia nueva"], 1)
})

test_that("cuota_hipoteca reproduce el préstamo francés", {
  expect_equal(round(cuota_hipoteca(100000, 3, 25), 2), 474.21)
  expect_equal(cuota_hipoteca(1200, 0, 1), 100)
})

larga_vt_prueba <- function() {
  tibble::tibble(geo_id = c("28079", "28", "13", "00", "04902"), nivel = c("municipio", "provincia", "ccaa", "nacional", "municipio"),
                 anio = 2024L, indicador = "valor_tasado_m2", corte = "total", grupo = "total",
                 valor = c(4000, 3000, 3000, 2000, NA), estado = c("dato", "dato", "dato", "dato", "ausente"),
                 fuente = "mivau_valor_tasado", geo_ref = "2021", version = "2026-09-17")
}
larga_sal_prueba <- function() {
  tibble::tibble(geo_id = c("28", "13", "00", "04"), nivel = c("provincia", "ccaa", "nacional", "provincia"), anio = 2024L,
                 indicador = "salario_medio", corte = "total", grupo = "total", valor = c(32000, 32000, 25000, NA),
                 estado = c("dato", "dato", "dato", "ausente"), fuente = "aeat_mercado_trabajo", geo_ref = NA_character_,
                 version = "2026-11-09")
}

test_that("derivados 16 y 17: valores, estados y compuerta", {
  tipo <- tibble::tibble(anio = 2024L, tipo = 3.26)
  d <- armonizar_derivados_compraventa(larga_vt_prueba(), larga_sal_prueba(), tipo)
  a <- d[d$indicador == "anios_salario_compra", ]
  expect_equal(a$valor[a$geo_id == "28079"], 4000 * 80 / 32000)
  expect_equal(a$valor[a$geo_id == "00"], 2000 * 80 / 25000)
  expect_equal(a$estado[a$geo_id == "04902"], "ausente")
  e <- d[d$indicador == "esfuerzo_hipotecario", ]
  expect_equal(e$valor[e$geo_id == "28079"], 100 * 12 * cuota_hipoteca(0.8 * 4000 * 80, 3.26) / 32000)
  c0 <- comprobar_derivados_compraventa(d, larga_vt_prueba(), larga_sal_prueba(), tipo)
  expect_true(all(c0$calculado[c0$id %in% c("compraventa_estado", "compraventa_rango")] == 0))
  expect_true(all(c0$calculado[c0$id == "compraventa_terminos"] < 1e-9))
  sin_tipo <- armonizar_derivados_compraventa(larga_vt_prueba(), larga_sal_prueba(), tipo[0, ])
  expect_true(all(sin_tipo$estado[sin_tipo$indicador == "esfuerzo_hipotecario"] == "ausente"))
})

test_that("17 con la renta neta por hogar del ADRH y el tipo del Banco de España (pregunta 45 d y e)", {
  # Tipo: media de los doce meses de D_IMVTIPLV, a dos decimales; un año incompleto no entra
  bde <- tibble::tibble(serie = "tipo_prestamos", anio = c(rep(2024L, 12), rep(2025L, 3)), subperiodo = c(1:12, 1:3),
                        valor = c(rep(3.2, 6), rep(3.3, 6), 3, 3, 3))
  tipo <- compraventa_tipo_bde(bde)
  expect_equal(tipo$anio, 2024L)
  expect_equal(tipo$tipo, 3.25)
  # Empate exacto (media 3,465, la de 2024): hacia arriba, 3,47; sprintf() daría 3,46 (plan §11, pregunta 59 b)
  bde$valor[1:12] <- rep(c(3.4, 3.53), 6)
  expect_equal(compraventa_tipo_bde(bde)$tipo, 3.47)
  # Renta por hogar: el municipio, la publicada; la provincia, la comunidad y España, media ponderada por hogares
  renta <- tibble::tibble(anio = 2024L, nivel = c("municipio", "municipio", "seccion"), codigo = c("28079", "28006", "2807901001"),
                          indicador = "renta_hogar", valor = c(40000, 30000, 41000))
  pesos <- tibble::tibble(anio = 2024L, seccion = c("2807901001", "2807901002", "2800601001"), poblacion = c(250, 750, 250),
                          hogares = c(100, 300, 100))
  terr <- tibble::tibble(codigo = c("28", "04", "13", "01"), nivel = c("provincia", "provincia", "ccaa", "ccaa"),
                         superior = c("13", "01", "00", "00"))
  r <- compraventa_renta_hogar(renta, pesos, terr)
  expect_equal(r$renta[r$nivel == "municipio" & r$geo_id == "28079"], 40000)
  expect_equal(r$e_renta[r$nivel == "municipio" & r$geo_id == "28079"], "dato")
  expect_equal(r$renta[r$nivel == "provincia" & r$geo_id == "28"], (40000 * 400 + 30000 * 100) / 500)
  expect_equal(r$e_renta[r$nivel == "provincia"], "estimado")
  expect_equal(r$renta[r$nivel == "nacional"], 38000)
  expect_equal(r$geo_id[r$nivel == "ccaa"], "13")
  d <- armonizar_derivados_compraventa(larga_vt_prueba(), larga_sal_prueba(), tipo, renta_hogar = r, version_renta = "2026-10-19")
  e <- d[d$indicador == "esfuerzo_hipotecario", ]
  expect_equal(e$valor[e$geo_id == "28079"], 100 * 12 * cuota_hipoteca(0.8 * 4000 * 80, 3.25) / 40000)
  expect_equal(e$estado[e$geo_id == "28079"], "dato")
  expect_equal(e$valor[e$geo_id == "28"], 100 * 12 * cuota_hipoteca(0.8 * 3000 * 80, 3.25) / 38000)
  expect_equal(e$estado[e$geo_id == "28"], "estimado")
  # El 16 sigue con el salario
  a <- d[d$indicador == "anios_salario_compra", ]
  expect_equal(a$valor[a$geo_id == "28079"], 4000 * 80 / 32000)
  c0 <- comprobar_derivados_compraventa(d, larga_vt_prueba(), larga_sal_prueba(), tipo, renta_hogar = r)
  expect_true(all(c0$calculado[c0$id %in% c("compraventa_estado", "compraventa_rango")] == 0))
  expect_true(all(c0$calculado[c0$id == "compraventa_terminos"] < 1e-9))
})

test_that("17: renta por hogar publicada (tabla 53689) en provincia, comunidad y España, con su compuerta", {
  renta <- tibble::tibble(anio = 2024L, nivel = c("municipio", "municipio"), codigo = c("28079", "28006"),
                          indicador = "renta_hogar", valor = c(40000, 30000))
  pesos <- tibble::tibble(anio = 2024L, seccion = c("2807901001", "2807901002", "2800601001"), poblacion = c(250, 750, 250),
                          hogares = c(100, 300, 100))
  terr <- tibble::tibble(codigo = c("28", "13"), nivel = c("provincia", "ccaa"), superior = c("13", "00"))
  # La provincia y España, publicadas; la comunidad, sin cifra («ausente» en la tabla): queda «ausente», sin
  # la media de sus municipios (cobertura municipal parcial; decisión del autor, 11-nov-2026)
  publicada <- tibble::tibble(anio = 2024L, nivel = c("provincia", "ccaa", "nacional"), codigo = c("28", "13", "00"),
                              sexo = "Total", indicador = "Renta neta media por hogar", estado = c("dato", "ausente", "dato"),
                              valor = c(38200, NA, 37500))
  r <- compraventa_renta_hogar(renta, pesos, terr, publicada = publicada)
  expect_equal(r$renta[r$nivel == "provincia"], 38200)
  expect_equal(r$e_renta[r$nivel == "provincia"], "dato")
  expect_equal(r$renta[r$nivel == "nacional"], 37500)
  expect_equal(r$renta[r$nivel == "ccaa"], NA_real_)
  expect_equal(r$e_renta[r$nivel == "ccaa"], "ausente")
  expect_equal(r$e_renta[r$nivel == "municipio"], c("dato", "dato"))
  # Sin cifra de la provincia ni de España: la provincia, «ausente»; España, la media de sus municipios, «estimado»
  sin_pub <- publicada |> dplyr::mutate(estado = c("ausente", "ausente", "ausente"), valor = NA_real_)
  r2 <- compraventa_renta_hogar(renta, pesos, terr, publicada = sin_pub)
  expect_equal(r2$e_renta[r2$nivel == "provincia"], "ausente")
  expect_equal(r2$renta[r2$nivel == "nacional"], 38000)
  expect_equal(r2$e_renta[r2$nivel == "nacional"], "estimado")
  # ... y el 17: la provincia, «ausente» y sin valor; el municipio, con el suyo
  vt <- larga_vt_prueba() |> dplyr::filter(geo_id %in% c("28079", "28", "00"))
  d2 <- armonizar_derivados_compraventa(vt, larga_sal_prueba(), tibble::tibble(anio = 2024L, tipo = 3.47), renta_hogar = r2)
  e2 <- d2[d2$indicador == "esfuerzo_hipotecario", ]
  expect_equal(e2$estado[e2$geo_id == "28"], "ausente")
  expect_true(is.na(e2$valor[e2$geo_id == "28"]))
  expect_equal(e2$estado[e2$geo_id == "00"], "estimado")
  expect_equal(e2$estado[e2$geo_id == "28079"], "dato")
  c2 <- comprobar_derivados_compraventa(d2, vt, larga_sal_prueba(), tibble::tibble(anio = 2024L, tipo = 3.47), renta_hogar = r2)
  expect_true(all(c2$calculado[c2$id %in% c("compraventa_estado", "compraventa_rango")] == 0))
  # Un año con salario y valor tasado pero sin renta del hogar (el ADRH sale casi un año después que los
  # salarios de la AEAT): el 16 entra; el 17 no, para que su último año no sea un mapa entero «ausente»
  vt25 <- dplyr::bind_rows(vt, dplyr::mutate(vt, anio = 2025L, valor = valor * 1.1))
  sal25 <- dplyr::bind_rows(larga_sal_prueba(), dplyr::mutate(larga_sal_prueba(), anio = 2025L))
  tipo25 <- tibble::tibble(anio = c(2024L, 2025L), tipo = c(3.47, 3.1))
  d25 <- armonizar_derivados_compraventa(vt25, sal25, tipo25, renta_hogar = r2)
  expect_equal(sort(unique(d25$anio[d25$indicador == "anios_salario_compra"])), c(2024L, 2025L))
  expect_equal(unique(d25$anio[d25$indicador == "esfuerzo_hipotecario"]), 2024L)
  expect_equal(d25[d25$anio == 2024L, ], d2)
  c25 <- comprobar_derivados_compraventa(d25, vt25, sal25, tipo25, renta_hogar = r2)
  expect_true(all(c25$calculado[c25$id %in% c("compraventa_estado", "compraventa_rango")] == 0))
  # Sin tabla de renta (la cuenta con el salario), el 17 entra en todos los años con salario
  d25s <- armonizar_derivados_compraventa(vt25, sal25, tipo25)
  expect_equal(sort(unique(d25s$anio[d25s$indicador == "esfuerzo_hipotecario"])), c(2024L, 2025L))
  # Compuerta: cobertura completa, desviación de la agregada (38.000) frente a la publicada
  c0 <- comprobar_renta_hogar_publicada(renta, pesos, terr, publicada)
  expect_equal(c0$calculado[c0$id == "compraventa_renta_cobertura"], 0)
  expect_equal(c0$calculado[c0$id == "compraventa_renta_publicada" & c0$detalle == "provincia"], 100 * abs(38000 / 38200 - 1))
  expect_equal(sum(c0$id == "compraventa_renta_publicada_detalle"), 2)   # provincia y España; la comunidad no tiene cifra
  # Sin la comunidad en la tabla, la cobertura salta
  c1 <- comprobar_renta_hogar_publicada(renta, pesos, terr, publicada[publicada$nivel != "ccaa", ])
  expect_equal(c1$calculado[c1$id == "compraventa_renta_cobertura"], 1)
  # Las filas sin cifra cuentan como presentes (ahí, el 17 de la provincia y la comunidad queda «ausente»)
  c4 <- comprobar_renta_hogar_publicada(renta, pesos, terr, sin_pub)
  expect_equal(c4$calculado[c4$id == "compraventa_renta_cobertura"], 0)
  expect_equal(sum(c4$id == "compraventa_renta_publicada_detalle"), 0)
  ref <- readr::read_csv(file.path("..", "..", "inventario", "referencias_validacion.csv"), show_col_types = FALSE)
  expect_equal(setdiff(unique(c0$id), ref$id), character(0))
})

test_that("coherencia: superficie implícita de las escrituras sobre la tasación", {
  q <- tidyr::expand_grid(nivel = c("nacional", "provincia"), anio = 2024L, trimestre = 1:4) |>
    dplyr::mutate(geo_id = ifelse(nivel == "nacional", "00", "28"))
  tasado <- dplyr::mutate(q, valor = 2000)
  escrituras <- dplyr::mutate(q, valor = ifelse(nivel == "nacional", 190000, 400000))   # 95 y 200 m²
  c0 <- comprobar_coherencia_compraventa(tasado, escrituras, desde = 2024L)
  expect_equal(c0$calculado[c0$id == "compraventa_coherencia_espana"], 0)
  expect_equal(c0$calculado[c0$id == "compraventa_coherencia_provincias"], 100)
  expect_equal(sum(c0$id == "compraventa_coherencia_detalle"), 1)
})

test_that("código postal ↔ municipio: pesos, principal y compuerta", {
  tramos <- tibble::tibble(seccion = c("2807901001", "2800501001", "2807901002", "2807901003", "0100101001"),
                           cp = c("28001", "28001", "28001", "00040", "01240"), tramos = c(6L, 2L, 2L, 1L, 4L))
  tab <- geo_tabla_cp_municipio(tramos)
  expect_equal(tab$peso[tab$cp == "28001" & tab$municipio == "28079"], 80)
  expect_equal(sum(tab$principal[tab$cp == "28001"]), 1)
  expect_false("00040" %in% tab$cp)
  c0 <- comprobar_cp_municipio(tab, tramos, territorios_prueba)
  expect_equal(c0$calculado[c0$detalle == "tramos sin código postal"], 1)
  expect_equal(c0$calculado[c0$id == "cp_municipio_codigos"], 1)    # 01001 no está en la jerarquía de prueba
})

test_that("17 con la vivienda tipo y el plazo del Banco de España (revisión del 18-nov-2026)", {
  # Superficie: importe medio / precio por m² de España del cuarto trimestre, media de tres años
  reg <- tibble::tibble(anio = rep(2021:2024, each = 2), trimestre = rep(c(3L, 4L), 4), nivel = "nacional", geo_id = "00",
                        compraventas = 1, importe_medio = c(1, 180000, 1, 190000, 1, 200000, 1, 210000),
                        precio_m2 = c(1, 2000, 1, 2000, 1, 2000, 1, 2000))
  s <- compraventa_superficie_registradores(reg)
  expect_equal(s$superficie[s$anio == 2023], 95)              # (90 + 95 + 100) / 3
  expect_equal(s$superficie[s$anio == 2024], 100)
  expect_true(is.na(s$superficie[s$anio == 2022]))            # sin los tres años
  # Plazo: media de los doce trimestres que acaban en el cuarto del año, en meses como lo publica el
  # Banco, pasada a años
  bde <- tibble::tibble(serie = "plazo_hipotecas", anio = rep(2022:2024, each = 4), subperiodo = rep(1:4, 3),
                        valor = 12 * c(rep(24, 4), rep(25, 4), rep(26, 4)))
  p <- compraventa_plazo_bde(bde)
  expect_equal(p$plazo[p$anio == 2024], 25)
  expect_true(all(is.na(p$plazo[p$anio != 2024])))
  # Empates a la centésima, hacia arriba (21-nov-2026): 294,54 meses son 24,545 años; 191 m² entre
  # tres años, 95,125 de media con 95,12 · 95,125 · 95,13
  bde_empate <- bde
  bde_empate$valor <- 294.54
  p_empate <- compraventa_plazo_bde(bde_empate)
  expect_equal(p_empate$plazo[p_empate$anio == 2024], 24.55)
  # Revisión del 23-nov-2026: 24,545 lo redondea igual round(); 289,38 meses son 24,115 años, que round()
  # baja a 24,11 (el binario lo guarda por debajo)
  bde_empate$valor <- 289.38
  p_empate <- compraventa_plazo_bde(bde_empate)
  expect_equal(p_empate$plazo[p_empate$anio == 2024], 24.12)
  reg_empate <- reg
  reg_empate$importe_medio <- c(1, 190240, 1, 190250, 1, 190260, 1, 190250)   # 95,12 · 95,125 · 95,13 · 95,125
  s_empate <- compraventa_superficie_registradores(reg_empate)
  expect_equal(s_empate$superficie[s_empate$anio == 2023], 95.13)             # media 95,125
  t17 <- compraventa_terminos_17(s, p)
  tipo <- tibble::tibble(anio = 2024L, tipo = 3.26)
  d <- armonizar_derivados_compraventa(larga_vt_prueba(), larga_sal_prueba(), tipo, terminos_17 = t17)
  e <- d[d$indicador == "esfuerzo_hipotecario", ]
  expect_equal(e$valor[e$geo_id == "28079"], 100 * 12 * cuota_hipoteca(0.8 * 4000 * 100, 3.26, 25) / 32000)
  # El 16 sigue con 80 m²
  a <- d[d$indicador == "anios_salario_compra", ]
  expect_equal(a$valor[a$geo_id == "28079"], 4000 * 80 / 32000)
  c0 <- comprobar_derivados_compraventa(d, larga_vt_prueba(), larga_sal_prueba(), tipo, terminos_17 = t17)
  expect_true(all(c0$calculado[c0$id %in% c("compraventa_estado", "compraventa_rango")] == 0))
  expect_true(all(c0$calculado[c0$id == "compraventa_terminos"] < 1e-9))
  # Sin superficie o sin plazo del año, el 17 queda «ausente»
  sin <- armonizar_derivados_compraventa(larga_vt_prueba(), larga_sal_prueba(), tipo,
                                         terminos_17 = tibble::tibble(anio = 2024L, superficie = NA_real_, plazo = 25))
  expect_true(all(sin$estado[sin$indicador == "esfuerzo_hipotecario"] == "ausente"))
  # Contraste con el esfuerzo teórico del Banco: España del atlas frente a la media de sus cuatro trimestres
  ef <- tibble::tibble(serie = "esfuerzo_teorico", geo_id = "00", nivel = "nacional", frecuencia = "trimestral",
                       anio = 2024L, subperiodo = 1:4, valor = c(34, 35, 35, 36))
  k <- compraventa_esfuerzo_bde(d, ef)
  esp <- e$valor[e$geo_id == "00"]
  expect_equal(k$calculado, 100 * (esp / 35 - 1))
  expect_equal(k$id, "compraventa_esfuerzo_bde")
  # Banda razonada (19-nov-2026): referencia DIFERENCIA_ESFUERZO_BDE y ±10 puntos del inventario. Con
  # la diferencia de fondo (atlas 21,8 % frente a 34,5 %) pasa; con el plazo en meses, no
  expect_equal(k$referencia, DIFERENCIA_ESFUERZO_BDE)
  refs <- readr::read_csv(file.path("..", "..", "inventario", "referencias_validacion.csv"), show_col_types = FALSE)
  fila <- refs[refs$id == "compraventa_esfuerzo_bde", ]
  expect_equal(leer_tolerancia(fila$tolerancia), 10)
  banco <- tibble::tibble(serie = "esfuerzo_teorico", geo_id = "00", nivel = "nacional", frecuencia = "trimestral",
                          anio = 2024L, subperiodo = 1:4, valor = 34.5)
  con <- function(valor) {
    d1 <- tibble::tibble(indicador = "esfuerzo_hipotecario", nivel = "nacional", geo_id = "00", anio = 2024L, valor = valor)
    v <- validar_referencias(compraventa_esfuerzo_bde(d1, banco), refs)
    v$correcto
  }
  expect_true(con(21.8))
  cuota_anios <- 100 * 12 * cuota_hipoteca(0.8 * 2000 * 95, 3.47, 24.55)
  cuota_meses <- 100 * 12 * cuota_hipoteca(0.8 * 2000 * 95, 3.47, 24.55 * 12)
  expect_false(suppressWarnings(con(21.8 * cuota_meses / cuota_anios)))
})

test_that("una serie del Banco de España sin código fijo se encuentra por su descripción", {
  ruta <- tempfile(fileext = ".csv")
  writeLines(c('"","D_A","D_B"', '"","1","2"', '"","a","b"',
               '"","Tipo de interés","Plazo medio de las hipotecas. Meses"', '"","%","Meses"', '"","MENSUAL","TRIMESTRAL"',
               '"MAR 2024","3,2","289"', '"FUENTE","x","x"', '"NOTAS","x","x"'), ruta)
  expect_equal(hist_codigo_bde(ruta, HIST_DESCRIPCION_BDE[["plazo_hipotecas"]]), "D_B")
  expect_error(hist_codigo_bde(ruta, "superficie"), "0 series")
  # La unidad de la quinta fila (19-nov-2026): «Meses», que compraventa_plazo_bde() pasa a años
  expect_equal(hist_codigo_bde(ruta, HIST_DESCRIPCION_BDE[["plazo_hipotecas"]], HIST_UNIDAD_BDE[["plazo_hipotecas"]]), "D_B")
  ruta2 <- tempfile(fileext = ".csv")
  writeLines(sub('"%","Meses"', '"%","Años"', readLines(ruta), fixed = TRUE), ruta2)
  expect_error(hist_codigo_bde(ruta2, HIST_DESCRIPCION_BDE[["plazo_hipotecas"]], HIST_UNIDAD_BDE[["plazo_hipotecas"]]),
               "se esperaba")
})

test_that("el boletín del Ministerio: se guarda el Excel y se rechaza lo que no lo es (22-nov-2026)", {
  dir <- withr::local_tempdir()
  ole2 <- as.raw(c(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0x00))
  pedidas <- character(0)
  sirve <- function(bytes) function(url, destino, forzar) {
    pedidas <<- c(pedidas, url)
    dir.create(dirname(destino), recursive = TRUE, showWarnings = FALSE)
    writeBin(bytes, destino)
    destino
  }
  ruta <- descargar_mivau_boletin("34010110", dir = dir, descargar = sirve(ole2))
  expect_equal(basename(ruta), "34010110.xls")
  expect_true(es_xls(ruta))
  expect_equal(pedidas, "https://cdn.transportes.gob.es/estadistica/BoletinOnline2/34010110.xls")
  # Una página web con estado 200, como la de la dirección antigua: fuera el fichero y error
  pagina <- charToRaw("<!DOCTYPE html><html lang=\"es-ES\"></html>")
  expect_error(descargar_mivau_boletin("35101000", dir = dir, descargar = sirve(pagina)), "no ha devuelto un Excel")
  expect_false(file.exists(file.path(dir, "35101000.xls")))
  expect_true(file.exists(ruta))
})

test_that("el boletín del Ministerio: con forzar y una página web, se conserva el Excel anterior (revisión del 23-nov-2026)", {
  dir <- withr::local_tempdir()
  ole2 <- as.raw(c(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0x01, 0x02))
  # Como descargar_con_cache(): sin forzar, la caché; con forzar, lo nuevo pisa lo anterior
  sirve <- function(bytes) function(url, destino, forzar) {
    if (file.exists(destino) && !forzar) return(destino)
    writeBin(bytes, destino)
    destino
  }
  ruta <- descargar_mivau_boletin("34020150", dir = dir, descargar = sirve(ole2))
  pagina <- charToRaw("<!DOCTYPE html><html lang=\"es-ES\"></html>")
  expect_warning(otra <- descargar_mivau_boletin("34020150", dir = dir, forzar = TRUE, descargar = sirve(pagina)),
                 "se conserva la versión anterior")
  expect_equal(otra, ruta)
  expect_equal(readBin(ruta, "raw", 100), ole2)
  expect_false(file.exists(paste0(ruta, ".anterior")))
  # Un Excel nuevo con forzar sustituye al anterior, sin dejar la copia
  ole2_b <- c(ole2[1:8], as.raw(c(0x09, 0x09)))
  descargar_mivau_boletin("34020150", dir = dir, forzar = TRUE, descargar = sirve(ole2_b))
  expect_equal(readBin(ruta, "raw", 100), ole2_b)
  expect_false(file.exists(paste0(ruta, ".anterior")))
})
