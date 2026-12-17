# Indicadores 54 y 55 (decisiones del autor, 17-dic-2026): parque público de vivienda en alquiler del
# Boletín especial Vivienda social 2024 del MIVAU. R/fuente_mivau_vivienda_social.R y
# R/derivados_vivienda_social.R, con páginas inventadas con la maqueta del texto que da pdftools.
# Ejecutar desde la raíz del proyecto: testthat::test_dir("pruebas/testthat")

leer_inventario_vsocial <- function(f) {
  readr::read_csv(file.path("..", "..", "inventario", f), show_col_types = FALSE, col_types = readr::cols(.default = "c"))
}

pagina_22 <- paste(
  "OBSERVATORIO DE VIVIENDA Y SUELO                     Boletín Especial Vivienda Social 2024",
  "Tabla 2.2. Parque de vivienda de titularidad de las comunidades y ciudades autónomas y sus entes",
  "                    1. En régimen de arrendamiento *",
  "                    2. En régimen de          3. Destinado a        Total",
  "     uds.   %    uds.   %    uds.   %    uds.   %    uds.   %    uds.   %    uds.",
  " Andalucía              100     50%      0     0%     100    50%     0    0%     80   40%    20   10%     200",
  " Madrid (Comunidad de)   60     60%     30    30%      90    90%     4   4%      0    0%     6    6%     100",
  " Ceuta                    5    100%      0     0%       5   100%     0    0%      0    0%     0    0%       5",
  " TOTAL                  165     54%     30    10%     195    64%     4    1%     80   26%    26    9%     305",
  " * Incluye cesión a bajo precio",
  sep = "\n")
pagina_28 <- paste(
  "    OBSERVATORIO DE VIVIENDA Y SUELO                     Boletín Especial Vivienda Social 2024",
  "    Tabla 2.8. Parque de vivienda de titularidad de los ayuntamientos de más de 20.000 habitantes y sus",
  "                               Población 2023     uds.   %   uds.   %   uds.   %   uds.   %   uds.   %   uds.   %   uds.",
  "ANDALUCÍA",
  "Almería",
  "   Adra                              25.195",
  "   Almería*                         200.578          -         -        -         -        62      69%       18      20%        10       11%       0       0%         90",
  "   Ejido, El                         89.975          0         -        0         -        0        -         0       -          0        -        0        -          0",
  "Málaga",
  "   Alhaurín el Grande               26.879        746      100%                0%       746      100%      0        0%        0         0%      0        0%        746",
  "SECRETARÍA GENERAL DE AGENDA URBANA, VIVIENDA Y ARQUITECTURA",
  "MADRID (COMUNIDAD DE)",
  "  Madrid                          3.332.035       9.082       -        -         -       9.082    100%      0        0%        0         0%       0       0%       9.082",
  "   Alcalá de Henares/Mesones de",
  "                                          59.928           0         -        0         -        0         -       0         -        0          -       0        -         0",
  "   Abajo",
  "CEUTA",
  "   Ceuta                                     83.039           5      100%        0        0%       5      100%        0        0%        0       0%       0       0%        5",
  "* Los datos mostrados corresponden al Boletín Especial sobre Vivienda Social 2020",
  sep = "\n")
paginas_vsocial <- c("Portada", pagina_22, "Otra", pagina_28, "Gráfico 2.8.a.")

territorios_vsocial <- tibble::tibble(
  nivel = c("ccaa", "ccaa", "ccaa", "provincia", "provincia", "provincia", "provincia", "municipio", "municipio", "municipio",
            "municipio", "municipio", "municipio", "municipio"),
  codigo = c("01", "13", "18", "04", "29", "28", "51", "04003", "04079", "04902", "29008", "28079", "28005", "51001"),
  nombre = c("Andalucía", "Madrid, Comunidad de", "Ceuta", "Almería", "Málaga", "Madrid", "Ceuta", "Adra", "Almería",
             "Ejido, El", "Alhaurín el Grande", "Madrid", "Alcalá de Henares/Mesones de Abajo", "Ceuta"),
  superior = c(NA, NA, NA, "01", "01", "13", "18", "04", "04", "04", "29", "28", "28", "51"),
  secciones = "100")
