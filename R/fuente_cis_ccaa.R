# CIS por comunidad autónoma (tarea 63; docs/especificacion_cis_comunidad.md, «Revisión del
# 13-nov-2026» y «Revisión del 22-dic-2026»): la vivienda entre los tres principales problemas de España
# y entre los tres que más afectan personalmente, por comunidad y año, desde marzo de 2006 (el primer
# barómetro del Parquet; hasta la edición v2026-10, desde 2021), con su intervalo al 95 %.
#
# Fuente: los microdatos armonizados de los barómetros mensuales del CIS que publica *Barómetro a
# barómetro* (https://gastiaso.github.io/barometros/, repositorio público gastiaso/barometros), en
# ediciones fechadas (release vAAAA-MM) con licencia CC BY 4.0 para la armonización; los datos de
# origen, con las condiciones del CIS. Una fila por entrevista: estudio, mes, peso (el PESO del CIS,
# para España), peso_ccaa (el PESOCCAA, para las comunidades; revisión del 18-nov-2026), ccaa (las 19
# comunidades y ciudades autónomas) y las tres menciones de las dos preguntas de
# problemas (prob_esp_1 a 3 y prob_per_1 a 3, códigos armonizados: «La vivienda» es PROB_007; la
# ocupación de viviendas, PROB_081, va aparte y no se suma). Con el Parquet, metadatos_vAAAA-MM.json:
# entrevistas y efecto de diseño de cada estudio, categorías y rupturas de serie.
#
# Descarga automática y sin registro (descargar_con_cache()) de la edición de
# inventario/cis_ccaa_ficheros.csv, que guarda la URL, el tamaño y la suma SHA-256 de cada fichero:
# una suma distinta para el pipeline. Edición nueva: fila nueva en ese CSV (calendario, «codigo»).
# Los nombres de las comunidades del Parquet se casan con los códigos del INE por tabla fija
# (inventario/cis_ccaa_comunidades.csv), que dice también qué comunidades se agrupan de dos en dos años.
#
# Método (decisiones del autor, 13-nov-2026; el mismo que describe la herramienta):
#   - cifra: % de entrevistados que cita PROB_007 en alguna de sus hasta tres menciones. Las
#     comunidades, con `peso_ccaa` (PESOCCAA, el peso que el CIS da para estimar por comunidad;
#     revisión del 18-nov-2026: con `peso`, desde la ruptura R10 la cifra de una comunidad se alejaba
#     hasta 6,7 puntos, más que su margen, porque el ajuste por nivel educativo se hace dentro de
#     cada comunidad); España, con `peso`, que reproduce la serie nacional publicada. Las cifras de
#     las comunidades así ponderadas no suman la de España, ni tienen por qué: la compuerta de la
#     suma (cis_ccaa_suma) mide la lectura con `peso` (cis_ccaa_por_anio()), y `peso_ccaa` lo vigila
#     cis_ccaa_peso_ccaa (19-nov-2026);
#   - base: quien tiene una primera mención distinta de «no procede» (NP); NS y NC cuentan;
#   - año: todas las entrevistas del año juntas (no la media de los meses); el año en curso, con los
#     meses publicados y rotulado «hasta {mes}»;
#   - Ceuta y Melilla, de dos en dos años: el año y el anterior, con `anio` = el último (como los
#     cruces de varias olas de la ECV);
#   - intervalo de Wilson al 95 % sobre el tamaño efectivo, n / efecto de diseño de Kish de la base
#     (n · Σw² / (Σw)²); margen = la mitad del intervalo;
#   - nada con menos de 50 entrevistas en la base (estado «ausente», sin cifra);
#   - rupturas de tipo C de las dos preguntas (R35, abril de 2020: la entrevista pasa a ser telefónica;
#     R10, noviembre de 2023: ponderación con ajuste por nivel educativo): el periodo que las cruza se
#     marca (`ruptura`) y no se calculan variaciones a través de ellas (la tabla no trae variaciones).
# Revisión del 22-dic-2026 (decisión del autor: «desde 2006, todo el Parquet»; edición v2026-11):
#   - `peso_ccaa` solo existe en marzo, noviembre y diciembre de 2020 y desde enero de 2021 (antes, el
#     CIS no publica PESOCCAA). En los estudios sin él, las comunidades van con `peso`: 1 en casi todos («Ponderación: no procede») y, en los
#     cuatro que tienen otro (noviembre de 2011, noviembre y diciembre de 2019 y junio de 2020), un
#     peso territorial constante dentro de cada comunidad, que dentro de ella no cambia la cifra
#     (compuerta cis_ccaa_codigos: estudios sin `peso_ccaa` con `peso` distinto dentro de una comunidad);
#   - una pregunta de un estudio sin ninguna mención de la vivienda en toda la muestra es una lista
#     sin esa categoría (abril y mayo de 2020, la de España, como en la tabla del CIS): queda fuera,
#     no cuenta como cero (cis_ccaa_sin_categoria(), alerta cis_ccaa_meses);
#   - los meses cuyos microdatos no son el fichero de los resultados publicados (septiembre de 2016)
#     van en inventario/cis_ccaa_excepciones.csv, con su motivo: pasan de la compuerta a la alerta
#     cis_ccaa_excepcion;
#   - los meses de la serie nacional sin resultados abiertos ni transcripción toman de aquí su cifra
#     de España, con el reparto por mención (cis_ccaa_espana_menciones(); noviembre de 2026).
# No entra en la tabla larga (es opinión, no registro, y la tabla larga es por sección): tabla propia
# cis_vivienda_ccaa, CSV y JSON para la web (Máquina del tiempo y ficha de comunidad del mapa).

CIS_CCAA_DIR <- file.path("datos", "brutos", "cis_ccaa")
CIS_CCAA_VIVIENDA <- "PROB_007"
CIS_CCAA_NO_PROCEDE <- "NP"
CIS_CCAA_MINIMO <- 50L          # entrevistas en la base por debajo de las cuales no hay cifra
CIS_CCAA_Z <- stats::qnorm(0.975)
CIS_CCAA_ESPANA <- "00"
CIS_CCAA_COLUMNAS <- c(espana = "prob_esp_", personal = "prob_per_")

