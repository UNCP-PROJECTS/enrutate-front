import type { ReactNode } from 'react';

/** Molécula: datos de una ficha en tarjetas, cada uno con su etiqueta. Se lee de un vistazo. */
export function FichaDatos({ items }: { items: { etiqueta: string; valor: ReactNode }[] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <div key={item.etiqueta} className="rounded-xl bg-white p-3.5 ring-1 ring-linea">
          <dt className="text-xs font-medium text-niebla">{item.etiqueta}</dt>
          <dd className="mt-1 text-sm font-medium break-words">{item.valor}</dd>
        </div>
      ))}
    </dl>
  );
}
