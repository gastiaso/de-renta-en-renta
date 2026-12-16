# Indicador 44 (decisiones del autor, 15-dic-2026): alquiler mensual medio de los contratos nuevos
# según los registros de fianzas de Cataluña (Incasòl), la Comunitat Valenciana (GVA) y el País Vasco
# (EMAL); Illes Balears (IBAVI), solo en la compuerta. R/fuente_incasol_fianzas.R,
# R/fuente_gva_fianzas.R, R/fuente_gv_emal.R, R/fuente_ibavi_fianzas.R y R/derivados_fianzas.R, con
# datos inventados. Ejecutar desde la raíz del proyecto: testthat::test_dir("pruebas/testthat")

leer_inventario_fianzas <- function(f) {
  readr::read_csv(file.path("..", "..", "inventario", f), show_col_types = FALSE, col_types = readr::cols(.default = "c"))
}
territorios_fianzas <- tibble::tibble(
  nivel = c("ccaa", "ccaa", "ccaa", "provincia", "provincia", "provincia", "municipio", "municipio", "municipio", "municipio"),
  codigo = c("09", "10", "16", "08", "03", "48", "08019", "03014", "12040", "48020"))

test_that("Incasòl: solo el año natural, provincias con dos cifras y Cataluña como 09; se para con filas repetidas", {
  dir <- tempfile(); dir.create(dir)
  cab <- "ambit_territorial,codi_territorial,nom_territori,any,periode,habitatges,renda,tram_preus"
  writeLines(c(cab, "Municipi,08019,Barcelona,2025,gener-desembre,30789,1134.61,x",
               "Municipi,08019,Barcelona,2025,gener-març,7000,1100,x",
               "Municipi,08900,Poble,2025,gener-desembre,3,,x"), file.path(dir, "qww9-bvhh.csv"))
  writeLines(c(cab, "Província,8,Barcelona,2025,gener-desembre,79069,952.48,x",
               "Catalunya,99,Catalunya,2025,gener-desembre,108057,860.67,x",
               "Comarca,13,Barcelonès,2025,gener-desembre,1,1,x"), file.path(dir, "hepw-33ik.csv"))
  x <- incasol_fianzas_leer(file.path(dir, c("qww9-bvhh.csv", "hepw-33ik.csv")))
  expect_equal(nrow(x), 4L)
  expect_setequal(paste(x$nivel, x$geo_id), c("municipio 08019", "municipio 08900", "provincia 08", "ccaa 09"))
  expect_equal(x$renta[x$geo_id == "09"], 860.67)
  expect_true(is.na(x$renta[x$geo_id == "08900"]))   # menos de 6 contratos: la fuente no da la renta
  writeLines(c(cab, "Municipi,08019,Barcelona,2025,gener-desembre,1,1,x", "Municipi,08019,Barcelona,2025,gener-desembre,2,2,x"),
             file.path(dir, "qww9-bvhh.csv"))
  expect_error(incasol_fianzas_leer(file.path(dir, c("qww9-bvhh.csv", "hepw-33ik.csv"))), "repetidas")
})

test_that("GVA: media del importe por municipio, provincia y comunidad, sin cifra con menos de 6 fianzas", {
  f <- tempfile(fileext = ".csv")
  cab <- "anyo_datos;cod_provincia;provincia;cod_municipio;municipio;cp;importe_fianza;devuelta"
  alicante <- sprintf('"2025";"03";"ALICANTE";"014";"ALICANTE";"03001";"%s";"NO"', c(600, 700, 800, 900, 1000, 1100, ""))
  castellon <- sprintf('"2025";"12";"CASTELLON";"040";"CASTELLON";"12001";"%s";"SI"', c(500, 700))
  writeLines(c(cab, alicante, castellon), f)
  m <- gva_fianzas_leer(f)
  expect_equal(nrow(m), 9L)
  a <- gva_fianzas_agregar(m)
  v <- function(nivel, geo, col) a[[col]][a$nivel == nivel & a$geo_id == geo]
  expect_equal(v("municipio", "03014", "fianzas"), 6L)          # la fianza sin importe no cuenta
  expect_equal(v("municipio", "03014", "media"), 850)
  expect_equal(v("municipio", "12040", "estado"), "secreto")
  expect_true(is.na(v("municipio", "12040", "media")))
  expect_equal(v("provincia", "12", "estado"), "secreto")
  expect_equal(v("ccaa", "10", "media"), 787.5)                 # (6 x 850 + 500 + 700) / 8
  expect_equal(v("ccaa", "10", "fianzas"), 8L)
  writeLines(c(cab, '"2025";"28";"MADRID";"079";"MADRID";"28001";"900";"NO"'), f)
  expect_error(gva_fianzas_leer(f), "inesperados")
})

