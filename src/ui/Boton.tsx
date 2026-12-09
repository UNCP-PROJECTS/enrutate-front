import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: 'primario' | 'secundario' | 'fantasma';
};

const ESTILOS = {
  primario: 'bg-acento text-white hover:bg-acento/90',
  secundario: 'bg-white text-tinta ring-1 ring-linea hover:bg-papel',
  fantasma: 'text-tinta hover:bg-tinta/5',
} as const;

/** Átomo: botón. Foco visible y estado deshabilitado explícito. */
export function Boton({ variante = 'primario', className = '', ...resto }: Props) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-semibold transition outline-none focus-visible:ring-2 focus-visible:ring-acento focus-visible:ring-offset-2 focus-visible:ring-offset-papel disabled:cursor-not-allowed disabled:opacity-40 ${ESTILOS[variante]} ${className}`}
      {...resto}
    />
  );
}
