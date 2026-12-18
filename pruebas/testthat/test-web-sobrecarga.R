# Sección «Sobrecarga» de la web (R/web_sobrecarga.R), con datos y geometrías inventados

europa_sc <- function() {
  fila <- function(conjunto, geo, anio, valor, tenencia = "TOTAL", edad = "TOTAL") {
    tibble::tibble(conjunto = conjunto, geo = geo, tenencia = tenencia, edad = edad, anio = as.integer(anio),
                   valor = valor, bandera = NA_character_)
  }
  bind_rows(
    # Regiones: AA con NUTS 2 (y un código agrupado), BB solo el país, CC con NUTS 1, ES con comunidades
    fila("ilc_lvho07_r", c("AA", "AA1", "AA11", "AA12", "AA13_14", "BB", "CC", "CC1", "CC2", "ES", "ES3", "ES30", "ES61", "ES70"),
         2025, c(10, 10, 20.1, 4.2, 9, 6, 5, 7.3, 3.1, 7.2, 9.9, 9.9, 7, 11.9)),
    fila("ilc_lvho07_r", c("AA11", "AA12", "BB", "ES30", "ES61", "ES70"), 2024, c(19, 4, 6.5, 10.4, 7.6, 12.2)),
    # Países y referencias
    fila("ilc_lvho07a", c("AA", "BB", "CC", "ES", "EU27_2020", "EU"), 2025, c(10, 6, 5, 7.2, 7.6, 7.6)),
    fila("ilc_lvho07a", c("ES", "EU27_2020"), 2024, c(7.8, 8.2)),
    fila("ilc_lvho07a", c("ES", "EU27_2020"), 2023, c(8.2, 8.8)),
    fila("ilc_lvho07c", c("AA", "BB", "CC", "ES", "EU27_2020", "EA20"), 2025, c(30.16, 22, 18, 26.8, 21.4, 22), tenencia = "RENT_MKT"),
    fila("ilc_lvho07c", c("ES", "EU27_2020"), 2024, c(28.1, 22), tenencia = "RENT_MKT"),
    fila("ilc_lvho07a", c("AA", "BB", "ES", "EU27_2020"), 2025, c(12, 9, 8.6, 9.1), edad = "Y_LT18")
  ) |>
    # Marcas de Eurostat: ruptura en España 2025 (total) y poca fiabilidad en AA12 (2025)
    mutate(bandera = case_when(conjunto == "ilc_lvho07a" & geo == "ES" & anio == 2025 & edad == "TOTAL" ~ "b",
                               conjunto == "ilc_lvho07_r" & geo == "AA12" & anio == 2025 ~ "u",
                               TRUE ~ NA_character_))
}

# Cortes del mapa como en inventario/indicadores.csv y sobrecarga por quintil de renta
ind_sc <- tibble::tibble(codigo = c("renta_hogar", "sobrecarga"), cortes_web = c("1;2", "4;6;8;10;15|RENT_MKT=15;20;25;30;40"))
quintil_sc <- tibble::tibble(anio = 2025L, indicador = "sobrecarga", umbral = 0.4, corte = "quintil",
                             grupo = c("QU1", "QU2", "QU3", "QU4", "QU5"), valor = c(27.8, 5.2, 1.89, 0.89, 0.21),
                             n_personas = c(12006L, 13299L, 14665L, 15345L, 15846L), n_hogares = c(5120L, 5477L, 5844L, 6130L, 6692L),
                             peso = 1, poblacion = 20, fiabilidad = "normal")

anual_sc <- tibble::tibble(
  anio = 2025L, indicador = "sobrecarga", umbral = 0.4,
  corte = c("total", "tenencia", "edad", "region", "region", "region"),
  grupo = c("TOTAL", "RENT_MKT", "Y_LT18", "ES30", "ES61", "ES70"),
  valor = c(7.17, 26.84, 8.64, 9.93, 7.04, 11.86),
  n_personas = c(71161L, 8891L, 12271L, 7089L, 6000L, 15L), n_hogares = c(27000L, 3500L, 4000L, 2843L, 2400L, 9L)
)
agrupada_sc <- tibble::tibble(
  fiabilidad = c("normal", "baja", "no publicable"), anio_inicio = 2023L, anio_fin = 2025L, olas = 3L,
  indicador = "sobrecarga", umbral = 0.4, region = c("ES30", "ES61", "ES70"), corte = "tenencia", grupo = "RENT_MKT",
  valor = c(34.21, 20.15, 25), n_personas = c(900L, 30L, 12L), n_hogares = c(400L, 12L, 5L)
)
ccaa_sc <- tibble::tibble(codigo = c("13", "01", "05"), nombre_ine = c("Madrid, Comunidad de", "Andalucía", "Canarias"),
                          nuts2 = c("ES30", "ES61", "ES70"))
modulos_sc <- function() {
  pct <- paste(MEDIDA_BUSQUEDA, "(%)")
  list(
    ccaa = tibble::tibble(`Comunidad Autónoma` = c("Total", "Madrid, Comunidad de", "Andalucía", "Canarias", rep("Total", 4)),
                          medida = c(rep(pct, 4), names(RAZONES_MODULO)), valor = c(7.6, 10.2, 6.9, 8.9, 67.2, 6.6, 6.6, 19.6)),
    edad = tibble::tibble(Sexo = c("Ambos sexos", "Ambos sexos", "Hombres", "Mujeres"),
                          Edad = c("Total", "De 16 a 29 años", "Total", "Total"), medida = pct, valor = c(7.6, 9.6, 7.7, 7.5)),
    tenencia = tibble::tibble(`Régimen de tenencia de la vivienda principal` = c("Total", "Alquiler a precio de mercado"),
                              medida = pct, valor = c(7.6, 17.8))
  )
}

# Geometrías NUTS inventadas en la LAEA de Europa: cuadrados, con Canarias (ES70) como una isla
# fuera del marco, también dentro del país ES.
nuts_sc <- function() {
  caja <- function(x0, y0, x1, y1) sf::st_polygon(list(matrix(c(x0, y0, x1, y0, x1, y1, x0, y1, x0, y0), ncol = 2, byrow = TRUE)))
  isla <- caja(1700000, 1000000, 1900000, 1150000)
  geoms <- list(
    caja(4000000, 2800000, 4400000, 3200000), caja(4000000, 2800000, 4200000, 3200000),
    caja(4000000, 2800000, 4200000, 3200000), caja(4200000, 2800000, 4400000, 3200000),
    caja(4500000, 2800000, 4900000, 3200000),
    caja(5000000, 2800000, 5400000, 3200000), caja(5000000, 2800000, 5200000, 3200000), caja(5200000, 2800000, 5400000, 3200000),
    sf::st_multipolygon(list(caja(3000000, 1800000, 3600000, 2400000), isla)),
    caja(3000000, 2100000, 3600000, 2400000), caja(3000000, 2100000, 3600000, 2400000), caja(3000000, 1800000, 3600000, 2100000),
    isla
  )
  sf::st_sf(NUTS_ID = c("AA", "AA1", "AA11", "AA12", "BB", "CC", "CC1", "CC2", "ES", "ES3", "ES30", "ES61", "ES70"),
            LEVL_CODE = c(0, 1, 2, 2, 0, 0, 1, 1, 0, 1, 2, 2, 2),
            CNTR_CODE = c("AA", "AA", "AA", "AA", "BB", "CC", "CC", "CC", "ES", "ES", "ES", "ES", "ES"),
            NAME_LATN = c("País A", "A uno", "Región A11", "Región A12", "País B", "País C", "C uno", "C dos", "España",
                          "Centro", "Comunidad de Madrid", "Andalucía", "Canarias"),
            geometry = sf::st_sfc(geoms, crs = 3035))
}

