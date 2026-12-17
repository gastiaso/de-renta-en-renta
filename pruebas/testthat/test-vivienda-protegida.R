# Indicadores 50 a 53 (decisiones del autor, 16-dic-2026): vivienda protegida del boletín del MIVAU y
# padrón del INE. R/fuente_mivau_vivienda_protegida.R, R/fuente_ine_padron.R y
# R/derivados_vivienda_protegida.R, con hojas y cifras inventadas con la estructura de las del
# Ministerio y del INE. Ejecutar desde la raíz del proyecto: testthat::test_dir("pruebas/testthat")

leer_inventario_vprot <- function(f) {
  readr::read_csv(file.path("..", "..", "inventario", f), show_col_types = FALSE, col_types = readr::cols(.default = "c"))
}

# Territorios inventados: Andalucía con dos provincias, Madrid (una provincia) y el País Vasco con una.
territorios_vprot <- tibble::tibble(
  nivel = c("ccaa", "ccaa", "ccaa", "provincia", "provincia", "provincia", "provincia"),
  codigo = c("01", "13", "16", "04", "29", "28", "48"),
  nombre = c("Andalucía", "Madrid, Comunidad de", "País Vasco", "Almería", "Málaga", "Madrid", "Bizkaia"),
  superior = c(NA, NA, NA, "01", "01", "13", "16"),
  secciones = "100")

# Hoja anual: título, unidad, fila de años y los territorios desde «TOTAL NACIONAL»; una nota al pie.
hoja_anual <- function(anios, filas) {
  cab <- rbind(c("Tabla 1.6. Vivienda protegida.", rep("", length(anios))),
               c("Unidad: vivienda", rep("", length(anios))),
               c("", as.character(anios)))
  cuerpo <- do.call(rbind, lapply(names(filas), function(n) c(n, filas[[n]])))
  rbind(cab, cuerpo, c("ND-No proporciona datos.", rep("", length(anios))))
}

# Hoja mensual: «AAAA por meses» encima de cada bloque y los meses debajo; `meses` por año.
hoja_mensual <- function(meses, filas) {
  etiquetas <- c("Ene.", "Feb.", "Mar.", "Abr.", "May.", "Jun.", "Jul.", "Ago.", "Sep.", "Oct.", "Nov.", "Dic.")
  anio <- unlist(lapply(names(meses), function(a) c(paste(a, "por meses"), rep("", meses[[a]] - 1L))))
  mes <- unlist(lapply(meses, function(k) etiquetas[seq_len(k)]))
  cuerpo <- do.call(rbind, lapply(names(filas), function(n) c(n, filas[[n]])))
  rbind(c("Tabla 1.6.3.2. Vivienda protegida.", rep("", length(mes))), c("", anio), c("", mes), cuerpo)
}

test_that("lectura: tablas anuales y mensuales, «ND» como NA y el año solo con sus doce meses", {
  m <- hoja_anual(2023:2025, list("TOTAL NACIONAL" = c("30", "45", "60"), "Andalucía" = c("20", "30", "ND"),
                                  "Almería" = c("5", "10", "ND"), "Málaga" = c("15", "20", "ND"),
                                  "Madrid (Comunidad de)" = c("10", "15", "20")))
  a <- leer_mivau_anual("prueba.xls", m)
  expect_equal(sort(unique(a$anio)), 2023:2025)
  expect_false(any(grepl("^ND", a$nombre)))                  # la nota al pie no es un territorio
  expect_equal(a$valor[a$nombre == "TOTAL NACIONAL" & a$anio == 2025], 60)
  expect_true(is.na(a$valor[a$nombre == "Almería" & a$anio == 2025]))
  mm <- hoja_mensual(list("2025" = 12L, "2026" = 2L), list("TOTAL NACIONAL" = rep("1", 14), "Madrid (Comunidad de)" = rep("0", 14)))
  x <- leer_mivau_mensual("prueba.xls", mm)
  expect_equal(nrow(x), 2 * 14)
  expect_equal(sort(unique(x$mes)), 1:12)
  an <- mivau_anual_de_meses(x)
  expect_equal(an$valor[an$nombre == "TOTAL NACIONAL" & an$anio == 2025], 12)
  expect_true(is.na(an$valor[an$nombre == "TOTAL NACIONAL" & an$anio == 2026]))   # año sin completar
  expect_error(leer_mivau_anual("prueba.xls", m[-4, ]), "TOTAL NACIONAL")
})