# Inventario de la edición: una fila por fichero (edicion, tipo «microdatos» o «metadatos», fichero,
# url, bytes, sha256). Se usa la edición más reciente.
cis_ccaa_leer_ficheros <- function(ruta) {
  x <- readr::read_csv(ruta, col_types = readr::cols(bytes = "d", .default = "c"), na = "")
  falta <- setdiff(c("edicion", "tipo", "fichero", "url", "bytes", "sha256"), names(x))
  if (length(falta)) stop("Faltan columnas en ", ruta, ": ", paste(falta, collapse = ", "), call. = FALSE)
  x
}

cis_ccaa_edicion <- function(ficheros) {
  ultima <- max(ficheros$edicion)
  x <- ficheros[ficheros$edicion == ultima, ]
  if (!setequal(x$tipo, c("microdatos", "metadatos")) || anyDuplicated(x$tipo)) {
    stop("inventario/cis_ccaa_ficheros.csv: la edici\u00f3n ", ultima, " debe tener un fichero de microdatos y uno de metadatos.",
         call. = FALSE)
  }
  x
}

cis_ccaa_sha256 <- function(ruta) digest::digest(ruta, algo = "sha256", file = TRUE)

# Ruta de un tipo entre las de un objetivo de formato «file» (por su nombre o, si targets lo pierde,
# por la extension): «microdatos» (.parquet), «metadatos» o «json» (.json), «csv» (.csv).
cis_ccaa_ruta <- function(rutas, tipo) {
  if (!is.null(names(rutas)) && tipo %in% names(rutas)) return(unname(rutas[[tipo]]))
  ext <- c(microdatos = "parquet", metadatos = "json", json = "json", csv = "csv")[[tipo]]
  r <- rutas[tolower(tools::file_ext(rutas)) == ext]
  if (length(r) != 1) stop("CIS por comunidad: no se encuentra el fichero ", tipo, " entre ", paste(rutas, collapse = ", "), call. = FALSE)
  r
}

# Descarga de la edición con caché en datos/brutos/cis_ccaa/<edición>/ y comprobación del tamaño y de
# la suma: si no coinciden, se para (el fichero se queda para poder mirarlo). Devuelve las dos rutas,
# con el nombre de su tipo (para un objetivo de formato «file»).
cis_ccaa_descargar <- function(ficheros, dir = CIS_CCAA_DIR) {
  ed <- cis_ccaa_edicion(ficheros)
  rutas <- vapply(seq_len(nrow(ed)), function(i) {
    destino <- file.path(dir, ed$edicion[i], ed$fichero[i])
    descargar_con_cache(ed$url[i], destino)
    suma <- cis_ccaa_sha256(destino)
    if (!identical(suma, ed$sha256[i]) || file.size(destino) != ed$bytes[i]) {
      stop("CIS por comunidad: ", destino, " no es el de la edici\u00f3n ", ed$edicion[i], " (", file.size(destino),
           " bytes, SHA-256 ", suma, "; se esperaban ", ed$bytes[i], " bytes y ", ed$sha256[i],
           "). B\u00f3rralo para volver a bajarlo o revisa inventario/cis_ccaa_ficheros.csv.", call. = FALSE)
    }
    destino
  }, character(1))
  stats::setNames(rutas, ed$tipo)
}

# Compuerta cis_ccaa_fichero (bloqueo): ficheros con tamaño o suma distintos de los del inventario.
cis_ccaa_comprobar_ficheros <- function(rutas, ficheros) {
  ed <- cis_ccaa_edicion(ficheros)
  ruta <- vapply(ed$tipo, function(k) cis_ccaa_ruta(rutas, k), character(1))
  mal <-!file.exists(ruta) | file.size(ruta) != ed$bytes |
    vapply(ruta, function(r) if (file.exists(r)) cis_ccaa_sha256(r) else "", character(1)) != ed$sha256
  tibble::tibble(id = "cis_ccaa_fichero", anio = NA_integer_, detalle = paste(ed$edicion, ed$fichero),
                 calculado = as.numeric(mal), referencia = 0)
}

# Tabla fija de las comunidades: codigo (INE), nombre_cis (el de la columna ccaa del Parquet) y
# agrupar_anios (1, o 2 para Ceuta y Melilla).
cis_ccaa_leer_comunidades <- function(ruta) {
  x <- readr::read_csv(ruta, col_types = readr::cols(agrupar_anios = "i", .default = "c"), na = "")
  falta <- setdiff(c("codigo", "nombre_cis", "agrupar_anios"), names(x))
  if (length(falta)) stop("Faltan columnas en ", ruta, ": ", paste(falta, collapse = ", "), call. = FALSE)
  x
}

