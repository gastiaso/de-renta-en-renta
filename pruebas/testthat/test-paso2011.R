# Tabla de paso desde el seccionado del Censo 2011 (tarea 47; R/paso2011.R). Datos inventados.

censo2011_zip <- function() {
  dir <- tempfile("censo2011_")
  dir.create(dir)
  writeLines(c(
    "ccaa,cpro,cmun,dist,secc,t1_1,t16_1,t17_1,t18_4,t21_1",
    "13,28,001,01,001,100,60,40,10,40",
    "13,28,001,01,002,200,90,80,,80"
  ), file.path(dir, "C2011_ccaa13_Indicadores.csv"))
  writeLines(c(
    "ccaa,cpro,cmun,dist,secc,t1_1,t16_1,t17_1,t18_4,t21_1",
    "01,04,013,01,001,50,30,20,5,20"
  ), file.path(dir, "C2011_ccaa01_Indicadores.csv"))
  zip <- tempfile(fileext = ".zip")
  zip::zipr(zip, list.files(dir, full.names = TRUE))
  zip
}

test_that("los indicadores del Censo 2011 se leen de todos los CSV del zip, con el secreto en NA", {
  c11 <- paso2011_leer_censo2011(censo2011_zip())
  expect_equal(c11$seccion, c("0401301001", "2800101001", "2800101002"))
  expect_equal(c11$alquiler, c(5, 10, NA))
  expect_equal(c11$viviendas, c(30, 60, 90))
  expect_equal(nrow(paso2011_leer_censo2011(censo2011_zip(), ambito = "28")), 2L)
})

ccaa_prueba <- tibble::tibble(codigo = c("01", "13", "18"), nombre_ine = c("Andalucía", "Madrid, Comunidad de", "Ceuta"))
territorios_prueba <- tibble::tibble(
  nivel = "provincia",
  codigo = c("04", "41", "03", "12", "28", "51"),
  nombre = c("Almería", "Sevilla", "Alicante", "Castellón/Castelló", "Madrid", "Ceuta"),
  superior = c("01", "01", "10", "10", "13", "18"))

test_that("las etiquetas del Censo 2011 casan con los códigos y las comunidades de una provincia dan también la provincia", {
  d <- tibble::tibble(comunidad = c(NA, "ANDALUCÍA", "ANDALUCÍA", "MADRID, COMUNIDAD DE", "Ceuta"),
                      provincia = c(NA, NA, "Almería", NA, NA), valor = 1:5)
  t <- paso2011_codigos_territorios(d, ccaa_prueba, territorios_prueba)
  expect_equal(paste(t$nivel, t$codigo), c("nacional 00", "ccaa 01", "ccaa 13", "ccaa 18", "provincia 04",
                                           "provincia 28", "provincia 51"))
  expect_equal(t$valor[t$codigo %in% c("13", "28")], c(4L, 4L))
  # Los bilingües casan por la primera parte
  expect_equal(paso2011_clave_nombre(c("Alicante/Alacant", "Valencia/Valéncia")), c("ALICANTE", "VALENCIA"))
  expect_error(paso2011_codigos_territorios(tibble::tibble(comunidad = "ATLANTIDA", provincia = NA),
                                            ccaa_prueba, territorios_prueba), "sin c")
})

test_that("los municipios descasados son los que no tienen los mismos códigos en el mapa y en el callejero", {
  expect_equal(paso2011_municipios_descasados(c("2800101001", "2800101002", "0401301001"),
                                              c("2800101001", "2800101003", "0401301001")), "28001")
})

# Dos secciones de 2011 (A, B) y tres de 2021 (X, Y, Z): A cae entera en X; B se reparte entre Y y Z.
paso_prueba <- tibble::tibble(origen = c("2800101001", "2800101002", "2800101002"),
                              destino = c("2800101001", "2800101002", "2800101003"),
                              portales = c(10, 30, 10), metodo = "callejero", fraccion = c(1, 0.75, 0.25))
secciones_2021_prueba <- c("2800101001", "2800101002", "2800101003", "2800101004")

