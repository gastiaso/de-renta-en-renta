# CIS, la vivienda como problema (R/fuente_cis_barometros.R; F6): JSON-LD de la página de un
# barómetro, elección del documento, lectura de los resultados en HTML y del bloque de las
# tabulaciones, compuerta y JSON de la web. Ficheros inventados con la forma de los del CIS.

ld_inventado <- function(estudio = "3999", documentos = c("Cuestionario", "Resultados HTML", "Resultados PDF")) {
  dist <- paste(sprintf('{"contentUrl":"https://www.cis.es/documents/20117/1/%s_%d.x","@type":"DataDownload","name":"%s"}',
                        estudio, seq_along(documentos), documentos), collapse = ",")
  sprintf('{"@graph":[{"identifier":"%s","@type":"Report","license":"https://creativecommons.org/licenses/by/4.0/"},{"identifier":"%s","@type":"Dataset","datePublished":"2026-03-20T06:00:00Z","license":"https://creativecommons.org/licenses/by/4.0/","distribution":[%s]}],"@context":"https://schema.org"}',
          estudio, estudio, dist)
}

marginales_inventadas <- function(ruta, vivienda = c("5,1", "4,0", "2,9", "12,0"), personal = c("3,0", "-", "1,0", "4,0")) {
  fila <- function(etiqueta, v) paste0("<tr><td>", etiqueta, "</td>", paste0("<td>", v, "</td>", collapse = ""), "</tr>")
  tabla <- function(v) paste0(
    "<table><tbody><tr><td>&nbsp;</td><td>Primer problema</td><td>Segundo problema</td><td>Tercer problema</td><td>TOTAL</td></tr>",
    fila("El paro", c("20,0", "10,0", "5,0", "35,0")),
    fila("La vivienda", v),
    fila("La ocupación de viviendas", c("0,2", "0,1", "-", "0,3")),
    fila("(N)", rep("(2.471)", 4)), "</tbody></table>")
  writeLines(enc2utf8(c(
    "<html><head><meta charset=\"utf-8\"></head><body>",
    "<p><b>Pregunta 6</b><br>¿Cree Ud. que dentro de un año la situación será mejor?</p>",
    "<table><tr><td>Mejor</td><td>12,4</td></tr><tr><td>(N)</td><td>(2.471)</td></tr></table>",
    "<p><b>Pregunta 7</b><br>¿Cuál es, a su juicio, el principal problema que existe actualmente en\nEspaña? ¿Y el segundo? ¿Y el tercero?</p>",
    tabla(vivienda),
    "<p><b>Pregunta 8</b><br>¿Y cuál es el problema que a Ud., personalmente, le afecta más?</p>",
    tabla(personal),
    "</body></html>")), ruta, useBytes = TRUE)
  ruta
}

test_that("cis_json_ld y cis_documentos: documentos, estudio, fecha y licencia del barómetro", {
  html <- paste0("<html><script type=\"application/ld+json\">{\"@type\":\"WebPage\"}</script>\n",
                 "<script type=\"application/ld+json\">\n", ld_inventado(), "\n</script></html>")
  ld <- cis_json_ld(html)
  expect_match(ld, "Dataset")
  ruta <- file.path(tempfile("cis"), "2026-03.json"); dir.create(dirname(ruta))
  writeLines(ld, ruta)
  docs <- cis_documentos(ruta)
  expect_equal(nrow(docs), 3L)
  expect_equal(unique(docs$estudio), "3999")
  expect_equal(unique(docs$anio), 2026L); expect_equal(unique(docs$mes), 3L)
  expect_equal(unique(docs$publicado), "2026-03-20")
  expect_match(unique(docs$licencia), "by/4.0")
  expect_null(cis_json_ld("<html>sin datos</html>"))
})

