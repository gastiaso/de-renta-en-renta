# Indicadores 32 (renovar o mudarse; R/derivados_renovar.R) y 33 (años de ahorro para la entrada;
# R/derivados_compraventa.R), y las cifras de al lado del 32 en la web (R/web_exportar.R), con datos
# inventados. Decisiones del autor, 1-dic-2026.
# Ejecutar desde la raíz del proyecto: testthat::test_dir("pruebas/testthat")

REFERENCIAS_PRUEBA <- readr::read_csv(file.path("..", "..", "inventario", "referencias_validacion.csv"),
                                     show_col_types = FALSE, col_types = readr::cols(.default = "c"))

# IPVA por antigüedad del contrato: Madrid (28) y su comunidad (13), y España; sin País Vasco (01).
ipva_prueba <- function(nuevo28 = c(100, 110, 121), existente28 = c(100, 102, 104.04)) {
  serie <- function(nivel, geo_id, tabla, contrato, indice) {
    variacion <- c(NA, round(100 * (indice[-1] / indice[-length(indice)] - 1), 1))
    dplyr::bind_rows(
      tibble::tibble(nivel = nivel, geo_id = geo_id, territorio = geo_id, tipologia = "total", contrato = contrato,
                     anio = 2021:2023, medida = "indice", valor = indice, tabla = tabla),
      tibble::tibble(nivel = nivel, geo_id = geo_id, territorio = geo_id, tipologia = "total", contrato = contrato,
                     anio = 2021:2023, medida = "variacion", valor = variacion, tabla = tabla))
  }
  dplyr::bind_rows(
    serie("provincia", "28", "59005", "nuevo", nuevo28),
    serie("provincia", "28", "59005", "existente", existente28),
    serie("ccaa", "13", "59004", "nuevo", c(100, 108, 115)),
    serie("ccaa", "13", "59004", "existente", c(100, 101, 103)),
    serie("nacional", "00", "59004", "nuevo", c(100, 105, 110)),
    serie("nacional", "00", "59004", "existente", c(100, 102, 104)),
    # la España de la tabla de provincias no cuenta (cada nivel, desde su tabla)
    serie("nacional", "00", "59005", "nuevo", c(100, 999, 999)),
    serie("nacional", "00", "59005", "existente", c(100, 999, 999)),
    # el total no entra
    serie("provincia", "28", "59058", "total", c(100, 104, 108)))
}

serpavi_prueba <- function() {
  f <- function(geo_id, nivel, valor, estado = "dato", grupo = "VC", anio = 2021L) {
    tibble::tibble(geo_id = geo_id, nivel = nivel, anio = anio, indicador = "alquiler_mes", corte = "tipologia",
                   grupo = grupo, valor = valor, estado = estado, fuente = "mivau_serpavi", geo_ref = "2021", version = "v")
  }
  dplyr::bind_rows(
    f("2807901001", "sc", 500.04),                       # redondeado como se publica: 500
    f("2807901002", "sc", NA, "secreto"),
    f("0100101001", "sc", 400),                          # País Vasco: sin IPVA
    f("2807901001", "sc", 900, grupo = "VU"),            # la unifamiliar no entra
    f("2807901001", "sc", 700, anio = 2024L),            # otro año no entra
    f("28079", "municipio", 600, "estimado"),
    f("13", "ccaa", 650))
}

test_that("32: renovar y mudarse desde el alquiler de 2021 con el IPVA de su provincia", {
  r <- armonizar_renovar_mudarse(serpavi_prueba(), ipva_prueba(), version = "v")
  expect_named(r, COLUMNAS_TABLA_LARGA)
  expect_setequal(unique(r$anio), 2022:2023)
  v <- function(geo, anio, corte, grupo) r$valor[r$geo_id == geo & r$anio == anio & r$corte == corte & r$grupo == grupo]
  e <- function(geo, anio) unique(r$estado[r$geo_id == geo & r$anio == anio])
  expect_equal(v("2807901001", 2023, "contrato", "existente"), 500 * 1.0404)
  expect_equal(v("2807901001", 2023, "contrato", "nuevo"), 500 * 1.21)
  expect_equal(v("2807901001", 2023, "total", "total"), 500 * (1.21 - 1.0404))
  expect_equal(v("2807901001", 2022, "total", "total"), 500 * (1.10 - 1.02))
  # el municipio, con los índices de su provincia y el estado de su alquiler
  expect_equal(v("28079", 2022, "contrato", "nuevo"), 600 * 1.10)
  expect_equal(e("28079", 2022), "estimado")
  # la comunidad, con los suyos
  expect_equal(v("13", 2023, "total", "total"), 650 * (1.15 - 1.03))
  # secreto sigue secreto; sin IPVA, ausente; sin valor en los dos
  expect_equal(e("2807901002", 2022), "secreto")
  expect_equal(e("0100101001", 2023), "ausente")
  expect_true(all(is.na(r$valor[r$geo_id %in% c("2807901002", "0100101001")])))
  expect_equal(sum(r$geo_id == "2807901001"), 6L)   # sin la unifamiliar ni otros años
})

