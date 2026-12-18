# Comparativas europeas en la sección «Sobrecarga» (indicadores 56 a 59; decisiones del autor del 18-dic-2026):
# cuatro medidas más del selector «Medida», con su mapa de Europa, su escalera y, salvo la vivienda social, la serie de
# España y de la UE-27. Cada vista lleva `medida` (alquiler, jovenes, emancipacion o vivienda_social) y cada medida su
# bloque en sobrecarga.json (datos[[medida]]), como la pobreza tras la vivienda (R/web_sobrecarga.R):
#   - alquiler (58): personas que viven de alquiler (ilc_lvho02, RENT), cada ola de la ECV con cifra de Eurostat; por
#     tenencia, la última ola, también las comunidades (la ECV de ese año; reproduce a Eurostat, R/fuente_ine_ecv_jovenes.R);
#   - jovenes (57): personas de 18 a 34 años que viven con su padre o su madre (ilc_lvps08), cada ola; por edad, la
#     última ola, con las comunidades del último trienio de olas (`olas` en la vista);
#   - emancipacion (56): edad media de emancipación (yth_demo_030, Eurostat con la EPA), solo por país, los años de las
#     olas de la ECV; sin comunidades ni desgloses;
#   - vivienda_social (59): viviendas sociales en alquiler sobre el parque (OCDE PH4.2), una sola vista con el último año
#     de cada país (`a` en cada fila); referencias, las medias de la OCDE (EU_OCDE y OCDE); sin serie.
# España sale de la ECV donde la hay (con su muestra) y, si no, de Eurostat o de la OCDE. Solo los países con geometría
# NUTS en alguna versión (el Reino Unido, fuera si no la tiene).

COMPARATIVAS_WEB <- list(
  alquiler = list(indicador = 58L, codigo = "poblacion_alquiler", tabla = "ilc_lvho02", fuente = "eurostat_ilc_lvho02",
                  unidad = "pc", total = "RENT", corte = "tenencia", grupos = c("RENT_MKT", "RENT_FR", "OWN_L", "OWN_NL")),
  jovenes = list(indicador = 57L, codigo = "jovenes_con_padres", tabla = "ilc_lvps08", fuente = "eurostat_ilc_lvps08",
                 unidad = "pc", total = "Y18-34", corte = "edad", grupos = c("Y18-24", "Y25-29", "Y25-34")),
  emancipacion = list(indicador = 56L, codigo = "edad_emancipacion", tabla = "yth_demo_030", fuente = "eurostat_yth_demo_030",
                      unidad = "anios", total = "T", corte = NULL, grupos = character()),
  vivienda_social = list(indicador = 59L, codigo = "vivienda_social_alquiler", tabla = "PH4.2", fuente = "ocde_vivienda_social",
                         unidad = "pc", total = "total", corte = NULL, grupos = character())
)
REFERENCIAS_OCDE <- c("EU_OCDE", "OCDE")
SERIES_COMPARATIVAS <- list(ES_TOTAL = c(geo = "ES"), EU27_TOTAL = c(geo = "EU27_2020"))

# Cifras de la fuente de cada medida en una sola forma: geo, anio, grupo («total» o el del corte), valor, bandera.
# `fuentes`: list(alquiler = eurostat_tenencia, jovenes = eurostat_jovenes, emancipacion = eurostat_emancipacion,
# vivienda_social = ocde_vivienda_social).
fuente_comparativa <- function(medida, fuentes) {
  conf <- COMPARATIVAS_WEB[[medida]]
  d <- fuentes[[medida]]
  x <- switch(medida,
    alquiler = transmute(d, geo, anio, grupo = tenencia, valor, bandera),
    jovenes = d |> filter(sexo == "T") |> transmute(geo, anio, grupo = edad, valor, bandera),
    emancipacion = d |> filter(sexo == "T") |> transmute(geo, anio, grupo = sexo, valor, bandera),
    vivienda_social = d |> filter(!is.na(geo), nzchar(geo)) |> transmute(geo, anio, grupo = "total", valor, bandera = NA_character_))
  x |>
    mutate(grupo = if_else(grupo == conf$total, "total", grupo), bandera = as.character(bandera)) |>
    filter(!is.na(valor))
}

# Cifras de la ECV de una medida (tenencia_ecv o jovenes_padres_ecv): el total (grupo de conf$total), «total».
ecv_comparativa <- function(medida, d) {
  if (is.null(d)) return(NULL)
  d |> mutate(grupo = if_else(corte == "total", "total", grupo))
}

