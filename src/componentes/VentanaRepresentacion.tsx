import type { LucideIcon } from 'lucide-react';
import { Ban, Bus, CircleCheck, CircleSlash, Flag, Hourglass, MapPin, Moon } from 'lucide-react';
import type { EstadoUnidad, Tono, Ventana, VentanaPaso, VentanaParadero, VentanaUnidad } from '../dominio/tipos';
import { fechaES } from '../dominio/formato';
import { HoverCard } from './HoverCard';
import { Icono } from '../ui/Icono';
import { Pill } from '../ui/Pill';

/** Un icono y un texto por estado: el mismo vocabulario en la fila de la unidad, en la leyenda y en la lista de retiradas. */
const ESTADO: Record<EstadoUnidad, { icono: LucideIcon; texto: string; tono: Tono }> = {
  en_ruta: { icono: Bus, texto: 'En ruta', tono: 'ok' },
  en_paradero: { icono: Hourglass, texto: 'Espera en el inicial', tono: 'aviso' },
  no_apta: { icono: Ban, texto: 'No apta', tono: 'critica' },
  terminada: { icono: CircleCheck, texto: 'Vuelta completa', tono: 'neutro' },
  fuera_de_turno: { icono: Moon, texto: 'Fuera de turno', tono: 'neutro' },
  retirada: { icono: CircleSlash, texto: 'Retirada', tono: 'critica' },
  reserva: { icono: CircleSlash, texto: 'Reserva', tono: 'neutro' },
};

const EN_SERVICIO = new Set<EstadoUnidad>(['en_ruta', 'en_paradero', 'no_apta', 'terminada', 'fuera_de_turno']);

const signo = (valor: number): string => `${valor > 0 ? '+' : ''}${Math.round(valor)}`;

const tonoTexto = (tono: Tono): string =>
  ({ ok: 'text-ok', aviso: 'text-aviso', critica: 'text-critica', neutro: 'text-niebla' })[tono];

/**
 * Posición sobre la línea de la vuelta, en porcentaje del ancho. La escala es el tiempo de una vuelta completa:
 * la ida avanza de izquierda a derecha hasta el paradero final, y el regreso vuelve al paradero inicial.
 */
function posicion(unidad: VentanaUnidad, total: number, ida: number): number {
  if (unidad.estado !== 'en_ruta' || unidad.minutos === null) return 0;
  if (unidad.fase === 'ida') return (unidad.minutos / total) * 100;
  return ((ida / total) * (total - unidad.minutos)) / (total - ida) * 100;
}

function detalle(unidad: VentanaUnidad): string {
  switch (unidad.estado) {
    case 'en_ruta': {
      const desvio = unidad.desvio_min === null ? '' : ` · desvío ${signo(unidad.desvio_min)} min`;
      if (unidad.fase === 'regreso') return `vuelta ${unidad.vuelta} · regresa · faltan ${unidad.restan} min${desvio}`;
      return `vuelta ${unidad.vuelta} · ${unidad.paradero} · ${unidad.minutos} min recorridos · faltan ${unidad.restan} min${desvio}`;
    }
    case 'en_paradero':
      if (unidad.retenida) return `vuelta ${unidad.vuelta} retenida en el inicial`;
      if (unidad.lista) return 'lista para salir';
      return `sale ${unidad.sale} · faltan ${unidad.restan} min`;
    case 'no_apta':
      return unidad.motivo ?? '';
    case 'terminada':
      return `vuelta ${unidad.vuelta} completa`;
    case 'fuera_de_turno':
      return `llega al inicial ${unidad.llega}`;
    default:
      return unidad.motivo ?? '';
  }
}