test_that("códigos: España, comunidades y provincias; una comunidad de una provincia, en los dos niveles", {
  m <- hoja_anual(2025, list("TOTAL NACIONAL" = "60", "Andalucía" = "40", "Almería" = "15", "Málaga" = "25",
                             "Madrid (Comunidad de)" = "20"))
  a <- leer_mivau_anual("prueba.xls", m)
  manual <- tibble::tibble(nivel_ine = character(), provincia = character(), nombre_mivau = character(),
                           codigo = character(), nota = character())
  casados <- casar_nombres_mivau(unique(a$nombre), tibble::tibble(provincia_mivau = character(), municipio_mivau = character()),
                                 territorios_vprot, manual)
  expect_false(any(is.na(casados$codigo)))
  x <- codificar_mivau_anual(a, niveles_mivau(casados, territorios_vprot))
  expect_equal(x$valor[x$nivel == "nacional"], 60)
  expect_equal(x$valor[x$nivel == "ccaa" & x$geo_id == "01"], 40)
  expect_equal(x$valor[x$nivel == "provincia" & x$geo_id == "28"], 20)
  expect_equal(x$valor[x$nivel == "ccaa" & x$geo_id == "13"], 20)
})

# Ficheros JSON del INE inventados: la lista de series de la tabla y una serie por territorio.
padron_prueba <- function(dir = tempfile()) {
  dir.create(dir)
  nombres <- c(DPOP1 = "Total Nacional", DPOP2 = "Almería", DPOP3 = "Málaga", DPOP4 = "Madrid", DPOP5 = "Bizkaia")
  lista <- data.frame(COD = c(names(nombres), "DPOP9"),
                      Nombre = c(paste0(nombres, ". Total. Total habitantes. Personas. "), "Madrid. Hombres. Total habitantes. Personas. "))
  jsonlite::write_json(lista, file.path(dir, "series.json"))
  valores <- list(DPOP1 = c(1000, 1100), DPOP2 = c(100, 110), DPOP3 = c(200, 220), DPOP4 = c(500, 550), DPOP5 = c(200, 220))
  rutas <- vapply(names(nombres), function(cod) {
    anios <- if (cod == "DPOP1") 2021L else 2021:2022   # la serie de España del INE no pasa de 2021
    r <- file.path(dir, paste0(cod, ".json"))
    jsonlite::write_json(list(COD = cod, Nombre = lista$Nombre[lista$COD == cod],
                              Data = data.frame(Anyo = anios, Valor = valores[[cod]][seq_along(anios)])), r, auto_unbox = TRUE)
    r
  }, character(1))
  c(file.path(dir, "series.json"), unname(rutas))
}

test_that("padrón: provincias por su nombre, España y comunidades como suma, y la serie de España del INE", {
  rutas <- padron_prueba()
  expect_equal(nrow(ine_padron_series(rutas[1])), 5)           # solo el total de ambos sexos
  p <- leer_ine_padron_provincias(rutas, territorios_vprot)
  expect_setequal(unique(p$geo_id), c("00", "04", "29", "28", "48"))
  t <- padron_territorios(p, territorios_vprot)
  expect_equal(t$poblacion[t$nivel == "ccaa" & t$geo_id == "01" & t$anio == 2022], 330)
  expect_equal(t$poblacion[t$nivel == "nacional" & t$anio == 2022], 1100)   # suma, aunque el INE no la dé
  e <- padron_espana(p, territorios_vprot)
  expect_equal(e$ine, e$suma)
  mal <- territorios_vprot
  mal$nombre[mal$codigo == "29"] <- "Otra"
  expect_error(leer_ine_padron_provincias(rutas, mal), "Málaga")
})