# Una vista: países de la fuente con geometría (`paises`), sus referencias (UE-27, o las medias de la OCDE), España
# (de la ECV con su muestra si `anual`; si no, de la fuente) y las comunidades (la ola del año; con edad, el último
# trienio de `agrupada`). Columnas de COLUMNAS_VISTA_SOBRECARGA y `a` (año de la cifra de cada país de la OCDE).
vista_comparativa <- function(medida, fuente, anual, agrupada, corte, grupo, anio, paises) {
  conf <- COMPARATIVAS_WEB[[medida]]
  g <- if (corte == "total") "total" else grupo
  ocde <- medida == "vivienda_social"
  e <- fuente[fuente$grupo == g & (ocde | fuente$anio == anio), ]
  desde_fuente <- function(d, bloque, nivel) {
    d |> transmute(geo, nivel = nivel, bloque = bloque, valor, fuente = conf$fuente, tabla = conf$tabla, bandera,
                   n = NA_integer_, hogares = NA_integer_, fiabilidad = NA_character_,
                   a = if (ocde) as.integer(anio) else NA_integer_)
  }
  desde_ine <- function(d, geo, bloque, nivel) {
    d |> transmute(geo = geo, nivel = nivel, bloque = bloque, valor, fuente = "ine_ecv", tabla = NA_character_,
                   bandera = NA_character_, n = n_personas, hogares = n_hogares, fiabilidad = fiabilidad_eusilc(n_personas),
                   a = NA_integer_)
  }
  referencias <- if (ocde) REFERENCIAS_OCDE else "EU27_2020"
  europa <- e[es_pais_eurostat(e$geo) & e$geo != "ES" & e$geo %in% paises, ]
  if (is.null(anual)) {
    espana <- desde_fuente(e[e$geo == "ES", ], "referencia", NA_integer_)
    comunidades <- NULL
  } else {
    a <- anual[anual$anio == anio, ]
    espana <- desde_ine(a[a$ambito == "ES" & a$grupo == g & (corte == "total" | a$corte == corte), ], "ES", "referencia", NA_integer_)
    com <- if (corte == "total" || is.null(agrupada)) {
      a[a$ambito != "ES" & a$grupo == g & (corte == "total" | a$corte == corte), ]
    } else {
      agrupada[agrupada$corte == corte & agrupada$grupo == g, ] |> rename(ambito = region)
    }
    comunidades <- desde_ine(com, com$ambito, "comunidad", 2L)
  }
  bind_rows(desde_fuente(europa, "europa", 0L), desde_fuente(e[e$geo %in% referencias, ], "referencia", NA_integer_),
            espana, comunidades) |>
    mutate(valor = if_else(!is.na(fiabilidad) & fiabilidad == "no publicable", NA_real_, valor)) |>
    arrange(is.na(valor), desc(valor)) |>
    mutate(puesto = if_else(is.na(valor), NA_integer_, row_number())) |>
    select(all_of(c(COLUMNAS_VISTA_SOBRECARGA, "a")))
}

# Años del mapa de una medida: los de las olas de la ECV (`olas`) con cifra de España en la fuente; la vivienda social,
# el último año de los países de la OCDE.
anios_comparativa <- function(medida, fuente, olas) {
  if (medida == "vivienda_social") return(max(fuente$anio[!fuente$geo %in% REFERENCIAS_OCDE], na.rm = TRUE))
  sort(intersect(olas, unique(fuente$anio[fuente$geo == "ES" & fuente$grupo == "total"])))
}

