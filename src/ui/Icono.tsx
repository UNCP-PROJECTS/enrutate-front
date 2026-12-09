import type { LucideIcon } from 'lucide-react';

/** Átomo: icono de lucide. Siempre acompaña a un texto, que es lo que se lee. */
export function Icono({ icono: Pictograma, className = 'size-4' }: { icono: LucideIcon; className?: string }) {
  return <Pictograma aria-hidden="true" className={className} strokeWidth={1.8} />;
}
