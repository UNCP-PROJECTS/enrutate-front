import { useCallback, useEffect, useMemo, useState } from 'react';
import { UserCheck, UserX } from 'lucide-react';
import * as api from '../api/cliente';
import { Combobox } from '../componentes/Combobox';
import { ModalConductor } from '../componentes/ModalConductor';
import { PastillaVencimiento } from '../componentes/PastillaVencimiento';
import { Tabla, type Columna } from '../componentes/Tabla';
import { fechaES } from '../dominio/formato';
import { hoyISO } from '../dominio/hora';
import type { Asignacion, Conductor, Sancion } from '../dominio/tipos';
import { Boton } from '../ui/Boton';
import { Icono } from '../ui/Icono';
import { Pill } from '../ui/Pill';

const celda = 'font-mono tabular-nums';

/** Sección: los conductores en una tabla con su licencia, su habilitación y su turno de hoy. Cada uno se abre en su ficha (RF-07 a RF-10, RF-24). */
export function ConductoresPage({ esAdministrador, puedeSancionar }: { esAdministrador: boolean; puedeSancionar: boolean }) {
  const [conductores, setConductores] = useState<Conductor[]>([]);
  const [sanciones, setSanciones] = useState<Sancion[]>([]);
  const [turnos, setTurnos] = useState<Asignacion[]>([]);
  const [seleccion, setSeleccion] = useState<number | 'nuevo' | null>(null);
  const [buscar, setBuscar] = useState('');
  const [error, setError] = useState<string | null>(null);
  const hoy = hoyISO();

  const cargar = useCallback(async () => {
    try {
      const [c, s, t] = await Promise.all([api.conductores(), api.sanciones(), api.asignaciones(hoy)]);
      setConductores(c);
      setSanciones(s);
      setTurnos(t);
      setError(null);
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  }, [hoy]);

  useEffect(() => {
    void cargar();
    const id = window.setInterval(() => void cargar(), 5000);
    return () => window.clearInterval(id);
  }, [cargar]);

  const texto = buscar.trim().toLowerCase();
  const visibles = texto
    ? conductores.filter((c) => [c.codigo, c.nombres, c.dni].some((campo) => campo.toLowerCase().includes(texto)))
    : conductores;

  const recomendaciones = useMemo(
    () =>
      conductores.map((c) => ({
        valor: c.codigo,
        etiqueta: `${c.codigo} · ${c.nombres}`,
        detalle: `DNI ${c.dni}`,
      })),
    [conductores],
  );

  const elegido = typeof seleccion === 'number' ? conductores.find((c) => c.id === seleccion) : undefined;

  /** Sanciones vigentes de un conductor, con el peor tipo como color de la pastilla. */
  const resumenSanciones = (id: number) => {
    const vigentes = sanciones.filter((s) => s.conductor === id && s.estado === 'vigente');
    const muyGraves = vigentes.filter((s) => s.tipo === 'muy_grave').length;
    const graves = vigentes.filter((s) => s.tipo === 'grave').length;
    const leves = vigentes.filter((s) => s.tipo === 'leve').length;
    const tono = muyGraves > 0 ? 'critica' : graves > 0 ? 'aviso' : 'neutro';
    return (
      <span className="flex flex-wrap items-center gap-1.5">
        <Pill tono={tono}>{vigentes.length} vigente{vigentes.length === 1 ? '' : 's'}</Pill>
        {vigentes.length > 0 && (
          <span className={`${celda} text-xs text-niebla`}>
            {muyGraves} MG · {graves} G · {leves} L
          </span>
        )}
      </span>
    );
  };

  /** El turno de hoy: unidad de la mañana y de la tarde, o una advertencia si no tiene ninguno. */
  const turnoDeHoy = (id: number) => {
    const mios = turnos.filter((a) => a.conductor === id);
    if (mios.length === 0) return <span className="text-niebla">sin turno hoy</span>;
    return (
      <span className={`${celda} text-sm`}>
        {mios
          .sort((a, b) => a.turno - b.turno)
          .map((a) => `T${a.turno} ${a.unidad_codigo}`)
          .join(' · ')}
      </span>
    );
  };

  const columnas: Columna<Conductor>[] = [
    {
      titulo: 'Conductor',
      render: (c) => (
        <span>
          <span className="font-mono font-semibold">{c.codigo}</span>
          <span className="block text-sm">{c.nombres}</span>
        </span>
      ),
    },
    {
      titulo: 'Licencia',
      render: (c) =>
        c.licencia_activa ? (
          <span className="space-y-1">
            <PastillaVencimiento iso={c.licencia_vencimiento} hoy={hoy} />
            <span className={`block text-xs ${celda}`}>vence {fechaES(c.licencia_vencimiento)}</span>
          </span>
        ) : (
          <Pill tono="critica">Inactiva</Pill>
        ),
    },
    {
      titulo: 'Habilitación',
      render: (c) =>
        c.suspendido_hasta ? (
          <Pill tono="critica">
            <Icono icono={UserX} className="size-3.5" />
            Suspendido hasta {fechaES(c.suspendido_hasta)}
          </Pill>
        ) : (
          <Pill tono="ok">
            <Icono icono={UserCheck} className="size-3.5" />
            Habilitado
          </Pill>
        ),
    },
    { titulo: 'Sanciones', render: (c) => resumenSanciones(c.id) },
    { titulo: 'Turno de hoy', render: (c) => turnoDeHoy(c.id) },
    {
      titulo: '',
      render: (c) => (
        <Boton variante="secundario" onClick={() => setSeleccion(c.id)} aria-label={`Abrir la ficha de ${c.codigo}`}>
          Abrir
        </Boton>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {error && (
        <p role="alert" className="rounded-md bg-critica/10 px-3 py-2 text-sm text-critica">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className={`${celda} text-sm text-niebla`}>
          {conductores.length} conductores · {conductores.filter((c) => c.suspendido_hasta).length} suspendidos
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-72">
            <Combobox<string>
              etiqueta="Buscar por código, nombre o DNI"
              libre
              opciones={recomendaciones}
              valor={buscar || null}
              onCambiar={setBuscar}
              placeholder="Por ejemplo C-05 o un nombre"
              vacio="Escribe el código, el nombre o el DNI."
            />
          </div>
          {esAdministrador && <Boton onClick={() => setSeleccion('nuevo')}>Nuevo conductor</Boton>}
        </div>
      </div>

      <Tabla
        columnas={columnas}
        filas={visibles}
        claveFila={(c) => c.id}
        alElegir={(c) => setSeleccion(c.id)}
        vacio={texto ? 'Ningún conductor coincide con la búsqueda.' : 'No hay conductores registrados.'}
      />

      {seleccion !== null && (seleccion === 'nuevo' || elegido) && (
        <ModalConductor
          key={String(seleccion)}
          conductor={seleccion === 'nuevo' ? null : elegido ?? null}
          sanciones={sanciones}
          turnos={turnos}
          esAdministrador={esAdministrador}
          puedeSancionar={puedeSancionar}
          onCerrar={() => setSeleccion(null)}
          onCambio={() => void cargar()}
        />
      )}
    </div>
  );
}