# Vistas de una medida: el total de cada año y cada grupo de su corte la última ola. `olas` en las vistas cuyas
# comunidades salen del último trienio.
vistas_comparativa <- function(medida, fuente, anual, agrupada, olas, paises) {
  conf <- COMPARATIVAS_WEB[[medida]]
  anios <- anios_comparativa(medida, fuente, olas)
  if (!length(anios)) stop("Sin a\u00f1os con cifra de Espa\u00f1a para la comparativa ", medida, call. = FALSE)
  ultimo <- max(anios)
  totales <- lapply(anios, function(a) {
    list(clave = paste(medida, "total", a, sep = "-"), medida = medida, corte = "total", grupo = "total", anio = a,
         filas = vista_comparativa(medida, fuente, anual, agrupada, "total", "total", a, paises))
  })
  desgloses <- lapply(conf$grupos, function(g) {
    v <- list(clave = paste(medida, conf$corte, g, ultimo, sep = "-"), medida = medida, corte = conf$corte, grupo = g,
              anio = ultimo, filas = vista_comparativa(medida, fuente, anual, agrupada, conf$corte, g, ultimo, paises))
    if (!is.null(agrupada)) v$olas <- c(unique(agrupada$anio_inicio), unique(agrupada$anio_fin))
    v
  })
  vistas <- Filter(function(v) nrow(v$filas) > 0, c(totales, desgloses))
  lapply(vistas, function(v) c(v, list(nuts = unname(version_nuts(v$anio)))))
}

# Serie de España y de la UE-27 de la fuente (total), desde el primer año publicado de cualquiera de las dos.
serie_comparativa <- function(fuente) {
  filas <- lapply(SERIES_COMPARATIVAS, function(s) fuente[fuente$geo == s[["geo"]] & fuente$grupo == "total", ])
  anios <- seq(min(unlist(lapply(filas, `[[`, "anio"))), max(fuente$anio))
  list(anios = anios,
       valores = lapply(filas, function(d) d$valor[match(anios, d$anio)]),
       marcas = lapply(filas, function(d) d$bandera[match(anios, d$anio)]))
}

# Bloque de una medida en sobrecarga.json: indicador, unidad (pc o anios), tabla y fuente, años del mapa, ola de los
# desgloses, olas (anuales y, con edad, el último trienio), cortes (cortes_web del indicador), grupos del mapa, España
# por grupo cada ola (ECV, con su muestra) y la serie de España y de la UE-27 (salvo la vivienda social).
datos_comparativa_web <- function(medida, fuente, anual, agrupada, vistas, indicadores) {
  conf <- COMPARATIVAS_WEB[[medida]]
  totales <- Filter(function(v) v$corte == "total", vistas)
  anios <- sort(unique(vapply(totales, `[[`, 0L, "anio")))
  esp <- if (!is.null(anual)) anual[anual$ambito == "ES" & anual$corte != "total", ]
  grupos_mapa <- if (length(conf$grupos)) stats::setNames(list(I(conf$grupos)), conf$corte) else stats::setNames(list(), character())
  serie <- if (medida != "vivienda_social") serie_comparativa(fuente)
  x <- list(
    indicador = conf$indicador, unidad = conf$unidad, tabla = conf$tabla, fuente = conf$fuente,
    anios = I(anios), anio_desgloses = max(anios),
    olas = if (!is.null(anual)) c(list(anuales = I(sort(unique(anual$anio)))),
                                  if (!is.null(agrupada)) list(agrupadas = I(c(unique(agrupada$anio_inicio), unique(agrupada$anio_fin))))),
    cortes = lapply(cortes_de_indicadores(indicadores, conf$codigo), I),
    grupos_mapa = grupos_mapa,
    espana = if (!is.null(esp)) lapply(seq_len(nrow(esp)), function(i) {
      f <- esp[i, ]
      fiabilidad <- fiabilidad_eusilc(f$n_personas)
      list(anio = f$anio, corte = f$corte, grupo = f$grupo, v = valor_web(if (fiabilidad == "no publicable") NA_real_ else f$valor),
           n = f$n_personas, hogares = f$n_hogares, fiabilidad = fiabilidad)
    }) else list(),
    serie = if (!is.null(serie)) list(
      anios = I(serie$anios), fuente = conf$fuente, tabla = conf$tabla,
      valores = lapply(serie$valores, function(v) I(valor_web(v))),
      marcas = lapply(serie$marcas, I),
      rupturas_atlas = lapply(SERIES_COMPARATIVAS, function(s) I(integer())))
  )
  x[!vapply(x, is.null, TRUE)]
}

# Filas de una vista en el JSON: las de filas_json_sobrecarga() y, en las de la OCDE, el año de su cifra (`a`).
filas_json_comparativa <- function(filas) {
  json <- filas_json_sobrecarga(filas)
  for (i in which(!is.na(filas$a))) json[[i]]$a <- filas$a[i]
  json
}

# Países con geometría en alguna de las versiones NUTS (nivel 0).
paises_nuts <- function(rutas_nuts) {
  unique(unlist(lapply(rutas_nuts, function(r) {
    n <- sf::st_drop_geometry(sf::st_read(r, quiet = TRUE))
    n$NUTS_ID[n$LEVL_CODE == 0]
  })))
}

