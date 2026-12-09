import { estadoVencimiento } from '../dominio/formato';
import { Pill } from '../ui/Pill';

const TONO = { vigente: 'ok', 'por-vencer': 'aviso', critico: 'critica', vencido: 'critica' } as const;
const TEXTO = { vigente: 'Vigente', 'por-vencer': 'Por vencer', critico: 'Vence en 7 días', vencido: 'Vencido' } as const;

/** Átomo: estado de un documento o de una licencia según su fecha de vencimiento. */
export function PastillaVencimiento({ iso, hoy }: { iso: string | null; hoy: string }) {
  if (!iso) return <Pill tono="critica">Sin registrar</Pill>;
  const estado = estadoVencimiento(iso, hoy);
  return <Pill tono={TONO[estado]}>{TEXTO[estado]}</Pill>;
}