# Tablas ya codificadas inventadas (lo que devuelve leer_mivau_vivienda_protegida()).
vprot_prueba <- function() {
  t <- function(geo, nivel, anio, valor) tibble::tibble(nivel = nivel, geo_id = geo, anio = anio, valor = valor)
  terr <- tibble::tibble(geo = c("00", "01", "04", "29", "13", "28", "16", "48"),
                         nivel = c("nacional", "ccaa", "provincia", "provincia", "ccaa", "provincia", "ccaa", "provincia"))
  tabla <- function(v2015, v2025) {
    dplyr::bind_rows(lapply(seq_len(nrow(terr)), function(i) t(terr$geo[i], terr$nivel[i], c(2015L, 2025L), c(v2015[i], v2025[i]))))
  }
  #                    00   01  04  29  13  28  16  48
  definitivas <- tabla(c(60, 40, 15, 25, 20, 20, 0, 0), c(66, 44, NA, NA, 20, 20, 2, 2))
  cod <- list(provisionales = tabla(c(70, 50, 20, 30, 20, 20, 0, 0), c(80, 50, NA, NA, 30, 30, 0, 0)),
              definitivas = definitivas,
              provisionales_mes = tabla(c(70, 50, 20, 30, 20, 20, 0, 0), c(80, 50, 0, 0, 30, 30, 0, 0)),
              definitivas_mes = definitivas,
              alquiler_provisionales = tabla(c(10, 5, 2, 3, 5, 5, 0, 0), c(6, 0, 0, 0, 6, 6, 0, 0)),
              alquiler_definitivas = tabla(c(8, 4, 1, 3, 4, 4, 0, 0), c(4, 0, 0, 0, 4, 4, 0, 0)),
              rehabilitacion = tabla(c(30, 20, 10, 10, 10, 10, 0, 0), c(90, 40, 20, 20, 30, 30, 20, 20)),
              libres_terminadas = tabla(c(540, 360, 135, 225, 180, 180, 0, 0), c(594, 396, 100, 296, 180, 180, 18, 18)))
  casados <- tibble::tibble(nivel = "territorio", provincia = "", nombre_mivau = "x", codigo = "01", nivel_ine = "ccaa", origen = "auto")
  list(casados = casados, codificadas = cod)
}
padron_vprot <- function() {
  geo <- c("00", "01", "04", "29", "13", "28", "16", "48")
  nivel <- c("nacional", "ccaa", "provincia", "provincia", "ccaa", "provincia", "ccaa", "provincia")
  tibble::tibble(nivel = rep(nivel, 2), geo_id = rep(geo, 2), anio = rep(c(2015L, 2025L), each = 8),
                 poblacion = rep(c(300000, 199000, 79000, 120000, 100000, 100000, 1000, 1000), 2))
}

