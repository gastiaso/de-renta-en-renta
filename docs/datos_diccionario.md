<!-- Generado por exportar_diccionario_datos() (R/web_pagina_datos.R) desde inventario/. No se edita a mano: lo rehace targets::tar_make(). -->

## Valores de las columnas

Códigos de las columnas con vocabulario cerrado y su significado (`inventario/vocabulario.csv` e `inventario/fuentes.csv`).

### `estado`

| Código | Significado |
| --- | --- |
| `dato` | Dato publicado o calculado sin estimar |
| `estimado` | Estimado: la sección cambió de límites y hubo que repartir |
| `secreto` | Sin dato por secreto estadístico |
| `ausente` | Sin dato |

### `nivel`

| Código | Significado | Cifras de `geo_id` |
| --- | --- | --- |
| `sc` | Sección censal | 10 |
| `distrito` | Distrito | 7 |
| `municipio` | Municipio | 5 |
| `cp` | Código postal | 5 |
| `provincia` | Provincia | 2 |
| `ccaa` | Comunidad autónoma | 2 |
| `nacional` | España | 2 (`00`) |

### `corte`

Variable del desglose. Sin desglose, `corte` y `grupo` valen `total`.

| Código | Significado |
| --- | --- |
| `total` | Total |
| `tenencia` | Régimen de tenencia |
| `edad` | Edad |
| `sexo` | Sexo |
| `tipologia` | Tipología de la vivienda (mediana) |
| `tipologia_p25` | Tipología de la vivienda, primer cuartil |
| `tipologia_p75` | Tipología de la vivienda, tercer cuartil |
| `mes` | Mes de referencia |
| `ficha` | Ficha (ingreso de referencia) |
| `oferta_privada` | Dato privado de oferta: operación y portal (capa desmontable, solo con PORTALES=TRUE) |
| `contrato` | Antigüedad del contrato de alquiler (IPVA) |
| `superficie` | Superficie supuesta (mínimo teórico del sueldo necesario) |
| `urbanizacion` | Grado de urbanización |
| `hogar` | Tipo de hogar (línea de ingreso residual) |
| `olas` | Olas de la encuesta agrupadas, toda la población (anio, la última) |
| `subida` | Subida en cinco años: el precio y el IPC (criterio b del art. 18.3 de la Ley 12/2023) |
| `fianzas` | Fianzas depositadas en el año: el número de contratos |
| `viviendas_irpf` | Viviendas declaradas en el IRPF en ese uso: el número |
| `vivienda_protegida` | Vivienda protegida y parque público: los números del año (calificaciones, viviendas terminadas, aprobaciones de rehabilitación y viviendas del parque) |

### `grupo`

Valor del desglose, según el `corte`.

| `corte` | Código | Significado |
| --- | --- | --- |
| `total` | `total` | Sin desglose |
| `tenencia` | `OWN` | Propiedad |
| `tenencia` | `OWN_NL` | Propiedad sin hipoteca ni préstamo |
| `tenencia` | `OWN_L` | Propiedad con hipoteca o préstamo |
| `tenencia` | `RENT` | Alquiler o cesión gratuita |
| `tenencia` | `RENT_MKT` | Alquiler a precio de mercado |
| `tenencia` | `RENT_FR` | Alquiler inferior al de mercado o cesión gratuita |
| `tenencia` | `RENT_RED` | Alquiler inferior al precio de mercado |
| `tenencia` | `FREE` | Cesión gratuita |
| `edad` | `Y_LT18` | Menos de 18 años |
| `edad` | `Y18-64` | De 18 a 64 años |
| `edad` | `Y_GE65` | 65 y más años |
| `edad` | `Y_GE18` | 18 y más años |
| `edad` | `Y15-29` | De 15 a 29 años |
| `edad` | `Y16-29` | De 16 a 29 años |
| `edad` | `Y30-44` | De 30 a 44 años |
| `edad` | `Y45-64` | De 45 a 64 años |
| `edad` | `Y26-35` | De 26 a 35 años |
| `edad` | `Y18-34` | De 18 a 34 años |
| `edad` | `Y18-24` | De 18 a 24 años |
| `edad` | `Y25-29` | De 25 a 29 años |
| `edad` | `Y25-34` | De 25 a 34 años |
| `sexo` | `M` | Hombres |
| `sexo` | `F` | Mujeres |
| `tipologia` | `VC` | Vivienda colectiva |
| `tipologia` | `VU` | Vivienda unifamiliar o rural |
| `tipologia_p25` | `VC` | Vivienda colectiva, primer cuartil |
| `tipologia_p25` | `VU` | Vivienda unifamiliar o rural, primer cuartil |
| `tipologia_p75` | `VC` | Vivienda colectiva, tercer cuartil |
| `tipologia_p75` | `VU` | Vivienda unifamiliar o rural, tercer cuartil |
| `mes` | `M02` | Febrero |
| `mes` | `M05` | Mayo |
| `mes` | `M08` | Agosto |
| `mes` | `M11` | Noviembre |
| `ficha` | `tartera` | Salario mínimo |
| `ficha` | `mochila` | Joven de 26 a 35 |
| `ficha` | `transistor` | Pensionista |
| `oferta_privada` | `alquiler_idealista` | Alquiler, Idealista (dato privado de oferta) |
| `oferta_privada` | `alquiler_fotocasa` | Alquiler, Fotocasa (dato privado de oferta) |
| `oferta_privada` | `venta_idealista` | Venta, Idealista (dato privado de oferta) |
| `oferta_privada` | `venta_fotocasa` | Venta, Fotocasa (dato privado de oferta) |
| `contrato` | `nuevo` | Contrato nuevo (firmado en el año de referencia) |
| `contrato` | `existente` | Contrato existente (firmado antes del año de referencia) |
| `superficie` | `50` | Piso teórico de 50 m² |
| `urbanizacion` | `DEG1` | Ciudades |
| `urbanizacion` | `DEG2` | Pueblos y zonas suburbanas |
| `urbanizacion` | `DEG3` | Zonas rurales |
| `hogar` | `una_persona` | Una persona |
| `hogar` | `dos_adultos` | Dos adultos sin menores |
| `olas` | `trienio` | Tres olas: la del año y las dos anteriores |
| `subida` | `precio` | Subida del precio en cinco años (%) |
| `subida` | `ipc` | Subida del IPC en cinco años: el de la comunidad (en España, el nacional) (%) |
| `fianzas` | `contratos` | Contratos con fianza depositada en el año (número) |
| `viviendas_irpf` | `numero` | Número de viviendas declaradas en el IRPF en ese uso (régimen común) |
| `vivienda_protegida` | `definitivas` | Viviendas con calificación definitiva en el año (número) |
| `vivienda_protegida` | `provisionales` | Viviendas con calificación provisional en el año (número) |
| `vivienda_protegida` | `terminadas` | Viviendas terminadas en el año, libres y protegidas (número) |
| `vivienda_protegida` | `aprobaciones` | Viviendas con aprobación definitiva de rehabilitación protegida en el año (número) |
| `vivienda_protegida` | `parque` | Viviendas del parque público en alquiler (número) |
| `vivienda_protegida` | `parque_2020` | Viviendas del parque municipal en alquiler, del boletín de 2020: el ayuntamiento no respondió a la encuesta de 2023 (número) |

### `fuente`

Fuentes que cita el inventario de indicadores; `calculo_propio` marca los derivados. Su enlace y su licencia están en `inventario/fuentes.csv` (columnas `url` y `licencia`).

| Código | Fuente |
| --- | --- |
| `ine_adrh` | Atlas de Distribución de Renta de los Hogares (ADRH) |
| `mivau_serpavi` | Sistema Estatal de Referencia del Precio del Alquiler de Vivienda (SERPAVI): base de datos |
| `gv_emal` | Estadística del Mercado del Alquiler (fianzas) |
| `incasol_fianzas` | Registre de les fiances de lloguer d'habitatges (Incasòl) |
| `gva_fianzas` | Registro de fianzas de alquileres de viviendas (Generalitat Valenciana) |
| `ine_ipva` | Índice de Precios de Vivienda en Alquiler (IPVA) |
| `notariado` | Portal Estadístico del Notariado: compraventa de vivienda (capa del mapa de precios) |
| `notariado_cien` | CIEN del Notariado: «Estadísticas al completo» (hipotecas para compra de vivienda) |
| `registradores` | Estadística Registral Inmobiliaria: compraventas de inmuebles de uso residencial por provincia (Colegio de Registradores; base de datos con licencia ODbL) |
| `mivau_valor_tasado` | Valor tasado de la vivienda libre |
| `mivau_transacciones` | Transacciones inmobiliarias (compraventa): número y valor de las compraventas de vivienda |
| `mivau_vivienda_protegida` | Estadística de vivienda protegida y viviendas libres terminadas |
| `mivau_vivienda_social` | Boletín especial Vivienda social 2024 (Encuesta sobre vivienda social 2023) |
| `portales` | Informes de precios de oferta (salas de prensa de Idealista y Fotocasa) |
| `aeat_mercado_trabajo` | Mercado de trabajo y pensiones en las fuentes tributarias |
| `aeat_irpf_vivienda` | Estadística de viviendas declaradas en el IRPF |
| `inss_pensiones` | Pensiones contributivas del Sistema de la Seguridad Social (en vigor) |
| `boe_smi` | Real Decreto del salario mínimo interprofesional |
| `ine_censo2021` | Censo de Población y Viviendas 2021 |
| `ine_censo2011` | Censos de Población y Viviendas 2011 |
| `ine_vut` | Viviendas de uso turístico (estadística experimental) |
| `zonas_tensionadas` | Declaraciones de zonas de mercado residencial tensionado |
| `ine_padron` | Cifras oficiales de población de los municipios españoles: Revisión del Padrón Municipal |
| `ine_ecv` | Encuesta de Condiciones de Vida (microdatos) |
| `ine_ecv_modulo` | Encuesta de Condiciones de Vida 2025: módulo sobre dificultades de acceso a la vivienda (tablas) |
| `eurostat_ilc_lvho07` | Tasa de sobrecarga por gastos de vivienda (ilc\_lvho07a, ilc\_lvho07b, ilc\_lvho07c) |
| `eurostat_ilc_lvho07_r` | Tasa de sobrecarga por regiones NUTS 2 (ilc\_lvho07\_r) |
| `eurostat_ilc_li48` | Tasa de riesgo de pobreza tras deducir los gastos de vivienda por grado de urbanización (ilc\_li48) |
| `eurostat_ilc_li45` | Tasa de riesgo de pobreza tras deducir los gastos de vivienda por edad y sexo (ilc\_li45) |
| `eurostat_ilc_lvho07d` | Tasa de sobrecarga por gastos de vivienda por grado de urbanización (ilc\_lvho07d) |
| `bde_accesibilidad` | Indicadores de accesibilidad a la vivienda (años de renta, esfuerzo teórico) |
| `calculo_propio` | Cálculo propio a partir de las fuentes de cada término |
| `ine_ipc` | Índice de Precios de Consumo (IPC): medias anuales del índice general (base 2025) |
| `boe_imv` | Ingreso mínimo vital y pensión no contributiva: cuantías anuales (normas de revalorización) |
| `ine_ecv_umbral` | Encuesta de Condiciones de Vida: umbral de riesgo de pobreza (valores ilustrativos) |
| `eurostat_yth_demo_030` | Edad media estimada a la que los jóvenes dejan el hogar de sus padres (yth\_demo\_030) |
| `eurostat_ilc_lvps08` | Proporción de jóvenes de 18 a 34 años que viven con sus padres, por edad y sexo (ilc\_lvps08) |
| `eurostat_ilc_lvho02` | Distribución de la población por régimen de tenencia, tipo de hogar y situación de pobreza (ilc\_lvho02) |
| `ocde_vivienda_social` | Affordable Housing Database de la OCDE: parque de vivienda social en alquiler (PH4.2) |

## Diccionario de indicadores

