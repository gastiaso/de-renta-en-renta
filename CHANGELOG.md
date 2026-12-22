# Registro de cambios

Formato inspirado en *Keep a Changelog*, en castellano. Versiones previstas: v0.0 (sobrecarga y Europa), v0.1 (núcleo por sección censal), v0.2 a v0.4 (salarios, compraventa, presión y portales), v1.0. Tras la v0.1 se decidió no hacer releases intermedios (9-nov-2026); el 10-nov-2026 el autor decidió publicar lo hecho de F3 a F6 como v0.4.0, sin la oferta de Idealista («próximamente»). v0.2 y v0.3 quedan como hitos internos.

## [Sin publicar]

### Añadido (22-dic-2026, decisiones del autor: especial del Sorteo de Navidad)

- **Página nueva, `gordo.html`: «¿Dónde te compras un piso con el Gordo?»**. Lo que deja un décimo del primer premio del Sorteo de Navidad después del gravamen, frente a lo que cuesta un piso, sorteo a sorteo desde 2005. Un selector de sorteo y otro de superficie (50, 70 o 90 m², las de «Tu sueldo»; al abrir, 90) mueven las cifras, el mapa y dos listas (provincias y capitales); debajo, dos gráficos (el premio neto frente al coste del piso en España y en las provincias, y en las capitales, con una capital a elegir), la tabla de los sorteos y «Cómo se mide». En castellano e inglés; el sorteo, el piso y la capital van en la dirección (`?sorteo=2012&piso=70&capital=29067`). No está en el menú: se llega por su dirección.
- **Una sola vara en todas las escalas** (decisión del autor): el valor tasado medio por m² de la vivienda libre del MIVAU (el fichero del indicador 12), de España, de las provincias y de los municipios de más de 25.000 habitantes; lo que cuesta el piso es su superficie por ese valor. Es la única fuente pública con la misma medida en las tres escalas. Es tasación y no precio de compraventa (regla 5), y la página lo dice en cada cifra. El mapa pasa de provincias a municipios al acercar y no baja a sección censal: no hay valor publicado por debajo del municipio (decisión del autor: parar en el municipio; los demás municipios, sin dato).
- **Descartada el mismo día la primera versión**, que llevaba las provincias con el importe medio de las compraventas de Registradores y los municipios con una vivienda tipo a valor tasado: dos medidas distintas, que en Málaga daban una provincia donde el premio no llegaba y una capital donde sí. Registradores no baja de provincia y no entra en la pieza.
- **El premio, en el inventario** (`inventario/premios_gordo.csv`): premio al décimo, cuantía exenta y tipo del gravamen especial por tramos, con su norma (300.000 € hasta 2010 y 400.000 € desde 2011; 20 % de lo que pasa de 2.500 € desde 2013, de 10.000 € en 2018, de 20.000 € en 2019 y de 40.000 € desde 2020). Las capitales de provincia, en `inventario/capitales_provincia.csv`.
- **No es un indicador**: no entra en la tabla larga ni en las descargas. `R/especial_gordo.R` arma el módulo desde el objetivo `valor_tasado_trim`, ya pasado por su compuerta, y lo exporta a `datos/gordo/gordo.json` (objetivos `gordo`, `validacion_gordo`, `fichero_web_gordo` y `validacion_web_gordo`). El valor del sorteo es la media de los cuatro trimestres del año ponderada por las tasaciones, como en el indicador 12; sin los cuatro, sin dato (de 2011 a 2013 faltan hasta siete provincias). El año en curso lleva los cuatro últimos trimestres publicados; la página lo dice. Compuertas nuevas, de bloqueo: `gordo_lectura` (lo que falta para la cuenta en cada sorteo), `gordo_premio` (el premio neto de 2012 y de 2026 frente a 400.000 € y 328.000 €, la cifra de la Agencia Tributaria) y `web_gordo` (ida y vuelta del fichero).
- **Con el valor tasado hasta el segundo trimestre de 2026**: el décimo de 2026 (328.000 € netos) paga un piso de 90 m² en 50 de las 52 provincias (no en Madrid ni en Illes Balears), en 48 de las 52 capitales y en 286 de los 306 municipios con cifra; de 2005 a 2024 lo pagó en todas las provincias con cifra. En España da para 145 m² (251 en 2012, el máximo; 144 en 2008, el mínimo).
- Pruebas: `pruebas/testthat/test-gordo.R` (datos inventados) y `node --test pruebas/web/gordo.test.mjs` (la cuenta, los textos en los dos idiomas, la página y los estilos; con el fichero exportado, su contrato).
- **Para publicarla hace falta un *release***: `datos/gordo/gordo.json` viaja en `datos_web.tar.gz`, como el resto de `web/datos/`. Con el código en el sitio y los datos de la v1.4.0, la página avisa de que no puede cargar sus datos.

### Corregido (22-dic-2026, pruebas en cada push)

- **Las pruebas de R volvían a fallar en GitHub desde el 17-dic-2026** sin llegar a correr: el flujo pedía a Posit Package Manager la instantánea del día del último cambio de `renv.lock` (18-dic-2026), que aún no estaba publicada («cannot open URL …/2026-12-18/src/contrib/PACKAGES»), y no se instalaba ni renv. Ahora toma la publicada más reciente, hasta siete días antes (`.github/workflows/pruebas.yml`). Instala además poppler y libjpeg, que necesitan los binarios de pdftools y qpdf, en `renv.lock` desde los indicadores 54 y 55. La publicación de la v1.4.0 (`pages.yml`) no se vio afectada.
- **El sitio, con el código de `a87196d`** y los datos de la v1.4.0 (22-dic-2026), para llevar a la web el formato inglés de la ficha: la prueba en el navegador contra el sitio da 0 en sus 79 comprobaciones. Es la `ref` por defecto de `pages.yml`.

### Corregido (18-dic-2026, web en inglés)

- **La ficha en inglés pone el euro delante y el % pegado a la cifra**, como el resto de la web en inglés (revisión del 23-nov-2026, punto 2): «€2,572 net per month», «Between €2,374 and €2,770 net per month», «16.3% of household income», en lugar de «2,572 net € per month», «Between 2,374 and 2,770 net € per month» y «16.3 %». Lo hace `cifrasConUnidad()` (`web/js/i18n.js`) en la cifra principal, en el intervalo con el margen de la mediana, en el alquiler sobre la renta del barrio (indicador 14) y en el contexto de las secciones sin mediana; la unidad del indicador se queda con lo demás («per month», «of household income»). En castellano no cambia nada, salvo el indicador 14, que repetía el %: «16,3 % % de la renta del hogar» pasa a «16,3 % de la renta del hogar». Prueba: `datos.test.mjs`.

## [1.4.0] · 18-dic-2026

Lo hecho desde la v1.3.0. Novedades principales:
- la web en tres puertas (Juega, Explora y Lee), con un inicio nuevo en la raíz y el tablero en `tablero.html`;
- «Tu sueldo» y el modo historia en `sueldo.html`, con el sueldo guardado en la pestaña, y `mapa.html` para explorar; «Ver como tabla» en las dos;
- 30 indicadores nuevos, del 30 al 59: series del precio escriturado y de las compraventas desde 2004, renovar o mudarse, años de ahorro para la entrada, uso de las viviendas, carga de la vivienda con el umbral del 30 %, subida del precio frente al IPC, alquiler de los contratos nuevos según las fianzas, viviendas declaradas en el IRPF, vivienda protegida y parque público en alquiler (595.148 cifras nuevas; ninguna de la v1.3.0 cambia ni desaparece);
- comparativas con Europa en «Sobrecarga»: población que vive de alquiler, jóvenes que viven con sus padres, edad de emancipación y vivienda social;
- el desplegable de mapas, agrupado por tipo, y los mapas solo de comunidades.

Release `v1.4.0` (datos y código del commit `c290196`, sin cambios sin commit), publicada el 18-dic-2026. Contra el sitio publicado, la prueba en el navegador (`comprobar_web_navegador()`, 300 secciones) da 0 en sus 79 comprobaciones de 22 tipos y el PMTiles se sirve por rangos.

### Añadido (18-dic-2026, decisiones del autor: comparativas europeas)

- **Cuatro comparativas con Europa en la sección «Sobrecarga» (indicadores 56 a 59)**, como medidas del selector «Medida», cada una con su mapa de Europa, su escalera y la serie de España y de la UE-27: la población que vive de alquiler (58; Eurostat `ilc_lvho02`), también por régimen de tenencia; los jóvenes de 18 a 34 años que viven con sus padres (57; `ilc_lvps08`), también por edad; la edad media de emancipación (56; `yth_demo_030`), en años, y la vivienda social en alquiler sobre el parque de viviendas (59; OCDE, Affordable Housing Database, ficha PH4.2), con el año de cada país, las medias de la OCDE como referencia y sin serie. El 57 y el 58 van también por comunidad, con los microdatos de la ECV de 2016 a 2025 (`R/fuente_ine_ecv_jovenes.R`), que reproducen las cifras de España de Eurostat; comunidad × edad, con tres olas. A la tabla larga van España y, en el 57 y el 58, las comunidades. En 2025, el 26,3 % de las personas de España vive de alquiler (UE-27, 31,5) y el 68,7 % de los jóvenes de 18 a 34 años, con sus padres (UE-27, 49,8); la edad media de emancipación es de 30,2 años (UE-27, 26,3), y la vivienda social, el 1,13 % del parque (2019; media de los países de la UE de la OCDE, 7,99).
- **Fuentes nuevas**, en `inventario/fuentes.csv` y en el calendario: `eurostat_yth_demo_030`, `eurostat_ilc_lvps08` y `eurostat_ilc_lvho02` (API JSON-stat; `R/fuente_eurostat_juventud.R`) y `ocde_vivienda_social` (XLSX de la OCDE, CC BY 4.0; `R/fuente_ocde_vivienda_social.R`, con los nombres de país en `inventario/ocde_paises.csv`). La ECV es fuente también del 57 y el 58.
- **Compuertas:** `alquiler_es_eurostat` (±0,1 puntos, bloqueo: 40 cifras de 2016 a 2025, diferencia máxima 0,07), `jovenes_es_eurostat` (±0,5 puntos, bloqueo: de 2021 a 2025, 0,34), `jovenes_es_eurostat_rehecha` (±1 punto, alerta: de 2016 a 2020, con la edad rehecha porque esas olas no traen la de la entrevista; 0,76) y `comparativas_referencias` (la lectura de las cuatro tablas frente a diez cifras publicadas). La ida y vuelta de la web (`web_sobrecarga_valores`, `web_sobrecarga_muestra` y `web_sobrecarga_geometria`) cubre las vistas y los bloques nuevos (`comprobar_web_comparativas()`).
- **En la página**, cada comparativa con sus textos (`sobrecarga.medidas.<medida>`) y su unidad (años o %) en la leyenda, la escalera, la ficha y la serie; lo que la medida no tiene (comunidades, serie, desgloses, régimen de tenencia o el deslizador del año) no se enseña. Vocabulario: edades de 18 a 34, de 18 a 24, de 25 a 29 y de 25 a 34 años.
- **Documentación:** nota metodológica, §7.22 (y §2.1, §2.2 y §4.1), en los dos idiomas; `R/LEEME.md` y `web/LEEME.md`.

### Cambiado (18-dic-2026, decisión del autor del 29-nov-2026: «Ver como tabla» también con «Tu sueldo»)

- **«Ver como tabla» vuelve a `sueldo.html`**, también con «Tu ficha»: el botón y el diálogo están en las dos páginas, y el núcleo (`web/js/principal.js`, `abrirTabla()`) carga la tabla cuando se pide (`import()`). Pruebas: `tabla_vista.test.mjs`, `modos.test.mjs` y `carga.test.mjs`.

### Fuentes (18-dic-2026)

- **Transacciones inmobiliarias del MIVAU**, con el segundo trimestre de 2026 (calendario y `inventario/fuentes.csv`). Sin edición nueva al bajarlas de nuevo el 18-dic-2026: el valor tasado del MIVAU (sigue en el segundo trimestre de 2026) y el IPVA del INE. El barómetro del CIS de noviembre de 2026 (publicado el 17-dic-2026) solo trae el PDF de resultados: queda como hueco, con su alerta, hasta que salgan los resultados abiertos o se transcriba.

### Añadido (1-dic-2026, decisiones del autor)

- **Series históricas del precio escriturado y de las compraventas, desde 2004 (indicadores 30 y 31).** Salen de las transacciones inmobiliarias del MIVAU, que el Ministerio elabora con las escrituras del Consejo General del Notariado y publica con licencia abierta, y no del Portal Estadístico del Notariado, que solo da sus series a usuarios registrados (su servicio abierto sigue siendo la foto de 12 meses de los indicadores 25 a 27). 30: valor escriturado medio de la compraventa de vivienda libre, de España a las provincias (valor total de los cuatro trimestres entre el número de compraventas de vivienda libre). 31: compraventas de vivienda en el año, de España a todos los municipios. Las dos, de 2004 a 2025, en la tabla larga, las descargas y la web, con cortes por escala anclados en 2025 (`inventario/cortes_web_niveles.csv`). Tres tablas nuevas del boletín del Ministerio (34010120, 34020110 y 34010210), lector de la tabla municipal (`leer_mivau_transacciones_municipios()`), 69 nombres nuevos en `inventario/nombres_mivau.csv` y las 16 segregaciones desde 2004 en `inventario/mivau_segregaciones.csv` (los años del municipio de origen con otro término que el de 2021, sin dato). Compuerta `validacion_mivau_transacciones` (siete comprobaciones `mivau_transacciones_*`). Nota metodológica, §7.12. Código en `R/fuente_mivau_transacciones.R`; pruebas en `test-mivau-transacciones.R`.
- **Nombres de los distritos** donde el distrito censal del INE es el distrito municipal: 69 distritos de Madrid, Barcelona, València, Sevilla y Bilbao, en `inventario/nombres_distritos.csv`, con la fuente de cada nombre y la comprobación de la coincidencia (la geometría municipal frente al seccionado de 2021; en Bilbao, su lista de secciones por distrito), a `territorios.json` (`distrito`). En València no casan tres de sus 590 secciones. Las ciudades que usan los distritos censales solo con número, o cuyos distritos municipales son otros, siguen con el número (nota metodológica, §3). La etiqueta del mapa, la ficha de la sección, el comparador («Su distrito») y el nombre de las descargas dicen «Distrito 03 · Retiro»; donde no hay nombre, el número, como antes (`distritoConNombre()` de `web/js/nombres.js`). Compuerta `validacion_nombres_distritos` (`nombres_distritos_*`): códigos del seccionado de 2021, municipios enteros y filas completas. Código en `R/geo_nombres_distritos.R`.
- **Renovar o mudarse (indicador 32).** Cuánto más paga al mes quien deja un contrato de alquiler firmado en 2021 y firma uno nuevo por una vivienda parecida, frente a quien lo renueva, de 2022 a 2024: el alquiler mediano de la vivienda colectiva de la sección en 2021 (SERPAVI) × la subida del IPVA de su provincia desde 2021, la de los contratos existentes para renovar y la de los nuevos para mudarse (decisiones del autor: contrato de 2021, renovar con el IPVA de los existentes y no con la subida máxima legal, y la cifra por sección en euros). El mapa pinta la diferencia, de la sección a la comunidad, y la ficha da al lado las dos cifras (`al_lado` del mapa; series propias con el corte `contrato`, `CORTES_AL_LADO_WEB`). En España, de 2021 a 2024, los contratos nuevos suben un 19,3 % y los existentes un 7,5 %; en 2024, la sección mediana pagaría 523 € al mes al renovar y 580 € al mudarse; en Madrid capital, 820 € y 914 €. Sin País Vasco ni Navarra, que el IPVA no cubre. Compuerta `validacion_renovar_mudarse` (`renovar_*`). Nota metodológica, §7.13. Código en `R/derivados_renovar.R`.
- **Años de ahorro para la entrada (indicador 33).** Años que tarda el hogar medio en ahorrar la entrada (20 %) y los gastos de compra (10 %) de la vivienda libre media escriturada (indicador 30), ahorrando el 20 % de su renta neta (ADRH), del mismo año: provincia, comunidad y España, de 2015 a 2024. En la barra del mapa, el selector «Ahorro» lo cambia al 10 o al 30 % (clave `ahorro` de la dirección; fórmula `ahorro_a_anios` de `web/js/formulas.js`). España: 7,2 años en 2024; de 3,4 en Ciudad Real a 13,6 en Baleares. Supuestos nuevos en `inventario/supuestos.csv` (`ahorro_hogar`, `entrada_compra` y `gastos_compra`), también en `web/js/supuestos.js`. Compuerta `validacion_anios_ahorro` (`ahorro_*`). Nota metodológica, §7.14. Código en `R/derivados_compraventa.R`; pruebas de los dos en `test-renovar-ahorro.R` y `ahorro.test.mjs`.

### Cambiado (18-dic-2026, decisiones del autor: el mapa partido en dos páginas; tarea 67)

- **«Tu sueldo» y el modo historia pasan a `sueldo.html`** (Juega); `mapa.html` se queda con «Mapa» (Explora): a todo el ancho, coloreado solo por el indicador de la barra, sin columna lateral y con el menú de Explora. `sueldo.html` lleva el menú de Juega, la columna lateral con la tarjeta «Tu sueldo» o el panel del recorrido, «Compartir» y el aviso de la imagen; «Ver como tabla», solo en `mapa.html`.
- **Un núcleo y dos controladores** (decisión del autor: el núcleo con el cálculo). `web/js/principal.js` es el núcleo común (estado, datos, mapa, leyenda, ficha con su evolución y su comparador, barra, buscador, descargas y el cálculo de «¿te llega?», que va tejido en la leyenda, la ficha, la tabla y las descargas) y ya no arranca solo: `iniciar(controlador)`. Encima, `web/js/atlas.js` («Ver como tabla», con `tabla_vista.js` pedido al pulsar el botón) y `web/js/juego.js` (la tarjeta «Tu sueldo», «Compartir», el aviso de la imagen y los recorridos), con unos pocos ganchos del núcleo. `mapa.html` deja de cargar el panel del sueldo, los recorridos, «Compartir», el aviso de la imagen y la tabla; `sueldo.html`, la tabla. `estadoDeFila()` pasa de `tabla_vista.js` a `datos.js`.
- **El sueldo, en la pestaña** (decisión del autor): el sueldo escrito y sus claves (ficha, superficie, umbral, otros gastos, regla y línea) se guardan en el almacenamiento de la pestaña al cambiarlos y al dejar `sueldo.html`, y vuelven al regresar (del mapa, del tablero o al salir de un recorrido), salvo que la dirección traiga los suyos. No salen del dispositivo y se borran al cerrar la pestaña; la nota de privacidad de «Tu sueldo» lo dice. Lo que pone un paso de un recorrido no se guarda. La puerta «Explora» de `sueldo.html` lleva al mapa con la vista que se ve (mapa elegido, año, tipología, ahorro, sección o territorio, comparación, escala y encuadre), sin lo del sueldo (`enlaceDePagina()` de `web/js/modos.js`).
- **Enlaces ya compartidos:** `web/js/redireccion.js` manda a `sueldo.html`, antes de pintar y con la misma consulta y el mismo fragmento, lo del juego (una clave del sueldo, `historia=`, un sueldo tras «#» o `#tu-sueldo`), también desde `mapa.html` (con la misma regla en línea en su cabecera, que así no pide un fichero más antes de pintar); desde la raíz, lo demás, a `mapa.html`, como antes. El tablero, el inicio, la portada (`portada.js`), las casillas (`inventario/casillas_portada.csv`), las historias y las normas (`inventario/historias.csv` y `reglas.csv`) y la plantilla de «Método» y «Datos» enlazan ya `sueldo.html`. Al salir de un recorrido, la página pasa a «Tu sueldo» (antes, a «Mapa» si el paso no dejaba nada del sueldo).
- **Compuertas:** `portada_casillas` cuenta los enlaces del juego que van aún a `mapa.html` (la redirección sería una carga de más); `supuestos_web` lee los botones de las dos páginas (`ficheros_explorador_html`).
- **Medido** (móvil con 4G, en frío, mediana de 5; réplica con el paquete de la v1.3.0, con el código de antes y el de después): del tablero al mapa coloreado, 2,71 y 2,63 s antes y 2,68 s después; del tablero a «Tu sueldo», 2,62 s antes y después. Con la redirección de `mapa.html` en un fichero aparte, el primer pintado se retrasaba unos 50 ms: va en línea.
- **Pruebas:** `pruebas/web/modos.test.mjs`, reescrita (qué página y qué modo abre cada dirección, el enlace a la otra página y el sueldo en la pestaña), `carga.test.mjs` (cada página, solo lo suyo) y las de la portada, las puertas, las historias, la tabla, la ficha flotante, la robustez, la accesibilidad y los supuestos con las dos páginas; en el navegador, `navegador_redireccion` (un enlace de `mapa.html` con una ficha) y `navegador_pestana` (la puerta «Explora» y la vuelta con el sueldo).

### Añadido (16 y 17-dic-2026, decisiones del autor: la vivienda protegida y el parque público)

- **Vivienda protegida y rehabilitación protegida (indicadores 50 a 53)**, de la Estadística de vivienda protegida del MIVAU (`mivau_vivienda_protegida`, ocho tablas del boletín estadístico), por provincia, comunidad y España: viviendas protegidas con calificación definitiva en el año, todas (50, desde 1996) y las de alquiler sin opción a compra (51, desde 2014), y viviendas con rehabilitación protegida aprobada (53, desde 2011), por 10.000 habitantes con el padrón del INE del mismo año (`ine_padron`, fuente nueva: la serie del total de cada provincia, que sigue al día aunque la tabla 2852 se cerró en 2021); peso de la protegida en las viviendas terminadas (52, desde 1991). Al lado de cada cifra, sus números del año (corte `vivienda_protegida`): calificaciones definitivas y provisionales, viviendas terminadas o aprobaciones de rehabilitación. «ND» del Ministerio (Canarias en 2024) y la rehabilitación no recogida del País Vasco (2011 a 2016) quedan sin cifra. Compuerta `validacion_vivienda_protegida`; nota metodológica, §7.20. Código en `R/fuente_mivau_vivienda_protegida.R`, `R/fuente_ine_padron.R` y `R/derivados_vivienda_protegida.R`.
- **Parque público de vivienda en alquiler en 2023 (indicadores 54 y 55)**, del Boletín especial Vivienda social 2024 del MIVAU (`mivau_vivienda_social`, PDF bajado a mano y leído con pdftools, que entra en `renv.lock`): el de titularidad de las comunidades y ciudades autónomas (54, tabla 2.2; comunidades y España) y el de los ayuntamientos de más de 20.000 habitantes (55, tabla 2.8; 183 municipios con cifra), cada titular por separado y por 10.000 habitantes de 2023. Los 119 municipios que no respondieron en 2023 entran con la cifra del boletín de 2020, marcados al lado (grupo `parque_2020`). Compuerta `validacion_vivienda_social`; nota metodológica, §7.21. Código en `R/fuente_mivau_vivienda_social.R` y `R/derivados_vivienda_social.R`.
- **En la web**, grupo nuevo del desplegable, «Vivienda protegida y social» (menú `proteccion`), con mapas de provincias (50 a 53), de comunidades (54) y de municipios (55). La nota de al lado sale, sin todas sus cifras, si las que hay tienen texto propio (`notaAlLado()`). Los tramos de 50 a 52 llevan un primer corte en 0,05 para los territorios sin ninguna (método `anclado_ceros` de `inventario/cortes_web_niveles.csv`). Las tasas por 10.000 habitantes, con un decimal (`decimales_web()`).

### Añadido (16-dic-2026, decisiones del autor: las viviendas declaradas en el IRPF)

- **Uso de las viviendas, rentabilidad y alquiler declarados en el IRPF (indicadores 45 a 49)**, de la Estadística de viviendas declaradas en el IRPF de la AEAT (`aeat_irpf_vivienda`), ediciones 2023 y 2024: viviendas a disposición de su titular (45), alquiladas como vivienda habitual (46) y alquiladas para otros usos (47), en % de las viviendas que las personas físicas declaran en el IRPF, con el número de viviendas al lado (corte `viviendas_irpf`); rentabilidad bruta (48) y alquiler mensual medio (49) de las alquiladas como vivienda habitual. Municipios de más de 20.000 habitantes, provincias, comunidades y España, en territorio de régimen común (sin País Vasco ni Navarra). El 49 va aparte de la mediana del SERPAVI (8), de la misma base, que queda como contraste en la compuerta. España, 2024: 26,69 % a disposición, 13,45 % alquiladas como vivienda habitual, 1,96 % para otros usos, 691 € al mes y 5,4 %. Descargas autorizadas por el autor: 10 páginas HTML de la sede de la AEAT. Compuerta `validacion_irpf_vivienda` (`irpfviv_*`). Nota metodológica, §7.19. Código en `R/fuente_aeat_irpf_vivienda.R` y `R/derivados_irpf_vivienda.R`; pruebas en `test-irpf-vivienda.R`.
- **En la web**, 45 a 47 en el desplegable «Uso de las viviendas», con los del Censo 2021 (34 a 36), y 48 y 49 en el de Alquiler (el 49, de la familia «quedarse»). La nota de al lado de la ficha escribe cada cifra con los decimales de su serie (`DECIMALES_CORTE_WEB`; `notaAlLado()`): el número de viviendas, sin decimales; en los mapas que ya la tenían (32 y 41 a 44) no cambia nada.

### Añadido (15-dic-2026, decisiones del autor: el alquiler de los contratos nuevos según las fianzas)

- **Alquiler mensual medio de los contratos nuevos (indicador 44)**, según los registros autonómicos de fianzas, de la familia «entrar»: Cataluña (Incasòl, desde 2005; municipios desde 2007), la Comunitat Valenciana (Registro de Fianzas de la Generalitat, una fila por fianza, desde 2020, sin cifra con menos de 6 fianzas) y el País Vasco (EMAL, vivienda colectiva, municipios de más de 5.000 habitantes, desde 2016). Un indicador con la media y la fuente de cada comunidad en cada fila; al lado, el número de contratos (corte `fianzas`), salvo en la Comunitat Valenciana. Illes Balears (IBAVI), solo en la compuerta, como contraste con el SERPAVI. Descargas autorizadas por el autor. Compuerta `validacion_fianzas` (`fianzas_*`). Nota metodológica, §7.18. Código en `R/derivados_fianzas.R` y los cuatro `R/fuente_*`; pruebas en `test-fianzas.R`.
- **«Entrar» deja de salir «próximamente»:** el mapa del 44 está en el desplegable de Alquiler y la portada lleva su carta, «Contratos nuevos», con la renta media de 2025 de las tres comunidades; las dos cartas de Idealista «próximamente» no salen. La oferta de Idealista sigue «próximamente» en el selector.
- **La EMAL** (`gv_emal`) pasa de fuente de los indicadores 8 y 9, que no la usaban, al 44.
- **Claves repetidas en los diccionarios de la web:** `exportar_i18n()` se para si `web/i18n/es.json` o `en.json` repiten una clave, que al reescribirlos se renombraría a «clave.1» y la web perdería uno de los dos textos sin avisar. El texto del número de contratos del 44 va en `interfaz.ficha.fianzas` (`interfaz.ficha.contratos` es el de la mediana del SERPAVI).

### Añadido (12-dic-2026, decisiones del autor: el criterio b) de zona tensionada)

- **Subida del precio en cinco años frente a la del IPC de la comunidad (indicadores 41 a 43)**, la cuenta del criterio b) del art. 18.3 de la Ley 12/2023, que pide al menos 3 puntos: diferencia en puntos, con las dos subidas al lado (corte `subida`, grupos `precio` e `ipc`). Una fuente por indicador, sin mezclarlas: 41, el alquiler con el IPVA (2016–2024, de España a los municipios de más de 10.000 habitantes y los distritos de las capitales); 42, el valor tasado (2015–2025, hasta los municipios de más de 25.000 habitantes); 43, Registradores (2015–2025, provincias). Sin veredicto. España: −6,8 puntos en 2024 con el alquiler; +9,1 y +8,0 en 2025 con el valor tasado y con Registradores. Compuerta `validacion_tensionada` (`tensionada_*`), con Madrid con el valor tasado (21,40 puntos; con la media simple de los trimestres saldrían 21,25) y España con Registradores (8,04) en 2025. Nota metodológica, §7.17. Código en `R/derivados_tensionada.R`; pruebas en `test-zona-tensionada.R`.
- **IPC por comunidades** (tabla 76150 del INE, medias anuales en base 2025, desde 2002; descarga autorizada por el autor), con su compuerta `validacion_ipc_ccaa` (`ipc_ccaa_*`), en `R/fuente_ine_ipc.R`.
- **Grupo «Zona tensionada» en el desplegable de mapas**, con el 20 (zonas declaradas, que deja «Turismo y regulación», ahora «Turismo») y los 41 a 43, con una leyenda que corta en los 3 puntos. La ficha da las dos subidas al lado («Subida en cinco años: precio, 41,6 %; IPC, 20,4 %»): `notaAlLado()` de `web/js/principal.js` vale ya para cualquier par de cifras, con el texto `interfaz.ficha.<papeles>` (el de renovar o mudarse no cambia).

### Añadido (11-dic-2026, decisiones del autor: la carga de la vivienda con el umbral del 30 %)

- **Carga de la vivienda con el umbral del 30 % de la Ley 12/2023 (indicadores 37 a 40)**, con los microdatos de la ECV de 2016 a 2025: carga media sobre la renta media, el cociente del criterio a) del art. 18.3 (37, inquilinos a precio de mercado, con el alquiler y los gastos de la vivienda, `HH070`; 38, hipotecados, con la cuota completa, `cuotahip`), y hogares por encima del 30 % de su renta (39, inquilinos; 40, hipotecados). España, ola a ola; comunidades, por trienios, como los cruces del 22 y el 24. España, 2025: 30,2 y 14,8 %; 54,3 y 12,3 %. Compuerta `validacion_carga_ecv` (`carga_ecv_*`): los inquilinos son los mismos hogares que los del 22. Nota metodológica, §7.16. Código en `R/fuente_ine_ecv_carga.R`; pruebas en `test-carga-ecv.R`.
- **Mapas solo de comunidades** en el desplegable principal (`nivel_minimo` «ccaa»): la web pinta las comunidades a toda escala, sin provincias, municipios ni secciones, y lo elegido se ve en la ficha de su comunidad (`ponerNivelMinimo()` de `web/js/mapa.js`, `territorioEnNivel()` de `web/js/comparador.js`). Los de la familia E siguen en «Sobrecarga».

### Añadido (10-dic-2026, decisión del autor: viviendas vacías del Censo 2021)

- **Uso de las viviendas (indicadores 34 a 36)**, del Censo de Población y Viviendas 2021 del INE, en un grupo nuevo del desplegable, «Uso de las viviendas» (`menu` `parque`). Dos clasificaciones que no se mezclan:
  - **viviendas no principales (34):** sin nadie empadronado a 1 de enero de 2021, por sección (`t19_2` del CSV de indicadores, que ya se bajaba), por municipio (suma de sus secciones) y por provincia, comunidad y España (tabla 59521). España, 30,38 %;
  - **viviendas vacías (35) y de uso esporádico (36):** por el consumo eléctrico de 2020 (tabla 59531, descarga nueva), por municipio de más de 1.000 habitantes y por territorio; los municipios más pequeños van juntos en una fila «Resto de» por provincia, que no se reparte. España, 14,38 % y 9,46 %; Bilbao, 5,54 % de vacías.
  - Compuerta `validacion_censo2021_uso` (`censo2021_no_principales*` y `censo2021_consumo_*`). Nota metodológica, §7.15. Código en `R/fuente_ine_censo2021_uso.R`; pruebas en `test-censo2021-uso.R`.

### Cambiado (2-dic-2026, decisión del autor: la web en tres puertas; tarea 66)

- **Tres puertas sobre los mismos datos:** **Juega** (el tablero, «Tu sueldo» y el modo historia), **Explora** (el mapa, la Máquina del tiempo y «Sobrecarga») y **Lee** (estudios con fecha y método; «próximamente», sin enlace, hasta el primero). `docs/especificacion_portada.md`, §1 bis.
- **Inicio nuevo en la raíz** (`index.html`, `js/inicio.js`, `estilo/inicio.css`): la identidad, las tres puertas con la banda de su color, lo común (Reglas del juego, Datos y Método) y el pie con la fecha de los datos; se ve sin JavaScript y precarga lo del tablero. Sigue llevando `js/redireccion.js`: los enlaces ya compartidos de la raíz llegan al mapa como antes.
- **El tablero pasa a `tablero.html`,** sin cambios de contenido (`portada.js` y `ayuda_casillas.js` tal cual). `escribir_casillas_portada()` y `validacion_portada` (`R/web_portada.R`) apuntan a la página nueva.
- **Cabecera común:** las tres puertas, la de la página marcada, y debajo el menú de esa puerta, un separador y lo común; «Reglas del juego» abre lo común en todas las páginas. El mapa lleva los menús de Explora y de Juega y se ve el de la puerta del modo (`puertaDelModo()` de `web/js/modos.js`, `body[data-puerta]`); la puerta «Explora» pasa a «Mapa» sin recargar. La plantilla de «Método» y «Datos» lleva las puertas y lo común cuando el diccionario trae sus textos (`texto_juega`… en el flujo de Pages).
- **Textos nuevos** en los dos idiomas (`nav.juega`, `nav.explora`, `nav.lee`, `nav.tablero`, `interfaz.puertas` e `inicio.*`). `portada.titulo_pagina` es ahora el título del tablero; el del sitio va en `inicio.titulo_pagina`.
- **Pruebas:** `pruebas/web/puertas.test.mjs` (cabeceras, menús, inicio, plantilla y textos) y las de la portada, la accesibilidad, la carga, las reglas y la robustez con las páginas nuevas; `comprobar_web_navegador()` comprueba el inicio en los dos idiomas (`navegador_inicio`) y el tablero en `tablero.html`.

### Cambiado (1-dic-2026, decisiones del autor)

- **El desplegable de mapas, agrupado por tipo:** Alquiler, Compra, Renta y salarios, y Turismo y regulación, cada grupo en su `<optgroup>`. Columna `menu` de `inventario/indicadores.csv` (con la sintaxis de `cortes_web` para dar otro grupo a un grupo del indicador: la oferta de venta de los portales va en «Compra») y grupo `menu` del vocabulario, cuyo orden es el del desplegable (`menus` del manifiesto). `menu_web()` y `menus_web()` en `R/web_exportar.R`; `ordenarPorMenu()` y `nodosOpciones()` en `web/js/barra_vista.js`; pruebas en `menu.test.mjs` y `test-familias-alquiler.R`.
- **Ninguna línea blanca en los mapas:** el contorno de las secciones y el borde de los municipios son de tinta en todos los tramos (antes, de placa sobre los tramos oscuros, donde la tinta no llega a 3:1), y los halos de los resaltes, de tinta medio transparente en lugar de placa; también en el mapa de «Sobrecarga». Sobre los tramos más oscuros la línea se distingue menos. Como el contorno ya no depende del tramo, poner los valores no recalcula su capa. `paletaContorno()` de `web/js/colores.js` da tinta en todos los pasos.

## [1.3.0] · 29-nov-2026

Lo hecho desde la v1.2.0 (decisión del autor, 29-nov-2026: la v1.3.0 lleva también la noche y la segunda tanda del 29-nov). Novedades principales:
- «Mapa» y «Tu sueldo», dos modos del mapa, con la ficha flotante sobre él; «Mapa» abre con el alquiler mensual;
- el mapa municipal sin huecos: viviendas turísticas y hogares en alquiler (2021 y 2011) por municipio, y la renta de España, comunidades y provincias (110.339 cifras nuevas; ninguna de la v1.2.0 cambia);
- por qué sale en gris: la causa de cada «sin dato», la línea de cobertura, la trama del secreto en todos los niveles y el secreto del ADRH en los municipios;
- «Ver como tabla», la leyenda compacta, «Hogar del barrio» con cinco tramos y la portada que explica sus casillas;
- el mapa carga antes: arranque en paralelo, la portada que lo deja en la caché, los resaltes en su propia fuente, las secciones desde el zoom 8 y su contorno de tinta hasta el 11;
- «Reglas del juego», con las redacciones comprobadas contra el BOE en los resúmenes, que siguen en borrador hasta su revisión jurídica;
- el inglés de la web y de los documentos, y la accesibilidad.

Release `v1.3.0` (datos y código del commit `e0ec90e`, sin cambios sin commit), publicada el 30-nov-2026. Contra el sitio publicado, la prueba en el navegador (`comprobar_web_navegador()`, 300 secciones) da 0 en sus 73 comprobaciones de 20 tipos y el PMTiles se sirve por rangos.

### Cambiado (segunda tanda del 29-nov-2026, decisiones del autor: web)

- **«Hogar del barrio» con cinco tramos en «¿te llega?»:** con la renta media de todos los hogares de la sección, el alquiler mediano no pasa del 30 % en el 99,6 % de las secciones con cifra de 2024, y el mapa salía de un solo color en el centro de las ciudades. Con la llave, el primer tramo se parte en tres: hasta el 20 %, del 20 al 25 % y del 25 al 30 % (pasos 1, 2 y 3 de la rampa); del 30 al 40 % y más del 40 % conservan sus cortes y sus colores. La leyenda lo dice en una nota; la ficha da el tramo de la sección, «en el límite» cruza también los cortes nuevos y la imagen PNG lleva los cinco. Cortes en `inventario/supuestos.csv` (`limites_llega_llave`), que `generar_supuestos_js()` lleva a `web/js/supuestos.js`; sin ellos, los tres de siempre. La comprobación de la llave en el navegador (`R/linea_residual.R`) espera los cinco. Pruebas: `tramos_llave.test.mjs` (nueva).
- **«Sin dato en este nivel», con el texto de cada mapa:** la ficha de provincia o de comunidad de la zona tensionada dice que las zonas se declaran por municipio (o parte de él) y que el atlas no las resume por ese nivel, en lugar de la nota genérica («la fuente no publica esta cifra…»). Texto en `inventario/indicadores.csv` (`sin_dato_nivel_es`, `sin_dato_nivel_en`), que `exportar_i18n()` pasa a los diccionarios; sin él, la genérica. Pruebas en `sin_dato.test.mjs`.
- **Portada: la ayuda de la fila de arriba, sobre el tablero, debajo de su casilla:** cuando no cabe encima del tablero (a 1280 × 800 hay 80 px), va justo debajo de su casilla, sobre el hueco del centro y sin tapar otras casillas, en lugar de irse a un costado, lejos de ella (decisión del autor: «Sobre el centro, bajo su casilla»). A 1024 px cabe encima y va encima, como antes. Las demás filas, igual.
- «Ver como tabla» sale también con «Tu ficha» (ya era así; no es una descarga). Una prueba lo fija.

### Cambiado (segunda tanda del 29-nov-2026, rendimiento del mapa; decisión del autor: el contorno de las secciones)

- El contorno de las secciones es de tinta hasta el zoom 11, en una capa que no depende del estado; desde el 11, del color de su tramo, como antes. Al poner los valores de las 36.000 secciones se recalcula una capa en lugar de dos: buscar «Madrid», de 8,0 a 7,7 s en un móvil con 4G. Entre el zoom 9 y el 11, las secciones de los tramos oscuros dejan de verse separadas. `CONTORNO_DE_TRAMO_DESDE` en `web/js/mapa.js`; pruebas de `resaltes.test.mjs` al día. El alojamiento sigue en GitHub Pages, sin dominio propio (decisión del autor).

### Añadido (segunda tanda del 29-nov-2026, datos: hogares en alquiler por municipio en 2011; decisiones del autor)

- **Hogares en alquiler (18) por municipio en 2011:** la cifra de las tablas municipales del Censo 2011 del INE (viviendas principales según régimen de tenencia de los municipios de más de 1.000 habitantes: 03003, mun00_03 y mun00_01) donde la trae y el término del municipio no cambió desde 2011 (1.674 municipios, el 88,0 % de la población); en los demás, la suma de los recuentos de sus secciones llevados al seccionado de 2021, con la regla de 2021 (`secreto` si alguna sección no trae el alquiler). El «.» de las tablas no se respeta donde todas las secciones traen el alquiler (1.377 municipios): su cifra es la suma de secciones que el INE sí publica. Con cifra, 6.762 de 8.131 municipios, el 97,5 % de la población; hasta ahora el mapa municipal de 2011 salía entero en gris. Madrid, 20,0 %; Barcelona, 30,1 %. Denominador: las viviendas principales (el Censo 2011 no separa por sección las convencionales, el de 2021). Compuertas `paso2011_municipios_tabla` (cada cifra publicada, dentro del redondeo de la suma de sus secciones), `paso2011_municipios_secciones` y `paso2011_municipios_grupos`. Las tablas se bajan del INE con caché en `datos/brutos/`; `inventario/fuentes.csv` y el calendario, al día.

### Cambiado (segunda tanda del 29-nov-2026, datos: las viviendas turísticas del término de 2011; decisión del autor)

- **Viviendas turísticas (19) por municipio, hasta febrero de 2023:** el INE da los municipios con su término de 2011, y los 33 cuyo término cambió desde entonces iban sin cifra. Ahora los 14 que el INE trae con cifra (los de origen de una segregación o de un ajuste de límites: Berja, Badajoz, Motril, Ronda, Utrera…) llevan la que da, la de su término de 2011, con `geo_ref` `2011` en la tabla larga (84 filas). Los 19 creados después (17 segregaciones y 2 fusiones) siguen sin cifra: el INE no los trae. En esos seis periodos, 8.112 municipios con cifra (antes, 8.098), el 99,9 % de la población. Compuertas `vut_municipios_termino_2011` (la cifra de la tabla y la marca solo donde tocan) y `web_geo_ref` (el manifiesto, frente a la tabla larga), de bloqueo. El diccionario de datos dice que `geo_ref` puede valer `2011`.
- **La web lo dice:** el manifiesto lista esos municipios por periodo (`indicadores.<serie>.geo_ref`), y la ficha, su evolución y «Ver como tabla» llevan la nota de `vocabulario.geo_ref.2011`. En la evolución, con qué periodos (puede haber un salto al pasar al término actual); en la tabla, «dato · término de 2011» en el estado. Sin `geo_ref`, nada cambia. Pruebas: `geo_ref.test.mjs` (nueva).

### Corregido (segunda tanda del 29-nov-2026, datos: las filas sin cifra de municipios que ya no existen)

- La tabla larga ya no lleva las 304 filas sin cifra que las marcas del ADRH (28-nov-2026) dejaban para ocho municipios que no están en el seccionado de 2021 (04039, 12066, 15026, 15063, 17122, 36011, 36012 y 48916): las de la renta (1–3) y las del 14 que colgaban de ellas. No tenían hueco en la web. Ninguna cifra cambia: la tabla larga pasa de 12.432.176 a 12.431.872 filas y nada más. La alerta `web_fuera_indice` vuelve a 28 (dio 332 del 28 al 29-nov-2026). La compuerta `adrh_municipio_marcas` pide solo las marcas de los municipios del seccionado de 2021 y comprueba además que no queda ninguna fila de municipio sin cifra fuera de él.

### Cambiado (segunda tanda del 29-nov-2026, «Reglas del juego»: dos redacciones más y el inglés de los borradores)

- Siguen **sin publicarse** hasta la revisión jurídica del autor (alerta `reglas_borrador`, 7).
  - Tema 5: el IRAV desde 2025, con la redacción literal y sin tomar partido (decisión del autor). En los cambios, tras el art. 18.1 en la redacción del Real Decreto-ley 7/2019: «Desde el 26-may-2023, la disposición adicional undécima encarga al INE un índice que «se fijará como límite de referencia» a efectos del art. 18». El tema sigue tratando la elevación por obras de mejora (art. 19).
  - Tema 6: en la garantía adicional, «La ley no enumera las formas de esa garantía» (art. 36.5).
  - Textos en inglés: los nombres actuales de la web, “Can you make rent?” y “Your pay”, comillas inglesas en las citas que llevaban «» y «tract» y «census tracts» por «section» y «census sections». `test-reglas.R` lo comprueba.
  - Quedan fuera de los resúmenes, hasta la revisión del autor, cuatro puntos de interpretación: el límite del sistema de índices fuera de las zonas tensionadas, si un nuevo pacto de la disposición final sexta puede pasar del IRAV, las actualizaciones del periodo de vigencia del Real Decreto-ley 8/2026 y los gastos de los contratos firmados entre el 26-may-2023 y el 7-oct-2026.
- **Literales de una redacción anterior:** en `inventario/reglas_literales.csv`, un bloque «a18@2026-10-07» se contrasta con la versión del BOE vigente ese día, de la misma caché (`reglas_literal`; `R/reglas.R`). Así se comprueban el Índice de Garantía de Competitividad y el tope del IPC del art. 18.1 en la redacción del Real Decreto-ley 7/2019, que ya no es el texto vigente. Literales: de 106 a 110.

### Cambiado (segunda tanda del 29-nov-2026, inglés: % y € en los documentos)

- El formato de la web también en los documentos en inglés: «30%» sin espacio y «€1,237» con el euro delante, también en los intervalos («from €100 to €10,000»), en `docs/methodology.md` (69 cifras en euros y 11 porcentajes) y `docs/short_method.md` (6 porcentajes); `README.en.md` ya lo seguía. Los documentos en castellano siguen con «30 %» y «1.237 €». `test-metodologia.R` lo comprueba en los tres documentos en inglés.

### Documentación (noche del 29-nov-2026)

- README (las dos lenguas), tabla de las casillas: «Aval de tus padres» pasa a «próximamente»; «Notaría», a su propia fila (el precio escriturado por m² de la capa del Notariado; «próximamente» si el sitio se monta sin ella); «Fianza: un mes» lleva a «Reglas del juego».
- `inventario/referencias_validacion.csv`, nota de `portada_casillas`: 24 casillas, 21 activas.
- Guía: las compuertas nuevas en la lista de las que se pueden leer y la alerta `web_fuera_indice` (332 del 28 al 29-nov-2026, por 304 filas sin cifra de las marcas del ADRH de ocho municipios que ya no existen en el seccionado de 2021; desde la segunda tanda del 29-nov-2026, otra vez 28).
- Backlog: «Decisiones del 29-nov-2026», con lo decidido, lo hecho y lo que queda por decidir.

### Cambiado (noche del 29-nov-2026, rendimiento del mapa; decisión del autor: bajar a las secciones)

- **Resaltes del mapa en su propia fuente** (`web/js/mapa.js`): el elemento bajo el ratón, el elegido y la sección con que se compara van en una segunda fuente con las mismas teselas (`mapa-resaltes`) y su propio estado. MapLibre recalcula, en cada tesela, todas las capas que dependen del estado de una fuente cada vez que cambia el de sus elementos. Con los resaltes en la fuente de los valores, poner los de las 36.000 secciones recalculaba ocho capas; ahora, dos. Las dos fuentes bajan y descomprimen cada tesela una sola vez (`compartirTeselas()`). Se ve igual: 19 vistas capturadas (selección, comparación, paso del ratón, territorio elegido, foco con el teclado, «Tu sueldo», modo historia…), idénticas píxel a píxel. Buscar «Madrid», en un móvil medio con 4G: de 23,2 a 8,0 s; en escritorio, de 4,0 a 2,6 s. Cambiar de año o de mapa, la mitad.
- Descartado: la selección y la comparación con filtros (`setFilter`), que en MapLibre 6 recargan todas las teselas de la fuente en cada clic. Sin aplicar, para el autor: el contorno de las secciones de un solo color hasta el zoom 11 (0,4 s menos en 4G, pero entre el 9 y el 11 no separa las secciones de los tramos oscuros).
- **Secciones desde el zoom 8** (antes, 7; `ZOOMS_MAPA_BASE`, `R/geo_mapa_base.R`): entre el zoom 7 y el 8 se ven los municipios, con sus cifras y sus tramos. El PMTiles pasa de 35,4 a 34,4 MB. Acercar desde la vista de una provincia hasta el zoom 7,5: de 20 a 1,5 s en un móvil medio con 4G. La web toma ese zoom del manifiesto (`secciones_desde_zoom`), con 8 si no lo trae. La comprobación de la leyenda en el navegador abre a zoom 8,5. Nota metodológica (las dos lenguas): secciones en los zooms 8–12 y la tabla de teselas, al día.
- Pruebas: `resaltes.test.mjs` (nueva, con un MapLibre de mentira) y `carga.test.mjs` (el pipeline, el manifiesto y el mapa dicen el mismo zoom).

### Añadido (noche del 29-nov-2026, auditoría de la calidad del dato: por qué sale en gris, en la web)

- **La causa del gris**, cuando el pipeline la da (`indicadores.<código>.sin_dato`): en la leyenda sustituye a «Sin dato» junto a la muestra gris (en la leyenda compacta vuelve «Sin dato»); en la etiqueta del ratón, una línea más en los territorios sin dato, también en comunidades, provincias y municipios; en la ficha, una nota cuando la cifra sale sin dato (no con 0 contratos ni antes de la serie); en «Ver como tabla», bajo el resumen si alguna fila sale sin dato.
- **Línea de cobertura** bajo la leyenda (`indicadores.<serie>.cobertura` del manifiesto), por ejemplo: «Con cifra: 2.555 de 8.131 municipios, donde vive el 94,0 % de la población (Censo 2021).». Es de la serie que da color, en la escala que se ve y su periodo, y cambia al acercar o alejar. Sin las cifras, o si no cuadran, no sale.
- **Trama del secreto estadístico también en comunidades, provincias y municipios** (antes, solo en las secciones): una capa por nivel en `web/js/mapa.js`, con su franja de zoom.
- La etiqueta del ratón va por encima del panel de la ficha. Lectura opcional: sin los campos nuevos, todo como antes. Pruebas: `sin_dato.test.mjs` (nueva) y `municipal.test.mjs`.

### Corregido (noche del 29-nov-2026, web)

- «1 contratos» → «1 contrato» («1 contract») en la ficha de una sección con un solo contrato.
- La nota de la foto del Notariado no nombra el umbral de 20 compraventas en las series que no lo llevan (las compraventas, el 27; `foto_notariado_sin_umbral`).
- Las viviendas turísticas y los hogares en alquiler, ya con capa municipal, dejan la lista de mapas «por sección» de la ficha: `MAPAS_POR_SECCION` queda vacía.
- Inglés: «The INE assigns it no census tract» (no «no section») en la ficha del suelo sin sección.

### Añadido (noche del 29-nov-2026, datos del INE: los huecos del mapa y la causa del gris; decisiones del autor)

- **Viviendas turísticas (19) por municipio:** el porcentaje que publica el INE (tablas 39366 y 39363 de la estadística experimental), en los 12 periodos de las secciones. De agosto de 2023 a agosto de 2024 el INE no lo da en los municipios con alguna sección en secreto en el Censo 2021, y hasta febrero de 2023 los 33 municipios cuyo término cambió desde 2011 van sin cifra (el INE los da con su territorio de 2011). En mayo de 2026, los 8.131 municipios tienen cifra; hasta ahora el mapa municipal salía entero en gris. Compuertas `vut_municipios_provincias` (España, comunidades y provincias de la 39366 frente a la 39365), `vut_municipios_viviendas`, `vut_municipios_secciones` y `vut_municipios_denominador` (bloqueo) y `vut_municipios_denominador_detalle` (alerta).
- **Renta (1–3) de España, comunidades y provincias:** la cifra publicada en la tabla de totales 53689 del ADRH, de 2015 a 2024, sin agregar municipios; sin cifra donde el INE no la publica (Álava 2015–2019, Gipuzkoa 2015, Navarra 2015–2020, sus comunidades y España 2015–2020). La vista inicial del mapa de renta ya no sale en gris. Compuertas `adrh_totales_cobertura`, `adrh_totales_provincia` y `adrh_totales_mediana`.
- **Hogares en alquiler (18) por municipio**, en 2021: el Censo solo publica la tenencia de los 151 municipios de más de 50.000 habitantes y capitales (tabla 59529), así que la cifra sale de sumar los recuentos de las secciones, con el denominador del INE (viviendas principales convencionales). Con cifra, 6.768 municipios (el 99,6 % de la población); en secreto, los 1.363 con alguna sección en secreto. Compuerta `censo2021_municipios`: las sumas dan exactamente las 151 cifras publicadas.
- **Causa del «sin dato» por indicador:** columnas `sin_dato_es` y `sin_dato_en` de `inventario/indicadores.csv`, que van a los diccionarios de la web (`indicadores.<código>.sin_dato`).
- **Línea de cobertura** por serie, nivel y periodo en el manifiesto (`cobertura`: territorios con cifra, territorios y % de la población del Censo 2021 que vive en los que la tienen; `cobertura_web()`). Compuerta `web_cobertura`.
- Alerta `notariado_mivau_nombres`: nombres de la tabla 34010110 del MIVAU sin código del INE (revisión del 23-nov, punto 6).
- Tabla larga: 12.432.176 filas (+107.863: +103.493 con dato, +3.007 ausentes y +1.363 en secreto). Descargas nuevas del INE: tablas 39363 y 39366 (viviendas turísticas por municipio) y 59529 (tenencia de los municipios de más de 50.000 habitantes).

### Cambiado (noche del 29-nov-2026, datos del INE; revisión del 23-nov)

- Diccionario de datos: el precio de oferta (13) pasa a «Solo web», como el Notariado (revisión del 23-nov, punto 3).
- Capa del Notariado: las compraventas (27) van sin el umbral de 20 compraventas informadas en el manifiesto (revisión del 23-nov, punto 4).
- Inglés: «Can you make rent?» y «The 84th percentile» también en `docs/methodology.md` y `README.en.md` (revisión del 23-nov, punto 2).
- La comprobación en el navegador del «sin dato en este nivel» pasa a las zonas tensionadas, porque la renta ya tiene nivel de provincia.
- Nota metodológica (§4.1, §5.4, §7.2, §7.3, §7.11, §9.1 y §9.2) y `inventario/fuentes.csv` (`ine_vut`), al día.

### Cambiado (noche del 29-nov-2026, decisión del autor: «Reglas del juego», redacciones de los resúmenes en borrador)

- Los resúmenes en borrador, comprobados contra el BOE consolidado (texto consultado el 29-nov-2026), recogen once de las trece redacciones propuestas en la primera revisión, ocho de ellas ajustadas para que digan solo lo que dice el BOE. **Siguen sin publicarse** hasta la revisión jurídica del autor (alerta `reglas_borrador`, 7): la versión publicable sigue dando solo su título y las normas y artículos citados, ahora también los nuevos.
  - Tema 5: el límite extraordinario de la actualización hasta el 31-dic-2027 (Real Decreto-ley 29/2026, disposición final sexta). Si la renta supera el límite máximo del precio aplicable conforme al sistema de índices, no hay incremento; si no, vale lo que se pacte de nuevo y, sin pacto, como mucho el 2 %. En los cambios, el Real Decreto-ley 8/2026 (2 % hasta 2027; con gran tenedor, aun con nuevo pacto; sin efecto desde el 30-abr-2026 tras su derogación) y la elevación de la renta por obras de mejora (LAU, art. 19).
  - Tema 3: el límite del sistema en esa actualización.
  - Tema 4: el desistimiento (LAU, art. 11), con sus plazos propios en la vivienda temporal; las definiciones de vivienda habitual, con las habitaciones, y de vivienda temporal (art. 2); y la reocupación tras la necesidad del arrendador (art. 9.3).
  - Tema 2: la información mínima de la oferta y la publicidad de los alquileres (Real Decreto-ley 29/2026, art. 20).
  - Tema 1: la vivienda asequible del Real Decreto-ley 29/2026 (art. 14), que el atlas no mide.
  - Tema 6: el depósito de la fianza depende de cada comunidad; la LAU solo las habilita (disposición adicional tercera).
  - Tema 7: los contratos anteriores a la Ley 12/2023 siguen con el régimen de su firma, salvo en la prórroga y la actualización.
- No aplicadas: la del IRAV desde 2025, que queda para el autor, y la frase del aval en el tema 6, que ya no hace falta desde que la casilla 17 está «próximamente».
- `inventario/reglas_literales.csv`: 107 literales (29 nuevos). `inventario/reglas_normas.csv`: el Real Decreto-ley 8/2026, como norma derogada citada solo en los cambios. Especificación: la casilla 17 ya no está entre las de la fianza. Prueba en `test-reglas.R`.

### Añadido (noche del 29-nov-2026, revisión de la web: «Ver como tabla»)

- **«Ver como tabla»** («View as table»), en la barra de la vista: una alternativa en texto al mapa (accesibilidad). Abre un diálogo con los territorios del nivel que se ve (todas las comunidades o provincias; de municipios y secciones, los de la parte del mapa que se ve), con la cifra que da color al mapa (en «¿te llega?», la parte del ingreso y lo que queda), su estado y su código. Se ordena por cualquier columna con el teclado (`aria-sort`, con aviso en una región viva) y, al cerrar, el foco vuelve al botón. Pinta como mucho 5.000 filas y lo dice.
- `web/js/tabla_vista.js` (nuevo), con sus textos en las dos lenguas (`interfaz.tabla`). Pruebas: `tabla_vista.test.mjs` (nueva).

### Cambiado (noche del 29-nov-2026, revisión de la web: el modo historia a 1280 px)

- **El paso, a un lado de la ficha:** en escritorio, un paso que elige un territorio se encuadra con su centro en medio de lo que deja libre la ficha flotante (177 px a la izquierda a 1280 px; 199 a 1920), con el `offset` de MapLibre, también al abrir la página en un paso. Sin territorio o en pantallas estrechas, como antes. A zoom de España se recorta un poco el oeste de Galicia, porque el paso se desplaza sin alejarse.
- Pruebas: `ficha_flotante.test.mjs`.

### Cambiado (noche del 29-nov-2026, revisión de la web: la leyenda compacta)

- **Leyenda compacta en lugar de plegarla:** en escritorio, con la ficha abierta, si entre la leyenda y la ficha no quedan 200 px de mapa o la leyenda tapa los controles, pasa a una forma compacta (unos 250 px: la regla, los cortes y las claves), con «Ver toda la leyenda» («Show the whole legend») para ampliarla hasta que se cierre la ficha. Solo si ni así cabe (a 1024 px), se pliega como antes. A 1440 y 1920 px va entera. Se recalcula al cambiar el ancho de la ventana.
- **Cortes que se pisaban** (la leyenda de la renta a 1440 px): pasan a dos filas cuando no caben en una.
- **Corregido, del 28-nov:** en el móvil con la ficha abierta, los botones de zoom saltaban al borde izquierdo y la leyenda se quedaba en 220 px. Las reglas de la ficha flotante, ahora solo en escritorio.
- Pruebas: `ficha_flotante.test.mjs`.

### Comprobado (noche del 29-nov-2026: «Hogar del barrio» en el sitio publicado)

- El autor veía en el sitio publicado (v1.2.0) que, con «Hogar del barrio», la cifra no cambiaba al ir clicando secciones. No es un fallo del cálculo: la ficha sí cambiaba (por ejemplo, del 23,9 al 21 %), pero quedaba al pie de la columna lateral, fuera de la vista a 1280 × 800, y lo que se veía era el resumen de «Tu sueldo», que es de toda España. Desde la ficha flotante sobre el mapa (28-nov-2026) se ve cambiar en cada clic: comprobado desde la portada, con un enlace compartido, en «Tu sueldo» y en el modo historia. En el centro de Madrid el color tampoco cambia, porque casi todas las secciones caen en el primer tramo («más tramos», por decidir en el backlog).
- Prueba nueva en `ficha_flotante.test.mjs`, que falla con el `mapa.html` de la v1.2.0.

### Cambiado (noche del 29-nov-2026, revisión del 23-nov, B6; decisión del autor: opción A)

- **Casillas de una capa apagada, a «próximamente»:** la portada, tras unir el manifiesto con sus capas, pasa a «próximamente» toda casilla cuyo `mapa=` no está entre los mapas (`apagarCasillasSinMapa()`, `web/js/portada.js`): sin enlace, con la banda rayada de las inactivas y la ayuda «Próximamente.» («Coming soon.»; `portada.ayuda_proximamente`). Es genérico, para cualquier capa solo web y para la muestra de ejemplo; hoy le toca a «Notaría» cuando el sitio se monta sin la capa del Notariado. Con la capa encendida, nada cambia.
- Pruebas: cuatro nuevas en `portada.test.mjs`, sobre las casillas reales de `index.html`.

### Cambiado (noche del 29-nov-2026, decisión del autor: «Mapa» abre con el alquiler mensual)

- **Mapa por defecto de cada modo** (`MAPAS_POR_DEFECTO`, `web/js/modos.js`): sin `mapa=` en la dirección, «Mapa» abre con el alquiler mensual mediano (indicador 8), sin nada que dependa del sueldo; «Tu sueldo» y los recorridos, con el sueldo neto necesario, como hasta ahora. Una dirección con `mapa=` manda como antes. Al cambiar de modo, un mapa que no eligió nadie pasa al del modo nuevo; uno elegido (por la dirección, la barra o un paso) se queda.
- La portada: «Tira el dado» elige una sección con dato en el mapa con que abre «Mapa»; la carta del sueldo sigue enlazando con el sueldo necesario. «Mudanza» (`?comparar=municipio`) compara ahora el alquiler mensual.
- La comprobación en el navegador abre el sueldo necesario con `mapa=` explícito. README, nota metodológica (las dos lenguas) y especificación de la portada lo dicen.
- Pruebas: `modos.test.mjs` y `portada.test.mjs`.

### Cambiado (noche del 29-nov-2026, decisión del autor: la casilla 17 a «próximamente»)

- Portada: la casilla 17, «Aval de tus padres», pasa a «próximamente», sin enlace. Es de la familia «compra», y la fianza y las garantías adicionales del alquiler (LAU, art. 36.5), adonde llevaba, no regulan el aval de una hipoteca. Su ayuda lo dice, el resumen «Fianza y garantías adicionales» ya no la cita y su literal (`casilla_aval`) queda como constancia de la etiqueta. Las casillas que llevan a «Reglas del juego» son ahora la 3, la 7, la 10 y la 22.
- Pruebas: `test-portada.R`, `test-reglas.R` y `pruebas/web/reglas.test.mjs`.

### Cambiado (29-nov-2026, rendimiento del mapa; decisión del autor: los dos cambios de la web, en la v1.3.0)

- Encargo del autor (28-nov-2026): «El mapa carga bastante lento. Estudia mejoras». Se aplican los dos cambios que solo tocan la web y no cambian lo que se ve; datos y teselas, igual.
- **Arranque en paralelo** (`mapa.html`): la cabecera pide el diccionario y los tres manifiestos (general, portales y Notariado) a la vez que los módulos, y `i18n.js` y `datos.js` recogen esas respuestas una sola vez (`window.__precarga`; sin ella, o si falló, piden como antes). La cabecera del PMTiles se pide en cuanto se conoce el manifiesto (`prepararTeselas()`), los índices y los valores del primer coloreado antes de crear el mapa (`precargarVista()`, solo en la entrada sin ficha ni sueldo) y cada serie a la vez que su índice. El formato de los meses se crea al primer uso, y la trama de los mapas no espera a la GPU.
- **La portada deja el mapa en la caché** (`index.html`): un `modulepreload` por módulo que importa la portada y un `prefetch`, en reposo y con la prioridad más baja, de lo que solo usa el mapa (MapLibre y su worker, `pmtiles.js`, `principal.js` y sus módulos). Coste: unos 500 KB más para quien entra en la portada y no pasa al mapa.
- Medido (mediana; móvil medio simulado con 4G; hasta el mapa coloreado): de la portada al mapa, de 5,66 a 2,85 s, y el mapa baja 128 KB en vez de 525; `mapa.html` en frío, de 7,22 a 6,64 s, y en una revisita de 3,23 a 2,83 s. En escritorio, la diferencia cae en el ruido: allí manda WebGL.
- Pruebas: cinco nuevas en `pruebas/web/carga.test.mjs`. La de la portada saca la lista del grafo de importaciones y falla si se queda vieja.

### Corregido (28-nov-2026, auditoría de la calidad del dato: el secreto del ADRH en los municipios)

- **Renta del ADRH (1–3) en el municipio:** `leer_ine_adrh()` descarta las filas sin cifra y la armonización solo recuperaba el secreto de las secciones, así que un municipio en secreto no tenía fila y la web lo daba por «sin dato». Ahora las marcas de municipio de la tabla 30824 vuelven con su estado (`leer_marcas_municipio_adrh()`, objetivo `marcas_municipio_adrh`): «.», `secreto`; «..» y vacío, `ausente`, como en los indicadores 4–6. En 2024, 80 municipios en la renta por persona y por hogar y 1.419 en la mediana; en 2015–2024, 28.211 filas en secreto y 2.447 sin publicar. Compuerta nueva `adrh_municipio_marcas` (bloqueo): cada marca de la fuente tiene su fila, sin valor y con su estado.
- **Ninguna cifra cambia:** las filas con dato siguen siendo 9.014.862. La tabla larga pasa de 12.293.579 a 12.324.313 filas (`ine_adrh`, +30.658 de municipio; `calculo_propio`, +76, el 14 en los municipios cuya renta está en secreto), y la nota (§5.3, §9.1 y la tabla de compuertas, en las dos lenguas) lo recoge.
- Prueba en `test-tabla-larga.R`, con un CSV inventado con «.», «..» y vacío. Pasada de `tar_make()`: 23 minutos, sin errores.

### Corregido (28-nov-2026, auditoría de la calidad del dato: la ficha de las viviendas turísticas y los hogares en alquiler en el municipio)

- Encargo del autor: «hay muchísimos municipios sin datos, necesito que audites esto». La auditoría (municipio a municipio, contra los ficheros de la fuente) no encuentra ninguna cifra del último año que la fuente publique y el atlas pierda: en el mapa por defecto (sueldo necesario, 2024) salen sin cifra 5.576 de 8.131 municipios, donde vive el 6,0 % de la población, porque el SERPAVI no publica la mediana con menos de 10 contratos y 3.672 municipios no tienen ninguno declarado; el IPVA solo publica los de más de 10.000 habitantes, el valor tasado 306 municipios de más de 25.000 y el ADRH guarda en secreto los más pequeños.
- **Corregido:** en el nivel de municipio, la ficha de las viviendas turísticas (19) y de los hogares en alquiler (18) decía que «la fuente no publica esta cifra para municipio, y no se calcula sumando secciones: no sería aritméticamente válido». Es falso en los dos: el INE publica las viviendas turísticas por municipio y los dos son cocientes de recuentos. Ahora dice que el atlas no da esa cifra por municipio y que se ve por sección censal, por provincia y por comunidad (`MAPAS_POR_SECCION`, `interfaz.ficha.sin_dato_nivel_nota_seccion`). Prueba en `pruebas/web/municipal.test.mjs`.

### Corregido (28-nov-2026, revisión independiente de los cambios del 23-nov)

Revisión de `9e2a10d..e66010d`: tres hallazgos de gravedad media y seis bajos, ninguno alto; ninguna cifra publicada cambia. Se aplican los arreglos claros:

- **Un «ND» del CIEN también en la cuantía** ya no para la compuerta de la cuantía (`notariado_cien_cuantia`): las comunidades con alguna provincia sin cuantía que pese salen de ella y se cuentan en `notariado_cien_provincias_nd`, sin contar dos veces una comunidad; una provincia sin hipotecas no saca a la suya. Hoy no hay ningún «ND» y las compuertas del CIEN dan lo mismo.
- **La compuerta de la capa del Notariado** (`web_notariado`) cuenta los ficheros de valores sin su licencia.
- **El «ND» del CIEN** sale en la web como secreto de la fuente, no con el texto del umbral de las compraventas, que es del Portal Estadístico.
- **Resúmenes en revisión de «Reglas del juego»:** la entradilla, la nota metodológica (las dos lenguas), la especificación y el inventario decían que de ellos «solo se publican los títulos»; desde el 23-nov salen también las normas y los artículos citados, y ahora lo dicen.
- **Aplazado:** que una foto del Notariado que falla a medias no cuente como consultada (`ultima_consulta.txt` solo con la foto entera). El arreglo rehace la descarga, con cinco peticiones a ArcGIS: va con la próxima foto, hacia el 21-dic-2026, como el arreglo de la foto a medias del 23-nov.
- Pruebas: `test-notariado.R`, `test-reglas.R` y las web de la capa y de «Reglas del juego».

### Cambiado (28-nov-2026, decisiones del autor: la ficha sobre el mapa, «Mapa» y «Tu sueldo», «Modo historia», el ancho de dos páginas y la ayuda de las casillas)

- **«Mapa» y «Tu sueldo», dos modos del mapa** («no borres la pestaña de "Tu sueldo". Que la ficha lateral aparezca solo en esa y no en la de mapa. La de mapa es para explorar, solo coloreado por los indicadores que vas marcando, no por el sueldo»). En «Mapa», el mapa va a todo el ancho y se colorea solo por el indicador de la barra, con los supuestos de la tabla larga; en «Tu sueldo», la columna lateral con el sueldo, las fichas de perfil y «¿te llega?», como hasta ahora; en un recorrido guiado, la columna lleva solo su panel, y los pasos con ficha de perfil siguen en «¿te llega?». La dirección no lleva clave nueva: «Tu sueldo» es `#tu-sueldo`, cualquier clave del sueldo (`ficha`, `superficie`, `umbral`, `gastos`, `regla`, `linea`) o un sueldo compartido, de modo que los enlaces ya compartidos y las casillas de la portada siguen llevando al mismo sitio. Al pasar a «Mapa», lo del sueldo se aparta y vuelve al regresar a «Tu sueldo» (`web/js/modos.js`).
- **Ficha flotante:** en escritorio, la ficha (sección, municipio, provincia, comunidad o suelo sin sección) es un panel sobre el mapa, a la derecha, en lugar de ir al pie de la columna lateral, donde aparecía fuera de la vista: el territorio como título, cierre con botón y con Escape, desplazamiento propio, y el foco al panel al elegir (y de vuelta al cerrar). Los botones de zoom se apartan, lo elegido se encuadra en la parte que se ve y, si no queda sitio, la leyenda se pliega. En pantallas estrechas, la ficha sigue debajo del mapa. La tabla de la evolución de «¿te llega?», que no cabía y se cortaba, es más compacta.
- **«Historias» pasa a «Modo historia»** («Story mode») en el menú de todas las páginas y en la portada.
- **«Reglas del juego» y la Máquina del tiempo**, en una columna centrada del ancho de «Método» y «Datos» (76ch con letra de 1,05rem; 582 px), con los gráficos a ese ancho y las tablas anchas desplazables en su marco; antes ocupaban todo el ancho (hasta 1.841 px de texto a 1920 px). Sus tarjetas llevan relleno: el título tocaba el borde.
- **Ayuda de las casillas de la portada:** al pasar el ratón por una casilla o enfocar su enlace, una carta con la banda de su familia, su nombre y a dónde lleva (`data-ayuda-es`, `data-ayuda-en`), siempre por fuera del tablero (encima de la fila de arriba, a la derecha de la columna derecha…; si no cabe en la ventana, al costado más cercano) y nunca encima de él. Se cierra con Escape; en pantallas táctiles no sale y el toque sigue el enlace (`web/js/ayuda_casillas.js`).

### Accesibilidad (28-nov-2026, revisión de la web)

- «Saltar al contenido» («Skip to main content») como primer elemento de cada página con menú y de la plantilla de «Método» y «Datos».
- Foco visible en los mapas: doble anillo interior, rojo y placa, que se ve sobre cualquier tramo de la rampa; en el mapa de Europa de «Sobrecarga» no se veía.
- Máquina del tiempo: las tablas que se desplazan se pueden enfocar con el teclado y tienen nombre; la lectura de los bloques con selector se anuncia al cambiar.
- El botón de las fuentes del mapa cambia de idioma con la página.
- Comprobado sin cambios: nombres de los controles, títulos, idioma de la página, reflujo a 320 px y al 200 %, «reducir movimiento» y contraste de textos, marcas y foco. Pruebas en `pruebas/web/accesibilidad.test.mjs`, `ficha_flotante.test.mjs`, `modos.test.mjs`, `ayuda_casillas.test.mjs` y `anchos.test.mjs`.

### Cambiado (28-nov-2026, decisión del autor: el año de la encuesta en «Sobrecarga», con un deslizador)

- «Que sea un slider en lugar de cajas»: los dos selectores «Encuesta» de `sobrecarga.html` (el del mapa, de 2021 a 2025 en la sobrecarga, y el de los desgloses, de 2016 a 2025) son un `<input type="range">` por posiciones (los años de una medida pueden no ir seguidos), con el año elegido al lado y las marcas de los años debajo, alineadas con el pulgar; elige al moverlo, con el ratón o con las flechas, sin perder el foco (se crea una vez y se actualiza en su sitio). Con un desglose elegido, el del mapa se queda en el año de los desgloses y desactivado, como antes los botones. En pantallas de 480 px o menos y con más de seis años, una marca de cada dos, contando desde el último (`web/js/sobrecarga.js`, `deslizador()`; `web/estilo/sobrecarga.css`).
- Comprobado en el navegador en escritorio y a 375 px (sin desbordes); `pruebas/web/sobrecarga.test.mjs` en verde.

### Cambiado (28-nov-2026, decisiones del autor: ayuda de las casillas de la portada y la fianza a su regla)

- **Ayuda de cada casilla:** «cuando paso el cursor por encima de una casilla, quiero un tooltip que te explique a dónde te lleva». `inventario/casillas_portada.csv` lleva dos columnas nuevas, `ayuda_es` y `ayuda_en` (una o dos frases: qué hay en el destino y de qué fuente), y `html_casillas_portada()` las escribe en cada `<li>` como `data-ayuda-es` y `data-ayuda-en`. Las inactivas sin texto propio (la del Notariado con la capa apagada) llevan «Próximamente.», y ninguna lleva ya el `title` de «próximamente». La compuerta `portada_casillas` cuenta también las activas sin ayuda en los dos idiomas. El tooltip (siempre por fuera del tablero, con el formato de las «Cartas del atlas») va aparte, con la parte de JavaScript y CSS de la portada.
- **«Fianza: un mes» lleva a «Reglas del juego»** (`reglas.html#fianza-garantias`), no a la nota metodológica (§7.1). La especificación de la portada daba como motivo que el alquiler sale de las fianzas, y la propia nota dice lo contrario: el SERPAVI sale de los contratos declarados en el IRPF. La fila `casilla_fianza` de `reglas_literales.csv` (el art. 36.1 de la LAU) ya la sostenía.
- Pruebas: `test-portada.R` (atributos, sin `title`, la compuerta sin columnas de ayuda, la del Notariado apagada) y las web de la portada, la transparencia y «Reglas del juego», que leían el CSV partiendo por comas.

### Cambiado (28-nov-2026, lo que esperaba a la próxima pasada: cortes del 16 y comillas inglesas)

Lo que las decisiones del 23-nov-2026 dejaron «con la próxima pasada completa» (`docs/backlog.md`).

- **L13, cortes del 16 (`anios_salario_compra`) con 2025** (`inventario/cortes_web_niveles.csv`), con el método de cada juego, que reproduce exactamente los cortes anteriores con los datos hasta 2024 (septiles redondeados a 0,5):
  - provincia y comunidad (`anclado_septiles`, septiles de 2025): 3,5;4;4,5;5;6;7 (antes, 6,5 el último). Con ellos, el tramo más lleno de 2025 baja del 29 % al 24 % de las comunidades; en las provincias se queda en el 19 % (`reparto`). La nota de la leyenda dice ahora «Tramos fijados con los datos de 2025»;
  - municipio (`recalibrado`, cuantiles de 2015 a 2025): 3,5;4;5;5,5;6;7,5 (antes, 4,5 el tercero). En 2025, el tramo más lleno sigue en el 24 %, como con los cortes anteriores; en 2015 sube del 28 % al 30 %. **Por revisar:** con el redondeo a 0,25 (3,5;4,25;4,75;5,25;6,25;7,5) el reparto de 2015 sería más parejo; se ha aplicado la regla tal cual.
- **Comillas inglesas** (“ ”) en lugar de «» en las 11 cadenas inglesas del inventario que aún las llevaban: 10 de `inventario/indicadores.csv` (cálculo o lectura de los indicadores 1, 2, 4, 5, 7, 17 y 28, y de los auxiliares `contratos_alquiler` y `margen_alquiler_m2`) y el nombre inglés del CIEN en `fuentes.csv`. El diccionario de datos en inglés (`docs/data_dictionary.md`) y los textos de la web (`web/i18n/en.json`, que el pipeline escribe desde el inventario) se regeneran con ellas.
- La pasada (`tar_make()`, 30 minutos, 44 objetivos) termina sin errores y con las alertas conocidas. Ninguna cifra cambia; cambian los colores del mapa del 16 en los niveles de provincia, comunidad y municipio.
- **CIS de noviembre, aún sin renovar:** el avance del estudio 3587 salió el 23-nov-2026, pero su página da 404 en la dirección habitual y en las variantes probadas (probablemente por la veda de encuestas antes de las generales del 29-nov). `cis_estudios` la vuelve a pedir en cada `tar_make()`.

### Cambiado (23-nov-2026, decisiones del autor: Notariado, portada, «Reglas del juego» e inglés)

Lo que el autor decidió el 23-nov-2026 sobre la revisión independiente desde la v1.2.0 y la lectura del sitio (`docs/backlog.md`, «Decisiones del 23-nov-2026»).

- **(a) Foto del Notariado a medias:** `descargar_penotariado()` usa la foto anterior, con aviso, si una capa falla o llega vacía a mitad de la descarga (sin anterior, se detiene), y avisa en la propia descarga si la foto tiene más de 120 días (`PENOTARIADO_DIAS_AVISO`). El parche de la revisión, con sus pruebas en `test-notariado.R`.
- **(b) `notariado_cien_espana`:** la desviación en % frente a la cifra anotada, con ±1 (antes, exacta): el CIEN revisa sus últimos meses. Se hizo ya y no con la próxima pasada: cambiar `referencias_validacion.csv` solo rehace las compuertas (unos 7 minutos). Hoy, 0 %.
- **(c) Ventana del MIVAU:** las provincias con los mismos cuatro trimestres que España (una sin alguno, sin cifra y fuera), y la alerta salta si el último de España acaba más de 270 días antes de la foto (`dias_max`; hoy, 204). Las cuatro alertas, como estaban (+5,7 %, 0, −5,3 %, 0).
- **(d) Provincias «ND» en el CIEN:** su comunidad sale de `notariado_cien_suma_provincias` (de bloqueo) y se cuenta en `notariado_cien_provincias_nd`, de alerta, nueva. Hoy, 0 todos los años.
- **(g) Tabla 34010110:** en `bloque_notariado`, con su propio casado de nombres (`nombres_casados_numero`): con `NOTARIADO=FALSE` no se baja ni entra en el casado del valor tasado, que no cambia.
- **L22, licencia en cada JSON de la capa:** cada fichero de valores de `web/datos/notariado/` lleva también `"licencia"`, añadida al texto sin volver a escribir las cifras. Hay que rehacer el paquete y subirlo al *release* en borrador «notariado» (`docs/publicacion.md`, «Capa del Notariado»).
- **L11, casilla «Notaría»:** activa, hacia `mapa.html?mapa=precio_escriturado_m2`; con la capa apagada (`casillas_segun_capas()`), «próximamente». `validacion_portada` acepta también los mapas del manifiesto de la capa.
- **L10:** las fichas de los indicadores del Notariado no llevan la superficie típica de los pisos alquilados.
- **L15:** el botón «¿Te llega?» de la portada lleva `desde=portada` en el fragmento, y el mapa abre su resumen con la cifra del alquiler real, la de la portada (con 1.200 €, el 9 %, 2.346 de 26.137), y después la de 50 m² (49,2 %), hasta que se cambia el sueldo o la ficha.
- **L6 (b), «Reglas del juego»:** los resúmenes en revisión enseñan ya sus normas y artículos citados, con su enlace al BOE, y la fecha del texto consultado; el resumen, no (`reglas_para_publicar()` conserva `normas` y `texto_consultado`).
- **Pie de «Reglas del juego»:** el intervalo de las consultas del BOE de las normas citadas («consultados entre el 13 y el 19 de noviembre de 2026»), no la más antigua.
- **L18, inglés:** «The 94th percentile of wages» (ordinal, `ordinalIngles()`), «census tracts» y «Area without a census tract», «Can you make rent?» también en la portada, sin espacio antes de % y «€{umbral} a year». Los euros de las unidades («€ per month») y las 11 comillas vienen del inventario: con la próxima pasada completa.
- Pruebas: testthat (`test-notariado.R`, `test-portada.R`, `test-reglas.R`) y web (`notariado`, `portada`, `reglas`, `datos`); comprobado en el navegador en local. Ninguna cifra publicada cambia.

### Cambiado (23-nov-2026, decisiones del autor: cifras del Notariado en git y flujo de Pages)

- **(e) Cifras del Notariado en git:** la nota (§2.4, las dos lenguas), `docs/publicacion.md` y la especificación decían «ninguna cifra suya está en la historia de git», y hay una decena de cifras de España citadas. Ahora: ningún fichero ni serie suya está en git; solo esas cifras, citadas con su fuente en la documentación y en las compuertas.
- **(f) El release público, solo con su paquete:** el flujo de Pages falla si el *release* lleva algún fichero fuera de `SHA256SUMS`, `version.json`, `datos_web.tar.gz`, `tabla_larga.parquet`, `historico.parquet` y `*.pmtiles` (un `notariado.tar.gz` subido ahí por error, por ejemplo). El *release* `v1.2.0` lleva exactamente esos seis.
- **L22, muestra de ejemplo fuera del sitio:** `web/datos/ejemplo/` va en git y solo sirve en local; el flujo ya no la publica.
- Pruebas en `test-publicar.R`. Llegan al sitio con la próxima publicación, con esta `ref` o posterior.

### Decidido (23-nov-2026, lo que dejaron por decidir la revisión y la lectura del sitio)

- Respuestas del autor, en `docs/backlog.md` («Decisiones del 23-nov-2026»): trece cosas para hacer ya (el parche de la foto del Notariado, la ventana del MIVAU, las provincias «ND» del CIEN, la frase de las cifras en git, la comprobación del flujo de Pages, la tabla 34010110 en el bloque del Notariado, la casilla «Notaría», el resumen del mapa viniendo de la portada, la superficie típica fuera de las fichas del Notariado, la licencia en cada JSON de la capa y `datos/ejemplo/` fuera del sitio, el formato del inglés, las normas y artículos de «Reglas del juego» y la fecha de su pie) y tres con la próxima pasada completa (tolerancia de `notariado_cien_espana`, cortes del 16 con 2025 y comillas inglesas del inventario). Sin cambios en el código ni en las cifras en esta entrada.

### Corregido (23-nov-2026, diccionario, pie de la portada y CIS en el móvil)

De la lectura del sitio (23-nov-2026), con lo que ella recomendaba (decisión del autor, 23-nov-2026).

- **Diccionario de datos:** los indicadores 25 a 29 (Notariado) llevaban «Versión: v1.3», bajo una entradilla que dice que los de una versión posterior al release aún no están en la tabla larga: daba a entender que entrarían, y la regla 6 dice que nunca. Ahora dicen «Solo web» («Website only»), y la entradilla lo explica (`R/web_pagina_datos.R`, `FUENTES_SOLO_WEB`; `docs/datos_diccionario.md` y `docs/data_dictionary.md` regenerados).
- **Pie de la portada:** «Fuentes:» listaba solo las de la tabla larga (sin INSS, Banco de España, CIS, Eurostat, IGN, BOE ni Notariado). Ahora dice «Fuentes de la tabla larga: …» y remite a la nota (§2) para todas.
- **CIS por comunidad en el móvil:** por debajo de 480 px se oculta la columna del margen y el dato desaparecía. Ahora va debajo de la cifra («±0,6 puntos»; `web/js/historico.js`, `web/estilo/historico.css`).
- Pruebas: `test-pagina-datos.R`, `pruebas/web/cis_ccaa.test.mjs` y `transparencia.test.mjs`; `comprobar_web_navegador()` en verde.
- **Por decidir, de esa lectura (L22):** la licencia dentro de cada JSON de la capa del Notariado (pide rehacer la capa y subir de nuevo su *release* en borrador) y sacar `datos/ejemplo/` del artefacto de Pages (toca el flujo de publicación).

### Corregido (23-nov-2026, textos de prioridad baja de la lectura del sitio)

- **«de la sección» fuera de las secciones:** la ficha del municipio y la leyenda de la comunidad decían «alquiler mensual mediano de la sección». Ahora, «alquiler mensual mediano», que vale en todos los niveles (`supuestos_real`, `supuestos_real_gastos`, `real_llega`; en inglés, sin «in the tract»).
- **Año de anclaje del 16:** «Tramos fijados con el último año (2024)», cuando el último ya es 2025. Ahora, «Tramos fijados con los datos de {anio}: en los demás años, las cifras pueden acumularse en los tramos de los extremos» (`interfaz.leyenda.anclaje`). Recalibrar sus cortes con 2025 sigue por decidir.
- **Línea de la PNC:** sin el doble paréntesis («… (antes del ingreso mínimo vital) (430,38 € al mes en 2017)»): «…, la línea anterior al ingreso mínimo vital (430,38 € …)».
- **«Sobrecarga»:** «Pueblos y zonas suburbanas» también en el selector, como en el vocabulario; «Quien no consigue entrar» dice que no lo ven ni la sobrecarga ni la pobreza tras la vivienda; el mapa se nombra por la medida que enseña; y el lienzo de MapLibre lleva nombre en el idioma de la página («Map» antes).
- **MapLibre:** el botón de las fuentes del mapa, «Ver u ocultar las fuentes del mapa», no «Toggle attribution», en el mapa y en «Sobrecarga».
- **Inglés:** comillas inglesas (“ ”) en lugar de «» en 18 cadenas escritas a mano de `web/i18n/en.json`. Las 11 que vienen de `inventario/indicadores.csv` (10) y `inventario/fuentes.csv` (1) siguen con «»: cambiarlas allí rehace buena parte del pipeline, y van con la próxima pasada completa.
- Pruebas: `pruebas/web/sobrecarga.test.mjs` y `familias.test.mjs`; `validacion_i18n` y `comprobar_web_navegador()` en verde.
- **Por decidir, de esa lectura:** que la portada dé las dos cifras de «¿te llega?» (el 9 % del alquiler real y el 49,2 % de 50 m²) en el orden del mapa; recalibrar los cortes del 16 con 2025; y el resto del inglés (espacio antes de %, un solo formato de euros, «94th percentile», «tract» frente a «census section», «Can you afford it?» frente a «Can you make rent?»).

### Corregido (23-nov-2026, textos de la capa del Notariado)

Lo vio la lectura del sitio (23-nov-2026); se aplica con lo que ella recomendaba (decisión del autor, 23-nov-2026).

- **La foto de 12 meses rotulada como tal:** la leyenda y la ficha de las series del Portal Estadístico (25 a 27) decían «2026» y «Datos de 2026» para compraventas de octubre de 2025 a octubre de 2026. Ahora, «12 meses hasta el 21 de octubre de 2026» y «Datos de los 12 meses hasta…» (`periodoFoto()`, `web/js/notariado.js`). El CIEN (28 y 29), por años, sigue igual.
- **Sin evolución de un solo punto:** la ficha enseñaba «Evolución» con una sola fila, y el selector de euros la dejaba en «—». Con un solo periodo no hay bloque de evolución (`pintarEvolucion()`, `web/js/principal.js`).
- **El umbral del atlas, no «secreto estadístico»:** un municipio con menos de 20 compraventas informadas (Abenójar, 18) salía «Sin dato por secreto estadístico», como si lo ocultara la fuente. Ahora, «Sin precio: menos de 20 compraventas informadas» (`textoSecretoNotariado()`); el resto de las series sigue con «secreto estadístico».
- Pruebas en `pruebas/web/notariado.test.mjs`; `validacion_i18n` y `comprobar_web_navegador()` en verde.
- **Por decidir, de esa lectura:** activar la casilla «Notaría» de la portada (la compuerta de las casillas comprueba los mapas del manifiesto general, donde la capa no va: habría que darle el de la capa y decidir qué hace la casilla con `NOTARIADO=FALSE`); quitar la superficie típica de los pisos alquilados en las fichas del Notariado, que invita a multiplicarla por el precio escriturado por m²; y la licencia dentro de cada JSON de la capa (hoy, solo en su manifiesto).

### Añadido (23-nov-2026, aviso de los borradores de «Reglas del juego» en el repositorio)

- El sitio publicado enseña solo los títulos de los resúmenes en revisión, pero `inventario/reglas.csv` los trae enteros en el repositorio público. `inventario/LEEME.md` y la especificación (`docs/especificacion_reglas_del_juego.md`) avisan ahora de que los que tienen `revisado` = `borrador` (hoy, los siete) no tienen revisión jurídica, no son textos publicados y no deben citarse (decisión del autor, 23-nov-2026, tras la lectura del sitio; se descartó sacarlos de git, que rompería las compuertas `reglas_*`).

### Corregido (23-nov-2026, entradilla de «Reglas del juego» mientras los resúmenes están en revisión)

- En el sitio publicado, con los siete resúmenes en revisión jurídica, la entradilla prometía lo que no sale («Cada resumen enlaza los artículos del BOE consolidado y da la fecha del texto consultado»). Con todos en revisión dice ahora que solo se publican los títulos hasta que termine (`reglas.entradilla_revision`, en los dos idiomas; `todosEnRevision()` en `web/js/reglas_datos.js`); con algún resumen publicado, o en la vista local con borradores, la de siempre. Lo vio la lectura del sitio (23-nov-2026). Prueba en `pruebas/web/reglas.test.mjs`.
- Siguen por decidir, de esa lectura: enseñar, mientras dure la revisión, la norma y los artículos citados de cada sección (hechos, sin interpretación); un aviso de que los borradores de `inventario/reglas.csv` se leen en el repositorio; y la fecha de consulta del pie («el 13», cuando la LAU se consultó el 17).

### Corregido (23-nov-2026, de la ficha de comunidad a la tabla del CIS por comunidad)

- El enlace «Máquina del tiempo» de la línea del CIS en la ficha de comunidad llevaba a la serie nacional del bloque (`historico.html#hist-cis`), no a la tabla por comunidad. Ahora va a `#hi-cis-ccaa` (`web/js/cis_ccaa.js`). Lo vio la lectura del sitio (23-nov-2026). La tabla sigue abriendo en el último año completo, como se decidió para la tarea 63 (e); la ficha da el año en curso. Prueba en `pruebas/web/cis_ccaa.test.mjs`.

### Corregido (23-nov-2026, los botones de las historias a la vista en escritorio)

- En un portátil (1366 × 768 o 1280 × 720), «Anterior / Siguiente / Salir» de las historias quedaban por debajo de lo que enseña la columna lateral (en «padres», a 771-815 px con la columna hasta 736) y había que desplazarla para avanzar. Lo vio la lectura del sitio (23-nov-2026), y la auditoría del 11-nov-2026 ya lo proponía. Los botones van fijos al pie de la columna en todas las anchuras (`position: sticky`, `web/estilo/sitio.css`), como ya iban en el móvil. Pruebas en `pruebas/web/historias.test.mjs` y `movil.test.mjs`.

### Corregido (23-nov-2026, la ficha a la vista en escritorio)

- En escritorio, la ficha va en la columna lateral, debajo de «Tu sueldo», y la columna se desplaza por su cuenta: tras buscar un municipio o una sección, o pulsar el mapa, la ficha quedaba fuera de la vista (a 1366 × 768, tras elegir Zamora, su título a 1.422 px en una columna de 581 px a la vista) y a la derecha no cambiaba nada. Lo vio la lectura del sitio (23-nov-2026). `mostrarFicha()` (`web/js/movil.js`) desplaza ahora la columna hasta la ficha si su borde de arriba no se ve en la mitad de arriba (en el móvil sigue bajando la página), y el buscador la llama al elegir. Respeta «reducir movimiento». Prueba en `pruebas/web/movil.test.mjs`.

### Corregido (23-nov-2026, el Notariado en el «Método en dos páginas»)

- La tabla de licencias del «Método en dos páginas» (`docs/metodo_corto.md` y `docs/short_method.md`) aún decía «Notariado · Derechos reservados · No se usa», de antes de las decisiones del 19 y el 21-nov-2026. Ahora da lo mismo que la nota (§2): Portal Estadístico y CIEN, indicadores 25 a 29, con «© Consejo General del Notariado, solo uso no comercial», solo en la web y sin descarga en CSV ni entrada en la tabla larga, las descargas o el *release*. Lo vieron la revisión independiente y la lectura del sitio (23-nov-2026).

### Corregido (23-nov-2026, «¿te llega?» con ingreso provincial en la vista de España)

- Con «Joven de 26 a 35» o «Pensionista», cuyo ingreso es de cada provincia, «¿te llega?» salía entero en gris en la vista de España de las pantallas pequeñas y del móvil (zoom 3,9): por debajo del zoom 4 se pintan las comunidades, y una ficha de ingreso provincial no tiene cifra por comunidad (sin dato a propósito), mientras la leyenda decía «en cada provincia». Lo vio la lectura del sitio publicado (23-nov-2026). Con esas fichas, las provincias se ven ya desde su primera tesela (zoom 3) y las comunidades solo por debajo (`ponerCorteComunidades()` en `web/js/mapa.js`, `corteComunidadesLlega()` en `web/js/sueldo.js`); con las demás fichas y en el sueldo necesario, el corte sigue en el zoom 4.
- Pruebas: `pruebas/web/datos.test.mjs` y un quinto caso de `navegador_clic` en `comprobar_web_navegador()` (la ficha joven a zoom 3,5 da la provincia, con su cifra).
- Ninguna cifra cambia. El sitio lo recibe cuando el flujo de Pages se lance con este código o posterior.

### Corregido (23-nov-2026, revisión independiente desde la v1.2.0)

- `empaquetar_notariado()` se niega a escribir en la carpeta del *release* público o en una con otros ficheros: `gh release upload … publicacion/*` habría subido `notariado.tar.gz` al *release* público y su `SHA256SUMS` habría pisado el del paquete.
- CIEN (`descargar_notariado_cien()`): una respuesta que no es JSON (una página web con estado 200) cuenta como un fallo; se conserva la consulta anterior y se avisa, en lugar de guardarla encima.
- Boletín del Ministerio (`descargar_mivau_boletin()`): con `forzar`, si llega una página web en lugar del Excel, vuelve la versión anterior con un aviso (guía, «Descargas»).
- Pruebas nuevas para lo que ninguna vigilaba: de 26 mutaciones de las compuertas nuevas (`notariado_*`, `notariado_cien_*`, `notariado_mivau_*`, `web_notariado`, `sin_notariado`), la unidad del plazo del Banco al leer sus tablas y el redondeo del 17, las pruebas anteriores dejaban pasar 21 y las nuevas una, una comprobación redundante a propósito. También el bloqueo del CSV y la etiqueta del Notariado en la imagen (`principal.js`), y los comentarios de `pruebas/web/notariado.test.mjs`, que aún decían que la capa va en git.
- Ninguna cifra publicada cambia: la tabla larga, `web/datos` y la capa quedan como estaban. Las propuestas sin aplicar, en `docs/backlog.md` («Por decidir»).

### Corregido (23-nov-2026, avisos dentro de las pruebas)

- `geo_tabla_paso_callejero()` (`R/comun_geo.R`): sin tabla de topes y con grupos de municipios, `summarise()` probaba `max()` en un grupo vacío y avisaba («ningún argumento finito»). Ahora solo agrupa los topes si los hay. Daba los tres avisos de `test-geo.R`; las pasadas del pipeline no lo registraban.
- `otros_gastos_factores()` y `calcular_otros_gastos_ecv()` (`R/fuente_ine_ecv_gastos.R`): con una comunidad sin hogares en una ola, redondear su mediana, su media y su factor propio (NA) avisaba de una coerción (`sprintf()` escribe «NA»). Redondean con `redondear_con_na()` (`R/comun_utilidades.R`, nueva), que deja los NA como NA sin aviso. Daba los dos avisos de `test-otros-gastos.R`.
- Las pruebas comprueban que esas llamadas no avisan (`expect_no_warning()`), y `test-utilidades.R` prueba `redondear_con_na()`.
- Ninguna cifra cambia: `tar_make()` rehízo las diez tablas del callejero y los otros gastos, que salen idénticos, y nada de lo que cuelga de ellos (13 objetivos, 3.732 saltados).

### Añadido y corregido (22-nov-2026, número de compraventas del MIVAU y dirección de su boletín)

- **Descarga** (autorizada por el autor): tabla 34010110 del boletín estadístico del Ministerio, número total de compraventas de vivienda de España, comunidades y provincias por trimestre (0,1 MB). Solo alimenta el aviso de coherencia del Notariado; no es un indicador.
- Dos alertas más en `validacion_notariado_mivau`: `notariado_mivau_compraventas` (compraventas de España de la foto frente a la suma de los cuatro últimos trimestres del MIVAU, ±15 %: −5,3 %, 699.562 frente a 738.787) y `notariado_mivau_compraventas_provincias` (más de un 25 %: 0 de 52; de −11,8 a +9,8 %).
- **Corregido:** el boletín del Ministerio cambió de dirección y la antigua responde con una página web. `descargar_mivau_boletin()` baja de `cdn.transportes.gob.es/estadistica/BoletinOnline2/` y se detiene si lo que llega no es un Excel (`es_xls()`); antes lo habría guardado como si fuera la tabla. Afectaba a la renovación del valor tasado y de las transacciones. Los ficheros ya descargados no cambian.
- Ninguna cifra publicada cambia.

### Añadido (21-nov-2026, aviso de coherencia del Notariado con el MIVAU)

- `comprobar_notariado_mivau()` y el objetivo `validacion_notariado_mivau`: dos alertas que comparan el precio medio por compraventa de la foto del Portal Estadístico con el valor medio de las compraventas de vivienda libre del MIVAU (`mivau_transacciones`), en la media de los cuatro últimos trimestres cerrados antes de la foto. `notariado_mivau_espana` (±15 %): +5,7 % en la foto del 21-oct-2026 (227.374 € frente a 215.115 €, de 2025-T2 a 2026-T1). `notariado_mivau_provincias` (más de un 25 %): 0 de 52 (de −6,1 a +13,7 %). Ninguna cifra publicada cambia.
- Se hace con el precio y no con el número de compraventas que pedía la tarea: el atlas tiene del MIVAU el valor medio, no el recuento. El contraste del recuento queda por decidir (pide una descarga nueva).
- Flujo de pruebas en GitHub (tarea 54): comprobadas en sus registros las cuatro cuestiones pendientes (tiempo sin caché, paquetes compilados, mapa base con el GDAL de Ubuntu y acciones de r-lib); `docs/backlog.md`.

### Actualizado (21-nov-2026, fuentes que tocaban según el calendario)

- **Banco de España, tipos de referencia** (`bde_tipos_referencia`, tabla 19.1): la descarga del 21-nov-2026 completa octubre de 2026 (tipo medio de los préstamos hipotecarios a más de tres años, 3,236 %). Cambia el módulo histórico (`historico` y su fichero de la web); el tipo anual y los términos del indicador 17 llegan a 2025 y salen idénticos. `ultimo_dato` del calendario, 2026-10.
- **INE, hipotecas** (`ine_hipotecas`): las tablas 24460 y 24457 vuelven idénticas a las del 9-nov-2026 (la mensual llega a agosto de 2026). Ninguna cifra cambia.
- **CIS, barómetro de noviembre** (`cis_barometros`): todavía sin publicar en su dirección habitual el 21-nov-2026 (404). Sigue pendiente, como los portales (manual).
- Pasada completa sin fallos de compuerta (16 objetivos rehechos). Los ficheros anteriores, en `datos/brutos/_anteriores/2026-11-21/`.

### Cambiado (21-nov-2026, repaso de pendientes)

- **Indicador 17:** el plazo y la superficie de la vivienda tipo se redondean a la centésima con el empate hacia arriba (`redondear_empate_arriba()`), como el tipo, y no con `round()`. No cambia ninguna cifra: ninguno de los 36 términos de 2007 a 2025 cae en un empate, y `terminos_17` sale idéntico. Pruebas nuevas con un empate en cada término.
- **Duración de una pasada:** §10 de la nota metodológica (las dos versiones) y `docs/reproducir.md` dicen lo que el README y la guía: unas tres horas y cuarto de cálculo, más las descargas; fuera «tres y media con las descargas».
- **Decisiones anotadas, sin cambio en el código ni en las cifras:** plan v0.59 (§11: cerradas las preguntas 53 a 56 y 58, y la 57 salvo las prórrogas de zonas tensionadas; las 43 a 48 y la 59 dejan de figurar como abiertas; la 52, abierta solo en la autorización de Idealista; §5, tabla F con los indicadores 25 a 29); `docs/especificacion_notariado.md` (umbral de 20, sin desgloses, códigos postales ni más series; serie propia, en enero de 2028; aviso de coherencia con el MIVAU, como tarea); `docs/backlog.md`, «Decisiones del 21-nov-2026» y «Por decidir», con lo que queda y de quién depende; guía, regla 6, con la capa del Notariado.

### Publicado en Pages (21-nov-2026, sin release nuevo)

- Sitio montado con el código y la nota de `b7de592` y los datos del release `v1.2.0`, con la capa del Notariado del *release* en borrador (decisión del autor): el mapa y la ficha del Notariado, sin descarga en CSV. `b7de592` pasa a ser la `ref` por defecto del flujo. Antes de lanzarlo, el sitio montado en local igual que el flujo dio 0 en las 71 comprobaciones de `comprobar_web_navegador()`; contra el sitio publicado, también. Siguen como en la v1.2.0 lo que sale de los datos: los resúmenes de «Reglas del juego» (en revisión jurídica) y los tramos del mapa del 17.

### Añadido (19 y 21-nov-2026, Notariado con licencia propia no comercial, solo web)

- Fuentes `notariado` (Portal Estadístico, capa ArcGIS del mapa de precios; foto de 12 meses guardada con su fecha) y `notariado_cien` (CIEN, «Estadísticas al completo»), con licencia «© Consejo General del Notariado, solo uso no comercial» (`LICENCIA_DATOS.md`; decisiones del autor del 19-nov-2026). Se descargan cuando el calendario de fuentes dice que toca (`cal_toca()`).
- Indicadores 25 a 29: precio escriturado por m², precio medio por compraventa y compraventas en 12 meses (municipio a España, foto del 21-oct-2026; sin precio con menos de 20 compraventas informadas: 2.475 de los 7.451 municipios con compraventas tienen precio), e hipotecas para compra de vivienda y su cuantía media (provincia a España, 2007–2025; Andalucía sin Ceuta y Melilla). España, 2025: 385.194 hipotecas para compra de vivienda.
- `R/fuente_notariado.R`, `R/web_notariado.R`, `bloque_notariado` (`NOTARIADO=FALSE` la apaga), compuertas `notariado_*`, `notariado_cien_*` y `web_notariado`, `inventario/notariado_cien_territorios.csv`; `docs/especificacion_notariado.md`, con ocho preguntas por revisar.
- Capa web en `web/datos/notariado/`: mapas municipales y provinciales con la etiqueta de la licencia, sin CSV (aviso propio) y la fecha de la foto en la ficha.
- **Fuera de git y del release público** (decisión del autor del 21-nov-2026, para que las cifras no estén en el repositorio público ni en su historia): `empaquetar_notariado()` prepara `publicacion_notariado/notariado.tar.gz` y su `SHA256SUMS` para el *release* en borrador «notariado», que nunca se publica; el flujo de Pages lo baja (su trabajo de montaje pasa a `contents: write`, solo para ver el borrador), comprueba la suma y las rutas y lo monta, y sin él deja la capa apagada. `empaquetar_publicacion()` comprueba que nada del Notariado entra en el paquete público (`sin_notariado`) y el flujo rechaza la capa en `datos_web.tar.gz`.
- Nota metodológica §7.11 y filas de §2.1–§2.4; `docs/publicacion.md`, «Capa del Notariado».

### Cambiado (19-nov-2026, «por decidir» de la revisión de 4354766)

- **Compuerta `compraventa_esfuerzo_bde`:** mide la distancia a la diferencia de fondo con el Banco de España (−31 %, ±10 puntos), no a 0, con lo que avisaba los diez años y no vigilaba nada; ahora pasa en los diez (de −25,3 a −36,9 %) y vería, por ejemplo, el plazo sin pasar a años (unos −65 %). El plazo del Banco se busca por su descripción y, además, por su unidad: «Meses» (`hist_codigo_bde()`, `HIST_UNIDAD_BDE`).
- **Tablas de paso:** el Catastro solo cruza municipios entre un municipio y su predecesor o su sucesor, como el callejero (`cruce_permitido()`), y `paso_cruce_municipios` mira todas las vías. En las tablas publicadas no cambia nada: todos sus cruces del Catastro eran ya pares permitidos. Con cero cruces, el detalle dice «ninguna».
- **CIS por comunidad:** compuerta propia de `peso_ccaa` (`cis_ccaa_peso_ccaa`, bloqueo: su suma por estudio y comunidad entre las entrevistas, frente a 1, ±0,1; de 0,9515 a 1,0409) y alerta de las entrevistas con peso 0 (`cis_ccaa_peso_cero`: una, estudio 3366, Asturias). `cis_ccaa_suma` dice que va con `peso`.
- **Tramos del mapa del 17**, recalibrados con la vivienda tipo y el plazo del Banco de España, que dejaban el 44 % de los municipios en el tramo más alto: 12,5 · 14,5 · 16 · 18 · 21 · 25 % (municipios) y 13,5 · 15 · 16,5 · 18 · 20 · 23 % (provincias y comunidades).
- **Web, otros gastos de vivienda:** junto al sueldo necesario con el alquiler real, el factor de la superficie se dice del mínimo («en el mínimo de 70 m², × 1,2 …; con el alquiler real, la cifra tal cual»). El CSV da los otros gastos de cada cifra: `otros_gastos`, los de la columna `valor` (con «Tu ficha» y otra superficie, con el factor), y, en el sueldo necesario, `otros_gastos_minimo`, los del mínimo teórico.
- **Inventario:** el objetivo `referencias` lee solo `id`, `tolerancia` y `tipo`: cambiar una descripción ya no deja desactualizadas las compuertas.

### Corregido (19-nov-2026, «por decidir»)

- Textos del margen de la mediana del alquiler (`margen_alquiler_mes`, `margen_alquiler_m2`; inventario, web y diccionario de datos): «margen aproximado al 95 % (1,96 errores típicos)», 1,821 × (P75 − P25) / (P50 × √n); decían «error típico» y 0,929, aunque las cifras ya iban al 95 % desde el 18-nov.
- Compuerta `metodo_corto_cifras`: redondea como se escribe, con el empate hacia arriba, no con `round()`.
- Nota metodológica (las dos versiones): §3.11, 363 secciones en 176 municipios sin Catastro (decía 366 en 179, de la pasada anterior); §7.10, con `peso` la cifra de una comunidad se aleja hasta 6,6 puntos de la de `peso_ccaa`, más que su margen en 55 de las 114 cifras de 2024–2026 (decía «entre 0,2 y 6,7»); §7.7, las cifras de métodos anteriores, rotuladas; §7.4, el método corto, los README y la lectura del 21: los «unos 79 m²» son la mediana, entre las secciones, del cociente de cada una; §4.1, filas nuevas y «Blocking» en la de `web_otros_gastos`. README: la duración de una pasada, como la guía (3 h 56 min medidos el 18-nov-2026).
- `pruebas/datos/supuestos_muestra.json`, rehecho con la mochila del factor de composición.
- Pruebas nuevas: la banda del Banco y la unidad del plazo; el Catastro con los pares permitidos (también desde el Censo 2011) y la compuerta sobre todas las vías; el caso exacto del umbral de cruce; las dos compuertas de `peso_ccaa`; el empate del método corto; los textos y el CSV de los otros gastos, «lo que queda» con el piso real y el cableado del margen en `principal.js`.

### Cambiado (19-nov-2026, tarea 64: revisión jurídica de «Reglas del juego», propuestas aplicadas)
- Los siete resúmenes de `inventario/reglas.csv`, cotejados frase a frase con el BOE consolidado, con las lecturas que faltaban: disposición transitoria cuarta de la Ley 12/2023 en la redacción del Real Decreto-ley 29/2026, disposiciones transitoria octava y adicional duodécima de la LAU, fallo de la STC 79/2024, resoluciones del sistema de índices de 14-mar-2024, 8-abr-2025, 29-sep-2025 (`BOE-A-2025-19403`) y 16-abr-2026, transitorias primeras de los Reales Decretos-leyes 29/2026 y 7/2019, y arts. 27 a 29 y disposición adicional primera de la Ley 12/2023. Siguen en `borrador` hasta la revisión del autor.
- Ley por el derecho a la vivienda: lista cerrada de la STC 79/2024 (con el art. 16); umbral de cinco inmuebles solo si la comunidad lo motiva. Zonas: la prórroga extraordinaria exige que la obligatoria o la tácita termine con la declaración en vigor; el 10 % también con derecho de prórroga voluntario de diez años; habitaciones con los apartados 6, 7 y 8 del art. 17 y el 17.8 (vivienda temporal sucesiva, tope del IRAV); el Ministerio «aprueba» la resolución trimestral. Índice: fechas de efectos y las tres actualizaciones con su identificador. Duración: la vivienda temporal fuera del art. 9 (art. 9.4), transitorias de 2019, 2023 y la octava de la LAU, y las solicitudes del Real Decreto-ley 8/2026 «válidamente formuladas». Actualización: límites de 2022–2024 sin ambigüedad. Fianza: sin «como un aval»; art. 36.3. Gastos: a cargo del arrendador persona jurídica desde el 6-mar-2019 y de cualquiera desde el 26-may-2023.
- Inglés: *large property owner (gran tenedor)*, *State Secretariat* y *propiedad horizontal* sin calco.
- `inventario/reglas_literales.csv`: 78 literales (19 nuevos: transitorias, fallo de la STC en el texto consolidado, arts. 9.4, 17.6.d, 17.8, 17.9 y 36.3); `fi_temporal` dice «arrendamientos temporales», y la nota de la casilla 17 ya no afirma que el aval sea una forma de la garantía adicional. Especificación: la fila de la fianza ya no dice que el SERPAVI salga de las fianzas.
- `test-reglas.R`: la prueba del inventario real toma como «hoy» la última consulta del inventario, no una fecha fija.

### Corregido (19-nov-2026, cifras de la documentación)

- Nota metodológica (las dos versiones), contra la pasada del 18-nov-2026: §5.4, los estados del ADRH con las secciones de las provincias sin ninguna publicada como `ausente` (columna nueva en las medias; 785 secciones en 2015 y 240 de 2016 a 2019, y en la mediana también 576 en 2020); §6.2, la serie de la mochila con el factor de composición (2024: 18.351 € brutos y 1.331 € netos; 2025: 19.230 y 1.382 €), su control con la ECV (`mochila_ecv` avisa en 22 de 160 cifras; España, de −7,9 a +3,7 %), la opción B y la comparación con la tartera y el transistor; §7.4, el peso del alquiler con la mochila (2024: mediana 27,4 %; 40,1 % por encima del 30 %); §3.11, §7.2 y §7.3, las tablas desde el Censo 2011 rehechas (21 secciones `ausente` y 21 excepciones por tabla; 2011: 23.656 `dato` y 35 `ausente`); §7.10, el CIS por comunidad con `peso_ccaa` (2025: de 29,1 % en Castilla y León a 47,4 % en Illes Balears; márgenes de ±1,1 a ±3,3 puntos; tres cifras con más de ±5) y el efecto de diseño de las comunidades; §8, el control de la mochila; §9.1, la tabla larga por estado; §4.1, `cobertura_destino_excepcion`, `mochila_ecv` y `cis_ccaa_margen`. Las tablas de paso ya no se dicen pendientes de rehacer. Una cita repetida en §9.1.
- README (las dos versiones): la población en secciones con dato del SERPAVI en 2024, 84 %, como el «Método en dos páginas».

### Corregido (19-nov-2026, revisión independiente de 4354766)

Ninguno de estos arreglos cambia una cifra publicada: la tabla larga, los datos de la web y el paquete de la v1.2.0 quedan como estaban.

- **Evolución de la ficha:** la banda del margen solo toca el alquiler, como el intervalo de la ficha. Con los otros gastos de vivienda los ensanchaba: con 700 € de alquiler, 150 € de otros gastos, un margen del 5 % y el umbral del 30 %, ±142 € en lugar de ±117 € (`bandaMargen()` recibe la parte fija de cada año, deflactada como la cifra).
- **Muestra de la línea de ingreso residual** (`pruebas/datos/residual_muestra.json`): el sueldo necesario con la línea y los otros gastos llevaba el factor de la superficie de cada ficha, y la página, como se decidió, suma los otros gastos de la comunidad tal cual al alquiler real (`otros_sin_factor`, que vigila `residual_muestra`). La prueba de la página comparaba R consigo mismo.
- **Compuerta `metodo_corto_cifras`:** compara también los años de las dos frases del método corto.
- `brutos_informe()` avisa si faltan los feeds del Catastro y de los forales: una fuente del calendario con varias entradas falta si alguna está vacía, y el calendario da los feeds aparte de los zips. La nota del calendario dice que se renuevan solos a los 90 días.
- CIS por comunidad: la especificación y los comentarios de `R/fuente_cis_ccaa.R` dicen que las comunidades van con `peso_ccaa` y España con `peso`; la cabecera de `R/fuente_bde.R`, que el plazo del Banco llega en meses.
- **Pruebas nuevas:** la compuerta de códigos del CIS con `peso_ccaa` a 0, negativo o vacío; `sobrecarga_ccaa_urbanizacion_total` con dos grados de distinto peso en una comunidad; las personas distintas del total agrupado del 24; `contar_distintas()` con las olas en desorden; los tramos sin número del callejero entre municipios no emparentados; la cabecera real del plazo del Banco, en meses.

## [1.2.0] · 18-nov-2026

Lo hecho desde la v1.1.0 (decisión del autor, 18-nov-2026). Novedades principales:
- la vivienda como problema por comunidad autónoma, con los microdatos armonizados de *Barómetro a barómetro*, y los meses del CIS de título alargado (tarea 63);
- «Reglas del juego», con las normas estatales del alquiler y la compra comprobadas contra el BOE consolidado; los resúmenes, provisionales hasta su revisión jurídica, publican solo su título (tarea 64);
- la línea de ingreso residual (ingreso mínimo vital, pensión no contributiva y umbral de pobreza) en «¿te llega?», el sueldo necesario, la portada, la evolución y el CSV (tarea 65, parte A);
- el indicador 24, riesgo de pobreza tras los gastos de vivienda, de 2016 a 2025, por comunidad, tenencia, edad y grado de urbanización, y el 22 también por grado de urbanización, con compuertas contra Eurostat (tarea 65, parte B);
- la revisión del código del 18-nov-2026: el margen de la mediana al 95 % y solo sobre el alquiler, los otros gastos de vivienda con la superficie, las tablas de paso desde el Censo 2011, el CIS por comunidad con su peso propio, la mochila con el factor de composición de la ECV y el indicador 17 con los supuestos del Banco de España;
- la prueba de reproducción en limpio y sus arreglos, la revisión independiente y la auditoría de la documentación.

Release `v1.2.0` (datos y código del commit `4354766`, sin cambios sin commit), publicada el 19-nov-2026. Contra el sitio publicado, la prueba en el navegador (`comprobar_web_navegador()`, 300 secciones) da 0 en sus 71 comprobaciones de 20 tipos y el PMTiles se sirve por rangos.

### Corregido (18-nov-2026, revisión del código)

- **Margen y otros gastos de vivienda** (`web/js/sueldo.js`, `web/js/formulas.js`, `web/js/principal.js`): el margen de la mediana del alquiler solo toca el alquiler, como ya hacía la regla residual. Antes tocaba también los otros gastos: con 700 € de alquiler, 150 € de otros gastos, un margen del 5 % y el umbral del 30 %, el intervalo del sueldo necesario salía de ±142 € en lugar de ±117 €; y con 2.000 € de ingreso, 500 € de alquiler, 150 € de otros gastos y un margen del 8 %, «¿te llega?» marcaba «en el límite» sin estarlo. `intervaloMargen()` y `enLimiteLlega()` reciben la parte fija (`fijoDe()`, `fijoLlega()`).
- **Otros gastos y superficie** (decisión del autor, 18-nov-2026): con una superficie distinta de 50 m², solo crece la parte de los otros gastos ligada a los metros, el 50 % (supuestos `otros_gastos_parte_superficie` y `otros_gastos_superficie_referencia`; `factorOtrosGastos()` en la web y `factor_otros_gastos()` en R). Antes, la línea de dos sueldos de la ficha hacía crecer toda la cifra (con 70 m², 150 € contaban como 210 €, unos 100 € de más por persona en el sueldo de cada uno) y el resto de cuentas no la movía. Afecta al mínimo teórico del 21, a «¿te llega?» de «Tu ficha» con 70 o 90 m² o la superficie típica y a la línea de dos sueldos; la cifra con el alquiler real y la llave la suman tal cual. La leyenda dice el factor. `pruebas/datos/residual_muestra.json` y `pruebas/datos/otros_gastos_inventado.json`, al día.
- **Tablas de paso desde el Censo 2011** (`R/comun_geo.R`): el callejero casaba por código vías de municipios distintos dentro de un grupo de fusión o segregación, aunque cada municipio numera sus vías por su cuenta. La única sección de Rosalejo se repartía un 41, un 30 y un 30 % entre Rosalejo, Tiétar y Pueblonuevo de Miramontes, y una de Iznalloz salía en parte a un vecino (indicadores 18 y 19 de 2020 a 2023). Ahora solo se casan los pares de un municipio nuevo o desaparecido con su predecesor o sucesor (`geo_pares_permitidos()`, `UMBRAL_CRUCE_MUNICIPIO`), y la compuerta `paso_cruce_municipios` (bloqueo) lo vigila; el cierre poblacional, medido por grupo, no lo veía. `agrupar_municipio()` ya no cambia de tipo con cero municipios. **Las tablas de `geo/tablas_paso/` se rehacen con la próxima pasada.**
- **Renta del ADRH** (`armonizar_ine_adrh()`): las secciones de una provincia sin ninguna publicada ese año (País Vasco y Navarra en 2015–2019) van como `ausente` y no como `secreto`, como en los indicadores 4–6; pasa al 14 y a la llave.
- **Sobrecarga con olas agrupadas** (`calcular_sobrecarga_agrupada()`): las observaciones son personas distintas estimadas (`n_distintas_rotacion()`: la primera ola entera y una cuarta parte de cada una de las demás, porque la ECV repite unas tres cuartas partes de la muestra de un año a otro), no personas-ola; la marca de fiabilidad sale de ahí y `n_personas_olas` guarda la cuenta anterior. La cifra central no cambia.
- **Compuerta `hist_fechas`** (`R/historico.R`): con una fecha en una serie anual daba NA; ahora el año va con subperiodo 0.
- `R/fuente_ine_hipotecas.R`: la cabecera atribuía al INE el tipo del indicador 17, que desde el 10-nov-2026 es el del Banco de España.

### Cambiado (18-nov-2026, revisión del código)

- **Indicador 17 con los supuestos del Banco de España** (decisión del autor): la vivienda tipo es la superficie media de las compraventas de vivienda de Registradores en España (importe medio / precio por m² del cuarto trimestre, media de tres años; `compraventa_superficie_registradores()`) y el plazo, el medio de las hipotecas nuevas que publica el Banco con datos de Registradores (media de doce trimestres, que el Banco da en meses y aquí se pasa a años; `compraventa_plazo_bde()`, serie `plazo_hipotecas` de `si_1_5`, que se busca por su descripción con `hist_codigo_bde()`), en lugar de 80 m² y 25 años (objetivo `terminos_17`). El tipo ya era el del Banco. La renta sigue siendo la neta media por hogar del ADRH: el Banco usa la renta bruta disponible (después de impuestos) del hogar mediano, que el ADRH no publica; con la media, el 17 queda por debajo del Banco, y la alerta `compraventa_esfuerzo_bde` mide cuánto en España cada año. El 16 sigue con 80 m². Textos del indicador, de la Máquina del tiempo, de la nota (§7.7) y de la rederivación (`pruebas/rederivar/rederivar.R`), al día. **Las cifras del 17 se rehacen con la próxima pasada.**
- **Margen al 95 %** (decisión del autor): `margen_mediana()` da ±1,96 errores típicos, y no ±1 (en torno al 68 %), que no se decía; `RANGO_MARGEN_MEDIANA`, × 1,96. La ficha dice «margen aproximado al 95 %» y la evolución avisa de que comparar dos años pide el margen de la diferencia. **Los márgenes de la web se rehacen con la próxima pasada.**
- **CIS por comunidad** (`R/fuente_cis_ccaa.R`): las comunidades, con `peso_ccaa` (PESOCCAA), el peso que el CIS da para estimar por comunidad; España, con `peso`. Con `peso`, desde noviembre de 2023 una comunidad se alejaba hasta 6,7 puntos (Illes Balears, 2025), más que su margen. Sustituye la decisión del 13-nov-2026; la compuerta de la suma sigue con `peso`, y `cis_ccaa_codigos` comprueba también `peso_ccaa`.
- **Mochila** (`R/ficha_mochila.R`): la relación mediana/media de quien trabajó el año entero se aplicaba a una media que incluye a quien trabajó pocos meses, y la mediana salía alta. Ahora se multiplica por el factor de composición de la ECV (`ecv_mochila_composicion()`, objetivo `composicion_mochila`): relación de todos los asalariados de 26 a 35 años ÷ la de los doce meses, en España y del mismo año de ingresos.
- **Método en dos páginas**: la mediana de la subida del alquiler (42 %) y la población en secciones con dato (83 %) salen del pipeline (`R/cifras_metodo_corto.R`) y las vigila la compuerta `metodo_corto_cifras` (bloqueo). La cifra de Idealista es una mediana, no un precio medio; los 79 m² son el cociente de dos medianas; el margen, al 95 %.
- **Al integrar la revisión en la v1.2.0** (decisiones del autor, 18-nov-2026): las personas distintas estimadas también en los cruces que la revisión no conocía, comunidad × grado de urbanización del 22 y los trienios del 24 (tenencia, edad y total de la comunidad; `contar_distintas()`), con `n_personas_olas` para la cuenta anterior; en la tabla de comunidades de «Sobrecarga», el trienio del 24 y sus personas van al lado de la cifra del año; los feeds del Catastro se renuevan solos a los 90 días. Con `peso_ccaa`, el CIS da peso 0 a una persona (estudio 3366, Asturias): queda fuera de la estimación, y `cis_ccaa_codigos` admite el cero en ese peso. El plazo medio de las hipotecas del Banco llega en meses (294,58 en 2022–2024) y se pasa a años: el 17 de España en 2024 queda en 21,8 % (con 80 m² y 25 años, 18,1 %; el Banco, 34,5 %). Tiétar y Pueblonuevo de Miramontes, que la sección de Rosalejo ya no alcanza, quedan como excepciones de cobertura de las tablas desde el Censo 2011 (sin Catastro de Talayuela ni de ellos en F1). Con personas distintas, 4 celdas agrupadas del 22 y 3 del 24 pasan a poco fiables, todas de trienios anteriores al último.
- Documentación: la especificación del margen y la nota metodológica decían que el 21 usa el margen del m²; la cifra principal usa el del alquiler mensual y el mínimo teórico, el del m².

### Añadido (18-nov-2026, tarea 65: decisiones (s) y (v) del autor del 18-nov-2026)

- Indicador 24: el total de cada comunidad con trienios móviles de olas se publica en la tabla larga (corte `olas`, grupo `trienio`, `anio` la última ola, para no chocar con el total anual: 152 filas; 2.002 del 24) y en la sección «Sobrecarga» (tabla de comunidades y ficha, junto a la cifra de la ola del año; `pobreza.trienio` en `sobrecarga.json`, con su ida y vuelta). 2023–2025: de 16,8 % (País Vasco) a 46,1 % (Melilla).
- Indicador 22 por comunidad y grado de urbanización, con los mismos trienios (424 filas; 2.122 del 22; Ceuta y Melilla, solo ciudades) y la compuerta de coherencia de bloqueo `sobrecarga_ccaa_urbanizacion_total` (los tres grados, ponderados, rehacen el total de la comunidad: diferencia 0 en 152 comprobaciones); en el mapa europeo y «La escalera», selector «Grado de urbanización», con los países de `ilc_lvho07d` y las comunidades del último trienio. A menos de 900 px, la tabla de comunidades abierta ya no ensancha la página.

### Cambiado (18-nov-2026, tarea 58: arreglos de la prueba de reproducción; decisiones del autor)

- Los feeds ATOM del Catastro estatal y de los forales se guardan en `datos/brutos/catastro/feeds/` y `datos/brutos/catastro_foral/feeds/` (objetivos `feeds_catastro_atom` y `feeds_forales_atom`, `descargar_feed()`): con `datos/brutos/` completo ya no se piden a la red. El valor de `municipios_catastro_feeds` y `zips_forales_feeds` es idéntico al anterior y no se rehízo nada del Catastro. Se renuevan solos a los 90 días (`DIAS_RENOVAR_FEEDS`, `tar_cue_age()`; decisión del autor del 18-nov-2026): si el feed nuevo es idéntico, no se rehace nada.
- La `version` del indicador 20 es la fecha del BOE más reciente de `inventario/zonas_tensionadas.csv` (`version_zonas_tensionadas()`), no la de modificación del fichero, que en una copia limpia era la del checkout: las 24.393 filas pasan de 2026-11-10 a 2026-11-03.
- `generar_tokens_css()` escribe con LF, como pide `.gitattributes`. `test-navegador.R` da por pendientes `metodo.html`, `method.html` y `descargas/version.json` si no existen (las monta el flujo de Pages). Los GML forales se abren con `DOWNLOAD_SCHEMA=NO`: el de Gipuzkoa ya no busca su esquema en un servidor que no existe, y las 58 ramas de `edificios_foral` salen con el mismo hash.
- `docs/reproducir.md`, la guía y la nota (§10) piden Rtools 4.6 en Windows (`renv.lock` fija `diffobj` 0.3.9 y `arrow` 26.0.0, sin binario para R 4.6 en CRAN) y dan los tiempos medidos el 18-nov-2026: pasada sin descargas, 3 h 56 min; `renv::restore()` con la caché vacía, unos 17 min de descarga.

### Corregido (18-nov-2026, auditoría de la documentación del commit de las tareas 63 a 65)

- Nota metodológica (las dos versiones): cabecera (v1.2, plan v0.55); §1, la sobrecarga y el acceso en la v0.1, el 15 con tres fichas de 2015 a 2024, 24 indicadores, el 18 de 2011 y 2021 y el 19 desde agosto de 2020; §2.1, las fuentes que faltaban (Censo 2011, Contabilidad Nacional, umbral de la ECV, IMV, legislación consolidada del BOE y las tablas de Eurostat del 24 y de la urbanización del 22) y las de contraste sin uso, y §2.2, sus licencias; seccionados de 2015 a 2025; §4.1, las 17 compuertas que no estaban (IPVA, hipotecas, valor tasado, códigos postales, zonas tensionadas y «Reglas del juego») y las cifras de `derivados_*` (60), `web_valores` (1.073), `web_fuera_indice` (28) y `sobrecarga_quintil_reparto` (19,89–20,12 %); salarios, 180 filas forales y 15 años; `larga_derivados`, 3.194.964 filas; título de la cuarta historia; §8, el Censo con dos fotografías, la serie de viviendas turísticas desde 2020 y las 50 cifras de la sobrecarga; enlace absoluto a «Reglas del juego», con la advertencia de que sus resúmenes son provisionales; duración de la pasada. La tabla de §3.9 se recalculó con las tablas de paso de hoy y da las mismas cifras: la nota dice ahora que `anio_origen` es el año del ADRH.
- README (las dos versiones): las cuatro casillas que llevan a «Reglas del juego», con resúmenes provisionales, y las tres rayadas; el 24 con su nombre del inventario y la UE-27 desde 2010; «más de 250 comprobaciones»; texto alternativo de la captura móvil en inglés.
- Especificaciones y plan: fuera los diseños descartados (microdatos del CIS con formulario; «Reglas del juego» en Markdown) y los nombres de funciones que ya no existen. `inventario/LEEME.md`: `provincias_aeat.csv`, `nombres_mivau.csv` y `excepciones_cobertura.csv`, y 24 indicadores con 5 auxiliares. Diccionario de datos: `corte` como código también en castellano.

### Corregido (17-nov-2026, revisión independiente del commit de las tareas 63 a 65)

- Sobrecarga: el Reino Unido, que entra en las vistas de la pobreza tras la vivienda (24) de 2016 a 2018, salía como «UK (UK)»: tiene nombre en los dos idiomas, y la prueba con datos reales comprueba que todo territorio de las vistas lo tiene. Al ir de la pobreza en un año sin mapa de la sobrecarga (antes de 2021) a la sobrecarga y volver, se recupera el año elegido. Las notas de los desgloses de cada medida salen de una función (`notasDesgloses()`) que se prueba, en lugar de buscar el texto del código. La compuerta `web_sobrecarga_valores` comprueba también los años, la ola de los desgloses, las olas y el trienio de la raíz del fichero (el 22; «sobrecarga: bloque»), de los que salen los rótulos de los trienios, y su prueba usa un trienio anterior distinto del último. `web_sobrecarga_geometria` cubre también el 24 en el inventario.
- Línea de ingreso residual: la segunda cifra del sueldo necesario nombra la línea por su tipo; de 2015 a 2019 decía «la línea del ingreso mínimo vital» con la cifra de la pensión no contributiva, y en 2020 lleva el rótulo «IMV desde el 1 de junio de 2020». La prueba de la cuenta de la portada falla, en lugar de darse por buena, si la muestra de R no trae la cuenta o es de otro año que el alquiler de la portada.
- CIS: con una excepción de dirección, un JSON de la caché de otro estudio que el de `inventario/cis_url_excepciones.csv` ya no se da por bueno (se vuelve a pedir la página). El lector de la tabla exige que la dirección nombre el mes y el año de su fila, rechaza estudios repetidos y da su mensaje con las celdas vacías. Pruebas: cada fila mala por separado, el 404 de una excepción, la caché corregida y `cis_descargar_estudios()` con excepciones. La nota metodológica decía «siete meses» y son cinco.

### Añadido (18-nov-2026, tarea 65: decisiones (o) y (p) del autor del 17-nov-2026)

- Riesgo de pobreza tras los gastos de vivienda (24) por comunidad y edad (menores de 18, 18–64, 65 y más y 18 y más, los grupos de `ilc_li45`), con los mismos trienios móviles de olas que la tenencia, y por edad en el mapa europeo y en «La escalera» de la sección «Sobrecarga», con los países y la UE-27 de `ilc_li45` (ambos sexos; 30 países en 2025), España con la ola del año y las comunidades con el último trienio (2023–2025), como la sobrecarga por edad. Eurostat no publica la tasa por comunidad: la compuerta es de coherencia, `ahc_ccaa_edad_total` (bloqueo, ±0,01 puntos): en cada trienio y comunidad, los tres grupos de edad que no se solapan rehacen el total de la comunidad con las mismas olas, y los de 18–64 y 65 y más, el de 18 y más (diferencia 0 en las 304 comprobaciones). El total agrupado de cada comunidad solo sirve a la compuerta. Tabla larga: 1.850 filas del 24 (antes, 1.242). En la web, el selector «Edad» con la medida de la pobreza (con «18 y más»), sus notas y cuatro vistas más. Menores de 18, 2023–2025: de 21,5 % (País Vasco) a 63,5 % (Melilla); España, 39,0 % en 2025, puesto 14 de 51 (UE-27, 33,2 %).
- Sobrecarga (22) de España por grado de urbanización (ciudades, pueblos y zonas suburbanas, zonas rurales; DB100 de la ECV), cada ola de 2016 a 2025, con compuerta de bloqueo frente a Eurostat (`sobrecarga_es_urbanizacion`, ±0,1 puntos) y la tabla `ilc_lvho07d` (fuente nueva `eurostat_ilc_lvho07d`, `R/fuente_eurostat_ilc_lvho07d.R`, por la API JSON-stat; 99.493 bytes, descarga autorizada por el autor): pasan las 30 cifras, con una diferencia máxima de 0,055 puntos (ciudades, 2017: 11,35 % frente a 11,3). En 2025: ciudades, 8,2 %; pueblos y zonas suburbanas, 6,8 %; zonas rurales, 3,9 %. En la tabla larga (corte `urbanizacion`, solo España: 1.698 filas del 22) y en los desgloses de España de la sección «Sobrecarga», con su nota. Nota metodológica, §4.1 y §7.5; «Método en dos páginas»; plan (v0.55).

### Decidido (17-nov-2026, «por revisar» de las tareas 63 a 65: decisiones del autor)

- Línea de ingreso residual (tarea 65): el IMV y la pensión no contributiva mensuales se truncan al céntimo, como los publica la Seguridad Social (565,37 € en 2023, 604,21 € en 2024 y 658,81 € en 2025; un céntimo menos que antes, y cuatro cifras de la PNC de 2015 a 2018), y `residual_imv_publicada` comprueba también las cifras publicadas de 2023 a 2025 (nueve en total). 2020 se rotula «IMV desde el 1 de junio de 2020», con la misma cifra. Con la llave, «Lo que queda» deja el mapa con la regla de la proporción y lo dice en una nota; la elección se queda en la dirección y vuelve al pasar a otra ficha (comprobación nueva en `navegador_residual`). La segunda cifra del sueldo necesario ya no repite el nombre de la línea («… (alquiler más 604,21 € de la línea de una persona)»); en inglés, la evolución de la ficha dice «pension» en lugar de «NCP». «Método en dos páginas» y `web/LEEME.md` explican la línea; el comparador sigue sin ella. Sin cambios: la PNC de 2018, el IMV de 2022, la línea de una persona en el sueldo necesario, el selector «Línea» en ese modo, la portada solo con el IMV y las columnas del CSV.
- Sobrecarga (22) y riesgo de pobreza tras los gastos de vivienda (24), tarea 65: las olas 2016–2025 de la ECV (antes, 2023–2025), con los microdatos que ya estaban en la caché. De 2016 a 2020, el fichero de personas del INE es el `_AROPE` y la edad, RB010 − RB080 − 1 (RB081 llega en 2021). Los cruces por comunidad se calculan con trienios móviles de olas (cada ola con las dos anteriores; en la tabla larga, `anio` es la última) y la web pinta el último, 2023–2025. Las compuertas pasan las diez olas: España y alquiler a precio de mercado del 22, por edad y por quintil; el 24 de España frente a `ilc_li48` (diferencia máxima 0,044 puntos) y el umbral frente al del INE. Las comunidades del 22 se comprueban de 2021 a 2025, los años de `ilc_lvho07_r`, y su mapa sigue en esos años. Un hogar de 2016 sin tenencia cuenta solo en el total. Tabla larga: 1.668 filas del 22 y 1.242 del 24.
- Riesgo de pobreza tras los gastos de vivienda (24) de España por edad (menores de 18, 18–64, 65 y más, 18 y más) y por grado de urbanización (ciudades, pueblos y zonas suburbanas, zonas rurales; DB100), con compuertas de bloqueo contra Eurostat (`ahc_es_edad` con `ilc_li45`, fuente nueva, y `ahc_es_urbanizacion` con `ilc_li48`): las 70 cifras de 2016 a 2025, dentro de ±0,05 puntos. Corte `urbanizacion` y grupo `Y_GE18` en el vocabulario. En la sección «Sobrecarga», con la medida de la pobreza: desgloses de España por edad y grado de urbanización, con su propia nota (la de los grupos de edad de la sobrecarga se oculta), y la serie de España y de la UE-27 de `ilc_li48` (2004–2025) en lugar de la de la sobrecarga, con la ruptura de 2013. El mapa de la pobreza va de 2016 a 2025. Descarga de `ilc_li45` (418.579 bytes) autorizada por el autor. Sin cambios: hogares sin HH070 fuera, ayudas a la vivienda, tenencia solo de España en el mapa de Europa, cortes del mapa, nombres, umbral al euro e ids `web_sobrecarga_*`.
- Serie nacional del CIS (tarea 63): entran cinco meses cuyos barómetros llevan el título alargado (preelectorales, postelectorales u «opinión pública y política fiscal») y cuya página no está en la dirección que arma `cis_url_estudio()`: daban 404 y quedaban como meses sin barómetro. Sus direcciones van en una tabla nueva, `inventario/cis_url_excepciones.csv` (mes, estudio, dirección y nota con el título; objetivo `cis_url_excepciones`), que la descarga consulta antes de armar la dirección: el mes se pide aunque tenga la marca `.sin_estudio`, y si la página falta o es de otro estudio, se avisa y no se guarda nada. La vivienda, España / personal: julio de 2016 (estudio 3146), 1,4 / 1,4 %; marzo de 2019 (3242), 3,7 / 5,0 %; diciembre de 2019 (3269), 2,0 / 5,3 %; junio de 2023 (3410), 13,3 / 12,1 %; septiembre de 2023 (3420), 6,4 / 8,8 %. Abril y octubre de 2019 fueron macrobarómetros (3245 y 3263) sin resultados en HTML y siguen fuera. `cis_vivienda_meses` baja de siete meses a dos; `cis_ccaa_espana` contrasta 128 cifras mensuales de España, todas exactas, y la alerta `cis_ccaa_meses` queda vacía. Nota metodológica, §7.10, y `docs/actualizacion.md`. Descargas autorizadas por el autor (17-nov-2026).
- «Reglas del juego» (tarea 64): caché del BOE consolidado renovada para la LAU y los Reales Decretos-leyes 28/2026 y 29/2026. El BOE da por derogado el 28/2026 desde el 13-nov-2026 (`estatus_derogacion` S, vigencia agotada) y el artículo 10 de la LAU ya no lleva intercalada su redacción. El texto vigente del artículo 10 y de la disposición final quinta del 29/2026 no cambia: los 58 literales siguen en él (`reglas_literal`). En `inventario/reglas_normas.csv`, las tres normas con la `fecha_actualizacion` del BOE de 13-nov-2026 y consulta de 17-nov-2026, y fuera de las notas lo que ya no es cierto; en `inventario/reglas.csv`, fuera de los cambios de «Duración, prórrogas y renovación» la frase de que el texto consolidado aún recogía la redacción del 28/2026. La alerta `reglas_al_dia` queda a cero.

### Añadido (17-nov-2026, tarea 65: riesgo de pobreza tras los gastos de vivienda, parte B)

- Indicador 24, riesgo de pobreza tras los gastos de vivienda (`docs/especificacion_ingreso_residual.md`, parte B). Con los microdatos de la ECV y la definición de Eurostat (`ilc_li48`): renta disponible menos 12 veces el gasto mensual en vivienda, por unidad de consumo, por debajo del 60 % de la mediana de la renta por unidad de consumo antes de pagar la vivienda. España en total y por tenencia y cada comunidad, olas 2023–2025; comunidad × tenencia con las tres olas agrupadas. Reproduce la cifra de España de Eurostat las tres olas (29,6 · 29,1 · 28,7 %; compuerta `ahc_es_eurostat`) y el umbral del INE (`ahc_umbral_ine`). Fuente nueva `eurostat_ilc_li48`; en la tabla larga (192 filas) y en la sección «Sobrecarga», con el selector «Medida» (`medida=pobreza`): mapa, escalera con los países de Eurostat, tabla de comunidades y desgloses de España por tenencia. Nota metodológica, §4.1 y §7.5; «Método en dos páginas»; README y plan (v0.54), 24 indicadores.

### Añadido (17-nov-2026, tarea 65: línea de ingreso residual, remates de la web)

- Segunda cifra del sueldo necesario con la línea de una persona (alquiler + otros gastos de vivienda + línea; selector «Línea» también en el sueldo necesario); la línea de cada año en la evolución de la ficha de «¿te llega?» (PNC de 2015 a 2019); columnas de la línea en el CSV de «¿te llega?» y, con las fichas de una persona, lo que queda menos la línea; y la cuenta de la portada con la línea del IMV. R y la página coinciden en la muestra (`residual_muestra`, con la cuenta de la portada en todas las secciones: `cuenta_portada_residual`); siete comprobaciones más en `navegador_residual`. Nota metodológica, §7.4.

### Corregido (17-nov-2026)

- `navegador_casillas`: el fallo de la pasada de la parte A («21 destinos») venía de buscar en el HTML las anclas que `reglas.html` pinta con JavaScript, ya resuelto con la tarea 64; el detalle nombra ahora los destinos que fallan y acepta, diciéndolo, `reglas.html` sin ancla (casilla 7, pendiente).

### Añadido (13-nov-2026, tarea 65: línea de ingreso residual, parte A)

- Línea de ingreso residual (`docs/especificacion_ingreso_residual.md`; decisión del autor, 13-nov-2026). Dos líneas mensuales por año y tipo de hogar (una persona y dos adultos, sin menores): la renta garantizada del ingreso mínimo vital (100 % de la pensión no contributiva anual / 12; dos adultos, + 30 %), por defecto, y el umbral de riesgo de pobreza de la ECV (hogar unipersonal / 12; dos adultos, × 1,5; año de los ingresos). De 2015 a 2019, antes del IMV, la pensión no contributiva anual / 12, rotulada. En la tabla larga (`linea_imv` y `linea_pobreza_ecv`, auxiliares, nivel nacional, corte `hogar`) y en la web (`datos/lineas_residual.json`). Cuantías en `inventario/cuantias_imv.csv`, comprobadas en los XML del BOE de 2015–2017, 2020–2022 y 2026; umbral de la tabla 9964 del INE (API JSON). Fuentes nuevas `boe_imv` e `ine_ecv_umbral`; compuertas `residual_*` y `web_residual` (`R/linea_residual.R`). En 2024, 604,22 € al mes con el IMV y 1.018,37 € con el umbral de la ECV, para una persona.
- «¿Te llega?»: la ficha dice a qué distancia de la línea queda lo que queda tras pagar la vivienda (con los otros gastos de vivienda, si están; la llave, «no se aplica»); en «Tu sueldo», selectores «Línea» (`linea=ecv`) y «Regla» (`regla=residual`, apagado por defecto): con «Lo que queda», el mapa, la leyenda, la ficha, el resultado y la imagen van en tres tramos (por debajo de la línea, hasta 1,25 veces y por encima). Supuestos `regla_llega`, `linea_residual`, `limites_residual` y `hogar_linea`. R y la página dan el mismo ingreso residual y el mismo tramo en la muestra de los supuestos (`pruebas/datos/residual_muestra.json`, `residual_muestra`); comprobación en el navegador `navegador_residual`.
- Nota metodológica (§7.4 y §8, en los dos idiomas): la línea, el punto de cruce con el 30 % (por debajo de 1.048 € al mes con el IMV de 2026 y de 1.455 € con el umbral de la ECV 2025, sin otros gastos) y sus límites.

### Añadido (13-nov-2026, tarea 64: «Reglas del juego»)

- «Reglas del juego» (`docs/especificacion_reglas_del_juego.md`): página `reglas.html`, con el subtítulo «Normativa vigente» (en inglés, *Rules of the game*), en el menú entre «Sobrecarga» y «Datos». Siete resúmenes de las normas estatales del alquiler y la compra de vivienda (la Ley por el derecho a la vivienda, zonas tensionadas, índice de precios de referencia, duración y prórrogas, actualización de la renta, fianza y garantías, gastos), en castellano e inglés, cada uno con su norma y artículo enlazados al BOE consolidado, su estado, la fecha del texto consultado y su relación con el atlas; lo autonómico, como enlaces a las declaraciones de zona tensionada del inventario. Textos en `inventario/reglas.csv`, normas citadas en `inventario/reglas_normas.csv` y cifras legales con su fragmento del BOE en `inventario/reglas_literales.csv`; exportación a `datos/reglas.json` (`R/reglas.R`).
- Fuente `boe_legislacion`: API de legislación consolidada del BOE (metadatos, índice y bloques, con caché; los metadatos se renuevan cada 7 días), en el calendario con revisión mensual. Compuertas `reglas_completo`, `reglas_vigencia` (normas derogadas, plazo de convalidación de los decretos-leyes, efectos futuros), `reglas_literal` (cada cifra legal de un resumen o de una casilla de la portada sigue en el texto vigente), `reglas_enlaces` y `web_reglas` (bloqueo), y `reglas_borrador` y `reglas_al_dia` (alerta). `fuentes_pendientes` avisa cuando el BOE actualiza una norma citada.
- Portada: las casillas «Ley de Vivienda», «Actualización de la renta», «Aval de tus padres» y «Comunidad y derramas» llevan a la página; «Fianza: un mes» y «Tope de alquileres» siguen en su destino, que enlaza la regla (nota metodológica, §7.1, y ficha del mapa de la variación del alquiler). La ficha del municipio del indicador 20 enlaza «Qué supone la declaración».
- Publicación: los resúmenes sin la revisión jurídica del autor (`revisado` = `borrador`) se ven en local, marcados, pero no se publican: `empaquetar_publicacion()` deja de ellos solo el título, «en revisión», y la comprobación `reglas_sin_borrador` para el paquete si llevara su texto. A 13-nov-2026, los siete en borrador.
- Normativa: el Real Decreto-ley 29/2026 lo convalidó el Congreso el 12-nov-2026 (`BOE-A-2026-23755`) y el 28/2026 se derogó ese día, antes de entrar en vigor (`BOE-A-2026-23754`). Los resúmenes recogen la LAU y la Ley 12/2023 en la redacción del 29/2026, en vigor desde el 8-oct-2026.

### Añadido (13-nov-2026, tarea 63: CIS por comunidad autónoma)

- **La vivienda como problema, por comunidad autónoma** (`R/fuente_cis_ccaa.R`; fuente `cis_ccaa`): porcentaje de entrevistados que cita la vivienda entre los tres principales problemas de España y entre los tres que más le afectan, por comunidad y año desde 2021, con los microdatos de los barómetros del CIS armonizados por *Barómetro a barómetro* (edición `v2026-10`, CC BY 4.0; descarga automática con su SHA-256 desde `inventario/cis_ccaa_ficheros.csv`). Peso del CIS (`peso`), todas las entrevistas del año juntas, intervalo de Wilson al 95 % con el efecto de diseño de Kish de cada base, nada con menos de 50 entrevistas, Ceuta y Melilla de dos en dos años (el año y el anterior), 2023 marcado por el cambio de ponderación de noviembre (R10) y el año en curso rotulado «hasta {mes}». Tabla propia `cis_vivienda_ccaa`, fuera de la tabla larga, y `datos/cis_vivienda_ccaa.json` y `.csv`. En 2025: España, 32,3 % (±0,6); de 24,2 % en Castilla y León a 41,0 % en Illes Balears.
- **Compuerta `cis_ccaa_*`**: cada mes de España calculado desde los microdatos reproduce la serie nacional publicada a un decimal (124 cifras, exactas; `cis_ccaa_espana`, bloqueo); las comunidades suman España (`cis_ccaa_suma`); entrevistas, códigos y ficheros (`cis_ccaa_muestra`, `cis_ccaa_codigos`, `cis_ccaa_fichero`); alertas de márgenes de más de ±5 puntos (Ceuta y Melilla) y de meses sin cifra nacional (junio y septiembre de 2023); ida y vuelta de la web (`web_cis_ccaa`).
- **Máquina del tiempo**: «Por comunidad autónoma», bajo el bloque nacional del CIS: año y pregunta, comunidades ordenadas por la cifra con el intervalo como barra y España de referencia, notas y descarga del CSV, en castellano e inglés. **Mapa**: la ficha de comunidad da la cifra más reciente con su margen y enlaza a la Máquina del tiempo.
- Nota metodológica, §7.10 (castellano e inglés): cálculo, márgenes, resultado y compuerta por comunidad; `docs/actualizacion.md`, cómo renovar la edición.

### Corregido (13-nov-2026)

- **Triángulo de «Cómo se mide»** (`web/estilo/sitio.css`): las dos reglas del marcador de la nota de las historias llevaban un carácter de control (U+0015) seguido de «B8» y «BE» en lugar de los escapes `\25B8` y `\25BE`, y la página enseñaba «B8 Cómo se mide». El sitio publicado lo arrastra hasta la próxima publicación. Prueba nueva en `pruebas/web/robustez.test.mjs`: ningún HTML, CSS, JS ni diccionario de la web lleva caracteres de control.
- **Cita de la página «Datos»** (`web/herramientas/pagina_datos.mjs`): la que sale de `CITATION.cff` toma el formato de la atribución, con la versión: «Astiaso Llamazares, G. (2026). *De renta en renta: …* (versión 1.1.0) [software y datos]. <https://gastiaso.github.io/de-renta-en-renta/>. CC BY-SA 4.0.» (en inglés, «[software and data]»), con su prueba en `pruebas/web/pagina_datos.test.mjs`.

### Cambiado (13-nov-2026, README y cita: decisiones del autor)

- **README nuevo, como reglamento de juego de mesa y manual de uso** (`README.md`): objeto del juego, contenido de la caja, las fichas, partida rápida, cómo se juega (portada y guía de casillas, mapa, «Tu sueldo», ficha, comparador, historias, máquina del tiempo, sobrecarga, buscar, compartir y descargar, móvil; en bloques desplegables), reglas de la casa, lo que el tablero no ve, casillas en obras, datos, cómo está hecho y cómo reproducirlo, fuentes, cita y licencias. Describe la v1.1.0. Versión inglesa completa en `README.en.md` (nuevo).
- **Capturas** (`docs/capturas/` y `docs/capturas/en/`, nuevas): diez por idioma, de la web con los datos del release `v1.1.0`, en PNG de 256 colores. Hay que rehacerlas cuando cambie la interfaz.
- **Fórmula de atribución, al formato de los otros proyectos del autor**: «Astiaso Llamazares, G. (2026). *De renta en renta: atlas de vivienda y salarios por sección censal* [software y datos]. https://gastiaso.github.io/de-renta-en-renta/. CC BY-SA 4.0. Origen de los datos: [fuente original].», con la fecha de los datos y la de consulta, en lugar de «De renta en renta (Guillermo Astiaso Llamazares), a partir de [fuente original]». En `LICENCIA_DATOS.md` (también la de Registradores, con ODbL 1.0), la nota metodológica (§2.3), «Método en dos páginas», la página «Datos» y sus versiones inglesas, y el README. La prueba que comprueba que la página «Datos» y `LICENCIA_DATOS.md` dan la misma atribución busca la línea nueva (`pruebas/testthat/test-pagina-datos.R`).

### Decidido (13-nov-2026, borradores de la v1.2: decisiones del autor)

- **Línea de ingreso residual** (`docs/especificacion_ingreso_residual.md`): las siete preguntas, con la opción recomendada (IMV y umbral de pobreza de la ECV con selector, el IMV por defecto; en «Tu sueldo», la ficha y «¿te llega?»; PNC rotulada de 2015 a 2019; tres tramos; hogares con menores, fuera).
- **«Reglas del juego»** (`docs/especificacion_reglas_del_juego.md`): formato, alcance, decretos-leyes, casillas y compuerta, como se recomendaron; la revisión jurídica la hace el autor; subtítulo «Normativa vigente».
- **CIS por comunidad** (`docs/especificacion_cis_comunidad.md`), revisado: la fuente pasa a ser los microdatos armonizados de *Barómetro a barómetro* (CC BY 4.0, sin formulario, desde 2021), con el peso del CIS; reproducen la media anual de la serie nacional publicada (1,6 % en 2021; 32,3 % en 2025). Las ocho preguntas nuevas, con la opción recomendada: `peso` y no `peso_ccaa`, tabla anual desde 2021 con 2023 marcado por la ruptura R10, Ceuta y Melilla de dos en dos años, problema de España y personal, tabla propia en la «Máquina del tiempo» y en la ficha de comunidad, y el Barómetro de Vivienda 2026 cuando tenga microdatos.

### Añadido (13-nov-2026, enlaces del bloque del CIS)

- En la «Máquina del tiempo», el bloque «La vivienda como problema (CIS)» enlaza a la historia «Cómo la vivienda se convirtió en el primer problema de España» (<https://gastiaso.github.io/historias/vivienda/>) y a *Barómetro a barómetro* (<https://gastiaso.github.io/barometros/#vivienda>), con los textos en castellano e inglés y su prueba en `pruebas/web/historico.test.mjs`.

### Añadido (12-nov-2026, borradores para la v1.2: por decidir)

- **Tres especificaciones-borrador** para lo que el backlog reserva «para la v1.2», con fuentes, método y alternativas, encaje en la tabla larga, la web y las compuertas, esfuerzo y preguntas: `docs/especificacion_ingreso_residual.md` (línea de ingreso residual frente a la renta garantizada del IMV o el umbral de pobreza de la ECV, en «Tu sueldo» y como regla de «¿te llega?»), `docs/especificacion_reglas_del_juego.md` (pestaña con resúmenes de las normas del alquiler, enlazados al BOE consolidado; muestra de la ficha de zonas tensionadas, por revisar) y `docs/especificacion_cis_comunidad.md` (la vivienda como problema por comunidad, con los microdatos de los barómetros: media anual desde 2023 y márgenes; la descarga pide un formulario). Sin cambios en el pipeline ni en la web.

### Cambiado (12-nov-2026, historia «anios» a 2025)

- Historia «Tres años de renta en 1987, más de ocho hoy»: los pasos del mapa pasan a 2025, con los datos de 2025 de la Agencia Tributaria. Madrid, 12,1 años de sueldo; Barcelona, 11,5; Illes Balears, 11,4. Los municipios del panel que llegan a diez años pasan de 4 en 2015 a 28 en 2025 (30 con todos los que tienen dato). El percentil 10 se queda en 3,4 años, como en 2015, y el paso 7 lo dice («lo barato sigue igual»). La nota del paso 6 avisa de que Villarrobledo empata a un decimal con Puertollano (cifra nueva en la compuerta). Ids de las cifras renombrados de `_2024` a `_2025`. `web/datos/historias.json` va en el paquete del release: el sitio sigue con la historia en 2024 hasta el próximo.

### Cambiado (12-nov-2026, carga inicial del mapa: tarea 62)

- **El mapa abre con menos datos.** Sin vista en la dirección, `mapa.html` ya no pide el índice de las secciones ni sus valores: llegan al acercar el mapa hasta el zoom 7 (`secciones_desde_zoom` del manifiesto, el primero en que el PMTiles trae secciones), con una sección elegida, en «¿te llega?» o al buscar un código de sección. La banda de la llave en la regla de la leyenda sale de los cuartiles de la renta por hogar en las secciones, que el manifiesto trae por año (`cuartiles_sc`, con su compuerta en `web_valores`). Abrir el mapa pasa de 76 peticiones y 1,27 MB comprimidos a 69 y 0,89 MB.
- **El primer clic en una sección baja un fichero pequeño.** Los contratos y el margen de la mediana (vivienda colectiva) van dentro de las fichas por municipio, y la evolución ya no pide un fichero nacional por año. Los 47 municipios de más de 100 secciones llevan la ficha partida por distrito (`fichas/<municipio>/<distrito>.json`, `fichas_partidas` en el manifiesto). En Madrid, el primer clic pasa de 20 peticiones y 1,28 MB comprimidos a 2 y 0,04 MB.
- **`modulepreload`** de los 29 módulos del mapa en `mapa.html`, con una prueba que lo compara con las importaciones (`pruebas/web/carga.test.mjs`). Prueba en el navegador nueva, `navegador_carga`.
- Compatibilidad: el código nuevo funciona con los datos de la v1.1.0 como antes (sin las claves nuevas, lo pide todo desde el principio). Al revés no: el código de la v1.1.0 no encuentra las fichas de los municipios partidos, así que el próximo release de datos debe salir con este código o posterior.

### Añadido (12-nov-2026, tarea 58: preparación de la prueba en limpio)

- **Guía para reproducir el atlas desde cero** (`docs/reproducir.md`): requisitos (R 4.6.1 con `renv`, GDAL ≥ 3.8 con PMTiles, Node, unos 12 GB de disco y 16 GB de memoria), descargas manuales y automáticas con sus tamaños (9,6 GB desde cero; 5,7 GB con `PROVINCIA=28`), pasos en PowerShell y R, una pasada corta con `PROVINCIA=28` antes de la completa (unas 3 h 30 min), y cómo comprobar el resultado: compuertas y avisos, `tar_outdated()`, `testthat`, pruebas de la web, `git status` sin cambios y la tabla larga igual a la del release `v1.1.0` salvo `version`. La prueba no se ha hecho todavía.
- **Qué falta en `datos/brutos/` antes de `tar_make()`**: `brutos_comprobar()` y `brutos_informe()` (`R/brutos_comprobar.R`, con su prueba), desde `inventario/descargas_manuales.csv` (nuevo: SERPAVI, Registradores, unidades del IGN, Idealista y los dos ficheros que vinieron de fuera del pipeline, la ECV y el seccionado de 2025) y la columna `ficheros` del calendario de fuentes. No descarga nada. Contra la carpeta del autor, completa: 33 de 33 entradas, 9.562 MB.

## [1.1.0] · 12-nov-2026

Lo hecho desde la v1.0.0 (decisión del autor, 12-nov-2026). Novedades principales:
- la revisión con seis lecturas y una auditoría técnica: fallos de la web corregidos e historias reescritas en lenguaje llano;
- la portada en una columna y el tablero nuevo, con una sola esquina en rojo;
- dos historias más: el salario mínimo y en cuántas secciones cabe, y lo que costó a tus padres y lo que te costará a ti;
- el buscador por código postal;
- «Tu sueldo» dice qué mide y cuánto, con el selector «Añadir otros gastos de vivienda» (ECV), también en el comparador;
- euros de 2025 en la Máquina del tiempo y en la evolución de la ficha (IPC del INE);
- los datos de 2025 de la AEAT y del INSS: los indicadores 7 y 16 llegan a 2025.

La oferta de Idealista sigue «próximamente», con la capa apagada. Lo que el backlog reservaba «para la v1.1» (venta y otros portales, microdatos del CIS, línea de ingreso residual) pasa a la versión siguiente. Release `v1.1.0` (datos y código del commit `8f356db`, sin cambios sin commit). Contra el sitio publicado, la prueba en el navegador (`comprobar_web_navegador()`, 300 secciones) da 0 en sus 56 comprobaciones de 18 tipos y el PMTiles se sirve por rangos.

### Actualizado (12-nov-2026, datos de 2025 de la AEAT y del INSS: decisión del autor)

- **Edición de 2025 de «Mercado de trabajo y pensiones en las fuentes tributarias»** (AEAT; 308 páginas, 11 MB) y **los doce Excel de 2025 de las pensiones del INSS** (2,4 MB), descargados el 12-nov-2026 (`ANIOS_SALARIOS`, `ANIOS_SME`, `ANIOS_MOCHILA`, `ANIOS_PERCENTIL` y `ANIOS_TRANSISTOR` hasta 2025; `inventario/calendario_fuentes.csv`, `inventario/fuentes.csv`). Todas las compuertas de bloqueo pasan con el año nuevo.
- **Indicador 7** (salario medio de la AEAT), de 2011 a 2025: en España, 25.830 € por asalariado en 2025 (24.962 € en 2024) y 22.468 € de 26 a 35 años (21.506 €); 2.160 filas en la tabla larga.
- **Indicador 16** (años de salario para comprar), de 2015 a 2025: su mapa abre ahora en 2025. En España, 6,6 años (6,1 en 2024); 30 municipios llegan a los diez años (19 en 2024). Las historias siguen en 2024, el año que fija cada paso.
- **Indicador 17** (cuota hipotecaria sobre la renta del hogar): sigue de 2015 a 2024. `armonizar_derivados_compraventa()` lo deja en los años con renta del ADRH: sin ese filtro, 2025 habría entrado entero `ausente` y su mapa habría abierto vacío (`R/derivados_compraventa.R`, con su prueba).
- **Fichas**: la mochila (joven de 26 a 35 años) y el transistor (pensionista) tienen ingreso de 2025 (1.381 y 1.631 € netos al mes de media, frente a 1.330 y 1.574 en 2024), y el percentil salarial, curvas de 2025. La web no cambia: usa el ingreso del mismo año que el alquiler, que llega a 2024 (regla 4).
- **Control de la mochila con la ECV**, hasta 2024 (`ANIOS_MOCHILA_ECV`, nueva): los ingresos de 2025 salen en la ola de 2026, que el INE publica en febrero de 2027. `ANIO_AEAT`, que nadie usaba, sale de `_targets.R`.
- **Por decidir**: si la historia de los años de sueldo pasa a contar 2025; hasta entonces cita 2024 y sus pasos fijan el mapa en 2024. Cómo renovar estas dos fuentes, en `docs/actualizacion.md`.

### Cambiado (12-nov-2026, «Tu sueldo», fichas y portada: decisiones del autor tras la revisión con seis lecturas)

- **El resultado de «¿te llega?» dice qué y cuánto** (`web/mapa.html`, `web/js/panel_sueldo.js`, `web/js/principal.js`, `web/estilo/sitio.css`, `web/i18n/`): de «Te cabe en el X % de las secciones» a «El alquiler de 50 m² no pasa del 30 % de tus ingresos en el X % de las secciones con dato (N de M)»; la segunda cifra, «Con el piso mediano que se alquila en cada sección en lugar de 50 m², en el…». En la misma caja, un aviso fijo: «Es el alquiler de quien ya tiene contrato; quien busca piso hoy suele pagar más». Los campos pasan a «Ingresos netos al mes» y «Segundo ingreso (opcional)», para que valga una pensión.
- **El umbral se presenta como convención** (`inventario/supuestos.csv`, `inventario/indicadores.csv` y lo que generan): el selector se rotula «Umbral (solo alquiler)», y `umbral_sueldo` y la lectura del indicador 21 dejan de decir que el 30 % «se inspira en» la Ley 12/2023: es una convención y solo cuenta el alquiler; la ley y Eurostat cuentan además los suministros y usan la renta del hogar.
- **Fichas** (`web/js/sueldo.js`, `web/i18n/`, `docs/especificacion_portada.md`): «Hogar del barrio» pasa a ser la última de las fichas de perfil, en la portada y en «Tu sueldo», y su línea dice que divide el alquiler entre la renta media de todos los hogares, propietarios incluidos; la de «Joven de 26 a 35» dice que cuenta lo cobrado en el año, también por quien no trabajó los doce meses.
- **Centro del tablero** (`web/index.html`, `web/js/portada.js`, `web/estilo/portada.css`): bajo la pregunta, en lugar del lema, la cifra de la carta del salario mínimo con el alquiler real de cada sección («Con el salario mínimo, el alquiler pasa del 30 % del sueldo en 9 de cada 10 secciones (2024)»; sale de `portada.json` y se actualiza sola). Al escribir unos ingresos, la portada hace la cuenta debajo del campo: con 1.500 €, el 26,1 % de las secciones con dato (6.809 de 26.137), la misma cifra que da el mapa con «Tu ficha» y el alquiler mensual mediano; los valores de las secciones solo se piden al escribir.
- **«Puesto X de N» de Sobrecarga, con su aviso** (`web/js/sobrecarga.js`, `web/estilo/sobrecarga.css`): debajo, en letra de nota, que el orden es orientativo (las cifras van sin márgenes de error) y con qué encuesta se ordena cada lista.

### Añadido (12-nov-2026: decisiones del autor)

- **«Añadir otros gastos de vivienda» en «Tu sueldo»** (`R/fuente_ine_ecv_gastos.R`, `_targets.R`, `web/js/{sueldo,formulas,panel_sueldo,estado,leyenda,exportar,datos,principal}.js`; `web/datos/otros_gastos.json`): selector apagado por defecto que suma al alquiler de cada sección lo que pagan de más al mes los hogares que alquilan (suministros, comunidad, seguros y demás gastos de la vivienda que no son el alquiler), como en la definición de gastos de vivienda de Eurostat. La cifra sale de los microdatos de la ECV: mediana ponderada de HH070 − HH060 de los hogares que alquilan a precio de mercado (olas de 2016 a 2025). La cifra de una comunidad, la escala más fina que da la encuesta, es la mediana de España de la ola por el factor de la comunidad, que sale de las diez olas juntas: la mediana de cada comunidad y ola saltaba hasta 46,8 € de una ola a la siguiente, y con el factor el mayor salto queda en 21,1 €. Con menos de 50 observaciones tomaría la cifra de España (no hay ninguna). En la ECV 2024, 145,3 € al mes en España (3.720 hogares), de 113,8 € en Canarias a 161,3 € en La Rioja; con el salario mínimo y 50 m², las secciones donde no se pasa del 30 % bajan del 51,6 al 13,4 % (3.508 de 26.137). Vale para «¿te llega?» y para el sueldo necesario; entra en la dirección (`gastos=1`), la leyenda, la ficha, el CSV (columna `otros_gastos`) y la imagen, y el umbral pasa a rotularse «Umbral (alquiler y otros gastos)»; en la ficha, las frases pasan a «… del ingreso se va en alquiler y otros gastos de vivienda» y «Quedan … al mes después del alquiler y los otros gastos». Las historias no lo usan; en el comparador, cada columna suma los de su comunidad y la fila del sueldo necesario da las dos cifras. La descarga `csv_ecv_gastos` queda apuntada en `inventario/calendario_fuentes.csv`. Compuertas `otros_gastos_*` (alertas: no hay cifra publicada que reproducir) y `web_otros_gastos` (bloqueo). Decisiones del autor (nota metodológica, §8): mediana y no media, solo inquilinos de mercado, factor de comunidad con las olas juntas, mínimo de 50 observaciones y año de la encuesta como año del alquiler; se suman dos medianas, y se dice.
- **«Ley de Vivienda», sin enlace** (`inventario/casillas_portada.csv`, `docs/especificacion_portada.md`): la esquina deja de llevar al mapa de zonas tensionadas y sale «próximamente» hasta que exista la pestaña «Reglas del juego», con resúmenes de las leyes vigentes (`docs/backlog.md`, «Para la v1.2»). Quedan 17 casillas activas de 24. Los tramos del mapa del sueldo necesario no cambian al encender el selector.
- **Euros del año base o de cada año** (`R/fuente_ine_ipc.R`, `_targets.R`, `web/js/{evolucion,historico,historico_datos,ficha,principal}.js`, `web/historico.html`): selector «Euros de 2025 · Euros de cada año» en la Máquina del tiempo (valor tasado y sueldo medio; abre en euros de 2025) y en la evolución de la ficha del mapa (series en euros; abre en euros de cada año). Índice: medias anuales del IPC general del INE en base 2025 (tabla 76144); el año base es el último con media anual publicada. El INE no enlaza ese índice antes de 2002, así que en euros del año base las series empiezan en 2002 y la nota del gráfico lo dice; el año en curso, sin media anual, tampoco entra. El mapa, las leyendas, las cartas, las historias, las descargas y la tabla larga siguen en euros de cada año (`docs/guia_de_trabajo.md`, regla 10). Compuertas `ipc_deflactor_anios`, `ipc_deflactor_base`, `ipc_referencia_2008`, `ipc_referencia_2009` y `web_ipc_control`; la página deflacta igual que R (`datos/ipc_control.json`, `pruebas/web/historico.test.mjs`). Se bajó además, una vez, la tabla 24077 del INE (serie desde 1961): en base 2025 va vacía hasta 2001 y no entra en el pipeline (`inventario/fuentes.csv`).

### Cambiado (12-nov-2026, portada y tablero: decisiones del autor)

- **Portada en una sola columna, centrada** (`web/index.html`, `web/estilo/portada.css`, `web/js/portada.js`): daba demasiada información de golpe. El tablero conserva su ancho máximo (720 px) y debajo van «¿Para quién?» con las cinco fichas en una fila (la línea de método, al pasar el ratón o enfocar, y siempre para los lectores de pantalla), un bloque nuevo «Historias» con el título y la entradilla de cada historia de `datos/historias.json`, y las «Cartas del atlas» en dos columnas. En pantallas estrechas, una lista. Del centro del tablero salen la línea de las familias (`sitio.familias`) y sus dos lecturas, que ninguna de las seis lecturas entendió.
- **Tablero nuevo** (`inventario/casillas_portada.csv`, `R/web_portada.R`, `docs/especificacion_portada.md`): la esquina de inicio pasa a ser «Cobra la nómina» (lleva a «Tu sueldo») y es la única en rojo; las otras tres son casillas especiales, en beige y sin banda de familia: «Ley de Vivienda» (de momento, el mapa de zonas tensionadas; será una sección «Normas del juego»), «Vuelve a casa de tus padres» y «Parque público» (vivienda protegida, próximamente; absorbe «Sorteo de vivienda protegida»). Las esquinas siguen *The Landlord's Game* (el salario, el parque público), no Monopoly. Entran «Tope de alquileres» (mapa de la variación anual del alquiler) y, como casilla normal, «Firma el contrato» y «Renueva el contrato»; «Cobra el salario mínimo» y «Cobra la pensión» pasan a «Sube el salario mínimo» y «Suben las pensiones»; se activan «Ahorra la entrada» (mapa de años de salario) e «Hipoteca variable» (mapa de la cuota hipotecaria); salen «Sobrecarga en Europa» y «Tasación». Quedan 18 casillas activas de 24 (antes, 16). Las esquinas llevan la familia `especial` en el CSV y la compuerta comprueba que son las cuatro esquinas y solo ellas; token nuevo `beige` (`diseno/tokens.json`; 10,43:1 con la tinta).
- **El indicador 17 deja de llamarse como la serie del Banco de España** (`inventario/indicadores.csv` y lo que genera: `web/i18n/`, diccionarios de datos; `docs/metodologia.md`, `docs/methodology.md`): pasa de «Esfuerzo hipotecario teórico» a «Cuota hipotecaria sobre la renta del hogar», con la unidad «% de la renta del hogar». Las dos cifras hacen la misma cuenta con piezas distintas (aquí, 80 m² y la renta media de todos los hogares; allí, la vivienda tipo del Banco de España y la renta del hogar mediano) y esta da en torno a la mitad (España, 2024: 18,1 % frente a 34,6 %): la lectura del indicador y el bloque del esfuerzo de la Máquina del tiempo lo dicen. El identificador `esfuerzo_hipotecario` no cambia.

### Añadido (12-nov-2026)

- **Dos historias nuevas** (`inventario/historias.csv`, `inventario/historias_cifras.csv`, `R/web_historias.R`): «El salario mínimo abrió medio mapa del alquiler y se paró en 2020» (`minimo`, ocho pasos: 50 m² pasan del 30 % del salario mínimo en el 69,2 % de las secciones en 2015, el 46,2 % en 2020 y el 48,4 % en 2024; con el alquiler real de cada sección, en el 89,9 %) y «Para la entrada, tus padres necesitaron siete meses de ingresos; tú, veinte» (`padres`, siete pasos: comprar en 1987, 1990, 1997, 2007 y hoy, con el tipo de interés, la cuota y la entrada, y la cuota hipotecaria por provincia). Las cifras del salario mínimo salen de la misma función que la carta de la portada.
- **Un paso de una historia puede fijar una ficha de perfil** (`web/js/historias.js`, compuerta `historias_estado`): `llave`, `mochila`, `tartera` o `transistor`, para pintar «¿te llega?»; nunca «Tu ficha». Los enlaces de los pasos admiten consulta. Consultas nuevas de cifras: `secciones_cuota_mayor`, `perfil_ingreso`, `portada_smi` y `derivada_por`.
- **Buscador por código postal** (`web/js/buscador.js`, `web/js/datos.js`, `R/web_exportar.R`; `web/datos/cp.json`, compuerta `web_cp`): cinco cifras dan el municipio o los municipios de ese código postal («28013 · Madrid»), con la tabla del pipeline (11.046 códigos postales), que solo se pide cuando alguien escribe cifras. Ya no se busca un municipio por su código INE; una sección, desde seis cifras.
- **Arrastre con dos dedos en pantallas estrechas** (`web/js/mapa.js`, constante `GESTOS_COOPERATIVOS_MOVIL`): por debajo de 760 px el mapa deja de quedarse con el arrastre de un dedo, que desplaza la página. Por probar en un teléfono.
- **Aviso en el flujo de Pages** (`.github/workflows/pages.yml`) si el paquete de datos no trae `datos/historias.json`. Sin probar hasta el siguiente push.
- **Tarea 62 del backlog**: la carga inicial del mapa.

### Cambiado (11-nov-2026, historias: decisión del autor tras la revisión con seis lecturas)

- **Las dos primeras historias, reescritas** (`inventario/historias.csv`, `inventario/historias_cifras.csv`). Seis lecturas de la v1.0.0 (periodismo de datos, investigación en vivienda, dos personas sin formación técnica, un estudiante y una auditoría técnica) coincidieron en que la primera hablaba de la leyenda del mapa y no de la vivienda, y en que las dos llevaban los matices de método dentro del texto. Ahora van en lenguaje llano, con siete pasos cada una (antes, cuatro), una idea y un lugar con nombre por paso, los matices en la nota «Cómo se mide» y un cierre con qué hacer después. Los identificadores no cambian (`centro` y `anios`: están en el menú y en enlaces ya publicados).
  - «Lo que en 2015 era un alquiler caro en Madrid hoy es casi toda la ciudad» (antes, «El centro no cabe en la escala»): Madrid de 2015 a 2024 por sección y por distrito, la subida al lado de la del IPC, Barcelona, el sueldo que pide ese alquiler frente al salario mínimo, y lo que el dato no ve (es el alquiler de quien ya tiene contrato; los contratos nuevos suben más deprisa).
  - «Tres años de renta en 1987, más de ocho hoy» (antes, «Años de renta»): las dos series del Banco de España, años de renta y esfuerzo teórico, y el indicador 16 con otro nombre («años de sueldo») para que no parezca que se desdice; Ciudad Real y Balears con su cifra de 2015, Madrid y Barcelona por encima de diez años, y Puertollano. Los recuentos y los listones de municipios se hacen con los mismos 267 municipios en 2015 y en 2024 (antes se comparaban conjuntos distintos: 18 frente a 4; en panel constante son 17, y 19 con todos los de 2024, que va en la nota). Sale la frase «la media apenas se mueve».
- **Excepción de registro para las historias** (`docs/guia_de_trabajo.md`): lenguaje llano y narrativo; siguen sin valoraciones ni recomendaciones y con cada cifra calculada por el pipeline. El IPC acompaña a las subidas y no deflacta ninguna cifra.
- **Consultas nuevas y la nota en la compuerta** (`R/web_historias.R`, `_targets.R`, `inventario/referencias_validacion.csv`, `pruebas/testthat/test-historias.R`): territorios por prefijo (los distritos de un municipio), panel constante (`panel_n`, `panel_cuenta_desde`, `panel_cuantil`), `ipc_variacion`, `derivada_variacion` y `derivada_diferencia`; columnas opcionales `nota_es` y `nota_en`, cuyas marcas se validan como las del texto. 71 cifras (antes, 42). Nota metodológica al día en los dos idiomas (`docs/metodologia.md`, `docs/methodology.md`).

### Cambiado (11-nov-2026, portada: decisión del autor)

- **Las cuatro esquinas del tablero, en rojo** (`web/estilo/portada.css`): fondo rojo y texto en blanco (5,95:1), como la esquina de inicio de la maqueta original. Solo con el tablero montado (desde 700 px; por debajo, las casillas son una lista). La banda de la familia de cada esquina se conserva. Sustituido el 12-nov-2026: solo la esquina de inicio va en rojo (arriba).

### Corregido (11-nov-2026, web: fallos de la auditoría técnica de la revisión con seis lecturas)

- **«Tu sueldo» del mapa leía «1.500» como 1,5 €** (`web/js/panel_sueldo.js`, `web/js/sueldo.js`, `web/js/portada.js`, `web/mapa.html`): el campo solo cambiaba la coma por punto. Ahora usa el lector de la portada, `leerSueldo()`, que pasa a `sueldo.js` (uno solo para las dos páginas): un punto seguido de tres cifras es de millar. Lo escrito que no se entiende («mil», «1500 al mes») ya no se calla: el campo queda marcado (`aria-invalid`) y sale un aviso. Los rótulos de superficie y umbral van con el formato del idioma.
- **Cargas cruzadas del mapa** (`web/js/principal.js`): `cargarColumnas()` escribía los datos sin mirar si el cálculo seguía siendo el último, de modo que dos cambios de año seguidos podían dejar pintado el primero bajo la barra, la leyenda y la dirección del segundo. Ahora pide todo y solo lo vuelca, de una vez, si su turno sigue vigente; una serie no queda apuntada como cargada hasta que el mapa la tiene.
- **Fallos de carga sin mensaje** (`web/js/principal.js`, `web/mapa.html`, `web/estilo/sitio.css`): si un fichero de datos no llegaba, la barra quedaba en la vista nueva y el mapa en la vieja, sin decir nada. Ahora sale un aviso sobre el mapa con «Reintentar» (sobre el mapa y no en la ficha, que en una pantalla estrecha queda debajo); también los errores de arranque. Si no llega el diccionario del idioma se prueba con el otro y, si tampoco, se dice en las dos lenguas en vez de dejar «Cargando el mapa…». Un sueldo escrito antes de que el mapa esté listo ya no lanza un error: lo recoge el primer repintado. Dos pulsaciones seguidas de ES y EN ya no dejan los textos en un idioma y la dirección en otro.
- **Datos de ejemplo en el sitio publicado** (`web/js/datos.js`): cualquier respuesta fallida del manifiesto (también un 503) hacía cargar la muestra de `datos/ejemplo/`, que se publica con la web: el sitio habría enseñado valores inventados. La muestra queda como reserva solo en local y solo si el manifiesto no existe (404).
- **Historia que no abre** (`web/js/principal.js`): con `?historia=…` y sin el fichero o sin esa historia, la página abría el mapa sin más; ahora lo dice en un aviso.
- **Historias en pantallas estrechas** (`web/estilo/sitio.css`, `web/js/movil.js`, `web/js/leyenda.js`, `web/js/principal.js`, `web/js/panel_historia.js`): el paso quedaba dos pantallas por debajo del mapa y «Siguiente» cambiaba un mapa que no se veía. Con un recorrido abierto (`body.con-historia`), el mapa, más bajo, se queda fijo arriba y el paso va justo debajo, con los botones siempre a la vista, la leyenda plegada y el selector de historia al final de la tarjeta; al cambiar de paso la página se coloca con el mapa arriba. Medido a 375 × 812 px: mapa, texto y «Siguiente» caben a la vez.
- **Menú en inglés** (`web/js/principal.js`, `web/js/sobrecarga.js`, `web/js/historico.js`): el enlace a la propia página no llevaba el idioma y recargaba en castellano.
- **Buscar una sección con «reducir movimiento»** (`web/js/principal.js`): el encuadre de la sección se registraba después de mover el mapa y, sin animación, llegaba tarde; ahora, antes.
- **Dirección con una vista imposible** (`web/js/estado.js`): `?vista=5/95/0` hacía fallar el mapa; la vista se valida dentro de lo que admite (latitud, longitud y zoom).
- **Accesibilidad** (`web/js/mapa.js`, `web/js/buscador.js`, `web/js/panel_historia.js`, `web/mapa.html`, `web/estilo/sitio.css`): con el foco en el mapa, Intro elige el territorio del centro, que una cruz marca (antes solo se podía con clic; vale también para elegir la sección con que comparar); el lienzo del mapa tiene nombre en el idioma, con sus teclas; la ficha deja de ser región viva entera (se releía varias veces) y se anuncia solo qué territorio es y su cifra; el buscador dice cuándo no hay resultados y por qué se puede buscar, y su lista tiene nombre; el anillo de foco ya no lo recortan el botón de idioma ni el marco del mapa; en el panel de la historia, las flechas no dejan el foco en un botón desactivado.
- **Fecha de los barómetros del CIS** (`web/js/historico.js`): en largo y en el idioma, no en formato ISO.

### Añadido (11-nov-2026, web)

- **Tarjeta para compartir, dirección canónica e icono** (`web/index.html`, `web/mapa.html`, `web/sobrecarga.html`, `web/historico.html`, `web/herramientas/plantilla_documento.html`; `web/estilo/tarjeta.png` y `web/herramientas/tarjeta.html`, nuevos): etiquetas Open Graph y de Twitter, `canonical` y `hreflang` con direcciones absolutas, y `estilo/fichas/llave.svg` de icono. Al pegar un enlace del sitio sale la tarjeta, no un título suelto. La imagen sale de una página del repositorio (cómo regenerarla: `web/LEEME.md`).
- **Página de «no existe»** (`web/404.html`, nueva), con salida a la portada y al mapa.
- **Nota «Cómo se mide» en los pasos de las historias** (`web/js/historias.js`, `web/js/panel_historia.js`, `web/mapa.html`): campo opcional `nota` de cada paso, en un desplegable fuera de la región viva. Cada paso repone además la superficie y el umbral por defecto.
- **Pruebas** (`pruebas/web/robustez.test.mjs`, nueva; `pruebas/web/historias.test.mjs`).

### Corregido (11-nov-2026, web)

- **Menú del mapa** (`web/js/principal.js`, `web/estilo/sitio.css`): «Tu sueldo» e «Historias» no quedaban marcadas al pulsarlas, porque las dos abren `mapa.html` y la marca iba fija en «Mapa». Ahora se marca «Historias» mientras hay un recorrido abierto, «Tu sueldo» con su ancla en la dirección (`aria-current="location"`) y, si no, «Mapa»; al salir de la historia, la marca vuelve a «Mapa».

## [1.0.0] · 11-nov-2026

Primera versión estable (decisión del autor, 11-nov-2026): lo hecho desde la v0.4.0, es decir, las tareas 37 y 40 a 57, la 59 y la 49 del backlog. Novedades principales:
- la familia «quedarse» completa, con el sueldo necesario con dos cifras y las fichas comparables;
- el indicador 11, desde Registradores, por provincia;
- siete tramos con tres juegos de cortes y la escala relativa al municipio;
- el módulo de supuestos y la superficie típica;
- el mapa en el móvil y la transparencia («Avisar de un error», fe de erratas y «Método en dos páginas»);
- la tabla de paso desde el seccionado de 2011;
- la rederivación a mano de 21 cifras;
- las dos primeras historias, como recorridos guiados dentro del mapa.

La oferta de Idealista sigue «próximamente», con la capa apagada, hasta su autorización (backlog, decisiones 17 a 19). La historia de la brecha entre entrar y quedarse y las tareas 38 y 39 esperan a esa autorización. Por decisión del autor, la v1.0 sale antes que la prueba en limpio (tarea 58, aplazada) y la lectura externa (tarea 60): las dos quedan como revisión posterior, y lo que encuentren irá a la fe de erratas o a una v1.0.x. Release `v1.0.0` (datos y código del commit `df67c1b`, sin cambios sin commit). Contra el sitio publicado, la prueba en el navegador (`comprobar_web_navegador()`, 300 secciones) da 0 en sus 56 comprobaciones de 18 tipos, historias incluidas, y el PMTiles se sirve por rangos.

### Añadido (11-nov-2026, tarea 49: primeras historias; decisiones del autor)

- **Historias como recorridos guiados dentro del mapa** (`R/web_historias.R`, nuevo; `inventario/historias.csv` e `inventario/historias_cifras.csv`, nuevos; objetivos `historias_inventario`, `historias_cifras`, `validacion_historias` y `fichero_historias_web`, en `bloque_historias`): «El centro no cabe en la escala» (alquiler mensual por sección de Madrid y Barcelona, con la escala de España y con la del municipio; cuatro pasos) y «Años de renta» (Banco de España desde 1987 y el indicador 16 por provincia y municipio; cuatro pasos). Las cifras de los textos son marcas `{id}` que el pipeline rellena (42 cifras, de la tabla larga, el histórico y los cortes de la web) y escribe en `web/datos/historias.json`, en castellano y en inglés.
- **Compuerta de las historias** (bloqueo; cuatro filas en `referencias_validacion.csv`): `historias_cifras` (cada cifra calculada, redondeada, es la redactada: si los datos se mueven, el pipeline para y el texto se revisa a mano), `historias_textos`, `historias_estado` (mapa, año, vista, territorio, escala y enlaces que la web puede abrir) e `historias_privado` (nada de la oferta privada ni de «entrar»). Pruebas: `pruebas/testthat/test-historias.R`.
- **Recorrido en la web** (`web/js/historias.js` y `web/js/panel_historia.js`, nuevos; `web/mapa.html`, `web/js/principal.js`, `web/js/estado.js`, `web/js/redireccion.js`, `web/estilo/sitio.css`, `web/i18n/`): `?historia=…&paso=…` abre en `mapa.html` un panel junto al mapa (bajo él en pantallas estrechas) con la historia, «Paso n de N», el texto, la fuente, el enlace, un selector de historia y Anterior, Siguiente y Salir (también con las flechas); cada paso pone mapa, año, vista, territorio y escala, quita lo que no trae, la sección, la comparación, la ficha de perfil y la tipología (modo «necesario» aunque haya un sueldo escrito), y Salir quita las dos claves sin mover la vista. Sin `datos/historias.json` o sin la historia, la página sigue sin panel. Entrada «Historias» en el menú de todas las páginas, también la plantilla de «Método» y «Datos» (`mapa.html?historia=centro`). Pruebas: `node --test pruebas/web/historias.test.mjs` (muestra inventada en `pruebas/datos/historias_muestra.json`) y `navegador_historias` en `R/web_navegador.R`.
- **Aplazado:** la historia de la brecha entre entrar y quedarse, hasta la autorización de Idealista (decisión del autor).

### Añadido (11-nov-2026, web: decisiones del autor; plan §11, preguntas 51 y 59)

- **Tramos relativos al municipio** (`web/js/escala_municipio.js`, nuevo; `web/js/leyenda.js`, `web/js/principal.js`, `web/js/mapa.js`, `web/js/estado.js`, `web/estilo/sitio.css`): con los cortes de la sección, casi todo Madrid y Barcelona cae en el tramo más alto (alquiler mensual de 2024: el 87 % de las secciones de Madrid y el 95 % de las de Barcelona; renta por hogar, el 56 % y el 70 %). A escala de sección, la leyenda ofrece «Tramos: De España · De <municipio>»: septiles de las secciones con dato del municipio en el año y la serie que se ven, calculados en la página. Por defecto, la escala nacional. Manda el municipio de la ficha (el de la sección o el municipio elegido); sin ficha de sección ni de municipio, el del centro de la vista, que se sigue al mover el mapa. Solo en el modo del sueldo necesario y en los mapas con juego de cortes de la sección (no en las viviendas turísticas, la zona tensionada, la sobrecarga, los mapas sin sección ni la capa de portales) y en municipios con 14 secciones con dato o más (dos por tramo; si no, la opción sale desactivada y la leyenda dice por qué). Cortes redondeados al mayor paso de 1, 2, 2,5 o 5 por una potencia de 10 que no pase de la mitad del hueco más estrecho entre cortes ni de la cuarta parte del mediano, en orden estricto. La leyenda da sus cortes y la línea «Tramos de <municipio>, no comparables con otros municipios: septiles de sus N secciones con dato en <año>», y una clave para las secciones de fuera, que quedan sin color (la placa). La URL lleva `escala=municipio` y el PNG, los cortes y la línea en el subtítulo.
- **Reparto en el navegador** (2024, septiles redondeados; secciones por tramo): Madrid, renta por hogar, 34.000 · 37.000 · 42.000 · 48.000 · 57.000 · 74.000 € (376/316/378/318/344/363/348, de 2.443); alquiler mensual, 700 · 750 · 800 · 900 · 1.000 · 1.225 € (307/299/328/434/317/408/328, de 2.421). Barcelona, renta por hogar, 37.000 · 42.000 · 45.000 · 48.000 · 53.000 · 62.000 € (162/155/138/146/161/148/155, de 1.065); alquiler mensual, 760 · 820 · 860 · 920 · 1.000 · 1.160 € (149/144/137/155/155/176/145, de 1.061). Los tramos más desiguales salen de cifras repetidas en los cortes (700 € en Madrid).
- **Superficie típica en la web** (decisión del autor; cierra la pregunta 59 a): opción «Típica» en «Tu ficha», junto a 50, 70 y 90 m², sin cambiar los 50 m² por defecto (`superficie=tipica` en la URL): la del territorio que manda, que es el municipio de la sección de la ficha, el territorio elegido o, sin ficha, el municipio del centro de la vista (una sección toma la de su municipio, no la suya; backlog, decisión 5). El panel y la leyenda dicen de qué territorio y año es («Superficie típica de los pisos alquilados de Madrid en 2024: 62 m²»); sin territorio o sin los dos términos, 50 m² (70 con dos sueldos) y lo dicen. Línea en la ficha de municipio: «Superficie típica de los pisos alquilados: 62 m² en 2024» (66 en Barcelona). La calcula la página con `alquiler_mes` y `alquiler_m2`, que ya exporta en todos los niveles: sin exportación nueva.
- **Compuerta de la superficie típica** (`R/comun_supuestos.R`): la muestra de `validacion_supuestos` toma en las secciones la superficie típica de su municipio, como la web (columna `superficie_tipica` de los términos y de `pruebas/datos/supuestos_muestra.json`, regenerado), y `supuestos_web` exige el botón «típica» en `web/mapa.html`. `inventario/supuestos.csv`: uso y decisión de `superficie_tipica` al día.
- **Mapas de una sola escala** (generalizado con `nivel_minimo`; `territorioEnNivel()`, `web/js/comparador.js`): en el mapa del 11 (provincial), un municipio o una sección elegidos en el buscador abren la ficha de su provincia y el mapa va a ella; un municipio en la dirección (`territorio=municipio:…`) también se ve en la ficha de su provincia, con la provincia resaltada. En los mapas municipales (20 y los de F4), una sección del buscador abre la ficha de su municipio. La casilla «Zona tensionada» de la portada, sin cambios.
- **Capa de portales con los juegos de cortes** (cabo suelto de la tarea 51): `portales_exportar_web()` recibe `cortes_niveles` (`_targets.R`) y lo pasa a `mapas_web()`, como la exportación general. Sin efecto mientras la capa esté apagada.
- **Pruebas:** `pruebas/web/escala_municipio.test.mjs` (nueva: oferta de la escala relativa, municipio que manda, septiles, redondeo, mínimo de 14 secciones, expresión del mapa, URL, superficie típica, `territorioEnNivel()`, textos y, con la exportación, el reparto de Madrid y Barcelona); `pruebas/web/supuestos.test.mjs` y `test-supuestos.R` (superficie típica del municipio en las secciones). En el navegador (`comprobar_web_navegador()`): `navegador_escala_municipio`, `navegador_superficie_tipica` y `navegador_una_escala`.

### Cambiado (11-nov-2026, indicador 17: decisiones del autor; plan §11, preguntas 57 c y 59 b)

- **Tipo del Banco de España redondeado con el empate hacia arriba** sobre la cifra decimal (`compraventa_tipo_bde()`): la media de 2024 es exactamente 3,465 y `sprintf("%.2f")` la dejaba en 3,46 (el binario queda por debajo); ahora, 3,47 %. Es el único empate de 2011 a 2025 (fuera del 17, 2008 pasa de 5,81 a 5,82). El 17 de 2024 sube en sus 378 cifras, de +0,007 a +0,043 puntos: España, de 18,04 a 18,06 % (18,0 → 18,1 a un decimal); Madrid (municipio), de 30,40 a 30,43 %; la mediana municipal sigue en el 15,4 %. Ningún otro año ni el 16 cambian.
- **Utilidad común `redondear_empate_arriba()`** (`R/comun_utilidades.R`), que sustituye a `portales_redondear()` (`R/fuente_portales.R`): la usan la media anual de los portales y el tipo del 17. Pruebas en `test-utilidades.R`.
- **17 `ausente` en provincias y comunidades donde el INE no publica la renta por hogar** (`compraventa_renta_hogar()`): Navarra y su comunidad de 2015 a 2020, Álava y el País Vasco de 2015 a 2019 y Gipuzkoa en 2015, sin la media de sus municipios, porque la cobertura municipal es parcial (Navarra de 2017 a 2019, unos 60 de sus 272 municipios). 22 cifras pasan de `estimado` a `ausente` (11 de provincias y 11 de comunidades; Gipuzkoa en 2015 ya lo era); España de 2015 a 2020 sigue `estimado`, con la media de los municipios (17,8 % en 2015). Estados del 17: provincias, 508 `dato` y 12 `ausente`; comunidades, 179 y 11; España, 4 `dato` y 6 `estimado`.
- **Rederivación a mano** (`pruebas/rederivar/rederivar.R`, `resultado.csv` y `docs/rederivacion.md`): coinciden las dieciséis cifras de F4 a F6 (antes, 15 de 16; el 17 de Madrid de 2024, 30,430 a mano y en el atlas).
- **Inventario y documentación:** `indicadores.csv` (cálculo y notas del 17, ES y EN, que salen a la web y al diccionario de datos), `referencias_validacion.csv` (`compraventa_renta_cobertura`, nota; `compraventa_terminos`, términos del 17), nota (ES y EN, §7.7), guía (redondeo), `R/LEEME.md`, plan §11 y backlog, tarea 59. Pruebas: `test-compraventa.R`, `test-portales.R` y `test-utilidades.R`.

### Añadido (11-nov-2026, tareas 48 y 59: módulo de supuestos y rederivación a mano)

- **Módulo de supuestos** (tarea 48; plan F3): `inventario/supuestos.csv` (nuevo) reúne superficie de una persona (50 m²) y de dos sueldos (70 m²) con sus opciones (50, 70 y 90), umbral (30 %; 30 o 40), tramos de «¿te llega?» (30 y 40 %), pagas (12; 12 o 14), segundo sueldo, sueldo máximo, divisor de la llave, superficie típica y vivienda tipo de la compraventa (80 m², 80 % financiado, 25 años), cada uno con su unidad, uso y decisión. Fuente única: `R/comun_supuestos.R` (nuevo) lo lee al cargar las funciones y de él salen `SUPERFICIE_FICHA`, `UMBRAL_SUELDO`, `LIMITES_LLEGA` (nueva), `ENTRAR_SUPERFICIE_DOS`, `SUPERFICIE_COMPRA`, `FINANCIACION_COMPRA`, `PLAZO_HIPOTECA` y `SUPUESTOS_WEB`, con los mismos valores (no invalida nada); la web, por `web/js/supuestos.js` (nuevo, generado por `generar_supuestos_js()`, objetivo `fichero_supuestos_js`), que leen `web/js/sueldo.js` y `web/js/estado.js` en lugar de sus cifras escritas a mano.
- **Superficie típica de los pisos alquilados** (backlog, decisión 5): `superficie_tipica_serpavi()`, objetivo `superficie_tipica`, de la sección a la comunidad y de 2015 a 2024, con el SERPAVI que ya está en el pipeline (alquiler mensual mediano / alquiler por m² mediano, vivienda colectiva): 82,1 m² de mediana en los 2.555 municipios con los dos términos en 2024 (de 45,8 a 153); 62 en Madrid, 66 en Barcelona y 83 en València. Ni el Catastro de F1 (solo guarda viviendas y año de cada edificio) ni los indicadores por sección del Censo 2021 traen superficie: sin descargas nuevas. En la web, solo la cuenta preparada (`superficieTipica()`), sin usar (pregunta 59 del plan).
- **Compuerta en una muestra** (`comprobar_supuestos()`, objetivo `validacion_supuestos`): catorce territorios de 2024 × las 40 combinaciones de «Tu ficha» (superficie por defecto, 50, 70, 90 o típica; 30 o 40 %; 12 o 14 pagas; con o sin segundo sueldo) y las tres fichas de una persona, en `pruebas/datos/supuestos_muestra.json` (`escribir_muestra_supuestos()`). Comprobaciones nuevas en `inventario/referencias_validacion.csv`: `supuestos_inventario`, `supuestos_r`, `supuestos_web`, `supuestos_muestra_21`, `supuestos_muestra_15` y `supuestos_superficie_tipica` (bloqueo) y `supuestos_muestra_fichero`, `supuestos_superficie_tipica_mediana` y `supuestos_superficie_tipica_rango` (alerta).
- **Rederivación a mano** (tarea 59; `docs/rederivacion.md`): `pruebas/rederivar/rederivar.R` vuelve a calcular desde `datos/brutos/`, sin cargar `R/`, dieciséis cifras de F4 a F6 (10, 11, 12, 16, 17, 20, histórico y CIS) y las compara con la tabla larga, el histórico y la web (`pruebas/rederivar/resultado.csv`); `pruebas/rederivar/rederivar_entrar.R`, cinco de «Entrar» y la superficie típica, con las cifras exactas solo en `datos/intermedios/rederivar/` y, en el repositorio, «coincide / no coincide» y el tramo de la brecha. Coinciden todas salvo el 17 de 2024 (Madrid: 30,43 a mano frente a 30,40).
- **Pruebas:** `pruebas/testthat/test-supuestos.R` y `pruebas/web/supuestos.test.mjs` (nuevas). **Documentación:** nota (ES y EN), §6.7 (nueva), §4.1 y lista de objetivos; `inventario/LEEME.md`, `R/LEEME.md` y `pruebas/LEEME.md`.

### Por revisar (11-nov-2026, tareas 48 y 59; plan §11, pregunta 59)

- Si «Tu ficha» y la ficha de municipio ofrecen la superficie típica, y si por defecto en lugar de 50 m². Decidido el 11-nov-2026: opción y línea, sin cambiar los 50 m² (arriba, «web: decisiones del autor»).
- Redondeo del tipo del Banco de España del indicador 17 en los empates: decidido y aplicado el 11-nov-2026 (3,47 % en 2024; «Cambiado», arriba).

### Añadido (11-nov-2026, tareas 50, 52 y 53: móvil, portada al día y transparencia)

- **Móvil** (tarea 50; `web/js/movil.js`, nuevo; `web/estilo/sitio.css`, `web/mapa.html`, `web/js/principal.js`): por debajo de 760 px, el menú se parte en dos líneas, sin desplazamiento horizontal; la barra de la vista deja el mapa en una fila y el año en otra, con «Más opciones», que pliega la tipología y las descargas (plegadas al entrar, `aria-expanded`); la ficha va antes que «Tu sueldo» y, al tocar el mapa (sección, territorio o suelo sin sección), la página baja hasta ella, sin animación con «reducir movimiento». A 375 × 812, el mapa empieza a unos 360 px (antes, a unos 450) y, tras tocar Madrid, el borde de arriba de la ficha queda a 8 px (antes, a 921 px, fuera de la pantalla). A 1280 y 1920 px, sin desbordes; solo cambia la línea de transparencia bajo el mapa (unos 28 px menos de mapa).
- **Portada al día** (tarea 52): la carta del sueldo necesario ya daba la cifra real y el mínimo de 50 m² (tarea 40); se añaden las del sueldo para entrar y de la brecha entre entrar y quedarse, «próximamente», con qué medirán y su familia, sin cifras ni enlace (decisiones 17–19), mientras «entrar» esté en `FAMILIAS_PROXIMAMENTE` (`cartasProximamente()` de `web/js/portada.js`). Casillas «Zona tensionada» (mapa del 20, con una vista de municipios) y «Tasación» (mapa del valor tasado, 12), activas en `inventario/casillas_portada.csv`; `web/index.html` rehecho con `escribir_casillas_portada()`.
- **Transparencia** (tarea 53; `web/js/transparencia.js`, nuevo): «Avisar de un error», a las incidencias del repositorio público (sin correo); bajo el mapa, la fecha de los datos (la de la exportación, `generado` del manifiesto), «Método en dos páginas», la fe de erratas y «Avisar de un error»; al pie de la ficha de sección y de territorio, «Método en dos páginas» y «Avisar de un error»; en el pie de la portada, los tres enlaces.
- **«Método en dos páginas»:** `docs/metodo_corto.md` revisado contra las cifras actuales (las del IPVA, +19,3 % los contratos nuevos y +7,5 % los existentes de 2021 a 2024, antes 19 y 8 %; 21.609 secciones con dato en 2015 y 2024, con la mediana de la subida del alquiler por m², 42 %; 72 % de secciones con dato y en torno al 83 % de la población; 1.900 y 1.217 € del sueldo necesario de 2024) y sin cifras de Idealista (la subida de su oferta y su cobertura, que traía el borrador); versión inglesa, `docs/short_method.md`. El flujo de Pages las convierte en `metodo_corto.html` y `short_method.html` con la plantilla de la web (`web/herramientas/metodo_corto_<idioma>.yaml`) y rellena la fe de erratas con `web/herramientas/pagina_metodo_corto.mjs` desde `inventario/erratas.csv` (nuevo; vacío: no hay erratas de cifras publicadas, los cambios de método van aquí).
- **Prueba en el navegador** (`comprobar_web_navegador()`, `navegador_movil`): a 375 px, el menú no se desplaza en horizontal, la tipología y las descargas salen plegadas y, al tocar el mapa, la ficha queda en la mitad de arriba de la pantalla. Pasada contra la web local con `comprobar_portada_navegador()`: 16 comprobaciones, todas a 0 (16 destinos de casillas, antes 14).
- **Pruebas:** `pruebas/web/movil.test.mjs` y `pruebas/web/transparencia.test.mjs` (nuevas), `pruebas/testthat/test-portada.R` (la casilla inactiva de la prueba pasa a «Notaría»).

### Por revisar (11-nov-2026, tareas 50, 52 y 53; plan §11, pregunta 58)

- Ficha bajo el mapa con desplazamiento, y no encima del mapa; el mapa sigue a 62vh y en un móvil de 812 px pasa un poco del borde de la pantalla.
- La fe de erratas vacía: si el sueldo necesario de la v0.4.0 (con 50 m²) y el nombre del 14 deben figurar como erratas, van en `inventario/erratas.csv`. Decidido (11-nov-2026, decisión del autor): vacía; son cambios de método y van a este registro.
- La vista de la casilla «Zona tensionada» y que la vista inicial de los mapas sin sección no caiga en una escala sin datos (hoy, «acerca el mapa»).

### Cambiado (11-nov-2026, tarea 51: lectura del mapa)

- **Siete tramos y tres juegos de cortes por indicador** (decisiones 13 a 15): la sección, el municipio, y la provincia y la comunidad, leídos de `inventario/cortes_web_niveles.csv` (`leer_cortes_niveles()`, objetivo `cortes_niveles`). `MAX_CORTES_WEB` pasa de 5 a 6; cada mapa lleva en el manifiesto `juegos` ({juego: {cortes, metodo, anio}}) y, en `cortes`, los de su nivel más fino. La página pinta cada capa con el juego de su nivel (`juegoDe()`, `web/js/colores.js`; `colorNecesario()` con el nivel) y la leyenda, con el de la escala que se ve. Sin juegos: viviendas turísticas, zona tensionada y sobrecarga (excepciones declaradas, `SIN_JUEGOS_WEB`); la brecha de «entrar» sigue con `inventario/entrar_tramos.csv` (sus filas de `cortes_web_niveles.csv` no se usan: tramos de 0,05 delatarían la oferta).
- **Cortes revisados a mano** en `inventario/cortes_web_niveles.csv`: alquiler mensual por municipio (300 · 350 · 400 · 450 · 500 · 600 €; en 2024, del 7 al 17 % de los municipios por tramo) y por provincia y comunidad (425 · 450 · 475 · 500 · 550 · 650 €, `anclado_septiles`); variación del alquiler por municipio (0 · 2,5 · 3 · 3,5 · 4 · 4,5 %) y por provincia y comunidad (2,5 · 3 · 3,25 · 3,5 · 3,75 · 4 %, `anclado_septiles`); en los juegos de provincia y comunidad, `anclado_septiles` donde el corte en la mediana del primer año dejaba vacío el primer tramo en el último. Recalculados: el esfuerzo hipotecario (17), que desde la tarea 46 divide por la renta por hogar (municipio, 10 · 11,5 · 13 · 14,5 · 16,5 · 20 %; provincia y comunidad, 11 · 12 · 13 · 14 · 16 · 18,5 %), y el sueldo necesario (21), cuyas filas eran del mínimo de 50 m² (sección, 1.100 · 1.300 · 1.500 · 1.700 · 2.000 · 2.400 €; municipio, 1.000 · 1.100 · 1.200 · 1.350 · 1.600 · 1.900 €; provincia y comunidad, 1.400 · 1.500 · 1.600 · 1.700 · 1.800 · 2.200 €).
- **Rampa de siete pasos** (`diseno/tokens.json`; `web/estilo/tokens.css` regenerado con `generar_tokens_css()`): #d9b25e · #d19041 · #c47033 · #b3512a · #973823 · #74261c · #4f1814, los extremos de la de cinco y cinco puntos de su recorrido en OKLab. Distancia mínima entre pasos contiguos, 0,075 (deuteranopía, pasos 2 y 3) y 0,081 en visión normal: con esos extremos, siete pasos de un solo tono no llegan a 0,08 (como mucho, 0,077), y `rampa_daltonismo` pasa a exigir 0,07 (`DELTA_MINIMA_RAMPA`). Contraste sobre la crema: 1,75 · 2,36 · 3,21 · 4,44 · 6,31 · 9,01 · 12,45; los dos primeros, con contorno. «¿Te llega?» usa los pasos 1, 4 y 7.
- **Leyenda:** abierta al entrar, también en el móvil, donde va bajo el mapa y no lo tapa; con varios juegos, una línea dice de qué escala son los tramos y, al acercar o alejar el mapa, la regla cambia y avisa («Cambio de escala: ahora, tramos para municipios»); en los juegos anclados, «tramos fijados con el último año (2024)». El PNG lleva los cortes de la escala que se ve.
- **Mapa:** sin contorno de sección por debajo del zoom 9 (aparece hasta el 11); indicador de carga hasta que el mapa queda pintado; vista inicial con Canarias (`LIMITES_INICIALES_WEB`).
- **Compuerta `web_tramos`** (alerta; `comprobar_tramos_web()`, objetivo `validacion_web_tramos`): por mapa y juego, en el último año, ningún tramo vacío ni con más del 35 % de los territorios con dato (la provincia y la comunidad, juntas); un mapa sin juegos que no sea excepción declarada cuenta uno. En la exportación del 11-nov-2026, pasa: ningún tramo vacío ni por encima del 35 % en los 35 juegos de 15 mapas (el más lleno, el 31 %: Gini por provincia y comunidad). Prueba de navegador `navegador_leyenda` (`comprobar_web_navegador()`): la leyenda cambia de juego al alejar el mapa de la sección al municipio y a la provincia.

### Corregido (11-nov-2026, tarea 55: avisos de geometría del Catastro foral)

- **`punto_interior()` en `leer_catastro_foral()`** (`R/fuente_catastro_foral.R`; autorizado por el autor): el punto dentro de cada edificio de Bizkaia y Navarra, cuyos GML vienen en ETRS89 geográficas, se toma en ETRS89 / UTM 30N. Desaparecen los 56 avisos `st_point_on_surface may not give correct results for longitude/latitude data` (antes, 56 de 58 ramas de `edificios_foral`; después, 0). Rehízo `edificios_foral` (7 min 45 s), `edificios_forales`, `edificios_paso` y las diez `paso_catastro_*` (unos 13 min): ninguno de los 131.335 edificios forales con viviendas cambia de sección de 2021 y las tablas de paso salen idénticas (mismo hash), así que lo que cuelga de ellas no se rehace y `validacion_f1` sigue igual (`cierre_poblacional`, 1,5 × 10⁻¹⁴ % como máximo; `cobertura_destino`, 0). Queda el aviso de Gipuzkoa (`b5mdev`). `docs/actualizacion.md` («Avisos de `tar_make()`») y backlog, tarea 55 (HECHA).

### Añadido (11-nov-2026, tarea 46: indicador 11 desde Registradores; 17 con la renta publicada)

- **Indicador 11 en el pipeline** (cierra la tarea 46): `RP_ComprvResid_2007-2t2026.csv` (577.366 bytes) en `datos/brutos/registradores/`, copiado por decisión del autor (el servidor de Registradores rechaza los clientes automáticos). Bloque de la cabecera de `R/fuente_registradores.R` conectado en `bloque_compraventa` (`fichero_registradores`, `registradores`, `validacion_registradores`, `larga_registradores`; con `PROVINCIA`, el bloque sigue sin entrar) y `larga_registradores` en `larga_compraventa`. Precio por m² de vivienda de 2015 a 2025: 52 provincias, 19 comunidades y España, 792 cifras, todas `dato`; España, 1.463 €/m² en 2015 y 2.283,52 en 2025. Compuerta: pasan las ocho `registradores_*`; `registradores_tasado_detalle` avisa en Santa Cruz de Tenerife, 2022 (1,41 veces el valor tasado).
- **Web del 11:** mapa provincial a toda escala. `NIVELES_MAPA_WEB` admite la provincia (`R/web_exportar.R`): sin sección ni municipio, el mapa lleva `nivel_minimo` «provincia»; `ponerNivelMinimo()` (`web/js/mapa.js`) lleva las provincias al zoom máximo y apaga municipios (también sus bordes), secciones y suelo sin sección, y una sección elegida se ve en la ficha de su provincia (`web/js/principal.js`), con la lectura del indicador en la ficha. Ficha, diccionario y descargas como los demás. Siete tramos con el juego `provincia_ccaa` de `inventario/cortes_web_niveles.csv` (fila nueva, `anclado_septiles`: 950 · 1.200 · 1.400 · 1.650 · 1.950 · 2.550 €/m², que la exportación de la tarea 51 ya usa; en `cortes_web`, 1.000 · 1.250 · 1.500 · 2.000 · 2.500; como mucho, un 35 % de los territorios en un tramo en 2015 y un 26 % en 2025). Aviso de la ODbL en el nombre de la fuente (`inventario/fuentes.csv`), que sale al pie del PNG y en el CSV.
- **Indicador 17 con la renta por hogar publicada** (regla 1): la renta neta media por hogar de provincias, comunidades y España sale de la tabla de totales del ADRH 53689 (https://www.ine.es/jaxiT3/files/t/es/csv_bdsc/53689.csv, 416.148 bytes; descarga autorizada por el autor), con `descargar_ine_adrh()` y `leer_ine_adrh_totales()` (objetivos `fichero_adrh_renta_totales` y `renta_hogar_publicada`) y estado `dato`. Donde el INE no la publica (29 cifras: España, Navarra y su comunidad de 2015 a 2020, Álava y el País Vasco de 2015 a 2019 y Gipuzkoa en 2015) sigue la media de los municipios ponderada por hogares, `estimado` (`compraventa_renta_hogar()`, argumento `publicada`). Compuerta nueva (`validacion_renta_hogar_publicada`, `comprobar_renta_hogar_publicada()`): `compraventa_renta_cobertura` y `compraventa_renta_publicada` (bloqueo; mediana de la desviación, 0,13 % como máximo) y `compraventa_renta_publicada_detalle` (alerta, ±1 %: Guadalajara de 2015 a 2019 y Sevilla en 2016). España, antes y después: 15,3 → 15,2 % en 2021, 16,0 → 16,0 en 2022, 18,9 → 18,9 en 2023 y 18,1 → 18,0 % en 2024; de 2015 a 2020, sin cambio (17,8 % en 2015, `estimado`). El 17 de provincias, comunidades y España pasa de `estimado` a `dato` en 691 cifras.
- **Inventario:** `fuentes.csv` (registradores, en el pipeline; ine_adrh, la 53689), `indicadores.csv` (11: notas y `cortes_web`; 17: cálculo, fuentes y notas, que aún citaban el salario de la AEAT y el tipo del INE), `referencias_validacion.csv` (las `registradores_*`, de «preparada» a su cifra; tres `compraventa_renta_*`), `calendario_fuentes.csv` (`fichero_registradores`, `fichero_adrh_renta_totales`) y `cortes_web_niveles.csv`.
- **Pruebas:** `test-registradores.R` (conexión en el pipeline y mapa provincial), `test-compraventa.R` (renta publicada y su compuerta) y `pruebas/web/municipal.test.mjs` (mapa del 11). **Documentación:** nota (ES y EN), §2.1, §4.1, §4.2, §7.7, §8, §9.2 y lista de objetivos; guía (compuertas y alertas); backlog, tarea 46.

### Añadido (11-nov-2026, tarea 47: tabla de paso desde el seccionado de 2011)

- **Tablas de paso 2011 → 2021** (`R/paso2011.R`, nuevo; `bloque_paso2011` en `_targets.R`): desde las 35.960 secciones del Censo 2011 (1-nov-2011) al seccionado de 2021, con las dos vías de F1: callejero de enero de 2012 donde las secciones caen enteras y edificios del Catastro ya leídos en F1 (`edificios_paso`, sin leer ninguno más) donde hay que repartir. Dos tablas: la del Censo, con los edificios construidos hasta 2011, y la de las viviendas turísticas, con los construidos hasta 2020. En los 69 municipios donde el callejero no casa con el mapa del Censo, decide el Catastro si tiene edificios (`paso2011_combinar()`). En git: `geo/tablas_paso/callejero_2011_2021.csv`, `combinada_2011_2021.csv` y `combinada_2011_2021_vut.csv`.
- **Series en la tabla larga** (`larga_paso2011`): el indicador 18 de 2011 (Censo 2011, fuente nueva `ine_censo2011`) y el 19 de agosto de 2020 a febrero de 2023 (`PERIODOS_VUT_2011`, con las viviendas del Censo 2011 como denominador, el del INE), de la sección a España, con sus estados. Secciones de 2021 del 18: 23.655 `dato`, 3.931 `estimado`, 8.714 `secreto` y 33 `ausente`; del 19, en cada periodo, 30.574, 5.427, 313 y 19. España: 13,48 % de hogares en alquiler en 2011; viviendas turísticas, del 1,28 % (agosto de 2020) al 1,21 % (febrero de 2023).
- **Compuerta** (`validacion_paso2011`): `cierre_poblacional` y `cobertura_destino` con `anio` 2011 y 2020 (una por tabla), y nueve comprobaciones `paso2011_*`, tres de ellas alertas. Cierre: 1,4 × 10⁻¹⁴ % como máximo; 19 excepciones de cobertura nuevas en `inventario/excepciones_cobertura.csv`.
- **Inventario:** fuente `ine_censo2011` (`fuentes.csv` y `calendario_fuentes.csv`), indicadores 18 y 19 (`indicadores.csv`: fuentes, serie y textos), ruptura nueva `censo_metodo_2021` y `vut_seccionado_2024` al día (`rupturas.csv`).
- **Descargas** (INE, autorizadas por el autor; comprobadas enteras con su tamaño y `unzip -t`):
  - https://www.ine.es/censos2011_datos/cartografia_censo2011_nacional.zip (64.103.930 bytes): secciones del Censo 2011;
  - https://www.ine.es/prodyser/callejero/caj_esp/caj_esp_012012.zip (47.033.747 bytes): callejero de enero de 2012;
  - https://www.ine.es/censos2011_datos/indicadores_seccion_censal_csv.zip (4.575.186 bytes) e https://www.ine.es/censos2011_datos/indicadores_seccen_rejilla.xls (61.952 bytes): indicadores por sección y su relación;
  - tablas 02003 (504.478 bytes) y 01010a (618.932 bytes) de https://www.ine.es/jaxi/files/_px/es/csv_bdsc/t20/e244/viviendas/p01/l0/ (viviendas principales por tenencia y viviendas por tipo, por comunidad y provincia);
  - https://www.ine.es/prodyser/cartografia/seccionado_2011.zip (65.361.765 bytes): seccionado a 1-ene-2011. No lo usa el pipeline: no coincide con las secciones del Censo (se puede borrar).
- **Pruebas:** `test-paso2011.R`, con datos inventados. **Documentación:** nota (ES y EN), §3.1, §3.11 (nueva), §4.1, §7.2 y §7.3; LEEME de `R/`, `geo/` y `pruebas/`; backlog, tarea 47; plan, §6.3 y pregunta 14.

### Por revisar (11-nov-2026, tarea 47)

- **Callejero de enero de 2012** y no de enero de 2011 (decisión del autor sobre la propuesta): dos meses después del Censo, pero con 63 códigos que no están en el Censo y 45 del Censo que no están en él.
- **Las 7 secciones que no casan** entre el seccionado de 1-ene-2011 y las viviendas turísticas (4 de más y 3 de menos): se usa la cartografía del propio Censo, que casa con todas.
- **Agosto de 2023, fuera:** mezcla secciones del Censo 2011 y de seccionados posteriores sin decir cuál es cuál.
- **Edificios hasta 2020** para la tabla de las viviendas turísticas (año del primer periodo).
- **19 excepciones de cobertura** (en 18 municipios) y **2 secciones sin paso** (1502501002 y 3200701003): las arreglaría leer el Catastro de esos municipios, que es otra descarga.
- **Catastro solo de F1:** 366 secciones `estimado` del Censo en 179 municipios sin Catastro las reparte el callejero.

### Añadido (11-nov-2026, tarea 42: universo del SERPAVI)

- **Descarga** (autorizada por el autor; backlog, decisión 8): la metodología oficial del SERPAVI, `https://cdn.mivau.gob.es/portal-web-mivau/vivienda/serpavi/2026-03-18_Metodologia_SERPAVI.pdf` (1.013.585 bytes, 10-nov-2026), a `datos/brutos/mivau_serpavi/`. La página del Ministerio la enlaza como «Resolución MIVAU 16 abril 2026»: es la Resolución de 16 de abril de 2026 de la Secretaría de Estado de Vivienda y Agenda Urbana (BOE-A-2026-8691, BOE de 20 de abril), que remite a la metodología «de fecha 18 de marzo de 2026».
- **Páginas comprobadas a mano** (el documento numera igual que el PDF): personas físicas, modelo 100 (109 en Gipuzkoa), vivienda habitual, sin parientes y registros erróneos o atípicos fuera (p. 6, §3.1); fuera también los inmuebles de territorio común con todos sus titulares en territorio foral o en el extranjero (p. 6, §3.2); no afectos a actividades económicas (p. 8, §4.3); renta anualizada por m² sin zonas comunes (p. 9); solo IRPF y Catastro (p. 16); criterios de selección, con los inmuebles de más de tres veces la superficie de su parcela fuera, y mínimo de 10 testigos (p. 17). Corrige el backlog, que daba la p. 17 para todas las exclusiones.
- **Cuánto pesa lo que queda fuera** (`R/serpavi_universo.R`, nuevo: `serpavi_contraste_censo()`; objetivo `contraste_serpavi_censo`): viviendas alquiladas del SERPAVI de 2021 frente a hogares en alquiler del Censo 2021 en las mismas secciones. España sin País Vasco, 32.084 secciones: 2.186.305 frente a 2.817.666 (77,6 %); por provincia, del 36,0 % (Melilla) al 118,9 % (Salamanca); por municipio (1.739 con todas sus secciones y 100 hogares o más), mediana del 73,3 %. La diferencia no aísla a las personas jurídicas (imputación de la tenencia en el Censo, estudiantes empadronados en otro sitio, alquiler no declarado o a parientes). En España, el Banco de España estima un 8 % de viviendas principales en alquiler de mercado de personas jurídicas privadas (Informe Anual 2023, cap. 4, p. 240).
- **Ficha del indicador** (`inventario/indicadores.csv`, `lectura` del 8 y el 9, ES y EN; llega a `web/i18n/` y a la página «Datos»): solo caseros que son personas físicas y declaran el alquiler en el IRPF; fuera sociedades, vivienda pública, alquiler no declarado y a parientes.
- **Inventario:** fila `mivau_serpavi` de `inventario/fuentes.csv` (acceso a la metodología, universo con sus páginas, cifra del Banco de España y contraste con el Censo).
- **Nota (ES y EN):** §7.1 («Universo» y «Cuánto pesa lo que queda fuera», con una tabla de provincias) y §8 (alquiler). **Pruebas:** `test-serpavi-universo.R`.

### Por revisar (11-nov-2026, tarea 42)

- **Sin aviso por municipio.** No hay tabla abierta del parque alquilado por tipo de arrendador y municipio: el Censo 2021 no distingue al arrendador, y la estadística de titularidad del Catastro («urbano de uso residencial», con personas físicas, jurídicas privadas y públicas por municipio, en CSV) cuenta todo el parque residencial, no el alquilado, con las condiciones del aviso legal del Catastro. No se ha bajado: no cumple la condición de la descarga autorizada («titularidad del parque en alquiler»). El contraste con el Censo mezcla causas en los dos sentidos, así que la web no marca municipios. Opción: bajar la tabla del Catastro y avisar donde las personas jurídicas tengan más de un umbral del parque residencial, sabiendo que no es el alquilado.

### Añadido (11-nov-2026, tarea 43: ruido de las series por sección)

- **Gráfico de la evolución** en la ficha de sección y de territorio (`web/js/evolucion.js`, nuevo): la serie del mapa con la banda del margen aproximado (la cifra ± su margen, en los mapas del alquiler en cualquier unidad y en «¿te llega?», como el intervalo de la ficha), un punto hueco en los años con menos de 30 contratos y el año del mapa destacado. Los contratos y el margen de cada año se leen de los ficheros de cada periodo (`contratos_alquiler`, `margen_alquiler_*`), como ya hacía la ficha con el año del mapa: la tabla sale enseguida y el gráfico cuando llegan.
- **Variación de cada año** en la tabla de la evolución de los mapas del alquiler, con cabecera: solo con 30 contratos o más en los dos años; si no, la variación media anual de los tres últimos años, con «†», o ninguna («—») si falta la cifra de tres años antes. Notas al pie para la banda, los puntos huecos y las dos marcas. `fichaSeries()` admite `grafico`, `cabeceras`, `notas` y la `variacion` de cada fila; sin ellos, la tabla de siempre.
- **Textos** (ES y EN): `interfaz.ficha.evolucion_grafico`, `evolucion_banda`, `evolucion_pocos`, `cabecera_periodo`, `cabecera_variacion`, `variacion_media` y `variacion_pocos`. Estilos en `web/estilo/sitio.css`.
- **Nota (ES y EN):** §7.6 (la ficha de la web). **Pruebas:** `pruebas/web/evolucion.test.mjs` (12), con la condición de la tarea: ninguna variación de un año sin su aviso en una sección con pocos contratos. Comprobado en el navegador con 2807901001 (Madrid) y 0200302019 (Albacete, de 18 a 38 contratos).

### Por revisar (11-nov-2026, tarea 43)

- **Media de tres años:** variación media anual entre el año y tres antes, ((x / x₋₃)^(1/3) − 1); alternativa, comparar medias móviles de tres años. Con contratos desconocidos en alguno de los dos años, no se da la de un año.
- **Banda de ±1 error típico**, la del intervalo de la ficha; sin banda en el esfuerzo (14), como la ficha, aunque su variación sí sigue la regla de los contratos.
- **Peso:** el gráfico pide los ficheros de contratos y margen de todos los años (unos 180 KB cada uno sin comprimir, 20 por sección la primera vez); alternativa, meter los dos auxiliares en las fichas por municipio (una cuarta parte más; nota §9.2).

### Añadido (11-nov-2026, tarea 45: series nominales y regla del 30 %)

- **Descarga** (autorizada por el autor): IPC del INE, medias anuales del índice general (tabla 76144, base 2025), `https://www.ine.es/jaxiT3/files/t/es/csv_bdsc/76144.csv?nocab=1` (47.896 bytes, 10-nov-2026), a `datos/brutos/ine_ipc/`.
- **Pipeline** (`R/fuente_ine_ipc.R`, nuevo; bloque `bloque_ipc` de `_targets.R`): `ipc_descargar()`, `ipc_leer()`, compuerta `ipc_variacion`, `ipc_serie` e `ipc_referencia` (`validacion_ipc`; diferencia máxima de 0,049 puntos, 8,4 % en 2022) y `datos/ipc.json` para la web (`ipc_exportar_web()`, ida y vuelta `web_ipc` en `validacion_web_ipc`). No deflacta ninguna cifra ni entra en la tabla larga.
- **Euros corrientes en la evolución:** bajo el gráfico, en las series en euros, «En euros corrientes de cada año, sin descontar la inflación», con la variación del IPC entre el primer y el último año con cifra (de 2015 a 2024, +23,5 %); en «¿te llega?», lo mismo para los euros que quedan. Textos `interfaz.ficha.euros_corrientes`, `euros_corrientes_resto` e `ipc_periodo` (ES y EN).
- **Regla del 30 %:** la nota explica el límite de usar la misma proporción para todos los ingresos y el enfoque de ingreso residual (Stone, 2006), en §7.4 y §8.
- **Inventario:** filas `ine_ipc` de `fuentes.csv` y de `calendario_fuentes.csv`; cuatro comprobaciones en `referencias_validacion.csv`. **Nota (ES y EN):** §2.1, §4.1, §7.4, §8, §9.2 y §9.3. **Pruebas:** `test-ipc.R` y `pruebas/web/evolucion.test.mjs`.

### Por revisar (11-nov-2026, tarea 45)

- **Aviso fijo, no selector de euros constantes** (propuesta): la ficha dice lo mismo que el mapa, la leyenda y el CSV, que están en euros corrientes, y el IPC general mezcla el alquiler en su propia cesta. Con `datos/ipc.json` en la web, el selector se podría añadir sin datos nuevos.

### Añadido (11-nov-2026, tarea 54: pruebas en cada push)

- **Flujo `.github/workflows/pruebas.yml`** («Pruebas»), con cada push, cada *pull request* y a mano. Dos trabajos en Ubuntu 24.04: la batería de `testthat` entera con los paquetes de `renv.lock` y las pruebas de la web (`node --test pruebas/web/*.test.mjs`, node 24). Las pruebas que piden `datos/`, el almacén de `targets` o la exportación de la web ya se saltaban solas (`skip_if_not()` y `skip` de node): en una copia limpia del repositorio, sin `datos/`, sin `_targets/` y sin `web/datos/` salvo la muestra, pasan todas las demás (cifras en `pruebas/LEEME.md`). Antes de R, comprueba que ninguna función esté definida dos veces en `R/`.
- **R en CI:** R de la versión de `renv.lock` (`r-lib/actions/setup-r`) y `renv::restore()` con caché (`r-lib/actions/setup-renv`), con los paquetes compilados de Posit Package Manager en la instantánea del día del último cambio de `renv.lock`; GDAL, GEOS, PROJ y udunits del sistema (paquetes de Ubuntu), y locale `es_ES.UTF-8` para las pruebas.
- **Estilo de `pages.yml`:** acciones fijadas por commit con su versión en un comentario, permisos mínimos (`contents: read`), sin secretos ni nombre de repositorio. El flujo de publicación no cambia y sigue lanzándose a mano.

### Corregido (11-nov-2026, tarea 55: avisos del pipeline)

- **`NAs introducidos por coerción` en `modulo_sme_2019` a `modulo_sme_2024`** (módulo de salarios de la mochila): las cabeceras de grupo de las tablas del recorrido y de los centiles del SME llevan la sangría en píxeles (`margin-left: 10px`) y `aeat_sangria()` solo la leía en em. Ahora devuelve NA sin aviso; esas filas no usan la sangría y las tablas que salen son las mismas (se rehicieron los 40 objetivos que leen páginas de la AEAT, sin cambios aguas abajo). Prueba en `test-aeat.R`.
- **Avisos que quedan, justificados** en `docs/actualizacion.md` («Avisos de `tar_make()`»): 94 objetivos con avisos (93 al abrir la tarea), 88 tras la corrección.

### Por revisar (11-nov-2026, tarea 55)

- **Punto dentro de los edificios forales (56 avisos de geometría):** `punto_interior()` (`R/fuente_catastro_foral.R`, con su prueba) proyecta a ETRS89 / UTM 30N antes de tomar el punto, pero **no se usa todavía**: cambiar `leer_catastro_foral()` rehace `edificios_foral` y `paso_catastro_*` (unos 21 minutos) y, si alguna tabla de paso cambia, lo que cuelga de ellas (84 objetivos y unos 48 minutos en total). No toca el Catastro estatal. El cambio es una línea: `geometry = punto_interior(sf::st_make_valid(sf::st_geometry(e)))`.

### Cambiado (11-nov-2026, tarea 56: limpieza)

- **Fichero `0` de la raíz, fuera:** era la salida de una redirección mal escrita en la consola (una línea con «53 huecos» y una lista de coordenadas), en git desde el 8-nov-2026. Borrado; `.gitignore` deja fuera los nombres de un solo dígito en la raíz.
- **Notariado:** los textos que decían que sus cifras «no se pueden reutilizar» dicen ahora lo que piden sus webs, que reservan sus derechos y piden autorización expresa, y que el indicador 11 sale de Registradores, por provincia (decisión del autor, 10-nov-2026): nota (ES y EN; §2.1, §7.7 y §8), plan (tabla de indicadores, sin subir la versión), guía, fila `notariado` de `inventario/fuentes.csv` (licencia y estado) y comentarios de `_targets.R` y `R/derivados_compraventa.R`. La fila del indicador 11 de `inventario/indicadores.csv` la cambia la tarea 46.
- **Backlog:** la guía dice qué toca ahora (`docs/backlog.md`) y sus referencias a tareas 0–32 apuntan a `docs/backlog_f0.md`, como el LEEME de la web; el README ya apuntaba al backlog nuevo.

### Añadido (11-nov-2026, tarea 57: licencias)

- **Tabla única de licencias** en la nota (ES y EN, §2.2, que sustituye a «Licencias contradictorias»): qué licencia tiene cada fuente y qué obliga. Señala los tres catastros con licencias contradictorias (estatal, Bizkaia y Gipuzkoa), la ODbL de Registradores (indicador 11, por provincia), las geometrías NUTS de uso no comercial e Idealista, solo en la web y «próximamente» hasta su autorización, con una docena de cifras citadas en la documentación (decisión 19). §2.3 añade la excepción de la ODbL.
- **Plan de retirada por fuente** (nota, §2.4): qué depende de cada fuente y cómo se retira (Catastro estatal y forales, Registradores, GISCO, Idealista y fuentes oficiales con cita).
- `docs/metodo_corto.md` (Registradores, Notariado e Idealista «próximamente»), `LICENCIA_DATOS.md` (enlace a la tabla y al plan; capa de portales; dónde se publican los derivados) y la página «Datos» (`docs/datos.md`, `docs/data.md`), con el enlace a la tabla.

### Por revisar (11-nov-2026, tareas 54 y 57)

- **CI sin probar en GitHub:** el YAML está validado y las pruebas pasan en una copia limpia en Windows, pero la primera ejecución dirá si la instantánea de Posit Package Manager tiene las versiones de `renv.lock` en binario, cuánto tarda sin caché y si las pruebas del mapa base (GDAL de Ubuntu, con PMTiles) dan lo mismo que en Windows. Si `renv::restore()` resulta demasiado pesado, la alternativa es restaurar solo los paquetes que usan las pruebas (`renv::restore(packages = …)`).
- **Acciones de r-lib:** no son de GitHub, como las de `pages.yml`; las mantiene Posit y son las de referencia para R. La alternativa sin ellas es instalar R con `apt` desde CRAN, sin fijar la versión exacta.

### Cambiado (11-nov-2026, tarea 40: sueldo necesario con dos cifras)

- **Indicador 21** (decisión 4; `calcular_sueldo_necesario()`): la cifra principal es el alquiler mensual mediano de la vivienda colectiva / 0,30, el de la vivienda que de verdad se alquila en la sección (superficie implícita de las medianas, unos 79 m²; en 2024, solo el 3,4 % de las secciones baja de 55 m²). Al lado, siempre, el mínimo teórico de 50 m² (alquiler por m² × 50 / 0,30), en la tabla larga como corte `superficie`, grupo `50` (`CORTE_MINIMO_SUELDO`; `inventario/vocabulario.csv`). En 2024, la sección mediana pide 1.900 € netos al mes (1.217 € con 50 m²).
- **Compuerta** (`comprobar_derivados()`): términos y estado de cada cifra por separado, y rangos por indicador y corte (`RANGOS_DERIVADOS`): la principal, posible hasta 20.000 € y habitual hasta 10.000 € (máximo de 2024, 11.679 €); el mínimo, como antes. `derivados_rango_detalle` avisa en 43 cifras (antes, 23): las 20 nuevas, sueldos con el alquiler real, 19 por encima de 10.000 € y uno por debajo de 200 €.
- **Mapa** (por revisar): pinta la cifra principal (`alquiler_mes_a_sueldo` de `web/js/formulas.js`; en el manifiesto, `minimo` con la serie y la fórmula del mínimo, desde `FORMULAS_WEB`), con cortes nuevos: 1.000; 1.300; 1.600; 2.000 y 2.600 € (`cortes_web` del 21). La ficha de la sección y la del territorio dan al lado el mínimo con la superficie elegida (50, 70 o 90 m²; `minimoDe()`); la leyenda, la tarjeta «Tu sueldo», el comparador y la imagen dicen que el mapa usa el alquiler mensual real (`textoSupuestos()`), y el CSV lleva la columna `valor_minimo`. El margen de la cifra principal es el de la mediana del alquiler mensual (`auxiliar_de` de los márgenes).
- **«¿Te llega?»:** las fichas de una persona siguen pagando 50 m² (regla 8), y su ficha y la tarjeta «Tu sueldo» dan al lado la misma cuenta con el alquiler mensual mediano real (`serieReal` de `calculoLlega()`, `resumenLlegaReal()`).
- **Portada** (`cifras_portada()`, `comprobar_portada()`): la carta del sueldo, con el alquiler real y, al lado, la mediana del mínimo de 50 m² (1.900 y 1.216,7 € en 2024); la del salario mínimo, con 50 m² y con el alquiler real (48,4 y 24,7 %; 89,9 y 66,7 %). `portada_valores` comprueba 15 cifras. Sin la cifra de al lado, la carta no sale.
- **Prueba en el navegador** (`comprobar_web_navegador()`): la ficha del sueldo necesario lleva el mínimo de 50 m² al lado; la muestra y la fiabilidad, con el alquiler mensual y su margen.
- **Pruebas:** `test-derivados.R`, `test-web-exportar.R`, `test-portada.R`, `pruebas/web/datos.test.mjs` y `pruebas/web/portada.test.mjs`; muestra de la web (`web/herramientas/generar_ejemplo.R` y `web/datos/ejemplo/manifiesto.json`).
- **Documentación:** nota (ES y EN), §1, §4.1, §6.6, §7.4, §7.8 y §9.2; `inventario/indicadores.csv`, `vocabulario.csv` y `referencias_validacion.csv`; LEEME de `R/`, `inventario/` y `web/`; plan §5 y §11, pregunta 55; backlog, tarea 40.

### Cambiado (11-nov-2026, tarea 41: indicador 14)

- **Nombre** (decisión 10): «Alquiler mediano sobre renta media del barrio» (antes, «Esfuerzo de residentes en alquiler»), con el aviso de lectura en `inventario/indicadores.csv`: no es el esfuerzo de quien alquila (divide entre la renta de todos los hogares, propietarios incluidos) y apenas distingue barrios (en 2024, mediana del 18,3 % en el quintil de secciones con menos renta por hogar y del 17,5 % en el de más). El código, `esfuerzo_residentes`, no cambia.
- **Fuera del selector del mapa:** sin `cortes_web`, `mapas_web()` no le da mapa. La serie se sigue exportando (núcleo de la v0.1) y el comparador la sigue dando, con el nombre nuevo.
- **En la ficha** de la sección y del municipio, con la cifra del periodo de la vista y el aviso (`fichaResidentes()` de `web/js/ficha.js`). En «¿te llega?» con la llave, que es el mismo cociente, el aviso va bajo su cifra.
- **Portada:** la casilla «Renueva el contrato» lleva a `mapa.html?ficha=llave` (`inventario/casillas_portada.csv`, `docs/especificacion_portada.md`).
- **Documentación:** nota (ES y EN), §1, §6.4 y §7.4; plan §5; LEEME de `inventario/` y `web/`; backlog, tarea 41.

### Añadido (11-nov-2026, tarea 44: fichas comparables)

- Cada ficha dice en una línea qué estadístico usa y de quién (`fichas_metodo` de `web/i18n/`): la llave, la media del hogar; la mochila, la mediana de una persona; la tartera, el mínimo legal de una persona; el transistor, la media de una persona, con el aviso de que la Seguridad Social no publica la pensión mediana por provincia; «Tu ficha», la cifra propia. Sale en la ficha de «¿te llega?» (`lineaMetodo()`), en la tarjeta «Tu sueldo» y, reescrita, en las fichas de la portada (`portada.fichas`).
- **Documentación:** nota (ES y EN), §6.1 y §6.5; LEEME de `web/`; backlog, tarea 44.

### Por revisar (11-nov-2026, tareas 40, 41 y 44; plan §11, pregunta 55)

- **El mapa del 21 pinta el alquiler real** y el mínimo de 50 m² va al lado; cortes nuevos (del 2 al 26 % de las secciones por tramo en 2024). Las filas del 21 de `inventario/cortes_web_niveles.csv` son del mínimo de 50 m²: hay que recalcularlas (tarea 51).
- **«¿Te llega?» sigue con 50 m²** para las fichas de una persona (regla 8), con la cifra real al lado: el mapa de «¿te llega?» y el del sueldo necesario no comparan la misma vivienda. La evolución por años de «¿te llega?» aún da solo la de 50 m².
- **El 14 en todas las fichas** de sección y municipio, salvo con la llave; la casilla «Renueva el contrato», a la llave.
- **Rangos de la compuerta** del 21 real (20.000 y 10.000 €) y **textos** de cada ficha.

### Añadido (11-nov-2026, tarea 46: revisión de las preguntas 43–48)

- **Ficha «Joven de 26 a 35»** (pregunta 44 e): la mochila pasa a llamarse así (EN «Young adult, 26 to 35») en `inventario/vocabulario.csv`, los diccionarios, la portada, los títulos de los SVG, `diseno/tokens.json`, el README, el plan y la nota inglesa; el indicador 7, «total y de 26 a 35 años».
- **Dos sueldos con 70 m²** (pregunta 43 h): la línea «entre dos sueldos iguales» de la ficha usa el piso de dos, 70 m² por defecto, a la vista y cambiable a 50 o 90 (`equivalenciasSueldo()`, `lineaDosSueldos()` en `web/js/ficha.js`; `SUPERFICIE_DOS_SUELDOS` en `web/js/sueldo.js`; claves `interfaz.ficha.dos_sueldos_m2` y `dos_sueldos_superficie`). En «entrar», `sueldo_entrar_dos` (intervalo; `web/js/entrar.js` y `entrar_factores()`), probado con los casos inventados de `pruebas/datos/entrar_inventado.json`.
- **Indicador 11 de Registradores** (pregunta 45 a), por provincia, comunidad y España: `R/fuente_registradores.R` (lector, año = cuarto trimestre, tabla larga, compuerta `registradores_*` y coherencia con el valor tasado, provincia frente a provincia, pregunta 45 b), probado con `pruebas/datos/registradores_inventado.csv` (`test-registradores.R`). **Sin conectar en `_targets.R`** hasta que el autor deje el fichero manual en `datos/brutos/registradores/` (el bloque, en la cabecera del fichero). Fila `registradores` en `inventario/fuentes.csv` (licencia ODbL 1.0 y nivel) y en `inventario/calendario_fuentes.csv`; indicador 11 en `inventario/indicadores.csv`; ODbL en `LICENCIA_DATOS.md` y en `version.json` del paquete (`LICENCIAS_PUBLICACION`).
- **Indicador 17** (preguntas 45 d y e): con la renta neta media por hogar del ADRH (municipio, la publicada; provincia, comunidad y España, media de sus municipios ponderada por hogares, `estimado`; `compraventa_renta_hogar()`, objetivo `renta_hogar_17`) y el tipo de los préstamos nuevos para vivienda del Banco de España (D_IMVTIPLV, media de los doce meses; `compraventa_tipo_bde()`, objetivo `tipo_bde_anual`). España: 17,8 % en 2015 y 18,1 % en 2024 (antes, 29,8 y 28,7 %); municipios de 2024, del 6,8 al 39,8 % (mediana, 15,4 %); ya tiene País Vasco y Navarra. El 16 no cambia.
- **Mochila de 2015 a 2018** (pregunta 44 f): columna `metodo_forma` y comprobación con la ECV (`ecv_mochila_correccion()`, objetivos `correccion_mochila` y `validacion_mochila_relacion`; alertas `mochila_relacion_ecv` y `mochila_relacion_correccion`). La relación mediana/media de quien trabajó los doce meses (26–35 años, España) se aparta de la de 2019 en 2015 (+2,1 puntos) y 2017 (−3,1): avisa. La corrección no se valida en 2020–2024 (error medio de 4,0 puntos frente a 0,6 sin escalar) y no se aplica.
- **Tolerancia de `mochila_ecv` por la muestra** (pregunta 44 g): intervalo del 95 % de la mediana de la ECV (muestra efectiva de Kish y método de Woodruff, `resumir_ecv_asalariados()`); avisa en 20 de 160 cifras (antes, 32 con ±15 %).
- **Zonas tensionadas: prórrogas** (pregunta 46 e): columna opcional `prorroga_de` en `inventario/zonas_tensionadas.csv`; el periodo de una prórroga puede contar desde el fin del anterior (`zt_desde_publicacion()`, `zt_anios_vigencia()` admite «un año»), y `zonas_tensionadas_fechas` comprueba que tenga declaración anterior y no llegue vencida. Aún no hay ninguna.
- **Módulo histórico** (preguntas 47 a, c, d y g): línea principal de los tipos, el de los préstamos nuevos para vivienda (`tipo_prestamos`, D_IMVTIPLV, desde 1989; ruptura `bde_tipo_prestamos_2003`); referencia, el MIBOR a un año hasta 1998 y el euríbor a 12 meses (D_1NBAF472) desde 1999, como índices distintos (`hist_enlazar_mibor_euribor()`; ruptura `bde_mibor_euribor_1999` reescrita). El tipo oficial a más de tres años sigue en la tabla, fuera de la página. Fechas clave nuevas (`maximo_tipo_prestamos`, 1991-01; `minimo_tipo_prestamos`, 2021-12). La página explica que el sueldo de la Contabilidad Nacional queda por encima del de la AEAT (31.200 frente a 24.962 € en 2024) y empieza en 1995. `hist_publicadas`, `hist_publicadas_enteras` y `hist_prensa` pasan de bloqueo a alerta. `historico.parquet` entra en el paquete del *release* (`empaquetar_publicacion()`, flujo de Pages, `descargas/`).
- **CIS, meses solo en PDF** (pregunta 48 a): julio de 2014 y febrero, abril, mayo, junio y julio de 2025, transcritos a mano, sin `pdftools`, en `inventario/cis_transcripcion_pdf.csv` (página, enlace, tamaño y SHA-256 de cada PDF, y comprobación); `cis_aplicar_transcripcion()`, compuerta `cis_vivienda_pdf`. La serie pasa a 132 meses de España y 134 de la pregunta personal; `cis_vivienda_cobertura` ya no avisa.
- **Calendario, «avisa»** (pregunta 48 g): plan §7, F6.
- **Descargas** (autorizadas por el autor): los seis PDF de distribuciones marginales del CIS, de `https://www.cis.es/documents/20117/…` (`robots.txt` no excluye esa ruta), enteros (tamaño igual al anunciado y `%%EOF`): `1555841/es3033marpdf.pdf` (216.261 bytes), `13446192/es3496mar-pdf.pdf` (216.107), `13445319/es3505mar.pdf` (229.978), `13444969/es3510mar.pdf` (211.863), `13444783/es3514mar.pdf` (216.917) y `13444014/es3517mar.pdf` (224.254), en `datos/brutos/cis_barometros/pdf/`. Las series del Banco de España (D_IMVTIPLV, D_1NBAF472, D_1E723706.EUR) y los microdatos de la ECV de 2016 a 2024 ya estaban en `datos/brutos/` (`si_1_5.csv`, `be1901.csv`, `datos_<año>.zip`): no se ha bajado nada más.
- **Pruebas:** `test-registradores.R` (nueva), `test-compraventa.R`, `test-aeat.R`, `test-historico.R`, `test-cis.R`, `test-zonas-tensionadas.R`, `test-publicar.R`, `test-entrar.R` y `test-metodologia.R`; `pruebas/web/portada.test.mjs` y `entrar.test.mjs`.
- **Documentación:** nota (ES y EN), §2.1, §4.1, §4.2, §6.2, §7.7–§7.10 y lista de objetivos; LEEME de `R/`, `inventario/` y `pruebas/`; backlog, tarea 46; plan §11, pregunta 57.

### Por revisar (11-nov-2026, tarea 46; plan §11, pregunta 57)

- **Vista inicial del mapa** (pregunta 43 e): según la pantalla, el zoom inicial (límites del manifiesto) cae en un nivel distinto: 1280 × 720, 4,96 (provincias); 1366 × 768, 5,1, y 1920 × 1080, unos 5,8 (municipios); 375 × 812, 3,9 (comunidades). La decisión 2 pide municipios: propuesta, que la tarea 38 fije el nivel inicial (zoom mínimo de 5 o franjas que dependan del ancho). Decidido (11-nov-2026, decisión del autor): provincias, con Canarias, hasta la tarea 38.
- **Tipo del 17:** D_IMVTIPLV, el de la línea principal del histórico y del esfuerzo del Banco de España; alternativa, el oficial a más de tres años (D_1T9H0000, TAE).
- **Renta del 17 en provincias, comunidades y España:** agregada de los municipios (`estimado`); alternativa, bajar la tabla 53689 del ADRH con las cifras publicadas (descarga no autorizada aún). Cortes del mapa del 17 (15; 20; 25; 30; 40): con la renta por hogar, la mediana municipal baja al 15,4 %. Decidido (11-nov-2026, decisión del autor): la renta publicada (tabla 53689) y, donde no la hay, provincia y comunidad `ausente` y España `estimado` (arriba, «Cambiado»).
- **Indicador 11:** también comunidad y España (cifras publicadas del mismo fichero); valor anual = cuarto trimestre; 2015–2025; sin cortes de mapa hasta tener los datos; la coherencia por superficie implícita con las escrituras del MIVAU se mantiene junto a la de Registradores.
- **`tipo_hipotecas`** sigue en la tabla del histórico (con su referencia del BOE), fuera de la página.
- **Mochila:** la comprobación usa la relación de España (las comunidades tienen poca muestra con doce meses); con la tolerancia por muestra, España avisa en 2019, 2020, 2022 y 2023 (hasta un 1,9 %): diferencia de fondo AEAT–ECV, no ruido. El intervalo no tiene en cuenta el efecto del diseño de la ECV (conglomerados).
- **Prórrogas:** formato supuesto (ninguna publicada aún); revisar con la primera.

### Añadido (10-nov-2026, tarea 37: indicadores de «entrar», solo por tramos)

- **Indicadores** (`R/derivados_entrar.R`, nuevo; solo con `PORTALES=TRUE`): superficie típica (alquiler mensual mediano / alquiler por m² mediano del SERPAVI, vivienda colectiva), brecha entre entrar y quedarse (oferta / alquiler por m² del SERPAVI, en comunidades, provincias y municipios, de 2015 a 2024), sueldo para entrar con la superficie típica y con 50 m², y barrera para entrar de la tartera, la mochila y el transistor con el ingreso del mismo año (`entrar_terminos()`, `entrar_calcular()`). Términos como los recibe la web; estado, el peor de sus términos (en la barrera, el de la oferta, o `ausente` sin ingreso); sin informe del portal o sin SERPAVI, `ausente`. Las cifras exactas no salen del pipeline: ni tabla larga, ni descargas, ni *release*.
- **Solo por tramos** (decisión 18): a la web solo llega el tramo de la brecha, un entero por territorio y año, en `web/datos/portales/entrar/`, dentro de la capa, con la entrada `entrar` de su manifiesto (`entrar_escribir_web()`, desde `portales_exportar_web()`). Seis tramos, con cortes en 1; 1,15; 1,35; 1,6 y 2 y los límites de la compuerta, 0,8 y 2,5, en los extremos (`inventario/entrar_tramos.csv`, nuevo): cada tramo abarca al menos un 15 %. El sueldo para entrar, el de 50 m² y la barrera no tienen tramos propios: con un juego por indicador, cada uno cortaría la oferta por otro sitio y juntos la acotarían mucho más que cualquiera de ellos. Son la brecha por una cifra pública de «quedarse», así que la web los calcula como intervalo desde el tramo (`web/js/entrar.js`, nuevo; en R, `entrar_intervalo()` y `entrar_llega()`), y la barrera se lee con los tramos de «¿te llega?» y «en el límite», también con el sueldo de «Tu ficha».
- **Compuerta** (con `PORTALES=TRUE`; objetivos `validacion_entrar` y `validacion_web_entrar`): de bloqueo, `entrar_tramos` (ancho mínimo; derivados sin cortes propios), `entrar_rango` (brechas fuera de 0,8–2,5), `entrar_estado`, `entrar_coherencia` (cada cifra exacta, dentro del intervalo de su tramo), `entrar_municipios` (256 en 2015 y 259 en 2024), `entrar_mediana` (cifras de la tarea 37, ±0,01), `entrar_mediana_rango` (2024, entre 1,30 y 1,40), `entrar_superficie` (77 m²) y `web_entrar` (ida y vuelta de los tramos; ningún valor que no sea un tramo); de aviso, `entrar_rango_detalle` (cada brecha de 2 o más: 17 cifras municipales) y `entrar_ipva`, el de la tarea 36 (provincias donde la oferta crece de 2021 a 2024 más del doble que los contratos nuevos del IPVA, con sus variaciones anuales encadenadas: 7 de 47).
- **Web:** `unirCapas()` pasa la entrada `entrar` de la capa a `m.entrar`. La interfaz es de las tareas 38 y 39.
- **Pruebas:** `test-entrar.R` y `pruebas/web/entrar.test.mjs`, con los mismos casos inventados (`pruebas/datos/entrar_inventado.json`): R y la página coinciden en el tramo, sus límites, los intervalos y «¿te llega?», y la página lee el fichero de tramos que escribe R.
- **Documentación:** nota (ES y EN), §1, §4.1 y §7.8; LEEME de `R/`, `inventario/`, `pruebas/` y `web/`; backlog, tarea 37; plan §11, pregunta 54.

### Por revisar (10-nov-2026, tarea 37; plan §11, pregunta 54)

- **Cortes de la brecha y ancho mínimo** (15 %): seis tramos, no siete (decisión 15), y todos los años hay un tramo con más del 35 % de los municipios (tarea 51). Sustituyen a las filas de la brecha de `inventario/cortes_web_niveles.csv`, de 0,05 de ancho, que delatarían la oferta.
- **Derivados como intervalo**, sin tramos propios ni mapa propio con tramos fijos; «Tu ficha» en «entrar», con el intervalo.
- **Tolerancia de `entrar_mediana`** (±0,01): la referencia divide por el SERPAVI a la precisión de la fuente; el pipeline, a un decimal, como la web.
- **Años sin SERPAVI** (2025 y 2026): hay oferta, pero no brecha; en la web, «entrar» llega hasta 2024.
- **Catálogo:** los tres indicadores no entran, por ahora, en los 23 de `inventario/indicadores.csv`; sus textos para la web, con las tareas 38 y 39.

## [0.4.0] · 10-nov-2026

Segunda publicación (decisión del autor, 10-nov-2026; plan §11, pregunta 42 revisada): lo hecho de F3 a F6 y las tareas 34 a 36 del backlog integrado, con el sitio descongelado. Sin la oferta de Idealista: su capa sale apagada y la web la anuncia «próximamente» (selector del mapa y familia «entrar» en la portada) hasta que Idealista autorice publicarla (pregunta 52). Los derivados de la oferta saldrán solo por tramos. Release `v0.4.0` (datos y código del commit `e04c643`); contra el sitio publicado, la prueba en el navegador (`comprobar_web_navegador()`: 300 secciones en todos los años, fichas, portada y redirecciones) da 0 en sus 39 comprobaciones. Las cifras de Idealista ya citadas en la documentación y en la compuerta (una docena) se quedan en el repositorio con su fuente; no entra ninguna más.

### Añadido (10-nov-2026, tarea 35: oferta de Idealista en el pipeline)

- **Conversor de Idealista** (`R/fuente_portales.R`): con `PORTALES=TRUE`, la extracción del autor de los informes de alquiler de la sala de prensa (`datos/brutos/portales/idealista/`, fuera de git; de cada operación, la más reciente) pasa al formato de la capa, casada por dirección con `inventario/portales_idealista_territorios.csv` (`idealista_convertir()`). El formato admite ahora los niveles `nacional`, `ccaa`, `provincia`, `municipio`, `zona` y `localidad`, con una columna `zona`; la venta y Fotocasa caben en él, sin datos (v1.1). Los barrios no se leen (decisión 16). Siguen valiendo los CSV manuales en el formato de la capa.
- **Valor anual** (`anualizar_portales()`): la media de los meses publicados, con 9 como mínimo (con menos, `ausente`), redondeada a dos decimales con los empates hacia arriba (`portales_redondear()`: 7,575 da 7,58, que `sprintf()` dejaría en 7,57); si el portal publica una cifra anual, manda esa. **Deja de usarse el último mes del año.**
- **Cifras** (extracción del 10-nov-2026; 136.816 cifras mensuales, 2006–2026): España, 7,58 €/m² en 2015 y 13,06 en 2024; 14,95 en 2026 (media de enero a octubre). Con dato: España, 51 provincias todos los años, 19 comunidades (18 cuando Ceuta no llega a 9 meses: 2020–2024 y 2026) y 262 municipios en 2015, 259 en 2024 y 255 en 2026. Zonas y localidades con algún dato desde 2015: 441 y 7, en 150 municipios.
- **Solo web** (backlog, decisión 3): la capa ya no entra en la tabla larga (`larga_portales` sale de `tabla_larga`): encenderla o apagarla no invalida `tabla_larga` ni lo que cuelga de ella. Se exporta a su carpeta, `web/datos/portales/` (`R/web_portales.R`, `portales_exportar_web()`): manifiesto propio, valores de España, comunidades, provincias y municipios de 2015 a 2026 con los índices generales, el enlace al informe de cada cifra (`enlaces/`) y las zonas y localidades por municipio, sin geometría (`zonas/`, para la tarea 38). Apagada, solo un manifiesto vacío (`portales_apagar_web()`).
- **Web:** `cargarManifiesto()` suma las series y mapas de la capa encendida al manifiesto general (`unirCapas()`, sin pisar claves). El CSV de un dato privado de oferta no se ofrece (`descargaPermitida()`, aviso `interfaz.exportar.privado` en ES y EN); la imagen PNG sí, con su etiqueta. Indicador 13 con dos decimales (`escala_web` 100).
- **Compuerta** (bloqueo, con `PORTALES=TRUE`): `portales_*` ampliadas a los niveles nuevos y a la zona; nuevas `portales_idealista_casados` (correspondencia completa), `portales_idealista_espana` (7,58 y 13,06, ±0,005), `portales_idealista_municipios` (278 de 286 con serie desde 2015 o antes) y `web_portales` (ida y vuelta de `web/datos/portales/`, objetivo `validacion_web_portales`). Sin meses duplicados (`portales_repetidas`).
- **Publicación:** `empaquetar_publicacion()` deja `datos/portales/` fuera de `datos_web.tar.gz` y se detiene si el paquete llevara la capa (comprobación `sin_portales`: el `.tar.gz`, el manifiesto y la tabla larga). El flujo de Pages rechaza un `.tar.gz` con `datos/portales/` y monta el sitio con la capa apagada. Cómo llevar la capa al sitio queda propuesto en `docs/publicacion.md` («Capa de portales»).
- **Condiciones de uso** (fila `portales` de `inventario/fuentes.csv`): condiciones generales de Idealista (30-abr-2025) y nota de metodología de sus informes de precios (30-jul-2026), leídas el 10-nov-2026.
- **Inventario:** filas `portales` (`fuentes.csv`), 13 (`indicadores.csv`: cálculo, niveles, notas y `escala_web`) y cuatro comprobaciones nuevas en `referencias_validacion.csv`. Nota metodológica (ES y EN): §2, §4, §7.8, §8 y §9.
- **Pruebas:** `test-portales.R` reescrita con una extracción inventada de Idealista (`pruebas/datos/idealista/`, `pruebas/datos/portales_idealista_territorios.csv`) y la muestra manual ampliada; `test-publicar.R`, el paquete sin la capa; `pruebas/web/portales.test.mjs` (nueva) y `municipal.test.mjs`.

### Por revisar (10-nov-2026, tarea 35; plan §11, pregunta 52)

- **Condiciones de Idealista.** Sus condiciones generales prohíben, sin permiso expreso y por escrito, copiar su información con robots o «proceso manual», incorporar su contenido a otro sitio web y enlazar en profundidad (§4, §8.1 y §12); la nota de metodología de los informes solo pide citar la fuente. Propuesta: pedir autorización escrita al equipo de comunicación antes de publicar la capa y los enlaces a cada informe.
- **Publicación de la capa:** propuesta en `docs/publicacion.md` (fichero aparte en un release en borrador); hasta decidirlo, el sitio la lleva apagada.
- **Localidades:** las ocho con un solo municipio salen como zonas de su municipio; La Alcaidesa y La Manga del Mar Menor, sin exportar.
- **Dos decimales** en la web para la media anual, y estado `dato` también con 9 a 11 meses (solo el número de meses mínimo está decidido).
- **El año en curso** (2026, de enero a octubre) entra como un año más; la web dice hasta qué mes llega (`ultimo_mes`).
- **Metodología de julio de 2026:** Idealista dice que la aplicó hacia atrás donde hacía falta, sin decir desde cuándo; si no fuera a toda la serie, habría una ruptura en julio de 2026 que anotar en `inventario/rupturas.csv`.
- **Enlace al informe en la ficha:** exportado, aún sin mostrar (tarea 38), a la espera de la autorización.

### Añadido (10-nov-2026, tarea 36: índice del INE con contratos nuevos y existentes)

- **Descargas** (autorizadas por el autor; `descargar_con_cache()`, CSV de jaxiT3): tablas 59004 (España y comunidades; 29.648 bytes) y 59005 (provincias; 76.407 bytes) del IPVA, por antigüedad del contrato, de 2021 a 2024, en índice y en variación anual, desde `https://www.ine.es/jaxiT3/files/t/es/csv_bdsc/59004.csv?nocab=1` y `https://www.ine.es/jaxiT3/files/t/es/csv_bdsc/59005.csv?nocab=1`, a `datos/brutos/ine_ipva/`. Ninguna serie cortada ni cifra «..».
- **Indicador 10 con el corte `contrato`** (grupos `nuevo` y `existente`): variación anual publicada en España, 17 comunidades y 48 provincias, de 2021 a 2024 (528 filas; `ine_ipva` pasa de 11.910 a 12.438, y la tabla larga, a 11.483.367 filas; nota, §9.1). El total sigue saliendo de las cuatro tablas generales. `TABLAS_IPVA` lleva las dos tablas nuevas; `leer_ine_ipva()` lee la columna de antigüedad del contrato (`ipva_grupo_contrato()`) y `armonizar_ine_ipva()` toma cada grupo de su tabla. Sin mapa: la exportación web no lleva el corte.
- **Vocabulario:** corte `contrato` («Antigüedad del contrato de alquiler (IPVA)» / «Age of the rental contract (IPVA)») y sus grupos `nuevo` y `existente`, en ES y EN.
- **Compuerta** (`comprobar_ine_ipva()`, `validacion_ipva`): `ipva_contrato` (bloqueo), las 12 cifras de España de la tabla 59004 del backlog, todas iguales (índice, nuevos 114,871 y 137,041, existentes 112,229 y 120,637, total 112,694 y 122,920; variación, nuevos y existentes 3,5 y 1,2 % en 2021, 5,3 y 2,1 % en 2022, 8,8 y 2,8 % en 2024); `ipva_contrato_enlace` (bloqueo), la variación de 2021 de cada grupo frente a la recalculada con su índice y el índice general de 2020 (diferencia máxima, 0,049 puntos); `ipva_tablas` compara también comunidades y provincias entre la tabla general y la de contratos, y los contratos de España entre la 59004 y la 59005 (sin diferencias); `ipva_variacion` cubre las dos tablas nuevas (0,050 puntos como máximo).
- **Lo que dice el INE** (proyecto técnico del IPVA, junio de 2023): contrato nuevo es el que tiene como año de contrato el de referencia (fecha del contrato de las bases de la AEAT, desde 2019); los demás, existentes. Los índices publicados están en base 2015 = 100, encadenados año a año; el documento no dice cómo se enlaza el desglose por contrato, que empieza en 2021, pero las cifras de las tablas muestran que parte del índice general de 2020. Nota metodológica (ES y EN), §7.7.
- **Inventario:** las dos tablas en la fila `ine_ipva` de `inventario/fuentes.csv`; dos comprobaciones nuevas (`ipva_contrato` e `ipva_contrato_enlace`) y dos ampliadas (`ipva_variacion` e `ipva_tablas`) en `inventario/referencias_validacion.csv`; nota del indicador 10 en `inventario/indicadores.csv`.

### Por revisar (10-nov-2026, tarea 36)

- **Familia de alquiler por corte.** Los contratos nuevos son de la familia «entrar» (decisión 1), pero `familia_alquiler` es una columna por indicador y el 10 sigue en `quedarse`. Propuesta: admitir en esa columna la sintaxis de `cortes_web`, `quedarse|nuevo=entrar` (familia general y, tras «|», la de cada grupo), y que la web y el diccionario de datos la lean cuando el corte tenga mapa o ficha. Hoy solo va anotado en `notas` del indicador 10; la web no cambia (plan §11, pregunta 53).
- **Para la tarea 37:** el aviso de provincias donde la oferta crece más del doble que los contratos nuevos necesita los datos de Idealista (tarea 35). Con la tabla 59005 entera, las 48 provincias tienen ya la serie de contratos nuevos de 2021 a 2024 (el contraste del backlog usaba 31).

### Cambiado (10-nov-2026, tarea 34: pregunta rectora y dos familias; plan v0.45)

- **Indicador 15:** «Peso del alquiler en el ingreso» («Rent share of income»), con el código `peso_alquiler_ingreso` en lugar de `barrera_acceso` en la tabla larga, el R, la web y los diccionarios (decisión del autor, 10-nov-2026). Mide el alquiler de los contratos vigentes, no el precio de entrar hoy. Quien use la tabla larga del `v0.1.0` encuentra allí el código antiguo.
- **Familia C:** «Esfuerzo» («Burden»), sin «acceso». El indicador 14 dice que mide la vulnerabilidad de quien ya vive allí, «no lo que cuesta entrar».
- **Familias de alquiler:** columna `familia_alquiler` en `inventario/indicadores.csv` (`quedarse` en los indicadores del SERPAVI y el IPVA; `entrar` en el 13) y grupo `familia_alquiler` en `inventario/vocabulario.csv` («Quedarse» / «Staying», «Entrar» / «Moving in»). El manifiesto de la web lleva `familia` en cada mapa de alquiler, y el diccionario de la página «Datos», la familia de alquiler tras la familia.
- **Portada:** el gancho («¿A quién le queda sueldo después de pagar la vivienda?») en el centro del tablero, con la pregunta, las familias y su lectura literal («quien ya vive de alquiler», «quien busca piso hoy») debajo; el dicho, al pie. El tablero pasa a una columna por debajo de 1.160 px (antes, 1.040), porque el centro ya no cabía; arreglado también el orden del buscador entre 700 y 760 px.
- **Leyenda:** bajo el título, la familia del mapa y su lectura literal («Quedarse · quien ya vive de alquiler»); en «¿te llega?», siempre «quedarse».
- **Euros que quedan:** en «¿te llega?», la ficha de sección y la de territorio dan, bajo el porcentaje, los euros que quedan al mes (ingreso de la ficha menos alquiler, los dos redondeados al euro), o los que faltan; también en la tabla de evolución. Es una resta, no un umbral de suficiencia: la nota lo dice (§6.1).
- **Nota metodológica (ES y EN):** §1 con las dos familias; el 15, «peso del alquiler en el ingreso» en todas sus tablas y textos.
- **Prueba:** `test-familias-alquiler.R` comprueba que ningún texto del inventario, de los diccionarios, de las páginas de la web ni de la nota llama «acceso» o «barrera» a una cifra del SERPAVI; `pruebas/web/familias.test.mjs` (12 pruebas), la resta, la leyenda y la portada.

### Añadido (10-nov-2026, pregunta nueva y oferta de Idealista)

- Pregunta rectora nueva en el plan, la nota (ES y EN), el README y los diccionarios (`sitio.gancho`, `sitio.lema`, `sitio.familias`).
- `inventario/portales_idealista_territorios.csv`: los 816 territorios de los informes de alquiler de Idealista, con su código del INE (286 municipios, donde vive el 59,3 % de la población; Ceuta, solo como comunidad).
- `docs/metodo_corto.md`: borrador del método en dos páginas, con la tabla de licencias.
- `docs/backlog.md`: tablas del INE con contratos nuevos (59004 y 59005), contraste con la oferta, cifras de referencia de la brecha entre entrar y quedarse, tramos calculados del indicador 14 y lectura de la metodología del SERPAVI de 18-mar-2026.

### Decidido (10-nov-2026, backlog integrado y tramos de color; plan v0.44)

- **Mapa inicial de «Entrar»** (51): la brecha entre oferta y parque; los sueldos para entrar, en la ficha.
- **Indicador 14**, fuera del selector del mapa; **indicador 15**, «Peso del alquiler en el ingreso».
- **Tramos de color:** cortes fijos entre años, tres juegos por escala y siete tramos. Propuesta en `inventario/cortes_web_niveles.csv`.
- **Lectura externa:** dos lectores. **Pensionista:** media con aviso.
- **Barrios de Idealista**, fuera de la v1.0; las zonas siguen en la ficha del municipio.

### Decidido (10-nov-2026, entrar y quedarse; plan v0.43)

- **Dos familias** (50): «Quedarse» (parque alquilado, SERPAVI) y «Entrar» (oferta de Idealista e IPVA de contratos nuevos), sin mezclarlas; pregunta rectora reformulada; mapa inicial de «Entrar» por municipio.
- **Sueldo necesario** con dos cifras: alquiler mediano real y mínimo teórico de 50 m².
- **Idealista**, solo en la web; el alquiler de oferta vuelve a la v1.0 (se revierte la 49).
- **Backlog integrado** hacia la v1.0: `docs/backlog.md` (tareas 33–61); `docs/backlog_f0.md` queda como histórico.

### Decidido (10-nov-2026, revisión de las preguntas abiertas 43–48; plan v0.42)

- **Indicador 11** (45): Registradores (Estadística Registral Inmobiliaria, ODbL) en lugar del Notariado, a escala de municipio y sin mezclar fuentes.
- **Mochila de 2015–2018** (44): `estimado`, con comprobación con la ECV.
- **Resto** (43–48): según el plan, §11; tareas en el backlog (32). Criterio de F6: el calendario «avisa».
- **Corte de la v1.0** (49): los datos de portales (indicador 13 y banda SERPAVI–oferta) pasan a la v1.1; la v1.0 no depende de datos de terceros.

### Añadido (10-nov-2026, F6: la vivienda como problema en la máquina del tiempo)

- `historico.html`: bloque «La vivienda como problema (CIS)», tras las series del histórico y en el mismo eje de años desde 1987: España y personal, mensual desde 2014, con la línea cortada en los 15 y 13 meses sin dato (agosto no cuenta: no hay barómetro) y los meses sueltos como punto; globo con el mes, las dos cifras, el estudio y las entrevistas; lectura generada (primer dato, máximo, último y meses sin dato); cita del CIS con su licencia (CC BY 4.0), advertencia «opinión, no registro» y tabla de cifras. Sin `datos/cis_vivienda.json`, el bloque dice que no hay datos.
- Los seis gráficos de la página se leen también con el teclado (Tab, flechas, Inicio, Fin y Escape).
- La compuerta `cis_vivienda_web` comprueba también el estudio y las entrevistas de cada mes.
- Nota metodológica, §7.10: la página ya muestra la serie; el máximo de octubre de 2026 es 55,7 % (no 55,6).

### Añadido (10-nov-2026, F6: CIS y calendario de fuentes; tarea 31; plan v0.41)

- La vivienda como problema (CIS): % de entrevistados que cita la vivienda entre los tres principales problemas de España y entre los que más le afectan personalmente, por barómetro mensual, de enero de 2014 a octubre de 2026 (126 y 128 meses; del 1,5 al 55,7 % en España). Fuente abierta y sin registro: tabulaciones en XLSX (desde febrero de 2025) y resultados en HTML (2014–enero de 2025) de cada barómetro (`R/fuente_cis_barometros.R`). Tabla propia, fuera de la tabla larga, y `datos/cis_vivienda.json` para la página del histórico, que la muestra. Compuerta `validacion_cis` con las notas de prensa del CIS (cinco cifras exactas) y `validacion_web_cis`.
- Calendario de fuentes (`inventario/calendario_fuentes.csv`, 27 fuentes; `R/calendario_fuentes.R`): qué fuentes tocan a una fecha, objetivo `fuentes_pendientes`, que avisa cuando cambia ese conjunto, renovación con `cal_actualizar()` y `cal_restaurar()` (reversibles; nada se renueva solo ni en el repositorio remoto) y compuerta `validacion_calendario`. Procedimiento en `docs/actualizacion.md`. El objetivo del CIS (`cis_estudios`) se vuelve a ejecutar solo cuando toca un barómetro nuevo.
- Nota metodológica: §7.10 (CIS) y §9.3 (calendario), en castellano e inglés.
- Descargas (10-nov-2026, CIS): páginas de los barómetros de 2008 a 2026 (solo su JSON-LD, 5,9 MB) y resultados de 2014 a 2026 (59 MB), con pausas entre peticiones y respetando `robots.txt`.

### Decidido (10-nov-2026, F6: CIS y calendario)

- Condiciones del CIS: reutilización libre citando la fuente, sin desnaturalizarla ni atribuirle carácter oficial (Ley 37/2007); CC BY 4.0 en los metadatos de cada estudio (verificado el 10-nov-2026). No se usan el catálogo de series (protegido frente a accesos automatizados) ni los datos que excluye `robots.txt`. Los microdatos, que darían el dato por comunidad, piden un formulario con aceptación de condiciones: quedan para el autor.
- Por revisar (plan §11, pregunta 48): serie desde 2014 con huecos (julio de 2014 y cinco meses de 2025 solo en PDF); abril y mayo de 2020 fuera (sin la categoría); una nota de prensa sin su mes pasa a la alerta de cobertura; la señal del calendario salta cuando cambia lo que toca; nada se renueva solo.

### Añadido (10-nov-2026, F6: módulo histórico, «máquina del tiempo»; tarea 30; plan v0.40)

- Módulo histórico en una tabla propia, no en la tabla larga (`historico`, `datos/intermedios/historico.parquet`, 3.704 filas; `R/historico.R`): años de renta y esfuerzo teórico sin deducciones del Banco de España, trimestrales desde el primer trimestre de 1987 (`R/fuente_bde.R`); tipos oficiales de referencia del mercado hipotecario, mensuales (tipo medio de las hipotecas a más de tres años, desde noviembre de 1990, y MIBOR a un año, desde 1987); valor tasado del MIVAU desde 1995, de España y las comunidades (lectura de F4), y sueldo bruto medio por asalariado de la Contabilidad Nacional del INE, 1995–2025 (`R/fuente_ine_cne.R`).
- Compuerta del módulo: `hist_series`, `hist_publicadas` (tabla en PDF del Banco de España del 5-nov-2026 y BOE de agosto de 2026), `hist_publicadas_enteras`, `hist_prensa`, `hist_fechas`, `hist_valor_tasado_bde` (el valor tasado del MIVAU es igual al que reproduce el Banco de España en 126 trimestres), `hist_valor_tasado_ccaa` (alerta: 15 trimestres de 1995–2013, de la fuente), `hist_salarios_suma` y `web_historico`. Fechas clave y cifras publicadas en `inventario/historico_fechas.csv` e `inventario/historico_referencias.csv`; rupturas `bde_mibor_euribor_1999` y `bde_tipo_circular_2003`.
- Página «Máquina del tiempo» (`web/historico.html`; datos en `datos/historico/historico.json`, `R/web_historico.R`), en castellano e inglés: cinco gráficos con el mismo eje de años, fechas clave, lectura sin valoraciones, tablas y el valor tasado por comunidad. Entrada al final del menú de todas las páginas; la casilla «Sube el euríbor» de la portada lleva a sus tipos.
- Descargas comprobadas enteras, con reintento, en los lectores del módulo: la tabla 71129 del INE llegó cortada sin error.
- Nota metodológica: §7.9 y nueve filas en §4.1, en los dos idiomas.
- Descargas (10-nov-2026, fuentes oficiales del plan): tablas `si_1_5` y `be1901` del Banco de España (0,45 MB) y tablas 71129 y 71133 de la Contabilidad Nacional del INE (11,5 MB).

### Decidido (10-nov-2026, F6: módulo histórico)

- Reutilización de las estadísticas del Banco de España verificada (términos de uso): permitida sin alterar contenido ni metadatos, citando «Elaboración propia con datos extraídos del sitio web del Banco de España (www.bde.es)» y la fecha de actualización, y sin sugerir su participación.
- Cifras del Banco de España del plan, contrastadas con la serie: 1987, menos de tres años solo en el primer trimestre (2,90); máximo de 9,46 en el tercer trimestre de 2007 (la prensa daba 9,45); máximo del esfuerzo, 72,47 % en el segundo trimestre de 1990. No coincide la de 7,6 años en 2023: la media de 2023 es 7,1 (7,6 es la de 2025). Corregidas en el plan (§2.5 y §10.2).
- Por revisar (plan §11, pregunta 47): tabla propia del módulo; solo el esfuerzo sin deducciones; tipos de referencia oficiales; sueldo de la Contabilidad Nacional; valor tasado trimestral; fechas clave; casilla «Sube el euríbor».

### Añadido (10-nov-2026, F5: presión; tarea 29; plan v0.39)

- Indicador 20, zona de mercado residencial tensionado declarada (`R/fuente_zonas_tensionadas.R`): las 10 resoluciones trimestrales del MIVAU en el BOE (Ley 12/2023, art. 18), de marzo de 2024 a noviembre de 2026, en `inventario/zonas_tensionadas.csv` (321 filas, 320 municipios: Cataluña 271, Navarra 21, País Vasco 21, Asturias 5 y Galicia 2; 8 declaraciones de una parte del municipio). Compuerta `validacion_zonas_tensionadas` contra el XML de cada resolución. En la tabla larga, los 8.131 municipios de 2024 a 2026 con la situación a 31 de diciembre (2 todo el municipio, 1 una parte, 0 ninguna): 271, 304 y 320 declarados. Tabla larga: 11.482.839 filas (+24.393).
- Indicador 13, capa desmontable de precios de oferta de los portales (`R/fuente_portales.R`), sin datos reales: con `PORTALES=TRUE`, CSV manuales de los informes agregados de las salas de prensa en `datos/brutos/portales/` (formato en el fichero), compuerta `portales_*` y corte `oferta_privada`; etiqueta «dato privado de oferta» en el mapa, la leyenda, la ficha, el CSV y el PNG. Apagada (por defecto), la tabla larga y la web quedan como sin capa. Probada en los dos sentidos con datos inventados (`pruebas/datos/`, `test-portales.R`).
- Web: mapas sin sección (`nivel_minimo` en el manifiesto: los municipios a toda escala y las secciones apagadas), mapas de categorías (`categorias`) y por grupo; ficha del municipio con sus declaraciones de zona tensionada (`datos/zonas_tensionadas.json`, compuerta `web_zonas_tensionadas`). Mapas de F4 conectados (10, 12, 16 y 17), con cortes por revisar.
- Pruebas: `test-zonas-tensionadas.R`, `test-portales.R`, `pruebas/web/municipal.test.mjs` y `navegador_municipal` en `comprobar_web_navegador()` (39 filas, todas a 0).
- Código reaprovechado: normalización de nombres de municipio de un script propio anterior de zonas tensionadas (10-nov-2026).
- Descargas (10-nov-2026, BOE): XML de las 10 resoluciones (138 KB) y sumarios diarios del BOE para localizarlas (unos 362 MB en dos barridos, borrados).

### Decidido (10-nov-2026, F5: presión)

- La fuente del 20 son las resoluciones del MIVAU en el BOE (art. 18.2.d), que recogen las declaraciones de las comunidades con su enlace; vigencia de tres años desde el día siguiente a la publicación.
- Por revisar (plan §11, pregunta 46): situación a 31 de diciembre; ámbitos parciales pintados en todo el municipio con su categoría; sin solicitudes denegadas; formato de la capa de portales y un mapa por operación y portal; decimales del valor tasado y de los años de salario; cortes de los mapas de F4.

### Añadido (10-nov-2026, F4: compraventa; tarea 28; plan v0.38)

- Indicador 10, variación anual del alquiler (IPVA del INE; `R/fuente_ine_ipva.R`): la cifra publicada, en total, de 2015 a 2024, de España a los distritos de las capitales (17 comunidades, 48 provincias, 718 municipios y 407 distritos; sin País Vasco ni Navarra). 11.910 filas. Compuerta `validacion_ipva`.
- Indicador 12, valor tasado de la vivienda libre (MIVAU; `R/fuente_mivau_valor_tasado.R`), del boletín estadístico en línea del Ministerio: año = media de los cuatro trimestres ponderada por las tasaciones, 2015–2025, de España a los 306 municipios de más de 25.000 habitantes. Nombres del Ministerio casados con el INE (`inventario/nombres_mivau.csv`). 4.048 filas. Compuerta `validacion_valor_tasado`.
- Indicadores 16 (años de salario para comprar) y 17 (esfuerzo hipotecario teórico), con 80 m², el salario medio de la AEAT del mismo año (indicador 7) y, en el 17, el tipo medio de las hipotecas sobre viviendas del INE (`R/fuente_ine_hipotecas.R`, `R/derivados_compraventa.R`), 2015–2024. España, 2024: 6,1 años y 28,7 %. Compuerta `validacion_derivados_compraventa`.
- Compuerta de coherencia entre tasación y escrituras ante notario (transacciones inmobiliarias del MIVAU): superficie implícita de España entre 91,8 y 106,1 m² (2015–2025). `validacion_coherencia_compraventa`.
- Tabla de paso código postal ↔ municipio desde el callejero de enero de 2021: `geo/codigos_postales_2021.csv` (11.046 códigos postales; `R/geo_codigos_postales.R`; compuerta `validacion_cp_municipio`).
- Tabla larga: 11.458.446 filas (+23.298 de F4).
- Código reaprovechado: lectura de las hojas del valor tasado de un proyecto propio anterior (10-nov-2026).
- Descargas (10-nov-2026, fuentes oficiales del plan): tablas del IPVA y de hipotecas del INE (2,2 MB) y cuatro ficheros del boletín del MIVAU (4,6 MB).

### Decidido (10-nov-2026, F4: compraventa)

- El Notariado no permite reutilizar sus cifras (solo uso personal, sin autorización expresa; términos y aviso legal consultados el 9 y el 10-nov-2026): el indicador 11 queda fuera y el atlas no descarga sus datos. Las escrituras entran por la estadística de transacciones del MIVAU, solo para la compuerta de coherencia.
- Por revisar (plan §11, pregunta 45): año del valor tasado ponderado por tasaciones; 16 y 17 con el salario de la AEAT; tipo medio del INE; pesos de la tabla código postal ↔ municipio; mapas de F4 con el municipio como nivel más fino.

### Añadido (10-nov-2026, F3: salarios; tarea 27; plan v0.37)

- Indicador 7, salario medio anual por asalariado (AEAT, *Mercado de trabajo y pensiones*), en total y de 26 a 35 años (grupo `Y26-35`), por provincia, comunidad y España, de 2011 a 2024, en la tabla larga (`larga_salarios`, 2.016 filas; `R/fuente_aeat_salarios.R`). País Vasco y Navarra, `ausente`: la AEAT no los cubre y, de las haciendas forales, solo Gipuzkoa publica una cifra comparable, en PDF. Compuerta: `aeat_provincia`, `aeat_salarios_cobertura`, `aeat_salarios_suma` y `aeat_salarios_media` (bloqueo).
- Mochila de 2015 a 2024 con el método en cinco pasos: salario medio de 26 a 35 años de la provincia × relación mediana/media del SME de su comunidad y año (de 2015 a 2018, la de 2019), a neto con la cotización y la retención de cada año, y control con la ECV de cada año (olas de 2016 a 2025). De 920 € netos al mes (2015) a 1.330 € (2024), media de las provincias; la de 2024 no cambia. Compuertas `mochila_cobertura` (bloqueo) y `mochila_forma` (alerta). Barrera de la mochila (15) de 2015 a 2024 en la tabla larga (+494.955 filas); la web usa la mochila del año del alquiler.
- Percentil salarial del sueldo necesario: curvas de lo cobrado en el año por los asalariados de cada comunidad y de España (AEAT, tramos de salario por comunidad), netas en 12, de 2015 a 2024 (`R/percentil_salarial.R`, `datos/salarios.json`); la ficha lo da en el mapa del sueldo necesario («Percentil 84 de los salarios (Comunidad de Madrid, 2024; …)»), con la superficie y el umbral elegidos (`web/js/percentil.js`). Compuertas `percentil_cobertura`, `percentil_monotono`, `percentil_suma`, `percentil_limites` y `web_salarios` (bloqueo) y `percentil_media` (alerta).
- Descargas (10-nov-2026, fuentes oficiales del plan): tablas de la AEAT de 2011 a 2024 (≈ 32,5 MB, 985 páginas) y microdatos de la ECV de 2016 a 2022 (≈ 238 MB).

### Cambiado (10-nov-2026, F3: salarios)

- `leer_aeat_mercado()` lee también las ediciones de 2011 a 2014 (`aeat_sangria()`).
- `R/ficha_mochila.R`, con códigos del INE y año; las opciones A y C, como columnas de `mochila`. Las retenciones de la AEAT se leen una vez por año para el transistor y la mochila.
- Nota metodológica (castellano e inglés): §5.6 y §6.6 nuevas, §6.2 rehecha y al día §1, §2.1, §4.1, §4.2, §6.1, §7.4, §8, §9 y §10.

### Decidido (10-nov-2026, F3: salarios; por revisar por el autor, plan §11, pregunta 44)

- Percentil con lo cobrado en el año (tramos de salario de la AEAT, 2015–2024), no con el SME del módulo de año completo (2019–2024, sin quien no llega al SMI).
- El percentil sale como nota de la ficha, en el mapa del sueldo necesario, no en la leyenda; va en `datos/salarios.json`, no en la tabla larga.
- Grupo de edad `Y26-35`, el tramo que publica la AEAT; forales del indicador 7, `ausente`.
- Mochila de 2015 a 2018 con la relación mediana/media de 2019; `mochila_ecv` deja la tolerancia en ±15 % (avisa en 32 de 160 cifras, de olas antiguas); `percentil_suma` con ±10 asalariados.

### Añadido (10-nov-2026, portada y mapa por niveles; tareas 24–26; plan v0.36)

- **Portada** (`docs/especificacion_portada.md`): la raíz es el tablero y el mapa pasa a `mapa.html`. Los enlaces ya compartidos a la raíz con el estado de la vista o un sueldo se redirigen a `mapa.html` con la misma consulta y el mismo fragmento antes de pintar (`web/js/redireccion.js`); en todos los menús, «Mapa» va a `mapa.html` y el título a la portada (también en «Método» y «Datos», que ganan «Tu sueldo»). Centro con el dicho, «Tu sueldo» (el sueldo va al mapa tras «#», nunca en la consulta), buscador y «Tira el dado»; cinco fichas; 24 casillas desde `inventario/casillas_portada.csv` (13 activas, bandas por familia, nada propio de Monopoly; `escribir_casillas_portada()`); tres cartas con cifras de la tabla larga en `web/datos/portada.json` (`exportar_portada()`): sueldo necesario de la sección mediana en 2024, 1.217 € (de 700 a 2.117 € entre los percentiles 10 y 90); con el salario mínimo de 2024, el piso de 50 m² pasa del 30 % del ingreso en el 48,4 % de las secciones y del 40 % en el 24,7 %; sobrecarga de 2025, 26,8 % en el alquiler a precio de mercado y 7,2 % en total. Compuertas `portada_valores` y `portada_casillas` (bloqueo, `validacion_portada`).
- **Mapa por niveles** (tarea 26): comunidades (zoom < 4), provincias (4–5), municipios (5–7) y secciones, cada nivel con sus cifras publicadas y su clic; ficha de territorio con la cifra de su nivel o «sin dato en este nivel» (regla 1), evolución y comparador con los niveles que lo contienen; enlazable (`territorio=municipio:28079`). En comunidades, las fichas con ingreso provincial no tienen cifra. CSV también por comunidad. El buscador abre la ficha del municipio elegido.
- **Etiqueta al pasar el ratón** (tarea 25): municipio, distrito y código de la sección; nombre del municipio, la provincia o la comunidad y el del territorio superior. No sale con el dedo.
- **F3: 14 pagas y segundo sueldo en la ficha**: en el sueldo necesario, la paga en 14 pagas y lo de cada uno entre dos sueldos iguales; con «Tu ficha», el desglose de su ingreso.
- Pruebas: `pruebas/web/portada.test.mjs` y `pruebas/testthat/test-portada.R`; `comprobar_web_navegador()` abre el mapa en `mapa.html` y comprueba además la redirección, la portada en los dos idiomas con sus cartas, los destinos de las casillas, «Tu sueldo» desde la portada, el ancho de 375 px, la ficha de una comunidad, una provincia y un municipio frente a la tabla larga, y la etiqueta y el clic en cada escala (0 de 33 filas mal, en local).

### Decidido (10-nov-2026, portada; por revisar por el autor, plan §11, pregunta 43)

- `?idioma=en` solo no redirige: abre la portada en inglés. `#tu-sueldo` en la raíz sí redirige.
- `casillas_portada.csv` lleva `destino_en` para las anclas que cambian con el idioma.
- Casillas: «Compartir piso» abre el sueldo necesario de 70 m²; «Cobra la pensión», activa (el transistor ya tiene datos); «Mudanza» deja elegido el comparador con el municipio para la sección que se pulse.
- Franjas de zoom del mapa: comunidades < 4, provincias 4–5, municipios 5–7.

### Decidido (9-nov-2026, publicación; plan v0.35)

- **Sin releases hasta la v1.0** (decisión del autor): los cambios de F3 a F6 se acumulan y se publican juntos en la v1.0; v0.2 a v0.4 quedan como hitos internos del plan. El sitio sigue con los datos del `v0.1.0`. El paquete que se preparó para un `v0.1.1` (datos del commit `e0d5132`) no se publica.
- **Sitio congelado en la v0.1** (decisión del autor): el flujo de Pages solo se lanza a mano y monta una referencia fija (`ref`, por defecto el commit `cdd9892`) con los datos del último release; un push a `main` ya no publica. La página «Datos» vuelve con la v1.0.

### Decidido (9-nov-2026, portada y mapa; plan v0.34)

- **Portada** (tarea 24): el tablero completo en la raíz del sitio y el mapa en `mapa.html`, con redirección de los enlaces ya compartidos; antes de anunciar el sitio. Especificación: `docs/especificacion_portada.md`.
- **Mapa** (tareas 25 y 26): etiqueta con los nombres del territorio al pasar el ratón, y clic con ficha en las escalas de municipio, provincia y comunidad.

Tareas 20–23 (F3 y página «Datos»), hechas en paralelo el 9-nov-2026 con las decisiones del autor de ese día (plan v0.33). No habrá release con estos datos hasta la v1.0: el sitio publicado sigue con los del `v0.1.0`.

### Añadido (9-nov-2026, F3: tartera de 2015 a 2026 y transistor)

- Tartera con el SMI de cada año: `SMI_FICHAS` (`R/derivados.R`) va de 2015 a 2026, con la norma, el XML del BOE y la orden de cotización de cada año. 2021, media de sus dos cuantías ponderada por meses de vigencia (955 €; pregunta 18). Cotización del trabajador con contrato indefinido: 6,35 % hasta 2022 y, con el MEI, 6,45 % en 2023, 6,47 % en 2024, 6,48 % en 2025 y 6,50 % en 2026, citada de la orden de cotización de cada año sin bajarla (decisión del autor). Neto mensual en 12: de 708,65 € (2015) a 1.237,40 € (2024) y 1.331,91 € (2026). Compuerta `smi_boe` (bloqueo): las cuantías de 2015 a 2023 frente al XML del BOE de cada real decreto (`R/fuente_boe_smi.R`).
- Barrera de acceso (15) de la tartera con el alquiler del mismo año, de 2015 a 2024, en la tabla larga (antes, solo 2024). Mediana de las secciones: del 36,7 % en 2015 al 29,5 % en 2024.
- Ficha «transistor» (pensionista): pensión media de jubilación del INSS por provincia (total del sistema, sin Clases Pasivas), media de los 12 meses de cada año ponderada por el número de pensiones, de 2015 a 2024; × 14 pagas, menos la retención de la AEAT de quienes solo cobran pensiones, de su comunidad y año (País Vasco y Navarra, con la de España, como `estimado`), ÷ 12 (`R/fuente_inss_pensiones.R`, `R/ficha_transistor.R`, `inventario/provincias_inss.csv`). En 2024, de 1.198 € (Ourense) a 1.869 € (Bizkaia); media ponderada, 1.574 €. Compuertas de bloqueo `inss_cobertura`, `inss_suma` e `inss_media` (las provincias reproducen las cifras de comunidad y España del mismo Excel), `transistor_cobertura` y `transistor_retencion`. En `perfiles` y en la barrera de la tabla larga (2015–2024).
- Web: «¿te llega?» usa el ingreso de la ficha del año del alquiler (`perfiles.json`, campo `anios`; decisión del autor): la tartera y el transistor, el de cada año; la mochila, el de 2024, con el aviso de años distintos. La tartera cita el SMI vigente junto al del año, y la evolución de la ficha usa el ingreso de cada año. Ficha «Pensionista», en castellano e inglés, con la nota de vivienda en propiedad de los mayores de 65 años (89,1 %, ECV 2023).
- Descargas autorizadas por el autor (9-nov-2026): 120 Excel mensuales del INSS de 2015 a 2024 (≈ 9,6 MB) y la tabla de retenciones de la AEAT de 2015 a 2023 (1.458 páginas, ≈ 39 MB).

### Añadido (9-nov-2026, F3: indicadores 4–6 del ADRH)

- Indicadores 4 (peso de los salarios en la renta), 5 (población por debajo del 60 % de la mediana de la renta por unidad de consumo) y 6 (índice de Gini) en la tabla larga, 2015–2024, de la sección a España (`R/fuente_ine_adrh_distribucion.R`, `larga_adrh_distribucion`): 1.331.166 filas. Tablas 30825, 30829 y 37677 del ADRH (por sección, en CSV; 2,1 GB) y, nuevas en la edición de octubre de 2026, 53687, 53694 y 53688 (España, comunidades y provincias, casadas por nombre). El 4 y el 5 se llevan al seccionado de 2021 como medias ponderadas (renta bruta; población) y el 6, con la regla de medianas (decisión del autor). En 2024, la sección mediana tiene el 58,2 % de la renta en salarios, el 19,2 % de la población bajo el 60 % de la mediana y un Gini de 27,9; España, 60,0 %, 20,2 % y 31,9.
- Compuerta `validacion_adrh_distribucion`: cobertura de las 52 provincias en cada tabla, rango, suma de las cinco fuentes de ingreso, orden de los umbrales, sección = municipio en los municipios de una sola sección, y agregación a municipio y a provincia (siete de bloqueo y una alerta).
- Rupturas `adrh_umbral_mediana_2023`, `adrh_forales_distribucion` y `adrh_umbrales_secreto_2024`.
- Web: tres mapas nuevos (4–6), con cortes en `inventario/indicadores.csv`, un decimal y en el comparador; la exportación lleva también los indicadores con mapa que no son del núcleo de la v0.1.

### Añadido (9-nov-2026, página «Datos»; pregunta 37)

- Página «Datos» (`datos.html` y `data.html`), enlazada en el menú del mapa, de la sobrecarga y de «Método»: descarga de la tabla larga en Parquet con su tamaño, su suma SHA-256, la fecha y el commit de los datos y el enlace al release; licencias (CC BY-SA 4.0 y MIT), aviso de las geometrías NUTS de GISCO y cita (de `CITATION.cff`); cómo leerla en R (`arrow`) y en Python (`pandas` y `pyarrow`); modelo de datos; cobertura de cada indicador en el release; valores de las columnas y diccionario de los 23 indicadores y los 3 auxiliares de fiabilidad. Se genera en el flujo de Pages con pandoc, como «Método», desde `docs/datos.md` y `docs/data.md` (`web/herramientas/pagina_datos.mjs`, que rellena la descarga, la cita y la cobertura).
- Diccionario generado desde el inventario (`exportar_diccionario_datos()`, `R/web_pagina_datos.R`; objetivo `ficheros_diccionario_datos`): `docs/datos_diccionario.md` y `docs/data_dictionary.md`, con una prueba que los compara con el inventario.
- `version.json` lleva la cobertura de la tabla larga por indicador: filas, primer y último año, niveles y cortes (`cobertura_publicacion()`). Desde el próximo release.
- Pruebas: `test-pagina-datos.R` (diccionario, paridad de los textos, columnas, clave y tipos, y los ejemplos de R y de Python ejecutados contra una tabla inventada) y `pruebas/web/pagina_datos.test.mjs`.

### Añadido (9-nov-2026, nombres del suelo sin sección)

- Mapa: el suelo sin sección lleva el nombre y el tipo de la unidad administrativa del IGN donde el IGN la dibuja (condominios: facerías, parzonerías, ledanías, comunidades…). Fuente nueva `ign_au` (WFS INSPIRE del IGN, CC BY 4.0), en `R/fuente_ign_au.R`. Cada hueco del seccionado se cruza con las unidades que lo solapan en al menos 0,01 km² (`geo_nombrar_huecos()`): 57 de los 95 huecos y 1.176,5 de los 1.495 km², en 73 trozos. La capa `sin_seccion` lleva los huecos enteros, sin nombre, y encima los trozos con `nombre` y `tipo`, con su superficie y sus provincias. La ficha da el nombre literal del IGN, el tipo («Condominio: territorio de varios municipios») y la fuente, en castellano e inglés; fuera de los trozos sigue el texto genérico. Atribución del mapa base: «INE, IGN».
- Compuertas `mapa_base_nombres` y `mapa_base_nombres_dobles` (bloqueo); `mapa_base_huecos` (alerta) da también los huecos y los km² con nombre. El PMTiles pasa de 35,3 a 35,4 MB: va en el próximo release.

### Cambiado (9-nov-2026, tareas 20–23)

- `aeat_titulo()` y `aeat_menus()` leen también la maqueta de las ediciones de la AEAT hasta 2017 (filtros en el subtítulo y en menús desplegables, otros nombres de comunidad).
- `larga_derivados`: de 1.104.793 a 2.149.869 filas (barrera de la tartera de 2015 a 2023 y del transistor de 2015 a 2024).
- Plantilla de las páginas de texto (`web/herramientas/plantilla_documento.html`) con «Datos» en el menú, la página activa y el botón ES/EN por variables; metadatos de «Datos» en `datos_es.yaml` y `datos_en.yaml`. Flujo de Pages: el paso de las páginas de texto monta «Método» y «Datos» y para si «Datos» no enlaza la tabla larga. `documento.css`: los códigos de la primera columna de las tablas no se parten. Fuera el texto `interfaz.proximamente` de los diccionarios de la web.
- Nota metodológica (castellano e inglés): §5.5 nueva (distribución de la renta, 4–6), §6.3 rehecha (tabla del SMI de 2015 a 2026), §6.5 nueva (transistor) y al día los apartados de fuentes, estados, mapa base, cifras y volumen.
- Plan v0.33 (preguntas 37–41; 18, cerrada del todo) y guía.

### Decidido (9-nov-2026, tareas 20–23)

- **Fichas:** la web usa el SMI del año elegido, con el vigente como texto; la cotización de cada año se cita de su orden, sin bajarla; transistor como media anual de 12 meses, neto con la retención de los pensionistas.
- **Indicadores 4–6:** descargas en CSV (pregunta 38); huecos forales `ausente`, sin Eustat ni Nastat (39); el 4 y el 5, medias ponderadas al reproyectar, y el 6, regla de medianas (40); mapas ya en la web (41).
- **Página «Datos»** (37): pandoc, como «Método»; diccionario desde el pipeline; cobertura real por indicador en `version.json`.
- **Suelo sin sección:** nombres por trozos, donde el IGN dibuja la unidad, y no uno por hueco, que ponía un nombre equivocado en parte de 6 huecos; nombres literales del IGN, también los siete de Burgos con identificadores de cinco cifras, que no son códigos de municipio del INE; tipo «condominio», el del mapa político del IGN.
- `eustat_nastat`, descartada como fuente.

## [0.1.0] · 9-nov-2026

Primera publicación: release `v0.1.0` (datos de la pasada del commit `573dbf6`) y web en GitHub Pages, https://gastiaso.github.io/de-renta-en-renta/. Lleva el mapa por sección censal y la sección europea de sobrecarga en un solo sitio (no hubo v0.0 aparte). Contra el sitio publicado pasan la prueba en el navegador (`comprobar_web_navegador()`: seis fichas y 300 secciones en los 10 años, sin errores), el mapa base se sirve por rangos y el Parquet de la tabla larga se baja con su suma. La etiqueta `v0.1.0` apunta al commit `573dbf6`; la prueba en el navegador, el paquete y la documentación de la publicación entraron justo después (`38d6870` y `fc7461c`), sin cambiar los datos ni la web.

### Cambiado (9-nov-2026, al publicar)

- Documentación al día con la v0.1 publicada (plan v0.32): README, `CITATION.cff` (versión 0.1.0, fecha y direcciones), guía, backlog, nota metodológica y `docs/publicacion.md`, donde la comprobación de rangos del PMTiles pasa a hacerse con un `GET` (con `HEAD`, GitHub responde `200` aunque sirva por rangos).

### Añadido (9-nov-2026, primer release)

- Prueba de la web en un navegador (`comprobar_web_navegador()`, `R/web_navegador.R`; `pruebas/testthat/test-navegador.R`): con `chromote`, Chrome sin ventana abre la página (en local, con `node web/servir.mjs`, o ya publicada), recalcula con sus propios módulos el sueldo necesario de una muestra de secciones en todos los años y lee sus contratos y su margen, abre seis fichas (con mediana, con pocos contratos, en secreto, con 0 contratos y «¿te llega?» en el límite y lejos de él) y lo compara con la tabla larga, sin errores de JavaScript ni de carga. Pasa en local.
- Paquete del release `v0.1.0` en `publicacion/` (fuera de git): datos de la web (15,8 MB comprimidos), mapa base (35,3 MB), tabla larga (36,9 MB), `version.json` y `SHA256SUMS`, de la pasada del commit `573dbf6`. El sitio publicado ocupará 167,3 MB en 9.251 ficheros.

### Añadido (9-nov-2026, tarea 19: contratos y margen del alquiler; plan v0.31)

- Tres indicadores auxiliares en `inventario/indicadores.csv` (columna nueva `auxiliar_de`, sin número ni mapa): `contratos_alquiler`, el recuento de testigos del SERPAVI de cada mediana, con 0 como dato y también España; `margen_alquiler_mes` y `margen_alquiler_m2`, el margen aproximado de la mediana, 0,929 × (P75 − P25) / (P50 × √n), solo donde hay mediana (`margen_mediana()`, `armonizar_fiabilidad_serpavi()`). `larga_serpavi` pasa de 3.932.340 a 5.898.530 filas, y la tabla larga, a 8.561.935.
- Compuerta de la fiabilidad (`comprobar_fiabilidad_serpavi()`, `validacion_fiabilidad`, antes de la tabla larga): `contratos_mediana` (regla de secreto entre mediana y contratos; 0 casos) y `contratos_suma` (secciones sumadas a provincia y a España; pasan las 1.080 cifras), de bloqueo, y `margen_rango` (margen de las secciones fuera del 1–40 %), de alerta: avisa en 2.414 secciones y años, casi todas de vivienda unifamiliar.
- Web: cada serie del alquiler lleva en el manifiesto sus series de `fiabilidad`, y el manifiesto, `umbral_pocos_contratos` (30). La ficha da «Mediana de N contratos · margen aproximado ±X %», la marca «pocos contratos», el intervalo del sueldo necesario y de los mapas del alquiler, el aviso «en el límite entre dos tramos» en «¿te llega?», «sin contratos de alquiler de pisos registrados» en lugar de «sin dato» con 0 contratos y, sin mediana, un contexto rotulado que no se pinta (`web/js/fiabilidad.js`). El CSV lleva `contratos` y `margen_pct`. Las secciones con pocos contratos no se atenúan en el mapa. Los auxiliares no van en las fichas por municipio.
- Muestra de la web (`web/datos/ejemplo/`) con contratos y margen inventados, coherentes con el estado de la mediana.

### Cambiado (9-nov-2026, tarea 19)

- Mochila `estimado` en `perfiles` (el método B es una estimación) y estado de la barrera (15), el del alquiler: el ingreso de la ficha solo aporta `ausente` cuando falta (`estado_barrera()`; compuerta `derivados_estado`, con la misma regla). En la web, la ficha y su evolución en «¿te llega?» siguen la misma regla. Las cifras de la barrera no cambian.
- Nota metodológica (castellano e inglés): §7.6 nueva, «Fiabilidad de las medianas del alquiler», y al día §2.1, §4.1, §6.1, §7.1, §7.4, §8, §9 y §10.

### Decidido (9-nov-2026, SMI de 2021 y orden de trabajo; plan v0.30)

- **SMI de 2021** (18): media de las dos cuantías ponderada por meses de vigencia, 955 € × 14 pagas (950 € hasta agosto, 965 € desde el 1 de septiembre, RD 817/2021).
- **Orden de trabajo** (backlog, «Siguiente»): desactivar el flujo de Pages hasta el primer *release*; la tarea 19 (contratos y margen) antes de publicar; después, el *release* `v0.1.0` con la prueba de `chromote`.

### Decidido (9-nov-2026, repositorio)

- **Repositorio público** en GitHub, `gastiaso/de-renta-en-renta`, desde su creación (decisión del autor), tras la revisión de privacidad de toda la historia, los ficheros y el paquete del *release* (`docs/publicacion.md`). El correo de autor de los commits pasa a la dirección `noreply` de GitHub, también en los ya hechos: la historia se reescribió con el mismo contenido antes de subirla.
- **Descargas** (autorizadas por el autor): `chromote` (en `renv.lock`), los reales decretos del SMI de 2015 a 2023 (XML del BOE, comprobados en `inventario/fuentes.csv`; entran en `SMI_FICHAS` en F3) y las unidades administrativas del IGN con código de provincia 53 y 54 (WFS INSPIRE, CC BY 4.0), para nombrar el suelo sin sección.

### Decidido (9-nov-2026, preguntas abiertas 12 y 15 ampliadas; plan v0.29)

- **Tipología del alquiler** (12): se confirma la colectiva; la ficha distingue «sin contratos de alquiler de pisos registrados» (0 contratos en la fuente: 3.630 secciones en 2024) de «sin dato» y da contexto rotulado sin pintarlo en el mapa.
- **Estado de los derivados** (15): el ingreso de la ficha solo aporta `ausente`; se añaden contratos, margen aproximado de la mediana, la marca «pocos contratos» y el aviso «en el límite». Especificación: `docs/especificacion_contratos_margen.md` (backlog, tarea 19).

### Decidido (9-nov-2026, preguntas abiertas 34–36; plan v0.28)

- **Ruptura de 2013 en la serie de sobrecarga** (34): la serie de España se corta en 2013, cuando el INE pasa a obtener los ingresos de la ECV combinando la entrevista con registros administrativos, aunque Eurostat no lo marca. `ecv_ingresos_2013` pasa a `aplicado` en `inventario/rupturas.csv`.
- **Denominador de las viviendas turísticas por territorio** (35): ruptura `vut_denominador_2024` en `inventario/rupturas.csv` y tabla 59521 del Censo 2021 (viviendas por comunidad y provincia; 143 KB, descarga autorizada por el autor) para la compuerta.
- **Empate en el corte de los quintiles** (36): el hogar con la renta de un corte va al quintil de arriba, como en Eurostat.

### Cambiado (9-nov-2026, preguntas abiertas 34–36)

- Sección «Sobrecarga»: las dos líneas de España se cortan también en 2013, con punto hueco y una nota propia («ruptura de serie del atlas, que Eurostat no marca»). `rupturas_serie_sobrecarga()` lee las rupturas aplicadas del indicador 22 de la ECV en `inventario/rupturas.csv` (objetivos nuevos `rupturas` y `rupturas_sobrecarga`); el JSON las lleva en `rupturas_atlas` y la compuerta de la página (`web_sobrecarga_valores`) las comprueba. La UE-27, sin cambio.
- Quintil de renta (`quintil_renta()`): la renta igual a un corte va al quintil de arriba. Las 15 cifras de 2023 a 2025 coinciden a un decimal con las de Eurostat (diferencia máxima, 0,045 puntos; antes, 0,051): el primer quintil de 2025 pasa de 27,8 a 27,7 %. Cada quintil reúne del 19,95 al 20,05 % de la población con renta (antes, del 19,98 al 20,01).
- Compuerta `vut_territorios`: exacta en los dos sentidos, con el denominador del INE en cada periodo (hasta agosto de 2024, las viviendas de las secciones con dato; desde noviembre de 2024, las de la tabla 59521, que cuenta también las de las secciones en secreto) y con España. Pasan las 432 cifras con ±0,005 puntos, el redondeo; antes, ±0,01 y solo cota superior en 33 provincias y 12 comunidades. Función nueva `leer_ine_censo2021_viviendas()` y objetivos `fichero_censo2021_viviendas` y `censo2021_viviendas`.
- Nota metodológica (castellano e inglés) al día: compuertas (§4.1), viviendas turísticas por territorio (§7.3), quintil, marcas de Eurostat y serie de la web (§7.5) y limitaciones (§8).

### Corregido (8-nov-2026, suelo sin sección; plan v0.27)

- Mapa: los terrenos comunales que no pertenecen a ningún término municipal se veían en blanco y no se podían pulsar. Son 95 huecos del seccionado de 2021 de al menos 0,01 km² (1.495 km²), como las Bardenas Reales o las sierras de Urbasa y Andía, casi todos en Navarra, Álava, Gipuzkoa y Burgos. El mapa base trae una capa nueva, `sin_seccion` (zooms 0–12, con `km2` y `provincias`), que la web pinta como «sin dato»; al pulsarla, la ficha explica por qué no hay datos. Los huecos que tocan una sola provincia, o varias de una sola comunidad, se suman a ella, y sus bordes ya no los rodean. Funciones `geo_huecos()` y `geo_absorber_huecos()` (`R/geo_mapa_base.R`); compuertas `mapa_base_huecos` (alerta) y `mapa_base_sin_seccion` (bloqueo). El PMTiles pasa de 35,2 a 35,3 MB, y generarlo, de unos 4 a unos 7 minutos.
- Nota metodológica (castellano e inglés): suelo sin sección en el mapa base (§3.10: capa `sin_seccion`, 95 huecos y 1.495 km², PMTiles de 35,3 MB), compuertas `mapa_base_sin_seccion` y `mapa_base_huecos` (§4.1), limitación en §8 y volumen de la web (§9.2).

### Decidido (8-nov-2026, preguntas abiertas 22–33; plan v0.26)

- Sin modo daltónico en la v0.1: la rampa de seis pasos pasa `rampa_daltonismo`.
- Web: aviso previo antes de descargar el PNG de «¿te llega?» con «Tu ficha»; viviendas turísticas (19) con dos decimales; «sin dato» y desde cuándo hay serie si el año es anterior a todos sus periodos.
- Tabla larga: provincias y comunidades del 18 y el 19 con la cifra publicada por el INE; municipios y distritos de una sola sección sin SERPAVI, como `ausente`.
- Sobrecarga: cifras de Eurostat con sus marcas (descarga autorizada por el autor, unos 0,4 MB); serie desde el primer año publicado, con las rupturas marcadas; cortes en `inventario/indicadores.csv`; Bosnia y Herzegovina con la geometría de NUTS 2024 y FI19_20 fuera; España por quintil de renta.
- El CSV de secciones mantiene el nombre completo de la fuente.

### Añadido (8-nov-2026, preguntas 22–33; plan v0.26)

- **Comunidades y provincias del 18 y el 19** en la tabla larga, con la cifra publicada por el INE (tablas 59523 y 39365; el 19, en los seis periodos de las secciones) y los códigos de `geo/`: 71 filas del 18 y 426 del 19, todas `dato`. Ceuta y Melilla, como comunidad y como provincia. Funciones `territorios_ine_censo2021()`, `territorios_ine_vut()`, `territorios_vut()` y `sumar_territorios_ine()`; `nacional_ine_censo2021()` y `nacional_ine_vut()` quedan como envoltorios de España. Compuerta nueva `vut_territorios` (bloqueo, ±0,01 puntos; diferencia máxima, 0,0075); `censo2021_alquiler` y `censo2021_principales` se amplían a las comunidades.
- **Quintil de renta en la sobrecarga** (España, olas 2023–2025): `calcular_sobrecarga_quintil()` con la renta disponible equivalente (HY020 ÷ HX240) y cortes ponderados por persona; objetivos `sobrecarga_quintil` y `validacion_quintil`; compuertas `sobrecarga_quintil_total` (bloqueo, ±0,01 puntos), `sobrecarga_quintil_reparto` (alerta, ±1 punto) y `sobrecarga_quintil_eurostat` (bloqueo, ±0,1 puntos: las 15 cifras de 2023–2025 frente a Eurostat, con 0,051 puntos como mucho). Consulta nueva de Eurostat, autorizada por el autor: `ilc_lvho07b` de España con sus marcas (4 KB), por la API JSON-stat con `httr2` (`descargar_eurostat_quintil()`), porque el paquete `eurostat` pierde las marcas al filtrar. En la web, tercer bloque de desgloses con la muestra de cada cifra.
- **Marcas de Eurostat** en la consulta europea (`keepFlags`; descarga autorizada por el autor): ninguna de las 9.690 cifras cambia. La web las muestra junto a cada cifra, pinta con trama las «u» y corta la serie en las rupturas («b»: España, toda la población, 2008).
- Web: aviso previo antes de descargar el PNG de «¿te llega?» con «Tu ficha» (`js/aviso_imagen.js`).

### Cambiado (8-nov-2026, preguntas 22–33)

- Web: viviendas turísticas (19) con dos decimales, decididos en la columna nueva `escala_web` de `inventario/indicadores.csv` (vacía, una décima). `exportar_web()` escribe cada serie con su escala y `comprobar_web()` la compara con su precisión (`web_valores`, `web_fichas`). España da 1,33 % en febrero de 2024 y 1,28 % en mayo de 2026, como el INE. La leyenda escribe los cortes con los decimales que necesitan.
- Web: con un año anterior a toda la serie, `periodoPara()` ya no toma el último periodo: el mapa, la barra, la leyenda, la ficha, el comparador y las descargas dicen «sin dato» y desde cuándo hay serie.
- SERPAVI: los 36 municipios de una sola sección que la base no trae, y sus 36 distritos, van como `ausente` (`completar_secciones_serpavi()`, ahora en los tres niveles del seccionado). +2.880 filas del SERPAVI y +1.012 de los derivados (21: 720; 15: 144; 14 en municipios: 148), todas `ausente`; ningún valor cambia y la web queda idéntica. `serpavi_seccionado` (bloqueo) y `serpavi_sin_fila` (alerta) dan una fila por nivel: 0, 0 y 0; 40, 36 y 36.
- `exportar_i18n()` escribe los diccionarios en LF también en Windows.
- Sobrecarga: la serie de España y de la UE-27 empieza en el primer año publicado (España, 2004; alquiler a precio de mercado, 2007; UE-27, 2010), sin constante en el código. Los cortes del mapa pasan a `cortes_web` del indicador 22 (`4;6;8;10;15|RENT_MKT=15;20;25;30;40`; fuera `CORTES_SOBRECARGA_WEB`). Bosnia y Herzegovina toma en 2022 y 2023 la geometría de NUTS 2024 (`version_geometria()`), y los países que NUTS 2021 no trae pasan al fondo del mapa de esos años: `web_sobrecarga_geometria`, a cero.
- Tabla larga: 6.595.745 filas (+497 `dato` de comunidades y provincias y +3.892 `ausente` del SERPAVI y sus derivados). Datos de la web: 8.500 ficheros y 110,1 MB con el PMTiles; `web_valores` compara 360 ficheros.
- Nota metodológica (castellano e inglés) al día con las preguntas 22–33: comunidades y provincias del 18 y el 19 (§7.2 y §7.3), municipios y distritos sin SERPAVI como `ausente` (§7.1), quintil de renta, marcas de Eurostat y serie desde 2004 en la sobrecarga (§7.5), viviendas turísticas con dos decimales, aviso antes del PNG y año fuera de la serie (§9.2), cuatro compuertas nuevas (§4.1) y tabla larga (§9.1). Las preguntas 34–36 se describen como funciona hoy el pipeline.

### Añadido (8-nov-2026, barra de la vista, España, sobrecarga y publicación; plan v0.25)

- **Barra de la vista** encima del mapa: el mapa (los de `mapas` del manifiesto), el año o periodo de la serie que da color y la tipología de vivienda (colectiva por defecto; unifamiliar solo donde la serie tiene variante, sin mezclar), con el teclado y en la URL (`anio` admite `AAAA-MM`; `tipologia=VU`). En «¿te llega?», la tipología cambia el alquiler de todas las fichas. Aviso cuando la serie no llega al nivel que se ve (`js/barra_vista.js`).
- **Descargas** de la vista, sin dependencias nuevas: CSV de la serie del mapa en el nivel que se ve (UTF-8 con BOM; valor a una décima, estado y fuente; en el 21, superficie y umbral) y PNG del mapa con título, leyenda, claves y fuente. Ninguna lleva el sueldo escrito (`js/exportar.js`, `js/imagen.js`).
- **Prueba de §6.5 en node:** el sueldo necesario que recalcula la página coincide con el de R en 550.140 territorios y años (294.082 con valor), sin diferencias.
- **España en la tabla larga** para el 18 (16,10 %, tabla 59523) y el 19 (seis periodos de febrero de 2024 a mayo de 2026, tabla 39365), con la cifra publicada por el INE (`nacional_ine_censo2021()`, `nacional_ine_vut()`); `exportar_web()` las lleva al nivel `nacional` sin cambios. Compuertas `censo2021_nacional`, `vut_nacional_viviendas` y `vut_nacional_porcentaje` (bloqueo). Sin España, por la regla 1: renta (1–3), alquiler (8 y 9) y sus derivados (14 y 21).
- **Sección «Sobrecarga» (v0.0):** `web/sobrecarga.html`, `js/sobrecarga.js`, `js/sobrecarga_datos.js` y `estilo/sobrecarga.css`, con textos en castellano e inglés (`sobrecarga` en `web/i18n/`): mapa de Europa (regiones NUTS 2 para toda la población; países y comunidades con tenencia o edad), «la escalera», serie de España y de la UE-27, desgloses de España con su muestra, módulo de acceso y caja de método. Exportación en `R/web_sobrecarga.R` (`exportar_web_sobrecarga()`, `comprobar_web_sobrecarga()`; objetivos `ficheros_web_sobrecarga` y `validacion_web_sobrecarga`); compuertas `web_sobrecarga_valores` y `web_sobrecarga_muestra` (bloqueo) y `web_sobrecarga_geometria` (alerta).
- **Publicación en GitHub Pages, preparada sin remoto:** `.github/workflows/pages.yml` monta `web/` con los datos, el mapa base, la tabla larga y `version.json` del último *release*, comprobados con `SHA256SUMS`, genera la página «Método» (`metodo.html`, `method.html`) con pandoc y publica, sin secretos, con permisos mínimos y acciones oficiales fijadas por commit. `R/publicar.R`: `empaquetar_publicacion()` prepara el *release* en `publicacion/` (fuera de git) con los límites de GitHub y de Pages comprobados (74 MB el 8-nov-2026). Guía en `docs/publicacion.md`.
- **Menú:** Sobrecarga y Método enlazados desde el mapa y entre sí, con el idioma activo (`data-href-es` y `data-href-en`).
- Pruebas: `test-publicar.R`, `test-web-sobrecarga.R`, `pruebas/web/sobrecarga.test.mjs` y seis nuevas en `pruebas/web/datos.test.mjs`.

### Cambiado (8-nov-2026)

- SERPAVI: las 40 secciones del seccionado de 2021 que la base no trae van como `ausente` en los indicadores 8 y 9, en todos los años y tipologías (`completar_secciones_serpavi()`); el 21 y el 15 heredan esas filas. +2.080 filas en la tabla larga, todas `ausente`; ningún valor cambia. La cobertura por provincia se mide sobre el seccionado de 2021 (Navarra, 64,6 % en 2024). Compuertas `serpavi_seccionado` (bloqueo) y `serpavi_sin_fila` (alerta, 40).
- Web: `periodoPara()` admite periodos con mes y, sin año elegido, toma el último de cada serie; leyenda y ficha dicen el periodo y la tipología, y los supuestos solo en el sueldo necesario. Muestra con las variantes `alquiler_m2_vu` y `alquiler_mes_vu` y tres mapas `directo`; los valores anteriores no cambian.
- Tabla larga: 6.591.356 filas.
- Nota metodológica (castellano e inglés) al día: compuertas nuevas en §4.1, España en §7.2 y §7.3, las 40 secciones del SERPAVI en §7.1 y §7.4, la web de la sobrecarga en §7.5, tabla larga de 6.591.356 filas (§9.1) y datos de la web (§9.2: 8.486 ficheros y 109,8 MB con el PMTiles).

### Decidido (8-nov-2026, pregunta abierta 20; plan v0.24)

- Mapa del sueldo necesario en seis tramos, con un corte nuevo en 2.000 € (700 · 900 · 1.100 · 1.500 · 2.000 €), y rampa de seis pasos. En 2024, el último tramo pasa del 32 % al 13 % de las secciones.

### Cambiado (8-nov-2026, rampa de seis pasos)

- `diseno/tokens.json`: rampa #d9b25e · #d0893c · #bd5f2e · #a04025 · #7d291e · #4f1814, con los extremos de la de cinco y la claridad repartida en OKLab para separar los pasos contiguos con daltonismo simulado. Distancia mínima de 0,089, como la rampa de cinco. `tokens.css` regenerado, con `.tramo-6`.
- Compuerta nueva `rampa_daltonismo` (bloqueo; `R/web_estilo.R`): pasos contiguos a 0,08 en OKLab como mínimo, en visión normal y con protanopía, deuteranopía y tritanopía simuladas (Machado et al., 2009). `contraste_declarado` comprueba también la rampa.
- `cortes_web` admite de uno a cinco cortes (`MAX_CORTES_WEB`); el indicador 21 lleva cinco.
- Web: `js/colores.js` reparte los pasos de la rampa entre los tramos de cada mapa (con seis tramos, todos; «¿te llega?», el 1, el 4 y el 6) y decide el contorno de las secciones (tinta mientras contrasta 3:1). Leyenda, ficha y regla con cualquier número de tramos. Muestra con cinco cortes.
- Pruebas: 17 en la web y 555 en R, con las nuevas de la rampa y los cortes.

### Decidido (8-nov-2026, preguntas abiertas 18, 19 y 21; plan v0.23)

- Tartera: el SMI de 2015 a 2023 se completa en F3, con las cuantías de los reales decretos; cada descarga se pregunta antes.
- Derivados desde sus términos redondeados a un decimal, como los recibe la web, para que la página y R coincidan.
- `web/datos/` fuera de git, salvo la muestra, y publicado con el PMTiles desde un *release*.
- La 20 (sexto tramo en el mapa del sueldo necesario) queda en suspenso: exige un sexto color y la rampa tiene cinco pasos. Nueva propuesta: cinco tramos con los cortes 800 · 1.100 · 1.500 · 2.000 €.

### Cambiado (8-nov-2026, redondeo de los derivados)

- `R/derivados.R`: el alquiler, la renta por hogar y el ingreso de la ficha entran redondeados con `sprintf("%.1f")` (`termino_publicado()`, `ingresos_fichas()`) en el 14, el 15, el 21 y su compuerta. El 21 cambia 4,18 € de media y 8,33 € como máximo; la mediana de las secciones en 2024 pasa de 1.220 a 1.217 €. El 14 cambia como mucho 0,005 puntos. `derivados_rango_detalle` avisa ahora en 23 cifras.
- Nota metodológica (§7.1, §7.4 y compuertas), `web/LEEME.md`, guía y backlog al día. Pruebas: 539 en R.

### Añadido (8-nov-2026, derivados, datos de la web, «Tu sueldo» y nota en inglés)

- **Derivados** con el alquiler de vivienda colectiva y el estado del peor de sus términos (preguntas 12 y 15), en `R/derivados.R` y el bloque `bloque_derivados`:
  - 14, esfuerzo de residentes: alquiler mensual × 12 / renta media por hogar del ADRH, en sección y municipio, 2015–2024. En 2024, mediana del 17,6 % en las secciones;
  - 21, sueldo neto necesario: alquiler por m² × 50 / 0,30, en todas las escalas del SERPAVI, 2015–2024. En 2024, mediana de 1.220 € netos al mes;
  - 15, barrera de acceso: la mochila y la tartera de 2024, con el ingreso del mismo año que el alquiler, como control de la web.
  - `larga_derivados` en `tabla_larga` (fuente nueva `calculo_propio`; corte `ficha` con los grupos `tartera` y `mochila`): 6,6 millones de filas.
  - `perfiles`: ingreso neto mensual de la tartera (SMI de 2024 y 2026), la mochila (por provincia) y la llave (por sección y municipio); `resumen_perfiles_llave`. Correspondencia de las provincias de la AEAT con el INE (`inventario/provincias_aeat.csv`).
  - Compuerta `derivados_terminos`, `derivados_estado`, `derivados_rango`, `smi_neto` y `perfiles_mochila` (bloqueo), y `derivados_rango_detalle` (alerta; avisa en 26).
- **Datos de la web** (`R/web_exportar.R`; objetivos `cajas_municipios`, `ficheros_web` y `validacion_web`): manifiesto, índices por nivel, valores por serie, nivel y periodo, fichas por municipio con `series_municipio`, `territorios.json`, `cajas.json` y `perfiles.json`; copia del mapa base a `web/teselas/`. Toda España: 8.478 ficheros, 75 MB (15 MB comprimido). La unifamiliar como `alquiler_m2_vu` y `alquiler_mes_vu`; viviendas turísticas por periodo «AAAA-MM». Columna `cortes_web` en `inventario/indicadores.csv` (cuatro cortes fijos por mapa). Compuertas `web_valores` y `web_fichas` (bloqueo) y `web_fuera_indice` (alerta).
- **«Tu sueldo»** en la web: sueldo necesario calculado en el navegador con superficie (50/70/90 m²) y umbral (30/40 %); fichas como marcas en la regla y la llave como tramo; «¿te llega?» con sueldo propio (12 o 14 pagas, segundo sueldo) o con ficha, con la proporción de secciones en que cabe el alquiler; aviso si ingreso y alquiler son de años distintos. El sueldo no sale del dispositivo; «Compartir» avisa y lo lleva tras «#». `web/js/sueldo.js`, `panel_sueldo.js`, `compartir.js`.
- **Comparador** entre territorios (`web/js/comparador.js`), **buscador** de municipio y sección (`web/js/buscador.js`), leyenda plegable y nombres en orden natural (`web/js/nombres.js`).
- **Nota metodológica en inglés** (`docs/methodology.md`) y nota en castellano al día: alquiler, hogares en alquiler, viviendas turísticas, derivados, jerarquía, mapa base, datos de la web y decisiones 12–17. `test-metodologia.R` comprueba que las dos versiones citan lo mismo y dan las mismas cifras.
- Pruebas con datos inventados: `test-derivados.R`, `test-web-exportar.R`; pruebas de la web: 16, una de ellas del contrato con la exportación real.

### Cambiado (8-nov-2026, derivados y web)

- Fichas 14, 15 y 21: el cálculo dice que el alquiler es el de la vivienda colectiva y cómo se tratan los estados; el 21 ya no cita la estadística de fianzas entre sus fuentes. `smi_neto`: tolerancia de ±1 €.
- Textos de la interfaz en la sección `interfaz` de `web/i18n/es.json` y `en.json`; se borra `web/i18n/pendiente_interfaz.json`.
- `.gitignore`: `web/datos/` fuera de git, salvo la muestra (pregunta 21).

### Cambiado (8-nov-2026, web)

- Datos de la web en JSON de enteros (pregunta abierta 17): un fichero por indicador, nivel y año con `v` (valor × 10, `null` sin valor) y `e` (un carácter de estado por territorio: 0 dato, 1 estimado, 2 secreto, 3 ausente), en el orden del índice. Sustituye al binario.
- Ficha de sección con la evolución por años, desde un fichero de series por municipio (`fichas/<municipio>.json`).
- `web/js/datos.js`, `ficha.js`, `mapa.js` y `principal.js`; muestra regenerada (`web/herramientas/generar_ejemplo.R`, cinco años de ejemplo); `web/LEEME.md`; pruebas de la web: 5, con `node --test pruebas/web/datos.test.mjs`.

### Decidido (8-nov-2026, preguntas abiertas 12–17; plan v0.21)

- Alquiler (8, 9) y sus derivados (14, 15, 21): vivienda colectiva por defecto, con la unifamiliar como opción y sin mezclarlas.
- Errores de las hojas de municipios y distritos del SERPAVI: van como `ausente`; el aviso al MIVAU, si se envía, lo envía el autor.
- Viviendas turísticas desde febrero de 2024 y Censo 2021 en la v0.1; la tabla de paso desde el seccionado de 2011, en F6.
- Estado de los derivados: el peor de sus términos (`dato` < `estimado` < `secreto` < `ausente`).
- Mapa base: simplificación de medio píxel (35,2 MB) y publicación desde un *release*; códigos postales, del callejero.
- Datos de la web: JSON de enteros en lugar de binario, y un fichero de series por municipio para la ficha.

### Añadido (8-nov-2026, F2: SERPAVI, Censo, viviendas turísticas, mapa base, web y nota metodológica)

- **Indicadores 8 y 9** (alquiler mensual, mediana; alquiler por m²) con la base de datos del SERPAVI, 2015–2024, en el seccionado de 2021 sin tabla de paso (`R/fuente_mivau_serpavi.R`; bloque `bloque_serpavi`):
  - `descargar_mivau_serpavi()`: fichero manual (la web del MIVAU bloquea las descargas automáticas);
  - `leer_mivau_serpavi()`: las cinco hojas, de la sección a la comunidad con España;
  - `comprobar_mivau_serpavi()`: compuerta `serpavi_provincia`, `serpavi_espana`, `serpavi_secreto`, `serpavi_cuartiles` y `serpavi_escalas` (bloqueo), y `serpavi_escalas_detalle` y `serpavi_forales` (alerta). Pasa; avisa en 164 cifras de municipios y distritos que no cuadran con sus secciones, casi todas de Navarra en 2022–2024;
  - `armonizar_mivau_serpavi()`: tipología como corte (`tipologia`, `tipologia_p25`, `tipologia_p75`; grupos `VC` y `VU`) y estado `dato`, `secreto` (de 1 a 9 testigos) o `ausente`; País Vasco y Navarra desde su entrada;
  - secciones con mediana de vivienda colectiva: de 21.627 (2015) a 26.137 (2024).
- **Indicador 18** (hogares en alquiler) del Censo 2021 (`R/fuente_ine_censo2021.R`; bloque `bloque_censo2021`): t20_2 / t19_1, 34.970 secciones con dato y 1.363 en secreto; compuerta `censo2021_alquiler`, `censo2021_principales` y `censo2021_seccionado` (España, 16,10 % en el pipeline y en la tabla 59523).
- **Indicador 19** (viviendas turísticas sobre el total de viviendas) (`R/fuente_ine_vut.R`; bloque `bloque_vut`): seis periodos, de febrero de 2024 a mayo de 2026, en el seccionado de 2024, llevados al de 2021 con la tabla combinada; en las secciones 1:1 se copia el % del INE, en las demás se rehace con las viviendas del Censo 2021. Compuerta `vut_viviendas_provincia`, `vut_seccionado`, `vut_paso_2021` y `vut_denominador` (bloqueo), y `vut_denominador_detalle` (alerta). Ruptura `vut_seccionado_2024`.
- Vocabulario: cortes `tipologia`, `tipologia_p25`, `tipologia_p75` (grupos `VC`, `VU`) y `mes` (grupos `M02`, `M05`, `M08`, `M11`).
- `tabla_larga` incluye `larga_serpavi`, `larga_censo2021` y `larga_vut`.
- **Jerarquía territorial** del seccionado de 2021 (`R/geo_mapa_base.R`): `geo/jerarquia_2021.csv` (sección → distrito → municipio → provincia → comunidad) y `geo/territorios_2021.csv` (nombres, superior y número de secciones), con las compuertas `jerarquia_unica`, `jerarquia_sumas` y `jerarquia_nombres`.
- **Mapa base en PMTiles** (`geo/referencia/mapa_base_2021.pmtiles`, 35,2 MB, fuera de git), con GDAL desde R, sin tippecanoe: comunidades, provincias, municipios y secciones; simplificación de medio píxel por debajo del zoom 12. Objetivos `fichero_mapa_base`, `resumen_mapa_base` y `validacion_mapa_base` (compuerta `mapa_base_secciones`). Visor de comprobación en `geo/visor/` (`node geo/visor/servir.mjs`).
- **Web de la v0.1, esqueleto** (pila elegida por el autor: HTML y módulos JavaScript sin compilar): `web/index.html`, `web/js/`, `web/estilo/sitio.css`; cabecera, ES/EN, mapa MapLibre por tramos con la trama del secreto, leyenda, ficha de sección y estado de la vista en la URL (el sueldo nunca va en ella). MapLibre GL JS 6.15.0 y PMTiles 4.5.0 autoalojados en `web/vendor/` (BSD-3, con permiso del autor). Manifiesto de datos como punto de enganche y muestra con valores inventados en `web/datos/ejemplo/` (`web/herramientas/generar_ejemplo.R`). Servidor local `node web/servir.mjs`. Pruebas con `node --test pruebas/web/datos.test.mjs`.
- **Nota metodológica**, primera versión en castellano (`docs/metodologia.md`), con cifras trazables a su objetivo, función o CSV; `test-metodologia.R` comprueba que lo citado existe.
- Prueba de un año de la tabla combinada en toda España (`comparacion_vias`): en las 6.180 secciones de 2021 que el callejero reparte, dentro de ±5 %, del 61,2 al 94,1 %.
- Pruebas con datos inventados: `test-serpavi.R`, `test-censo2021-vut.R`, `test-mapa-base.R`.

### Cambiado (8-nov-2026, F2)

- `larga_adrh` depende también de `validacion_f1`: la compuerta de las tablas de paso va antes que la reproyección de la renta.
- Filas del inventario: `mivau_serpavi` (descarga manual; errores de las hojas de municipios y distritos), `ine_censo2021`, `ine_vut` e indicadores 18 y 19 (serie y lectura: numerador y denominador de años distintos).
- `.gitattributes`: `*.bin` como binario.

### Corregido (8-nov-2026)

- Las viviendas turísticas del INE no están en el seccionado de 2021 en todos sus periodos, como decían el plan (v0.9) y `inventario/fuentes.csv`: hasta febrero de 2023 usan las secciones del Censo 2011 y desde febrero de 2024, el seccionado de 2024.
- Plan §6.3: de 2021 a 2025 conservan el código 35.995 de 36.333 secciones y aparecen 559 (antes, 35.955 de 36.293 y 599).

### Cambiado (8-nov-2026, licencia)

- Datos derivados, textos e inventario pasan de CC BY 4.0 a CC BY-SA 4.0 (`LICENCIA_DATOS.md`, `README.md`; plan v0.19, §6.1). Las fuentes se tratan como datos abiertos (decisión del autor), incluidos el Catastro estatal y los forales de Bizkaia y Gipuzkoa, de licencia contradictoria (`inventario/fuentes.csv`).
- Las tablas de paso combinadas (callejero y Catastro), las que se usan, entran en git: `geo/tablas_paso/combinada_<año>_2021.csv` (objetivo `fichero_paso_final`).

### Añadido (8-nov-2026, catastros forales)

- Catastros forales de Álava, Bizkaia, Gipuzkoa y Navarra en la vía (b) de las tablas de paso (plan v0.18, §6.3). Fuente `catastro_foral` y fichero `R/fuente_catastro_foral.R`:
  - zips del territorio entero (Álava y Gipuzkoa) y por municipio (Bizkaia y Navarra, sacados de sus feeds ATOM): `zips_catastro_forales`, `seleccionar_zips_forales`, `descargar_catastro_foral`;
  - lector propio (`leer_catastro_foral`), que lee todos los GML de un zip y toma el año de construcción de la parte de la fecha que use cada territorio (`anio_construccion_foral`). No toca el lector del Catastro estatal, para no releer sus zips.
- Objetivos `municipios_forales`, `zips_forales_feeds`, `urls_forales`, `zips_forales`, `edificios_foral` y `edificios_forales`. Este último guarda solo los edificios de los municipios seleccionados. `edificios_paso` junta los estatales y los forales.
  - El bloque foral solo entra si el ámbito incluye alguna provincia foral: con `PROVINCIA=28` no hay nada que leer, y targets no admite ramas sobre una lista vacía.
  - `municipios_cubiertos` incluye ya los forales.
- Descarga y resultado:
  - 58 zips, 68,9 MB (con permiso del autor); 131.335 edificios con viviendas, 1.035.411 viviendas.
  - Censo 2021 en 11 municipios: −0,1 % en total.
  - Secciones de 2021 `estimado` en País Vasco y Navarra: de 300 a 2 en 2021 y de 360 a 62 en 2024.
- Pruebas con datos inventados de los enlaces, la selección de zips y el año de construcción (`test-catastro-foral.R`).

### Cambiado (8-nov-2026)

- Indicador 7: la lectura recoge el paso a neto de la mochila (ES y EN; diccionarios de la web regenerados).

### Añadido (7-nov-2026, mochila en neto)

- Paso a neto de la mochila (plan v0.17, §3.1, paso 3; regla 8): neto anual = bruto × (1 − cotización del trabajador − retención), ÷ 12 (`calcular_mochila_neta`, `mochila_neta`, `datos/intermedios/mochila/mochila_neta_2024.csv`). Cotización de 2024: 6,47 % (`COTIZACION_TRABAJADOR`). Retención: tipo medio de la AEAT de quien solo cobra salarios, por comunidad y tramo de renta anual, interpolado entre los salarios medios de los tramos (`retenciones_aeat`, `tipo_retencion`). 2024: de 990 € al mes (Huelva) a 1.529 € (Barcelona).
- Tabla *Grupos de población por la naturaleza de sus retribuciones* de la AEAT (`aeat_retenciones`; 162 páginas, 4,3 MB).
- `leer_aeat_mercado()` lee las filas agrupadas en bloques (cabecera de fila que abarca varias filas) y guarda el bloque en la columna `bloque`; las tablas sin bloques salen igual que antes.
- Control con la ECV: `leer_ecv_asalariados()` lee también el salario neto (PY010N) y `resumir_ecv_asalariados()` da su mediana. Alerta `mochila_neto_ecv` (±5 %): el paso a neto aplicado a la mediana del bruto de cada comunidad, frente a la mediana del neto. 2024: entre −2,0 y +3,4 %; España, +0,5 %.

### Cambiado (7-nov-2026, marcas)

- Sin registro de marca para *De renta en renta*: el proyecto es abierto y no comercial (decisión del autor). La búsqueda en TMview y en la OEPM no encontró la frase (plan v0.17, §10.1; backlog, tarea 2, cerrada).

### Añadido (7-nov-2026, geografía constante en toda España)

- El pipeline cubre las 52 provincias (plan v0.16, §6.3): tablas nacionales del ADRH (30824 y 30832), callejeros y seccionados enteros, y 1.420 municipios con edificios del Catastro (4,2 GB). La variable de entorno `PROVINCIA` lo limita a una provincia para pruebas. Memoria `transient` en `targets`. Una pasada completa, unas tres horas y cuarto.
- Tablas de paso del callejero nacionales en `geo/tablas_paso/callejero_<año>_2021.csv` (sustituyen a las de Madrid, `_28`), calculadas provincia a provincia.
- Catastro: feeds de las gerencias propias (Cartagena, Gijón, Jerez, Vigo, Ceuta y Melilla) y casado de municipios por nombre con variantes, artículos, bilingües, nombres cortados y una tabla manual de fusiones y cambios de nombre (`casar_municipios_catastro`). Los edificios se pasan al sistema del seccionado y se guardan con su sección de 2021.
- Fusiones y segregaciones de municipios (`geo_grupos_municipio`): las tablas y la prueba de cierre cruzan municipios dentro de un grupo.
- El Catastro decide también en las secciones con datos que no están en el callejero y donde la tabla combinada dejaría vacía una sección de 2021; las secciones con datos sin ninguna vía pasan por su código si existe en 2021 (`completar_por_codigo`).
- Alertas nuevas: `adrh_seccion_huerfana` (nueve secciones del ADRH con códigos de un seccionado anterior, fuera de la tabla y del cierre) y `cobertura_destino_excepcion` (dos secciones con un defecto conocido de la fuente, en `inventario/excepciones_cobertura.csv`).

### Cambiado (7-nov-2026, geografía constante en toda España)

- La renta por hogar de Madrid cambia en 33 cifras (menos de un 0,3 %): la tabla nacional del ADRH redondea el tamaño medio del hogar distinto que la provincial.

### Cambiado (7-nov-2026, método de la mochila)

- Mochila con el método B (plan v0.15, §3.1; pregunta abierta 7, cerrada): salario medio real de 26 a 35 años de la provincia × relación mediana/media del SME de su comunidad, en bruto anual (`mochila`, `datos/intermedios/mochila/mochila_2024.csv`). Las opciones A y C se siguen calculando (`mochila_opciones`) como registro de la decisión. Falta el paso a neto.
- Control con la ECV dentro del pipeline (`leer_ecv_asalariados`, `resumir_ecv_asalariados`, `comprobar_mochila_ecv`): mediana del bruto del año de los asalariados de 26 a 35 años por comunidad, con la ola de 2025 (ingresos de 2024). Alerta `mochila_ecv` (±15 %), que sustituye a la fila provisional de las referencias. 2024: entre −10,6 % y +7,2 % por comunidad.
- El CSV de personas de la ECV 2025 (`esudb25p.csv`) se toma de una copia local del zip original del INE, como los de hogares y registro; si falta, `obtener_csv_ine_ecv()` descarga el zip.

### Añadido (7-nov-2026, medición para toda España)

- Medición de las descargas para llevar la geografía constante a toda España (plan v0.14, §6.3): 1.489 municipios con secciones repartidas por el callejero en algún año; 3,57 GB de edificios del Catastro por bajar (1.256 zips) y unos 0,9 GB de las dos tablas nacionales del ADRH. Nada descargado todavía.
- Inventario: los feeds de edificios del Catastro de cada provincia permiten el uso gratuito citando a la D. G. del Catastro; el feed general sigue diciendo «all rights reserved».

### Añadido (7-nov-2026, mochila)

- Lectura de la AEAT, *Mercado de trabajo y pensiones* (`R/fuente_aeat_mercado.R`): busca la tabla en el mapa de la edición, recorre los menús de filtros y guarda cada página HTML en `datos/brutos/aeat_mercado/<año>/` (2024: 74 páginas, 3,6 MB). Los filtros pasan a columnas sin tildes (`distribucion_geografica`, `tramos_de_edad`…), porque `targets` no admite símbolos no ASCII en las funciones.
- Opciones A, B y C de la mochila por provincia (`R/ficha_mochila.R`, `mochila_opciones`), con la mediana del SME interpolada desde los deciles nacionales, y su comprobación frente a los centiles (`aeat_mediana_deciles`, alerta). Resultados y control con la ECV en el plan v0.14, §3.1. La pregunta abierta 7 sigue abierta.

### Cambiado (7-nov-2026, decisiones del autor)

- Preguntas abiertas cerradas (plan v0.14, §11): escalonado (v0.0, v0.1 con 10 indicadores, v1.0 con 23) y portales (capa desmontable, solo informes agregados) confirmados; sin dominio propio (la web irá en la dirección de GitHub Pages); País Vasco y Navarra sin alquiler por sección en los años sin SERPAVI, con las fianzas como capa municipal aparte; la sobrecarga sin intervalos, con el número de observaciones y la marca de fiabilidad; `adrh_suma_secciones` se queda como alerta.
- Tabla larga con dos columnas nuevas, `corte` y `grupo` (`total` por defecto). Entran la sobrecarga de España por tenencia y edad (cada año), la de comunidad × tenencia y comunidad × edad (tres olas agrupadas, con `anio` = la última) y la búsqueda sin éxito de España por edad, sexo y tenencia (tablas 79629 y 79635 del módulo). La compuerta comprueba cortes y grupos contra `inventario/vocabulario.csv`, que gana sus textos en castellano e inglés; `modulo_acceso_lectura` compara también el total de las tablas por edad y por tenencia.
- El ADRH 2015 pasa al seccionado y al callejero de 2016, como el resto de años (*t* + 1). Descargados `seccionado_2016.zip` y `caj_esp_012016.zip`. En Madrid no cambia casi nada: los dos seccionados tienen los mismos códigos (secciones `estimado` de 2021: 191, antes 192). La tabla `geo/tablas_paso/callejero_2015_2021_28.csv` se sustituye por `callejero_2016_2021_28.csv`.
- Agente de usuario de las descargas con el nombre nuevo.

### Cambiado (7-nov-2026, nombre)

- Nombre: *De renta en renta*, sin traducir; dicho de portada «De renta en renta, y pago porque me toca» (`web/i18n`, clave `sitio.dicho`). Carpeta y proyecto de RStudio: `de-renta-en-renta`; el repositorio de GitHub llevará el mismo nombre.
- Plan v0.13.

### Añadido (7-nov-2026, séptima tanda)

- Tablas de paso de todos los años del ADRH en Madrid (2015–2024): callejeros y seccionados de enero de 2017–2020, 2023 y 2024; una tabla por seccionado con `tarchetypes::tar_map()` (`PASOS_2021`). La renta de todos los años va en el seccionado de 2021 (plan v0.12).
- Edificios del Catastro leídos municipio a municipio (ramas dinámicas): un municipio nuevo no obliga a releer el resto.
- `geo_fase_codigos()` (diagnóstico): secciones del ADRH, del mapa y del callejero de cada año. Confirma que el ADRH del año t va con el seccionado de t + 1.
- Alerta `adrh_suma_secciones`: el ADRH no siempre suma sus secciones al total municipal que publica (2016, 2017 y 2019).
- Lectura del callejero de 2019 (tramos dentro de «TRAMOS-NAL.zip»; `patron_zip_interno()`).

### Cambiado (7-nov-2026, séptima tanda)

- `cierre_poblacional` compara con la suma de las secciones de origen de cada municipio, no con el total publicado: mide solo la tabla. La diferencia de la fuente la vigila `adrh_suma_secciones`.

### Añadido (7-nov-2026, sexta tanda)

- Tabla 2022 → 2021 combinada con el Catastro (seccionado de 2022) y prueba de un año de la vía (b): en las secciones que el callejero reparte, los errores de más del 20 % bajan de 50 a 7 (plan v0.11, §6.3). La renta de 2021 usa la tabla combinada.
- Secciones «fantasma» del seccionado (códigos del mapa que no están en el callejero ni en el ADRH del mismo año): sus edificios pasan al origen de los datos que cubre el mismo destino (`reasignar_fantasmas()`).
- Compuerta `cobertura_destino` (bloqueo): ninguna sección de 2021 se queda sin recibir nada de la tabla de paso (`comprobar_cobertura_destino()`).

### Cambiado (7-nov-2026, quinta tanda)

- Tablas de paso combinadas (plan v0.10): callejero donde las secciones caen enteras y Catastro donde hay que repartir (`combinar_vias()`), con edificios filtrados por año de construcción y sin pares entre municipios. Se usan en la renta de 2015 y 2024 y en la prueba de cierre; la de 2022 sigue con el callejero.
- El pipeline carga `sf` en todos los pasos (filtrar objetos espaciales guardados).

### Añadido (7-nov-2026, cuarta tanda)

- Vía (b) de las tablas de paso, Catastro (`R/fuente_catastro_inspire.R`): feed ATOM, municipios casados por nombre con el INE, edificios con viviendas, tabla de paso por viviendas, combinación con el callejero y comparación de las dos vías. Prueba en los 55 municipios de Madrid con secciones `estimado`: en esas secciones, los errores de más del 20 % bajan de 128 a 27.
- Pruebas de la vía (b) con geometrías inventadas.

### Añadido (7-nov-2026, tercera tanda)

- Kit de diseño en la web (backlog, tarea 9): `web/estilo/tokens.css` generado desde `diseno/tokens.json`, tipografías autoalojadas con su licencia y compuertas `contraste_texto`, `contraste_declarado` y `rampa_contorno` (`R/web_estilo.R`).
- Corrección: Yellowtail tiene licencia Apache 2.0, no OFL (`tokens.json`, `diseno/LEEME.md`).

### Añadido (7-nov-2026, segunda tanda)

- Fichas de los 23 indicadores en castellano e inglés (backlog, tarea 8): unidad, definición, cálculo y lectura en `inventario/indicadores.csv`.
- Diccionarios de la web (tarea 10): `exportar_i18n()` genera las secciones de indicadores, fuentes y vocabulario de `web/i18n/` desde el inventario; `nombre_en` en `fuentes.csv`; `inventario/vocabulario.csv`; compuerta `i18n_completo`.

### Añadido (7-nov-2026)

- Sobrecarga (F1b): tres olas de la ECV (2023–2025) con `tarchetypes::tar_map()`, corte por edad (RB081), cruces comunidad × tenencia y × edad con las olas agrupadas y marca de fiabilidad de EU-SILC (`calcular_sobrecarga_agrupada()`); datos europeos de Eurostat (`descargar_eurostat_europa()`), geometrías NUTS 2021 y 2024 de GISCO (`R/fuente_gisco_nuts.R`) y «escalera» (`armar_escalera()`). Nuevas comprobaciones: `sobrecarga_es_edad` y `nuts_geometria` (alertas).
- Indicador 23 desde las tablas del módulo de acceso de la ECV 2025 (`R/fuente_ine_ecv_modulo.R`; fuente `ine_ecv_modulo`; comprobación `modulo_acceso_lectura`).
- Tabla larga única con los indicadores 1–3, 22 y 23; nivel `nacional` («00») y tabla fija de comunidades `geo/ccaa.csv` (código del INE, nombre y NUTS 2).
- Plan: preguntas abiertas 9 (intervalos de confianza) y 10 (desgloses en la tabla larga).

### Añadido (6-nov-2026, séptima tanda)

- Comprobación del nombre (backlog, tarea 2): GitHub, dominios y marcas de las tres candidatas (plan §10.1). Decisión pendiente.

### Añadido (6-nov-2026, sexta tanda)

- Pipeline de punta a punta (backlog, tarea 7): renta del ADRH de Madrid (indicadores 1–3) leída, validada (`adrh_municipio`, bloqueo; `adrh_municipio_detalle`, alerta), llevada al seccionado de 2021 con estado y escrita en la tabla larga en Parquet (`validar_tabla_larga()`, `exportar_tabla_larga()`).
- `geo_tabla_identidad()` y `geo_cobertura_origenes()`: el año nativo pasa sin tabla y los orígenes con secreto marcan el destino como `estimado` o `secreto`.
- Pruebas de la tabla larga y de la armonización del ADRH.

### Cambiado (6-nov-2026, quinta tanda)

- Inventario de fuentes (backlog, tareas 3 y 4): acceso, licencia citada, cadencia y desfase comprobados en las fuentes de la v0.0 y la v0.1 (INE, Eurostat y GISCO, AEAT, Seguridad Social, Catastro, Gobierno Vasco); nueva fuente de referencia `nastat_epav`; ruptura `vut_calendario_2024`.
- Plan v0.9: revisión del método de la mochila (pregunta abierta 7), alquiler del País Vasco y Navarra sin SERPAVI (pregunta abierta 8), huecos y versiones NUTS del mapa europeo, vía (b) del Catastro.
- `LICENCIA_DATOS.md`: las geometrías NUTS de GISCO quedan fuera de la licencia CC BY 4.0.

### Añadido (6-nov-2026)

- Esqueleto del repositorio: estructura de carpetas, licencias (MIT y CC BY 4.0), `CITATION.cff`, `.gitignore`, `.gitattributes` y proyecto de RStudio.
- Guía de trabajo (`docs/guia_de_trabajo.md`) y backlog de F0 (`docs/backlog_f0.md`).
- Plan de integración v0.3 (`docs/plan_integracion_atlas.md`).
- Inventario inicial: 25 fuentes, 23 indicadores, 12 referencias de validación y una ruptura (`inventario/`).
- Kit de diseño del tablero: colores con contrastes calculados, tipografías y cinco fichas en SVG (`diseno/`).
- Pipeline mínimo (`_targets.R`), utilidades comunes y pruebas del inventario.

### Añadido (6-nov-2026, tercera tanda)

- Prueba de F1 en Madrid (backlog, tarea 6): lectura del seccionado (`R/fuente_ine_seccionado.R`), del callejero (`R/fuente_ine_callejero.R`) y de la población por sección del ADRH (`R/fuente_ine_adrh.R`); tablas de paso por el callejero, reproyección de recuentos, prueba de cierre, diagnóstico sección a sección y cambios de límites (`R/comun_geo.R`); exportación de las tablas (`R/comun_exportar.R`, `geo/tablas_paso/`).
- Rupturas `callejero_aplicacion_2021` y `callejero_diseno_2025`.
- Pruebas de las tablas de paso con tramos inventados, incluido el caso de las pseudovías.
- Prueba de un año en Madrid (tabla 2022 → 2021 y diagnóstico frente al ADRH 2020).
- Regla de estado de las cifras reproyectadas (`dato`, `estimado`, `ausente`), adoptada en el plan v0.7: `geo_estado_paso()`, `geo_reproyectar_media()` y `geo_reproyectar_mediana()`; `geo_reproyectar_recuento()` devuelve el estado.
- Medianas reproyectadas: se copia la del origen dominante (≥ 95 % de los portales) como `estimado` en lugar de dejarlas `ausente` (plan v0.8). `geo_estado_paso()` devuelve el origen de la copia.

### Añadido (6-nov-2026, segunda tanda)

- Indicador 22, sobrecarga por gastos de vivienda (backlog, tarea 5): descarga y lectura de los microdatos de la ECV (`R/fuente_ine_ecv.R`), cálculo con el método de Eurostat por total, tenencia y región NUTS 2, y consulta de las cifras de Eurostat (`R/fuente_eurostat_ilc_lvho07.R`). Con la ECV 2025 pasa la compuerta en España, inquilinos a precio de mercado y las 19 comunidades.
- Compuerta de publicación (`R/comun_validar.R`): `validar_referencias()` lee la tolerancia y el tipo de `inventario/referencias_validacion.csv`; los bloqueos paran el pipeline.
- Descargas con caché (`R/comun_descargar.R`).
- Pruebas de la sobrecarga y de la compuerta con datos inventados.

### Cambiado (6-nov-2026)

- Entorno (backlog, tarea 0): R 4.6.1 con `renv`; `renv.lock` fija todas las versiones de la biblioteca del proyecto.
- SERPAVI por sección censal (backlog, tarea 1): descarga directa de la base de datos del MIVAU, 2011–2024, en el seccionado del Censo 2021. Fila `mivau_serpavi` completa; `gv_emal` acotada a los años sin SERPAVI en el País Vasco; nueva ruptura `serpavi_forales`; la referencia `serpavi_provincia` pasa a comprobar recuentos de testigos, con tolerancia exacta.
- Plan v0.4: cobertura real del SERPAVI (§2.4), geografía constante del alquiler (§6.3) y pregunta abierta sobre el seccionado de referencia (§11).
- Plan v0.5: el seccionado de referencia es el del Censo 2021, no el último; tablas de paso en las dos direcciones (§6.3). Guía, backlog (tarea 6), `geo/LEEME.md` e inventario, al día.
- Indicador 8: «Alquiler mensual (mediana)» en lugar de «Alquiler medio mensual».

### Procedencia

- Convenciones de redondeo y de códigos territoriales: reaprovechadas de un proyecto propio anterior.
- Fichas SVG y paleta: maquetas de diseño (`docs/maquetas.md`).