test_that("EMAL: municipios por su código, Euskadi y territorios históricos; Galdakao con Usansolo y, sin ella, estimado", {
  hoja <- function(filas) {
    m <- rbind(c("Título", NA, NA, NA, NA), c(NA, NA, "2024", "2025", "Alquileres vigentes a fecha"), filas)
    tibble::as_tibble(m, .name_repair = "minimal")
  }
  mun_c <- hoja(rbind(c("48020", "Bilbao", "3275", "3122", "9999"), c("48036", "Galdakao(1)", "158", "127", "1"),
                      c("48036", "Galdakao (2)", "190", NA, "1"), c("20069", "Hondarribia", "20", "-", "5")))
  mun_r <- hoja(rbind(c("48020", "Bilbao", "911.3", "970.12", "1"), c("48036", "Galdakao(1)", "758.1", "841.94", "1"),
                      c("48036", "Galdakao (2)", "760", NA, "1"), c("20069", "Hondarribia", "700", "-", "1")))
  gen_c <- hoja(rbind(c("Euskadi", NA, "18326", "16301", "1"), c("Territorio Histórico", "Bizkaia", "8865", "7826", "1")))
  gen_r <- hoja(rbind(c("Euskadi", NA, "818.94", "868.54", "1"), c("Territorio Histórico", "Bizkaia", "814.42", "873.84", "1")))
  x <- emal_armar(municipios = list(contratos = mun_c, renta = mun_r), general = list(contratos = gen_c, renta = gen_r))
  v <- function(geo, anio, col) x[[col]][x$geo_id == geo & x$anio == anio]
  expect_equal(v("16", 2025, "renta"), 868.54)
  expect_equal(x$nivel[x$geo_id == "48"][1], "provincia")
  expect_equal(v("48020", 2025, "contratos"), 3122)
  expect_equal(v("48036", 2024, "renta"), 760)                 # con Usansolo: el término de 2021
  expect_equal(v("48036", 2024, "estado"), "dato")
  expect_equal(v("48036", 2025, "renta"), 841.94)              # sin Usansolo, el único que hay
  expect_equal(v("48036", 2025, "estado"), "estimado")
  expect_equal(v("20069", 2025, "estado"), "secreto")
  expect_equal(v("20069", 2025, "contratos"), NA_real_)
  expect_false(any(x$anio > 2025))                              # las columnas de vigentes no entran
})

test_that("IBAVI: la fila de Illes Balears de las dos hojas", {
  precios <- tibble::as_tibble(rbind(c(NA, "UBICACIÓN", "MEDIA 2024", "MEDIA 2025"), c(NA, "MALLORCA", "1040", "1403"),
                                     c(NA, "ILLES BALEARS", "1046.42107472712", "1390.3767637626936")), .name_repair = "minimal")
  fianzas <- tibble::as_tibble(rbind(c(NA, NA, "2024", "2025"), c(NA, "MALLORCA", "3587", "3433"),
                                     c(NA, "TOTAL ILLES BALEARS", "4764", "4510")), .name_repair = "minimal")
  x <- ibavi_fianzas_armar(precios, fianzas)
  expect_equal(x$geo_id, c("04", "04"))
  expect_equal(x$renta, c(1046.42, 1390.38))
  expect_equal(x$contratos, c(4764, 4510))
})

