// Generado por generar_supuestos_js() (R/comun_supuestos.R) desde inventario/supuestos.csv: no se
// edita a mano. Supuestos de «Tu sueldo» (backlog, tarea 48): superficies en m², umbrales en %,
// tramos de «¿te llega?» (y los de la llave) como proporción del ingreso, pagas al año y sueldo máximo en euros;
// regla de «¿te llega?», líneas de ingreso residual y sus tramos en múltiplos de la línea (tarea 65);
// parte de los otros gastos de vivienda ligada a la superficie y superficie con la que se suman tal cual;
// ahorro del hogar para la entrada (indicador 33), en % de la renta, con sus opciones, y entrada y gastos de compra.
export const SUPUESTOS = Object.freeze({
  superficies: Object.freeze([50, 70, 90]),
  superficie_una_persona: 50,
  superficie_dos_sueldos: 70,
  umbrales: Object.freeze([30, 40]),
  umbral_sueldo: 30,
  limites_llega: Object.freeze([0.3, 0.4]),
  limites_llega_llave: Object.freeze([0.20, 0.25, 0.30, 0.40]),
  pagas: Object.freeze([12, 14]),
  pagas_defecto: 12,
  divisor_llave: 12,
  sueldo_maximo: 100000,
  reglas_llega: Object.freeze(['porcentaje', 'residual']),
  regla_llega: 'porcentaje',
  lineas_residual: Object.freeze(['imv', 'ecv']),
  linea_residual: 'imv',
  limites_residual: Object.freeze([1.00, 1.25]),
  otros_parte_superficie: 0.5,
  otros_superficie_referencia: 50,
  ahorros: Object.freeze([10, 20, 30]),
  ahorro_hogar: 20,
  entrada_compra: 0.2,
  gastos_compra: 0.1,
});