manual_vsocial <- tibble::tibble(nivel_ine = character(), provincia = character(), nombre_mivau = character(),
                                 codigo = character(), nota = character())

test_that("celdas: seis pares y el total, «-», una celda vacía y una fila mal leída", {
  expect_equal(vsocial_celdas(c("1.962", "93%", "0", "0%", "1.962", "93%", "138", "7%", "0", "0%", "0", "0%", "2.100")),
               c(1962, 0, 1962, 138, 0, 0, 2100))
  expect_equal(vsocial_celdas(c("-", "-", "-", "-", "62", "69%", "18", "20%", "10", "11%", "0", "0%", "90")),
               c(NA, NA, 62, 18, 10, 0, 90))
  # la colaboración público-privada sin número (celda vacía): solo queda su %
  expect_equal(vsocial_celdas(c("746", "100%", "0%", "746", "100%", "0", "0%", "0", "0%", "0", "0%", "746")),
               c(746, NA, 746, 0, 0, 0, 746))
  expect_equal(vsocial_celdas(c("773", "49%", "0", "0%", "773", "49%", "0", "0%", "511", "33%", "281", "18%", "1565"))[7], 1565)
  expect_true(all(is.na(vsocial_celdas(c("1", "2", "3")))))
})

test_that("lectura: comunidades con TOTAL y municipios con cabeceras, asterisco, nombre partido y pies de página", {
  cc <- leer_vsocial_ccaa(paginas_vsocial)
  expect_equal(cc$nombre, c("Andalucía", "Madrid (Comunidad de)", "Ceuta", "TOTAL"))
  expect_equal(cc$arrendamiento, c(100, 90, 5, 195))
  expect_equal(cc$total[cc$nombre == "TOTAL"], 305)
  mu <- leer_vsocial_municipios(paginas_vsocial)
  expect_equal(nrow(mu), 7)
  expect_equal(sum(mu$responde), 6)
  expect_equal(mu$boletin_2020[mu$municipio == "Almería"], TRUE)               # sin el asterisco en el nombre
  expect_equal(mu$arrendamiento[mu$municipio == "Alhaurín el Grande"], 746)
  expect_true(is.na(mu$colaboracion[mu$municipio == "Alhaurín el Grande"]))
  expect_true("Alcalá de Henares/Mesones de Abajo" %in% mu$municipio)           # arriba y abajo de las cifras
  expect_equal(mu$provincia[mu$municipio == "Madrid"], "MADRID (COMUNIDAD DE)") # comunidad de una provincia
  expect_equal(mu$poblacion[mu$municipio == "Madrid"], 3332035)
  expect_false(any(grepl("SECRETAR", c(mu$provincia, mu$comunidad))))           # el pie de página no es cabecera
  expect_error(leer_vsocial_ccaa("Sin tablas"), "Tabla 2.2")
})

