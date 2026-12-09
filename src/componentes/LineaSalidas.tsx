import { Fragment } from 'react';
import type { FilaSalida, SalidaHoy } from '../dominio/tipos';
import { aHora, minutosDe } from '../dominio/hora';

const ANTES = 5; // minutos visibles antes de la hora actual
const ANCHO = 30; // minutos visibles en total

/**
 * Organismo: línea de tiempo de la media hora alrededor de la hora actual.
 * Cada unidad en cola tiene su llegada (círculo hueco) y su hora mínima de salida (círculo lleno);
 * la línea discontinua entre ambas es la retención (RN-08). Las salidas ya hechas son rombos.
 */
export function LineaSalidas({ ahora, cola, salidas }: { ahora: number; cola: FilaSalida[]; salidas: SalidaHoy[] }) {
  const inicio = ahora - ANTES;
  const pos = (minuto: number) => `${((minuto - inicio) / ANCHO) * 100}%`;
  const marcas = Array.from({ length: ANCHO / 5 + 1 }, (_, i) => inicio + i * 5);

  return (
    <div className="space-y-2">
      <div className="relative h-44 overflow-hidden rounded-xl bg-white ring-1 ring-linea" role="img" aria-label={`Línea de salidas: ${cola.length} unidades en cola y ${salidas.length} salidas hoy`}>
        <div className="absolute inset-x-6 top-1/2 h-px bg-linea" />

        {marcas.map((minuto) => (
          <div key={minuto} className="absolute inset-y-0" style={{ left: pos(minuto) }}>
            <div className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-niebla/60" />
            <span className="absolute bottom-3 -translate-x-1/2 font-mono text-[11px] text-niebla tabular-nums">{aHora(minuto)}</span>
          </div>
        ))}

        <div className="absolute inset-y-0 w-0.5 bg-acento" style={{ left: pos(ahora) }}>
          <span className="absolute top-2 -translate-x-1/2 rounded bg-acento px-1.5 py-0.5 text-[11px] font-semibold text-white">ahora {aHora(ahora)}</span>
        </div>

        {cola.map((c) => {
          const llegada = minutosDe(c.llegada);
          const hms = minutosDe(c.hms);
          return (
            <Fragment key={c.id}>
              {hms > llegada && (
                <div
                  className="absolute top-1/2 h-0 -translate-y-1/2 border-t-2 border-dashed border-aviso/70"
                  style={{ left: pos(llegada), width: `${((hms - llegada) / ANCHO) * 100}%` }}
                />
              )}
              <span className="absolute top-[calc(50%-1.9rem)] -translate-x-1/2 rounded-md bg-white px-1.5 text-xs font-semibold ring-1 ring-linea" style={{ left: pos(hms) }}>
                {c.unidad}
              </span>
              <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-aviso" style={{ left: pos(llegada) }} />
              <span className={`absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${c.lista ? 'bg-ok' : 'bg-aviso'}`} style={{ left: pos(hms) }} />
            </Fragment>
          );
        })}

        {salidas.map((s) => {
          if (!s.salida) return null;
          const minuto = minutosDe(s.salida);
          if (minuto < inicio || minuto > inicio + ANCHO) return null;
          return (
            <Fragment key={s.id}>
              <span className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-tinta" style={{ left: pos(minuto) }} />
              <span className="absolute top-[calc(50%+0.9rem)] -translate-x-1/2 text-[11px] text-niebla" style={{ left: pos(minuto) }}>
                {s.unidad}
              </span>
            </Fragment>
          );
        })}
      </div>

      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-niebla" aria-label="Leyenda de la línea de salidas">
        <li className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-white ring-2 ring-aviso" aria-hidden="true" />
          Llegada al paradero
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="inline-block w-5 border-t-2 border-dashed border-aviso/70" aria-hidden="true" />
          Retención hasta la hora mínima
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-full bg-aviso" aria-hidden="true" />
          Hora mínima: retenida
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-full bg-ok" aria-hidden="true" />
          Hora mínima: lista para salir
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rotate-45 bg-tinta" aria-hidden="true" />
          Salida registrada
        </li>
      </ul>
    </div>
  );
}