test_that("la tabla combinada quita los orígenes que no están en el Censo y deja decidir al Catastro en los descasados", {
  a <- bind_rows(paso_prueba, tibble::tibble(origen = "2800101009", destino = "2800101004", portales = 5,
                                             metodo = "callejero", fraccion = 1))
  b <- tibble::tibble(origen = c("2800101002", "2800101002"), destino = c("2800101002", "2800101003"),
                      portales = c(50, 50), fraccion = c(0.5, 0.5), metodo = "catastro")
  datos <- c("2800101001", "2800101002")
  t <- paso2011_combinar(b, a, datos, secciones_2021_prueba)
  expect_false("2800101009" %in% t$origen)
  expect_equal(t$fraccion[t$origen == "2800101002"], c(0.5, 0.5))     # la sección repartida: Catastro
  # Un origen que cae entero sale del callejero salvo en un municipio descasado con Catastro
  a2 <- mutate(a, destino = if_else(origen == "2800101002", "2800101002", destino), fraccion = 1) |>
    distinct(origen, destino, .keep_all = TRUE)
  b2 <- tibble::tibble(origen = "2800101002", destino = "2800101002", portales = 100, fraccion = 1, metodo = "catastro")
  sin_forzar <- paso2011_combinar(b2, a2, datos, secciones_2021_prueba)
  expect_equal(unique(sin_forzar$metodo[sin_forzar$origen == "2800101002"]), "callejero")
  forzada <- paso2011_combinar(b2, a2, datos, secciones_2021_prueba, descasados = "28001")
  expect_equal(unique(forzada$metodo[forzada$origen == "2800101002"]), "catastro")
  expect_equal(paso2011_sin_paso(c(datos, "2800101077"), t), "2800101077")
})

test_that("la vía (b) desde 2011 filtra por año de construcción y no cruza municipios", {
  agregado <- tibble::tibble(
    origen = c("2800101002", "2800101002", "2800101002", "2800101002"),
    destino = c("2800101002", "2800101003", "2800101004", "2800201001"),
    anio_construccion = c(1990L, NA, 2015L, 1980L), edificios = 1L, viviendas = c(30, 10, 60, 5))
  t11 <- paso2011_tabla_catastro(agregado, 2011L)
  expect_equal(t11$destino, c("2800101002", "2800101003"))           # sin 2015 ni el otro municipio
  expect_equal(t11$fraccion, c(0.75, 0.25))
  t20 <- paso2011_tabla_catastro(agregado, 2020L)
  expect_equal(t20$portales, c(30, 10, 60))
  # 2800101004 no recibe nada en 2011 y sus edificios son de 2015: posterior
  expect_equal(paso2011_posteriores(t11, agregado, secciones_2021_prueba, 2011L), "2800101004")
  expect_equal(paso2011_posteriores(t20, agregado, secciones_2021_prueba, 2020L), character(0))
})

test_that("el indicador 18 de 2011 se rehace en 2021 con su estado", {
  censo <- tibble::tibble(seccion = c("2800101001", "2800101002"), poblacion = c(100, 200),
                          viviendas = c(60, 90), principales = c(40, 80), alquiler = c(10, 20))
  r <- paso2011_reproyectar_censo(censo, paso_prueba, secciones_2021_prueba)
  expect_equal(r$estado, c("dato", "estimado", "estimado", "ausente"))
  expect_equal(r$valor[1:3], c(25, 25, 25))
  expect_equal(r$principales[2:3], c(60, 20))
  # Un origen en secreto deja en secreto sus destinos
  censo$alquiler[2] <- NA
  r2 <- paso2011_reproyectar_censo(censo, paso_prueba, secciones_2021_prueba)
  expect_equal(r2$estado, c("dato", "secreto", "secreto", "ausente"))
  expect_true(all(is.na(r2$valor[2:4])))
})