test_that("cis_elegir_documento: tabulaciones XLSX antes que HTML; solo PDF, nada", {
  d <- function(nombres) tibble::tibble(documento = nombres, url = paste0("u_", seq_along(nombres)))
  expect_equal(cis_elegir_documento(d(c("Resultados PDF", "Tabulaciones XLSX", "Resultados HTML")))$formato, "xlsx")
  expect_equal(cis_elegir_documento(d(c("Resultados PDF", "Resultados HTML")))$formato, "html")
  expect_null(cis_elegir_documento(d(c("Resultados PDF", "Cuestionario"))))
})

test_that("cis_numero: coma decimal y miles con punto en el HTML, punto decimal en el XLSX, guion es cero", {
  expect_equal(cis_numero(c("3,4", "-", "(2.989)", "12,0"), "html"), c(3.4, 0, 2989, 12))
  expect_equal(cis_numero(c("18.972956", "4017.0", "-"), "xlsx"), c(18.972956, 4017, 0))
  expect_equal(cis_numero("(4.017)", "xlsx"), 4017)
})

test_that("cis_leer_html: «La vivienda» de las dos preguntas, sin confundirla con la ocupación de viviendas", {
  ruta <- marginales_inventadas(tempfile(fileext = ".html"))
  v <- cis_leer_html(ruta)
  expect_equal(v$pregunta, c("espana", "personal"))
  expect_equal(v$total, c(12.0, 4.0))
  expect_equal(v$primero, c(5.1, 3.0))
  expect_equal(v$segundo, c(4.0, 0))          # «-» es cero
  expect_equal(v$n, c(2471, 2471))
  expect_true(all(v$categoria))
})

test_that("cis_valores_bloque con la forma de las tabulaciones XLSX (cabecera sin etiqueta, «Total»)", {
  m <- rbind(c("", "Primer problema", "Segundo problema", "Tercer problema", "Total"),
             c("La crisis económica", "10.5", "8.25", "3", "21.75"),
             c("La vivienda", "18.972956152125345", "12.968873306170247", "7.919351725660009", "39.861181183955686"),
             c("(N)", "4017.0", "4017.0", "4017.0", "4017.0"),
             c("Otra pregunta", "", "", "", ""))
  v <- cis_valores_bloque(m, "xlsx")
  expect_equal(v$total, 39.861181183955686)
  expect_equal(v$n, 4017)
  # sin la fila de la vivienda (nadie la cita): cero y marcada
  v0 <- cis_valores_bloque(m[-3, ], "xlsx")
  expect_equal(v0$total, 0); expect_false(v0$categoria)
  # sin cabecera reconocible: nada
  expect_null(cis_valores_bloque(m[-1, ], "xlsx"))
})

test_that("cis_valores_bloque: disposición traspuesta y cabeceras con sufijo", {
  # problemas en columnas (septiembre de 2019 en HTML; septiembre de 2025 en XLSX), sin (N)
  tras <- rbind(c(" ", "El paro", "La vivienda"),
                c("Primer problema", "20,0", "0,5"), c("Segundo problema", "10,0", "0,9"),
                c("Tercer problema", "5,0", "1,0"), c("TOTAL", "35,0", "2,4"),
                c("Otra fila", "x", "y"))
  v <- cis_valores_bloque(tras, "html")
  expect_equal(c(v$primero, v$segundo, v$tercero, v$total), c(0.5, 0.9, 1.0, 2.4))
  expect_true(is.na(v$n))
  # cabeceras «[recod.]» (2024) y celdas con saltos de línea
  rec <- rbind(c("", "Primer problema [recod.]", "Segundo problema [recod.]", "Tercer problema [recod.]", "TOTAL"),
               c("La\nvivienda", "10,1", "8,0", "5,0", "23,1"), c("(N)", "(4.032)", "(4.032)", "(4.032)", "(4.032)"))
  v2 <- cis_valores_bloque(rec, "html")
  expect_equal(v2$total, 23.1); expect_equal(v2$n, 4032)
})

