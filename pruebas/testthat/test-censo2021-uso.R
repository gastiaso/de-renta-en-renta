# Indicadores 34 a 36 (uso de las viviendas en el Censo 2021; R/fuente_ine_censo2021_uso.R), con datos
# inventados: viviendas no principales por sección, municipio y territorio (tabla 59521), y vacías y de
# uso esporádico por el consumo eléctrico (tabla 59531). 10-dic-2026.
# Ejecutar desde la raíz del proyecto: testthat::test_dir("pruebas/testthat")

REFERENCIAS_USO <- readr::read_csv(file.path("..", "..", "inventario", "referencias_validacion.csv"),
                                   show_col_types = FALSE, col_types = readr::cols(.default = "c"))

leer_inventario_uso <- function(nombre) {
  readr::read_csv(file.path("..", "..", "inventario", nombre), show_col_types = FALSE,
                  col_types = readr::cols(.default = "c"))
}

escribir_utf8 <- function(lineas, extension = ".csv") {
  ruta <- tempfile(fileext = extension)
  con <- file(ruta, open = "w", encoding = "UTF-8")
  writeLines(enc2utf8(lineas), con)
  close(con)
  ruta
}

# CSV de indicadores por sección: dos secciones de Almería capital (04013) y una en secreto (04001).
secciones_uso_prueba <- function(t19_2_primera = "30") {
  escribir_utf8(c("ccaa,cpro,cmun,dist,secc,t1_1,t18_1,t19_1,t19_2,t20_2",
                  sprintf("01,04,013,01,001,250,100,70,%s,20", t19_2_primera),
                  "01,04,013,01,002,100,50,45,5,10",
                  "01,04,001,01,001,,,,,"))
}

# Tabla 59521: España, Andalucía (01) y Almería (04), con el tipo de vivienda y los años de construcción.
viviendas_tipo_prueba <- function() {
  filas <- c("Tipo de vivienda (principal o no);Comunidad Aut\u00f3noma y Provincia;A\u00f1o de construcci\u00f3n del edificio;Total")
  for (tipo in list(c("Total", "170"), c("Vivienda principal", "125"), c("Vivienda no principal", "45"))) {
    for (territorio in c("Total Nacional", "01 Andaluc\u00eda", "04 Almer\u00eda")) {
      filas <- c(filas, sprintf("%s;%s;Total;%s", tipo[1], territorio, tipo[2]),
                 sprintf("%s;%s;Antes de 1900;1", tipo[1], territorio))
    }
  }
  escribir_utf8(filas)
}

# Tabla 59531: España = Andalucía = Almería (170 viviendas), Almería capital (04013, 150) y el resto de
# la provincia (04999, 20). `vacias_capital`: para descuadrar las categorías del municipio.
consumo_prueba <- function(vacias_capital = 15, categoria_extra = NULL) {
  cats <- c("Viviendas totales", "Viviendas vac\u00edas", "Mediana consumo anual", "Viviendas con bajo consumo",
            "Viviendas de uso espor\u00e1dico", "Viviendas de uso espor\u00e1dico (entre 251 y 500 kwh)",
            "Viviendas de uso espor\u00e1dico (entre 501 y 750 kwh)", "Viviendas con consumo entre 751 y 1.000 kwh",
            "Viviendas con consumo mayor de 10.000 kwh", categoria_extra)
  territorio <- function(cols, valores) sprintf("%s;%s;%s", cols, cats, c(valores, if (length(categoria_extra)) "1"))
  c("Total Nacional;Comunidades y Ciudades Aut\u00f3nomas;Provincias;Municipios;Consumo el\u00e9ctrico;Total",
    territorio("Total Nacional;;;", c("170", "23", "2.196", "7", "14", "9", "5", "63", "63")),
    territorio("Total Nacional;01 Andaluc\u00eda;;", c("170", "23", "2.196", "7", "14", "9", "5", "63", "63")),
    territorio("Total Nacional;01 Andaluc\u00eda;04 Almer\u00eda;", c("170", "23", "2.196", "7", "14", "9", "5", "63", "63")),
    territorio("Total Nacional;01 Andaluc\u00eda;04 Almer\u00eda;04013 Almer\u00eda",
               c("150", vacias_capital, "2.500", "5", "10", "6", "4", "60", "60")),
    territorio("Total Nacional;01 Andaluc\u00eda;04 Almer\u00eda;04999 Resto de Almer\u00eda",
               c("20", "8", "900", "2", "4", "3", "1", "3", "3"))) |>
    escribir_utf8()
}