test_that("el 18 de 2011 por municipio suma los recuentos llevados a 2021, con su estado y su compuerta (29-nov-2026)", {
  # 28001 no cambia (una sección se reparte dentro del municipio); 28002 pierde parte de una sección
  # con 28901, segregado después de 2011; 28003 tiene una sección en secreto; 28004 no recibe nada
  censo <- tibble::tibble(seccion = c("2800101001", "2800101002", "2800201001", "2800201002", "2800301001", "2800301002"),
                          poblacion = 100, viviendas = 100, principales = c(40, 80, 100, 50, 30, 20),
                          alquiler = c(10, 20, 40, 5, NA, 2))
  paso <- tibble::tibble(
    origen = c("2800101001", "2800101002", "2800101002", "2800201001", "2800201001", "2800201002", "2800301001", "2800301002"),
    destino = c("2800101001", "2800101002", "2800101003", "2800201001", "2890101001", "2800201002", "2800301001", "2800301002"),
    portales = 10, metodo = "callejero", fraccion = c(1, 0.75, 0.25, 0.6, 0.4, 1, 1, 1))
  grupos <- tibble::tibble(municipio = c("28002", "28901"), grupo = "28002")
  m <- paso2011_municipios_censo(censo, paso, c("28001", "28002", "28003", "28004", "28901"))
  de <- function(cod, col) m[[col]][m$municipio == cod]
  expect_equal(m$estado, c("dato", "estimado", "secreto", "ausente", "estimado"))
  expect_equal(de("28001", "valor"), 100 * 30 / 120)            # la suma de sus dos secciones, sin repartir
  expect_equal(c(de("28002", "principales"), de("28002", "alquiler")), c(110, 29))
  expect_equal(de("28901", "valor"), 100 * 16 / 40)
  expect_true(is.na(de("28003", "valor")))
  expect_equal(paso2011_comprobar_municipios(m, censo, paso, grupos)$calculado, c(0, 0, 0))
  # Una cifra que no es la suma de las secciones, o un estado que no es el suyo: la compuerta lo ve
  mal <- m
  mal$principales[mal$municipio == "28001"] <- 121
  expect_equal(paso2011_comprobar_municipios(mal, censo, paso, grupos)$calculado[1], 1)
  mal <- m
  mal$estado[mal$municipio == "28003"] <- "dato"
  expect_equal(paso2011_comprobar_municipios(mal, censo, paso, grupos)$calculado[1], 1)
  # Lo que sale del grupo
  mal <- m
  mal$alquiler[mal$municipio == "28901"] <- 20
  expect_gt(paso2011_comprobar_municipios(mal, censo, paso, grupos)$calculado[3], 0)
  # Un grupo sin ninguna sección con los dos recuentos (como Oza-Cesuras): los dos lados, 0
  sin_recuentos <- censo
  sin_recuentos$alquiler[substr(sin_recuentos$seccion, 1, 5) == "28002"] <- NA
  m_sin <- paso2011_municipios_censo(sin_recuentos, paso, c("28001", "28002", "28003", "28004", "28901"))
  expect_equal(paso2011_comprobar_municipios(m_sin, sin_recuentos, paso, grupos)$calculado, c(0, 0, 0))
  # A la tabla larga, con el nivel de municipio
  larga <- paso2011_armonizar(paso2011_reproyectar_censo(censo, paso, unique(paso$destino)),
                              tibble::tibble(periodo = character(), anio = integer(), mes = character(), seccion = character(),
                                             valor = numeric(), estado = character()),
                              tibble::tibble(nivel = "nacional", codigo = "00", ccaa = NA_character_,
                                             principales = 320, alquiler = 77),
                              tibble::tibble(nivel = character(), codigo = character(), anio = integer(),
                                             mes = character(), porcentaje = numeric()),
                              version_censo = "2015-05-05", version_vut = "2026-11-08", periodos = "AGO2020",
                              censo_municipios = m)
  mun <- larga[larga$nivel == "municipio", ]
  expect_equal(nrow(mun), 5L)
  expect_true(all(mun$anio == 2011L & mun$indicador == "hogares_alquiler" & mun$geo_ref == "2021" &
                    mun$fuente == "ine_censo2011"))
  expect_silent(validar_tabla_larga(larga))
})