test_that("toda la población: la escalera de Eurostat con las cifras y la muestra del INE en España", {
  v <- vista_total_sobrecarga(europa_sc(), anual_sc, 2025L)
  expect_setequal(v$geo, c("AA11", "AA12", "BB", "CC1", "CC2", "ES30", "ES61", "ES70", "ES", "EU27_2020"))
  expect_false("AA13_14" %in% v$geo)                                   # códigos agrupados fuera, como en armar_escalera()
  expect_equal(v$nivel[match(c("BB", "CC1", "ES30"), v$geo)], c(0L, 1L, 2L))
  es30 <- v[v$geo == "ES30", ]
  expect_equal(c(es30$valor, es30$n, es30$hogares), c(9.93, 7089, 2843))
  expect_equal(c(es30$fuente, es30$fiabilidad, es30$bloque), c("ine_ecv", "normal", "comunidad"))
  expect_true(is.na(es30$tabla))
  aa <- v[v$geo == "AA11", ]
  expect_equal(c(aa$fuente, aa$tabla, aa$puesto), c("eurostat_ilc_lvho07_r", "ilc_lvho07_r", "1"))
  expect_true(is.na(aa$n))
  expect_equal(v$fuente[v$geo == "EU27_2020"], "eurostat_ilc_lvho07")
  expect_equal(v$valor[v$geo == "ES"], 7.17)
  # Canarias, con 15 observaciones: sin valor publicable, aunque conserve el puesto de la escalera
  expect_true(is.na(v$valor[v$geo == "ES70"]))
  expect_equal(v$fiabilidad[v$geo == "ES70"], "no publicable")
  expect_equal(v$puesto, armar_escalera(europa_sc(), 2025L)$puesto[match(v$geo, armar_escalera(europa_sc(), 2025L)$geo)])
  # Un año sin microdatos: todo de Eurostat
  v24 <- vista_total_sobrecarga(europa_sc(), anual_sc, 2024L)
  expect_true(all(v24$fuente != "ine_ecv"))
})

test_that("desgloses: países de Eurostat, comunidades agrupadas y referencias, de más a menos", {
  v <- vista_desglose_sobrecarga(europa_sc(), agrupada_sc, anual_sc, "tenencia", "RENT_MKT", 2025L)
  expect_setequal(v$geo, c("AA", "BB", "CC", "EU27_2020", "ES", "ES30", "ES61", "ES70"))   # sin ES ni agregados como país
  expect_equal(v$geo[1:2], c("ES30", "AA"))
  expect_equal(v$puesto[!is.na(v$valor)], seq_len(sum(!is.na(v$valor))))
  expect_equal(v$fiabilidad[v$geo == "ES61"], "baja")
  expect_true(is.na(v$valor[v$geo == "ES70"]) && is.na(v$puesto[v$geo == "ES70"]))
  expect_equal(utils::tail(v$geo, 1), "ES70")                            # sin valor, al final
  expect_equal(v$n[v$geo == "ES"], 8891L)
  expect_equal(v$tabla[v$geo == "AA"], "ilc_lvho07c")
  e <- vista_desglose_sobrecarga(europa_sc(), agrupada_sc, anual_sc, "edad", "Y_LT18", 2025L)
  expect_setequal(e$geo, c("AA", "BB", "EU27_2020", "ES"))
})

test_that("grado de urbanización (18-nov-2026): países de ilc_lvho07d, comunidades agrupadas e ida y vuelta", {
  urb <- tibble::tibble(conjunto = "ilc_lvho07d", geo = c("AA", "BB", "ES", "EU27_2020", "EA20", "AA", "AA"),
                        grado = c("DEG1", "DEG1", "DEG1", "DEG1", "DEG1", "DEG3", "DEG1"),
                        anio = c(rep(2025L, 6), 2024L), valor = c(11.04, 6, 8.2, 9.1, 9, 5, 99),
                        bandera = c(NA, "u", NA, NA, NA, NA, NA))
  anual <- dplyr::bind_rows(anual_sc, tibble::tibble(anio = 2025L, indicador = "sobrecarga", umbral = 0.4, corte = "urbanizacion",
                                                     grupo = "DEG1", valor = 8.21, n_personas = 30000L, n_hogares = 12000L))
  agrupada <- dplyr::bind_rows(agrupada_sc, tibble::tibble(
    fiabilidad = c("normal", "baja", "normal", "normal"), anio_inicio = 2023L, anio_fin = 2025L, olas = 3L, indicador = "sobrecarga",
    umbral = 0.4, region = c("ES30", "ES61", "ES30", "ES61"), corte = c("urbanizacion", "urbanizacion", "total", "total"),
    grupo = c("DEG1", "DEG1", "TOTAL", "TOTAL"), valor = c(10.36, 7.94, 9.9, 7.1), n_personas = c(6000L, 40L, 7000L, 8000L),
    n_hogares = c(2500L, 15L, 2900L, 3200L)))
  v <- vista_desglose_sobrecarga(europa_sc(), agrupada, anual, "urbanizacion", "DEG1", 2025L, urb)
  expect_equal(v$geo, c("AA", "ES30", "EU27_2020", "ES", "ES61", "BB"))   # sin ES como país, ni la EA20, ni el total agrupado
  expect_equal(v$puesto, 1:6)
  expect_equal(c(v$tabla[v$geo == "BB"], v$bandera[v$geo == "BB"], v$fuente[v$geo == "BB"]), c("ilc_lvho07d", "u", "eurostat_ilc_lvho07d"))
  expect_equal(c(v$fiabilidad[v$geo == "ES61"], v$n[v$geo == "ES61"]), c("baja", "40"))   # de 20 a 49: con trama en la web
  expect_equal(v$valor[v$geo == "ES"], 8.21)
  # Sin la tabla de ilc_lvho07d, el grado no está en el mapa
  expect_equal(names(grupos_mapa_sobrecarga()), c("tenencia", "edad"))
  expect_equal(grupos_mapa_sobrecarga(urb)$urbanizacion, c("DEG1", "DEG2", "DEG3"))

  dir <- tempfile("web_")
  ruta <- tempfile(fileext = ".gpkg")
  on.exit(unlink(c(dir, ruta), recursive = TRUE))
  sf::st_write(nuts_sc(), ruta, quiet = TRUE)
  europa <- filter(europa_sc(), anio >= 2024)
  rutas <- exportar_web_sobrecarga(anual, agrupada, europa, ccaa_sc, modulos_sc(), c("2024" = ruta), ind_sc,
                                   quintil = quintil_sc, dir_web = dir, fecha = "2026-11-18", urbanizacion = urb)
  x <- jsonlite::fromJSON(rutas[1], simplifyVector = FALSE)
  claves <- vapply(x$vistas, `[[`, "", "clave")
  expect_true(all(c("urbanizacion-DEG1-2025", "urbanizacion-DEG3-2025") %in% claves))
  expect_false("urbanizacion-DEG2-2025" %in% claves)                    # sin ninguna cifra: no se ofrece
  expect_equal(lapply(x$grupos_mapa, unlist), grupos_mapa_sobrecarga(urb))
  u1 <- x$vistas[[which(claves == "urbanizacion-DEG1-2025")]]$filas
  expect_equal(u1[[which(vapply(u1, `[[`, "", "geo") == "AA")]]$v, 110L)   # 11,04 → 11,0
  expect_equal(u1[[which(vapply(u1, `[[`, "", "geo") == "ES30")]][c("v", "n", "fiabilidad")], list(v = 104L, n = 6000L, fiabilidad = "normal"))

  comprobar <- function(u = urb) comprobar_web_sobrecarga(anual, agrupada, europa, armar_escalera(europa), ccaa_sc, modulos_sc(),
                                                           ind_sc, quintil = quintil_sc, dir_web = dir, urbanizacion = u)
  c1 <- comprobar()
  expect_true("urbanizacion-DEG1-2025" %in% c1$detalle)
  expect_equal(sum(c1$calculado), 0)
  # Sin la tabla en la compuerta, los grupos del mapa y las vistas del grado sobran
  sin <- comprobar(NULL)
  expect_gt(sin$calculado[sin$detalle == "sobrecarga: bloque"], 0)
  expect_gt(sin$calculado[sin$detalle == "urbanizacion-DEG1-2025" & sin$id == "web_sobrecarga_valores"], 0)
  # Un país cambiado, su marca quitada y una comunidad cambiada: la compuerta lo ve
  texto <- readLines(rutas[1], warn = FALSE, encoding = "UTF-8")
  texto <- sub('"geo":"AA","nivel":0,"bloque":"europa","v":110', '"geo":"AA","nivel":0,"bloque":"europa","v":111', texto, fixed = TRUE)
  texto <- sub('"tabla":"ilc_lvho07d","bandera":"u"', '"tabla":"ilc_lvho07d"', texto, fixed = TRUE)
  writeLines(texto, rutas[1], useBytes = TRUE)
  c2 <- comprobar()
  mal <- c2[c2$calculado > 0, ]
  expect_equal(mal$detalle, c("urbanizacion-DEG1-2025", "urbanizacion-DEG1-2025"))
  expect_equal(mal$id, c("web_sobrecarga_valores", "web_sobrecarga_muestra"))
})

