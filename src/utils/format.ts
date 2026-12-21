/**
 * Formatos de cantidades de agua compartidos por toda la app, para que una
 * misma meta se lea igual en Inicio, Estadísticas, Configuración y en los
 * recordatorios (antes se veía "2.0 L" en un lado y "2.00 L" en otro).
 */

/** Litros con hasta 2 decimales y sin ceros de más: 1500 → "1.5 L", 2000 → "2 L", 2250 → "2.25 L". */
export function formatLiters(ml: number): string {
  return `${Number((ml / 1000).toFixed(2))} L`;
}

/** Cantidades pequeñas en ml y a partir de 1 litro en litros: 750 → "750 ml", 1250 → "1.25 L". */
export function formatAmount(ml: number): string {
  return ml >= 1000 ? formatLiters(ml) : `${ml} ml`;
}
