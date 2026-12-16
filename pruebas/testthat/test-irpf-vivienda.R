# Indicadores 45 a 49 (decisiones del autor, 16-dic-2026): viviendas a disposición, alquiladas como
# vivienda habitual y alquiladas para otros usos, rentabilidad bruta y alquiler medio declarados en el
# IRPF (AEAT). R/fuente_aeat_irpf_vivienda.R y R/derivados_irpf_vivienda.R, con páginas y cifras
# inventadas con la estructura de las de la AEAT. Ejecutar desde la raíz del proyecto:
# testthat::test_dir("pruebas/testthat")

leer_inventario_irpfviv <- function(f) {
  readr::read_csv(file.path("..", "..", "inventario", f), show_col_types = FALSE, col_types = readr::cols(.default = "c"))
}

# Página de la AEAT: título con la tabla y los filtros, una columna por etiqueta y una fila por territorio
# (nivel = sangría; NA, sin clase de sangría).
pagina_irpfviv <- function(tabla, filtros, columnas, filas) {
  titulo <- paste(c("Estadística de viviendas declaradas en el IRPF: 2024:", tabla,
                    if (length(filtros)) paste(paste0(names(filtros), ": ", unlist(filtros)), collapse = "\n,\n")), collapse = "\n")
  cab <- paste0('<th id="t_c', seq_along(columnas), '">', columnas, "</th>", collapse = "")
  cuerpo <- paste0(vapply(seq_along(filas), function(i) {
    f <- filas[[i]]
    div <- if (is.na(f$nivel)) '<div style="margin-left: 10px">' else paste0('<div class="depth_div_', f$nivel, '">')
    paste0('<tr><th id="t_f', i, '">', div, f$fila, "</div></th>",
           paste0('<td headers="t_c', seq_along(f$v), " t_f", i, '">', f$v, "</td>", collapse = ""), "</tr>")
  }, ""), collapse = "")
  paste0("<html><head><title>", titulo, "</title></head><body><table><thead><tr>",
         '<th id="t_cornerR0C0">Esquina</th>', cab, "</tr></thead>", cuerpo, "</table></body></html>")
}

# Cifras inventadas, coherentes: habitual del titular (H), alquiladas como habitual (A), para otros usos
# (O) y a disposición (D). España = Madrid + Comunitat Valenciana; esta, Alicante + Valencia.
IRPFVIV_PRUEBA <- tibble::tribble(
  ~fila,                   ~nivel, ~H,  ~A,  ~O, ~D,  ~alq, ~rent,
  "Total",                 0L,     600, 200, 20, 180, 700,  5.4,
  "Madrid, Comunidad de",  1L,     300, 100, 10, 90,  900,  4.8,
  "Madrid",                3L,     300, 100, 10, 90,  900,  4.8,
  "Comunitat Valenciana",  NA,     300, 100, 10, 90,  500,  6.0,
  "Alicante/Alacant",      3L,     100, 40,  6,  54,  450,  6.1,
  "Valencia/València", 3L,    200, 60,  4,  36,  550,  5.9
)
IRPFVIV_MUN_PRUEBA <- tibble::tribble(
  ~fila,                   ~nivel, ~H,  ~A, ~O, ~D, ~alq, ~rent,
  "Total",                 0L,     250, 100, 13, 37, 900, 5.0,
  "Madrid-28079",          4L,     200, 80, 8,  12, 1000, 4.8,
  "Alicante/Alacant-03014", 4L,    50,  20, 5,  25, 600,  5.5
)
COLS_SI <- c("Número de viviendas con valor catastral", "Viviendas arrendadas · Número viviendas arrendadas",
             "Viviendas arrendadas · Alquiler medio mensual", "Viviendas arrendadas · Rentabilidad bruta %")
num <- function(x) format(x, big.mark = ".", decimal.mark = ",", trim = TRUE)
pct <- function(x) sub(".", ",", sprintf("%.2f", x), fixed = TRUE)