# Lectura de la edición: microdatos (solo las columnas que hacen falta, como texto) y, de los
# metadatos, los estudios (estudio, mes, n, deff), las rupturas, la etiqueta de PROB_007 y las
# categorías de la comunidad.
cis_ccaa_leer <- function(rutas) {
  columnas <- c("estudio", "mes", "peso", "peso_ccaa", "ccaa", paste0(rep(CIS_CCAA_COLUMNAS, each = 3), 1:3))
  d <- arrow::read_parquet(cis_ccaa_ruta(rutas, "microdatos"), col_select = tidyselect::all_of(columnas))
  d <- dplyr::mutate(tibble::as_tibble(d), dplyr::across(-c(peso, peso_ccaa), as.character),
                     peso = as.numeric(peso), peso_ccaa = as.numeric(peso_ccaa))
  m <- jsonlite::read_json(cis_ccaa_ruta(rutas, "metadatos"))
  texto <- function(x) if (is.null(x)) NA_character_ else as.character(x)
  estudios <- dplyr::bind_rows(lapply(m$estudios, function(e) tibble::tibble(
    estudio = texto(e$estudio), mes = texto(e$mes), n = as.numeric(e$n %||% NA), deff = as.numeric(e$deff %||% NA))))
  rupturas <- dplyr::bind_rows(lapply(m$rupturas, function(r) tibble::tibble(
    ruptura = texto(r$ruptura_id), mes = texto(r$mes), estudio = texto(r$estudio), tipo = texto(r$tipo),
    conceptos = texto(r$conceptos_afectados), estado = texto(r$estado), descripcion = texto(r$descripcion))))
  categorias <- function(concepto) {
    cats <- m$conceptos[[concepto]]$categorias
    tibble::tibble(id = vapply(cats, function(k) texto(k$id), ""), etiqueta = vapply(cats, function(k) texto(k$etiqueta), ""))
  }
  list(microdatos = d, estudios = estudios, rupturas = rupturas,
       problemas = list(espana = categorias("prob_esp_1"), personal = categorias("prob_per_1")),
       comunidades = categorias("ccaa")$id,
       fuente = texto(m$fuente), generado = texto(m$generado))
}

# Rupturas que cortan las dos preguntas: de tipo C, para todas las variables o para las de problemas
# (R10, noviembre de 2023). Meses «AAAA-MM».
cis_ccaa_rupturas <- function(rupturas) {
  r <- rupturas[rupturas$tipo %in% "C" & (rupturas$conceptos %in% "todas" | grepl("prob_", rupturas$conceptos, fixed = TRUE)), ]
  r[grepl("^\\d{4}-\\d{2}$", r$mes), ]
}

# Estudios y preguntas sin ninguna mención de la vivienda en toda la muestra (revisión del
# 22-dic-2026): la lista del CIS no traía esa categoría (abril y mayo de 2020, en la pregunta sobre
# España: su tabla tampoco trae la fila). Una fila por estudio y pregunta, con sus entrevistas.
cis_ccaa_sin_categoria <- function(leido) {
  d <- leido$microdatos
  dplyr::bind_rows(lapply(names(CIS_CCAA_COLUMNAS), function(p) {
    col <- paste0(CIS_CCAA_COLUMNAS[[p]], 1:3)
    cita <- Reduce(`|`, lapply(col, function(k) d[[k]] %in% CIS_CCAA_VIVIENDA))
    tibble::tibble(estudio = d$estudio, mes = d$mes, cita = cita) |>
      dplyr::group_by(estudio, mes) |>
      dplyr::summarise(entrevistas = dplyr::n(), citas = sum(cita), .groups = "drop") |>
      dplyr::filter(citas == 0) |>
      dplyr::transmute(estudio, mes, pregunta = p, entrevistas)
  }))
}

# Formato largo: una fila por entrevista y pregunta, con el código del INE de la comunidad, si está en
# la base (primera mención distinta de NP) y si cita la vivienda en alguna de las tres menciones.
# `peso_comunidad`: `peso_ccaa` o, en los estudios que no lo traen (todos anteriores a 2021), `peso`.
# Las preguntas de cis_ccaa_sin_categoria() no entran.
cis_ccaa_menciones <- function(leido, comunidades) {
  d <- leido$microdatos
  codigo <- comunidades$codigo[match(d$ccaa, comunidades$nombre_cis)]
  peso_comunidad <- ifelse(is.na(d$peso_ccaa), d$peso, d$peso_ccaa)
  sin <- cis_ccaa_sin_categoria(leido)
  filas <- lapply(names(CIS_CCAA_COLUMNAS), function(p) {
    col <- paste0(CIS_CCAA_COLUMNAS[[p]], 1:3)
    primera <- d[[col[1]]]
    cita <- Reduce(`|`, lapply(col, function(k) d[[k]] %in% CIS_CCAA_VIVIENDA))
    fuera <- d$estudio %in% sin$estudio[sin$pregunta == p]
    tibble::tibble(estudio = d$estudio, mes = d$mes, anio = as.integer(substr(d$mes, 1, 4)), codigo = codigo,
                   pregunta = p, peso = d$peso, peso_ccaa = d$peso_ccaa, peso_comunidad = peso_comunidad,
                   en_base = !is.na(primera) & primera != CIS_CCAA_NO_PROCEDE, menciona = cita)[!fuera, ]
  })
  dplyr::bind_rows(filas)
}

# Cifras de España de cada mes con el reparto por mención (primer, segundo y tercer problema), con
# `peso` y toda la base, en %: para los meses de la serie nacional sin resultados abiertos del CIS ni
# transcripción (cis_aplicar_microdatos(), R/fuente_cis_barometros.R; revisión del 22-dic-2026).
# `n`: entrevistas de la base; `categoria`: FALSE en las preguntas sin la vivienda en la lista.
cis_ccaa_espana_menciones <- function(leido) {
  d <- leido$microdatos
  sin <- cis_ccaa_sin_categoria(leido)
  dplyr::bind_rows(lapply(names(CIS_CCAA_COLUMNAS), function(p) {
    col <- paste0(CIS_CCAA_COLUMNAS[[p]], 1:3)
    base <- !is.na(d[[col[1]]]) & d[[col[1]]] != CIS_CCAA_NO_PROCEDE
    x <- tibble::tibble(estudio = d$estudio[base], mes = d$mes[base], peso = d$peso[base],
                        m1 = d[[col[1]]][base] %in% CIS_CCAA_VIVIENDA, m2 = d[[col[2]]][base] %in% CIS_CCAA_VIVIENDA,
                        m3 = d[[col[3]]][base] %in% CIS_CCAA_VIVIENDA)
    x |>
      dplyr::group_by(estudio, mes) |>
      dplyr::summarise(primero = 100 * sum(peso * m1) / sum(peso), segundo = 100 * sum(peso * m2) / sum(peso),
                       tercero = 100 * sum(peso * m3) / sum(peso), total = 100 * sum(peso * (m1 | m2 | m3)) / sum(peso),
                       n = dplyr::n(), .groups = "drop") |>
      dplyr::mutate(pregunta = p, categoria = !estudio %in% sin$estudio[sin$pregunta == p])
  })) |>
    dplyr::mutate(anio = as.integer(substr(mes, 1, 4)), mes_num = as.integer(substr(mes, 6, 7)), .after = mes) |>
    dplyr::arrange(mes, pregunta)
}

