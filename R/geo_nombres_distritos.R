# Nombres de los distritos (decisión del autor, 1-dic-2026). El INE no publica nombres de distrito
# censal, solo su número. Donde el ayuntamiento usa los distritos censales como distritos municipales
# (los mismos códigos y los mismos límites), el atlas les pone el nombre oficial del ayuntamiento:
# inventario/nombres_distritos.csv, una fila por distrito, con su fuente y cómo se comprobó la
# coincidencia (la geometría que publica el ayuntamiento frente a las secciones del seccionado de
# 2021). En el resto de España el distrito sigue con su número. La web los usa en la etiqueta del
# mapa, la ficha, el comparador y el nombre de las descargas (web/js/nombres.js, distritoConNombre()).
#
# Compuerta (inventario/referencias_validacion.csv):
#   nombres_distritos_codigos (bloqueo): filas cuyo distrito no está en el seccionado de 2021;
#   nombres_distritos_completos (bloqueo): distritos del seccionado de 2021 sin nombre en un municipio
#     que tiene alguno (un municipio va entero o no va);
#   nombres_distritos_filas (bloqueo): códigos repetidos y filas sin nombre, fuente o comprobación.

leer_nombres_distritos <- function(ruta) {
  d <- readr::read_csv(ruta, col_types = readr::cols(.default = "c"), na = character())
  faltan <- setdiff(c("municipio", "distrito", "nombre", "fuente", "comprobacion"), names(d))
  if (length(faltan)) stop(basename(ruta), ": faltan las columnas ", paste(faltan, collapse = ", "), call. = FALSE)
  d$municipio <- trimws(d$municipio)
  d$distrito <- trimws(d$distrito)
  d$nombre <- trimws(d$nombre)
  d
}

comprobar_nombres_distritos <- function(distritos, jerarquia) {
  fila <- function(id, detalle, calculado) {
    tibble::tibble(id = id, anio = NA_integer_, detalle = detalle, calculado = as.numeric(calculado), referencia = 0)
  }
  ine <- unique(jerarquia$distrito)
  codigo <- paste0(distritos$municipio, distritos$distrito)
  fuera <- codigo[!codigo %in% ine]
  municipios <- unique(distritos$municipio)
  sin_nombre <- setdiff(ine[substr(ine, 1, 5) %in% municipios], codigo)
  vacias <- !nzchar(distritos$nombre) | !nzchar(distritos$fuente) | !nzchar(distritos$comprobacion)
  repetidos <- codigo[duplicated(codigo)]
  lista <- function(x) if (length(x)) paste(utils::head(x, 8), collapse = "; ") else "ninguno"
  dplyr::bind_rows(
    fila("nombres_distritos_codigos", paste("fuera del seccionado de 2021:", lista(fuera)), length(fuera)),
    fila("nombres_distritos_completos", paste("sin nombre en su municipio:", lista(sin_nombre)), length(sin_nombre)),
    fila("nombres_distritos_filas", paste("repetidos o incompletos:", lista(c(repetidos, codigo[vacias]))),
         length(repetidos) + sum(vacias))
  )
}
