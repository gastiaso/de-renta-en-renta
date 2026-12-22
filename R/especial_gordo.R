# Especial del Sorteo de Navidad (gordo.html; decisiones del autor, 22-dic-2026): dónde paga un piso un
# décimo del primer premio («el Gordo»), sorteo a sorteo desde 2005. No es un indicador: no entra en la
# tabla larga ni en las descargas; sale a datos/gordo/gordo.json, que lee la página.
#
# Una sola vara en todas las escalas (decisión del autor, 22-dic-2026): el valor tasado medio por m² de la
# vivienda libre del MIVAU (indicador 12; R/fuente_mivau_valor_tasado.R), que es la única fuente pública
# con la misma medida para España, las provincias y los municipios (los de más de 25.000 habitantes).
# La primera versión del mismo día llevaba las provincias con el importe medio de las compraventas de
# Registradores y los municipios con el valor tasado: dos medidas distintas, que en Málaga daban una
# provincia donde el premio no llegaba y una capital donde sí. Se descartó por eso.
#
# La cuenta: premio neto de un décimo / (valor tasado por m² × superficie del piso).
#   - Premio: inventario/premios_gordo.csv (premio al décimo, cuantía exenta y tipo del gravamen especial
#     sobre los premios de loterías, con la norma de cada tramo). Neto = premio − tipo × (premio − exento);
#     sin cuantía exenta (antes de 2013), sin gravamen.
#   - Valor tasado del sorteo: la media de los cuatro trimestres del año ponderada por las tasaciones,
#     como valor_tasado_anual(); sin los cuatro, sin cifra. El último año sin cuarto trimestre lleva los
#     cuatro últimos publicados (año móvil; la página lo dice).
#   - La superficie del piso la pone la web (50, 70 o 90 m², las de inventario/supuestos.csv): aquí solo
#     sale el valor por m².
#   - Es tasación y no precio de compraventa (regla 5): la página lo dice en cada cifra.
#   - Mismo año en los dos lados (regla 4) y euros de cada año (regla 10): es un cociente.
#   - Fuera de la cuenta: los impuestos y gastos de la compra.
#
# Objetivos, en bloque_gordo de _targets.R:
#   premios_gordo, capitales → gordo (gordo_armar) → validacion_gordo (gordo_comprobar) →
#   fichero_web_gordo (gordo_exportar_web) → validacion_web_gordo (gordo_comprobar_web).
# Incorporado el 22-dic-2026.

GORDO_DIR_WEB <- "gordo"
GORDO_DESDE <- 2005L   # primer año con tasaciones por territorio y con municipios
GORDO_NIVELES <- c("nacional", "provincia", "municipio")

# Premio neto de un décimo en dos sorteos, para la compuerta gordo_premio (exacto): el de 2012 (400.000 €
# al décimo, antes del gravamen) y el de 2026 (Agencia Tributaria: 400.000 − 20 % × (400.000 − 40.000)).
GORDO_REFERENCIAS <- tibble::tribble(
  ~anio, ~referencia, ~detalle,
  2012L, 400000,      "d\u00e9cimo del primer premio de 2012, sin gravamen",
  2026L, 328000,      "d\u00e9cimo del primer premio de 2026: 400.000 \u2212 20 % de 360.000 (Agencia Tributaria)"
)

# inventario/premios_gordo.csv: una fila por tramo, desde el sorteo del año `desde`. `exento` vacío: sin
# gravamen.
gordo_leer_premios <- function(ruta) {
  p <- readr::read_csv(ruta, col_types = readr::cols(.default = "c"), na = character())
  necesarias <- c("desde", "premio_decimo", "exento", "tipo_gravamen", "norma")
  if (!all(necesarias %in% names(p))) {
    stop("premios_gordo.csv sin las columnas ", paste(setdiff(necesarias, names(p)), collapse = ", "), call. = FALSE)
  }
  p$desde <- as.integer(p$desde)
  p$premio_decimo <- as.numeric(p$premio_decimo)
  p$exento <- ifelse(p$exento == "", NA_real_, suppressWarnings(as.numeric(p$exento)))
  p$tipo_gravamen <- as.numeric(p$tipo_gravamen)
  if (anyNA(p$desde) || anyNA(p$premio_decimo) || anyNA(p$tipo_gravamen) || anyDuplicated(p$desde)) {
    stop("premios_gordo.csv: a\u00f1os repetidos o cifras que no se leen", call. = FALSE)
  }
  p[order(p$desde), ]
}

