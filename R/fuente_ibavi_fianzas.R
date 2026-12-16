# Indicador 44 (decisiones del autor, 15-dic-2026): Illes Balears, solo de contraste. Fianzas
# del IBAVI en el Observatori de l'Habitatge de les Illes Balears (indicador OD02; fuente
# `ibavi_fianzas`). Su página no cita licencia y en 2025 cambia lo que cuenta (solo los contratos
# firmados desde el 1 de enero de 2025), así que no se publica: entra solo en la compuerta, frente
# al SERPAVI de la comunidad, como las otras tres.

IBAVI_FIANZAS_URL <- paste0("https://www.caib.es/sites/ohib/es/od02_dades_de_lloguer_fiances_ibavi/",
                            "archivopub.do?ctrl=MCRST131ZI550552&id=550552")

ibavi_fianzas_descargar <- function(dir = file.path("datos", "brutos", "ibavi_fianzas"), forzar = FALSE) {
  descargar_con_cache(IBAVI_FIANZAS_URL, file.path(dir, "OD02_DATOS_ESP.xlsx"), forzar)
}

# Lectura: la fila «ILLES BALEARS» de la hoja de precios (media de cada año, sin redondear en el
# libro: se guarda con dos decimales) y la «TOTAL ILLES BALEARS» de la de fianzas. Los años, de las
# cabeceras «MEDIA 2020»… y de la fila de años de la hoja de fianzas.
IBAVI_HOJAS <- c(renta = "PRECIO DE NUEVOS ALQUILERES", contratos = "N.\u00ba FIANZAS REGISTRADAS")

ibavi_fianzas_leer <- function(ruta) {
  leer <- function(hoja) readxl::read_excel(ruta, sheet = hoja, col_names = FALSE, col_types = "text", .name_repair = "minimal")
  ibavi_fianzas_armar(leer(IBAVI_HOJAS[["renta"]]), leer(IBAVI_HOJAS[["contratos"]]))
}

# `precios` y `fianzas`: las dos hojas, leídas como texto y sin nombres de columna.
ibavi_fianzas_armar <- function(precios, fianzas) {
  serie <- function(x, etiqueta, patron_anio) {
    fila_anios <- which(apply(x, 1, function(f) any(grepl(patron_anio, f))))[1]
    fila <- which(toupper(trimws(x[[2]])) == etiqueta)
    if (is.na(fila_anios) || length(fila) != 1) stop("IBAVI: no se encuentra la fila ", etiqueta, call. = FALSE)
    cab <- unlist(x[fila_anios, ], use.names = FALSE)
    cols <- which(grepl(patron_anio, cab))
    tibble::tibble(anio = as.integer(sub("\\D*(20[0-9]{2}).*", "\\1", cab[cols])),
                   valor = as.numeric(unlist(x[fila, cols], use.names = FALSE)))
  }
  r <- serie(precios, "ILLES BALEARS", "MEDIA 20[0-9]{2}")
  n <- serie(fianzas, "TOTAL ILLES BALEARS", "^20[0-9]{2}$")
  inner_join(rename(n, contratos = "valor"), rename(r, renta = "valor"), by = "anio") |>
    mutate(nivel = "ccaa", geo_id = "04", renta = fianzas_dos_decimales(.data$renta), .before = 1)
}
