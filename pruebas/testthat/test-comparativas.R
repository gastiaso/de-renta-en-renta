# Comparativas europeas (indicadores 56 a 59; 18-dic-2026): R/fuente_ine_ecv_jovenes.R, R/fuente_eurostat_juventud.R
# y R/fuente_ocde_vivienda_social.R, con datos inventados

# Ficheros D, H y R inventados de una ola; `rb082` = FALSE quita la edad en la entrevista (olas hasta 2020)
ecv_jovenes_csv <- function(dir, anio, rb082 = TRUE) {
  yy <- sprintf("%02d", anio %% 100)
  d <- tibble::tibble(DB010 = anio, DB030 = c(101, 102), DB040 = c("ES30", "ES61"))
  h <- tibble::tibble(HB030 = c(101, 102), HB050 = 2, HB060 = anio, HH021 = c(3, 1))
  r <- tibble::tibble(RB010 = anio, RB030 = c(10101, 10102, 10103, 10201, 10202),
                      RB050 = c(100, 100, 100, 300, 300), RB070 = c(3, 1, 1, 1, 4), RB080 = c(1990, 1960, 1962, 2000, 1970),
                      RB082 = c(40, 65, 63, 25, 55), RB220 = c("10102", NA, NA, NA, NA), RB230 = c("10103", NA, NA, "10202", NA))
  if (!rb082) r$RB082 <- NULL
  rutas <- file.path(dir, sprintf("esudb%s%s.csv", yy, c("d", "h", "r")))
  readr::write_csv(d, rutas[1]); readr::write_csv(h, rutas[2]); readr::write_csv(r, rutas[3])
  rutas
}

test_that("el lector de la ECV de los jóvenes: edad en la entrevista, edad rehecha, padres en el hogar y tenencia", {
  dir <- tempfile("ecv_"); dir.create(dir); on.exit(unlink(dir, recursive = TRUE))
  x25 <- leer_ine_ecv_jovenes(ecv_jovenes_csv(dir, 2025))
  expect_equal(x25$edad, c(40L, 65L, 63L, 25L, 55L))                     # RB082 cuando la ola la trae
  expect_equal(x25$con_padres, c(TRUE, FALSE, FALSE, TRUE, FALSE))        # RB220 o RB230
  expect_equal(x25$tenencia_eurostat, c("RENT_MKT", "RENT_MKT", "RENT_MKT", "OWN_NL", "OWN_NL"))
  expect_equal(unique(x25$id_hogar), c("101", "102"))
  x19 <- leer_ine_ecv_jovenes(ecv_jovenes_csv(dir, 2019, rb082 = FALSE))
  # 2019 − 1990 − 1 (nacido en el tercer trimestre, entrevista en el segundo) = 28; 2019 − 2000 = 19
  expect_equal(x19$edad, c(28L, 59L, 57L, 19L, 48L))
})

test_that("tenencia y jóvenes con sus padres: porcentajes ponderados de España y de cada comunidad", {
  x <- tibble::tibble(anio = 2025L, id_persona = as.character(1:6), id_hogar = c("1", "1", "2", "3", "3", "4"),
                      region = c("ES30", "ES30", "ES30", "ES61", "ES61", "ES61"), peso = c(1, 1, 2, 1, 1, 4),
                      tenencia_eurostat = c("RENT_MKT", "RENT_MKT", "OWN_NL", "RENT_FR", "RENT_FR", NA),
                      edad = c(20L, 50L, 30L, 26L, 60L, 33L), con_padres = c(TRUE, FALSE, FALSE, TRUE, FALSE, TRUE))
  t <- calcular_tenencia_ecv(x)
  es <- t[t$ambito == "ES", ]
  expect_equal(es$valor[es$grupo == "RENT"], 100 * 4 / 6)                 # sin tenencia, fuera del denominador
  expect_equal(es$valor[es$grupo == "RENT_MKT"], 100 * 2 / 6)
  expect_equal(t$valor[t$ambito == "ES61" & t$grupo == "RENT_FR"], 100)
  expect_equal(t$n_personas[t$ambito == "ES" & t$grupo == "RENT"], 5L)
  j <- calcular_jovenes_padres_ecv(x)
  tot <- j[j$ambito == "ES" & j$corte == "total", ]
  expect_equal(tot$grupo, "Y18-34")
  expect_equal(tot$valor, 100 * (1 + 1 + 4) / (1 + 2 + 1 + 4))            # 18 a 34: personas 1, 3, 4 y 6
  expect_equal(j$valor[j$ambito == "ES" & j$grupo == "Y18-24"], 100)
  expect_equal(j$valor[j$ambito == "ES30" & j$grupo == "Y25-34"], 0)
})