# Excepciones de la compuerta (inventario/cis_ccaa_excepciones.csv; revisión del 22-dic-2026): meses
# cuyos microdatos no son el fichero de los resultados publicados del CIS. Columnas: mes (AAAA-MM),
# estudio, pregunta («espana» o «personal»; vacía en «muestra»), comprobacion («espana»: la cifra del
# mes frente a la serie nacional; «muestra»: las entrevistas frente al (N) del CIS) y motivo.
cis_ccaa_leer_excepciones <- function(ruta) {
  x <- readr::read_csv(ruta, col_types = readr::cols(.default = "c"), na = "", progress = FALSE)
  falta <- setdiff(c("mes", "estudio", "pregunta", "comprobacion", "motivo"), names(x))
  if (length(falta)) stop("Faltan columnas en ", ruta, ": ", paste(falta, collapse = ", "), call. = FALSE)
  mal <- is.na(x$mes) | !grepl("^\\d{4}-(0[1-9]|1[0-2])$", x$mes) | is.na(x$estudio) | !grepl("^\\d+$", x$estudio) |
    !x$comprobacion %in% c("espana", "muestra") | is.na(x$motivo) |
    (x$comprobacion %in% "espana" & !x$pregunta %in% names(CIS_CCAA_COLUMNAS)) |
    (x$comprobacion %in% "muestra" & !is.na(x$pregunta)) |
    duplicated(x[c("mes", "pregunta", "comprobacion")])
  if (any(mal)) stop(ruta, ": filas no v\u00e1lidas o repetidas: ", paste(which(mal), collapse = ", "), call. = FALSE)
  x
}

# Intervalo de Wilson para una proporcion p (0-1) con un tamano efectivo n_ef: list(inferior, superior).
cis_ccaa_wilson <- function(p, n_ef, z = CIS_CCAA_Z) {
  den <- 1 + z^2 / n_ef
  centro <- (p + z^2 / (2 * n_ef)) / den
  medio <- z * sqrt(p * (1 - p) / n_ef + z^2 / (4 * n_ef^2)) / den
  list(inferior = centro - medio, superior = centro + medio)
}

# Cifra de un grupo de entrevistas de la base: % ponderado, entrevistas, suma de pesos, efecto de
# diseno de Kish, tamano efectivo e intervalo de Wilson (en %).
cis_ccaa_estimar <- function(menciona, peso) {
  # Un peso 0 deja fuera a la persona (en `peso_ccaa` hay uno: estudio 3366, Asturias): no cuenta
  # en las entrevistas ni en el efecto de diseño
  dentro <- peso > 0
  menciona <- menciona[dentro]
  peso <- peso[dentro]
  n <- length(peso)
  if (n == 0) {
    return(tibble::tibble(valor = NA_real_, entrevistas = 0L, suma_pesos = 0, deff = NA_real_, n_efectivo = NA_real_,
                          inferior = NA_real_, superior = NA_real_, margen = NA_real_))
  }
  sw <- sum(peso)
  p <- sum(peso * menciona) / sw
  deff <- n * sum(peso^2) / sw^2
  n_ef <- n / deff
  w <- cis_ccaa_wilson(p, n_ef)
  tibble::tibble(valor = 100 * p, entrevistas = as.integer(n), suma_pesos = sw, deff = deff, n_efectivo = n_ef,
                 inferior = 100 * w$inferior, superior = 100 * w$superior, margen = 100 * (w$superior - w$inferior) / 2)
}

# España por mes y pregunta (toda la base, con `peso`): para la compuerta frente a la serie nacional.
cis_ccaa_mensual <- function(menciones) {
  menciones |>
    dplyr::filter(en_base) |>
    dplyr::group_by(mes, estudio, pregunta) |>
    dplyr::reframe(cis_ccaa_estimar(menciona, peso)) |>
    dplyr::mutate(anio = as.integer(substr(mes, 1, 4)), mes_num = as.integer(substr(mes, 6, 7)), .after = mes)
}

# Cifras de un año natural por comunidad (las 19 y España, sin agrupar): para la compuerta de la suma.
cis_ccaa_por_anio <- function(menciones) {
  base <- dplyr::filter(menciones, en_base)
  ccaa <- base |>
    dplyr::group_by(codigo, anio, pregunta) |>
    dplyr::reframe(cis_ccaa_estimar(menciona, peso))
  espana <- base |>
    dplyr::group_by(anio, pregunta) |>
    dplyr::reframe(cis_ccaa_estimar(menciona, peso)) |>
    dplyr::mutate(codigo = CIS_CCAA_ESPANA, .before = 1)
  dplyr::bind_rows(ccaa, espana)
}