paginas_irpfviv_prueba <- function(dir = tempfile()) {
  d <- file.path(dir, "2024"); dir.create(d, recursive = TRUE)
  uso <- IRPFVIV_PRUEBA[IRPFVIV_PRUEBA$fila != "Madrid", ]
  uso$nivel[uso$fila == "Madrid, Comunidad de"] <- 2L   # comunidad de una provincia: sin fila de provincia
  col_uso <- paste("Uso de la vivienda con valor catastral",
                   c("Viviendas con valor catastral · Número", "Vivienda habitual · Número",
                     "Vivienda habitual · %", "Arrendadas · Número", "Arrendadas · %",
                     "A disposición · Número", "A disposición · %",
                     "A disposición · Valor catastral medio"), sep = " · ")
  filas_uso <- lapply(seq_len(nrow(uso)), function(i) with(uso[i, ], {
    t <- H + A + O + D
    list(fila = fila, nivel = nivel, v = c(num(t), num(H), pct(100 * H / t), num(A + O), pct(100 * (A + O) / t), num(D),
                                           pct(100 * D / t), "50.000"))
  }))
  writeLines(pagina_irpfviv("Valor catastral y uso de las viviendas clasificadas por Comunidad autónoma y provincia",
                            list(), col_uso, filas_uso), file.path(d, "jrubik_uso.html"), useBytes = TRUE)
  alquiler <- function(tab, nombre, filtros, si, archivo) {
    cols <- if (si) COLS_SI else c(COLS_SI, "Número de viviendas a disposición")
    filas <- lapply(seq_len(nrow(tab)), function(i) with(tab[i, ], list(fila = fila, nivel = nivel, v = if (si)
      c(num(H + A), num(A), num(alq), num(rent)) else c(num(O + D), num(O), num(2 * alq), num(rent + 1), num(D)))))
    writeLines(pagina_irpfviv(nombre, filtros, cols, filas), file.path(d, archivo), useBytes = TRUE)
  }
  alquiler(IRPFVIV_PRUEBA, "Rentabilidad y precios de alquiler por Comunidad autónoma y provincia",
           list(`Vivienda habitual` = "Si"), TRUE, "jrubik_prov_si.html")
  alquiler(IRPFVIV_PRUEBA, "Rentabilidad y precios de alquiler por Comunidad autónoma y provincia",
           list(`Vivienda habitual` = "No"), FALSE, "jrubik_prov_no.html")
  alquiler(IRPFVIV_MUN_PRUEBA, "Rentabilidad y precios de alquiler como vivienda habitual para municipios de más de 20.000 habitantes",
           list(`Tramo de Población` = "Total", `Vivienda habitual` = "Si"), TRUE, "jrubik_mun_si.html")
  alquiler(IRPFVIV_MUN_PRUEBA, "Rentabilidad y precios de alquiler como vivienda habitual para municipios de más de 20.000 habitantes",
           list(`Tramo de Población` = "Total", `Vivienda habitual` = "No"), FALSE, "jrubik_mun_no.html")
  list.files(d, full.names = TRUE)
}
provincias_aeat_prueba <- tibble::tibble(provincia = c("03", "28", "46"), nombre_ine = c("Alicante", "Madrid", "Valencia/Valéncia"),
                                         nombre_aeat = c("Alicante", "Madrid, Comunidad de", "Valencia"))
ccaa_prueba <- tibble::tibble(codigo = c("10", "13"), nombre_ine = c("Comunitat Valenciana", "Madrid, Comunidad de"), nuts2 = NA)
territorios_irpfviv <- tibble::tibble(nivel = c("ccaa", "ccaa", "provincia", "provincia", "provincia", "municipio"),
                                      codigo = c("10", "13", "03", "28", "46", "28079"))

irpfviv_prueba <- function() {
  rutas <- paginas_irpfviv_prueba()
  aeat_irpfviv_ancho(aeat_irpfviv_codificar(aeat_irpfviv_leer(rutas), provincias_aeat_prueba, ccaa_prueba))
}

test_that("lectura: tipo de tabla, Sí y No, año de la carpeta y medidas de cada columna", {
  l <- aeat_irpfviv_leer(paginas_irpfviv_prueba())
  expect_setequal(unique(l$tabla), c("uso", "provincia", "municipio"))
  expect_true(all(l$anio == 2024L))
  expect_setequal(unique(l$habitual[l$tabla != "uso"]), c("si", "no"))
  expect_true(all(is.na(l$habitual[l$tabla == "uso"])))
  expect_setequal(unique(l$medida[l$tabla == "uso"]),
                  c("total", "habitual", "p_habitual", "arrendadas", "p_arrendadas", "disposicion", "p_disposicion"))
  expect_true("disposicion" %in% l$medida[l$tabla == "provincia" & l$habitual == "no"])
  expect_false("disposicion" %in% l$medida[l$tabla == "provincia" & l$habitual == "si"])
  expect_equal(aeat_irpfviv_medida(c("Viviendas arrendadas · m2 medios", "Otra cosa")), c("m2", NA))
})