Los 59 indicadores del plan y 5 auxiliares (de fiabilidad del alquiler y líneas de ingreso residual), en el orden de `inventario/indicadores.csv`. La columna `indicador` de la tabla larga lleva el código. «Versión» es la del atlas en que entra cada indicador: los que entran en una versión posterior a la del release todavía no están en la tabla larga. «Solo web» marca los de fuentes con licencia propia (el Notariado) y los de la capa de portales, dato privado de oferta (hoy, apagada): salen solo en el mapa, nunca en la tabla larga, las descargas ni el release (`LICENCIA_DATOS.md`).

| Nº | Código | Nombre | Unidad | Versión |
| --- | --- | --- | --- | --- |
| 1 | [`renta_persona`](#renta_persona) | Renta neta media por persona | € por persona y año | v0.1 |
| 2 | [`renta_hogar`](#renta_hogar) | Renta neta media por hogar | € por hogar y año | v0.1 |
| 3 | [`renta_uc_mediana`](#renta_uc_mediana) | Mediana de la renta por unidad de consumo | € por unidad de consumo y año | v0.1 |
| 4 | [`peso_salarios`](#peso_salarios) | Peso de los salarios en la renta | % de la renta bruta | v0.2 |
| 5 | [`bajo_60_mediana`](#bajo_60_mediana) | Población por debajo del 60 % de la mediana de renta por unidad de consumo | % de la población | v0.2 |
| 6 | [`gini`](#gini) | Índice de Gini | índice (0–100) | v0.2 |
| 7 | [`salario_medio`](#salario_medio) | Salario medio anual por asalariado (total y de 26 a 35 años) | € por asalariado y año (bruto) | v0.2 |
| 8 | [`alquiler_mes`](#alquiler_mes) | Alquiler mensual (mediana) | € por mes | v0.1 |
| 9 | [`alquiler_m2`](#alquiler_m2) | Alquiler por metro cuadrado | € por m² y mes | v0.1 |
| 10 | [`var_alquiler`](#var_alquiler) | Variación anual del alquiler | % de variación anual | v0.3 |
| 11 | [`precio_compra_m2`](#precio_compra_m2) | Precio de compraventa por metro cuadrado | € por m² | v0.3 |
| 12 | [`valor_tasado_m2`](#valor_tasado_m2) | Valor tasado por metro cuadrado | € por m² | v0.3 |
| 13 | [`precio_oferta`](#precio_oferta) | Precio de oferta (alquiler y venta) | € por m² (alquiler: por m² y mes) | Solo web |
| 14 | [`esfuerzo_residentes`](#esfuerzo_residentes) | Alquiler mediano sobre renta media del barrio | % de la renta del hogar | v0.1 |
| 15 | [`peso_alquiler_ingreso`](#peso_alquiler_ingreso) | Peso del alquiler en el ingreso | % del ingreso de referencia | v0.1 |
| 16 | [`anios_salario_compra`](#anios_salario_compra) | Años de salario para comprar | años | v0.3 |
| 17 | [`esfuerzo_hipotecario`](#esfuerzo_hipotecario) | Cuota hipotecaria sobre la renta del hogar | % de la renta del hogar | v0.3 |
| 18 | [`hogares_alquiler`](#hogares_alquiler) | Hogares en alquiler | % de los hogares | v0.1 |
| 19 | [`viviendas_turisticas`](#viviendas_turisticas) | Viviendas de uso turístico sobre el total de viviendas | % de las viviendas | v0.1 |
| 20 | [`zona_tensionada`](#zona_tensionada) | Zona de mercado residencial tensionado declarada | categoría (2 todo el municipio, 1 una parte, 0 ninguna) | v0.4 |
| 21 | [`sueldo_necesario`](#sueldo_necesario) | Sueldo neto necesario para no pasar del umbral | € netos por mes | v0.1 |
| 22 | [`sobrecarga`](#sobrecarga) | Tasa de sobrecarga por gastos de vivienda (método Eurostat) | % de las personas | v0.1 |
| 23 | [`busqueda_sin_exito`](#busqueda_sin_exito) | Búsqueda de vivienda sin éxito | % de las personas de 16 o más años | v0.1 |
| 24 | [`pobreza_tras_vivienda`](#pobreza_tras_vivienda) | Tasa de riesgo de pobreza tras los gastos de vivienda | % de las personas | v1.2 |
| 25 | [`precio_escriturado_m2`](#precio_escriturado_m2) | Precio escriturado de compraventa por metro cuadrado | € por m² | Solo web |
| 26 | [`precio_escriturado_vivienda`](#precio_escriturado_vivienda) | Precio escriturado medio por compraventa de vivienda | € por vivienda | Solo web |
| 27 | [`compraventas_notariado`](#compraventas_notariado) | Compraventas de vivienda escrituradas en 12 meses | compraventas | Solo web |
| 28 | [`hipotecas_compra_vivienda`](#hipotecas_compra_vivienda) | Hipotecas para compra de vivienda | hipotecas al año | Solo web |
| 29 | [`cuantia_hipoteca_vivienda`](#cuantia_hipoteca_vivienda) | Cuantía media de las hipotecas para compra de vivienda | € por hipoteca | Solo web |
| 30 | [`valor_escriturado_vivienda`](#valor_escriturado_vivienda) | Valor escriturado medio de la compraventa de vivienda libre | € por vivienda | v1.4 |
| 31 | [`compraventas_vivienda`](#compraventas_vivienda) | Compraventas de vivienda escrituradas en el año | compraventas | v1.4 |
| 32 | [`renovar_mudarse`](#renovar_mudarse) | Diferencia entre mudarse y renovar el alquiler | € al mes de diferencia | v1.4 |
| 33 | [`anios_ahorro_entrada`](#anios_ahorro_entrada) | Años de ahorro para la entrada | años | v1.4 |
| 34 | [`viviendas_no_principales`](#viviendas_no_principales) | Viviendas no principales | % de las viviendas | v1.4 |
| 35 | [`viviendas_vacias`](#viviendas_vacias) | Viviendas vacías | % de las viviendas | v1.4 |
| 36 | [`viviendas_uso_esporadico`](#viviendas_uso_esporadico) | Viviendas de uso esporádico | % de las viviendas | v1.4 |
| 37 | [`carga_alquiler_renta`](#carga_alquiler_renta) | Carga media del alquiler sobre la renta media | % de la renta media | v1.4 |
| 38 | [`carga_hipoteca_renta`](#carga_hipoteca_renta) | Carga media de la hipoteca sobre la renta media | % de la renta media | v1.4 |
| 39 | [`sobreesfuerzo_alquiler`](#sobreesfuerzo_alquiler) | Inquilinos que dedican a la vivienda más del 30 % de su renta | % de los hogares en alquiler | v1.4 |
| 40 | [`sobreesfuerzo_hipoteca`](#sobreesfuerzo_hipoteca) | Hipotecados cuya cuota pasa del 30 % de su renta | % de los hogares con hipoteca | v1.4 |
| 41 | [`subida_alquiler_ipc`](#subida_alquiler_ipc) | Subida del alquiler en cinco años sobre la del IPC | puntos sobre el IPC | v1.4 |
| 42 | [`subida_tasado_ipc`](#subida_tasado_ipc) | Subida del valor tasado en cinco años sobre la del IPC | puntos sobre el IPC | v1.4 |
| 43 | [`subida_compra_ipc`](#subida_compra_ipc) | Subida del precio de compraventa en cinco años sobre la del IPC | puntos sobre el IPC | v1.4 |
| 44 | [`alquiler_mes_nuevos`](#alquiler_mes_nuevos) | Alquiler mensual medio de los contratos nuevos | € por mes | v1.4 |
| 45 | [`viviendas_a_disposicion`](#viviendas_a_disposicion) | Viviendas a disposición de su titular | % de las viviendas declaradas | v1.4 |
| 46 | [`viviendas_alquiladas_habitual`](#viviendas_alquiladas_habitual) | Viviendas alquiladas como vivienda habitual | % de las viviendas declaradas | v1.4 |
| 47 | [`viviendas_alquiladas_otros_usos`](#viviendas_alquiladas_otros_usos) | Viviendas alquiladas para otros usos | % de las viviendas declaradas | v1.4 |
| 48 | [`rentabilidad_alquiler`](#rentabilidad_alquiler) | Rentabilidad bruta del alquiler de vivienda habitual | % del valor de referencia | v1.4 |
| 49 | [`alquiler_mes_declarado`](#alquiler_mes_declarado) | Alquiler mensual medio declarado | € por mes | v1.4 |
| 50 | [`calificaciones_protegidas`](#calificaciones_protegidas) | Viviendas protegidas calificadas en el año | viviendas por 10.000 habitantes | v1.4 |
| 51 | [`calificaciones_protegidas_alquiler`](#calificaciones_protegidas_alquiler) | Viviendas protegidas en alquiler calificadas en el año | viviendas por 10.000 habitantes | v1.4 |
| 52 | [`protegidas_terminadas`](#protegidas_terminadas) | Peso de la vivienda protegida en las terminadas | % de las viviendas terminadas | v1.4 |
| 53 | [`rehabilitacion_protegida`](#rehabilitacion_protegida) | Viviendas con rehabilitación protegida aprobada en el año | viviendas por 10.000 habitantes | v1.4 |
| 54 | [`parque_autonomico_alquiler`](#parque_autonomico_alquiler) | Parque autonómico de vivienda en alquiler | viviendas por 10.000 habitantes | v1.4 |
| 55 | [`parque_municipal_alquiler`](#parque_municipal_alquiler) | Parque municipal de vivienda en alquiler | viviendas por 10.000 habitantes | v1.4 |
| 56 | [`edad_emancipacion`](#edad_emancipacion) | Edad media de emancipación | años | v1.4 |
| 57 | [`jovenes_con_padres`](#jovenes_con_padres) | Jóvenes que viven con sus padres | % de las personas de 18 a 34 años | v1.4 |
| 58 | [`poblacion_alquiler`](#poblacion_alquiler) | Población que vive de alquiler | % de las personas | v1.4 |
| 59 | [`vivienda_social_alquiler`](#vivienda_social_alquiler) | Vivienda social en alquiler | % del parque de viviendas | v1.4 |
| Auxiliar | [`contratos_alquiler`](#contratos_alquiler) | Contratos de alquiler de la mediana | contratos | v0.1 |
| Auxiliar | [`margen_alquiler_mes`](#margen_alquiler_mes) | Margen aproximado de la mediana del alquiler mensual | % de la mediana | v0.1 |
| Auxiliar | [`margen_alquiler_m2`](#margen_alquiler_m2) | Margen aproximado de la mediana del alquiler por m² | % de la mediana | v0.1 |
| Auxiliar | [`linea_imv`](#linea_imv) | Línea de ingreso residual: ingreso mínimo vital | € al mes | v1.2 |
| Auxiliar | [`linea_pobreza_ecv`](#linea_pobreza_ecv) | Línea de ingreso residual: umbral de riesgo de pobreza | € al mes | v1.2 |

### `renta_persona`

**1 · Renta neta media por persona**

- **Unidad:** € por persona y año
- **Familia:** Capacidad de pago
- **Fuentes:** `ine_adrh`
- **Versión:** v0.1
- **Definición:** Renta disponible media de los residentes: ingresos netos de impuestos y cotizaciones del conjunto de hogares de la sección, divididos entre su población.
- **Cálculo:** Cifra publicada por el INE (ADRH), a partir de datos tributarios. Los años publicados en otro seccionado se llevan al de 2021 como media ponderada por la población; si hay que repartir alguna sección, el estado pasa a «estimado».
- **Lectura:** Renta del año t con la población a 1 de enero de t + 1. No incluye el valor de uso de la vivienda propia. Va unos 22 meses por detrás del año en curso.

### `renta_hogar`

**2 · Renta neta media por hogar**

- **Unidad:** € por hogar y año
- **Familia:** Capacidad de pago
- **Fuentes:** `ine_adrh`
- **Versión:** v0.1
- **Definición:** Renta disponible media de los hogares de la sección.
- **Cálculo:** Cifra publicada por el INE (ADRH). En otros seccionados, media ponderada por el número de hogares (población entre tamaño medio del hogar), con el mismo estado que el indicador 1.
- **Lectura:** Es renta del hogar, con varios perceptores, no un sueldo. Es el denominador del alquiler mediano sobre renta media del barrio (14) y el ingreso de la ficha «hogar del barrio».

### `renta_uc_mediana`

**3 · Mediana de la renta por unidad de consumo**

- **Unidad:** € por unidad de consumo y año
- **Familia:** Capacidad de pago
- **Fuentes:** `ine_adrh`
- **Versión:** v0.1
- **Definición:** Mediana de la renta disponible por unidad de consumo (escala de la OCDE modificada): la mitad de la población de la sección vive en hogares con menos renta equivalente y la otra mitad, con más.
- **Cálculo:** Cifra publicada por el INE (ADRH) en cada escala; las medianas no se agregan. En otros seccionados se copia la de una sola sección de origen (la misma o la que aporta al menos el 95 % de los portales); si ninguna domina, queda sin dato.
- **Lectura:** Compara hogares de distinto tamaño. Es la base de los umbrales de pobreza relativa (indicador 5).

### `peso_salarios`

**4 · Peso de los salarios en la renta**

- **Unidad:** % de la renta bruta
- **Familia:** Capacidad de pago
- **Fuentes:** `ine_adrh`
- **Versión:** v0.2
- **Definición:** Parte de la renta bruta de los residentes de la sección que procede de salarios.
- **Cálculo:** Cifra publicada por el INE (ADRH, distribución por fuente de ingresos: salarios, pensiones, prestaciones por desempleo, otras prestaciones y otros ingresos, que suman 100). Los años publicados en otro seccionado se llevan al de 2021 como media ponderada por la renta bruta de cada sección (renta bruta media por persona × población); si hay que repartir alguna sección, el estado pasa a «estimado». Municipios, provincias, comunidades y España, con la cifra publicada.
- **Lectura:** Une la renta del barrio con los salarios: con un peso bajo, la renta depende más de pensiones, prestaciones u otras rentas. Sin dato en Álava hasta 2019, en Gipuzkoa en 2015 y en casi toda Navarra hasta 2020.

### `bajo_60_mediana`

**5 · Población por debajo del 60 % de la mediana de renta por unidad de consumo**

- **Unidad:** % de la población
- **Familia:** Capacidad de pago
- **Fuentes:** `ine_adrh`
- **Versión:** v0.2
- **Definición:** Población con ingresos por unidad de consumo por debajo del 60 % de la mediana de España (hasta 2022, de la del territorio fiscal común, sin el País Vasco ni Navarra).
- **Cálculo:** Cifra publicada por el INE (ADRH, umbrales relativos, ambos sexos). Los años publicados en otro seccionado se llevan al de 2021 como media ponderada por la población, porque el umbral es el mismo en toda España cada año; si hay que repartir alguna sección, el estado pasa a «estimado». Municipios, provincias, comunidades y España, con la cifra publicada.
- **Lectura:** Umbral estatal, no autonómico: un mismo ingreso cuenta igual en todo el territorio aunque el coste de la vida sea distinto. Ruptura en 2023: el umbral pasa de la mediana del territorio fiscal común a la de toda España. Sin dato en Álava hasta 2019, en Gipuzkoa en 2015 y en Navarra hasta 2020.

### `gini`

**6 · Índice de Gini**

- **Unidad:** índice (0–100)
- **Familia:** Capacidad de pago
- **Fuentes:** `ine_adrh`
- **Versión:** v0.2
- **Definición:** Índice de Gini de la renta por unidad de consumo de la sección: 0 si todos tienen la misma renta, 100 si una sola persona la concentra.
- **Cálculo:** Cifra publicada por el INE (ADRH), que antes de calcularlo sustituye el 1,5 % de las rentas más bajas y el 1,5 % de las más altas por el valor más próximo. En otros seccionados se copia el de una sola sección de origen (la misma o la que aporta al menos el 95 % de los portales); si ninguna domina, queda sin dato. Municipios, provincias, comunidades y España, con la cifra publicada.
- **Lectura:** Mide la desigualdad dentro del barrio, no entre barrios. Sin dato en Álava hasta 2019, en Gipuzkoa en 2015 y en Navarra hasta 2020.

### `salario_medio`

**7 · Salario medio anual por asalariado (total y de 26 a 35 años)**

- **Unidad:** € por asalariado y año (bruto)
- **Familia:** Capacidad de pago
- **Fuentes:** `aeat_mercado_trabajo`
- **Versión:** v0.2
- **Definición:** Salario medio anual bruto de los asalariados con domicilio fiscal en la provincia, en total y de 26 a 35 años.
- **Cálculo:** Cifra publicada por la AEAT (Mercado de trabajo y pensiones en las fuentes tributarias, tabla por provincia, edad y sexo): salarios / asalariados, en total y del tramo de 26 a 35 años; la comunidad y España, con su cifra publicada. El País Vasco y Navarra no están en la estadística (domicilio fiscal foral) y van sin dato.
- **Lectura:** Es salario real del año: incluye a quien trabajó pocos meses. Es una media, no una mediana; la ficha «joven de 26 a 35» la pasa a mediana con la relación mediana/media del salario medio estimado de su comunidad, corregida con la ECV para lo cobrado en el año (también quien trabajó pocos meses), y después a neto mensual repartido en 12, con la cotización del trabajador y la retención media de la AEAT por comunidad y tramo de renta (plan §3.1, método B).

### `alquiler_mes`

**8 · Alquiler mensual (mediana)**

- **Unidad:** € por mes
- **Familia:** Coste de la vivienda · Quedarse
- **Fuentes:** `mivau_serpavi`
- **Versión:** v0.1
- **Definición:** Mediana del alquiler mensual de los contratos de vivienda habitual vigentes en la sección, por tipología (colectiva y unifamiliar); se publican también el primer y el tercer cuartil.
- **Cálculo:** Cifra publicada por el MIVAU (SERPAVI), a partir de los alquileres declarados en el IRPF y del Catastro, en el seccionado de 2021 para toda la serie. Sin dato con menos de 10 contratos.
- **Lectura:** Es el parque alquilado, no los contratos nuevos: quien entra hoy paga más. Solo cuenta a los caseros que son personas físicas y declaran el alquiler como vivienda habitual en el IRPF: deja fuera las sociedades y la vivienda pública, el alquiler no declarado y el alquiler a parientes (metodología del MIVAU, 18-mar-2026). El País Vasco y Navarra entran en el SERPAVI entre 2021 y 2024.

### `alquiler_m2`

**9 · Alquiler por metro cuadrado**

- **Unidad:** € por m² y mes
- **Familia:** Coste de la vivienda · Quedarse
- **Fuentes:** `mivau_serpavi`
- **Versión:** v0.1
- **Definición:** Mediana del alquiler mensual por metro cuadrado de los contratos de vivienda habitual vigentes en la sección, por tipología (colectiva y unifamiliar).
- **Cálculo:** Cifra publicada por el MIVAU (SERPAVI), con la superficie del Catastro.
- **Lectura:** Permite comparar secciones con viviendas de distinto tamaño y es la base del sueldo necesario (21). Mismo universo que el 8: solo caseros que son personas físicas y declaran el alquiler en el IRPF.

### `var_alquiler`

**10 · Variación anual del alquiler**

- **Unidad:** % de variación anual
- **Familia:** Coste de la vivienda · Quedarse
- **Fuentes:** `ine_ipva`
- **Versión:** v0.3
- **Definición:** Variación anual del Índice de Precios de Vivienda en Alquiler.
- **Cálculo:** Cifra publicada por el INE (IPVA), que sigue los mismos contratos y separa los nuevos de los ya existentes.
- **Lectura:** Es un índice, no un nivel de precio: sirve para la tendencia, no para comparar cuánto se paga.

### `precio_compra_m2`

**11 · Precio de compraventa por metro cuadrado**

- **Unidad:** € por m²
- **Familia:** Coste de la vivienda
- **Fuentes:** `registradores`
- **Versión:** v0.3
- **Definición:** Precio medio por metro cuadrado de las compraventas de vivienda inscritas en los registros de la propiedad.
- **Cálculo:** Cifra publicada por el Colegio de Registradores (Estadística Registral Inmobiliaria, datos abiertos con licencia ODbL): precio medio por m² de vivienda del año, el del cuarto trimestre, que acumula el año natural; provincia, comunidad y España, cada uno con su cifra publicada.
- **Lectura:** Es precio de compraventa inscrita, no de oferta ni de tasación. No se compara con el precio por m² del Notariado, que mide otra superficie; provincia como nivel más fino.

### `valor_tasado_m2`

**12 · Valor tasado por metro cuadrado**

- **Unidad:** € por m²
- **Familia:** Coste de la vivienda
- **Fuentes:** `mivau_valor_tasado`
- **Versión:** v0.3
- **Definición:** Valor tasado medio por metro cuadrado de la vivienda libre.
- **Cálculo:** Cifra trimestral publicada por el MIVAU a partir de las tasaciones hipotecarias; el año es la media de sus cuatro trimestres ponderada por el número de tasaciones.
- **Lectura:** Valor de tasación, no precio pagado; solo municipios de más de 25.000 habitantes.

### `precio_oferta`

**13 · Precio de oferta (alquiler y venta)**

- **Unidad:** € por m² (alquiler: por m² y mes)
- **Familia:** Coste de la vivienda · Entrar
- **Fuentes:** `portales`
- **Versión:** Solo web
- **Definición:** Precio medio por metro cuadrado de los anuncios de alquiler y de venta.
- **Cálculo:** Cifra mensual de los informes agregados de la sala de prensa de cada portal (Idealista: extracción del autor, casada con los códigos del INE en inventario/portales\_idealista\_territorios.csv; formato en R/fuente\_portales.R); nunca anuncios individuales. Un valor por año, portal y operación: la media de los meses publicados, con 9 como mínimo (con menos, sin dato), o la cifra anual si el portal la publica; en cada nivel, la que publica el portal para ese nivel. El último mes del año ya no se usa (10-nov-2026). Capa desmontable (PORTALES=FALSE por defecto) y solo web: no está en la tabla larga ni en las descargas.
- **Lectura:** Es precio de oferta, un dato privado de oferta: no se mezcla con contratos, escrituras ni tasaciones, ni un portal con otro.

### `esfuerzo_residentes`

**14 · Alquiler mediano sobre renta media del barrio**

- **Unidad:** % de la renta del hogar
- **Familia:** Esfuerzo · Quedarse
- **Fuentes:** `mivau_serpavi`, `ine_adrh`
- **Versión:** v0.1
- **Definición:** Parte de la renta anual del hogar medio de la sección, la de todos sus hogares (propietarios incluidos), que se iría en el alquiler mediano de esa misma sección.
- **Cálculo:** Alquiler mensual mediano de la vivienda colectiva × 12 / renta neta media por hogar, del mismo año, × 100. Sección censal y municipio. Si alguno de los dos términos está en secreto o falta, la cifra también.
- **Lectura:** No es el esfuerzo de quien alquila: divide el alquiler de los contratos vigentes entre la renta media de todos los hogares de la sección, propietarios incluidos, y apenas distingue barrios (en 2024, mediana del 18,3 % en el quintil de secciones con menos renta por hogar y del 17,5 % en el de más). Los barrios caros parecen asequibles porque los habita gente con más renta.

### `peso_alquiler_ingreso`

**15 · Peso del alquiler en el ingreso**

- **Unidad:** % del ingreso de referencia
- **Familia:** Esfuerzo · Quedarse
- **Fuentes:** `mivau_serpavi`, `aeat_mercado_trabajo`, `boe_smi`, `inss_pensiones`
- **Versión:** v0.1
- **Definición:** Parte del ingreso neto mensual de una ficha (salario mínimo, joven, pensionista o el sueldo del usuario) que se iría en el alquiler de 50 m² de la sección.
- **Cálculo:** Alquiler mediano por m² de la vivienda colectiva × 50 / ingreso neto mensual de la ficha repartido en 12 pagas, × 100. Se calcula en la web con la ficha elegida, con el ingreso de la ficha del mismo año que el alquiler (el salario mínimo, el salario del joven y la pensión de cada año, de 2015 a 2024); si la ficha no tiene ese año, se usa el último y se indica.
- **Lectura:** Mide lo que se llevaría el alquiler de los contratos vigentes de la sección (quien ya vive de alquiler) con un ingreso dado; no es el precio de entrar hoy, que mide la oferta. Se lee por tramos (hasta el 30 %, del 30 al 40 % y más del 40 %), no como cifra exacta.

### `anios_salario_compra`

**16 · Años de salario para comprar**

- **Unidad:** años
- **Familia:** Esfuerzo
- **Fuentes:** `mivau_valor_tasado`, `aeat_mercado_trabajo`
- **Versión:** v0.3
- **Definición:** Años de salario bruto de referencia que costaría comprar una vivienda tipo.
- **Cálculo:** Valor tasado por m² × superficie tipo (80 m² por defecto) / salario medio anual bruto por asalariado (AEAT), del mismo año; en un municipio, el salario de su provincia.
- **Lectura:** Usa el valor de tasación, no el precio escriturado, y no tiene en cuenta la financiación ni la entrada; ver la cuota hipotecaria sobre la renta del hogar (17). Sin dato en País Vasco y Navarra, sin salario de la AEAT.

### `esfuerzo_hipotecario`

**17 · Cuota hipotecaria sobre la renta del hogar**

- **Unidad:** % de la renta del hogar
- **Familia:** Esfuerzo
- **Fuentes:** `mivau_valor_tasado`, `ine_adrh`, `bde_accesibilidad`, `registradores`
- **Versión:** v0.3
- **Definición:** Parte de la renta neta media de los hogares del territorio que se iría en la cuota del primer año de una hipoteca sobre la vivienda tipo: la superficie media de las compraventas de vivienda en España.
- **Cálculo:** Cuota anual del primer año de un préstamo francés sobre el 80 % del valor tasado de la vivienda tipo, al tipo de los préstamos nuevos para adquisición de vivienda del Banco de España (media de los doce meses del año) y al plazo medio de las hipotecas nuevas (media de doce trimestres), dividida entre la renta neta media por hogar del ADRH (INE) del mismo año y territorio, × 100. La vivienda tipo y el plazo son los del esfuerzo teórico del Banco de España: la superficie media de las compraventas de vivienda en España según Registradores (media de tres años) y el plazo medio de sus hipotecas nuevas. La renta es la publicada en cada nivel; donde el INE no la publica, sin dato en la provincia y la comunidad (Navarra hasta 2020, Álava y el País Vasco hasta 2019, Gipuzkoa en 2015) y, en España hasta 2020, la media de los municipios ponderada por hogares, estimada.
- **Lectura:** Es una cuenta teórica: supone que se tiene el 20 % restante y los gastos de compra. Usa los supuestos del «esfuerzo teórico del primer año» del Banco de España de la Máquina del tiempo (vivienda tipo, préstamo, tipo y plazo), pero no su renta ni su precio: el Banco divide por la renta disponible del hogar mediano, que no se publica por territorio, y aquí va la renta neta media de todos los hogares del territorio, que es más alta, con el valor tasado. Por eso esta cifra queda por debajo de la del Banco.

### `hogares_alquiler`

**18 · Hogares en alquiler**

- **Unidad:** % de los hogares
- **Familia:** Estructura y presión
- **Fuentes:** `ine_censo2021`, `ine_censo2011`
- **Versión:** v0.1
- **Definición:** Hogares que viven de alquiler sobre el total de hogares (viviendas principales) de la sección.
- **Cálculo:** Cifra de los Censos de Población y Viviendas 2021 y 2011 del INE, en el seccionado de 2021; la de 2011, llevada desde las secciones del Censo 2011 con su tabla de paso. Por municipio, en 2021, la suma de los recuentos de sus secciones (viviendas principales convencionales, el denominador del INE); en 2011, la cifra de las tablas municipales del Censo 2011 donde la hay (municipios de más de 1.000 habitantes) y, en los demás, la suma de sus secciones llevadas a 2021 (viviendas principales).
- **Lectura:** Es una fotografía de dos fechas, no una serie anual. El Censo 2011 es muestral: sus cifras por sección son estimaciones.

### `viviendas_turisticas`

**19 · Viviendas de uso turístico sobre el total de viviendas**

- **Unidad:** % de las viviendas
- **Familia:** Estructura y presión
- **Fuentes:** `ine_vut`
- **Versión:** v0.1
- **Definición:** Viviendas de uso turístico sobre el total de viviendas de la sección.
- **Cálculo:** Viviendas turísticas de la estadística experimental del INE (anuncios de plataformas) sobre el total de viviendas del Censo, el denominador que usa el INE: el de 2011 hasta febrero de 2023 y el de 2021 desde agosto de 2023. De agosto de 2020 a febrero de 2023, en las secciones del Censo 2011, y desde febrero de 2024, en el seccionado de 2024, llevados al de 2021 con su tabla de paso; semestral. Por municipio, el porcentaje que publica el INE, en los mismos periodos; hasta febrero de 2023, el INE da los municipios con su término de 2011: en los que cambiaron después, la cifra es la de ese término (con una nota), y los creados después van sin cifra.
- **Lectura:** Mide la presión del uso turístico. Numerador y denominador no son del mismo año: las viviendas son las del Censo 2011 hasta febrero de 2023 y las del Censo 2021 desde febrero de 2024. Los meses de referencia cambiaron en 2024 (de febrero y agosto a mayo y noviembre).

### `zona_tensionada`

**20 · Zona de mercado residencial tensionado declarada**

- **Unidad:** categoría (2 todo el municipio, 1 una parte, 0 ninguna)
- **Familia:** Estructura y presión
- **Fuentes:** `zonas_tensionadas`
- **Versión:** v0.4
- **Definición:** Municipio o ámbito declarado zona de mercado residencial tensionado al amparo de la Ley 12/2023, en vigor a 31 de diciembre de cada año.
- **Cálculo:** Resoluciones trimestrales del MIVAU en el BOE con la relación de zonas declaradas por las comunidades autónomas (art. 18.2.d): vigencia de tres años desde el día siguiente a la publicación. 2 si la declaración cubre todo el municipio; 1 si cubre una parte (núcleos, barrios o distritos), que se pinta en el municipio entero con su propia categoría; 0 sin declaración en vigor.
- **Lectura:** Es una capa de política pública, no una medida del mercado: dice dónde rigen las medidas de la Ley 12/2023 (límites a la renta de los nuevos contratos y definición propia de gran tenedor), no cuánto cuesta la vivienda.

### `sueldo_necesario`

**21 · Sueldo neto necesario para no pasar del umbral**

- **Unidad:** € netos por mes
- **Familia:** Esfuerzo · Quedarse
- **Fuentes:** `mivau_serpavi`
- **Versión:** v0.1
- **Definición:** Sueldo neto mensual necesario para que el alquiler mensual mediano de la sección no pase del 30 % del sueldo. Al lado, el mínimo teórico: el mismo cálculo con un piso de 50 m².
- **Cálculo:** Alquiler mensual mediano de la vivienda colectiva / 0,30 (umbral cambiable al 40 %). Mínimo teórico (corte superficie, grupo 50): alquiler mediano por m² de la vivienda colectiva × 50 / 0,30 (superficie cambiable a 70 y 90 m² en la web). Cada cifra lleva el estado de su alquiler.
- **Lectura:** Es el alquiler expresado en otra unidad, no un indicador nuevo. La cifra principal paga la vivienda alquilada mediana de la sección, de unos 79 m² (mediana, por sección, del cociente entre el alquiler mensual mediano y el alquiler mediano por m²; no es la mediana de las superficies); el mínimo de 50 m² queda por debajo y no se da sin ella. El 30 % es una convención y solo cuenta el alquiler: la Ley 12/2023 y Eurostat cuentan además los suministros y usan la renta del hogar. En la web se pueden añadir los otros gastos de vivienda de los inquilinos (ECV).

### `sobrecarga`

**22 · Tasa de sobrecarga por gastos de vivienda (método Eurostat)**

- **Unidad:** % de las personas
- **Familia:** Sobrecarga y acceso (encuesta)
- **Fuentes:** `ine_ecv`, `eurostat_ilc_lvho07`, `eurostat_ilc_lvho07_r`, `eurostat_ilc_lvho07d`
- **Versión:** v0.1
- **Definición:** Personas que viven en hogares cuyo gasto total en vivienda, neto de ayudas, supera el 40 % de su renta disponible, también neta de ayudas.
- **Cálculo:** Microdatos de la ECV con el método de Eurostat: de la hipoteca, solo los intereses; renta del año anterior; ponderación por persona. Reproduce las cifras de Eurostat (±0,1 puntos), también las de España por grado de urbanización (ilc\_lvho07d). Los cruces por comunidad, tenencia, edad y grado de urbanización agrupan tres olas.
- **Lectura:** Mide la carga de quien ya tiene casa; la dominan los propietarios sin hipoteca y no ve a quien no ha podido emanciparse. Se lee junto a la búsqueda de vivienda sin éxito (23) y por tenencia, sobre todo en el alquiler a precio de mercado.

### `busqueda_sin_exito`

**23 · Búsqueda de vivienda sin éxito**

- **Unidad:** % de las personas de 16 o más años
- **Familia:** Sobrecarga y acceso (encuesta)
- **Fuentes:** `ine_ecv_modulo`
- **Versión:** v0.1
- **Definición:** Personas de 16 o más años que han buscado vivienda activamente en los últimos 12 meses sin llegar a cambiarse.
- **Cálculo:** Cifra publicada por el INE en las tablas del módulo de 2025 de la ECV sobre dificultades de acceso a la vivienda, con la razón principal (sobre todo, el precio).
- **Lectura:** Es un corte único (2025). Ve a quien intenta entrar y no puede, al contrario que la sobrecarga.

### `pobreza_tras_vivienda`

**24 · Tasa de riesgo de pobreza tras los gastos de vivienda**

- **Unidad:** % de las personas
- **Familia:** Sobrecarga y acceso (encuesta)
- **Fuentes:** `ine_ecv`, `eurostat_ilc_li48`, `eurostat_ilc_li45`
- **Versión:** v1.2
- **Definición:** Personas cuya renta disponible por unidad de consumo, una vez restado el gasto total en vivienda, queda por debajo del umbral de riesgo de pobreza (60 % de la mediana de la renta por unidad de consumo antes de restar la vivienda).
- **Cálculo:** Microdatos de la ECV con el método de Eurostat (ilc\_li48): renta disponible del año anterior menos 12 veces el gasto mensual en vivienda (de la hipoteca, solo intereses), entre las unidades de consumo de la escala de la OCDE modificada; umbral de la ola sin recalcular; ponderación por persona. Reproduce las cifras de España de Eurostat, también por edad (ilc\_li45) y grado de urbanización (±0,1 puntos). Los cruces por comunidad, tenencia y edad agrupan tres olas.
- **Lectura:** Es la versión estadística del enfoque residual: no fija un porcentaje máximo de gasto, sino si lo que queda tras pagar la vivienda llega al umbral de pobreza. Se lee junto a la sobrecarga (22), que mide la proporción de la renta, y por tenencia, sobre todo en el alquiler.

### `precio_escriturado_m2`

**25 · Precio escriturado de compraventa por metro cuadrado**

- **Unidad:** € por m²
- **Familia:** Coste de la vivienda
- **Fuentes:** `notariado`
- **Versión:** Solo web
- **Definición:** Precio medio por metro cuadrado de las compraventas de vivienda escrituradas ante notario en los últimos 12 meses (todas las viviendas: nuevas y usadas, pisos y unifamiliares).
- **Cálculo:** Cifra publicada por el Consejo General del Notariado en su Portal Estadístico (capa del mapa de precios, consultada en cada actualización y guardada con su fecha): una foto móvil de 12 meses, sin serie pública. Con menos de 20 compraventas con precio y superficie informados, el atlas no publica el precio (secreto). Cada nivel con su cifra publicada; nada se agrega.
- **Lectura:** Es precio escriturado, no de oferta, de tasación ni inscrito: no se compara con el precio por m² de Registradores (11), que mide otra superficie. Una sola foto de 12 meses, fechada en la ficha. © Consejo General del Notariado, solo uso no comercial: se ve en el mapa y en la ficha, sin descarga.

### `precio_escriturado_vivienda`

**26 · Precio escriturado medio por compraventa de vivienda**

- **Unidad:** € por vivienda
- **Familia:** Coste de la vivienda
- **Fuentes:** `notariado`
- **Versión:** Solo web
- **Definición:** Precio medio de las compraventas de vivienda escrituradas ante notario en los últimos 12 meses.
- **Cálculo:** Cifra publicada por el Consejo General del Notariado en su Portal Estadístico, de la misma foto de 12 meses que el 25 y con el mismo umbral de 20 compraventas informadas. La superficie media no se publica aparte: es este precio entre el del 25.
- **Lectura:** Precio por vivienda, sea cual sea su tamaño: sube donde las viviendas que se venden son más grandes. © Consejo General del Notariado, solo uso no comercial: se ve en el mapa y en la ficha, sin descarga.

### `compraventas_notariado`

**27 · Compraventas de vivienda escrituradas en 12 meses**

- **Unidad:** compraventas
- **Familia:** Estructura y presión
- **Fuentes:** `notariado`
- **Versión:** Solo web
- **Definición:** Número de compraventas de vivienda escrituradas ante notario en los últimos 12 meses.
- **Cálculo:** Cifra publicada por el Consejo General del Notariado en su Portal Estadístico, de la misma foto que el 25. Se publica en todos los territorios que la traen, sin umbral: es el recuento que sostiene el precio. Un municipio sin compraventas en los 12 meses no sale en la fuente (sin dato).
- **Lectura:** Dice cuántas compraventas sostienen el precio del 25 y el 26, y el tamaño del mercado de compra. Es fecha de firma de la escritura, no de inscripción. © Consejo General del Notariado, solo uso no comercial: se ve en el mapa y en la ficha, sin descarga.

### `hipotecas_compra_vivienda`

**28 · Hipotecas para compra de vivienda**

- **Unidad:** hipotecas al año
- **Familia:** Estructura y presión
- **Fuentes:** `notariado_cien`
- **Versión:** Solo web
- **Definición:** Número de hipotecas inmobiliarias firmadas ante notario en el año cuya finalidad es la adquisición de vivienda.
- **Cálculo:** Cifra anual publicada por el CIEN del Consejo General del Notariado («Estadísticas al completo»: acto 1203, hipoteca inmobiliaria, subcategoría adquisición de vivienda), en España, comunidad y provincia, desde 2007; solo los años con los doce meses publicados. Andalucía sale de la suma de sus ocho provincias, porque el CIEN la da con Ceuta y Melilla, que van juntas como una provincia y quedan sin dato.
- **Lectura:** Es fecha de firma (autorización), no de inscripción: no coincide con la Estadística de Hipotecas del INE, que cuenta las inscritas y todas las finalidades. © Consejo General del Notariado, solo uso no comercial: se ve en el mapa y en la ficha, sin descarga.

### `cuantia_hipoteca_vivienda`

**29 · Cuantía media de las hipotecas para compra de vivienda**

- **Unidad:** € por hipoteca
- **Familia:** Coste de la vivienda
- **Fuentes:** `notariado_cien`
- **Versión:** Solo web
- **Definición:** Importe medio del préstamo de las hipotecas para la adquisición de vivienda firmadas ante notario en el año.
- **Cálculo:** Cifra anual publicada por el CIEN del Consejo General del Notariado (la misma serie que el 28, cuantía promedio). Andalucía, sin Ceuta y Melilla: media de sus ocho provincias ponderada por las hipotecas con cuantía informada, que reproduce la media publicada de cada comunidad (compuerta notariado\_cien\_cuantia).
- **Lectura:** Es el importe del préstamo, no el precio de la vivienda. © Consejo General del Notariado, solo uso no comercial: se ve en el mapa y en la ficha, sin descarga.

### `valor_escriturado_vivienda`

**30 · Valor escriturado medio de la compraventa de vivienda libre**

- **Unidad:** € por vivienda
- **Familia:** Coste de la vivienda
- **Fuentes:** `mivau_transacciones`
- **Versión:** v1.4
- **Definición:** Valor medio declarado en las escrituras de compraventa de vivienda libre firmadas ante notario en el año.
- **Cálculo:** Cifras trimestrales del MIVAU a partir de las escrituras del Consejo General del Notariado: el año es el valor total de sus cuatro trimestres entre el número de compraventas de vivienda libre de esos trimestres (una media ponderada); sin los cuatro, sin dato. La compuerta comprueba que el valor total entre el número reproduce el valor medio trimestral que publica el Ministerio.
- **Lectura:** Precio declarado en la escritura por vivienda, sea cual sea su tamaño (no por m²), y solo de la vivienda libre. Serie desde 2004, en euros de cada año. No se compara con el 26 (foto de 12 meses del Portal Estadístico del Notariado, todas las viviendas) ni con el 11 (Registradores, fecha de inscripción).

### `compraventas_vivienda`

**31 · Compraventas de vivienda escrituradas en el año**

- **Unidad:** compraventas
- **Familia:** Estructura y presión
- **Fuentes:** `mivau_transacciones`
- **Versión:** v1.4
- **Definición:** Número de compraventas de vivienda (libre y protegida, nueva y usada) escrituradas ante notario en el año.
- **Cálculo:** Suma de las cuatro cifras trimestrales del MIVAU, a partir de las escrituras del Consejo General del Notariado; sin los cuatro trimestres, sin dato. España, comunidades y provincias, de su tabla territorial; los municipios, de su tabla municipal, que los trae todos. En los municipios segregados desde 2004 (inventario/mivau\_segregaciones.csv), los años con un término distinto del de 2021 quedan sin dato, en el municipio nuevo y en el de origen.
- **Lectura:** Tamaño del mercado de compra y su ciclo desde 2004. Cuenta por fecha de firma de la escritura, no de inscripción: no es la cifra de Registradores, ni la foto de 12 meses del Portal Estadístico del Notariado (27).

### `renovar_mudarse`

**32 · Diferencia entre mudarse y renovar el alquiler**

- **Unidad:** € al mes de diferencia
- **Familia:** Coste de la vivienda · Quedarse
- **Fuentes:** `mivau_serpavi`, `ine_ipva`
- **Versión:** v1.4
- **Definición:** Cuánto más pagaría al mes, en el año, quien deja un contrato de alquiler firmado en 2021 y firma uno nuevo por una vivienda parecida, frente a quien lo renueva, para una vivienda con el alquiler mediano de la sección en 2021.
- **Cálculo:** Alquiler mensual mediano de la vivienda colectiva en 2021 (SERPAVI) × (índice del IPVA de los contratos nuevos del año / el de 2021 − índice de los contratos existentes del año / el de 2021), con los índices de la provincia del territorio (en la comunidad, los suyos). Al lado, las dos cifras: renovar, el alquiler de 2021 × la subida de los contratos existentes; mudarse, × la de los nuevos. De 2022 a 2024: el IPVA separa los contratos desde 2021.
- **Lectura:** Supone que el contrato de 2021 se firmó al alquiler mediano de la sección ese año, que mezcla contratos de todas las edades y queda por debajo del de los firmados en 2021: las dos cifras y su diferencia se quedan cortas. Renovar es lo que subieron de media los contratos que siguen, no el máximo que permitía la ley en cada actualización; mudarse, lo que subieron los alquileres de los contratos firmados cada año en viviendas comparables. Los índices son provinciales: dentro de una provincia, la diferencia en porcentaje es la misma y solo cambia el nivel del alquiler. Sin País Vasco ni Navarra, que el IPVA no cubre.

### `anios_ahorro_entrada`

**33 · Años de ahorro para la entrada**

- **Unidad:** años
- **Familia:** Esfuerzo
- **Fuentes:** `mivau_transacciones`, `ine_adrh`
- **Versión:** v1.4
- **Definición:** Años que tarda el hogar medio del territorio en ahorrar la entrada (20 % del precio) y los gastos de compra (10 %) de la vivienda libre media escriturada en el año, si ahorra el 20 % de su renta neta.
- **Cálculo:** (0,20 + 0,10) × valor escriturado medio de la compraventa de vivienda libre (30) / (0,20 × renta neta media por hogar del ADRH), del mismo año y territorio. En la web, el ahorro se cambia al 10 o al 30 % (la cifra se multiplica por 2 o por 2/3). La renta es la publicada en cada nivel; donde el INE no la publica, como en la cuota hipotecaria (17): sin dato en la provincia y la comunidad y, en España hasta 2020, la media de los municipios ponderada por hogares, estimada.
- **Lectura:** Cuenta teórica: sin intereses del ahorro ni subida de los precios mientras se ahorra, con el precio y la renta del mismo año. La vivienda es la media de las escrituradas en el año (vivienda libre, de cualquier tamaño), no una vivienda tipo, y la renta, la media de todos los hogares, propietarios incluidos, más alta que la de quien compra su primera vivienda. Los gastos de compra cambian con la comunidad y con que la vivienda sea nueva o usada. Complementa la cuota hipotecaria sobre la renta del hogar (17), que da la entrada por ahorrada.

### `viviendas_no_principales`

**34 · Viviendas no principales**

- **Unidad:** % de las viviendas
- **Familia:** Estructura y presión
- **Fuentes:** `ine_censo2021`
- **Versión:** v1.4
- **Definición:** Viviendas sin nadie empadronado a 1 de enero de 2021 (segundas residencias, vacías y viviendas de temporada o de uso turístico, sin distinguir) sobre el total de viviendas de la sección.
- **Cálculo:** Censo de Población y Viviendas 2021 del INE, en el seccionado de 2021: viviendas no principales / viviendas de la sección. Por municipio, la suma de los recuentos de sus secciones; España, comunidades y provincias, la cifra publicada (viviendas familiares convencionales, tabla 59521).
- **Lectura:** Una vivienda es principal si alguien está empadronado en ella: el padrón no recoge a todos los que viven en una vivienda ni separa la segunda residencia de la vacía. Fotografía a 1 de enero de 2021, no serie. Las vacías por consumo eléctrico (35) son otra clasificación del mismo Censo, no una parte de estas.

### `viviendas_vacias`

**35 · Viviendas vacías**

- **Unidad:** % de las viviendas
- **Familia:** Estructura y presión
- **Fuentes:** `ine_censo2021`
- **Versión:** v1.4
- **Definición:** Viviendas sin contrato de suministro eléctrico o con un consumo en 2020 menor que el de 15 días al año de una vivienda media de su municipio, sobre el total de viviendas del municipio.
- **Cálculo:** Clasificación de las viviendas del Censo de Población y Viviendas 2021 del INE por su consumo eléctrico de 2020 (declaraciones de las compañías eléctricas; tabla 59531, revisada el 22-11-2024): viviendas vacías / viviendas. Municipios de más de 1.000 habitantes, provincias, comunidades y España; los municipios de 1.000 habitantes o menos solo cuentan en la cifra de su provincia.
- **Lectura:** Estimación a partir del consumo eléctrico, sin visita a las viviendas: no comprueba que estén desocupadas. No depende del padrón: no es una parte de las viviendas no principales (34). No se compara con los Censos de 2001 y 2011, que clasificaban las viviendas con la visita del agente censal. Fotografía, no serie.

### `viviendas_uso_esporadico`

**36 · Viviendas de uso esporádico**

- **Unidad:** % de las viviendas
- **Familia:** Estructura y presión
- **Fuentes:** `ine_censo2021`
- **Versión:** v1.4
- **Definición:** Viviendas con un consumo eléctrico en 2020 de 251 a 750 kWh, el de uno a tres meses de uso al año según el INE, sobre el total de viviendas del municipio.
- **Cálculo:** Clasificación de las viviendas del Censo de Población y Viviendas 2021 del INE por su consumo eléctrico de 2020 (declaraciones de las compañías eléctricas; tabla 59531, revisada el 22-11-2024): viviendas de uso esporádico / viviendas. Municipios de más de 1.000 habitantes, provincias, comunidades y España; los municipios de 1.000 habitantes o menos solo cuentan en la cifra de su provincia.
- **Lectura:** Estimación a partir del consumo eléctrico, sin visita a las viviendas. El umbral es el mismo en todos los municipios, aunque el consumo medio cambia con el clima (el de las vacías, 35, es propio de cada municipio). No depende del padrón. Fotografía, no serie.

### `carga_alquiler_renta`

**37 · Carga media del alquiler sobre la renta media**

- **Unidad:** % de la renta media
- **Familia:** Esfuerzo
- **Fuentes:** `ine_ecv`
- **Versión:** v1.4
- **Definición:** Alquiler y gastos de la vivienda (suministros, comunidad y demás) de los hogares que alquilan a precio de mercado, en media, sobre su renta disponible media: el cociente del criterio a) de zona de mercado residencial tensionado de la Ley 12/2023 (art. 18.3), que fija el 30 %.
- **Cálculo:** Microdatos de la Encuesta de Condiciones de Vida del INE (hogares, con su factor): 100 × suma de 12 × gasto mensual de la vivienda (HH070) / suma de la renta disponible del año anterior (HY020), en los hogares en alquiler a precio de mercado. España, cada ola desde 2016; comunidades, con la ola y las dos anteriores juntas (trienio), cada una con el mismo peso.
- **Lectura:** Es un cociente de medias, no la media de lo que paga cada hogar: los hogares con más renta pesan más. La declaración de zona tensionada se hace por municipio con los datos que reúne cada comunidad: esta cifra, de una encuesta por comunidad, es contexto y no un veredicto. La renta es la del año anterior a la encuesta; el gasto, el del momento de la entrevista. En las comunidades, la cifra de un año junta esa ola y las dos anteriores.

### `carga_hipoteca_renta`

**38 · Carga media de la hipoteca sobre la renta media**

- **Unidad:** % de la renta media
- **Familia:** Esfuerzo
- **Fuentes:** `ine_ecv`
- **Versión:** v1.4
- **Definición:** Cuota completa de la hipoteca de la vivienda (capital e intereses) de los hogares propietarios con hipoteca, en media, sobre su renta disponible media: el cociente del criterio a) de zona tensionada de la Ley 12/2023 (art. 18.3), sin los demás gastos de la vivienda.
- **Cálculo:** Microdatos de la ECV del INE (hogares, con su factor): 100 × suma de 12 × cuota mensual de la hipoteca (cuotahip) / suma de la renta disponible del año anterior (HY020), en los hogares en propiedad con hipoteca que declaran la cuota. España, cada ola desde 2016; comunidades, con la ola y las dos anteriores juntas (trienio), cada una con el mismo peso.
- **Lectura:** Sin los gastos y suministros que la ley suma a la carga: la encuesta los da junto con los intereses de la hipoteca (HH070), y sumarlos contaría los intereses dos veces, así que la cifra se queda corta. Quedan fuera los hipotecados que no declaran la cuota (el 7,4 % en 2025). La declaración de zona tensionada se hace por municipio con los datos que reúne cada comunidad: esta cifra, de una encuesta por comunidad, es contexto y no un veredicto. En las comunidades, la cifra de un año junta esa ola y las dos anteriores.

### `sobreesfuerzo_alquiler`

**39 · Inquilinos que dedican a la vivienda más del 30 % de su renta**

- **Unidad:** % de los hogares en alquiler
- **Familia:** Esfuerzo
- **Fuentes:** `ine_ecv`
- **Versión:** v1.4
- **Definición:** Hogares que alquilan a precio de mercado cuyo alquiler y gastos de la vivienda pasan del 30 % de su renta disponible, sobre el total de esos hogares.
- **Cálculo:** Microdatos de la ECV del INE: hogares en alquiler a precio de mercado con 12 × gasto mensual de la vivienda (HH070) por encima del 30 % de su renta disponible del año anterior (HY020), con su factor; una renta de 0 o negativa cuenta por encima. España, cada ola desde 2016; comunidades, con la ola y las dos anteriores juntas (trienio), cada una con el mismo peso.
- **Lectura:** Umbral del 30 % de la Ley 12/2023, por hogar. No es la tasa de sobrecarga de Eurostat (22), que usa el 40 %, cuenta personas y resta las ayudas a la vivienda: las dos no se mezclan. En las comunidades, la cifra de un año junta esa ola y las dos anteriores.

### `sobreesfuerzo_hipoteca`

**40 · Hipotecados cuya cuota pasa del 30 % de su renta**

- **Unidad:** % de los hogares con hipoteca
- **Familia:** Esfuerzo
- **Fuentes:** `ine_ecv`
- **Versión:** v1.4
- **Definición:** Hogares propietarios con hipoteca cuya cuota completa (capital e intereses) pasa del 30 % de su renta disponible, sobre el total de los que declaran la cuota.
- **Cálculo:** Microdatos de la ECV del INE: hogares en propiedad con hipoteca con 12 × cuota mensual (cuotahip) por encima del 30 % de su renta disponible del año anterior (HY020), con su factor; una renta de 0 o negativa cuenta por encima; sin cuota declarada, fuera. España, cada ola desde 2016; comunidades, con la ola y las dos anteriores juntas (trienio), cada una con el mismo peso.
- **Lectura:** Solo la cuota, sin los demás gastos de la vivienda. Complementa la cuota hipotecaria sobre la renta del hogar (17), que es teórica: la de una compra del año con el valor tasado y la renta del ADRH. En las comunidades, la cifra de un año junta esa ola y las dos anteriores.

### `subida_alquiler_ipc`

**41 · Subida del alquiler en cinco años sobre la del IPC**

- **Unidad:** puntos sobre el IPC
- **Familia:** Coste de la vivienda
- **Fuentes:** `ine_ipva`, `ine_ipc`
- **Versión:** v1.4
- **Definición:** Diferencia, en puntos, entre lo que subió el alquiler en los cinco años anteriores y lo que subió el IPC de la comunidad en esos años: la cuenta del criterio b) de zona de mercado residencial tensionado de la Ley 12/2023 (art. 18.3), que pide al menos 3 puntos.
- **Cálculo:** 100 × (índice del IPVA del año / el de cinco años antes − 1) − 100 × (media anual del IPC general de la comunidad del territorio del año / la de cinco años antes − 1), con el IPC de la tabla 76150 del INE (base 2025) y, en España, el nacional. Al lado, las dos subidas. Años naturales, de 2016 a 2024: el IPVA empieza en 2011.
- **Lectura:** Es la cuenta de la ley con una fuente, no la declaración: la hace cada comunidad para un ámbito concreto, con los cinco años anteriores a la fecha de la declaración y sus propios datos, y otra fuente de precio puede dar otro resultado (el 42 y el 43 la hacen con la compra). El IPVA sigue los alquileres declarados en el IRPF, contratos nuevos y existentes juntos. Sin País Vasco ni Navarra, que el IPVA no cubre.

### `subida_tasado_ipc`

**42 · Subida del valor tasado en cinco años sobre la del IPC**

- **Unidad:** puntos sobre el IPC
- **Familia:** Coste de la vivienda
- **Fuentes:** `mivau_valor_tasado`, `ine_ipc`
- **Versión:** v1.4
- **Definición:** Diferencia, en puntos, entre lo que subió el valor tasado de la vivienda libre por m² en los cinco años anteriores y lo que subió el IPC de la comunidad en esos años: la cuenta del criterio b) de zona de mercado residencial tensionado de la Ley 12/2023 (art. 18.3), que pide al menos 3 puntos.
- **Cálculo:** 100 × (valor tasado por m² del año / el de cinco años antes − 1) − 100 × (media anual del IPC general de la comunidad del territorio del año / la de cinco años antes − 1), con el IPC de la tabla 76150 del INE (base 2025) y, en España, el nacional. Al lado, las dos subidas. Años naturales, de 2015 a 2025. El valor tasado del año es el del indicador 12 (MIVAU): la media de sus cuatro trimestres ponderada por las tasaciones.
- **Lectura:** Es la cuenta de la ley con una fuente, no la declaración: la hace cada comunidad para un ámbito concreto, con los cinco años anteriores a la fecha de la declaración y sus propios datos, y otra fuente de precio puede dar otro resultado (el 41 la hace con el alquiler; el 43, con el precio de las compraventas inscritas). Es valor de tasación, no precio pagado; solo municipios de más de 25.000 habitantes.

### `subida_compra_ipc`

**43 · Subida del precio de compraventa en cinco años sobre la del IPC**

- **Unidad:** puntos sobre el IPC
- **Familia:** Coste de la vivienda
- **Fuentes:** `registradores`, `ine_ipc`
- **Versión:** v1.4
- **Definición:** Diferencia, en puntos, entre lo que subió el precio por m² de las compraventas de vivienda en los cinco años anteriores y lo que subió el IPC de la comunidad en esos años: la cuenta del criterio b) de zona de mercado residencial tensionado de la Ley 12/2023 (art. 18.3), que pide al menos 3 puntos.
- **Cálculo:** 100 × (precio medio por m² de las compraventas de vivienda del año / el de cinco años antes − 1) − 100 × (media anual del IPC general de la comunidad del territorio del año / la de cinco años antes − 1), con el IPC de la tabla 76150 del INE (base 2025) y, en España, el nacional. Al lado, las dos subidas. Años naturales, de 2015 a 2025. El precio del año es el del indicador 11 (Colegio de Registradores): el del cuarto trimestre, que acumula el año natural.
- **Lectura:** Es la cuenta de la ley con una fuente, no la declaración: la hace cada comunidad para un ámbito concreto, con los cinco años anteriores a la fecha de la declaración y sus propios datos, y otra fuente de precio puede dar otro resultado (el 41 la hace con el alquiler; el 42, con el valor tasado). Es precio de compraventa inscrita, con la provincia como nivel más fino.

### `alquiler_mes_nuevos`

**44 · Alquiler mensual medio de los contratos nuevos**

- **Unidad:** € por mes
- **Familia:** Coste de la vivienda · Entrar
- **Fuentes:** `incasol_fianzas`, `gva_fianzas`, `gv_emal`
- **Versión:** v1.4
- **Definición:** Media del alquiler mensual de los contratos de vivienda firmados en el año, según el registro de fianzas de cada comunidad: la fianza de una vivienda es una mensualidad de renta (art. 36.1 de la LAU). Solo hay registros en datos abiertos en Cataluña, la Comunitat Valenciana y el País Vasco.
- **Cálculo:** Cifra publicada por el Incasòl en Cataluña (municipios desde 2007; provincias y comunidad desde 2005) y por el Gobierno Vasco en el País Vasco (EMAL: vivienda habitual colectiva, municipios de más de 5.000 habitantes, desde 2016). En la Comunitat Valenciana, media del importe de las fianzas depositadas en el año, con una fila por fianza del Registro de Fianzas de la Generalitat (desde 2020), con 6 fianzas o más. Al lado, el número de contratos con fianza (Cataluña y País Vasco). Años naturales.
- **Lectura:** Son contratos nuevos, no el parque alquilado: quedan por encima de la mediana del SERPAVI (8), que mezcla contratos de todas las edades, y no se comparan con ella. Es una media, no una mediana: pesan los alquileres altos. Cada comunidad registra a su manera: la Comunitat Valenciana, solo el régimen general (sin los grandes depositantes), y la EMAL, solo vivienda colectiva; entre comunidades, las cifras se comparan con cautela.

### `viviendas_a_disposicion`

**45 · Viviendas a disposición de su titular**

- **Unidad:** % de las viviendas declaradas
- **Familia:** Estructura y presión
- **Fuentes:** `aeat_irpf_vivienda`
- **Versión:** v1.4
- **Definición:** Porcentaje de las viviendas que las personas físicas declaran en el IRPF que ni son su vivienda habitual ni están alquiladas: vacías, segundas residencias o cedidas sin alquiler, por las que se imputa una renta. Solo viviendas de uso residencial con valor catastral de las personas físicas que presentan la declaración.
- **Cálculo:** Viviendas a disposición del titular entre las viviendas declaradas con valor catastral, que suman las de las dos tablas de alquiler de la AEAT («Vivienda habitual»: Sí y No). En provincias, comunidades y España es el porcentaje que publica la AEAT en su tabla de uso. Estadística de viviendas declaradas en el IRPF de la AEAT, por ubicación de la vivienda: municipios de más de 20.000 habitantes, provincias, comunidades y España, en territorio de régimen común (sin País Vasco ni Navarra). Ejercicios 2023 y 2024. Al lado, el número de viviendas.
- **Lectura:** No es la vivienda vacía del Censo 2021 (35) ni la de uso esporádico (36): junta vacías, segundas residencias y viviendas cedidas, y deja fuera las de empresas y administraciones. Cuenta solo las viviendas de personas físicas que declaran el IRPF.

### `viviendas_alquiladas_habitual`

**46 · Viviendas alquiladas como vivienda habitual**

- **Unidad:** % de las viviendas declaradas
- **Familia:** Estructura y presión
- **Fuentes:** `aeat_irpf_vivienda`
- **Versión:** v1.4
- **Definición:** Porcentaje de las viviendas que las personas físicas declaran en el IRPF que están alquiladas como vivienda habitual del inquilino. Solo viviendas de uso residencial con valor catastral de las personas físicas que presentan la declaración.
- **Cálculo:** Viviendas arrendadas como vivienda habitual entre las viviendas declaradas con valor catastral, que suman las de las dos tablas de alquiler de la AEAT («Vivienda habitual»: Sí y No). En provincias, comunidades y España, la suma de 46 y 47 es el porcentaje de arrendadas que publica la AEAT en su tabla de uso. Estadística de viviendas declaradas en el IRPF de la AEAT, por ubicación de la vivienda: municipios de más de 20.000 habitantes, provincias, comunidades y España, en territorio de régimen común (sin País Vasco ni Navarra). Ejercicios 2023 y 2024. Al lado, el número de viviendas.
- **Lectura:** Es la parte del parque de las personas físicas que se alquila como vivienda habitual, no la proporción de hogares inquilinos (18): no cuenta las viviendas que alquilan empresas o administraciones, y el denominador incluye las vacías y las segundas residencias.

### `viviendas_alquiladas_otros_usos`

**47 · Viviendas alquiladas para otros usos**

- **Unidad:** % de las viviendas declaradas
- **Familia:** Estructura y presión
- **Fuentes:** `aeat_irpf_vivienda`
- **Versión:** v1.4
- **Definición:** Porcentaje de las viviendas que las personas físicas declaran en el IRPF que están alquiladas, pero no como vivienda habitual del inquilino: alquileres de temporada, turísticos y otros. Solo viviendas de uso residencial con valor catastral de las personas físicas que presentan la declaración.
- **Cálculo:** Viviendas arrendadas que no son vivienda habitual del inquilino entre las viviendas declaradas con valor catastral, que suman las de las dos tablas de alquiler de la AEAT («Vivienda habitual»: Sí y No). En provincias, comunidades y España, la suma de 46 y 47 es el porcentaje de arrendadas que publica la AEAT en su tabla de uso. Estadística de viviendas declaradas en el IRPF de la AEAT, por ubicación de la vivienda: municipios de más de 20.000 habitantes, provincias, comunidades y España, en territorio de régimen común (sin País Vasco ni Navarra). Ejercicios 2023 y 2024. Al lado, el número de viviendas.
- **Lectura:** Junta el alquiler de temporada, el turístico y el resto de los que no son vivienda habitual, sin distinguirlos, siempre que se declaren en el IRPF de una persona física. No son las viviendas de uso turístico del INE (19), que salen de las plataformas.

### `rentabilidad_alquiler`

**48 · Rentabilidad bruta del alquiler de vivienda habitual**

- **Unidad:** % del valor de referencia
- **Familia:** Coste de la vivienda
- **Fuentes:** `aeat_irpf_vivienda`
- **Versión:** v1.4
- **Definición:** Lo que se cobra en el año por una vivienda alquilada como vivienda habitual, entre su valor de referencia del Catastro, en media de las viviendas que las personas físicas declaran en el IRPF.
- **Cálculo:** Cifra publicada por la AEAT: para cada vivienda, el ingreso declarado de los días en que estuvo alquilada entre su valor de referencia del Catastro, en %; media de las viviendas del territorio. Estadística de viviendas declaradas en el IRPF de la AEAT, por ubicación de la vivienda: municipios de más de 20.000 habitantes, provincias, comunidades y España, en territorio de régimen común (sin País Vasco ni Navarra). Ejercicios 2023 y 2024.
- **Lectura:** Es bruta: no resta gastos ni impuestos, y el valor de referencia del Catastro no es el precio de mercado. Es una media de cocientes, no el alquiler medio entre el valor medio. Solo arrendadores personas físicas.

### `alquiler_mes_declarado`

**49 · Alquiler mensual medio declarado**

- **Unidad:** € por mes
- **Familia:** Coste de la vivienda · Quedarse
- **Fuentes:** `aeat_irpf_vivienda`
- **Versión:** v1.4
- **Definición:** Media del alquiler mensual de las viviendas alquiladas como vivienda habitual que las personas físicas declaran en el IRPF, como si cada una hubiera estado alquilada entera todo el año.
- **Cálculo:** Cifra publicada por la AEAT: ingresos declarados elevados al año, con la parte de la vivienda del titular y el tiempo alquilado, entre 12; media de las viviendas del territorio. Estadística de viviendas declaradas en el IRPF de la AEAT, por ubicación de la vivienda: municipios de más de 20.000 habitantes, provincias, comunidades y España, en territorio de régimen común (sin País Vasco ni Navarra). Ejercicios 2023 y 2024.
- **Lectura:** Sale de la misma base que la mediana del SERPAVI (8), el IRPF y el Catastro, pero es una media y no una mediana: pesan más los alquileres altos. No se mezcla con el 8 ni con los contratos nuevos de las fianzas (44). Solo arrendadores personas físicas.

### `calificaciones_protegidas`

**50 · Viviendas protegidas calificadas en el año**

- **Unidad:** viviendas por 10.000 habitantes
- **Familia:** Estructura y presión
- **Fuentes:** `mivau_vivienda_protegida`, `ine_padron`
- **Versión:** v1.4
- **Definición:** Viviendas protegidas de nueva construcción con calificación definitiva en el año, de los planes estatales y autonómicos, en venta y en alquiler, por cada 10.000 habitantes. La calificación definitiva se da al terminar la obra.
- **Cálculo:** Calificaciones definitivas del año (tabla anual 31306000) entre la población del padrón a 1 de enero de ese año, por 10.000. Estadística de vivienda protegida del MIVAU (boletín estadístico en línea): España, comunidades y provincias. Población: cifras oficiales del padrón del INE a 1 de enero del mismo año; España y las comunidades, la suma de sus provincias. 1996 y de 1998 en adelante: no hay padrón de 1997. Al lado, las calificaciones definitivas y las provisionales del año (31306000 y 31303000). Un territorio que no dio datos de un año a la tabla anual de calificaciones («ND») no tiene cifra (Canarias en 2024; la cifra de España de ese año no la incluye).
- **Lectura:** Calificar no es construir: la provisional se da al proyecto, que no siempre se empieza ese año, y la definitiva al terminar la obra. Cuenta viviendas nuevas, no el parque protegido que ya existe ni las compraventas. Las cifras son las que cada comunidad comunica al Ministerio. Hasta 2009 la tabla se titulaba viviendas protegidas terminadas; de 2003 a 2005, las de Castilla-La Mancha son estimadas.

### `calificaciones_protegidas_alquiler`

**51 · Viviendas protegidas en alquiler calificadas en el año**

- **Unidad:** viviendas por 10.000 habitantes
- **Familia:** Estructura y presión
- **Fuentes:** `mivau_vivienda_protegida`, `ine_padron`
- **Versión:** v1.4
- **Definición:** Viviendas protegidas de nueva construcción para alquiler sin opción a compra con calificación definitiva en el año, de los planes estatales y autonómicos, por cada 10.000 habitantes.
- **Cálculo:** Calificaciones definitivas del año de vivienda protegida para alquiler sin opción a compra (tabla mensual 31206520: la suma de los doce meses) entre la población del padrón a 1 de enero de ese año, por 10.000. Estadística de vivienda protegida del MIVAU (boletín estadístico en línea): España, comunidades y provincias. Población: cifras oficiales del padrón del INE a 1 de enero del mismo año; España y las comunidades, la suma de sus provincias. Desde 2014. Al lado, las definitivas y las provisionales del año (31206520 y 31203520). Un territorio que no dio datos de un año a la tabla anual de calificaciones («ND») no tiene cifra (Canarias en 2024; la cifra de España de ese año no la incluye). La tabla de alquiler, que es mensual, trae ceros en esos meses.
- **Lectura:** Es una parte del 50: la vivienda protegida que se califica para alquilar sin opción a compra. Muchas provincias no califican ninguna en un año: el mapa las separa en el primer tramo. No mide el parque de alquiler social que ya existe.

### `protegidas_terminadas`

**52 · Peso de la vivienda protegida en las terminadas**

- **Unidad:** % de las viviendas terminadas
- **Familia:** Estructura y presión
- **Fuentes:** `mivau_vivienda_protegida`
- **Versión:** v1.4
- **Definición:** Porcentaje de las viviendas terminadas en el año que son protegidas: calificaciones definitivas entre la suma de estas y las viviendas libres terminadas.
- **Cálculo:** Calificaciones definitivas del año (tabla 31306000) entre la suma de estas y las viviendas libres terminadas (32201000), en %. Estadística de vivienda protegida del MIVAU (boletín estadístico en línea): España, comunidades y provincias. Desde 1991. Al lado, las viviendas terminadas del año, libres y protegidas. Un territorio que no dio datos de un año a la tabla anual de calificaciones («ND») no tiene cifra (Canarias en 2024; la cifra de España de ese año no la incluye).
- **Lectura:** Mide el peso de la protegida en la obra nueva que se termina, no en el parque. Las viviendas libres terminadas son una estimación del Ministerio a partir de los certificados de fin de obra.

### `rehabilitacion_protegida`

**53 · Viviendas con rehabilitación protegida aprobada en el año**

- **Unidad:** viviendas por 10.000 habitantes
- **Familia:** Estructura y presión
- **Fuentes:** `mivau_vivienda_protegida`, `ine_padron`
- **Versión:** v1.4
- **Definición:** Viviendas con aprobación definitiva de rehabilitación protegida en el año, de los planes estatales y autonómicos, por cada 10.000 habitantes.
- **Cálculo:** Viviendas con aprobación definitiva de rehabilitación protegida del año (tabla 31606000) entre la población del padrón a 1 de enero de ese año, por 10.000. Estadística de vivienda protegida del MIVAU (boletín estadístico en línea): España, comunidades y provincias. Población: cifras oficiales del padrón del INE a 1 de enero del mismo año; España y las comunidades, la suma de sus provincias. Desde 2011. Al lado, el número de viviendas. El País Vasco, con la nota «Datos no recogidos», da ceros de 2011 a 2016: esos años van sin cifra en la comunidad y en sus provincias. Canarias, sin datos de 2024.
- **Lectura:** Cuenta viviendas, no edificios: la rehabilitación de un edificio entero suma todas sus viviendas, y un programa grande puede disparar la cifra de un año. Las cifras son las que cada comunidad comunica al Ministerio.

### `parque_autonomico_alquiler`

**54 · Parque autonómico de vivienda en alquiler**

- **Unidad:** viviendas por 10.000 habitantes
- **Familia:** Estructura y presión
- **Fuentes:** `mivau_vivienda_social`, `ine_padron`
- **Versión:** v1.4
- **Definición:** Viviendas de titularidad de la comunidad o ciudad autónoma y sus entes dependientes en régimen de arrendamiento, con la cesión a bajo precio y el alojamiento temporal, en 2023, por cada 10.000 habitantes.
- **Cálculo:** Viviendas en régimen de arrendamiento de la tabla 2.2 del Boletín especial Vivienda social 2024 del MIVAU (Encuesta sobre vivienda social 2023), de titularidad pública y en colaboración público-privada, entre la población del padrón a 1 de enero de 2023, por 10.000. España es la fila «TOTAL», la suma de las comunidades; su población, la suma de las provincias. Al lado, el número de viviendas.
- **Lectura:** Solo el parque de la comunidad: no incluye el de sus ayuntamientos (55) ni la vivienda protegida en manos privadas. Las cifras son las que declara cada comunidad. Es una foto de 2023, sin serie.

### `parque_municipal_alquiler`

**55 · Parque municipal de vivienda en alquiler**

- **Unidad:** viviendas por 10.000 habitantes
- **Familia:** Estructura y presión
- **Fuentes:** `mivau_vivienda_social`
- **Versión:** v1.4
- **Definición:** Viviendas de titularidad del ayuntamiento y sus entes dependientes en régimen de arrendamiento, con la cesión a bajo precio y el alojamiento temporal, en 2023, por cada 10.000 habitantes, en los municipios de más de 20.000 habitantes con cifra.
- **Cálculo:** Viviendas en régimen de arrendamiento de la tabla 2.8 del Boletín especial Vivienda social 2024 del MIVAU (Encuesta sobre vivienda social 2023) entre la población de 2023 que da la misma tabla, por 10.000. Los municipios que no respondieron en 2023 repiten la cifra del boletín de 2020 (con asterisco en la tabla): entran, y al lado se dice. Al lado, el número de viviendas.
- **Lectura:** Solo el parque del ayuntamiento: no incluye el de la comunidad (54). Las cifras son las que declara cada ayuntamiento, y las del boletín de 2020 son de otra encuesta. Es una foto de 2023, sin serie.

### `edad_emancipacion`

**56 · Edad media de emancipación**

- **Unidad:** años
- **Familia:** Sobrecarga y acceso (encuesta)
- **Fuentes:** `eurostat_yth_demo_030`
- **Versión:** v1.4
- **Definición:** Edad media estimada a la que los jóvenes dejan el hogar de sus padres.
- **Cálculo:** Cifra de Eurostat (yth\_demo\_030), que la estima con la Encuesta de Población Activa de la UE; ambos sexos. Sin cálculo propio.
- **Lectura:** Es una estimación por país: no hay cifra por comunidad. Se lee junto a los jóvenes que viven con sus padres (57), que la ECV da también por comunidad.

### `jovenes_con_padres`

**57 · Jóvenes que viven con sus padres**

- **Unidad:** % de las personas de 18 a 34 años
- **Familia:** Sobrecarga y acceso (encuesta)
- **Fuentes:** `ine_ecv`, `eurostat_ilc_lvps08`
- **Versión:** v1.4
- **Definición:** Personas de 18 a 34 años que viven en el mismo hogar que su padre o su madre.
- **Cálculo:** Microdatos de la ECV con el método de Eurostat (ilc\_lvps08): la persona tiene en el hogar a su padre o a su madre (RB220 o RB230), con la edad en la entrevista (RB082; hasta 2020, el año de la entrevista menos el de nacimiento, ajustado por el trimestre); ponderación por persona. Reproduce las cifras de España de Eurostat (±0,5 puntos desde 2021; ±1 de 2016 a 2020). Los cruces por comunidad y edad agrupan tres olas.
- **Lectura:** Cuenta a quien vive con sus padres, no por qué: estudios, falta de ingresos o cuidados pesan igual. Se lee junto a la edad de emancipación (56) y a la sobrecarga (22), que no ve a quien no ha podido irse.

### `poblacion_alquiler`

**58 · Población que vive de alquiler**

- **Unidad:** % de las personas
- **Familia:** Sobrecarga y acceso (encuesta)
- **Fuentes:** `ine_ecv`, `eurostat_ilc_lvho02`
- **Versión:** v1.4
- **Definición:** Personas que viven en una vivienda de alquiler, a precio de mercado o inferior, o cedida gratis.
- **Cálculo:** Microdatos de la ECV con el método de Eurostat (ilc\_lvho02): régimen de tenencia del hogar (HH021) de cada persona; ponderación por persona. Reproduce las cifras de España de Eurostat en cada régimen (±0,1 puntos). Por comunidad, también por régimen de tenencia, con la ola de cada año.
- **Lectura:** Cuenta personas, no hogares ni viviendas, y suma la cesión gratuita al alquiler inferior al de mercado. Las cifras de viviendas del Censo o del IRPF (45 a 47) miden otra cosa.

### `vivienda_social_alquiler`

**59 · Vivienda social en alquiler**

- **Unidad:** % del parque de viviendas
- **Familia:** Sobrecarga y acceso (encuesta)
- **Fuentes:** `ocde_vivienda_social`
- **Versión:** v1.4
- **Definición:** Viviendas sociales en alquiler sobre el total del parque de viviendas, según la definición de cada país.
- **Cálculo:** Cifra de la OCDE (Affordable Housing Database, PH4.2): 2022 o el último año con dato de cada país (España, 2019). Sin cálculo propio.
- **Lectura:** Cada país delimita la vivienda social a su manera y da un año distinto: el orden compara magnitudes, no definiciones. El parque público en alquiler de las comunidades y los ayuntamientos está en los indicadores 54 y 55.

### `contratos_alquiler`

**Auxiliar · Contratos de alquiler de la mediana**

- **Unidad:** contratos
- **Familia:** Coste de la vivienda · Quedarse
- **Fuentes:** `mivau_serpavi`
- **Versión:** v0.1
- **Auxiliar de:** [`alquiler_mes`](#alquiler_mes), [`alquiler_m2`](#alquiler_m2), [`esfuerzo_residentes`](#esfuerzo_residentes), [`peso_alquiler_ingreso`](#peso_alquiler_ingreso), [`sueldo_necesario`](#sueldo_necesario)
- **Definición:** Número de contratos de vivienda habitual vigentes con que el SERPAVI calcula la mediana del alquiler del territorio, por tipología (colectiva y unifamiliar).
- **Cálculo:** Recuento publicado por el MIVAU (SERPAVI). Con menos de 10 contratos no se publica la mediana; con 0, no hay contratos de alquiler registrados, que no es lo mismo que «sin dato».
- **Lectura:** Dice cuántos contratos sostienen la mediana: con menos de 30, la ficha marca «pocos contratos». Acompaña al 8, el 9, el 14, el 15 y el 21; no tiene mapa propio.

### `margen_alquiler_mes`

**Auxiliar · Margen aproximado de la mediana del alquiler mensual**

- **Unidad:** % de la mediana
- **Familia:** Coste de la vivienda · Quedarse
- **Fuentes:** `calculo_propio`, `mivau_serpavi`
- **Versión:** v0.1
- **Auxiliar de:** [`alquiler_mes`](#alquiler_mes), [`esfuerzo_residentes`](#esfuerzo_residentes), [`sueldo_necesario`](#sueldo_necesario)
- **Definición:** Margen aproximado al 95 % (1,96 errores típicos) de la mediana del alquiler mensual (8), en porcentaje de la mediana, por tipología.
- **Cálculo:** 1,821 × (P75 − P25) / (P50 × √n), con los cuartiles y los contratos (n) del SERPAVI: 1,96 veces el error típico aproximado de la mediana, 0,929 × (P75 − P25) / (P50 × √n); solo donde se publica la mediana (10 o más contratos).
- **Lectura:** Orden de magnitud del ruido de la mediana: supone una distribución regular dentro del territorio y no corrige que sean contratos vigentes, no nuevos. Acompaña al 8, al 14 y a la cifra principal del 21, que son el alquiler mensual en otra unidad.

### `margen_alquiler_m2`

**Auxiliar · Margen aproximado de la mediana del alquiler por m²**

- **Unidad:** % de la mediana
- **Familia:** Coste de la vivienda · Quedarse
- **Fuentes:** `calculo_propio`, `mivau_serpavi`
- **Versión:** v0.1
- **Auxiliar de:** [`alquiler_m2`](#alquiler_m2), [`peso_alquiler_ingreso`](#peso_alquiler_ingreso)
- **Definición:** Margen aproximado al 95 % (1,96 errores típicos) de la mediana del alquiler por metro cuadrado (9), en porcentaje de la mediana, por tipología.
- **Cálculo:** 1,821 × (P75 − P25) / (P50 × √n), con los cuartiles del alquiler por m² y los contratos (n) del SERPAVI: 1,96 veces el error típico aproximado de la mediana, 0,929 × (P75 − P25) / (P50 × √n); solo donde se publica la mediana (10 o más contratos).
- **Lectura:** Vale también para el 15 y para el mínimo teórico del 21 (50 m² o la superficie elegida en la web), que son el alquiler por m² en otra unidad: la ficha avisa cuando «¿te llega?» queda en el límite entre dos tramos.

### `linea_imv`

**Auxiliar · Línea de ingreso residual: ingreso mínimo vital**

- **Unidad:** € al mes
- **Familia:** Capacidad de pago
- **Fuentes:** `boe_imv`
- **Versión:** v1.2
- **Auxiliar de:** [`peso_alquiler_ingreso`](#peso_alquiler_ingreso), [`sueldo_necesario`](#sueldo_necesario)
- **Definición:** Renta garantizada del ingreso mínimo vital (IMV) para un hogar de una persona o de dos adultos sin menores: lo que la ley garantiza a un hogar como ese para todos sus gastos, vivienda incluida. De 2015 a 2019, antes del IMV, la pensión no contributiva anual entre 12.
- **Cálculo:** 100 % de la pensión no contributiva anual de cada año (normas de revalorización del BOE) entre 12; dos adultos, + 30 % (Ley 19/2021, art. 13). 2020: 5.538 € al año, desde junio; 2022: media ponderada por meses de la cuantía de enero a marzo y la de abril a diciembre (+15 %). Al céntimo.
- **Lectura:** Línea con que la web compara lo que queda al mes tras pagar la vivienda (ingreso residual). No es un presupuesto de los demás gastos: es baja como línea residual. Sin hogares con menores.

### `linea_pobreza_ecv`

**Auxiliar · Línea de ingreso residual: umbral de riesgo de pobreza**

- **Unidad:** € al mes
- **Familia:** Capacidad de pago
- **Fuentes:** `ine_ecv_umbral`
- **Versión:** v1.2
- **Auxiliar de:** [`peso_alquiler_ingreso`](#peso_alquiler_ingreso), [`sueldo_necesario`](#sueldo_necesario)
- **Definición:** Umbral de riesgo de pobreza de la Encuesta de Condiciones de Vida (60 % de la mediana de la renta por unidad de consumo) para un hogar de una persona o de dos adultos sin menores, con los ingresos del año.
- **Cálculo:** Umbral anual del hogar unipersonal publicado por el INE (sin alquiler imputado) entre 12; dos adultos, × 1,5 (escala de la OCDE modificada). Año = el de los ingresos: la ECV de 2025 da el de 2024. Al céntimo.
- **Lectura:** Línea con que la web compara lo que queda al mes tras pagar la vivienda, como la tasa de riesgo de pobreza tras los gastos de vivienda de Eurostat. Es un umbral de la renta total, no de los gastos que no son vivienda: es alta como línea residual.