test_that("cifras y armonizado: tasas por 10.000 habitantes, peso en las terminadas, «ND» y rehabilitación no recogida", {
  vp <- vprot_prueba()
  c0 <- vprot_cifras(vp$codificadas, padron_vprot())
  expect_equal(c0$tasa_definitivas[c0$nivel == "nacional" & c0$anio == 2015], 2)            # 60 / 300.000 × 10.000
  expect_equal(c0$peso_terminadas[c0$nivel == "nacional" & c0$anio == 2015], 10)            # 60 / (60 + 540)
  # Almería y Málaga «ND» en 2025: sin alquiler aunque la tabla mensual traiga ceros
  expect_true(is.na(c0$alquiler_definitivas[c0$geo_id == "04" & c0$anio == 2025]))
  expect_equal(c0$alquiler_definitivas[c0$geo_id == "28" & c0$anio == 2025], 4)
  # País Vasco: rehabilitación 0 en 2015 (no recogida), sin cifra en la comunidad y en su provincia
  expect_true(is.na(c0$rehabilitacion[c0$geo_id == "16" & c0$anio == 2015]))
  expect_true(is.na(c0$rehabilitacion[c0$geo_id == "48" & c0$anio == 2015]))
  expect_equal(c0$rehabilitacion[c0$geo_id == "48" & c0$anio == 2025], 20)
  l <- armonizar_vivienda_protegida(c0, version = "v")
  expect_equal(names(l), COLUMNAS_TABLA_LARGA)
  expect_setequal(unique(l$indicador), unname(VPROT_INDICADORES))
  expect_true(2015L %in% l$anio[l$indicador == "calificaciones_protegidas_alquiler"])      # desde 2014
  expect_equal(l$fuente[l$indicador == "calificaciones_protegidas" & l$corte == "total"][1], "calculo_propio")
  expect_true(all(l$fuente[l$corte == "vivienda_protegida"] == "mivau_vivienda_protegida"))
  expect_setequal(unique(l$grupo[l$indicador == "calificaciones_protegidas" & l$corte == "vivienda_protegida"]),
                  c("definitivas", "provisionales"))
  expect_equal(l$estado[l$indicador == "calificaciones_protegidas" & l$geo_id == "04" & l$anio == 2025 & l$corte == "total"], "ausente")
  # sin padrón de un año, sin tasa (el peso en las terminadas no lo necesita)
  c1 <- vprot_cifras(vp$codificadas, dplyr::filter(padron_vprot(), anio == 2025L))
  l1 <- armonizar_vivienda_protegida(c1, version = "v")
  expect_false(2015L %in% l1$anio[l1$indicador == "calificaciones_protegidas"])
  expect_true(2015L %in% l1$anio[l1$indicador == "protegidas_terminadas"])
  ind <- leer_inventario_vprot("indicadores.csv")
  expect_silent(validar_tabla_larga(l, ind, leer_inventario_vprot("fuentes.csv"), leer_inventario_vprot("vocabulario.csv")))
})

test_that("compuerta: meses, sumas, referencias, padrón, «ND», cobertura y rangos", {
  vp <- vprot_prueba()
  terr <- territorios_vprot
  pad <- padron_vprot()
  c0 <- vprot_cifras(vp$codificadas, pad)
  l <- armonizar_vivienda_protegida(c0, version = "v")
  refs <- tibble::tribble(~id, ~nivel, ~geo_id, ~anio, ~cifra, ~referencia, ~detalle,
                          "vprot_referencias", "nacional", "00", 2015L, "definitivas", 60, "España 2015")
  bruto <- dplyr::filter(pad, nivel %in% c("nacional", "provincia"))
  r <- comprobar_vivienda_protegida(vp, c0, bruto, l, terr, refs)
  expect_true(all(c("vprot_nombres", "vprot_meses", "vprot_suma", "vprot_referencias", "vprot_padron", "vprot_nd",
                    "vprot_cobertura", "vprot_rango") %in% r$id))
  expect_true(all(r$calculado[r$id %in% c("vprot_meses", "vprot_suma", "vprot_referencias")] ==
                    r$referencia[r$id %in% c("vprot_meses", "vprot_suma", "vprot_referencias")]))
  expect_equal(r$calculado[r$id == "vprot_padron"], c(0, 0))
  expect_gt(r$calculado[r$id == "vprot_nd"], 0)                                   # Almería, Málaga y el País Vasco
  expect_true(all(r$calculado[r$id == "vprot_cobertura"] > 0))                    # 3 comunidades de 19, 4 provincias de 52
  # una provincia que no suma con su comunidad, un mes que no suma el año y una tasa fuera de rango
  vp2 <- vp
  vp2$codificadas$definitivas$valor[vp2$codificadas$definitivas$geo_id == "29" & vp2$codificadas$definitivas$anio == 2015] <- 26
  c2 <- vprot_cifras(vp2$codificadas, pad)
  c2$tasa_rehabilitacion[1] <- 300
  r2 <- comprobar_vivienda_protegida(vp2, c2, bruto, armonizar_vivienda_protegida(c2, version = "v"), terr, refs)
  expect_equal(r2$calculado[r2$id == "vprot_meses" & r2$anio == 2015], 1)
  expect_equal(r2$calculado[r2$id == "vprot_suma" & grepl("(definitivas)", r2$detalle, fixed = TRUE)], 2)   # Andalucía y España
  expect_equal(r2$calculado[r2$id == "vprot_suma" & grepl("libres_terminadas", r2$detalle)], 0)
  expect_true(any(r2$id == "vprot_rango" & r2$calculado == 1))
})