# Tabla cis_vivienda_ccaa: una fila por comunidad (y España), año y pregunta. Columnas: codigo,
# nombre, anio, desde y hasta (primer y último mes del periodo), anios (1 o 2), pregunta, valor,
# inferior, superior, margen (puntos), entrevistas, deff, meses (barómetros), en_curso (el periodo
# acaba en el año en curso), ruptura (el periodo cruza una ruptura de tipo C) y estado («dato» o
# «ausente», con menos de 50 entrevistas). `nombres`: geo/ccaa.csv (codigo, nombre_ine).
cis_ccaa_tabla <- function(menciones, comunidades, rupturas, nombres) {
  if (!"peso_comunidad" %in% names(menciones)) {
    menciones$peso_comunidad <- ifelse(is.na(menciones$peso_ccaa), menciones$peso, menciones$peso_ccaa)
  }
  base <- dplyr::filter(menciones, en_base)
  ultimo <- max(base$mes)
  anio_ultimo <- as.integer(substr(ultimo, 1, 4))
  completo <- substr(ultimo, 6, 7) == "12"
  cortes <- cis_ccaa_rupturas(rupturas)$mes
  anios <- sort(unique(base$anio))
  grupos <- dplyr::bind_rows(comunidades[c("codigo", "agrupar_anios")],
                             tibble::tibble(codigo = CIS_CCAA_ESPANA, agrupar_anios = 1L))
  celdas <- tidyr::expand_grid(grupos, anio = anios, pregunta = names(CIS_CCAA_COLUMNAS))
  tabla <- dplyr::bind_rows(lapply(seq_len(nrow(celdas)), function(i) {
    g <- celdas[i, ]
    ventana <- seq(g$anio - g$agrupar_anios + 1L, g$anio)
    x <- base[base$anio %in% ventana & base$pregunta == g$pregunta &
                (g$codigo == CIS_CCAA_ESPANA | base$codigo %in% g$codigo), ]
    dplyr::bind_cols(
      tibble::tibble(codigo = g$codigo, anio = g$anio,
                     desde = if (nrow(x)) min(x$mes) else NA_character_, hasta = if (nrow(x)) max(x$mes) else NA_character_,
                     anios = length(intersect(ventana, anios)), pregunta = g$pregunta),
      # España, con `peso`; cada comunidad, con `peso_ccaa` o, en los estudios que no lo traen, con
      # `peso` (revisiones del 18-nov-2026 y del 22-dic-2026)
      cis_ccaa_estimar(x$menciona, if (g$codigo == CIS_CCAA_ESPANA) x$peso else x$peso_comunidad),
      tibble::tibble(meses = length(unique(x$mes))))
  }))
  tabla |>
    dplyr::mutate(
      nombre = ifelse(codigo == CIS_CCAA_ESPANA, "Espa\u00f1a", nombres$nombre_ine[match(codigo, nombres$codigo)]),
      en_curso = anio == anio_ultimo & !completo,
      ruptura = vapply(seq_along(desde), function(k) any(!is.na(desde[k]) & cortes > desde[k] & cortes <= hasta[k]), logical(1)),
      estado = ifelse(entrevistas >= CIS_CCAA_MINIMO, "dato", "ausente"),
      dplyr::across(c(valor, inferior, superior, margen, deff, n_efectivo), ~ ifelse(estado == "dato", .x, NA_real_))
    ) |>
    dplyr::select(codigo, nombre, anio, desde, hasta, anios, pregunta, valor, inferior, superior, margen,
                  entrevistas, deff, n_efectivo, meses, en_curso, ruptura, estado) |>
    dplyr::arrange(pregunta, anio, codigo)
}