test_that("las geometrías se recortan al marco, llevan Canarias al recuadro y salen en coordenadas del mapa", {
  ruta <- tempfile(fileext = ".gpkg")
  on.exit(unlink(ruta))
  sf::st_write(nuts_sc(), ruta, quiet = TRUE)
  g <- geometrias_sobrecarga_web(ruta, "CC1")
  expect_setequal(g$id[g$tipo == "region"], c("AA", "AA11", "AA12", "BB", "CC", "CC1", "ES", "ES30", "ES61", "ES70"))
  expect_equal(g$id[g$tipo == "recuadro"], "recuadro_ES70")
  expect_equal(sf::st_crs(g)$epsg, 4326L)
  lim <- limites_sobrecarga()
  caja <- sf::st_bbox(g)
  expect_true(caja[["xmin"]] >= lim[1] - 1e-3 && caja[["ymin"]] >= lim[2] - 1e-3 &&
                caja[["xmax"]] <= lim[3] + 1e-3 && caja[["ymax"]] <= lim[4] + 1e-3)
  # La isla, en la esquina izquierda del marco y dentro de su recuadro; también la parte del país
  canarias <- sf::st_bbox(g[g$id == "ES70", ])
  marco_rec <- sf::st_bbox(g[g$id == "recuadro_ES70", ])
  expect_true(canarias[["xmin"]] > marco_rec[["xmin"]] && canarias[["xmax"]] < marco_rec[["xmax"]])
  expect_lt(canarias[["xmin"]], lim[1] + 1)
  expect_equal(nrow(suppressWarnings(sf::st_cast(g[g$id == "ES", ], "POLYGON"))), 2L)
  expect_equal(unname(sf::st_coordinates(a_coordenadas_mapa(sf::st_sfc(sf::st_point(CENTRO_SOBRECARGA_3035), crs = 3035)))[1, ]),
               c(0, 0))
})

