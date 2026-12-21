/**
 * Paleta de AguaDiaria: azul agua para el tanque y elementos de "agua",
 * verde agua (teal) para botones, gráficas y elementos interactivos.
 * La combinación transmite frescura de laguna tropical.
 *
 * Los colores de texto cumplen el contraste mínimo recomendado (WCAG AA,
 * 4.5:1) sobre las tarjetas blancas y el fondo claro: por eso el texto
 * secundario y el teal oscuro son un poco más profundos que los acentos.
 */
export const colors = {
  background: '#EAFAF8',
  card: '#FFFFFF',

  // Azul agua: tanque de progreso y elementos que representan agua literal
  primary: '#2F9BFF',
  primaryDark: '#1565C0',
  primaryLight: '#7FC8FF',

  // Verde agua: botones de acción, gráficas, tab activo, interactivos
  teal: '#14B8A6',
  /** Teal para texto sobre fondos claros (el teal normal es muy claro para leerse). */
  tealDark: '#0F766E',
  tealLight: '#99F6E4',
  /** Fondo suave para chips y elementos seleccionados. */
  tealSoft: '#CCFBF1',

  accent: '#14B8A6',

  textPrimary: '#0B3954',
  textSecondary: '#4A6785',
  textOnPrimary: '#FFFFFF',

  success: '#22C55E',
  successDark: '#15803D',
  successSoft: '#DCFCE7',
  info: '#0369A1',
  infoSoft: '#E0F2FE',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',

  shadow: 'rgba(20, 184, 166, 0.2)',
  border: '#CCFAF4',
};

/**
 * Degradados: hero va de verde agua a azul profundo (como una laguna),
 * button y card son teal; el tanque de agua sigue siendo azul.
 */
export const gradients = {
  hero: ['#2DD4BF', '#1E96D8', '#1565C0'] as const,
  button: ['#5EEAD4', '#14B8A6'] as const,
  progress: ['#9FDBFF', '#2F9BFF'] as const,
  card: ['#FFFFFF', '#EAFAF8'] as const,
};