# Premio de cada sorteo: bruto, cuantía exenta (NA sin gravamen), gravamen y neto, por décimo.
gordo_premios <- function(tabla, anios) {
  k <- findInterval(anios, tabla$desde)
  if (any(k == 0L)) stop("premios_gordo.csv no llega al sorteo de ", min(anios), call. = FALSE)
  f <- tabla[k, ]
  gravamen <- ifelse(is.na(f$exento), 0, f$tipo_gravamen / 100 * pmax(f$premio_decimo - f$exento, 0))
  tibble::tibble(anio = as.integer(anios), bruto = f$premio_decimo, exento = f$exento,
                 tipo = ifelse(is.na(f$exento), 0, f$tipo_gravamen), gravamen = gravamen, neto = f$premio_decimo - gravamen)
}

# inventario/capitales_provincia.csv: el municipio capital de cada provincia (códigos del INE).
gordo_leer_capitales <- function(ruta) {
  x <- readr::read_csv(ruta, col_types = readr::cols(.default = "c"), na = character())
  if (!all(c("provincia", "municipio") %in% names(x))) stop("capitales_provincia.csv sin las columnas provincia y municipio", call. = FALSE)
  if (anyDuplicated(x$provincia) || any(substr(x$municipio, 1, 2) != x$provincia)) {
    stop("capitales_provincia.csv: provincias repetidas o municipios de otra provincia", call. = FALSE)
  }
  x[order(x$provincia), c("provincia", "municipio")]
}

# Un periodo por sorteo, según los trimestres con cifra de España: el cuarto de cada año desde `desde` y,
# para el último año sin él, su último trimestre publicado (`parcial`). `valor_tasado_trim`:
# valor_tasado_trimestral() (nivel, geo_id, anio, trimestre, valor, tasaciones).
gordo_periodos <- function(valor_tasado_trim, desde = GORDO_DESDE) {
  e <- valor_tasado_trim[valor_tasado_trim$nivel == "nacional" & !is.na(valor_tasado_trim$valor) &
                           !is.na(valor_tasado_trim$tasaciones) & valor_tasado_trim$tasaciones > 0 & valor_tasado_trim$anio >= desde, ]
  p <- unique(e[c("anio", "trimestre")])
  if (!nrow(p)) stop("El valor tasado no trae trimestres de Espa\u00f1a desde ", desde, call. = FALSE)
  ultimo_anio <- max(p$anio)
  ultimo_trim <- max(p$trimestre[p$anio == ultimo_anio])
  x <- p[p$trimestre == 4L | (p$anio == ultimo_anio & p$trimestre == ultimo_trim), ]
  x <- x[order(x$anio), ]
  tibble::tibble(anio = as.integer(x$anio), trimestre = as.integer(x$trimestre), parcial = x$trimestre != 4L)
}

# Valor tasado por m² de España, las provincias y los municipios en cada periodo: los cuatro trimestres
# que acaban en el del periodo, ponderados por las tasaciones; sin los cuatro, sin fila.
gordo_tasado <- function(valor_tasado_trim, periodos, niveles = GORDO_NIVELES, rango = RANGO_VALOR_TASADO) {
  m <- valor_tasado_trim[valor_tasado_trim$nivel %in% niveles, ]
  m$valor[!is.na(m$valor) & (m$valor < rango[1] | m$valor > rango[2])] <- NA_real_
  m$orden <- m$anio * 4L + m$trimestre
  dplyr::bind_rows(lapply(seq_len(nrow(periodos)), function(k) {
    fin <- periodos$anio[k] * 4L + periodos$trimestre[k]
    d <- m[m$orden %in% (fin - 3L):fin, ]
    d |>
      dplyr::group_by(nivel, geo_id) |>
      dplyr::summarise(trimestres = sum(!is.na(valor) & !is.na(tasaciones) & tasaciones > 0),
                       valor = if (trimestres == 4) sum(valor * tasaciones, na.rm = TRUE) / sum(tasaciones, na.rm = TRUE) else NA_real_,
                       tasaciones = sum(tasaciones, na.rm = TRUE), .groups = "drop") |>
      dplyr::filter(!is.na(valor)) |>
      dplyr::transmute(anio = periodos$anio[k], nivel, geo_id, valor, tasaciones)
  }))
}