test_that("la exportación escribe sobrecarga.json y su geometría y pasa la compuerta de ida y vuelta", {
  dir <- tempfile("web_")
  ruta <- tempfile(fileext = ".gpkg")
  on.exit(unlink(c(dir, ruta), recursive = TRUE))
  sf::st_write(nuts_sc(), ruta, quiet = TRUE)
  europa <- filter(europa_sc(), anio >= 2024)
  rupturas <- list(ES_TOTAL = c(2013L, 2025L), ES_RENT_MKT = c(2013L, 2025L), EU27_TOTAL = integer(), EU27_RENT_MKT = integer())
  rutas <- exportar_web_sobrecarga(anual_sc, agrupada_sc, europa, ccaa_sc, modulos_sc(), c("2024" = ruta), ind_sc,
                                   quintil = quintil_sc, rupturas = rupturas, dir_web = dir, fecha = "2026-11-08")
  expect_equal(basename(rutas), c("sobrecarga.json", "nuts_2024.geojson"))
  x <- jsonlite::fromJSON(rutas[1], simplifyVector = FALSE)
  expect_equal(unlist(x$anios), c(2024L, 2025L))
  expect_equal(lapply(x$cortes, unlist), list(general = c(4L, 6L, 8L, 10L, 15L), RENT_MKT = c(15L, 20L, 25L, 30L, 40L)))
  expect_equal(x$geometrias[["2024"]], "datos/sobrecarga/nuts_2024.geojson")
  expect_equal(vapply(x$vistas, `[[`, "", "clave")[1:3], c("total-2024", "total-2025", "tenencia-RENT_MKT-2025"))
  t25 <- x$vistas[[2]]$filas
  es30 <- t25[[which(vapply(t25, `[[`, "", "geo") == "ES30")]]
  expect_equal(es30[c("v", "n", "hogares", "fiabilidad", "fuente")],
               list(v = 99L, n = 7089L, hogares = 2843L, fiabilidad = "normal", fuente = "ine_ecv"))
  es70 <- t25[[which(vapply(t25, `[[`, "", "geo") == "ES70")]]
  expect_null(es70$v)                                                    # no publicable: null
  mkt <- x$vistas[[3]]$filas
  expect_equal(mkt[[which(vapply(mkt, `[[`, "", "geo") == "AA")]]$v, 302L) # 30,16 → 30,2 (× 10 en entero)
  # La serie empieza en el primer año publicado y lleva las marcas de Eurostat
  expect_equal(unlist(x$espana$serie$anios), c(2024L, 2025L))
  expect_equal(unlist(x$espana$serie$valores$ES_TOTAL), c(78L, 72L))
  expect_equal(x$espana$serie$marcas$ES_TOTAL, list(NULL, "b"))
  # Rupturas del atlas, solo las de dentro de la serie (2013 queda fuera); la UE-27, sin ninguna
  expect_equal(x$espana$serie$rupturas_atlas$ES_TOTAL, list(2025L))
  expect_equal(x$espana$serie$rupturas_atlas$EU27_TOTAL, list())
  aa12 <- t25[[which(vapply(t25, `[[`, "", "geo") == "AA12")]]
  expect_equal(aa12$bandera, "u")
  expect_equal(x$espana$anual[[1]][c("anio", "corte", "grupo", "v", "n")],
               list(anio = 2025L, corte = "total", grupo = "total", v = 72L, n = 71161L))
  q1 <- Filter(function(f) f$corte == "quintil" && f$grupo == "QU1", x$espana$anual)[[1]]
  expect_equal(q1[c("v", "n", "hogares", "fiabilidad")], list(v = 278L, n = 12006L, hogares = 5120L, fiabilidad = "normal"))
  expect_equal(x$modulo$total, 76L)
  expect_equal(x$modulo$ccaa[[1]], list(geo = "ES30", v = 102L))
  expect_equal(x$modulo$razones[[1]], list(grupo = "precio", v = 672L))
  expect_equal(x$nombres$AA11, "Región A11")
  expect_equal(x$comunidades$ES30$codigo, "13")

  escalera <- armar_escalera(europa)
  comprobar <- function(r = rupturas) comprobar_web_sobrecarga(anual_sc, agrupada_sc, europa, escalera, ccaa_sc, modulos_sc(),
                                                                ind_sc, quintil = quintil_sc, rupturas = r, dir_web = dir)
  c1 <- comprobar()
  expect_setequal(unique(c1$id), c("web_sobrecarga_valores", "web_sobrecarga_muestra", "web_sobrecarga_geometria"))
  expect_equal(sum(c1$calculado), 0)
  # Sin las rupturas del inventario, la de 2025 sobra en la página
  sin <- comprobar(NULL)
  expect_equal(sin$calculado[sin$detalle == "rupturas del atlas en la serie de Espa\u00f1a"], 2)

  # Una cifra cambiada, una muestra cambiada, una marca quitada y una región sin geometría: la compuerta lo ve
  texto <- readLines(rutas[1], warn = FALSE, encoding = "UTF-8")
  texto <- sub('"geo":"AA11","nivel":2,"bloque":"europa","v":201', '"geo":"AA11","nivel":2,"bloque":"europa","v":202', texto, fixed = TRUE)
  texto <- sub('"n":7089', '"n":7090', texto, fixed = TRUE)
  writeLines(texto, rutas[1], useBytes = TRUE)
  c2 <- comprobar()
  mal <- c2[c2$calculado > 0, ]
  expect_equal(mal$id, c("web_sobrecarga_valores", "web_sobrecarga_muestra"))
  # Revisión del 17-nov-2026: el bloque de la raíz (años, ola de los desgloses, olas y trienio del 22)
  expect_equal(c1$calculado[c1$detalle == "sobrecarga: bloque"], 0)
  texto <- sub('"agrupadas":[2023,2025]', '"agrupadas":[2016,2017]', texto, fixed = TRUE)
  texto <- sub('"anuales":[2025]', '"anuales":[2024,2025]', texto, fixed = TRUE)
  writeLines(texto, rutas[1], useBytes = TRUE)
  cb <- comprobar()
  expect_equal(cb$calculado[cb$detalle == "sobrecarga: bloque"], 2)
  texto <- sub('"agrupadas":[2016,2017]', '"agrupadas":[2023,2025]', texto, fixed = TRUE)   # se deja como estaba
  texto <- sub('"anuales":[2024,2025]', '"anuales":[2025]', texto, fixed = TRUE)
  writeLines(texto, rutas[1], useBytes = TRUE)
  expect_equal(mal$detalle, c("total-2025", "total-2025"))

  texto <- sub(',"bandera":"u"', "", readLines(rutas[1], warn = FALSE, encoding = "UTF-8"), fixed = TRUE)
  texto <- sub('"n":7090', '"n":7089', sub('"v":202', '"v":201', texto, fixed = TRUE), fixed = TRUE)
  texto <- sub('"cortes":{"general":[4,6,8,10,15]', '"cortes":{"general":[4,6,8,10,16]', texto, fixed = TRUE)
  writeLines(texto, rutas[1], useBytes = TRUE)
  c3 <- comprobar()
  expect_equal(c3$detalle[c3$calculado > 0], c("cortes del mapa", "total-2025"))
  expect_equal(c3$id[c3$calculado > 0], c("web_sobrecarga_valores", "web_sobrecarga_muestra"))

  g <- sf::st_read(rutas[2], quiet = TRUE)
  sf::st_write(g[g$id != "BB", ], rutas[2], driver = "GeoJSON", delete_dsn = TRUE, quiet = TRUE)
  c4 <- comprobar()
  expect_equal(c4$calculado[c4$id == "web_sobrecarga_geometria" & c4$detalle == "total-2025"], 1)
})

# Indicador 24 (tarea 65, parte B): riesgo de pobreza tras la vivienda, segunda medida del mapa
ahc_sc <- tibble::tibble(conjunto = "ilc_li48", geo = c("AA", "BB", "CC", "ES", "EU27_2020", "EA20", "AA", "ES"),
                         grado = c(rep("TOTAL", 6), "DEG1", "TOTAL"), anio = c(rep(2025L, 7), 2024L),
                         valor = c(31.26, 24, 27.5, 28.7, 29.4, 29.7, 20, 29.1), bandera = c(NA, "p", rep(NA, 6)))
anual_p_sc <- tibble::tibble(
  anio = 2025L, indicador = "pobreza_tras_vivienda", umbral = 12220.35,
  corte = c("total", "tenencia", "region", "region", "region", "edad", "urbanizacion"),
  grupo = c("TOTAL", "RENT_MKT", "ES30", "ES61", "ES70", "Y_GE18", "DEG1"),
  valor = c(28.69, 56.75, 23.33, 36.99, 31.03, 26.71, 26.38), peso = 1,
  n_personas = c(71161L, 8891L, 7089L, 8015L, 15L, 58890L, 36939L), n_hogares = c(27000L, 3500L, 2843L, 3100L, 9L, 27000L, 15000L)
)
agrupada_p_sc <- tibble::tibble(
  fiabilidad = c("normal", "baja"), anio_inicio = 2023L, anio_fin = 2025L, olas = 3L, indicador = "pobreza_tras_vivienda",
  region = c("ES30", "ES61"), corte = "tenencia", grupo = "RENT_MKT", valor = c(48.35, 63.01), peso = 1,
  n_personas = c(3539L, 30L), n_hogares = c(1400L, 12L)
)
ind_p_sc <- tibble::tibble(codigo = c("renta_hogar", "sobrecarga", "pobreza_tras_vivienda"),
                           cortes_web = c("1;2", "4;6;8;10;15|RENT_MKT=15;20;25;30;40", "20;25;30;35;40|RENT_MKT=45;50;55;60;70"))