MUNICIPIOS_USO <- c("04013", "04001", "04002")   # 04002: sin secciones en el CSV

test_that("34: viviendas no principales por secci\u00f3n, municipio y territorio", {
  uso <- leer_ine_censo2021_uso(secciones_uso_prueba())
  expect_named(uso, c("seccion", "viviendas", "principales", "no_principales"))
  tipo <- leer_ine_censo2021_viviendas_tipo(viviendas_tipo_prueba())
  expect_equal(tipo$nivel, c("nacional", "ccaa", "provincia"))
  expect_equal(tipo$no_principales, c(45, 45, 45))
  l <- armonizar_ine_censo2021_no_principales(uso, tipo, MUNICIPIOS_USO, "v1", "v2")
  expect_named(l, COLUMNAS_TABLA_LARGA)
  v <- function(geo, nivel) l$valor[l$geo_id == geo & l$nivel == nivel]
  e <- function(geo, nivel) l$estado[l$geo_id == geo & l$nivel == nivel]
  expect_equal(v("0401301001", "sc"), 30)
  expect_equal(v("0401301002", "sc"), 10)
  expect_equal(e("0400101001", "sc"), "secreto")
  expect_equal(v("04013", "municipio"), 100 * 35 / 150)            # suma de sus secciones
  expect_equal(e("04001", "municipio"), "secreto")                   # una sección en secreto
  expect_equal(e("04002", "municipio"), "ausente")                   # sin secciones
  expect_equal(v("00", "nacional"), 100 * 45 / 170)                  # la cifra publicada
  expect_equal(v("01", "ccaa"), 100 * 45 / 170)
  expect_equal(unique(l$geo_ref[l$nivel %in% c("sc", "municipio")]), "2021")
  expect_true(all(is.na(l$geo_ref[l$nivel %in% c("provincia", "ccaa", "nacional")])))
  expect_equal(unique(l$version[l$nivel == "provincia"]), "v2")
  expect_equal(unique(l$indicador), "viviendas_no_principales")
})

test_that("compuerta del 34: sumas de los tipos y la cifra publicada dentro del intervalo de las secciones", {
  tipo <- leer_ine_censo2021_viviendas_tipo(viviendas_tipo_prueba())
  c34 <- comprobar_ine_censo2021_no_principales(leer_ine_censo2021_uso(secciones_uso_prueba()), tipo)
  expect_setequal(unique(c34$id), c("censo2021_no_principales_suma", "censo2021_no_principales",
                                    "censo2021_no_principales_nacional"))
  # las 20 viviendas en secreto dan el intervalo [35/170, 55/170], que contiene la cifra publicada (45/170)
  expect_equal(c34$calculado, c34$referencia)
  expect_silent(validar_referencias(c34, REFERENCIAS_USO))
  # una sección cuyos tipos no suman sus viviendas
  mal <- comprobar_ine_censo2021_no_principales(leer_ine_censo2021_uso(secciones_uso_prueba("31")), tipo)
  expect_equal(mal$calculado[mal$id == "censo2021_no_principales_suma"], c(1, 0))
  expect_error(validar_referencias(mal, REFERENCIAS_USO), "censo2021_no_principales_suma")
})

test_that("35 y 36: vac\u00edas y de uso espor\u00e1dico por municipio de m\u00e1s de 1.000 habitantes y territorio", {
  cons <- leer_ine_censo2021_consumo(consumo_prueba())
  expect_setequal(cons$nivel, c("nacional", "ccaa", "provincia", "municipio", "resto"))
  expect_equal(cons$codigo[cons$nivel == "resto"], "04999")
  expect_equal(cons$provincia[cons$nivel == "municipio"], "04")
  expect_equal(cons$ccaa[cons$nivel == "provincia"], "01")
  expect_equal(cons$esporadicas[cons$nivel == "municipio"], 10)
  l <- armonizar_ine_censo2021_consumo(cons, MUNICIPIOS_USO, "v3")
  expect_named(l, COLUMNAS_TABLA_LARGA)
  expect_setequal(unique(l$indicador), c("viviendas_vacias", "viviendas_uso_esporadico"))
  v <- function(ind, geo, nivel) l$valor[l$indicador == ind & l$geo_id == geo & l$nivel == nivel]
  expect_equal(v("viviendas_vacias", "04013", "municipio"), 10)
  expect_equal(v("viviendas_uso_esporadico", "04013", "municipio"), 100 * 10 / 150)
  expect_equal(v("viviendas_vacias", "04", "provincia"), 100 * 23 / 170)
  expect_equal(v("viviendas_vacias", "00", "nacional"), 100 * 23 / 170)
  # el resto de la provincia no se reparte: sus municipios, sin cifra; la fila «Resto de» no entra
  expect_equal(unique(l$estado[l$geo_id %in% c("04001", "04002")]), "ausente")
  expect_false("04999" %in% l$geo_id)
  expect_equal(unique(l$geo_ref[l$nivel == "municipio"]), "2021")
  expect_true(all(is.na(l$geo_ref[l$nivel != "municipio"])))
  # una categoría que no se conoce para la lectura
  expect_error(leer_ine_censo2021_consumo(consumo_prueba(categoria_extra = "Viviendas raras")), "desconocidas")
})

