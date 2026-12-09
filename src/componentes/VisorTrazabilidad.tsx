import type { LucideIcon } from 'lucide-react';
import { Ban, Bell, Bus, CircleSlash, ClipboardList, Clock, FileText, Gavel, IdCard, MapPin, Route, Send, UserRound } from 'lucide-react';
import { fechaES } from '../dominio/formato';
import type { EventoTraza, Trazabilidad } from '../dominio/tipos';
import { Icono } from '../ui/Icono';
import { Pill } from '../ui/Pill';

const ICONO: Record<EventoTraza['tipo'], LucideIcon> = {
  salida: Send,
  paso: MapPin,
  prevista: Clock,
  no_apta: Ban,
  alerta: Bell,
  bitacora: ClipboardList,
  turno: UserRound,
  documento: FileText,
  sancion: Gavel,
  control: Route,
  licencia: IdCard,
  suspension: CircleSlash,
};

const TIPO: Record<Trazabilidad['tipo'], { etiqueta: string; icono: LucideIcon }> = {
  unidad: { etiqueta: 'Trazabilidad de la unidad', icono: Bus },
  conductor: { etiqueta: 'Trazabilidad del conductor', icono: UserRound },
  paradero: { etiqueta: 'Trazabilidad del paradero', icono: MapPin },
};

const TONO_TEXTO = { ok: 'text-ok', aviso: 'text-aviso', critica: 'text-critica', neutro: 'text-niebla' } as const;

/**
 * Visor único de trazabilidad: la misma vista para una unidad, un conductor o un paradero. Muestra un resumen del
 * día y, debajo, todo lo que pasó en orden de hora: salidas, pasos, alertas, controles y la bitácora de cada acción.
 */
export function VisorTrazabilidad({ datos }: { datos: Trazabilidad }) {
  const tipo = TIPO[datos.tipo];
  return (
    <article className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-xl bg-white p-5 ring-1 ring-linea">
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-xs font-medium tracking-wide text-niebla uppercase">
            <Icono icono={tipo.icono} className="size-3.5" />
            {tipo.etiqueta}
          </p>
          <h2 className="text-lg font-semibold">{datos.titulo}</h2>
          <p className="text-sm text-niebla">
            {datos.subtitulo} · {fechaES(datos.fecha)}
          </p>
        </div>
        <p className="font-mono text-xs text-niebla">{datos.eventos.length} registros</p>
      </header>

      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {datos.resumen.map((r) => (
          <div key={r.etiqueta} className="rounded-xl bg-white p-4 ring-1 ring-linea">
            <dt className="text-xs text-niebla">{r.etiqueta}</dt>
            <dd className="mt-1 font-mono text-sm font-semibold">{r.valor}</dd>
          </div>
        ))}
      </dl>

      <section aria-label="Eventos del día" className="rounded-xl bg-white p-5 ring-1 ring-linea">
        {datos.eventos.length === 0 ? (
          <p className="text-sm text-niebla">Sin registros para esta fecha.</p>
        ) : (
          <ol className="space-y-4 border-l border-linea pl-6">
            {datos.eventos.map((e, indice) => (
              <li key={`${e.tipo}-${e.momento ?? indice}-${indice}`} className="relative">
                <span className="absolute -left-[2.1rem] flex size-6 items-center justify-center rounded-full bg-white ring-1 ring-linea">
                  <Icono icono={ICONO[e.tipo]} className={`size-3.5 ${TONO_TEXTO[e.tono]}`} />
                </span>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-mono text-xs text-niebla">{e.hora ?? 'sin hora'}</span>
                  <span className="text-sm font-medium">{e.titulo}</span>
                  {e.usuario && <Pill tono="neutro">{e.usuario}</Pill>}
                  {e.origen && <Pill tono="neutro">{e.origen}</Pill>}
                </div>
                {e.detalle && <p className="mt-0.5 text-xs text-niebla">{e.detalle}</p>}
              </li>
            ))}
          </ol>
        )}
      </section>
    </article>
  );
}