test_that("pobreza tras la vivienda: vistas de países y comunidades, bloque propio y compuerta de ida y vuelta", {
  v <- vista_pobreza(ahc_sc, anual_p_sc, agrupada_p_sc, "total", "total", 2025L)
  expect_setequal(v$geo, c("AA", "BB", "CC", "EU27_2020", "ES", "ES30", "ES61", "ES70"))   # sin agregados ni ES como país
  expect_equal(v$geo[1:2], c("ES61", "AA"))
  expect_equal(v$puesto[!is.na(v$valor)], seq_len(7))
  expect_true(is.na(v$valor[v$geo == "ES70"]) && is.na(v$puesto[v$geo == "ES70"]))       # 15 observaciones
  expect_equal(c(v$tabla[v$geo == "BB"], v$bandera[v$geo == "BB"], v$fuente[v$geo == "BB"]), c("ilc_li48", "p", "eurostat_ilc_li48"))
  expect_equal(v$nivel[v$geo == "AA"], 0L)
  expect_equal(c(v$fuente[v$geo == "ES"], v$n[v$geo == "ES"]), c("ine_ecv", "71161"))
  ten <- vista_pobreza(ahc_sc, anual_p_sc, agrupada_p_sc, "tenencia", "RENT_MKT", 2025L)
  expect_equal(ten$geo, c("ES61", "ES", "ES30"))                                          # sin países: Eurostat no publica la tenencia
  expect_equal(ten$fiabilidad[ten$geo == "ES61"], "baja")

  dir <- tempfile("web_")
  ruta <- tempfile(fileext = ".gpkg")
  on.exit(unlink(c(dir, ruta), recursive = TRUE))
  sf::st_write(nuts_sc(), ruta, quiet = TRUE)
  europa <- filter(europa_sc(), anio >= 2024)
  # Un trienio anterior (2022–2024) en los cruces agrupados: la web pinta solo el último
  anterior <- dplyr::mutate(agrupada_p_sc, anio_inicio = 2022L, anio_fin = 2024L, valor = valor + 10)
  pobreza <- list(anual = anual_p_sc, agrupada = dplyr::bind_rows(anterior, agrupada_p_sc), eurostat = ahc_sc,
                  rupturas = list(ES_TOTAL = c(2013L, 2025L), EU27_TOTAL = integer()))
  # El 22 también con un trienio anterior distinto (revisión del 17-nov-2026: antes, el mismo trienio con
  # otro año final, que no distinguía cuál se exportaba)
  agrupada_22 <- dplyr::bind_rows(dplyr::mutate(agrupada_sc, anio_inicio = 2022L, anio_fin = 2024L, valor = valor + 10), agrupada_sc)
  rutas <- exportar_web_sobrecarga(anual_sc, agrupada_22,
                                   europa, ccaa_sc, modulos_sc(), c("2024" = ruta), ind_p_sc,
                                   quintil = quintil_sc, dir_web = dir, fecha = "2026-11-17", pobreza = pobreza)
  x <- jsonlite::fromJSON(rutas[1], simplifyVector = FALSE)
  claves <- vapply(x$vistas, `[[`, "", "clave")
  expect_equal(claves[vapply(x$vistas, `[[`, "", "medida") == "pobreza"], c("pobreza-total-2025", "pobreza-tenencia-RENT_MKT-2025"))
  pten <- x$vistas[[which(claves == "pobreza-tenencia-RENT_MKT-2025")]]$filas
  expect_equal(pten[[which(vapply(pten, `[[`, "", "geo") == "ES30")]]$v, valor_web(48.35))   # del trienio 2023–2025, no del anterior
  expect_equal(unlist(x$pobreza$olas$agrupadas), c(2023L, 2025L))
  expect_equal(unlist(x$olas$agrupadas), c(2023L, 2025L))            # el 22, también el último trienio
  sten <- x$vistas[[which(claves == "tenencia-RENT_MKT-2025")]]$filas
  expect_equal(sten[[which(vapply(sten, `[[`, "", "geo") == "ES30")]]$v, valor_web(34.21))
  # Serie de España y de la UE-27 de ilc_li48, con sus marcas y las rupturas del atlas del 24
  s <- x$pobreza$serie
  expect_equal(unlist(s$anios), c(2024L, 2025L))
  expect_equal(s$valores$ES_TOTAL, list(291L, 287L))
  expect_equal(s$valores$EU27_TOTAL, list(NULL, 294L))
  expect_equal(s$fuente, "eurostat_ilc_li48")
  expect_equal(s$rupturas_atlas$ES_TOTAL, list(2025L))
  # Desgloses de España por edad y grado de urbanización
  d <- Filter(function(f) f$corte %in% c("edad", "urbanizacion"), x$pobreza$espana)
  expect_equal(vapply(d, `[[`, "", "grupo"), c("Y_GE18", "DEG1"))
  expect_equal(vapply(d, `[[`, 0L, "v"), c(267L, 264L))
  expect_equal(unlist(x$anios), c(2024L, 2025L))                     # los años de la sobrecarga no cambian
  expect_equal(x$indicadores$pobreza_tras_vivienda, 24L)
  expect_equal(unlist(x$pobreza$anios), 2025L)
  expect_equal(lapply(x$pobreza$cortes, unlist), list(general = c(20L, 25L, 30L, 35L, 40L), RENT_MKT = c(45L, 50L, 55L, 60L, 70L)))
  expect_equal(x$pobreza$umbrales, list(list(anio = 2025L, euros = 12220L)))
  expect_equal(x$pobreza$espana[[1]][c("anio", "corte", "grupo", "v", "n")],
               list(anio = 2025L, corte = "total", grupo = "total", v = 287L, n = 71161L))
  pt <- x$vistas[[which(claves == "pobreza-total-2025")]]$filas
  expect_equal(pt[[which(vapply(pt, `[[`, "", "geo") == "AA")]]$v, 313L)                 # 31,26 → 31,3 (× 10 en entero)

  comprobar <- function(p = pobreza) comprobar_web_sobrecarga(anual_sc, agrupada_22, europa, armar_escalera(europa), ccaa_sc, modulos_sc(),
                                                              ind_p_sc, quintil = quintil_sc, dir_web = dir, pobreza = p)
  c1 <- comprobar()
  expect_true(any(grepl("^pobreza: ", c1$detalle)))
  expect_true("pobreza: serie de España y de la UE-27 (ilc_li48)" %in% c1$detalle)
  expect_equal(sum(c1$calculado), 0)
  # Sin las rupturas del 24, la de 2025 sobra en la serie
  sin_r <- comprobar(pobreza[names(pobreza) != "rupturas"])
  expect_equal(sin_r$calculado[sin_r$detalle == "pobreza: serie de España y de la UE-27 (ilc_li48)"], 1)
  # Sin `pobreza`, las vistas de más se ven
  sin <- comprobar_web_sobrecarga(anual_sc, agrupada_sc, europa, armar_escalera(europa), ccaa_sc, modulos_sc(),
                                  ind_p_sc, quintil = quintil_sc, dir_web = dir)
  expect_equal(sin$calculado[grepl("^sin la pobreza", sin$detalle)], 2)
  # Una cifra de un país, la muestra de una comunidad y el umbral cambiados: la compuerta lo ve
  texto <- readLines(rutas[1], warn = FALSE, encoding = "UTF-8")
  texto <- sub('"geo":"AA","nivel":0,"bloque":"europa","v":313', '"geo":"AA","nivel":0,"bloque":"europa","v":312', texto, fixed = TRUE)
  texto <- sub('"n":8015', '"n":8016', texto, fixed = TRUE)
  texto <- sub('"euros":12220', '"euros":12221', texto, fixed = TRUE)
  writeLines(texto, rutas[1], useBytes = TRUE)
  c2 <- comprobar()
  mal <- c2[c2$calculado > 0, ]
  expect_equal(mal$detalle, c("pobreza: pobreza-total-2025", "pobreza: pobreza-total-2025", "pobreza: umbrales"))
  expect_equal(mal$id, c("web_sobrecarga_valores", "web_sobrecarga_muestra", "web_sobrecarga_valores"))
})