test_that("compuerta del 35 y el 36: sumas de las categor\u00edas, de los territorios y viviendas de la 59521", {
  tipo <- leer_ine_censo2021_viviendas_tipo(viviendas_tipo_prueba())
  c35 <- comprobar_ine_censo2021_consumo(leer_ine_censo2021_consumo(consumo_prueba()), tipo, MUNICIPIOS_USO)
  expect_setequal(unique(c35$id), c("censo2021_consumo_espana", "censo2021_consumo_suma", "censo2021_consumo_territorios",
                                    "censo2021_consumo_viviendas", "censo2021_consumo_municipios"))
  # España: los recuentos leídos, frente a los de la edición de la tabla (aquí, inventados: no cuadran)
  espana <- c35[c35$id == "censo2021_consumo_espana", ]
  expect_equal(espana$calculado, c(170, 23, 14))
  expect_equal(espana$referencia, unname(CONSUMO_REFERENCIA_ESPANA))
  resto <- c35[c35$id != "censo2021_consumo_espana", ]
  expect_true(all(resto$calculado == 0))
  expect_silent(validar_referencias(resto, REFERENCIAS_USO))
  # un municipio cuyas categorías no suman sus viviendas, y que ya no suma con su provincia
  mal <- comprobar_ine_censo2021_consumo(leer_ine_censo2021_consumo(consumo_prueba(vacias_capital = 16)), tipo, MUNICIPIOS_USO)
  expect_equal(mal$calculado[mal$id == "censo2021_consumo_suma"], c(1, 0))
  expect_equal(mal$calculado[mal$id == "censo2021_consumo_territorios"], c(0, 0, 0, 1))
  # un municipio de la tabla que no es del Censo 2021
  fuera <- comprobar_ine_censo2021_consumo(leer_ine_censo2021_consumo(consumo_prueba()), tipo, c("04001", "04002"))
  expect_equal(fuera$calculado[fuera$id == "censo2021_consumo_municipios"], 1)
  # con PROVINCIA (otra provincia en el seccionado), los municipios de Almería no cuentan
  otra <- comprobar_ine_censo2021_consumo(leer_ine_censo2021_consumo(consumo_prueba()), tipo, "28079")
  expect_equal(otra$calculado[otra$id == "censo2021_consumo_municipios"], 0)
})

test_that("inventario: los tres indicadores, en el men\u00fa \u00abUso de las viviendas\u00bb, con sus compuertas y cortes", {
  ind <- leer_inventario_uso("indicadores.csv")
  fila <- ind[ind$codigo %in% c("viviendas_no_principales", "viviendas_vacias", "viviendas_uso_esporadico"), ]
  expect_equal(fila$id, c("34", "35", "36"))
  expect_equal(unique(fila$menu), "parque")
  expect_equal(menu_web(ind, "viviendas_vacias"), "parque")
  voc <- leer_inventario_uso("vocabulario.csv")
  expect_equal(voc$es[voc$grupo == "menu" & voc$clave == "parque"], "Uso de las viviendas")
  ids <- c("censo2021_no_principales_suma", "censo2021_no_principales", "censo2021_no_principales_nacional",
           "censo2021_consumo_espana", "censo2021_consumo_suma", "censo2021_consumo_territorios",
           "censo2021_consumo_viviendas", "censo2021_consumo_municipios")
  expect_true(all(ids %in% REFERENCIAS_USO$id))
  cortes <- leer_cortes_niveles(file.path("..", "..", "inventario", "cortes_web_niveles.csv"))
  juegos <- cortes[cortes$indicador %in% fila$codigo, ]
  expect_equal(nrow(juegos), 7L)
  expect_setequal(juegos$juego[juegos$indicador == "viviendas_vacias"], c("municipio", "provincia_ccaa"))
  expect_true(all(lengths(lapply(juegos$cortes, cortes_web)) == 6L))
})
