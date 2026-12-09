import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import * as api from '../api/cliente';
import { Combobox } from '../componentes/Combobox';
import { Formulario, type CampoFormulario } from '../componentes/Formulario';
import { Tabla, type Columna } from '../componentes/Tabla';
import { VentanaRepresentacion } from '../componentes/VentanaRepresentacion';
import { fechaES } from '../dominio/formato';
import { hoyISO } from '../dominio/hora';
import type { FilaPrograma, Ruta, Ventana } from '../dominio/tipos';
import { Boton } from '../ui/Boton';
import { Icono } from '../ui/Icono';
import { Pill } from '../ui/Pill';

const celda = 'font-mono tabular-nums';

const ESTADO: Record<string, { texto: string; tono: 'ok' | 'aviso' | 'critica' | 'neutro' }> = {
  previsto: { texto: 'Previsto', tono: 'neutro' },
  programada: { texto: 'En camino', tono: 'neutro' },
  cola: { texto: 'En cola', tono: 'aviso' },
  despachada: { texto: 'Despachada', tono: 'ok' },
  bloqueada: { texto: 'No apta', tono: 'critica' },
};

const REGISTRO: Record<string, string> = { manual: 'Manual', automatico: 'Automático' };

/** Los parámetros que, al cambiar, cambian las horas de todas las vueltas: reinician el día de hoy. */
const HORARIO = ['inicio_servicio', 'fin_servicio', 'headway_min', 'tiempo_vuelta_min'] as const;

const hora = (valor: string) => valor.slice(0, 5);

function camposDeParametros(): CampoFormulario[] {
  return [
    { nombre: 'inicio_servicio', etiqueta: 'Inicio del servicio', tipo: 'time', requerido: true, ayuda: 'Primera salida del paradero inicial.' },
    { nombre: 'fin_servicio', etiqueta: 'Fin del servicio', tipo: 'time', requerido: true, ayuda: 'Hasta esta hora empiezan las salidas.' },
    {
      nombre: 'headway_min', etiqueta: 'Intervalo entre salidas (min)', tipo: 'number', requerido: true,
      sugerencias: ['5', '8', '10', '12', '15'], ayuda: 'Recomendado: 10. Con 13 unidades y 100 min de vuelta, el mínimo es 8.',
    },
    {
      nombre: 'tiempo_vuelta_min', etiqueta: 'Tiempo de una vuelta (min)', tipo: 'number', requerido: true,
      sugerencias: ['90', '100', '110', '120'], ayuda: 'Ida, final, regreso y espera.',
    },
    { nombre: 'vueltas_min', etiqueta: 'Vueltas mínimas por unidad', tipo: 'number', requerido: true, sugerencias: ['6', '7'] },
    { nombre: 'vueltas_max', etiqueta: 'Vueltas máximas por unidad', tipo: 'number', requerido: true, sugerencias: ['8', '9'], ayuda: 'Dos turnos de cuatro vueltas: 8 como máximo.' },
    {
      nombre: 'umbral_consideracion_min', etiqueta: 'Umbral de consideración (min)', tipo: 'number', requerido: true,
      sugerencias: ['2', '3', '4'], ayuda: 'Desde aquí se avisa, en cualquier sentido.',
    },
    {
      nombre: 'umbral_automatico_min', etiqueta: 'Registro automático (min)', tipo: 'number', requerido: true,
      sugerencias: ['3', '5', '10'], ayuda: 'Tiempo de espera antes de que el sistema registre el paso solo.',
    },
  ];
}

/**
 * Sección de programación (RF-22 y RF-03): la ventana de representación de hoy, los parámetros de la ruta y las vueltas
 * de cada fecha. Los parámetros se aplican al día de hoy; si cambia el horario, el día se vuelve a cargar.
 */