# Compuertas (inventario/referencias_validacion.csv):
#   cis_ccaa_espana (bloqueo): cada mes de España calculado desde el Parquet, a un decimal, frente a
#     la cifra publicada de la serie nacional (tabla cis_vivienda), ±0,1 puntos, las dos preguntas. Los
#     meses que la serie nacional toma de estos mismos microdatos (formato «microdatos») no se
#     contrastan: no tienen cifra publicada;
#   cis_ccaa_suma (bloqueo): por año natural y pregunta, la media de las comunidades ponderada por la
#     suma de sus pesos, frente a la cifra de España (diferencia máxima). Todo con `peso`: no mira las
#     cifras de las comunidades que se publican, que van con `peso_ccaa`;
#   cis_ccaa_peso_ccaa (bloqueo; 19-nov-2026): por estudio y comunidad, suma de `peso_ccaa` entre las
#     entrevistas, frente a 1 (±0,1), en los estudios que lo traen (desde 2021 y tres de 2020). En la edición
#     v2026-10, de 0,9515 a 1,0409; con `peso`, de 0,16 a 1,60. Es la compuerta propia de las cifras de
#     las comunidades: un peso de otra escala o de otra columna se sale;
#   cis_ccaa_peso_cero (alerta; 19-nov-2026): una fila por estudio y comunidad con entrevistas de
#     `peso_ccaa` 0, que cis_ccaa_estimar() deja fuera (en la v2026-10, una: estudio 3366, Asturias);
#   cis_ccaa_muestra (bloqueo): entrevistas de cada estudio en el Parquet frente a las de los
#     metadatos, y frente al (N) de las tabulaciones del CIS de ese mes (tabla cis_vivienda);
#   cis_ccaa_codigos (bloqueo): PROB_007 con la etiqueta «La vivienda» en las dos preguntas; las 19
#     comunidades de los metadatos y del Parquet, todas en la tabla fija; `peso` positivo y sin
#     hueco, y `peso_ccaa` sin negativos (el 0 se admite: deja fuera a la persona, 18-nov-2026); un
#     estudio trae `peso_ccaa` en todas sus entrevistas o en ninguna, y los que no lo traen, un `peso`
#     constante dentro de cada comunidad (22-dic-2026); meses y estudios del Parquet en los metadatos;
#   cis_ccaa_excepcion (alerta; 22-dic-2026): los meses de inventario/cis_ccaa_excepciones.csv, que
#     salen de cis_ccaa_espana o cis_ccaa_muestra con su motivo, y las excepciones que ya no hacen falta;
#   cis_ccaa_margen (alerta): cifras publicadas con un margen de más de ±5 puntos;
#   cis_ccaa_meses (alerta): años con menos de nueve barómetros (fuera del año en curso), meses
#     del Parquet sin cifra nacional publicada con la que contrastarlos (los anteriores a la serie
#     nacional, en una sola fila) y preguntas de un estudio sin la categoría de la vivienda.
cis_ccaa_comprobar <- function(leido, menciones, mensual, por_anio, tabla, comunidades, cis_vivienda, excepciones = NULL) {
  if ("formato" %in% names(cis_vivienda)) cis_vivienda <- cis_vivienda[!cis_vivienda$formato %in% "microdatos", ]
  if (is.null(excepciones)) {
    excepciones <- tibble::tibble(mes = character(0), estudio = character(0), pregunta = character(0),
                                  comprobacion = character(0), motivo = character(0))
  }
  exc_esp <- excepciones[excepciones$comprobacion == "espana", ]
  exc_mue <- excepciones[excepciones$comprobacion == "muestra", ]
  pub <- dplyr::transmute(cis_vivienda, mes = periodo, pregunta, publicado = total, n_publicado = n)
  cruce <- dplyr::left_join(mensual, pub, by = c("mes", "pregunta"))
  con <- cruce[!is.na(cruce$publicado), ]
  espana <- tibble::tibble(id = "cis_ccaa_espana", anio = con$anio,
                           detalle = sprintf("%s %s (estudio %s)", con$mes, con$pregunta, con$estudio),
                           calculado = cis_un_decimal(con$valor), referencia = cis_un_decimal(con$publicado))
  # excepciones: el mes que no cuadra sale de la compuerta y pasa a la alerta con su motivo; si ya
  # cuadra (o no esta), sigue en la compuerta, la excepcion sobra y tambien se avisa
  clave_esp <- paste(con$mes, con$pregunta)
  falla_esp <- abs(espana$calculado - espana$referencia) > 0.1 + 1e-9
  falla_esp[is.na(falla_esp)] <- FALSE   # sin cifra: se queda en la compuerta, que no pasa
  excepcion <- dplyr::bind_rows(lapply(seq_len(nrow(exc_esp)), function(i) {
    e <- exc_esp[i, ]
    k <- which(clave_esp == paste(e$mes, e$pregunta))
    falla <- length(k) == 1 && falla_esp[k]
    tibble::tibble(id = "cis_ccaa_excepcion", anio = as.integer(substr(e$mes, 1, 4)),
                   detalle = if (falla) {
                     sprintf("%s %s (estudio %s): %s frente a %s publicado; %s", e$mes, e$pregunta, e$estudio,
                             format(espana$calculado[k], nsmall = 1), format(espana$referencia[k], nsmall = 1), e$motivo)
                   } else {
                     sprintf("%s %s (estudio %s): la excepci\u00f3n ya no hace falta (cuadra o no est\u00e1); quitarla", e$mes,
                             e$pregunta, e$estudio)
                   },
                   calculado = 1, referencia = 0)
  }))
  espana <- espana[!(falla_esp & clave_esp %in% paste(exc_esp$mes, exc_esp$pregunta)), ]
  if (!nrow(espana)) {
    espana <- tibble::tibble(id = "cis_ccaa_espana", anio = NA_integer_, detalle = "ning\u00fan mes con cifra publicada",
                             calculado = 1, referencia = 0)
  }
  sin_contraste <- cruce[is.na(cruce$publicado), ]
  # suma: comunidades ponderadas por su suma de pesos frente a Espana
  ccaa <- por_anio[por_anio$codigo != CIS_CCAA_ESPANA, ]
  agregada <- ccaa |>
    dplyr::group_by(anio, pregunta) |>
    dplyr::summarise(agregada = sum(valor * suma_pesos) / sum(suma_pesos), .groups = "drop") |>
    dplyr::inner_join(dplyr::select(por_anio[por_anio$codigo == CIS_CCAA_ESPANA, ], anio, pregunta, valor), by = c("anio", "pregunta"))
  suma <- tibble::tibble(id = "cis_ccaa_suma", anio = agregada$anio, detalle = paste("comunidades frente a Espa\u00f1a,", agregada$pregunta),
                         calculado = abs(agregada$agregada - agregada$valor), referencia = 0)
  # muestra
  d <- leido$microdatos
  # peso_ccaa: por estudio y comunidad, su suma entre las entrevistas (cerca de 1) y los ceros, en los
  # estudios que lo traen
  por_ccaa <- d |>
    dplyr::group_by(estudio, mes, ccaa) |>
    dplyr::summarise(n = dplyr::n(), con_peso = sum(!is.na(peso_ccaa)), suma = sum(peso_ccaa, na.rm = TRUE),
                     ceros = sum(peso_ccaa == 0, na.rm = TRUE), pesos = dplyr::n_distinct(round(peso, 9)), .groups = "drop")
  con_peso_ccaa <- por_ccaa[por_ccaa$con_peso > 0, ]
  peso_ccaa <- tibble::tibble(id = "cis_ccaa_peso_ccaa", anio = as.integer(substr(con_peso_ccaa$mes, 1, 4)),
                              detalle = sprintf("estudio %s, %s: suma de peso_ccaa / entrevistas", con_peso_ccaa$estudio, con_peso_ccaa$ccaa),
                              calculado = con_peso_ccaa$suma / con_peso_ccaa$n, referencia = 1)
  con_ceros <- por_ccaa[por_ccaa$ceros > 0, ]
  peso_cero <- tibble::tibble(id = "cis_ccaa_peso_cero", anio = as.integer(substr(con_ceros$mes, 1, 4)),
                              detalle = sprintf("estudio %s, %s: %d de %d entrevistas con peso_ccaa 0", con_ceros$estudio,
                                                con_ceros$ccaa, con_ceros$ceros, con_ceros$n),
                              calculado = as.numeric(con_ceros$ceros), referencia = rep(0, nrow(con_ceros)))
  por_estudio_peso <- por_ccaa |>
    dplyr::group_by(estudio) |>
    dplyr::summarise(n = sum(n), con_peso = sum(con_peso), pesos = max(pesos), .groups = "drop")
  por_estudio <- dplyr::count(d, estudio, mes, name = "n_parquet")
  meta <- dplyr::left_join(por_estudio, leido$estudios[c("estudio", "n")], by = "estudio")
  n_pub <- dplyr::distinct(dplyr::filter(pub, !is.na(n_publicado)), mes, n_publicado)
  n_pub <- n_pub[!duplicated(n_pub$mes), ]
  tab <- dplyr::inner_join(por_estudio, n_pub, by = "mes")
  distinta <- abs(tab$n_publicado - tab$n_parquet) > 0.5
  excepcion_muestra <- dplyr::bind_rows(lapply(seq_len(nrow(exc_mue)), function(i) {
    e <- exc_mue[i, ]
    k <- which(tab$mes == e$mes)
    falla <- length(k) == 1 && distinta[k]
    tibble::tibble(id = "cis_ccaa_excepcion", anio = as.integer(substr(e$mes, 1, 4)),
                   detalle = if (falla) {
                     sprintf("%s (estudio %s): %d entrevistas en los microdatos frente al (N) de %d del CIS; %s", e$mes,
                             e$estudio, as.integer(tab$n_parquet[k]), as.integer(tab$n_publicado[k]), e$motivo)
                   } else {
                     sprintf("%s (estudio %s): la excepci\u00f3n de entrevistas ya no hace falta; quitarla", e$mes, e$estudio)
                   },
                   calculado = 1, referencia = 0)
  }))
  muestra <- tibble::tibble(
    id = "cis_ccaa_muestra", anio = NA_integer_,
    detalle = c("estudios con otras entrevistas que en los metadatos", "meses con otras entrevistas que el (N) del CIS"),
    calculado = c(sum(is.na(meta$n) | meta$n != meta$n_parquet), sum(distinta & !tab$mes %in% exc_mue$mes)),
    referencia = 0)
  # codigos
  etiqueta <- vapply(leido$problemas, function(cats) {
    e <- cats$etiqueta[cats$id == CIS_CCAA_VIVIENDA]
    length(e) == 1 && grepl("^(la )?vivienda$", trimws(e), ignore.case = TRUE)
  }, logical(1))
  meses_meta <- unique(leido$estudios$mes)
  codigos <- tibble::tibble(
    id = "cis_ccaa_codigos", anio = NA_integer_,
    detalle = c("preguntas sin PROB_007 = \u00abLa vivienda\u00bb", "comunidades de los metadatos que no son 19 o no est\u00e1n en la tabla fija",
                "comunidades del Parquet sin c\u00f3digo", "comunidades de la tabla fija que no son 19 o est\u00e1n repetidas",
                "pesos vac\u00edos o no positivos en peso, o negativos en peso_ccaa",
                "estudios con peso_ccaa en solo una parte de sus entrevistas",
                "estudios sin peso_ccaa con un peso distinto dentro de una comunidad",
                "estudios o meses del Parquet fuera de los metadatos"),
    calculado = c(sum(!etiqueta),
                  abs(length(leido$comunidades) - 19) + sum(!leido$comunidades %in% comunidades$nombre_cis),
                  sum(is.na(menciones$codigo)),
                  abs(nrow(comunidades) - 19) + sum(duplicated(comunidades$codigo)) + sum(duplicated(comunidades$nombre_cis)),
                  sum(is.na(d$peso) | d$peso <= 0) + sum(d$peso_ccaa < 0, na.rm = TRUE),
                  sum(por_estudio_peso$con_peso > 0 & por_estudio_peso$con_peso < por_estudio_peso$n),
                  sum(por_estudio_peso$con_peso == 0 & por_estudio_peso$pesos > 1),
                  sum(!unique(d$mes) %in% meses_meta) + sum(!unique(d$estudio) %in% leido$estudios$estudio)),
    referencia = 0)
  # alertas
  anchos <- tabla[tabla$estado == "dato" & tabla$margen > 5, ]
  margen <- tibble::tibble(id = "cis_ccaa_margen", anio = anchos$anio,
                           detalle = sprintf("%s %s %s: \u00b1%.1f puntos", anchos$nombre, anchos$anio, anchos$pregunta, anchos$margen),
                           calculado = rep(1, nrow(anchos)), referencia = rep(0, nrow(anchos)))
  ultimo_anio <- max(as.integer(substr(d$mes, 1, 4)))
  pocos <- dplyr::count(dplyr::distinct(d, mes), anio = as.integer(substr(mes, 1, 4)), name = "barometros")
  pocos <- pocos[pocos$barometros < 9 & pocos$anio < ultimo_anio, ]
  # meses sin cifra nacional: los anteriores al primer mes de la serie nacional, en una fila
  primero_nacional <- if (nrow(pub)) min(pub$mes) else NA_character_
  antes <- if (is.na(primero_nacional)) sin_contraste[0, ] else sin_contraste[sin_contraste$mes < primero_nacional, ]
  despues <- sin_contraste[!paste(sin_contraste$mes, sin_contraste$pregunta) %in% paste(antes$mes, antes$pregunta), ]
  sin_cat <- cis_ccaa_sin_categoria(leido)
  meses <- dplyr::bind_rows(
    tibble::tibble(id = "cis_ccaa_meses", anio = pocos$anio, detalle = paste(pocos$anio, "con", pocos$barometros, "bar\u00f3metros"),
                   calculado = rep(1, nrow(pocos)), referencia = rep(0, nrow(pocos))),
    if (nrow(antes)) {
      tibble::tibble(id = "cis_ccaa_meses", anio = NA_integer_,
                     detalle = sprintf("%s a %s: %d meses anteriores a la serie nacional (%s), sin cifra publicada con que contrastarlos",
                                       min(antes$mes), max(antes$mes), length(unique(antes$mes)), substr(primero_nacional, 1, 4)),
                     calculado = 1, referencia = 0)
    },
    tibble::tibble(id = "cis_ccaa_meses", anio = despues$anio,
                   detalle = sprintf("%s %s sin cifra nacional publicada", despues$mes, despues$pregunta),
                   calculado = rep(1, nrow(despues)), referencia = rep(0, nrow(despues))),
    tibble::tibble(id = "cis_ccaa_meses", anio = as.integer(substr(sin_cat$mes, 1, 4)),
                   detalle = sprintf("%s %s (estudio %s): sin la categor\u00eda \u00abLa vivienda\u00bb en la lista, fuera", sin_cat$mes,
                                     sin_cat$pregunta, sin_cat$estudio),
                   calculado = rep(1, nrow(sin_cat)), referencia = rep(0, nrow(sin_cat))))
  dplyr::bind_rows(espana, excepcion, suma, peso_ccaa, peso_cero, muestra, excepcion_muestra, codigos, margen, meses) |>
    dplyr::mutate(anio = as.integer(anio), calculado = as.numeric(calculado), referencia = as.numeric(referencia))
}