test_that("códigos: municipios por su etiqueta, provincias con la parte antes de la barra y comunidades de una provincia", {
  a <- irpfviv_prueba()
  expect_setequal(a$geo_id[a$nivel == "municipio"], c("28079", "03014"))
  expect_setequal(a$geo_id[a$nivel == "provincia"], c("03", "28", "46"))
  expect_setequal(a$geo_id[a$nivel == "ccaa"], c("10", "13"))
  expect_equal(a$geo_id[a$nivel == "nacional"], "00")
  # Madrid: en la tabla de uso solo tiene fila de comunidad, que vale también para la provincia
  expect_equal(a$total_uso[a$nivel == "provincia" & a$geo_id == "28"], 500)
  expect_true(is.na(a$total_uso[a$nivel == "municipio"][1]))   # la tabla de uso no llega a los municipios
  l <- aeat_irpfviv_leer(paginas_irpfviv_prueba())
  l$fila[l$fila == "Comunitat Valenciana"] <- "Comunidad inventada"
  expect_error(aeat_irpfviv_codificar(l, provincias_aeat_prueba, ccaa_prueba), "Comunidad inventada")
})

test_that("armonizado: los tres % sobre las viviendas declaradas, con su número al lado, y la tabla larga es válida", {
  a <- irpfviv_prueba()
  f <- armonizar_irpf_vivienda(a, territorios_irpfviv, version = "v")
  v <- function(ind, geo, corte = "total") f$valor[f$indicador == ind & f$geo_id == geo & f$corte == corte]
  expect_equal(v("viviendas_a_disposicion", "00"), 18)
  expect_equal(v("viviendas_alquiladas_habitual", "00"), 20)
  expect_equal(v("viviendas_alquiladas_otros_usos", "00"), 2)
  expect_equal(v("viviendas_alquiladas_habitual", "28079"), 26.67)   # 80 / 300
  expect_equal(v("viviendas_alquiladas_habitual", "28079", "viviendas_irpf"), 80)
  expect_equal(v("rentabilidad_alquiler", "46"), 5.9)
  expect_equal(v("alquiler_mes_declarado", "28079"), 1000)
  expect_false("03014" %in% f$geo_id)   # fuera del seccionado de prueba
  expect_equal(sum(f$indicador == "rentabilidad_alquiler" & f$corte != "total"), 0L)
  expect_true(all(f$estado == "dato"))
  ind <- leer_inventario_irpfviv("indicadores.csv")
  expect_silent(validar_tabla_larga(f, ind, leer_inventario_irpfviv("fuentes.csv"), leer_inventario_irpfviv("vocabulario.csv")))
})

test_that("compuerta: referencias, la tabla de uso, «No» = otros usos + a disposición, territorios, SERPAVI y rangos", {
  a <- irpfviv_prueba()
  f <- armonizar_irpf_vivienda(a, territorios_irpfviv, version = "v")
  serpavi <- tibble::tibble(indicador = "alquiler_mes", nivel = c("provincia", "ccaa"), geo_id = c("28", "10"), anio = 2024L,
                            corte = "tipologia", grupo = "VC", valor = c(800, 300))
  ref <- tibble::tibble(nivel = "nacional", geo_id = "00", anio = 2024L, medida = c("disposicion", "arrendadas", "n_habitual", "alquiler"),
                        referencia = c(18, 22, 200, 700), detalle = medida)
  r <- comprobar_irpf_vivienda(a, f, serpavi, territorios_irpfviv, referencias = ref)
  expect_equal(r$calculado[r$id == "irpfviv_referencias"], c(18, 22, 200, 700))
  expect_equal(r$calculado[r$id == "irpfviv_uso"], 0)
  expect_equal(r$calculado[r$id == "irpfviv_no"], 0)
  expect_gt(r$calculado[r$id == "irpfviv_cobertura"], 0)          # pocos territorios en la prueba
  expect_equal(r$calculado[r$id == "irpfviv_territorios"], 1)     # 03014
  expect_equal(r$calculado[r$id == "irpfviv_serpavi"], 1)         # la CV: 500 / 300
  expect_equal(r$calculado[r$id == "irpfviv_rango"], 0)
  # una cifra de la tabla de uso que no reproducen las de alquiler
  a2 <- a
  a2$disposicion_uso[a2$nivel == "nacional"] <- 181
  r2 <- comprobar_irpf_vivienda(a2, f, serpavi, territorios_irpfviv, referencias = ref[0, ])
  expect_equal(r2$calculado[r2$id == "irpfviv_uso"], 1)
  refs <- leer_inventario_irpfviv("referencias_validacion.csv")
  expect_true(all(c("irpfviv_referencias", "irpfviv_uso", "irpfviv_no", "irpfviv_cobertura", "irpfviv_territorios",
                    "irpfviv_serpavi", "irpfviv_rango") %in% refs$id))
  expect_equal(nrow(IRPFVIV_REFERENCIAS), 14L)
})