# Las tres fuentes, inventadas y ya leídas
fianzas_prueba <- function() {
  inc <- tibble::tibble(nivel = c("municipio", "municipio", "provincia", "ccaa"), geo_id = c("08019", "08900", "08", "09"),
                        anio = 2025L, contratos = c(30789, 3, 79069, 108057), renta = c(1134.61, NA, 952.48, 860.67))
  gva <- tibble::tibble(nivel = c("municipio", "municipio", "ccaa"), geo_id = c("03014", "12040", "10"), anio = 2025L,
                        fianzas = c(2087L, 2L, 35149L), media = c(885.84, NA, 872.79), mediana = c(805, NA, 790),
                        estado = c("dato", "secreto", "dato"))
  emal <- tibble::tibble(nivel = c("municipio", "ccaa"), geo_id = c("48020", "16"), anio = 2025L, contratos = c(3122, 16301),
                         renta = c(970.12, 868.54), estado = "dato")
  list(inc = inc, gva = gva, emal = emal, unidas = fianzas_unir(inc, gva, emal))
}

test_that("en la tabla larga: la renta media con su fuente y, donde se publica, el número de contratos", {
  p <- fianzas_prueba()
  l <- armonizar_fianzas(p$unidas, territorios_fianzas, version = "v")
  expect_named(l, COLUMNAS_TABLA_LARGA)
  expect_equal(unique(l$indicador), "alquiler_mes_nuevos")
  expect_false("08900" %in% l$geo_id[l$corte == "total" & !is.na(l$valor)])   # fuera del seccionado de prueba
  v <- function(geo, corte) l$valor[l$geo_id == geo & l$corte == corte]
  expect_equal(v("08019", "total"), 1134.61)
  expect_equal(v("08019", "fianzas"), 30789)
  expect_equal(v("03014", "total"), 885.84)
  expect_length(v("03014", "fianzas"), 0L)                       # la CV no publica el número
  expect_equal(l$estado[l$geo_id == "12040"], "secreto")
  expect_equal(l$fuente[l$geo_id == "48020" & l$corte == "total"], "gv_emal")
  expect_no_error(validar_tabla_larga(l, leer_inventario_fianzas("indicadores.csv"), leer_inventario_fianzas("fuentes.csv"),
                                      leer_inventario_fianzas("vocabulario.csv")))
})

test_that("compuerta: referencias, umbral, estado, territorios, suma, contraste con el SERPAVI y rango", {
  p <- fianzas_prueba()
  l <- armonizar_fianzas(p$unidas, territorios_fianzas, version = "v")
  ibavi <- tibble::tibble(nivel = "ccaa", geo_id = "04", anio = 2025L, contratos = 4510, renta = 1390.38)
  serpavi <- tibble::tibble(indicador = "alquiler_mes", nivel = "ccaa", geo_id = c("09", "10", "16", "04"), anio = 2025L,
                            corte = "tipologia", grupo = "VC", valor = c(700, 520, 730, 750))
  ref <- dplyr::filter(FIANZAS_REFERENCIAS, (fuente == "incasol_fianzas" & geo_id == "09") | fuente == "gva_fianzas")
  r <- comprobar_fianzas(p$unidas, l, p$inc, p$gva, ibavi, serpavi, territorios_fianzas, referencias = ref)
  expect_equal(r$calculado[r$id == "fianzas_incasol"], r$referencia[r$id == "fianzas_incasol"])
  expect_equal(r$calculado[r$id == "fianzas_gva"], 885.84)
  expect_equal(r$calculado[r$id == "fianzas_umbral"], c(0, 0))
  expect_equal(r$calculado[r$id == "fianzas_estado"], 0)
  expect_equal(r$calculado[r$id == "fianzas_territorios"], 1)   # 08900 no está en el seccionado de prueba
  expect_equal(r$calculado[r$id == "fianzas_suma"], 100 * ((30789 + 3) / 108057 - 1))
  s <- r[r$id == "fianzas_serpavi", ]
  expect_equal(nrow(s), 4L)
  expect_equal(s$calculado[grepl(" 04:", s$detalle)], 1390.38 / 750)
  expect_equal(r$calculado[r$id == "fianzas_rango"], 0)
  refs <- readr::read_csv(file.path("..", "..", "inventario", "referencias_validacion.csv"), show_col_types = FALSE,
                          col_types = readr::cols(.default = "c"))
  expect_silent(validar_referencias(r[r$id %in% c("fianzas_incasol", "fianzas_gva", "fianzas_umbral", "fianzas_estado"), ], refs))
  # una cifra de la CV con menos de 6 fianzas no pasa
  p$gva$media[2] <- 500
  r2 <- comprobar_fianzas(p$unidas, l, p$inc, p$gva, ibavi, serpavi, territorios_fianzas, referencias = ref[0, ])
  expect_equal(r2$calculado[r2$id == "fianzas_umbral"][1], 1)
})