test_that("32: compuerta (enlace, términos, estado, cobertura y mudarse más barato)", {
  s <- serpavi_prueba(); i <- ipva_prueba()
  r <- armonizar_renovar_mudarse(s, i, version = "v")
  c <- comprobar_renovar_mudarse(r, s, i)
  expect_true(all(c$calculado[c$id %in% c("renovar_terminos", "renovar_estado", "renovar_cobertura")] < 1e-9))
  expect_lt(max(c$calculado[c$id == "renovar_enlace"]), 0.2)
  expect_equal(c$calculado[c$id == "renovar_nuevo_menor"], 0)
  expect_silent(validar_referencias(c, REFERENCIAS_PRUEBA))
  # una cifra tocada, un estado cambiado y una sección que se pierde
  mal <- r
  mal$valor[mal$geo_id == "2807901001" & mal$anio == 2022 & mal$corte == "total"] <- 1
  mal$estado[mal$geo_id == "28079" & mal$anio == 2023 & mal$grupo == "nuevo"] <- "dato"
  mal <- mal[!(mal$geo_id == "2807901001" & mal$anio == 2023 & mal$corte == "total"), ]
  c2 <- comprobar_renovar_mudarse(mal, s, i)
  expect_gt(max(c2$calculado[c2$id == "renovar_terminos" & c2$anio == 2022]), 1)
  expect_equal(c2$calculado[c2$id == "renovar_estado" & c2$anio == 2023], 1)
  expect_equal(c2$calculado[c2$id == "renovar_cobertura" & c2$anio == 2023], 1)
  # contratos nuevos por debajo de los existentes: alerta por provincia y año
  i2 <- ipva_prueba(nuevo28 = c(100, 101, 102))
  c3 <- comprobar_renovar_mudarse(armonizar_renovar_mudarse(s, i2, version = "v"), s, i2)
  expect_equal(sort(c3$anio[c3$id == "renovar_nuevo_menor"]), 2022:2023)
  expect_match(c3$detalle[c3$id == "renovar_nuevo_menor"][1], "provincia 28")
  # índices repetidos en una tabla: se detiene
  expect_error(renovar_factores_ipva(dplyr::bind_rows(i, i[1, ])), "repetidos")
})

transacciones_prueba <- tibble::tibble(
  geo_id = c("00", "28", "31", "28"), nivel = c("nacional", "provincia", "provincia", "provincia"),
  anio = c(2024L, 2024L, 2019L, 2025L), indicador = "valor_escriturado_vivienda", corte = "total", grupo = "total",
  valor = c(200000.04, 300000, 150000, 320000), estado = "dato", fuente = "mivau_transacciones", geo_ref = "2021",
  version = "2026-11-23")
renta_prueba <- tibble::tibble(nivel = c("nacional", "provincia", "provincia", "municipio"), geo_id = c("00", "28", "31", "28079"),
                               anio = c(2024L, 2024L, 2019L, 2024L), renta = c(40000, 50000, NA, 45000),
                               e_renta = c("estimado", "dato", "ausente", "dato"))

test_that("33: años de ahorro con el valor escriturado y la renta del mismo año", {
  expect_equal(c(ENTRADA_COMPRA, GASTOS_COMPRA, AHORRO_HOGAR), c(0.2, 0.1, 0.2))
  a <- armonizar_anios_ahorro(transacciones_prueba, renta_prueba, version_renta = "2026-11-30")
  expect_named(a, COLUMNAS_TABLA_LARGA)
  expect_equal(nrow(a), 3L)   # sin 2025 (sin renta) ni municipios
  expect_equal(a$valor[a$geo_id == "00"], 0.3 * 200000 / (0.2 * 40000))
  expect_equal(a$estado[a$geo_id == "00"], "estimado")
  expect_equal(a$valor[a$geo_id == "28"], 9)
  expect_true(is.na(a$valor[a$geo_id == "31"]))
  expect_equal(a$estado[a$geo_id == "31"], "ausente")
  expect_equal(unique(a$version), "2026-11-30")
  # con otro ahorro, proporcional a 1 / ahorro (lo que hace la web)
  b <- armonizar_anios_ahorro(transacciones_prueba, renta_prueba, ahorro = 0.1)
  expect_equal(b$valor[b$geo_id == "28"], 18)
})

