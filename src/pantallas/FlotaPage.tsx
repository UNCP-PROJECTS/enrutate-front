import { useCallback, useEffect, useMemo, useState } from 'react';
import { Ban, CircleCheck, Lock, Plus } from 'lucide-react';
import * as api from '../api/cliente';
import { Combobox } from '../componentes/Combobox';
import { ModalVehiculo } from '../componentes/ModalVehiculo';
import { PastillaVencimiento } from '../componentes/PastillaVencimiento';
import { Tabla, type Columna } from '../componentes/Tabla';
import { fechaES } from '../dominio/formato';
import { hoyISO } from '../dominio/hora';
import type { Asignacion, Conductor, Documento, Flota, Vehiculo } from '../dominio/tipos';
import { Boton } from '../ui/Boton';
import { Icono } from '../ui/Icono';
import { Pill } from '../ui/Pill';

const celda = 'font-mono tabular-nums';

/** Sección: la flota en una tabla para decidir de un vistazo. Cada vehículo se abre en su ficha (RF-05, RF-06, RF-26). */
export function FlotaPage({ esAdministrador, puedeBloquear }: { esAdministrador: boolean; puedeBloquear: boolean }) {
  const [flota, setFlota] = useState<Flota[]>([]);
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [conductores, setConductores] = useState<Conductor[]>([]);
  const [turnos, setTurnos] = useState<Asignacion[]>([]);
  const [seleccion, setSeleccion] = useState<number | 'nuevo' | null>(null);
  const [buscar, setBuscar] = useState('');
  const [error, setError] = useState<string | null>(null);
  const hoy = hoyISO();

  const cargar = useCallback(async () => {
    try {
      const [f, v, d, c, t] = await Promise.all([
        api.flota(),
        api.vehiculos(),
        api.documentos(),
        api.conductores(),
        api.asignaciones(hoy),
      ]);
      setFlota(f);
      setVehiculos(v);
      setDocumentos(d);
      setConductores(c);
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
    ? flota.filter((u) => [u.codigo_interno, u.placa].some((campo) => campo.toLowerCase().includes(texto)))
    : flota;
  const aptas = flota.filter((u) => !u.motivo).length;

  const recomendaciones = useMemo(
    () =>
      flota.map((u) => ({
        valor: u.codigo_interno,
        etiqueta: u.codigo_interno,
        detalle: `placa ${u.placa}${u.motivo ? ' · no apta' : ''}`,
      })),
    [flota],
  );

  /** El documento de cada tipo que vence más tarde: así se ve también uno vencido, no solo el vigente. */
  const ultimo = (unidad: number, tipo: Documento['tipo']) =>
    documentos
      .filter((d) => d.unidad === unidad && d.tipo === tipo)
      .sort((a, b) => b.vencimiento.localeCompare(a.vencimiento))[0];

  const elegido = typeof seleccion === 'number' ? vehiculos.find((v) => v.id === seleccion) : undefined;
  const fichaElegida = typeof seleccion === 'number' ? flota.find((f) => f.id === seleccion) : undefined;

  const turnoDe = (unidad: Flota) =>
    unidad.turnos.map((t) =>
      t.conductor ? (
        <span key={t.turno} className="block">
          <span className="font-mono text-xs text-niebla">T{t.turno}</span>{' '}
          <span className="font-semibold">{t.conductor.codigo}</span>
          {t.motivo && <span className="block text-xs text-critica">{t.motivo}</span>}
        </span>
      ) : (
        <span key={t.turno} className="block text-critica">
          T{t.turno} sin conductor
        </span>
      ),
    );

  const columnas: Columna<Flota>[] = [
    {
      titulo: 'Vehículo',
      render: (u) => (
        <span>
          <span className="font-mono font-semibold">{u.codigo_interno}</span>
          <span className={`block text-xs text-niebla ${celda}`}>{u.placa}</span>
        </span>
      ),
    },
    {
      titulo: 'Estado',
      render: (u) =>
        u.motivo ? (
          <span>
            <Pill tono="critica">
              <Icono icono={Ban} className="size-3.5" />
              No apta
            </Pill>
            <span className="block text-xs text-critica">{u.motivo}</span>
          </span>
        ) : (
          <Pill tono="ok">
            <Icono icono={CircleCheck} className="size-3.5" />
            Apta
          </Pill>
        ),
    },
    {
      titulo: 'SOAT',
      render: (u) => {
        const doc = ultimo(u.id, 'soat');
        return doc ? (
          <span className="space-y-1">
            <PastillaVencimiento iso={doc.vencimiento} hoy={hoy} />
            <span className={`block text-xs ${celda}`}>vence {fechaES(doc.vencimiento)}</span>
          </span>
        ) : (
          <Pill tono="critica">Sin registrar</Pill>
        );
      },
    },
    {
      titulo: 'Revisión técnica',
      render: (u) => {
        const doc = ultimo(u.id, 'revision_tecnica');
        return doc ? (
          <span className="space-y-1">
            <PastillaVencimiento iso={doc.vencimiento} hoy={hoy} />
            <span className={`block text-xs ${celda}`}>vence {fechaES(doc.vencimiento)}</span>
          </span>
        ) : (
          <Pill tono="critica">Sin registrar</Pill>
        );
      },
    },
    { titulo: 'Turnos de hoy', render: (u) => <span className="text-sm">{turnoDe(u)}</span> },
    {
      titulo: 'Bloqueo',
      render: (u) =>
        u.bloqueo_motivo ? (
          <Pill tono="critica">
            <Icono icono={Lock} className="size-3.5" />
            Bloqueada
          </Pill>
        ) : (
          <span className="text-niebla">—</span>
        ),
    },
    {
      titulo: '',
      render: (u) => (
        <Boton variante="secundario" onClick={() => setSeleccion(u.id)} aria-label={`Abrir la ficha de ${u.codigo_interno}`}>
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
        <div className="flex flex-wrap items-center gap-3">
          <p className={`${celda} text-sm text-niebla`}>
            {flota.length} vehículos · {aptas} aptos · {flota.length - aptas} no aptos
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-72">
            <Combobox<string>
              etiqueta="Buscar por código o placa"
              libre
              opciones={recomendaciones}
              valor={buscar || null}
              onCambiar={setBuscar}
              placeholder="Por ejemplo U-05 o J1A"
              vacio="Escribe el código o la placa."
            />
          </div>
          {esAdministrador && (
            <Boton onClick={() => setSeleccion('nuevo')}>
              <Icono icono={Plus} className="size-4" />
              Nuevo vehículo
            </Boton>
          )}
        </div>
      </div>

      <Tabla
        columnas={columnas}
        filas={visibles}
        claveFila={(u) => u.id}
        alElegir={(u) => setSeleccion(u.id)}
        vacio={texto ? 'Ningún vehículo coincide con la búsqueda.' : 'No hay vehículos registrados.'}
      />

      {seleccion !== null && (seleccion === 'nuevo' || elegido) && (
        <ModalVehiculo
          key={String(seleccion)}
          unidad={seleccion === 'nuevo' ? null : elegido ?? null}
          flota={fichaElegida}
          documentos={documentos}
          conductores={conductores}
          turnos={typeof seleccion === 'number' ? turnos.filter((a) => a.unidad === seleccion) : []}
          esAdministrador={esAdministrador}
          puedeBloquear={puedeBloquear}
          onCerrar={() => setSeleccion(null)}
          onCambio={() => void cargar()}
        />
      )}
    </div>
  );
}