# El módulo: periodos, premios, valor tasado de España, provincias y municipios, capitales y nombres.
# `territorios`: territorios_2021.
gordo_armar <- function(valor_tasado_trim, premios_tabla, capitales, territorios, versiones = NULL) {
  periodos <- gordo_periodos(valor_tasado_trim)
  tasado <- gordo_tasado(valor_tasado_trim, periodos)
  nombre_de <- function(nivel, codigos) {
    t <- territorios[territorios$nivel == nivel, ]
    tibble::tibble(codigo = codigos, nombre = t$nombre[match(codigos, t$codigo)])
  }
  list(periodos = periodos, premios = gordo_premios(premios_tabla, periodos$anio), tasado = tasado, capitales = capitales,
       provincias = nombre_de("provincia", sort(unique(c(tasado$geo_id[tasado$nivel == "provincia"], capitales$provincia)))),
       municipios = nombre_de("municipio", sort(unique(c(tasado$geo_id[tasado$nivel == "municipio"], capitales$municipio)))),
       versiones = versiones)
}

# Compuerta (inventario/referencias_validacion.csv):
#   gordo_lectura (bloqueo, exacto): por sorteo, lo que falta: la cifra de España, provincias que no están
#     en el inventario de capitales o repetidas y cifras no positivas; en el último sorteo, además,
#     provincias y capitales sin valor tasado y territorios sin nombre. En los sorteos anteriores, una
#     provincia o un municipio sin los cuatro trimestres queda sin dato y no cuenta como falta;
#   gordo_premio (bloqueo, exacto): premio neto del décimo en los sorteos de GORDO_REFERENCIAS.
gordo_comprobar <- function(gordo, referencias = GORDO_REFERENCIAS) {
  fila <- function(id, anio, detalle, calculado, referencia = 0) {
    tibble::tibble(id = id, anio = as.integer(anio), detalle = detalle, calculado = as.numeric(calculado),
                   referencia = as.numeric(referencia))
  }
  t <- gordo$tasado
  ultimo <- max(gordo$periodos$anio)
  sin_nombre <- sum(is.na(gordo$provincias$nombre)) + sum(is.na(gordo$municipios$nombre))
  lectura <- dplyr::bind_rows(lapply(gordo$periodos$anio, function(a) {
    d <- t[t$anio == a, ]
    prov <- d$geo_id[d$nivel == "provincia"]
    mun <- d$geo_id[d$nivel == "municipio"]
    faltan <- as.integer(sum(d$nivel == "nacional") != 1L) + length(setdiff(prov, gordo$capitales$provincia)) +
      sum(duplicated(prov)) + sum(duplicated(mun)) + sum(d$valor <= 0)
    if (a == ultimo) {
      faltan <- faltan + length(setdiff(gordo$capitales$provincia, prov)) + length(setdiff(gordo$capitales$municipio, mun)) + sin_nombre
    }
    fila("gordo_lectura", a, "Espa\u00f1a sin cifra, provincias desconocidas o repetidas y, en el \u00faltimo sorteo, provincias y capitales sin valor tasado",
         faltan)
  }))
  premio <- dplyr::bind_rows(lapply(seq_len(nrow(referencias)), function(k) {
    r <- referencias[k, ]
    v <- gordo$premios$neto[gordo$premios$anio == r$anio]
    fila("gordo_premio", r$anio, r$detalle, if (length(v) == 1L) v else NA_real_, r$referencia)
  }))
  dplyr::bind_rows(lectura, premio)
}

