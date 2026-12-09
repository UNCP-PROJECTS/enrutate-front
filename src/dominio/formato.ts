/** 2026-12-20 → 20/12/2026 */
export const fechaES = (iso: string): string => iso.split('-').reverse().join('/');

/** 1.0 → 1,0 */
export const numES = (valor: number): string => valor.toFixed(1).replace('.', ',');

/** Días desde `hoy` hasta `iso`. Negativo si ya venció. */
export const diasHasta = (iso: string, hoy: string): number =>
  Math.round((Date.parse(iso) - Date.parse(hoy)) / 86400000);

/** Estado de un vencimiento frente a hoy (RN-21 y RN-22). */
export const estadoVencimiento = (iso: string, hoy: string): 'vencido' | 'critico' | 'por-vencer' | 'vigente' => {
  const dias = diasHasta(iso, hoy);
  if (dias < 0) return 'vencido';
  if (dias <= 7) return 'critico';
  if (dias <= 30) return 'por-vencer';
  return 'vigente';
};

/** 1.0 → +1,0 ; −2.0 → −2,0 */
export const signoES = (valor: number): string => `${valor > 0 ? '+' : ''}${numES(valor)}`;