test_that("pobreza tras la vivienda por edad (18-nov-2026): países de ilc_li45, comunidades agrupadas e ida y vuelta", {
  edad <- tibble::tibble(conjunto = "ilc_li45", geo = c("AA", "BB", "ES", "EU27_2020", "AA", "AA", "BB"),
                         edad = c("Y_LT18", "Y_LT18", "Y_LT18", "Y_LT18", "Y_LT18", "Y_GE18", "Y_GE18"),
                         sexo = c("T", "T", "T", "T", "F", "T", "T"), anio = c(rep(2025L, 4), 2025L, 2025L, 2024L),
                         valor = c(41.04, 22, 39, 31.5, 99, 25, 30), bandera = c(NA, "u", NA, NA, NA, NA, NA))
  anual <- dplyr::bind_rows(anual_p_sc, tibble::tibble(anio = 2025L, indicador = "pobreza_tras_vivienda", umbral = 12220.35,
                                                       corte = "edad", grupo = "Y_LT18", valor = 39.0, peso = 1,
                                                       n_personas = 13000L, n_hogares = 6000L))
  agrupada <- dplyr::bind_rows(agrupada_p_sc, tibble::tibble(
    fiabilidad = "normal", anio_inicio = 2023L, anio_fin = 2025L, olas = 3L, indicador = "pobreza_tras_vivienda",
    region = c("ES30", "ES61", "ES30", "ES61"), corte = c("edad", "edad", "total", "total"), grupo = c("Y_LT18", "Y_LT18", "TOTAL", "TOTAL"),
    valor = c(30.1, 50.9, 23, 37), peso = 1, n_personas = c(1900L, 2400L, 8000L, 9000L), n_hogares = c(800L, 900L, 3000L, 3500L)))
  v <- vista_pobreza(ahc_sc, anual, agrupada, "edad", "Y_LT18", 2025L, edad)
  expect_equal(v$geo, c("ES61", "AA", "ES", "EU27_2020", "ES30", "BB"))   # sin ES como país ni el sexo F
  expect_equal(v$puesto, 1:6)
  expect_equal(c(v$tabla[v$geo == "BB"], v$bandera[v$geo == "BB"], v$fuente[v$geo == "BB"]), c("ilc_li45", "u", "eurostat_ilc_li45"))
  expect_equal(v$bloque[v$geo == "EU27_2020"], "referencia")
  expect_equal(v$fuente[v$geo == "ES30"], "ine_ecv")
  # Sin la tabla por edad, ni grupos ni vistas de edad
  expect_equal(names(grupos_mapa_pobreza()), "tenencia")
  expect_equal(grupos_mapa_pobreza(edad)$edad, c("Y_LT18", "Y18-64", "Y_GE65", "Y_GE18"))

  dir <- tempfile("web_")
  ruta <- tempfile(fileext = ".gpkg")
  on.exit(unlink(c(dir, ruta), recursive = TRUE))
  sf::st_write(nuts_sc(), ruta, quiet = TRUE)
  europa <- filter(europa_sc(), anio >= 2024)
  pobreza <- list(anual = anual, agrupada = agrupada, eurostat = ahc_sc, edad = edad,
                  rupturas = list(ES_TOTAL = integer(), EU27_TOTAL = integer()))
  rutas <- exportar_web_sobrecarga(anual_sc, agrupada_sc, europa, ccaa_sc, modulos_sc(), c("2024" = ruta), ind_p_sc,
                                   quintil = quintil_sc, dir_web = dir, fecha = "2026-11-18", pobreza = pobreza)
  x <- jsonlite::fromJSON(rutas[1], simplifyVector = FALSE)
  claves <- vapply(x$vistas, `[[`, "", "clave")
  expect_true("pobreza-edad-Y_LT18-2025" %in% claves)
  expect_false("pobreza-edad-Y18-64-2025" %in% claves)                    # sin ninguna cifra: no se ofrece
  expect_equal(lapply(x$pobreza$grupos_mapa, unlist), grupos_mapa_pobreza(edad))
  pe <- x$vistas[[which(claves == "pobreza-edad-Y_LT18-2025")]]$filas
  expect_equal(pe[[which(vapply(pe, `[[`, "", "geo") == "AA")]]$v, 410L)   # 41,04 → 41,0
  # El total agrupado de las comunidades no es una vista del mapa: va en `pobreza.trienio` (18-nov-2026),
  # para la tabla de comunidades y la ficha, junto a la cifra anual
  expect_false(any(vapply(x$vistas, function(w) identical(w$corte, "total") && identical(w$grupo, "TOTAL"), TRUE)))
  expect_equal(x$pobreza$trienio, list(list(geo = "ES30", v = 230L, n = 8000L, hogares = 3000L, fiabilidad = "normal"),
                                       list(geo = "ES61", v = 370L, n = 9000L, hogares = 3500L, fiabilidad = "normal")))

  comprobar <- function(p = pobreza) comprobar_web_sobrecarga(anual_sc, agrupada_sc, europa, armar_escalera(europa), ccaa_sc, modulos_sc(),
                                                              ind_p_sc, quintil = quintil_sc, dir_web = dir, pobreza = p)
  c1 <- comprobar()
  expect_true("pobreza: pobreza-edad-Y_LT18-2025" %in% c1$detalle)
  expect_true("pobreza: total de las comunidades con el último trienio" %in% c1$detalle)
  expect_equal(sum(c1$calculado), 0)
  # El total con el último trienio cambiado y su muestra también: la compuerta lo ve
  original <- readLines(rutas[1], warn = FALSE, encoding = "UTF-8")
  texto <- sub('"geo":"ES30","v":230,"n":8000', '"geo":"ES30","v":231,"n":8001', original, fixed = TRUE)
  writeLines(texto, rutas[1], useBytes = TRUE)
  ct <- comprobar()
  expect_equal(ct$calculado[ct$detalle == "pobreza: total de las comunidades con el último trienio"], c(1, 1))
  writeLines(original, rutas[1], useBytes = TRUE)
  # Sin la tabla por edad en la compuerta, la vista y los grupos de edad sobran
  sin_edad <- comprobar(pobreza[names(pobreza) != "edad"])
  expect_gt(sin_edad$calculado[sin_edad$detalle == "pobreza: vistas"], 0)
  expect_gt(sin_edad$calculado[sin_edad$detalle == "pobreza: bloque"], 0)
  # Un país de ilc_li45 cambiado y su marca quitada: la compuerta lo ve
  texto <- readLines(rutas[1], warn = FALSE, encoding = "UTF-8")
  texto <- sub('"geo":"AA","nivel":0,"bloque":"europa","v":410', '"geo":"AA","nivel":0,"bloque":"europa","v":411', texto, fixed = TRUE)
  texto <- sub('"tabla":"ilc_li45","bandera":"u"', '"tabla":"ilc_li45"', texto, fixed = TRUE)
  writeLines(texto, rutas[1], useBytes = TRUE)
  c2 <- comprobar()
  mal <- c2[c2$calculado > 0, ]
  expect_equal(mal$detalle, c("pobreza: pobreza-edad-Y_LT18-2025", "pobreza: pobreza-edad-Y_LT18-2025"))
  expect_equal(mal$id, c("web_sobrecarga_valores", "web_sobrecarga_muestra"))
})

