/** Átomo: pestañas de una ficha. Cada pestaña puede llevar una cuenta (por ejemplo, documentos o sanciones). */
export function Pestanas<T extends string>({
  opciones,
  valor,
  onCambiar,
}: {
  opciones: { id: T; texto: string; cuenta?: number }[];
  valor: T;
  onCambiar: (id: T) => void;
}) {
  return (
    <div role="tablist" aria-label="Secciones de la ficha" className="flex flex-wrap gap-1 rounded-lg bg-white p-1 ring-1 ring-linea">
      {opciones.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={valor === o.id}
          onClick={() => onCambiar(o.id)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-acento ${
            valor === o.id ? 'bg-tinta text-papel' : 'text-niebla hover:text-tinta'
          }`}
        >
          {o.texto}
          {o.cuenta !== undefined && <span className="ml-1.5 font-mono text-xs opacity-75">{o.cuenta}</span>}
        </button>
      ))}
    </div>
  );
}