barometros_inventados <- function() {
  base <- tibble::tibble(anio = 2026L, estudio = c("3540", "3540", "3567", "3567", "3577", "3577", "3560"),
                         mes = c(1L, 1L, 7L, 7L, 9L, 9L, 5L), publicado = "2026-09-14", licencia = "cc",
                         formato = c(rep("xlsx", 6), "pdf"),
                         pregunta = c("espana", "personal", "espana", "personal", "espana", "personal", NA),
                         total = c(42.6249, 28.21, 43.0, 30, 37.4501, 27.9, NA),
                         n = c(4000, 4000, 4000, 4000, 4000, 4000, NA), categoria = c(rep(TRUE, 6), NA))
  dplyr::mutate(base, primero = total / 2, segundo = total / 3, tercero = total - total / 2 - total / 3)
}

test_that("cis_comprobar_vivienda: notas de prensa, suma de menciones, rango y huecos", {
  r <- cis_comprobar_vivienda(barometros_inventados())
  pub <- r[r$id == "cis_vivienda_publicada", ]
  expect_equal(nrow(pub), sum(CIS_REFERENCIAS$mes != 11L))   # noviembre no está en los inventados
  expect_equal(pub$calculado, pub$referencia)          # redondeo a un decimal: 42,6; 28,2; 37,5; 27,9; 43,0
  expect_equal(max(r$calculado[r$id == "cis_vivienda_suma"]), 0, tolerance = 1e-9)
  expect_equal(sum(r$calculado[r$id == "cis_vivienda_rango"]), 0)
  expect_equal(sum(r$id == "cis_vivienda_cobertura"), 3L)     # mayo, solo PDF, y las dos cifras de noviembre sin contrastar
  expect_equal(sort(r$detalle[r$id == "cis_vivienda_meses"]),  # sin estudio: febrero, marzo, abril y junio (agosto no cuenta)
               paste(c("2026-02", "2026-03", "2026-04", "2026-06"), "sin barómetro encontrado"))
  # una nota cuyo mes falta (julio) pasa a la alerta de cobertura con su cifra; sin ninguna, bloqueo
  sin_julio <- dplyr::filter(barometros_inventados(), mes != 7L)
  r3 <- cis_comprobar_vivienda(sin_julio)
  expect_false(anyNA(r3$calculado[r3$id == "cis_vivienda_publicada"]))
  expect_true(any(grepl("43 % sin contrastar", r3$detalle[r3$id == "cis_vivienda_cobertura"])))
  r4 <- cis_comprobar_vivienda(dplyr::filter(barometros_inventados(), mes == 5L))
  expect_true(all(is.na(r4$calculado[r4$id == "cis_vivienda_publicada"])))
  # un mes con una sola pregunta y una cifra imposible
  mal <- barometros_inventados()[-2, ]
  mal$total[1] <- 142.6
  r2 <- cis_comprobar_vivienda(mal)
  expect_gt(sum(r2$calculado[r2$id == "cis_vivienda_rango"]), 1)
})

test_that("cis_exportar_vivienda y cis_comprobar_web: ida y vuelta con un decimal", {
  serie <- cis_serie_vivienda(barometros_inventados())
  expect_equal(nrow(serie), 6L)
  dir_web <- tempfile("web")
  ruta <- cis_exportar_vivienda(serie, dir_web)
  expect_equal(basename(ruta), "cis_vivienda.json")
  x <- jsonlite::read_json(ruta, simplifyVector = TRUE)
  expect_equal(x$series$espana$periodo, c("2026-01", "2026-07", "2026-09"))
  expect_equal(x$series$espana$valor, c(42.6, 43.0, 37.5))
  expect_equal(sum(cis_comprobar_web(serie, ruta)$calculado), 0)
  expect_equal(x$series$espana$estudio[1], serie$estudio[serie$pregunta == "espana"][1])
  expect_type(x$series$espana$n, "integer")
  serie$total[1] <- 50
  expect_equal(sum(cis_comprobar_web(serie, ruta)$calculado), 1)
  # el estudio y las entrevistas que ensena el globo de la pagina, tambien de ida y vuelta
  serie <- cis_serie_vivienda(barometros_inventados())
  serie$estudio[1] <- "9999"
  serie$n[2] <- serie$n[2] + 1
  expect_equal(sum(cis_comprobar_web(serie, ruta)$calculado), 2)
  # un JSON sin las entrevistas no pasa
  sin_n <- jsonlite::read_json(ruta)
  sin_n$series$espana$n <- NULL
  jsonlite::write_json(sin_n, ruta, auto_unbox = TRUE, digits = NA)
  expect_equal(cis_comprobar_web(cis_serie_vivienda(barometros_inventados()), ruta)$calculado[1], Inf)
})

