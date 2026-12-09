import { useState, type FormEvent } from 'react';
import { Save, X } from 'lucide-react';
import { Boton } from '../ui/Boton';
import { Icono } from '../ui/Icono';
import { Combobox } from './Combobox';

export interface CampoFormulario {
  nombre: string;
  etiqueta: string;
  tipo?: 'text' | 'number' | 'date' | 'time' | 'select' | 'checkbox';
  opciones?: { valor: string; texto: string; detalle?: string }[];
  requerido?: boolean;
  /** Recomendaciones que aparecen al escribir. El campo sigue aceptando cualquier valor. */
  sugerencias?: string[];
  ayuda?: string;
}

/** Molécula: formulario de alta o cambio. Un solo componente sirve para todo el catálogo. */
export function Formulario({
  titulo,
  campos,
  inicial = {},
  onGuardar,
  onCancelar,
}: {
  titulo: string;
  campos: CampoFormulario[];
  inicial?: Record<string, string | number | boolean | null>;
  onGuardar: (datos: Record<string, unknown>) => Promise<void>;
  onCancelar: () => void;
}) {
  const [valores, setValores] = useState<Record<string, string>>(() =>
    Object.fromEntries(campos.map((c) => [c.nombre, inicial[c.nombre] == null ? '' : String(inicial[c.nombre])])),
  );
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (nombre: string, valor: string) => setValores((previo) => ({ ...previo, [nombre]: valor }));

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setEnviando(true);
    setError(null);
    const datos: Record<string, unknown> = {};
    for (const campo of campos) {
      const valor = valores[campo.nombre];
      if (campo.tipo === 'checkbox') datos[campo.nombre] = valor === 'true';
      else if (campo.tipo === 'number') datos[campo.nombre] = valor === '' ? null : Number(valor);
      else datos[campo.nombre] = valor === '' ? null : valor;
    }
    try {
      await onGuardar(datos);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-linea">
      <h3 className="text-sm font-semibold">{titulo}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {campos.map((campo) => (
          <div key={campo.nombre} className="space-y-1">
            <label htmlFor={`f-${campo.nombre}`} className="block text-xs font-medium text-niebla">
              {campo.etiqueta}
              {campo.requerido && ' *'}
            </label>
            {campo.tipo === 'select' ? (
              <Combobox<string>
                id={`f-${campo.nombre}`}
                etiqueta=""
                opciones={(campo.opciones ?? []).map((o) => ({ valor: o.valor, etiqueta: o.texto, detalle: o.detalle }))}
                valor={valores[campo.nombre] || null}
                onCambiar={(v) => cambiar(campo.nombre, v)}
                placeholder="Escribe para buscar…"
                ayuda={campo.ayuda}
              />
            ) : campo.tipo === 'checkbox' ? (
              <input
                id={`f-${campo.nombre}`}
                type="checkbox"
                checked={valores[campo.nombre] === 'true'}
                onChange={(e) => cambiar(campo.nombre, String(e.target.checked))}
                className="size-4"
              />
            ) : (
              <>
                <input
                  id={`f-${campo.nombre}`}
                  type={campo.tipo ?? 'text'}
                  value={valores[campo.nombre]}
                  required={campo.requerido}
                  list={campo.sugerencias ? `s-${campo.nombre}` : undefined}
                  onChange={(e) => cambiar(campo.nombre, e.target.value)}
                  className="w-full rounded-md bg-white px-3 py-2 text-sm ring-1 ring-linea outline-none focus-visible:ring-2 focus-visible:ring-acento"
                />
                {campo.sugerencias && (
                  <datalist id={`s-${campo.nombre}`}>
                    {campo.sugerencias.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                )}
                {campo.ayuda && <p className="text-xs text-niebla">{campo.ayuda}</p>}
              </>
            )}
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="rounded-md bg-critica/10 px-3 py-2 text-sm text-critica">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Boton type="submit" disabled={enviando}>
          <Icono icono={Save} className="size-4" />
          Guardar
        </Boton>
        <Boton type="button" variante="secundario" onClick={onCancelar}>
          <Icono icono={X} className="size-4" />
          Cancelar
        </Boton>
      </div>
    </form>
  );
}