export function ProgramacionPage({
  rutaId,
  esAdministrador,
  puedeGenerar,
}: {
  rutaId: number;
  esAdministrador: boolean;
  puedeGenerar: boolean;
}) {
  const [ruta, setRuta] = useState<Ruta | null>(null);
  const [ventana, setVentana] = useState<Ventana | null>(null);
  const [fecha, setFecha] = useState(hoyISO());
  const [filas, setFilas] = useState<FilaPrograma[]>([]);
  const [unidad, setUnidad] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [versionFormulario, setVersionFormulario] = useState(0);

  const cargar = useCallback(async () => {
    try {
      const [r, v, f] = await Promise.all([api.rutas(), api.ventana(rutaId), api.programacion(rutaId, fecha)]);
      setRuta(r.find((x) => x.id === rutaId) ?? null);
      setVentana(v);
      setFilas(f);
      setError(null);
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  }, [rutaId, fecha]);

  useEffect(() => {
    void cargar();
    const id = window.setInterval(() => void cargar(), 5000);
    return () => window.clearInterval(id);
  }, [cargar]);

  const unidades = useMemo(() => [...new Set(filas.map((f) => f.unidad))].sort(), [filas]);

  async function generar() {
    try {
      const r = await api.generarProgramacion(rutaId);
      setAviso(
        r.generados.length
          ? `Turnos copiados a ${r.generados.length} días: ${r.generados.map(fechaES).join(', ')}.`
          : 'Los próximos 7 días ya tienen turnos.',
      );
      await cargar();
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  }

  async function guardarParametros(datos: Record<string, unknown>) {
    const horarioCambia = ruta !== null && HORARIO.some((campo) => {
      const nuevo = String(datos[campo] ?? '');
      const actual = String(ruta[campo]);
      return campo.endsWith('servicio') ? hora(nuevo) !== hora(actual) : nuevo !== actual;
    });
    await api.guardar('rutas', rutaId, datos);
    setAviso(
      horarioCambia
        ? 'Parámetros guardados. El día de hoy se volvió a cargar con ellos.'
        : 'Parámetros guardados. Las vueltas pendientes de hoy se rehicieron con ellos.',
    );
    setError(null);
    await cargar();
  }

  async function reiniciarHoy() {
    try {
      await api.reiniciarDia();
      setAviso('El día de hoy se volvió a cargar con los parámetros y los turnos actuales.');
      await cargar();
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  }

  if (!ruta || !ventana) return <p className="text-sm text-niebla">{error ?? 'Cargando la programación…'}</p>;

  const visibles = unidad ? filas.filter((f) => f.unidad === unidad) : filas;
  const hoy = fecha === hoyISO();
  const previstas = filas.filter((f) => f.previsto).length;

  const columnas: Columna<FilaPrograma>[] = [
    { titulo: 'Vuelta', render: (f) => <span className={celda}>{f.vuelta}</span> },
    { titulo: 'Unidad', render: (f) => <span className="font-semibold">{f.unidad}</span> },
    { titulo: 'Conductor', render: (f) => f.conductor ?? <span className="text-critica">sin conductor</span> },
    { titulo: 'Programada', render: (f) => <span className={celda}>{f.programada}</span> },
    { titulo: 'Llega al paradero', render: (f) => <span className={celda}>{f.llegada}</span> },
    { titulo: 'Hora mínima', render: (f) => <span className={celda}>{f.hms}</span> },
    { titulo: 'Salió', render: (f) => <span className={celda}>{f.salida ?? '—'}</span> },
    {
      titulo: 'Desvío',
      render: (f) =>
        f.desvio_salida_min === null ? (
          '—'
        ) : (
          <span className={`${celda} whitespace-nowrap`}>
            {Math.round(f.desvio_salida_min) > 0 ? '+' : ''}
            {Math.round(f.desvio_salida_min)} min
          </span>
        ),
    },
    {
      titulo: 'Estado',
      render: (f) => {
        const e = ESTADO[f.estado] ?? { texto: f.estado, tono: 'neutro' as const };
        return <Pill tono={e.tono}>{e.texto}</Pill>;
      },
    },
    { titulo: 'Registro', render: (f) => (f.origen ? REGISTRO[f.origen] ?? f.origen : '—') },
  ];

  return (
    <div className="space-y-6">
      {(error || aviso) && (
        <p
          role={error ? 'alert' : 'status'}
          className={`rounded-md px-3 py-2 text-sm ${error ? 'bg-critica/10 text-critica' : 'bg-white text-niebla ring-1 ring-linea'}`}
        >
          {error ?? aviso}
        </p>
      )}

      <section className="space-y-3">
        <h2 className="text-base font-semibold">Ventana de representación de hoy</h2>
        <VentanaRepresentacion ventana={ventana} />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{ruta.nombre}: parámetros</h2>
          {esAdministrador && (
            <Boton variante="secundario" onClick={() => void reiniciarHoy()}>
              <Icono icono={RotateCcw} className="size-4" />
              Volver a empezar hoy con estos parámetros
            </Boton>
          )}
        </div>
        {esAdministrador ? (
          <div className="space-y-3">
            <p className="text-sm text-niebla">
              Cambiar el horario, el intervalo o el tiempo de vuelta vuelve a cargar el día de hoy. Los umbrales y los rangos solo
              rehacen las vueltas que todavía no han salido.
            </p>
            <Formulario
              key={versionFormulario}
              titulo="Parámetros de la ruta"
              campos={camposDeParametros()}
              inicial={{
                inicio_servicio: hora(ruta.inicio_servicio),
                fin_servicio: hora(ruta.fin_servicio),
                headway_min: ruta.headway_min,
                tiempo_vuelta_min: ruta.tiempo_vuelta_min,
                vueltas_min: ruta.vueltas_min,
                vueltas_max: ruta.vueltas_max,
                umbral_consideracion_min: ruta.umbral_consideracion_min,
                umbral_automatico_min: ruta.umbral_automatico_min,
              }}
              onGuardar={guardarParametros}
              onCancelar={() => setVersionFormulario((n) => n + 1)}
            />
          </div>
        ) : (
          <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[
              ['Horario de salidas', `${hora(ruta.inicio_servicio)} a ${hora(ruta.fin_servicio)}`],
              ['Intervalo entre salidas', `${ruta.headway_min} min`],
              ['Tiempo de una vuelta', `${ruta.tiempo_vuelta_min} min`],
              ['Vueltas por unidad', `de ${ruta.vueltas_min} a ${ruta.vueltas_max}`],
              ['Umbral de consideración', `${ruta.umbral_consideracion_min} min, en cualquier sentido`],
              ['Registro automático', `${ruta.umbral_automatico_min} min después de la hora mínima`],
            ].map(([etiqueta, valor]) => (
              <div key={etiqueta} className="rounded-xl bg-white p-4 ring-1 ring-linea">
                <dt className="text-xs text-niebla">{etiqueta}</dt>
                <dd className="mt-1 font-mono text-sm font-semibold">{valor}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-base font-semibold">
            Vueltas del {fechaES(fecha)}{' '}
            <span className={`${celda} text-niebla`}>
              ({filas.length} vueltas{previstas > 0 ? `, ${previstas} previstas` : ''})
            </span>
          </h2>
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <label htmlFor="fecha-programacion" className="block text-xs font-medium text-niebla">
                Fecha
              </label>
              <input
                id="fecha-programacion"
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value || hoyISO())}
                className="rounded-md bg-white px-3 py-2 text-sm ring-1 ring-linea outline-none focus-visible:ring-2 focus-visible:ring-acento"
              />
            </div>
            <div className="w-56">
              <Combobox<string>
                etiqueta="Unidad"
                opciones={unidades.map((u) => ({ valor: u, etiqueta: u }))}
                valor={unidad}
                onCambiar={setUnidad}
                placeholder="Todas las unidades"
                vacio="Ninguna unidad tiene vueltas en esta fecha."
              />
            </div>
            {unidad && (
              <Boton variante="fantasma" onClick={() => setUnidad(null)}>
                Ver todas
              </Boton>
            )}
            {puedeGenerar && (
              <Boton variante="secundario" onClick={() => void generar()}>
                Generar próximos 7 días
              </Boton>
            )}
          </div>
        </div>
        {!hoy && (
          <p className="text-sm text-niebla">
            Vista de otro día: las vueltas previstas salen de las asignaciones de esa fecha y de su rotación.
          </p>
        )}
        <Tabla
          columnas={columnas}
          filas={visibles}
          claveFila={(f) => f.id ?? `${f.unidad}-${f.programada}`}
          vacio="No hay turnos completos para esta fecha. Asígnalos en Conductores o genera los próximos 7 días."
        />
      </section>
    </div>
  );
}