/** Lo que muestra la tarjeta al pasar el cursor sobre una unidad: su estado, su vuelta y sus conductores (RF-17). */
function FichaUnidad({ unidad }: { unidad: VentanaUnidad }) {
  const estado = ESTADO[unidad.estado];
  const desvio = unidad.desvio_min === null ? '—' : `${signo(unidad.desvio_min)} min`;
  const fecha = (iso: string | null) => (iso ? fechaES(iso) : 'sin registro');
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-sm font-semibold">{unidad.codigo}</p>
        <Pill tono={estado.tono}>{estado.texto}</Pill>
      </div>
      <p className="text-niebla">{detalle(unidad)}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-niebla">Vuelta</dt>
        <dd className="font-mono">{unidad.vuelta ?? '—'}</dd>
        <dt className="text-niebla">Desvío de salida</dt>
        <dd className="font-mono">{desvio}</dd>
        <dt className="text-niebla">SOAT</dt>
        <dd>{fecha(unidad.documentos.SOAT ?? null)}</dd>
        <dt className="text-niebla">Revisión técnica</dt>
        <dd>{fecha(unidad.documentos['Revisión técnica'] ?? null)}</dd>
      </dl>
      <div className="space-y-2 border-t border-linea pt-2">
        <p className="font-semibold">Conductores de hoy</p>
        {unidad.conductores.length === 0 && <p className="text-niebla">Sin turnos completos para hoy.</p>}
        {unidad.conductores.map((c) => (
          <div key={c.turno} className="space-y-0.5">
            <p className="flex items-center justify-between gap-2">
              <span>
                <span className="font-mono text-niebla">T{c.turno}</span> {c.nombres}
              </span>
              <span className="font-mono text-niebla">{c.codigo}</span>
            </p>
            <p className="pl-7 text-niebla">
              Licencia hasta {fechaES(c.licencia_vence)}
              {!c.licencia_activa && <span className="text-critica"> · inactiva</span>}
              {c.sanciones_vigentes > 0 && <span className="text-aviso"> · {c.sanciones_vigentes} sanción(es) vigente(s)</span>}
              {c.suspendido_hasta && <span className="text-critica"> · suspendido hasta {fechaES(c.suspendido_hasta)}</span>}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function FilaUnidad({ unidad, total, ida }: { unidad: VentanaUnidad; total: number; ida: number }) {
  const estado = ESTADO[unidad.estado];
  const x = posicion(unidad, total, ida);
  const sobreLinea = unidad.estado === 'en_ruta';
  return (
    <div className="grid grid-cols-[6.5rem_1fr_minmax(17rem,26rem)] items-center gap-3">
      <span className="font-mono text-sm font-semibold">{unidad.codigo}</span>
      <div className="relative h-8" aria-label={`${unidad.codigo}: ${estado.texto}`}>
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-linea" aria-hidden="true" />
        <HoverCard
          className={`absolute top-1/2 -translate-y-1/2 ${sobreLinea ? '-translate-x-1/2' : ''}`}
          estilo={{ left: sobreLinea ? `${x}%` : 0 }}
          contenido={<FichaUnidad unidad={unidad} />}
        >
          <span className="rounded-full bg-white p-0.5 ring-1 ring-linea">
            <Icono icono={estado.icono} className={`size-4 ${tonoTexto(estado.tono)}`} />
          </span>
        </HoverCard>
      </div>
      <div className="flex min-w-0 items-center gap-2 text-xs">
        <Pill tono={estado.tono}>{estado.texto}</Pill>
        <span className="truncate font-mono text-niebla">{detalle(unidad)}</span>
      </div>
    </div>
  );
}

const tonoPaso =(paso: VentanaPaso): Tono => {
  if (!paso.real || paso.retraso_min === null) return 'neutro';
  const desvio = Math.abs(paso.retraso_min);
  if (desvio >= 5) return 'critica';
  return desvio >= 3 ? 'aviso' : 'ok';
};

/** Un paso ya registrado muestra su desvío; uno que debió ocurrir y aún no tiene registro, «sin registrar». */
const etiquetaPaso = (paso: VentanaPaso): string => {
  if (paso.real) return paso.retraso_min === null ? 'real' : `${signo(paso.retraso_min)} min`;
  return paso.minutos < 0 ? 'sin registrar' : 'previsto';
};

function Lista({ titulo, pasos, vacio }: { titulo: string; pasos: VentanaPaso[]; vacio: string }) {
  return (
    <div className="mt-3">
      <h4 className="text-xs font-semibold text-niebla">{titulo}</h4>
      {pasos.length === 0 ? (
        <p className="mt-1 text-xs text-niebla">{vacio}</p>
      ) : (
        <ul className="mt-1 divide-y divide-linea">
          {pasos.map((paso) => (
            <li key={`${paso.unidad}-${paso.vuelta}-${paso.hora}`} className="flex items-center justify-between gap-2 py-1 font-mono text-xs">
              <span>
                <span className="font-semibold">{paso.unidad}</span> · vuelta {paso.vuelta}
              </span>
              <span className="flex items-center gap-2">
                {paso.hora}
                <Pill tono={tonoPaso(paso)}>{etiquetaPaso(paso)}</Pill>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TarjetaParadero({ paradero }: { paradero: VentanaParadero }) {
  const inicial = paradero.orden === 0;
  return (
    <article className="rounded-xl bg-white p-4 ring-1 ring-linea">
      <header className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Icono icono={inicial ? Flag : MapPin} className="size-4 text-acento" />
          {paradero.nombre}
        </h3>
        <span className="font-mono text-xs text-niebla">{inicial ? 'punto de partida' : `a ${paradero.minutos} min del inicial`}</span>
      </header>
      {inicial && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-niebla">
          <Icono icono={Hourglass} className="size-3.5" />
          {paradero.en_espera ?? 0} unidades esperan su salida
        </p>
      )}
      <Lista titulo="Próximos 30 min" pasos={paradero.proximos} vacio="Ninguna unidad pasa aquí en la media hora siguiente." />
      <Lista titulo="Últimos 30 min" pasos={paradero.recientes} vacio="Ninguna unidad pasó aquí en la media hora anterior." />
    </article>
  );
}

/**
 * Componente único de la ventana de representación (RF-24). Muestra dónde debería estar cada unidad y qué debería
 * pasar en cada paradero, según las horas fijas del día. Lo que ya ocurrió en vivo se marca encima de lo previsto.
 */
export function VentanaRepresentacion({ ventana }: { ventana: Ventana }) {
  const total = ventana.tiempo_vuelta_min;
  const ida = ventana.linea.at(-1)?.minutos ?? total;
  const servicio = ventana.unidades
    .filter((u) => EN_SERVICIO.has(u.estado))
    .sort((a, b) => a.codigo.localeCompare(b.codigo));
  const fuera = ventana.unidades.filter((u) => !EN_SERVICIO.has(u.estado));
  const marcas = [0, 20, 40, 60, 80, total];
  const leyenda = Object.entries(ESTADO) as [EstadoUnidad, (typeof ESTADO)[EstadoUnidad]][];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-niebla">
          Así debería estar el servicio a las <span className="font-mono font-semibold text-tinta">{ventana.ahora}</span>
          {' · '}plan versión {ventana.version}. Lo previsto sale del horario; lo que ya pasó en vivo se marca encima. Los números
          de la línea son los paraderos, del 0 (inicial) al {ventana.linea.length - 1} (final).
        </p>
        <ul aria-label="Leyenda de estados" className="flex flex-wrap gap-3 text-xs text-niebla">
          {leyenda.map(([clave, { icono, texto }]) => (
            <li key={clave} className="inline-flex items-center gap-1.5">
              <Icono icono={icono} className="size-3.5" />
              {texto}
            </li>
          ))}
        </ul>
      </div>

      <div className="overflow-x-auto rounded-xl bg-white p-5 ring-1 ring-linea">
        <div className="min-w-[860px] space-y-2">
          <div className="grid grid-cols-[6.5rem_1fr_minmax(17rem,26rem)] items-end gap-3">
            <span className="text-xs font-medium text-niebla">Unidad</span>
            <div className="relative h-7">
              {ventana.linea.map((p) => (
                <span
                  key={p.orden}
                  title={`${p.orden}. ${p.nombre}`}
                  className={`absolute bottom-0 font-mono text-xs font-semibold text-niebla ${p.minutos === 0 ? '' : '-translate-x-1/2'}`}
                  style={{ left: `${(p.minutos / total) * 100}%` }}
                >
                  {p.orden}
                </span>
              ))}
            </div>
            <span className="text-xs font-medium text-niebla">Situación y detalle</span>
          </div>

          {servicio.length === 0 && (
            <p className="text-sm text-niebla">No hay turnos completos para hoy: no hay plan de vueltas.</p>
          )}
          {servicio.map((u) => (
            <FilaUnidad key={u.codigo} unidad={u} total={total} ida={ida} />
          ))}

          <div className="grid grid-cols-[6.5rem_1fr_minmax(17rem,26rem)] gap-3 pt-1">
            <span />
            <div className="relative h-4 text-[10px] text-niebla">
              {marcas.map((m) => (
                <span
                  key={m}
                  className={`absolute top-0 font-mono whitespace-nowrap ${m === 0 ? '' : m === total ? '-translate-x-full' : '-translate-x-1/2'}`}
                  style={{ left: `${(m / total) * 100}%` }}
                >
                  {m} min
                </span>
              ))}
            </div>
            <span />
          </div>
        </div>
      </div>

      <section aria-label="Paraderos" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {ventana.paraderos.map((p) => (
          <TarjetaParadero key={p.orden} paradero={p} />
        ))}
      </section>

      {fuera.length > 0 && (
        <section aria-label="Fuera del servicio" className="rounded-xl bg-white p-4 ring-1 ring-linea">
          <h3 className="text-sm font-semibold">Fuera del servicio hoy</h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {fuera.map((u) => (
              <li key={u.codigo} className="flex items-center gap-2 text-sm">
                <Icono icono={ESTADO[u.estado].icono} className="size-4 text-niebla" />
                <span className="font-mono font-semibold">{u.codigo}</span>
                <span className="truncate text-niebla">
                  {ESTADO[u.estado].texto}
                  {u.motivo ? ` · ${u.motivo}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