test_that("web: mapas del menú «proteccion» por provincia, con sus números al lado y sin decimales en ellos", {
  l <- armonizar_vivienda_protegida(vprot_cifras(vprot_prueba()$codificadas, padron_vprot()), version = "v")
  ind <- leer_inventario_vprot("indicadores.csv")
  s <- series_web(l, ind)
  expect_true(all(c("calificaciones_protegidas", "calificaciones_protegidas_definitivas",
                    "protegidas_terminadas_terminadas", "rehabilitacion_protegida_aprobaciones") %in% s$clave))
  cat <- catalogo_web(s)
  m <- mapas_web(cat, ind, leer_inventario_vprot("vocabulario.csv"))
  expect_equal(m$calificaciones_protegidas$nivel_minimo, "provincia")
  expect_equal(m$calificaciones_protegidas$menu, "proteccion")
  expect_equal(m$calificaciones_protegidas$decimales, 1L)                        # por 10.000 habitantes
  expect_equal(m$protegidas_terminadas$decimales, 1L)                            # %
  expect_equal(m$calificaciones_protegidas_alquiler$al_lado,
               list(definitivas = "calificaciones_protegidas_alquiler_definitivas",
                    provisionales = "calificaciones_protegidas_alquiler_provisionales"))
  expect_equal(m$rehabilitacion_protegida$al_lado, list(aprobaciones = "rehabilitacion_protegida_aprobaciones"))
  man <- indicadores_manifiesto_web(cat, ind)
  expect_equal(man$calificaciones_protegidas_definitivas$decimales, 0L)
  expect_equal(man$protegidas_terminadas_terminadas$decimales, 0L)
  expect_equal(decimales_web("viviendas por 10.000 habitantes"), 1L)
})

test_that("inventario: del 50 al 53, las dos fuentes, el corte vivienda_protegida, el menú, los cortes y el calendario", {
  ind <- leer_inventario_vprot("indicadores.csv")
  cod <- unname(VPROT_INDICADORES)
  expect_equal(ind$id[match(cod, ind$codigo)], c("50", "51", "52", "53"))
  expect_true(all(ind$menu[match(cod, ind$codigo)] == "proteccion"))
  expect_equal(ind$fuentes[match(cod, ind$codigo)],
               c("mivau_vivienda_protegida;ine_padron", "mivau_vivienda_protegida;ine_padron", "mivau_vivienda_protegida",
                 "mivau_vivienda_protegida;ine_padron"))
  fu <- leer_inventario_vprot("fuentes.csv")
  expect_equal(fu$indicadores[fu$id == "mivau_vivienda_protegida"], "50;51;52;53")
  expect_match(fu$indicadores[fu$id == "ine_padron"], "^50;51;53")
  voc <- leer_inventario_vprot("vocabulario.csv")
  expect_true("vivienda_protegida" %in% voc$clave[voc$grupo == "corte"])
  expect_true("proteccion" %in% voc$clave[voc$grupo == "menu"])
  expect_true(all(c("definitivas", "provisionales", "terminadas", "aprobaciones") %in% voc$clave[voc$grupo == "vivienda_protegida"]))
  cn <- leer_inventario_vprot("cortes_web_niveles.csv")
  for (k in cod) expect_equal(cn$juego[cn$indicador == k], "provincia_ccaa")
  expect_true(all(startsWith(cn$metodo[cn$indicador %in% cod], "anclado")))     # la leyenda dice el año de anclaje
  cal <- leer_inventario_vprot("calendario_fuentes.csv")
  expect_equal(cal$objetivos[cal$id == "mivau_vivienda_protegida"], "fichero_mivau_vivienda_protegida")
  expect_equal(cal$objetivos[cal$id == "ine_padron"], "fichero_ine_padron")
  expect_equal(unname(FICHEROS_MIVAU_VPROT[c("definitivas", "alquiler_definitivas", "rehabilitacion", "libres_terminadas")]),
               c("31306000", "31206520", "31606000", "32201000"))
})