# Todas las comparativas: lista con `vistas` (con medida y versión NUTS, como las de la sobrecarga) y `bloques`
# (datos[[medida]]). `comp` = list(fuentes, tenencia, jovenes, jovenes_agrupada, olas, paises): las cuatro tablas de
# fuente_comparativa(), tenencia_ecv, jovenes_padres_ecv, jovenes_padres_agrupada (todas las agrupaciones; aquí, la
# última), las olas de la ECV y los países con geometría (paises_nuts()).
comparativas_web <- function(comp, indicadores, paises = comp$paises) {
  agrupada <- ultima_agrupacion(comp$jovenes_agrupada)
  ecv <- list(alquiler = ecv_comparativa("alquiler", comp$tenencia), jovenes = ecv_comparativa("jovenes", comp$jovenes))
  agr <- list(jovenes = agrupada |> mutate(grupo = if_else(corte == "total", "total", grupo)))
  vistas <- list(); bloques <- list()
  for (m in names(COMPARATIVAS_WEB)) {
    fuente <- fuente_comparativa(m, comp$fuentes)
    v <- vistas_comparativa(m, fuente, ecv[[m]], agr[[m]], comp$olas, paises)
    vistas <- c(vistas, v)
    bloques[[m]] <- datos_comparativa_web(m, fuente, ecv[[m]], agr[[m]], v, indicadores)
  }
  list(vistas = vistas, bloques = bloques)
}

# --- Compuerta (ida y vuelta) ---------------------------------------------------------------------