test_that("web: mapas del menú «parque» sin sección, con el número de viviendas al lado y sin decimales", {
  a <- irpfviv_prueba()
  f <- armonizar_irpf_vivienda(a, territorios_irpfviv, version = "v")
  ind <- leer_inventario_irpfviv("indicadores.csv")
  s <- series_web(f, ind)
  expect_true(all(c("viviendas_a_disposicion", "viviendas_a_disposicion_numero", "rentabilidad_alquiler") %in% s$clave))
  cat <- catalogo_web(s)
  m <- mapas_web(cat, ind, leer_inventario_irpfviv("vocabulario.csv"))
  expect_equal(m$viviendas_a_disposicion$nivel_minimo, "municipio")
  expect_equal(m$viviendas_a_disposicion$menu, "parque")
  expect_equal(m$viviendas_a_disposicion$decimales, 1L)
  expect_equal(m$viviendas_alquiladas_otros_usos$al_lado, list(viviendas = "viviendas_alquiladas_otros_usos_numero"))
  expect_null(m$rentabilidad_alquiler$al_lado)
  expect_equal(m$alquiler_mes_declarado$menu, "alquiler")
  expect_equal(m$alquiler_mes_declarado$familia, "quedarse")
  expect_equal(m$alquiler_mes_declarado$decimales, 0L)
  man <- indicadores_manifiesto_web(cat, ind)
  expect_equal(man$viviendas_a_disposicion_numero$decimales, 0L)   # el número de viviendas, sin decimales
  expect_equal(man$viviendas_a_disposicion$decimales, 1L)
})

test_that("inventario: del 45 al 49, la fuente, el corte viviendas_irpf, los juegos de cortes y el calendario", {
  ind <- leer_inventario_irpfviv("indicadores.csv")
  cod <- c("viviendas_a_disposicion", "viviendas_alquiladas_habitual", "viviendas_alquiladas_otros_usos",
           "rentabilidad_alquiler", "alquiler_mes_declarado")
  expect_equal(ind$id[match(cod, ind$codigo)], c("45", "46", "47", "48", "49"))
  expect_true(all(ind$fuentes[match(cod, ind$codigo)] == "aeat_irpf_vivienda"))
  expect_equal(unname(IRPFVIV_INDICADORES), cod)
  fu <- leer_inventario_irpfviv("fuentes.csv")
  expect_equal(fu$indicadores[fu$id == "aeat_irpf_vivienda"], "45;46;47;48;49")
  voc <- leer_inventario_irpfviv("vocabulario.csv")
  expect_true("viviendas_irpf" %in% voc$clave[voc$grupo == "corte"])
  expect_equal(voc$clave[voc$grupo == "viviendas_irpf"], "numero")
  cn <- leer_inventario_irpfviv("cortes_web_niveles.csv")
  for (k in cod) expect_setequal(cn$juego[cn$indicador == k], c("municipio", "provincia_ccaa"))
  cal <- leer_inventario_irpfviv("calendario_fuentes.csv")
  expect_equal(cal$objetivos[cal$id == "aeat_irpf_vivienda"], "fichero_aeat_irpf_vivienda")
})