test_that("compuerta de España frente a Eurostat: los jóvenes, con un id para las olas sin edad en la entrevista", {
  tenencia <- tibble::tibble(anio = 2025L, ambito = "ES", corte = "tenencia", grupo = c("RENT_MKT", "OWN_NL"), valor = c(17.41, 45.5))
  jovenes <- tibble::tibble(anio = c(2020L, 2021L), ambito = "ES", corte = "total", grupo = "Y18-34", valor = c(65.2, 64.4))
  eu_t <- tibble::tibble(geo = "ES", tenencia = c("RENT_MKT", "OWN_NL"), anio = 2025L, valor = c(17.4, 45.5))
  eu_j <- tibble::tibble(geo = "ES", edad = "Y18-34", sexo = "T", anio = c(2020L, 2021L), valor = c(65.5, 64.5))
  c1 <- comprobar_juventud_tenencia(tenencia, jovenes, eu_t, eu_j)
  expect_equal(c1$id, c("alquiler_es_eurostat", "alquiler_es_eurostat", "jovenes_es_eurostat_rehecha", "jovenes_es_eurostat"))
  expect_equal(c1$referencia, c(17.4, 45.5, 65.5, 64.5))
  expect_error(comprobar_juventud_tenencia(tenencia, jovenes, eu_t, eu_j[2, ]), "no publica todav")
  ref <- readr::read_csv(file.path("..", "..", "inventario", "referencias_validacion.csv"), show_col_types = FALSE)
  ids <- c("alquiler_es_eurostat", "jovenes_es_eurostat", "jovenes_es_eurostat_rehecha", "comparativas_referencias")
  expect_equal(ref$tipo[match(ids, ref$id)], c("bloqueo", "bloqueo", "alerta", "bloqueo"))
  expect_equal(leer_tolerancia(ref$tolerancia[match(ids, ref$id)]), c(0.1, 0.5, 1, 0.1))
})

test_that("tabla larga: España (00) y comunidades; lo que EU-SILC no deja publicar, secreto; comunidad × edad con tres olas", {
  ccaa <- tibble::tibble(codigo = c("13", "01"), nuts2 = c("ES30", "ES61"))
  anual <- tibble::tibble(anio = 2025L, ambito = c("ES", "ES30", "ES61", "ES", "ES30"), corte = c("total", "total", "total", "edad", "edad"),
                          grupo = c("Y18-34", "Y18-34", "Y18-34", "Y25-34", "Y25-34"), valor = c(68.7, 70.1, 55, 50.2, 49),
                          n_personas = c(9000L, 800L, 12L, 5000L, 400L), n_hogares = 1L, peso = 1)
  agrupada <- tibble::tibble(region = c("ES30", "ES61"), corte = "edad", grupo = "Y25-34", valor = c(48, 51), n_personas = c(1100L, 900L),
                             n_hogares = 1L, anio_inicio = 2023L, anio_fin = 2025L)
  l <- armonizar_jovenes_padres(anual, agrupada, ccaa, version = "2026-12-18")
  expect_equal(nrow(l), 6L)                                              # la comunidad × edad de una ola no entra
  expect_equal(l$geo_id[l$nivel == "nacional"], c("00", "00"))
  expect_equal(l$grupo[l$corte == "total"], rep("total", 3))
  expect_equal(l$estado[l$geo_id == "01" & l$corte == "total"], "secreto")
  expect_true(is.na(l$valor[l$geo_id == "01" & l$corte == "total"]))
  expect_equal(l$valor[l$geo_id == "13" & l$corte == "edad"], 48)          # del trienio, no de la ola
  expect_equal(unique(l$indicador), "jovenes_con_padres")
  expect_error(armonizar_poblacion_alquiler(mutate(anual, ambito = "ES99"), ccaa, "x"), "sin comunidad")
  e <- armonizar_edad_emancipacion(tibble::tibble(geo = c("ES", "ES", "FR"), sexo = c("T", "M", "T"), anio = 2025L,
                                                  valor = c(30.2, 31, 23.5)), "v")
  expect_equal(e[c("geo_id", "valor", "corte", "grupo")], tibble::tibble(geo_id = "00", valor = 30.2, corte = "total", grupo = "total"))
  o <- armonizar_vivienda_social_alquiler(tibble::tibble(geo = c("ES", "NL"), valor = c(1.1349, 34.1), anio = c(2019L, 2022L)), "v")
  expect_equal(c(o$valor, o$anio), c(1.13, 2019))
})

test_that("lectura de las comparativas: cifras publicadas frente a lo leído de cada tabla", {
  emancipacion <- tibble::tibble(geo = c("ES", "EU27_2020"), sexo = "T", anio = 2025L, valor = c(30.2, 26.3))
  jovenes <- tibble::tibble(geo = "ES", edad = c("Y18-34", "Y25-34"), sexo = "T", anio = 2025L, valor = c(68.7, 50.2))
  tenencia <- tibble::tibble(geo = c("ES", "ES", "EU27_2020"), tenencia = c("RENT", "RENT_MKT", "RENT"), anio = 2025L, valor = c(26.4, 17.4, 31.5))
  ocde <- tibble::tibble(geo = c("ES", "EU_OCDE", "OCDE"), valor = c(1.13, 7.99, 7.07), anio = c(2019L, NA, NA))
  c1 <- comprobar_referencias_comparativas(emancipacion, jovenes, tenencia, ocde)
  expect_equal(c1$calculado, c1$referencia)
  ocde$valor[1] <- 1.5
  c2 <- comprobar_referencias_comparativas(emancipacion, jovenes, tenencia, ocde)
  expect_equal(c2$detalle[c2$calculado != c2$referencia], "PH4.2 ES total")
})

test_that("los países de la OCDE pasan a códigos de Eurostat con inventario/ocde_paises.csv", {
  p <- leer_ocde_paises(file.path("..", "..", "inventario", "ocde_paises.csv"))
  expect_equal(p$geo[match(c("Spain", "Greece", "United Kingdom"), p$nombre_ocde)], c("ES", "EL", "UK"))
  expect_false(anyDuplicated(p$nombre_ocde) > 0)
})