test_that("web: mapa de Alquiler de la familia «entrar», sin sección, en euros enteros y con los contratos al lado", {
  larga <- tibble::tibble(geo_id = "08019", nivel = "municipio", anio = 2025L, indicador = "alquiler_mes_nuevos",
                          corte = c("total", "fianzas"), grupo = c("total", "contratos"), valor = c(1134.61, 30789),
                          estado = "dato", fuente = "incasol_fianzas", geo_ref = "2021", version = "v")
  ind <- leer_inventario_fianzas("indicadores.csv")
  s <- series_web(larga, ind)
  expect_setequal(s$clave, c("alquiler_mes_nuevos", "alquiler_mes_nuevos_contratos"))
  m <- mapas_web(catalogo_web(s), ind, leer_inventario_fianzas("vocabulario.csv"))
  def <- m$alquiler_mes_nuevos
  expect_equal(def$nivel_minimo, "municipio")
  expect_equal(def$menu, "alquiler")
  expect_equal(def$familia, "entrar")
  expect_equal(def$decimales, 0L)
  expect_equal(def$al_lado, list(fianzas = "alquiler_mes_nuevos_contratos"))
  expect_null(m$alquiler_mes_nuevos_contratos)
})

test_that("portada: la carta de los contratos nuevos, con las tres comunidades del último año que tienen las tres", {
  larga <- tibble::tibble(geo_id = c("09", "10", "16", "09", "16"), nivel = "ccaa", anio = c(2025L, 2025L, 2025L, 2026L, 2026L),
                          indicador = "alquiler_mes_nuevos", corte = "total", grupo = "total",
                          valor = c(860.67, 872.79, 868.54, 900, 910))
  c <- cifras_nuevos_portada(larga)
  expect_equal(c$anio, 2025L)
  expect_equal(c(c$cataluna, c$valenciana, c$euskadi), c(861, 873, 869))
  expect_equal(c$mapa, "alquiler_mes_nuevos")
  expect_equal(c$familia, "entrar")
  expect_null(cifras_nuevos_portada(larga[larga$geo_id != "10", ]))
})

test_that("inventario: el 44, sus fuentes, el corte fianzas, los dos juegos de cortes y las compuertas", {
  ind <- leer_inventario_fianzas("indicadores.csv")
  f <- ind[ind$codigo == "alquiler_mes_nuevos", ]
  expect_equal(f$id, "44")
  expect_equal(f$familia_alquiler, "entrar")
  expect_equal(f$menu, "alquiler")
  expect_false(any(grepl("gv_emal", ind$fuentes[ind$codigo %in% c("alquiler_mes", "alquiler_m2")])))
  fu <- leer_inventario_fianzas("fuentes.csv")
  expect_true(all(c("incasol_fianzas", "gva_fianzas", "gv_emal", "ibavi_fianzas") %in% fu$id))
  expect_equal(fu$indicadores[fu$id == "gv_emal"], "44")
  voc <- leer_inventario_fianzas("vocabulario.csv")
  expect_true("fianzas" %in% voc$clave[voc$grupo == "corte"])
  expect_equal(voc$clave[voc$grupo == "fianzas"], "contratos")
  cn <- leer_inventario_fianzas("cortes_web_niveles.csv")
  expect_setequal(cn$juego[cn$indicador == "alquiler_mes_nuevos"], c("municipio", "provincia_ccaa"))
  refs <- leer_inventario_fianzas("referencias_validacion.csv")
  ids <- c("fianzas_incasol", "fianzas_gva", "fianzas_emal", "fianzas_ibavi", "fianzas_umbral", "fianzas_estado",
           "fianzas_territorios", "fianzas_suma", "fianzas_serpavi", "fianzas_rango")
  expect_true(all(ids %in% refs$id))
  expect_true(all(unique(FIANZAS_REFERENCIAS$id) %in% refs$id))
})