# Atribución (CC BY 4.0 de la armonización y condiciones del CIS) y edición, para el CSV y el JSON.
cis_ccaa_atribucion <- function(ficheros) {
  ed <- cis_ccaa_edicion(ficheros)
  list(
    fuente = paste0("Centro de Investigaciones Sociol\u00f3gicas (CIS), bar\u00f3metros mensuales; microdatos armonizados de ",
                    "Bar\u00f3metro a bar\u00f3metro (https://gastiaso.github.io/barometros/), edici\u00f3n ", ed$edicion[1]),
    licencia = paste("Armonizaci\u00f3n: CC BY 4.0 (Bar\u00f3metro a bar\u00f3metro); datos de origen: reutilizaci\u00f3n citando",
                     "\u00abFuente de los datos: Centro de Investigaciones Sociol\u00f3gicas\u00bb (Ley 37/2007)"),
    edicion = ed$edicion[1],
    url = ed$url[ed$tipo == "microdatos"]
  )
}

cis_ccaa_dos_decimales <- function(x) {
  y <- rep(NA_real_, length(x))
  y[!is.na(x)] <- as.numeric(sprintf("%.2f", x[!is.na(x)]))
  y
}

# CSV de la tabla (cifras a un decimal; deff, a dos) para las descargas de la web:
# datos/cis_vivienda_ccaa.csv. La fuente y la licencia van en el JSON y en la página.
cis_ccaa_csv <- function(tabla) {
  tabla |>
    dplyr::transmute(codigo, nombre, anio, desde, hasta, anios, pregunta,
                     valor = cis_un_decimal(valor), inferior = cis_un_decimal(inferior), superior = cis_un_decimal(superior),
                     margen = cis_un_decimal(margen), entrevistas, deff = cis_ccaa_dos_decimales(deff),
                     meses, en_curso, ruptura, estado)
}