test_that("cis_comprobacion_acceso reconoce la página con la que el CIS frena a los robots", {
  expect_true(cis_comprobacion_acceso("<title>Comprobación de acceso | Centro de Investigaciones Sociológicas</title>"))
  expect_false(cis_comprobacion_acceso("<title>Estudio | CIS</title>"))
})

test_that("meses solo en PDF: la transcripción llena el hueco y su compuerta (pregunta 48 a)", {
  tr <- tibble::tibble(anio = 2026L, mes = 5L, estudio = "3560", pregunta = c("espana", "personal"),
                       pregunta_cis = c("Pregunta 10R", "Pregunta 11R"), pagina = c(5L, 7L),
                       total = c(30, 20.1), primero = c(14, 9), segundo = c(10, 7), tercero = c(6, 4), n = 4000,
                       url_pdf = "https://www.cis.es/documents/20117/1/es3560mar.pdf", bytes_pdf = 1, sha256_pdf = "x",
                       comprobacion = "inventada")
  b <- barometros_inventados()
  completos <- cis_aplicar_transcripcion(b, tr)
  mayo <- completos[completos$mes == 5L, ]
  expect_equal(sort(mayo$pregunta), c("espana", "personal"))
  expect_equal(unique(mayo$formato), "pdf_transcrito")
  expect_equal(mayo$total[mayo$pregunta == "espana"], 30)
  r <- cis_comprobar_vivienda(completos)
  cobertura <- r$detalle[r$id == "cis_vivienda_cobertura"]
  expect_false(any(grepl("2026-05", cobertura, fixed = TRUE)))     # el hueco de mayo ya no está
  expect_equal(length(cobertura), 2L)   # solo las dos cifras de noviembre, sin mes en los inventados
  expect_equal(sum(cis_comprobar_transcripcion(b, tr)$calculado), 0)
  expect_equal(nrow(cis_serie_vivienda(completos)), 8L)
  # Una transcripción que pisa un mes abierto, de otro estudio, que no suma o con un enlace ajeno
  mal <- dplyr::bind_rows(tr, dplyr::mutate(tr, mes = 1L, estudio = "3540"))
  mal$total[2] <- 25
  mal$url_pdf[1] <- "https://ejemplo.invalid/es3560mar.pdf"
  c2 <- cis_comprobar_transcripcion(b, mal)
  expect_equal(c2$calculado, c(2, 0, 0, 1, 3))   # enero: el enlace tampoco nombra su estudio
  # Sin transcripción, nada cambia
  expect_identical(cis_aplicar_transcripcion(b, tr[0, ]), b)
})

test_that("la transcripción del inventario: seis meses, dos preguntas, sumas y enlaces del CIS", {
  tr <- cis_leer_transcripcion(file.path("..", "..", "inventario", "cis_transcripcion_pdf.csv"))
  expect_equal(nrow(tr), 12L)
  expect_setequal(unique(paste(tr$anio, tr$mes)), c("2014 7", "2025 2", "2025 4", "2025 5", "2025 6", "2025 7"))
  expect_true(all(abs(tr$total - (tr$primero + tr$segundo + tr$tercero)) <= 0.2 + 1e-9))
  expect_true(all(startsWith(tr$url_pdf, "https://www.cis.es/documents/")))
  expect_true(all(mapply(grepl, tr$estudio, basename(tr$url_pdf), fixed = TRUE)))
  expect_true(all(nchar(tr$sha256_pdf) == 64L))
})

