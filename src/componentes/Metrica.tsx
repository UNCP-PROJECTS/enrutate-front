import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Icono } from '../ui/Icono';

/** Molécula: cifra con su etiqueta, el icono del proceso y una nota visible. */
export function Metrica({
  etiqueta,
  valor,
  nota,
  icono,
}: {
  etiqueta: string;
  valor: ReactNode;
  nota?: string;
  icono?: LucideIcon;
}) {
  return (
    <div className="space-y-2 rounded-xl bg-white p-4 ring-1 ring-linea">
      <p className="flex items-center gap-2 text-sm font-medium">
        {icono && <Icono icono={icono} className="size-4 text-acento" />}
        {etiqueta}
      </p>
      <p className="font-mono text-3xl font-semibold tabular-nums">{valor}</p>
      {nota && <p className="text-xs text-niebla">{nota}</p>}
    </div>
  );
}
