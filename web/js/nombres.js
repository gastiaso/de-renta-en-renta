// Nombres de territorio. El INE escribe el artículo o el tipo de entidad detrás, tras una coma
// («Coruña, A», «Palmas de Gran Canaria, Las», «Madrid, Comunidad de», «Hospitalet de
// Llobregat, L'»). En pantalla van en orden natural («A Coruña», «Comunidad de Madrid»,
// «L'Hospitalet de Llobregat»); el buscador busca con las dos formas.

export function ordenNatural(nombre) {
  if (typeof nombre !== 'string') return nombre;
  const i = nombre.lastIndexOf(', ');
  if (i < 0) return nombre;
  const cabeza = nombre.slice(0, i);
  const cola = nombre.slice(i + 2);
  return cola.endsWith("'") ? `${cola}${cabeza}` : `${cola} ${cabeza}`;
}

// Número del distrito de un código de distrito o de sección (siete o diez cifras), con su nombre
// cuando el atlas lo tiene (`distrito` de territorios.json, desde inventario/nombres_distritos.csv:
// solo donde el distrito censal del INE es el distrito municipal; decisión del autor, 1-dic-2026):
// «03 · Retiro»; sin nombre, «03».
export function distritoConNombre(codigo, territorios) {
  const texto = String(codigo ?? '');
  const numero = texto.slice(5, 7);
  const nombre = territorios?.distrito?.[texto.slice(0, 7)];
  return nombre ? `${numero} · ${nombre}` : numero;
}