# Valor tasado como sale a la web: un decimal, como lo publica el Ministerio.
gordo_redondear <- function(x) as.numeric(sprintf("%.1f", x))

# Exportación para la web: datos/gordo/gordo.json. Por sorteo, el valor tasado por m² de España
# (`espana`), de cada provincia (`valores`) y de cada municipio (`tasado`). Devuelve la ruta.
gordo_exportar_web <- function(gordo, dir_web = "web", fecha = format(Sys.Date())) {
  dir <- file.path(dir_web, "datos", GORDO_DIR_WEB)
  unlink(dir, recursive = TRUE)
  dir.create(dir, recursive = TRUE, showWarnings = FALSE)
  t <- gordo$tasado
  de_nivel <- function(nivel) {
    d <- t[t$nivel == nivel, ]
    lapply(split(d, d$anio), function(x) as.list(stats::setNames(gordo_redondear(x$valor), x$geo_id)))
  }
  esp <- t[t$nivel == "nacional", ]
  datos <- list(
    version = fecha,
    versiones = as.list(gordo$versiones),
    periodos = lapply(seq_len(nrow(gordo$periodos)), function(k) {
      list(anio = gordo$periodos$anio[k], trimestre = gordo$periodos$trimestre[k], parcial = gordo$periodos$parcial[k])
    }),
    premios = lapply(seq_len(nrow(gordo$premios)), function(k) {
      p <- gordo$premios[k, ]
      list(anio = p$anio, bruto = p$bruto, exento = if (is.na(p$exento)) NULL else p$exento, tipo = p$tipo,
           gravamen = p$gravamen, neto = p$neto)
    }),
    espana = as.list(stats::setNames(gordo_redondear(esp$valor), esp$anio)),
    provincias = as.list(stats::setNames(gordo$provincias$nombre, gordo$provincias$codigo)),
    valores = de_nivel("provincia"),
    capitales = as.list(stats::setNames(gordo$capitales$municipio, gordo$capitales$provincia)),
    municipios = as.list(stats::setNames(gordo$municipios$nombre, gordo$municipios$codigo)),
    tasado = de_nivel("municipio")
  )
  ruta <- file.path(dir, "gordo.json")
  jsonlite::write_json(datos, ruta, auto_unbox = TRUE, digits = NA, na = "null", null = "null")
  ruta
}

# Compuerta de ida y vuelta (web_gordo, bloqueo): lee lo exportado y cuenta lo que no coincide con el
# módulo: premios netos y valor tasado (a un decimal) de España, las provincias y los municipios, además
# de sorteos, provincias o municipios de más o de menos.
gordo_comprobar_web <- function(gordo, ruta) {
  w <- jsonlite::read_json(ruta)
  t <- gordo$tasado
  mal <- sum(vapply(w$premios, function(p) !isTRUE(all.equal(p$neto, gordo$premios$neto[gordo$premios$anio == p$anio])), logical(1)))
  mal <- mal + as.integer(!setequal(as.integer(names(w$espana)), gordo$periodos$anio))
  comparar <- function(exportado, d) {
    if (is.null(exportado)) exportado <- list()
    as.integer(!setequal(names(exportado), d$geo_id)) + sum(vapply(seq_len(nrow(d)), function(k) {
      x <- exportado[[d$geo_id[k]]]
      is.null(x) || !isTRUE(all.equal(x, gordo_redondear(d$valor[k])))
    }, logical(1)))
  }
  for (a in gordo$periodos$anio) {
    d <- t[t$anio == a, ]
    clave <- as.character(a)
    e <- d$valor[d$nivel == "nacional"]
    mal <- mal + as.integer(length(e) != 1L || !isTRUE(all.equal(w$espana[[clave]], gordo_redondear(e))))
    mal <- mal + comparar(w$valores[[clave]], d[d$nivel == "provincia", ]) + comparar(w$tasado[[clave]], d[d$nivel == "municipio", ])
  }
  tibble::tibble(id = "web_gordo", anio = NA_integer_,
                 detalle = "cifras de datos/gordo/gordo.json que no coinciden con el m\u00f3dulo", calculado = as.numeric(mal),
                 referencia = 0)
}