# Comparativas europeas (56 a 59; 18-dic-2026): las cuatro tablas, la ECV y los países con geometría. ZZ no tiene
# geometría: fuera del mapa.
comparativas_sc <- function() {
  eu <- function(geo, anio, valor, ...) tibble::tibble(geo = geo, anio = as.integer(anio), valor = valor, bandera = NA_character_, ...)
  tenencia <- bind_rows(
    eu(c("AA", "BB", "ZZ", "ES", "EU27_2020"), 2025, c(40, 20, 50, 26.4, 31.5), tenencia = "RENT"),
    eu(c("AA", "BB", "ES", "EU27_2020"), 2024, c(39, 21, 26.3, 31.2), tenencia = "RENT"),
    eu(c("AA", "BB", "ES", "EU27_2020"), 2025, c(30, 10, 17.4, 21), tenencia = "RENT_MKT")
  ) |> mutate(conjunto = "ilc_lvho02", bandera = if_else(geo == "ES" & anio == 2024, "b", bandera))
  jovenes <- bind_rows(eu(c("AA", "BB", "ES", "EU27_2020"), 2025, c(45, 70, 68.7, 49.8), edad = "Y18-34", sexo = "T"),
                       eu(c("AA", "ES"), 2025, c(20, 50.2), edad = "Y25-34", sexo = "T"),
                       eu("AA", 2025, 44, edad = "Y18-34", sexo = "M")) |> mutate(conjunto = "ilc_lvps08")
  emancipacion <- eu(c("AA", "BB", "ES", "EU27_2020"), 2025, c(25.1, 28.43, 30.2, 26.3), sexo = "T") |> mutate(conjunto = "yth_demo_030")
  ocde <- tibble::tibble(geo = c("AA", "BB", "ES", "", "EU_OCDE", "OCDE"), pais = c("A", "B", "Spain", "Japan", "EU", "OECD"),
                         valor = c(20.04, 3, 1.13, 3.3, 7.99, 7.07), anio = c(2024L, 2020L, 2019L, 2023L, NA, NA))
  ecv <- function(corte, grupo, valor, n) tibble::tibble(anio = 2025L, ambito = c("ES", "ES30", "ES61"), corte = corte, grupo = grupo,
                                                         valor = valor, n_personas = n, n_hogares = n %/% 2L, peso = 1)
  tenencia_ecv <- bind_rows(ecv("total", "RENT", c(26.43, 35.1, 22), c(70000L, 6000L, 5000L)),
                            ecv("tenencia", "RENT_MKT", c(17.41, 25, 14), c(70000L, 6000L, 5000L)),
                            ecv("tenencia", "RENT_FR", c(9, 10.1, 8), c(70000L, 6000L, 15L)))
  jovenes_ecv <- bind_rows(ecv("total", "Y18-34", c(68.7, 70, 62.8), c(9000L, 900L, 700L)),
                           ecv("edad", "Y25-34", c(50.2, 51, 47), c(5000L, 500L, 400L)))
  agrupada <- tibble::tibble(region = c("ES30", "ES61", "ES30", "ES61"), corte = "edad", grupo = "Y25-34", valor = c(60, 61, 52.3, 46),
                             n_personas = c(1500L, 1200L, 1400L, 30L), n_hogares = 100L, anio_inicio = c(2022L, 2022L, 2023L, 2023L),
                             anio_fin = c(2024L, 2024L, 2025L, 2025L))
  list(fuentes = list(alquiler = tenencia, jovenes = jovenes, emancipacion = emancipacion, vivienda_social = ocde),
       tenencia = tenencia_ecv, jovenes = jovenes_ecv, jovenes_agrupada = agrupada, olas = c(2024L, 2025L),
       paises = c("AA", "BB", "CC", "ES"))
}
ind_c_sc <- tibble::tibble(codigo = c("sobrecarga", "poblacion_alquiler", "jovenes_con_padres", "edad_emancipacion", "vivienda_social_alquiler"),
                           cortes_web = c("4;6;8;10;15|RENT_MKT=15;20;25;30;40", "10;20;30|RENT_MKT=5;10;20", "30;50;70|Y25-34=10;30;50",
                                          "26;28;30", "2;5;10"))

test_that("comparativas europeas (18-dic-2026): vistas, bloques por medida y compuerta de ida y vuelta", {
  dir <- tempfile("web_")
  ruta <- tempfile(fileext = ".gpkg")
  on.exit(unlink(c(dir, ruta), recursive = TRUE))
  sf::st_write(nuts_sc(), ruta, quiet = TRUE)
  europa <- filter(europa_sc(), anio >= 2024)
  comp <- comparativas_sc()
  rutas_nuts <- c("2021" = ruta, "2024" = ruta)
  rutas <- exportar_web_sobrecarga(anual_sc, agrupada_sc, europa, ccaa_sc, modulos_sc(), rutas_nuts, ind_c_sc,
                                   dir_web = dir, fecha = "2026-12-18", comparativas = comp)
  x <- jsonlite::fromJSON(rutas[1], simplifyVector = FALSE)
  claves <- vapply(x$vistas, `[[`, "", "clave")
  medidas <- vapply(x$vistas, `[[`, "", "medida")
  expect_equal(claves[medidas != "sobrecarga"],
               c("alquiler-total-2024", "alquiler-total-2025", "alquiler-tenencia-RENT_MKT-2025", "alquiler-tenencia-RENT_FR-2025",
                 "jovenes-total-2025", "jovenes-edad-Y25-34-2025", "emancipacion-total-2025", "vivienda_social-total-2024"))
  # (sin vistas de los grupos sin ninguna cifra: OWN_L, OWN_NL, Y18-24 y Y25-29)
  filas <- function(clave) x$vistas[[which(claves == clave)]]$filas
  geo <- function(f) vapply(f, `[[`, "", "geo")
  de <- function(f, g) f[[which(geo(f) == g)]]
  a25 <- filas("alquiler-total-2025")
  expect_setequal(geo(a25), c("AA", "BB", "ES", "EU27_2020", "ES30", "ES61"))       # ZZ, sin geometría, fuera
  expect_equal(de(a25, "ES")[c("v", "n", "fuente", "bloque")], list(v = 264L, n = 70000L, fuente = "ine_ecv", bloque = "referencia"))
  expect_equal(de(a25, "AA")[c("puesto", "tabla", "fuente")], list(puesto = 1L, tabla = "ilc_lvho02", fuente = "eurostat_ilc_lvho02"))
  rfr <- filas("alquiler-tenencia-RENT_FR-2025")
  expect_setequal(geo(rfr), c("ES", "ES30", "ES61"))                                  # sin cifra de Eurostat del grupo
  expect_null(de(rfr, "ES61")$v)                                                      # 15 observaciones
  # Jóvenes por edad: las comunidades del último trienio, con sus olas en la vista
  j <- x$vistas[[which(claves == "jovenes-edad-Y25-34-2025")]]
  expect_equal(unlist(j$olas), c(2023L, 2025L))
  expect_equal(de(j$filas, "ES30")$v, 523L)
  expect_equal(de(j$filas, "ES61")$fiabilidad, "baja")
  # Edad de emancipación: años, sin comunidades ni desgloses
  e <- filas("emancipacion-total-2025")
  expect_equal(de(e, "BB")$v, 284L)
  expect_equal(x$emancipacion$unidad, "anios")
  expect_false("ES30" %in% geo(e))
  expect_equal(x$emancipacion$espana, list())
  # Vivienda social: el último año de los países, cada país con el suyo, las medias de la OCDE y sin serie
  vs <- filas("vivienda_social-total-2024")
  expect_setequal(geo(vs), c("AA", "BB", "ES", "EU_OCDE", "OCDE"))
  expect_equal(c(de(vs, "BB")$a, de(vs, "ES")$a), c(2020L, 2019L))
  expect_null(de(vs, "OCDE")$a)
  expect_equal(de(vs, "EU_OCDE")$bloque, "referencia")
  expect_null(x$vivienda_social$serie)
  # Bloques: grupos, cortes, España por grupo y serie de España y de la UE-27 con sus marcas
  expect_equal(lapply(x$alquiler$grupos_mapa, unlist), list(tenencia = c("RENT_MKT", "RENT_FR", "OWN_L", "OWN_NL")))
  expect_equal(lapply(x$alquiler$cortes, unlist), list(general = c(10L, 20L, 30L), RENT_MKT = c(5L, 10L, 20L)))
  expect_equal(vapply(x$alquiler$espana, `[[`, "", "grupo"), c("RENT_MKT", "RENT_FR"))
  expect_equal(unlist(x$alquiler$serie$anios), c(2024L, 2025L))
  expect_equal(x$alquiler$serie$marcas$ES_TOTAL, list("b", NULL))
  expect_equal(unlist(x$jovenes$olas$agrupadas), c(2023L, 2025L))
  expect_equal(x$indicadores$vivienda_social_alquiler, 59L)

  comprobar <- function(cmp = comp) comprobar_web_sobrecarga(anual_sc, agrupada_sc, europa, armar_escalera(europa), ccaa_sc, modulos_sc(),
                                                             ind_c_sc, dir_web = dir, comparativas = cmp)
  c1 <- comprobar()
  expect_true(all(c("alquiler: bloque", "vivienda_social: sin serie", "jovenes: serie de España y de la UE-27") %in% c1$detalle))
  expect_equal(sum(c1$calculado), 0, info = paste(c1$detalle[c1$calculado > 0], collapse = "; "))
  # Sin `comparativas`, las vistas y los bloques de más se ven
  sin <- comprobar_web_sobrecarga(anual_sc, agrupada_sc, europa, armar_escalera(europa), ccaa_sc, modulos_sc(), ind_c_sc, dir_web = dir)
  expect_equal(sin$calculado[grepl("^sin las comparativas", sin$detalle)], 5)
  # Una cifra de un país, la muestra de una comunidad y el año de un país de la OCDE cambiados: la compuerta lo ve
  texto <- readLines(rutas[1], warn = FALSE, encoding = "UTF-8")
  texto <- sub('"geo":"BB","nivel":0,"bloque":"europa","v":284', '"geo":"BB","nivel":0,"bloque":"europa","v":285', texto, fixed = TRUE)
  texto <- sub('"n":1400', '"n":1401', texto, fixed = TRUE)
  texto <- sub('"a":2020', '"a":2021', texto, fixed = TRUE)
  writeLines(texto, rutas[1], useBytes = TRUE)
  c2 <- comprobar()
  mal <- c2[c2$calculado > 0, ]
  expect_equal(mal$detalle, c("jovenes: jovenes-edad-Y25-34-2025", "emancipacion: emancipacion-total-2025",
                              "vivienda_social: vivienda_social-total-2024"))
  expect_equal(mal$id, c("web_sobrecarga_muestra", "web_sobrecarga_valores", "web_sobrecarga_valores"))
})