# Las comparativas en sobrecarga.json frente a sus fuentes, con los ids de la sobrecarga y el detalle «<medida>: …»:
#   web_sobrecarga_valores: las vistas esperadas (cada año y cada grupo), y en cada una el valor de cada país, de la
#     referencia, de España y de cada comunidad, leído de la tabla de la fuente o de la ECV sin pasar por las vistas
#     (con el redondeo de la guía), su bloque y su fuente, los puestos de 1 a n de más a menos y los territorios de
#     más o de menos; el año de cada país de la OCDE; el bloque de la medida (indicador, unidad, años, olas, cortes del
#     inventario, grupos, España por grupo y serie de España y de la UE-27 con sus marcas);
#   web_sobrecarga_muestra: muestra y marca de EU-SILC de las cifras del INE; tabla y bandera de las de la fuente;
#   web_sobrecarga_geometria: territorios que el mapa no puede pintar.
# `comp` como en comparativas_web(). Devuelve una lista de tibbles (id, detalle, calculado = número de fallos).
comprobar_web_comparativas <- function(x, comp, indicadores, dir_web = "web", geometrias = list()) {
  escala <- x$escala
  num <- function(v) if (is.null(v)) NA_real_ else as.numeric(v) / escala
  campo <- function(l, n, tipo = NA) vapply(l, function(f) if (is.null(f[[n]])) tipo else as(f[[n]], class(tipo)), tipo)
  distinto <- function(a, b) xor(is.na(a), is.na(b)) | (!is.na(a) & !is.na(b) & abs(a - b) > 1e-9)
  publicable <- function(valor, n) ifelse(!is.na(n) & fiabilidad_eusilc(n) == "no publicable", NA_real_, valor)
  filas <- list()
  anota <- function(id, detalle, mal) {
    filas[[length(filas) + 1L]] <<- tibble::tibble(id = id, detalle = detalle, calculado = as.numeric(sum(mal | is.na(mal))))
  }
  agrupada <- ultima_agrupacion(comp$jovenes_agrupada)
  # Lo esperado, de las tablas tal como llegan (sin fuente_comparativa() ni las vistas)
  de_fuente <- function(m, geo, anio, grupo) {
    conf <- COMPARATIVAS_WEB[[m]]
    d <- comp$fuentes[[m]]
    g <- if (grupo == "total") conf$total else grupo
    i <- switch(m,
      alquiler = match(paste(geo, anio, g), paste(d$geo, d$anio, d$tenencia)),
      jovenes = match(paste(geo, anio, g, "T"), paste(d$geo, d$anio, d$edad, d$sexo)),
      emancipacion = match(paste(geo, anio, "T"), paste(d$geo, d$anio, d$sexo)),
      vivienda_social = match(geo, d$geo))
    list(valor = d$valor[i], bandera = if (m == "vivienda_social") rep(NA_character_, length(i)) else as.character(d$bandera[i]),
         anio = if (m == "vivienda_social") as.integer(d$anio[i]) else rep(NA_integer_, length(i)))
  }
  de_ine <- function(m, geo, anio, corte, grupo) {
    conf <- COMPARATIVAS_WEB[[m]]
    g <- if (grupo == "total") conf$total else grupo
    if (m == "jovenes" && corte != "total") {
      d <- agrupada[agrupada$corte == corte & agrupada$grupo == g, ]
      i <- ifelse(geo == "ES", NA_integer_, match(geo, d$region))
      a <- comp$jovenes[comp$jovenes$anio == anio & comp$jovenes$ambito == "ES" & comp$jovenes$grupo == g, ]
      return(list(valor = ifelse(geo == "ES", a$valor[1], d$valor[i]), n = ifelse(geo == "ES", a$n_personas[1], d$n_personas[i]),
                  h = ifelse(geo == "ES", a$n_hogares[1], d$n_hogares[i])))
    }
    d <- if (m == "alquiler") comp$tenencia else comp$jovenes
    d <- d[d$anio == anio & d$grupo == g, ]
    i <- match(geo, d$ambito)
    list(valor = d$valor[i], n = d$n_personas[i], h = d$n_hogares[i])
  }
  for (m in names(COMPARATIVAS_WEB)) {
    conf <- COMPARATIVAS_WEB[[m]]
    vistas <- Filter(function(v) identical(v$medida, m), x$vistas)
    b <- x[[m]]
    con_ecv <- m %in% c("alquiler", "jovenes")
    d <- comp$fuentes[[m]]
    anios_esp <- if (m == "vivienda_social") max(d$anio[!is.na(d$geo) & !d$geo %in% REFERENCIAS_OCDE & nzchar(d$geo)], na.rm = TRUE) else {
      es <- switch(m, alquiler = d$anio[d$geo == "ES" & d$tenencia == conf$total],
                   jovenes = d$anio[d$geo == "ES" & d$edad == conf$total & d$sexo == "T"],
                   emancipacion = d$anio[d$geo == "ES" & d$sexo == "T"])
      sort(intersect(comp$olas, es))
    }
    ultimo <- max(anios_esp)
    dd <- if (con_ecv) (if (m == "alquiler") comp$tenencia else comp$jovenes)
    # Grupos con alguna cifra la última ola (un grupo sin datos no se ofrece): de la fuente, de la ECV o del trienio
    con_datos <- Filter(function(g) {
      switch(m, alquiler = any(d$tenencia == g & d$anio == ultimo), jovenes = any(d$edad == g & d$sexo == "T" & d$anio == ultimo), FALSE) ||
        (con_ecv && any(dd$grupo == g & dd$anio == ultimo)) || (m == "jovenes" && any(agrupada$grupo == g))
    }, conf$grupos)
    claves_esp <- c(paste(m, "total", anios_esp, sep = "-"), if (length(con_datos)) paste(m, conf$corte, con_datos, ultimo, sep = "-"))
    claves <- vapply(vistas, function(v) v$clave, "")
    anota("web_sobrecarga_valores", paste0(m, ": vistas"), c(!claves_esp %in% claves, !claves %in% claves_esp, duplicated(claves)))
    for (vista in vistas) {
      f <- vista$filas
      geo <- campo(f, "geo", ""); bloque <- campo(f, "bloque", ""); fuente <- campo(f, "fuente", "")
      v <- vapply(f, function(r) num(r$v), 0); puesto <- campo(f, "puesto", NA_integer_)
      tabla <- campo(f, "tabla", NA_character_); bandera <- campo(f, "bandera", NA_character_)
      n_leido <- campo(f, "n", NA_integer_); h_leido <- campo(f, "hogares", NA_integer_)
      fia <- campo(f, "fiabilidad", NA_character_); a_leido <- campo(f, "a", NA_integer_)
      es_ine <- con_ecv & (geo == "ES" | grepl("^ES[0-9]", geo))
      e <- de_fuente(m, geo, vista$anio, vista$grupo)
      ine <- if (con_ecv) de_ine(m, geo, vista$anio, vista$corte, vista$grupo) else list(valor = NA, n = NA, h = NA)
      ref <- ifelse(es_ine, publicable(ine$valor, ine$n), e$valor)
      referencias <- if (m == "vivienda_social") REFERENCIAS_OCDE else "EU27_2020"
      bloque_esp <- ifelse(geo %in% c(referencias, "ES"), "referencia", ifelse(grepl("^ES[0-9]", geo), "comunidad", "europa"))
      fuente_esp <- ifelse(es_ine, "ine_ecv", conf$fuente)
      # Esperados: los de la tabla de la fuente con cifra (países con geometría, referencias y España) y las comunidades
      g <- if (vista$grupo == "total") conf$total else vista$grupo
      tab <- switch(m,
        alquiler = d$geo[d$anio == vista$anio & d$tenencia == g & !is.na(d$valor)],
        jovenes = d$geo[d$anio == vista$anio & d$edad == g & d$sexo == "T" & !is.na(d$valor)],
        emancipacion = d$geo[d$anio == vista$anio & d$sexo == "T" & !is.na(d$valor)],
        vivienda_social = d$geo[!is.na(d$geo) & nzchar(d$geo) & !is.na(d$valor)])
      geometria <- geometrias[[vista$nuts]]
      if (is.null(geometria)) {
        geometria <- tryCatch(sf::st_read(file.path(dir_web, x$geometrias[[vista$nuts]]), quiet = TRUE)$id, error = function(e) character())
        geometrias[[vista$nuts]] <- geometria
      }
      es_ecv <- con_ecv && any(dd$ambito == "ES" & dd$anio == vista$anio & dd$grupo == g)
      esperados <- c(tab[(es_pais_eurostat(tab) & tab != "ES" & tab %in% comp$paises) | tab %in% referencias],
                     if (es_ecv || (!con_ecv && "ES" %in% tab)) "ES",
                     if (con_ecv) {
                       if (m == "jovenes" && vista$corte != "total") agrupada$region[agrupada$corte == vista$corte & agrupada$grupo == g]
                       else dd$ambito[dd$anio == vista$anio & dd$grupo == g & dd$ambito != "ES"]
                     })
      mal <- !geo %in% esperados | distinto(v, redondeo_guia(ref)) | fuente != fuente_esp | bloque != bloque_esp |
        (m == "vivienda_social" & !geo %in% REFERENCIAS_OCDE & (is.na(a_leido) | a_leido != e$anio)) |
        (m != "vivienda_social" & !is.na(a_leido))
      con_v <- which(!is.na(v))
      orden <- con_v[order(puesto[con_v])]
      mal_puesto <- !identical(as.integer(puesto[orden]), seq_along(con_v)) || is.unsorted(rev(v[orden])) ||
        any(!is.na(puesto[is.na(v)]))
      faltan <- length(setdiff(esperados, geo)) + sum(duplicated(geo))
      anota("web_sobrecarga_valores", paste0(m, ": ", vista$clave), c(mal, mal_puesto, rep(TRUE, faltan)))
      mal_muestra <- ifelse(es_ine,
                            is.na(n_leido) | is.na(h_leido) | n_leido != ine$n | h_leido != ine$h | is.na(fia) |
                              fia != fiabilidad_eusilc(n_leido) | (fia == "no publicable" & !is.na(v)),
                            !is.na(n_leido) | !is.na(fia) | is.na(tabla) | tabla != conf$tabla |
                              xor(is.na(bandera), is.na(e$bandera)) | (!is.na(bandera) & !is.na(e$bandera) & bandera != e$bandera))
      anota("web_sobrecarga_muestra", paste0(m, ": ", vista$clave), mal_muestra)
      anota("web_sobrecarga_geometria", paste0(m, ": ", vista$clave), !geo[bloque != "referencia"] %in% geometria)
      if (m == "jovenes" && vista$corte != "total") {
        anota("web_sobrecarga_valores", paste0(m, ": ", vista$clave, " (olas)"),
              !identical(as.integer(unlist(vista$olas)), as.integer(c(unique(agrupada$anio_inicio), unique(agrupada$anio_fin)))))
      }
    }

    # Bloque de la medida
    esperados_c <- cortes_de_indicadores(indicadores, conf$codigo)
    olas_b <- c(if (con_ecv) !identical(as.integer(unlist(b$olas$anuales)), sort(unique(as.integer(dd$anio)))),
                if (m == "jovenes") !identical(as.integer(unlist(b$olas$agrupadas)),
                                               as.integer(c(unique(agrupada$anio_inicio), unique(agrupada$anio_fin)))))
    anota("web_sobrecarga_valores", paste0(m, ": bloque"), c(
      is.null(b), !identical(as.integer(b$indicador), conf$indicador), !identical(b$unidad, conf$unidad),
      !identical(as.integer(unlist(b$anios)), as.integer(anios_esp)), !identical(as.integer(b$anio_desgloses), as.integer(ultimo)),
      olas_b,
      !setequal(names(b$cortes), names(esperados_c)) ||
        any(vapply(names(esperados_c), function(k) !identical(as.numeric(unlist(b$cortes[[k]])), esperados_c[[k]]), TRUE)),
      !identical(as.character(unlist(b$grupos_mapa[[if (is.null(conf$corte)) "" else conf$corte]])), as.character(conf$grupos))))
    if (con_ecv) {
      esp <- dd[dd$ambito == "ES" & dd$corte != "total", ]
      l <- b$espana
      m_i <- match(paste(esp$anio, esp$corte, esp$grupo), paste(campo(l, "anio", 0L), campo(l, "corte", ""), campo(l, "grupo", "")))
      anota("web_sobrecarga_valores", paste0(m, ": desgloses de Espa\u00f1a"),
            c(is.na(m_i) | distinto(vapply(l, function(r) num(r$v), 0)[m_i], redondeo_guia(publicable(esp$valor, esp$n_personas))),
              rep(TRUE, abs(length(l) - nrow(esp)))))
      anota("web_sobrecarga_muestra", paste0(m, ": desgloses de Espa\u00f1a"),
            campo(l, "n", NA_integer_)[m_i] != esp$n_personas | campo(l, "hogares", NA_integer_)[m_i] != esp$n_hogares |
              campo(l, "fiabilidad", NA_character_)[m_i] != fiabilidad_eusilc(esp$n_personas))
    }
    if (m == "vivienda_social") {
      anota("web_sobrecarga_valores", paste0(m, ": sin serie"), !is.null(b$serie))
    } else {
      s <- b$serie
      geo_s <- vapply(SERIES_COMPARATIVAS, function(z) z[["geo"]], "")
      anios_s <- as.integer(unlist(s$anios))
      mal <- c(is.null(s), !setequal(names(s$valores), names(SERIES_COMPARATIVAS)), !identical(s$fuente, conf$fuente))
      for (k in names(SERIES_COMPARATIVAS)) {
        e <- de_fuente(m, rep(geo_s[[k]], length(anios_s)), anios_s, "total")
        leido <- vapply(s$valores[[k]], num, 0)
        marcas <- vapply(s$marcas[[k]], function(z) if (is.null(z)) NA_character_ else as.character(z), "")
        mal <- c(mal, if (length(leido) != length(anios_s) || length(marcas) != length(anios_s)) TRUE else
          distinto(leido, redondeo_guia(e$valor)) | xor(is.na(marcas), is.na(e$bandera)) |
            (!is.na(marcas) & !is.na(e$bandera) & marcas != e$bandera))
      }
      # Desde el primer año publicado de España o de la UE-27 hasta el último de la tabla
      primero <- min(vapply(geo_s, function(g) min(de_fuente_anios(m, d, g, conf)), 0))
      mal <- c(mal, !identical(anios_s, as.integer(seq(primero, max(d$anio)))))
      anota("web_sobrecarga_valores", paste0(m, ": serie de Espa\u00f1a y de la UE-27"), mal)
    }
  }
  anota("web_sobrecarga_valores", "comparativas: indicadores",
        vapply(names(COMPARATIVAS_WEB), function(m) !identical(as.integer(x$indicadores[[COMPARATIVAS_WEB[[m]]$codigo]]),
                                                                COMPARATIVAS_WEB[[m]]$indicador), TRUE))
  filas
}

# Años con cifra del total de una medida en un territorio, de la tabla tal como llega.
de_fuente_anios <- function(m, d, geo, conf) {
  switch(m,
    alquiler = d$anio[d$geo == geo & d$tenencia == conf$total & !is.na(d$valor)],
    jovenes = d$anio[d$geo == geo & d$edad == conf$total & d$sexo == "T" & !is.na(d$valor)],
    emancipacion = d$anio[d$geo == geo & d$sexo == "T" & !is.na(d$valor)])
}