test_that("excepciones de dirección: la tabla del inventario y la página de un estudio de título alargado", {
  ex <- cis_leer_url_excepciones(file.path("..", "..", "inventario", "cis_url_excepciones.csv"))
  expect_setequal(ex$mes, c("2016-07", "2019-03", "2019-12", "2023-06", "2023-09"))
  expect_setequal(ex$estudio, c("3146", "3242", "3269", "3410", "3420"))
  expect_true(all(grepl("^https://www[.]cis[.]es/es/estudios/(macro)?barometro-de-", ex$url)))
  expect_true(all(mapply(grepl, ex$estudio, ex$nota, fixed = TRUE)))   # la nota nombra su estudio
  expect_equal(cis_url_estudio(2023, 6, ex), ex$url[ex$mes == "2023-06"])
  expect_equal(cis_url_estudio(2023, 7, ex), "https://www.cis.es/es/estudios/barometro-de-julio-2023")
  expect_equal(cis_url_estudio(2023, 6), "https://www.cis.es/es/estudios/barometro-de-junio-2023")
  # Filas malas, cada una sola y con un mes nuevo (revisi\u00f3n del 17-nov-2026: la de otra web repet\u00eda adem\u00e1s
  # el mes, y el error lo daba la repetici\u00f3n): otra web, mes mal escrito, direcci\u00f3n de otro mes, celda vac\u00eda,
  # mes o estudio repetidos
  mal <- tempfile(fileext = ".csv")
  fila <- function(mes, estudio, url) tibble::tibble(mes = mes, estudio = estudio, url = url, nota = paste("Estudio", estudio))
  url_mayo <- "https://www.cis.es/es/estudios/barometro-de-mayo-2015.-titulo-alargado"
  for (f in list(fila("2015-05", "3080", "https://ejemplo.invalid/barometro-de-mayo-2015"),
                 fila("2015-5", "3080", url_mayo),
                 fila("2015-05", "3080", "https://www.cis.es/es/estudios/barometro-de-junio-2015.-titulo-alargado"),
                 fila("2015-05", "3080", NA_character_),
                 fila("2015-05", NA_character_, url_mayo),
                 fila("2023-06", "3080", "https://www.cis.es/es/estudios/barometro-de-junio-2023.-otro"),
                 fila("2015-05", "3410", url_mayo))) {
    readr::write_csv(dplyr::bind_rows(ex, f), mal, na = "")
    expect_error(cis_leer_url_excepciones(mal), "no v\u00e1lidos.*: 6$")
  }
  readr::write_csv(dplyr::bind_rows(ex, fila("2015-05", "3080", url_mayo)), mal, na = "")
  expect_equal(nrow(cis_leer_url_excepciones(mal)), 6L)                # la misma fila, bien escrita, entra
  # la página de la excepción se pide aunque el mes tenga marca .sin_estudio, y tiene que ser de su estudio
  dir <- tempfile("cis"); dir.create(file.path(dir, "estudios"), recursive = TRUE)
  writeLines("2026-11-10", file.path(dir, "estudios", "2023-06.sin_estudio"))
  pedidas <- character(0)
  pagina <- function(estudio) function(req) {
    pedidas <<- c(pedidas, req$url)
    httr2::response(200, headers = list(`Content-Type` = "text/html; charset=utf-8"),
                    body = charToRaw(enc2utf8(paste0("<html><script type=\"application/ld+json\">",
                                                     ld_inventado(estudio), "</script></html>"))))
  }
  ruta <- httr2::with_mocked_responses(pagina("3410"),
    cis_descargar_estudio(2023, 6, dir = dir, hoy = as.Date("2026-11-17"), pausa = 0, excepciones = ex))
  expect_equal(pedidas, ex$url[ex$mes == "2023-06"])
  expect_equal(unique(cis_documentos(ruta)$estudio), "3410")
  expect_error(httr2::with_mocked_responses(pagina("3999"),
    cis_descargar_estudio(2023, 9, dir = dir, hoy = as.Date("2026-11-17"), pausa = 0, excepciones = ex)),
    "estudio 3999, no del 3420")
  expect_false(file.exists(file.path(dir, "estudios", "2023-09.json")))
  # Revisión del 17-nov-2026: con el JSON en la caché, si es del estudio de la tabla no se pide nada; si la
  # tabla dice otro estudio (se ha corregido después), se vuelve a pedir la página y se sustituye
  pedidas <- character(0)
  expect_equal(httr2::with_mocked_responses(pagina("3999"),
    cis_descargar_estudio(2023, 6, dir = dir, hoy = as.Date("2026-11-17"), pausa = 0, excepciones = ex)), ruta)
  expect_length(pedidas, 0L)
  corregida <- ex; corregida$estudio[corregida$mes == "2023-06"] <- "3411"
  expect_error(httr2::with_mocked_responses(pagina("3410"),
    cis_descargar_estudio(2023, 6, dir = dir, hoy = as.Date("2026-11-17"), pausa = 0, excepciones = corregida)),
    "estudio 3410, no del 3411")
  expect_equal(pedidas, ex$url[ex$mes == "2023-06"])
  ruta2 <- httr2::with_mocked_responses(pagina("3411"),
    cis_descargar_estudio(2023, 6, dir = dir, hoy = as.Date("2026-11-17"), pausa = 0, excepciones = corregida))
  expect_equal(unique(cis_documentos(ruta2)$estudio), "3411")
  # una excepción cuya página da 404 es un error (no se marca .sin_estudio)
  expect_error(httr2::with_mocked_responses(function(req) httr2::response(404),
    cis_descargar_estudio(2023, 9, dir = dir, hoy = as.Date("2026-11-17"), pausa = 0, excepciones = ex)), "404")
  expect_false(file.exists(file.path(dir, "estudios", "2023-09.sin_estudio")))
  # cis_descargar_estudios() pasa las excepciones a cada mes: pide la dirección de la tabla
  dir2 <- tempfile("cis"); dir.create(file.path(dir2, "estudios"), recursive = TRUE)
  pedidas <- character(0)
  rutas <- httr2::with_mocked_responses(pagina("3410"),
    cis_descargar_estudios(2023, hoy = as.Date("2023-06-15"), dir = dir2, pausa = 0, excepciones = ex))
  expect_true(ex$url[ex$mes == "2023-06"] %in% pedidas)
  expect_false("https://www.cis.es/es/estudios/barometro-de-junio-2023" %in% pedidas)
  # sin excepciones, la marca .sin_estudio sigue valiendo (no se pide nada)
  unlink(ruta2); pedidas <- character(0)
  expect_true(is.na(httr2::with_mocked_responses(pagina("3410"),
    cis_descargar_estudio(2023, 6, dir = dir, hoy = as.Date("2026-11-17"), pausa = 0))))
  expect_length(pedidas, 0L)
})

