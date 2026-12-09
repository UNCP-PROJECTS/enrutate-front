import { useId, useMemo, useState, type KeyboardEvent } from 'react';

export interface Opcion<T extends string | number> {
  valor: T;
  etiqueta: string;
  /** Texto secundario que también se busca (placa, DNI, orden, etc.). */
  detalle?: string;
}

const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * Átomo: campo de búsqueda con recomendaciones. No obliga a elegir de una lista larga: se escribe, aparecen las
 * coincidencias, y se elige con el cursor o con Enter. Sin una elección válida, el campo vuelve a su valor anterior.
 * Con `libre`, el texto escrito es el valor (por ejemplo, un motivo), y las recomendaciones solo ayudan a completarlo.
 */
export function Combobox<T extends string | number>({
  id: idPropio,
  nombreAccesible,
  etiqueta,
  opciones,
  valor,
  onCambiar,
  placeholder = 'Escribe para buscar',
  ayuda,
  libre = false,
  vacio = 'Sin coincidencias. Prueba con otro código o nombre.',
  limite = 10,
}: {
  /** Id del input. Si el formulario ya dibuja la etiqueta, pásalo aquí y deja `etiqueta` vacía. */
  id?: string;
  /** Nombre para lectores de pantalla cuando no hay etiqueta visible. */
  nombreAccesible?: string;
  etiqueta: string;
  opciones: Opcion<T>[];
  valor: T | null;
  onCambiar: (valor: T) => void;
  placeholder?: string;
  ayuda?: string;
  libre?: boolean;
  vacio?: string;
  limite?: number;
}) {
  const generado = useId();
  const id = idPropio ?? generado;
  const [texto, setTexto] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);

  const elegida = opciones.find((o) => o.valor === valor);
  const mostrado = texto ?? (libre ? String(valor ?? '') : elegida?.etiqueta ?? '');

  const sugerencias = useMemo(() => {
    const busqueda = normalizar(texto ?? '');
    const coincidencias = busqueda
      ? opciones.filter((o) => normalizar(`${o.etiqueta} ${o.detalle ?? ''}`).includes(busqueda))
      : opciones;
    return coincidencias.slice(0, limite);
  }, [opciones, texto, limite]);

  const elegir = (opcion: Opcion<T>) => {
    onCambiar(opcion.valor);
    setTexto(null);
    setAbierto(false);
  };

  const teclado = (evento: KeyboardEvent<HTMLInputElement>) => {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      setAbierto(true);
      const sentido = evento.key === 'ArrowDown' ? 1 : -1;
      setActivo((previo) => (sugerencias.length ? (previo + sentido + sugerencias.length) % sugerencias.length : 0));
    } else if (evento.key === 'Enter' && abierto && sugerencias[activo]) {
      evento.preventDefault();
      elegir(sugerencias[activo]);
    } else if (evento.key === 'Escape') {
      setAbierto(false);
      setTexto(null);
    }
  };

  const salir = () => {
    setAbierto(false);
    if (!libre) setTexto(null);
  };

  return (
    <div className="relative space-y-1.5">
      {etiqueta && (
        <label htmlFor={id} className="block text-xs font-medium text-niebla">
          {etiqueta}
        </label>
      )}
      <input
        id={id}
        aria-label={etiqueta ? undefined : nombreAccesible}
        role="combobox"
        aria-expanded={abierto}
        aria-controls={`${id}-lista`}
        aria-autocomplete="list"
        aria-activedescendant={abierto && sugerencias[activo] ? `${id}-${activo}` : undefined}
        autoComplete="off"
        value={mostrado}
        placeholder={placeholder}
        onFocus={() => setAbierto(true)}
        onChange={(e) => {
          setTexto(e.target.value);
          setActivo(0);
          setAbierto(true);
          if (libre) onCambiar(e.target.value as T);
        }}
        onKeyDown={teclado}
        onBlur={salir}
        className="w-full rounded-md bg-white px-3 py-2 text-sm ring-1 ring-linea outline-none focus-visible:ring-2 focus-visible:ring-acento"
      />
      {abierto && (
        <ul
          id={`${id}-lista`}
          role="listbox"
          className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-md bg-white py-1 shadow-lg ring-1 ring-linea"
        >
          {sugerencias.length === 0 && !libre && <li className="px-3 py-2 text-sm text-niebla">{vacio}</li>}
          {sugerencias.map((opcion, indice) => (
            <li
              key={String(opcion.valor)}
              id={`${id}-${indice}`}
              role="option"
              aria-selected={indice === activo}
              onMouseDown={(e) => {
                e.preventDefault();
                elegir(opcion);
              }}
              onMouseEnter={() => setActivo(indice)}
              className={`cursor-pointer px-3 py-2 text-sm ${indice === activo ? 'bg-papel' : ''}`}
            >
              <span className="font-medium">{opcion.etiqueta}</span>
              {opcion.detalle && <span className="block text-xs text-niebla">{opcion.detalle}</span>}
            </li>
          ))}
        </ul>
      )}
      {ayuda && <p className="text-xs text-niebla">{ayuda}</p>}
    </div>
  );
}