test_that("las rupturas del atlas en la serie salen de inventario/rupturas.csv (pregunta abierta 34)", {
  r <- tibble::tibble(id = c("a", "b", "c", "d"), fuente = c("ine_ecv", "ine_ecv", "ine_ecv", "ine_vut"),
                      indicador = c("22", "22", "21;22", "19"), anio = c("2013", "2020", "2008;2009", "2024"),
                      estado = c("aplicado", "por revisar", "aplicado", "aplicado"))
  s <- rupturas_serie_sobrecarga(r)
  expect_equal(names(s), names(SERIES_ESPANA_SOBRECARGA))
  expect_equal(s$ES_TOTAL, c(2008L, 2009L, 2013L))         # solo las aplicadas del 22 de la ECV
  expect_equal(s$ES_RENT_MKT, c(2008L, 2009L, 2013L))
  expect_equal(s$EU27_TOTAL, integer())
  expect_equal(rupturas_en_serie(s, 2010:2025)$ES_TOTAL, 2013L)
  expect_equal(rupturas_en_serie(NULL, 2010:2025)$ES_TOTAL, integer())
  # Las del 24 (serie de ilc_li48 con la medida de la pobreza): solo las que llevan el 24
  r$indicador[1] <- "22;24"
  p <- rupturas_serie_pobreza(r)
  expect_equal(names(p), c("ES_TOTAL", "EU27_TOTAL"))
  expect_equal(p$ES_TOTAL, 2013L)
  expect_equal(p$EU27_TOTAL, integer())
  # Y la del inventario lleva los dos indicadores
  inv <- readr::read_csv(file.path("..", "..", "inventario", "rupturas.csv"), show_col_types = FALSE)
  expect_equal(rupturas_serie_pobreza(inv)$ES_TOTAL, 2013L)
})

test_that("cortes del mapa: los generales y, tras «|», los de un grupo; como cortes_web()", {
  expect_equal(cortes_sobrecarga_web("4;6;8;10;15|RENT_MKT=15;20;25;30;40"),
               list(general = c(4, 6, 8, 10, 15), RENT_MKT = c(15, 20, 25, 30, 40)))
  expect_equal(cortes_sobrecarga_web("4;6"), list(general = c(4, 6)))
  expect_error(cortes_sobrecarga_web("4;6|15;20"), "GRUPO=")
  expect_error(cortes_sobrecarga_web("4;6|RENT_MKT=20;15"), "crecientes")
  expect_error(cortes_sobrecarga_web(NA), "vac")
  # La fila 22 del inventario se lee así
  ind <- readr::read_csv(file.path("..", "..", "inventario", "indicadores.csv"), show_col_types = FALSE)
  expect_named(cortes_de_indicadores(ind), c("general", "RENT_MKT"))
})

test_that("geometría de respaldo: lo que una versión NUTS no trae sale de una posterior", {
  codigos <- list("2021" = c("AA", "AA11"), "2024" = c("AA", "AA11", "BA", "BA0"))
  expect_equal(version_geometria(c("AA11", "BA0", "FI19_20", "AA"), c("2021", "2021", "2021", "2024"), codigos),
               c("2021", "2024", NA, "2024"))
  r21 <- tempfile(fileext = ".gpkg")
  r24 <- tempfile(fileext = ".gpkg")
  on.exit(unlink(c(r21, r24)))
  n <- nuts_sc()
  sf::st_write(n[n$NUTS_ID != "BB", ], r21, quiet = TRUE)
  sf::st_write(n, r24, quiet = TRUE)
  g <- geometrias_sobrecarga_web(r21, respaldo = c(BB = r24))
  expect_true("BB" %in% g$id)
  expect_equal(sum(g$id == "BB"), 1L)
  # La comprobación nuts_geometria acepta el respaldo y sigue marcando lo que no está en ninguna
  europa <- tibble::tibble(conjunto = "ilc_lvho07_r", geo = c("BB", "AA11", "FI19_20"), tenencia = "TOTAL", edad = "TOTAL",
                           anio = 2022L, valor = 5, bandera = NA_character_)
  ch <- comprobar_geometrias_nuts(europa, c("2021" = r21, "2024" = r24))
  expect_equal(c(ch$calculado, ch$detalle), c("1", "FI19_20"))
})

test_that("las comprobaciones nuevas tienen su fila en referencias_validacion.csv", {
  ref <- readr::read_csv(file.path("..", "..", "inventario", "referencias_validacion.csv"), show_col_types = FALSE)
  ids <- c("web_sobrecarga_valores", "web_sobrecarga_muestra", "web_sobrecarga_geometria", "sobrecarga_quintil_total",
           "sobrecarga_quintil_reparto", "sobrecarga_quintil_eurostat")
  filas <- ref[ref$id %in% ids, ]
  expect_equal(nrow(filas), 6L)
  expect_equal(filas$tipo[match(ids, filas$id)], c("bloqueo", "bloqueo", "alerta", "bloqueo", "alerta", "bloqueo"))
  expect_equal(leer_tolerancia(filas$tolerancia[filas$id == "sobrecarga_quintil_eurostat"]), 0.1)
  expect_false(anyNA(leer_tolerancia(filas$tolerancia)))
})