test_that("un mes solo en PDF sin transcripción toma la cifra de España de los microdatos (22-dic-2026)", {
  b <- barometros_inventados()   # mayo de 2026 (3560), solo en PDF
  micro <- tibble::tibble(mes = c("2026-05", "2026-05", "2026-09", "2026-09"), anio = 2026L, mes_num = c(5L, 5L, 9L, 9L),
                          estudio = c("3560", "3560", "3577", "3577"), pregunta = c("espana", "personal", "espana", "personal"),
                          primero = c(20, 10, 1, 1), segundo = c(12, 8, 1, 1), tercero = c(6, 5, 1, 1), total = c(38, 23, 3, 3),
                          n = c(4100L, 4100L, 4000L, 4000L), categoria = TRUE)
  con <- cis_aplicar_microdatos(b, micro)
  mayo <- con[con$mes == 5L, ]
  expect_equal(nrow(mayo), 2L)
  expect_equal(mayo$formato, c("microdatos", "microdatos"))
  expect_equal(mayo$total, c(38, 23))
  expect_equal(mayo$publicado, c("2026-09-14", "2026-09-14"))
  # los meses con resultados abiertos no se tocan
  expect_equal(con[con$mes == 9L, ]$total, b[b$mes == 9L, ]$total)
  # otro estudio en los microdatos para ese mes: no entra
  otro <- micro
  otro$estudio[1:2] <- "9999"
  expect_equal(sum(cis_aplicar_microdatos(b, otro)$formato == "microdatos"), 0L)
  # compuerta: deja de ser hueco, la suma cuadra y sale la alerta propia
  r <- cis_comprobar_vivienda(con)
  expect_equal(sum(r$id == "cis_vivienda_cobertura"), 2L)   # solo las dos cifras de noviembre, sin mes en los inventados
  expect_equal(r$calculado[r$id == "cis_vivienda_suma" & r$detalle == "formato microdatos"], 0)
  expect_equal(sum(r$id == "cis_vivienda_microdatos"), 2L)
  expect_match(r$detalle[r$id == "cis_vivienda_microdatos"][1], "2026-05 espana (estudio 3560): 38.0 %", fixed = TRUE)
  refs <- readr::read_csv(file.path("..", "..", "inventario", "referencias_validacion.csv"), show_col_types = FALSE)
  expect_equal(refs$tipo[refs$id == "cis_vivienda_microdatos"], "alerta")
  # la nota del JSON lo dice, con la edición
  serie <- cis_serie_vivienda(con)
  ruta <- cis_exportar_vivienda(serie, tempfile("web"), edicion = "v2099-01")
  nota <- jsonlite::read_json(ruta)$nota
  expect_match(nota, "mayo de 2026 sale de sus microdatos", fixed = TRUE)
  expect_match(nota, "(edici\u00f3n v2099-01)", fixed = TRUE)
  expect_false(grepl("transcribieron", nota))
  expect_equal(cis_texto_meses(tibble::tibble(anio = c(2014L, 2025L, 2025L), mes = c(7L, 2L, 4L), formato = "pdf_transcrito"),
                               "pdf_transcrito"), "julio de 2014 y febrero y abril de 2025")
})

test_that("noviembre de 2026, desde los microdatos, se contrasta con la primera mención del avance del CIS", {
  b <- barometros_inventados()
  nov <- tibble::tibble(anio = 2026L, estudio = "3587", mes = 11L, publicado = "2026-12-17", licencia = "cc", formato = "microdatos",
                        pregunta = c("espana", "personal"), total = c(59.49, 35.09), n = 8034, categoria = TRUE,
                        primero = c(33.295, 15.149), segundo = c(18.147, 12.232), tercero = c(8.049, 7.707))
  r <- cis_comprobar_vivienda(dplyr::bind_rows(b, nov))
  pub <- r[r$id == "cis_vivienda_publicada", ]
  expect_equal(nrow(pub), nrow(CIS_REFERENCIAS))
  expect_equal(pub$calculado, pub$referencia)
  expect_true(all(grepl("primer problema", pub$detalle[grepl("^2026-11", pub$detalle)])))
  # con otra primera mención, no pasa
  nov$primero[1] <- 30
  r2 <- cis_comprobar_vivienda(dplyr::bind_rows(b, nov))
  p2 <- r2[r2$id == "cis_vivienda_publicada" & grepl("^2026-11 espana", r2$detalle), ]
  expect_equal(p2$calculado, 30)
})
