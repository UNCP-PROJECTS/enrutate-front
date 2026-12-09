import type { ReactNode } from 'react';

export interface Columna<T> {
  titulo: string;
  render: (fila: T) => ReactNode;
}

/** Organismo: tabla genérica. Las columnas dicen qué mostrar; la tabla no conoce el negocio. */
export function Tabla<T>({
  columnas,
  filas,
  claveFila,
  vacio = 'Sin registros.',
  alElegir,
}: {
  columnas: Columna<T>[];
  filas: T[];
  claveFila: (fila: T) => string | number;
  vacio?: string;
  /** Si se indica, un clic en la fila abre su ficha. Las acciones de cada fila deben detener la propagación. */
  alElegir?: (fila: T) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-linea">
      <table className="w-full text-left text-sm">
        <thead className="bg-papel text-niebla">
          <tr>
            {columnas.map((c, i) => (
              <th key={i} scope="col" className="px-4 py-2.5 font-medium">
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-linea">
          {filas.length === 0 && (
            <tr key="vacio">
              <td colSpan={columnas.length} className="px-4 py-6 text-center text-niebla">
                {vacio}
              </td>
            </tr>
          )}
          {filas.map((fila) => (
            <tr
              key={claveFila(fila)}
              onClick={alElegir ? () => alElegir(fila) : undefined}
              className={alElegir ? 'cursor-pointer transition hover:bg-papel' : undefined}
            >
              {columnas.map((c, i) => (
                <td key={i} className="px-4 py-2.5 align-middle">
                  {c.render(fila)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
