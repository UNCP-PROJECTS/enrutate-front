import type { ReactNode } from 'react';
import type { Tono } from '../dominio/tipos';

const CLASES: Record<Tono, string> = {
  ok: 'bg-ok/10 text-ok ring-ok/30',
  aviso: 'bg-aviso/10 text-aviso ring-aviso/30',
  critica: 'bg-critica/10 text-critica ring-critica/30',
  neutro: 'bg-tinta/5 text-tinta ring-tinta/15',
};

/** Átomo: etiqueta de estado. El color acompaña al texto; nunca va solo. */
export function Pill({ tono = 'neutro', children }: { tono?: Tono; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${CLASES[tono]}`}
    >
      {children}
    </span>
  );
}