test_that("tablas municipales del Censo 2011: la cifra publicada donde la hay; en el resto, la suma de las secciones (29-nov-2026)", {
  # Dos tablas inventadas con la forma de las del INE: la de los grandes, con el tamaño del municipio
  grandes <- tempfile(fileext = ".csv")
  writeLines(enc2utf8(c(
    "﻿Municipios de más de 100.000 habitantes o capitales de provincia;Régimen de tenencia;Tamaño de municipio;Total",
    "Total;Total (régimen de tenencia);Total (tamaño de municipio);1.000",
    "28001 Uno;Total (régimen de tenencia);Total (tamaño de municipio);121",
    "28001 Uno;Total (régimen de tenencia);Menos de 101 habitantes;..",
    "28001 Uno;Alquilada;Total (tamaño de municipio);31",
    "28001 Uno;Propia, por compra, totalmente pagada;Total (tamaño de municipio);90")), grandes, useBytes = TRUE)
  pequenos <- tempfile(fileext = ".csv")
  writeLines(enc2utf8(c(
    "﻿Municipios entre 1.000 y 10.000 habitantes;Régimen de tenencia;Total",
    "Total;Total (régimen de tenencia);2.000",
    "28003 Tres;Total (régimen de tenencia);52",
    "28003 Tres;Alquilada;.",
    "28002 Dos;Total (régimen de tenencia);150",
    "28002 Dos;Alquilada;45")), pequenos, useBytes = TRUE)
  tabla <- paso2011_leer_tenencia_municipios(c(grandes, pequenos))
  expect_equal(tabla$codigo, c("28001", "28003", "28002"))
  expect_equal(tabla$principales, c(121, 52, 150))
  expect_equal(tabla$alquiler, c(31, NA, 45))

  censo <- tibble::tibble(seccion = c("2800101001", "2800101002", "2800201001", "2800201002", "2800301001", "2800301002"),
                          poblacion = 100, viviendas = 100, principales = c(40, 80, 100, 50, 30, 20),
                          alquiler = c(10, 20, 40, 5, 4, 2))
  paso <- tibble::tibble(
    origen = c("2800101001", "2800101002", "2800201001", "2800201001", "2800201002", "2800301001", "2800301002"),
    destino = c("2800101001", "2800101002", "2800201001", "2890101001", "2800201002", "2800301001", "2800301002"),
    portales = 10, metodo = "callejero", fraccion = c(1, 1, 0.6, 0.4, 1, 1, 1))
  grupos <- tibble::tibble(municipio = c("28002", "28901"), grupo = "28002")
  secc <- paso2011_municipios_censo(censo, paso, c("28001", "28002", "28003", "28901"))
  final <- paso2011_municipios_tabla(secc, tabla, grupos)
  de <- function(cod, col) final[[col]][final$municipio == cod]
  # 28001: la de la tabla (31 de 121), no la suma de las secciones (30 de 120)
  expect_equal(de("28001", "origen"), "tabla")
  expect_equal(de("28001", "valor"), 100 * 31 / 121)
  expect_equal(de("28001", "estado"), "dato")
  # 28002 cambió de término: la suma llevada a 2021, aunque la tabla la traiga; 28003, «.» en la tabla: la suma
  expect_equal(de("28002", "origen"), "secciones")
  expect_equal(de("28002", "estado"), "estimado")
  expect_equal(de("28003", "origen"), "secciones")
  expect_equal(de("28003", "valor"), 100 * 6 / 50)
  expect_equal(de("28901", "origen"), "secciones")

  com <- function(t = tabla, f = final) {
    r <- paso2011_comprobar_municipios(secc, censo, paso, grupos, tabla = t, final = f)
    r$calculado[r$id == "paso2011_municipios_tabla"]
  }
  expect_equal(com(), c(0, 0, 0, 0))
  expect_equal(sum(paso2011_comprobar_municipios(secc, censo, paso, grupos, tabla, final)$calculado), 0)
  # Una cifra publicada fuera del redondeo de sus secciones (dos secciones: ±5), un municipio que no existe y uno
  # con el alquiler publicado que no lo lleva
  lejos <- dplyr::mutate(tabla, alquiler = dplyr::if_else(codigo == "28001", 36, alquiler))
  expect_equal(com(t = lejos, f = paso2011_municipios_tabla(secc, lejos, grupos)), c(0, 0, 1, 0))
  otro <- dplyr::bind_rows(tabla, tibble::tibble(codigo = "28099", principales = 10, alquiler = 1))
  expect_equal(com(t = otro), c(1, 0, 0, 0))
  expect_equal(com(f = secc |> dplyr::mutate(origen = "secciones")), c(0, 0, 0, 1))
})

test_that("las viviendas turísticas de 2020-2023 copian el porcentaje del INE en las 1:1 y lo rehacen en las demás", {
  censo <- tibble::tibble(seccion = c("2800101001", "2800101002"), poblacion = c(100, 200),
                          viviendas = c(60, 80), principales = c(40, 80), alquiler = c(10, 20))
  vut <- tibble::tibble(periodo = "AGO2020", anio = 2020L, mes = "M08", seccion = c("2800101001", "2800101002"),
                        viviendas = c(3, 8), porcentaje = c(5.01, 10))
  r <- paso2011_reproyectar_vut(vut, paso_prueba, censo, secciones_2021_prueba, periodos = "AGO2020")
  expect_equal(r$estado, c("dato", "estimado", "estimado", "ausente"))
  expect_equal(r$valor[1], 5.01)                                       # copiado del INE
  expect_equal(r$valor[2:3], c(100 * 6 / 60, 100 * 2 / 20))
  vut$porcentaje[2] <- NA
  r2 <- paso2011_reproyectar_vut(vut, paso_prueba, censo, secciones_2021_prueba, periodos = "AGO2020")
  expect_equal(r2$estado[2:3], c("secreto", "secreto"))
  larga <- paso2011_armonizar(paso2011_reproyectar_censo(censo, paso_prueba, secciones_2021_prueba), r,
                              tibble::tibble(nivel = "nacional", codigo = "00", ccaa = NA_character_,
                                             principales = 200, alquiler = 30),
                              tibble::tibble(nivel = character(), codigo = character(), anio = integer(),
                                             mes = character(), porcentaje = numeric()),
                              version_censo = "2015-05-05", version_vut = "2026-11-08", periodos = "AGO2020")
  expect_equal(sort(unique(larga$anio)), c(2011L, 2020L))
  expect_equal(larga$valor[larga$nivel == "nacional" & larga$indicador == "hogares_alquiler"], 15)
  expect_equal(unique(larga$fuente[larga$indicador == "hogares_alquiler"]), "ine_censo2011")
})
