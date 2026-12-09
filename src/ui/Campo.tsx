import type { InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; id: string };

/** Átomo: campo de texto con su etiqueta asociada. */
export function Campo({ etiqueta, id, ...resto }: Props) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {etiqueta}
      </label>
      <input
        id={id}
        className="w-full rounded-md bg-white px-3 py-2 text-sm ring-1 ring-linea outline-none focus-visible:ring-2 focus-visible:ring-acento"
        {...resto}
      />
    </div>
  );
}