test_that("33: compuerta (supuestos, términos, estado y rango)", {
  a <- armonizar_anios_ahorro(transacciones_prueba, renta_prueba)
  c <- comprobar_anios_ahorro(a, transacciones_prueba, renta_prueba)
  expect_true(all(c$calculado[c$id != "ahorro_rango_detalle"] < 1e-9))
  expect_false("ahorro_rango_detalle" %in% c$id)
  expect_silent(validar_referencias(c, REFERENCIAS_PRUEBA))
  mal <- a
  mal$valor[mal$geo_id == "28"] <- 99
  c2 <- comprobar_anios_ahorro(mal, transacciones_prueba, renta_prueba)
  expect_gt(c2$calculado[c2$id == "ahorro_terminos"], 1)
  expect_equal(c2$calculado[c2$id == "ahorro_rango"], 1)
  expect_equal(c2$detalle[c2$id == "ahorro_rango_detalle"], "provincia 28: 99.0 años")
  # la entrada debe ser lo que el 17 deja sin financiar
  c3 <- comprobar_anios_ahorro(a, transacciones_prueba, renta_prueba, entrada = 0.25)
  expect_equal(c3$calculado[c3$id == "ahorro_supuestos"], 1)
})

test_that("web: las cifras de al lado del 32 van como series propias y el mapa las lleva en al_lado", {
  jer <- tibble::tibble(seccion = "2807901001", distrito = "2807901", municipio = "28079", provincia = "28", ccaa = "13")
  r <- armonizar_renovar_mudarse(serpavi_prueba(), ipva_prueba(), version = "v")
  ind <- tibble::tibble(id = c(8, 10, 32), codigo = c("alquiler_mes", "var_alquiler", "renovar_mudarse"),
                        unidad_es = c("€ por mes", "% de variación anual", "€ al mes de diferencia"),
                        nucleo_v01 = FALSE, cortes_web = c("350;425", "0;1;2", "35;45;55"), escala_web = NA,
                        familia_alquiler = "quedarse")
  # el 10 también tiene corte contrato, pero sus grupos no se exportan
  var10 <- tibble::tibble(geo_id = "28", nivel = "provincia", anio = 2023L, indicador = "var_alquiler", corte = "contrato",
                          grupo = "nuevo", valor = 10, estado = "dato", fuente = "ine_ipva", geo_ref = "2021", version = "v")
  s <- series_web(dplyr::bind_rows(r, var10), ind)
  expect_setequal(unique(s$clave), c("renovar_mudarse", "renovar_mudarse_existente", "renovar_mudarse_nuevo"))
  cat <- catalogo_web(s)
  man <- indicadores_manifiesto_web(cat, ind)
  expect_null(man$renovar_mudarse$variantes)
  expect_null(man$renovar_mudarse_nuevo$por_defecto)
  expect_equal(man$renovar_mudarse_nuevo$grupo, "nuevo")
  mapas <- mapas_web(cat, ind)
  expect_equal(mapas$renovar_mudarse$al_lado, list(renovar = "renovar_mudarse_existente", mudarse = "renovar_mudarse_nuevo"))
  expect_equal(mapas$renovar_mudarse$decimales, 0L)
  # sin sus series, el mapa no las anuncia
  mapas2 <- mapas_web(catalogo_web(s[s$clave == "renovar_mudarse", ]), ind)
  expect_null(mapas2$renovar_mudarse$al_lado)
})

test_that("web: el 33 se calcula en el navegador con el ahorro elegido", {
  ind <- tibble::tibble(id = 33, codigo = "anios_ahorro_entrada", unidad_es = "años", nucleo_v01 = FALSE,
                        cortes_web = "4;4.5;5;5.5;6.5;8", escala_web = NA, familia_alquiler = NA)
  a <- armonizar_anios_ahorro(transacciones_prueba, renta_prueba)
  mapas <- mapas_web(catalogo_web(series_web(a, ind)), ind)
  expect_equal(mapas$anios_ahorro_entrada$formula, "ahorro_a_anios")
  expect_equal(mapas$anios_ahorro_entrada$base, "anios_ahorro_entrada")
  expect_equal(mapas$anios_ahorro_entrada$nivel_minimo, "provincia")
  expect_equal(mapas$anios_ahorro_entrada$decimales, 1L)
})