test_that("armonizado: comunidades por su padrón y municipios por su población; el boletín de 2020, marcado", {
  leido <- list(ccaa = leer_vsocial_ccaa(paginas_vsocial), municipios = leer_vsocial_municipios(paginas_vsocial))
  cod <- codificar_mivau_vivienda_social(leido, territorios_vsocial, manual_vsocial)
  expect_false(any(is.na(cod$ccaa$geo_id)))
  expect_false(any(is.na(cod$municipios$geo_id)))
  padron <- tibble::tibble(nivel = c("ccaa", "ccaa", "ccaa", "nacional"), geo_id = c("01", "13", "18", "00"),
                           anio = 2023L, poblacion = c(100000, 90000, 5000, 195000))
  l <- armonizar_vivienda_social(cod, padron, version = "v")
  expect_equal(names(l), COLUMNAS_TABLA_LARGA)
  t54 <- l[l$indicador == "parque_autonomico_alquiler" & l$corte == "total", ]
  expect_equal(t54$valor[t54$geo_id == "01"], 10)                               # 100 / 100.000 × 10.000
  expect_equal(t54$valor[t54$nivel == "nacional"], 10)
  t55 <- l[l$indicador == "parque_municipal_alquiler", ]
  expect_equal(t55$grupo[t55$geo_id == "04079" & t55$corte != "total"], "parque_2020")   # Almería, con asterisco
  expect_equal(t55$grupo[t55$geo_id == "28079" & t55$corte != "total"], "parque")
  expect_equal(t55$valor[t55$geo_id == "28079" & t55$corte == "total"], vprot_tasa(9082, 3332035))
  expect_false("04003" %in% t55$geo_id)                                         # Adra, sin cifras
  expect_equal(t55$valor[t55$geo_id == "04902" & t55$corte == "total"], 0)       # El Ejido respondió con ceros
  expect_silent(validar_tabla_larga(l, leer_inventario_vsocial("indicadores.csv"), leer_inventario_vsocial("fuentes.csv"),
                                    leer_inventario_vsocial("vocabulario.csv")))
  r <- comprobar_vivienda_social(leido, cod, l, referencias = tibble::tibble(detalle = letters[1:8], referencia = 0))
  expect_equal(r$calculado[r$id == "vsocial_filas"], c(0, 0))
  expect_equal(r$calculado[r$id == "vsocial_total"], 0)
  expect_equal(r$calculado[r$id == "vsocial_referencias"], c(195, 305, 9082, NA, NA, 7, 6, 9082 + 746 + 62 + 5))
  expect_gt(r$calculado[r$id == "vsocial_poblacion"], 0)                        # solo 3 de 19 comunidades
})

test_that("web: el 54 por comunidad y el 55 por municipio, con el número del parque al lado en una de dos series", {
  leido <- list(ccaa = leer_vsocial_ccaa(paginas_vsocial), municipios = leer_vsocial_municipios(paginas_vsocial))
  cod <- codificar_mivau_vivienda_social(leido, territorios_vsocial, manual_vsocial)
  padron <- tibble::tibble(nivel = c("ccaa", "ccaa", "ccaa", "nacional"), geo_id = c("01", "13", "18", "00"),
                           anio = 2023L, poblacion = c(100000, 90000, 5000, 195000))
  l <- armonizar_vivienda_social(cod, padron, version = "v")
  ind <- leer_inventario_vsocial("indicadores.csv")
  cat <- catalogo_web(series_web(l, ind))
  m <- mapas_web(cat, ind, leer_inventario_vsocial("vocabulario.csv"))
  expect_equal(m$parque_autonomico_alquiler$nivel_minimo, "ccaa")
  expect_equal(m$parque_municipal_alquiler$nivel_minimo, "municipio")
  expect_equal(m$parque_municipal_alquiler$menu, "proteccion")
  expect_equal(m$parque_municipal_alquiler$al_lado,
               list(parque = "parque_municipal_alquiler_parque", parque_2020 = "parque_municipal_alquiler_parque_2020"))
  expect_equal(indicadores_manifiesto_web(cat, ind)$parque_municipal_alquiler_parque_2020$decimales, 0L)
})

test_that("inventario: el 54 y el 55, la fuente, la descarga manual, los grupos del corte y los cortes", {
  ind <- leer_inventario_vsocial("indicadores.csv")
  cod <- unname(VSOCIAL_INDICADORES)
  expect_equal(ind$id[match(cod, ind$codigo)], c("54", "55"))
  expect_true(all(ind$menu[match(cod, ind$codigo)] == "proteccion"))
  fu <- leer_inventario_vsocial("fuentes.csv")
  expect_equal(fu$indicadores[fu$id == "mivau_vivienda_social"], "54;55")
  expect_match(fu$indicadores[fu$id == "ine_padron"], "54")
  dm <- leer_inventario_vsocial("descargas_manuales.csv")
  expect_true(grepl(dm$patron[dm$fuente == "mivau_vivienda_social"], VSOCIAL_FICHERO))
  voc <- leer_inventario_vsocial("vocabulario.csv")
  expect_true(all(c("parque", "parque_2020") %in% voc$clave[voc$grupo == "vivienda_protegida"]))
  cn <- leer_inventario_vsocial("cortes_web_niveles.csv")
  expect_equal(cn$juego[cn$indicador == "parque_autonomico_alquiler"], "provincia_ccaa")
  expect_equal(cn$juego[cn$indicador == "parque_municipal_alquiler"], "municipio")
})