# JSON y CSV para la web (Máquina del tiempo y ficha de comunidad del mapa): datos/cis_vivienda_ccaa.json,
# con listas paralelas por fila (como datos/cis_vivienda.json), la fuente, la licencia, la edición, el
# último mes y las rupturas; y datos/cis_vivienda_ccaa.csv. Devuelve las dos rutas.
cis_ccaa_exportar <- function(tabla, rupturas, ficheros, dir_web = "web") {
  dir <- file.path(dir_web, "datos")
  dir.create(dir, recursive = TRUE, showWarnings = FALSE)
  csv <- cis_ccaa_csv(tabla)
  ruta_csv <- file.path(dir, "cis_vivienda_ccaa.csv")
  readr::write_csv(csv, ruta_csv, na = "")
  at <- cis_ccaa_atribucion(ficheros)
  cortes <- cis_ccaa_rupturas(rupturas)
  x <- c(at, list(
    unidad = "% de entrevistados que cita la vivienda entre sus tres problemas",
    ultimo_mes = max(tabla$hasta, na.rm = TRUE),
    minimo = CIS_CCAA_MINIMO,
    rupturas = list(mes = I(cortes$mes), id = I(cortes$ruptura)),
    nombres = as.list(stats::setNames(dplyr::distinct(tabla, codigo, nombre)$nombre, dplyr::distinct(tabla, codigo, nombre)$codigo)),
    filas = list(codigo = csv$codigo, anio = csv$anio, desde = csv$desde, hasta = csv$hasta, anios = csv$anios,
                 pregunta = csv$pregunta, valor = csv$valor, inferior = csv$inferior, superior = csv$superior,
                 margen = csv$margen, entrevistas = csv$entrevistas, meses = csv$meses, en_curso = csv$en_curso,
                 ruptura = csv$ruptura, estado = csv$estado)
  ))
  ruta_json <- file.path(dir, "cis_vivienda_ccaa.json")
  jsonlite::write_json(x, ruta_json, auto_unbox = TRUE, digits = NA, pretty = FALSE, na = "null")
  c(json = ruta_json, csv = ruta_csv)
}

# Ida y vuelta (web_cis_ccaa, bloqueo): filas, cifras e intervalos del JSON y del CSV frente a la tabla
# redondeada. Listas de otra longitud: Inf.
cis_ccaa_comprobar_web <- function(tabla, rutas) {
  esperado <- cis_ccaa_csv(tabla)
  x <- jsonlite::read_json(cis_ccaa_ruta(rutas, "json"), simplifyVector = TRUE)$filas
  c2 <- readr::read_csv(cis_ccaa_ruta(rutas, "csv"),col_types = readr::cols(codigo = "c", desde = "c", hasta = "c", .default = readr::col_guess()),
                        na = "")
  distintos <- function(a, b) {
    if (length(a) != length(b)) return(Inf)
    sum(xor(is.na(a), is.na(b)) | (!is.na(a) & !is.na(b) & a != b))
  }
  campos <- c("codigo", "anio", "pregunta", "valor", "inferior", "superior", "margen", "entrevistas", "meses", "en_curso",
              "ruptura", "estado")
  dif_json <- sum(vapply(campos, function(k) as.numeric(distintos(x[[k]], esperado[[k]])), numeric(1)))
  dif_csv <- sum(vapply(campos, function(k) as.numeric(distintos(c2[[k]], esperado[[k]])), numeric(1)))
  tibble::tibble(id = "web_cis_ccaa", anio = NA_integer_, detalle = c("datos/cis_vivienda_ccaa.json", "datos/cis_vivienda_ccaa.csv"),
                 calculado = c(dif_json, dif_csv), referencia = 0)
}
