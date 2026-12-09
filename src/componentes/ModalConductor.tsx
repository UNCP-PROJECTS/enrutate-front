import { useState } from 'react';
import { Gavel, Pencil, Trash2, UserCheck, UserX, X } from 'lucide-react';
import * as api from '../api/cliente';
import { CAMPO_MOTIVO_ANULACION, CAMPOS_CONDUCTOR, CAMPOS_SANCION } from '../dominio/campos';
import { fechaES } from '../dominio/formato';
import { hoyISO } from '../dominio/hora';
import type { Asignacion, Conductor, Sancion } from '../dominio/tipos';
import { Boton } from '../ui/Boton';
import { Icono } from '../ui/Icono';
import { Pill } from '../ui/Pill';
import { FichaDatos } from './FichaDatos';
import { Formulario } from './Formulario';
import { Modal } from './Modal';
import { PastillaVencimiento } from './PastillaVencimiento';
import { Pestanas } from './Pestanas';
import { Tabla, type Columna } from './Tabla';

type Pestana = 'datos' | 'sanciones' | 'turnos';

const TIPO_SANCION: Record<Sancion['tipo'], { etiqueta: string; tono: 'neutro' | 'aviso' | 'critica' }> = {
  leve: { etiqueta: 'Leve', tono: 'neutro' },
  grave: { etiqueta: 'Grave', tono: 'aviso' },
  muy_grave: { etiqueta: 'Muy grave', tono: 'critica' },
};

/**
 * Ficha de un conductor: sus datos y su licencia, sus sanciones y sus turnos de hoy. Alta y cambio usan la misma lista
 * de campos (dominio/campos.ts). Las sanciones se registran y se anulan aquí, nunca se borran (RN-34).
 */
export function ModalConductor({
  conductor,
  sanciones,
  turnos,
  esAdministrador,
  puedeSancionar,
  onCerrar,
  onCambio,
}: {
  /** Null para dar de alta un conductor nuevo. */
  conductor: Conductor | null;
  sanciones: Sancion[];
  turnos: Asignacion[];
  esAdministrador: boolean;
  puedeSancionar: boolean;
  onCerrar: () => void;
  onCambio: () => void;
}) {
  const [pestana, setPestana] = useState<Pestana>('datos');
  const [editando, setEditando] = useState(conductor === null);
  const [sancionando, setSancionando] = useState(false);
  const [anulando, setAnulando] = useState<Sancion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const hoy = hoyISO();

  const mias = conductor ? sanciones.filter((s) => s.conductor === conductor.id) : [];
  const vigentes = mias.filter((s) => s.estado === 'vigente');
  const turnosDeHoy = conductor ? turnos.filter((a) => a.conductor === conductor.id) : [];

  const guardarDatos = async (datos: Record<string, unknown>) => {
    await api.guardar('conductores', conductor?.id ?? null, datos);
    onCambio();
    if (conductor) {
      setEditando(false);
      setAviso('Datos guardados.');
    } else {
      onCerrar();
    }
  };

  const eliminar = async () => {
    if (!conductor) return;
    if (!window.confirm(`¿Eliminar a ${conductor.codigo} · ${conductor.nombres}? No se puede deshacer.`)) return;
    try {
      await api.eliminar('conductores', conductor.id);
      onCambio();
      onCerrar();
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  };

  /** Ejecuta una acción, muestra su error o su aviso y refresca los datos de la página. */
  const ejecutar = async (accion: () => Promise<unknown>, mensajeOk: string, despues?: () => void) => {
    setError(null);
    setAviso(null);
    try {
      await accion();
      setAviso(mensajeOk);
      despues?.();
      onCambio();
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  };

  const registrarSancion = async (datos: Record<string, unknown>) => {
    if (!conductor) return;
    await api.registrarSancion(conductor.id, String(datos.tipo), String(datos.motivo), String(datos.fecha));
    setSancionando(false);
    onCambio();
    setAviso('Sanción registrada. Si acumula lo que fija la regla, la habilitación se suspende.');
  };

  const anularSancion = async (datos: Record<string, unknown>) => {
    if (!anulando) return;
    await api.anularSancion(anulando.id, String(datos.motivo ?? ''));
    setAnulando(null);
    onCambio();
    setAviso('Sanción anulada.');
  };

  const titulo = conductor ? `${conductor.codigo} · ${conductor.nombres}` : 'Nuevo conductor';
  const subtitulo = conductor
    ? `DNI ${conductor.dni} · ${conductor.suspendido_hasta ? `suspendido hasta ${fechaES(conductor.suspendido_hasta)}` : 'habilitado'}`
    : 'Completa los datos y la licencia para habilitarlo.';

  const pestanas: { id: Pestana; texto: string; cuenta?: number }[] = conductor
    ? [
        { id: 'datos', texto: 'Datos y licencia' },
        { id: 'sanciones', texto: 'Sanciones', cuenta: vigentes.length },
        { id: 'turnos', texto: 'Turnos de hoy', cuenta: turnosDeHoy.length },
      ]
    : [{ id: 'datos', texto: 'Datos y licencia' }];

  const acciones =
    conductor && esAdministrador && !editando ? (
      <>
        <Boton variante="secundario" onClick={() => setEditando(true)}>
          <Icono icono={Pencil} className="size-4" />
          Editar
        </Boton>
        {conductor.suspendido_hasta && (
          <Boton variante="secundario" onClick={() => void ejecutar(() => api.levantarSuspension(conductor.id), 'Suspensión levantada.')}>
            <Icono icono={UserCheck} className="size-4" />
            Levantar suspensión
          </Boton>
        )}
        <Boton variante="fantasma" onClick={() => void eliminar()}>
          <Icono icono={Trash2} className="size-4" />
          Eliminar
        </Boton>
      </>
    ) : undefined;

  const columnasSanciones: Columna<Sancion>[] = [
    { titulo: 'Fecha', render: (s) => <span className="font-mono">{fechaES(s.fecha)}</span> },
    { titulo: 'Tipo', render: (s) => <Pill tono={TIPO_SANCION[s.tipo].tono}>{TIPO_SANCION[s.tipo].etiqueta}</Pill> },
    { titulo: 'Motivo', render: (s) => s.motivo },
    {
      titulo: 'Estado',
      render: (s) =>
        s.estado === 'vigente' ? (
          <Pill tono="ok">Vigente</Pill>
        ) : (
          <span>
            <Pill tono="neutro">Anulada</Pill>
            {s.anulacion_motivo && <span className="block text-xs text-niebla">{s.anulacion_motivo}</span>}
          </span>
        ),
    },
    { titulo: 'Registró', render: (s) => s.registrada_por_nombre ?? '—' },
    {
      titulo: '',
      render: (s) =>
        esAdministrador && s.estado === 'vigente' ? (
          <Boton variante="fantasma" onClick={() => setAnulando(s)}>
            <Icono icono={X} className="size-4" />
            Anular
          </Boton>
        ) : null,
    },
  ];

  return (
    <Modal abierto titulo={titulo} subtitulo={subtitulo} acciones={acciones} onCerrar={onCerrar}>
      <div className="space-y-5">
        {error && (
          <p role="alert" className="rounded-md bg-critica/10 px-3 py-2 text-sm text-critica">
            {error}
          </p>
        )}
        {aviso && !error && <p role="status" className="rounded-md bg-white px-3 py-2 text-sm text-niebla ring-1 ring-linea">{aviso}</p>}

        {pestanas.length > 1 && <Pestanas opciones={pestanas} valor={pestana} onCambiar={setPestana} />}

        {pestana === 'datos' && (
          <section aria-label="Datos del conductor">
            {editando || !conductor ? (
              <Formulario
                key={`datos-${conductor?.id ?? 'nuevo'}`}
                titulo={conductor ? 'Cambiar los datos' : 'Alta del conductor'}
                campos={CAMPOS_CONDUCTOR}
                inicial={conductor ? { ...conductor } : { licencia_activa: true }}
                onGuardar={guardarDatos}
                onCancelar={() => (conductor ? setEditando(false) : onCerrar())}
              />
            ) : (
              <FichaDatos
                items={[
                  { etiqueta: 'Código', valor: <span className="font-mono">{conductor.codigo}</span> },
                  { etiqueta: 'DNI', valor: <span className="font-mono">{conductor.dni}</span> },
                  { etiqueta: 'Nombres y apellidos', valor: conductor.nombres },
                  { etiqueta: 'Número de licencia', valor: <span className="font-mono">{conductor.licencia_numero}</span> },
                  { etiqueta: 'Categoría', valor: conductor.licencia_categoria },
                  { etiqueta: 'Emisión de la licencia', valor: <span className="font-mono">{fechaES(conductor.licencia_emision)}</span> },
                  {
                    etiqueta: 'Vencimiento de la licencia',
                    valor: (
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-mono">{fechaES(conductor.licencia_vencimiento)}</span>
                        <PastillaVencimiento iso={conductor.licencia_vencimiento} hoy={hoy} />
                      </span>
                    ),
                  },
                  {
                    etiqueta: 'Licencia',
                    valor: conductor.licencia_activa ? <Pill tono="ok">Activa</Pill> : <Pill tono="critica">Inactiva</Pill>,
                  },
                  {
                    etiqueta: 'Habilitación',
                    valor: conductor.suspendido_hasta ? (
                      <Pill tono="critica">
                        <Icono icono={UserX} className="size-3.5" />
                        Suspendido hasta {fechaES(conductor.suspendido_hasta)}
                      </Pill>
                    ) : (
                      <Pill tono="ok">
                        <Icono icono={UserCheck} className="size-3.5" />
                        Habilitado
                      </Pill>
                    ),
                  },
                ]}
              />
            )}
          </section>
        )}

        {pestana === 'sanciones' && conductor && (
          <section aria-label="Sanciones del conductor" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-niebla">
                Vigentes: {vigentes.filter((s) => s.tipo === 'leve').length} leves · {vigentes.filter((s) => s.tipo === 'grave').length} graves ·{' '}
                {vigentes.filter((s) => s.tipo === 'muy_grave').length} muy graves. Las sanciones no se borran: se anulan con motivo.
              </p>
              {puedeSancionar && !sancionando && (
                <Boton onClick={() => setSancionando(true)}>
                  <Icono icono={Gavel} className="size-4" />
                  Registrar sanción
                </Boton>
              )}
            </div>
            {sancionando && (
              <Formulario
                key="sancion"
                titulo={`Sancionar a ${conductor.codigo}`}
                campos={CAMPOS_SANCION}
                inicial={{ tipo: 'grave', fecha: hoy }}
                onGuardar={registrarSancion}
                onCancelar={() => setSancionando(false)}
              />
            )}
            {anulando && (
              <Formulario
                key={`anular-${anulando.id}`}
                titulo={`Anular la sanción del ${fechaES(anulando.fecha)}`}
                campos={CAMPO_MOTIVO_ANULACION}
                onGuardar={anularSancion}
                onCancelar={() => setAnulando(null)}
              />
            )}
            <Tabla columnas={columnasSanciones} filas={mias} claveFila={(s) => s.id} vacio="Este conductor no tiene sanciones registradas." />
          </section>
        )}

        {pestana === 'turnos' && conductor && (
          <section aria-label="Turnos de hoy del conductor" className="space-y-3">
            <p className="text-sm text-niebla">
              Los turnos se cambian desde la ficha de cada vehículo, en Flota. Aquí se ve en qué unidad maneja hoy.
            </p>
            {turnosDeHoy.length === 0 ? (
              <p className="rounded-xl bg-white p-4 text-sm ring-1 ring-linea">Hoy no tiene ningún turno asignado.</p>
            ) : (
              <FichaDatos
                items={turnosDeHoy.map((a) => ({
                  etiqueta: `Turno ${a.turno} · ${a.turno === 1 ? 'vueltas 1 a 4' : 'vueltas 5 a 8'}`,
                  valor: <span className="font-mono">{a.unidad_codigo}</span>,
                }))}
              />
            )}
          </section>
        )}
      </div>
    </Modal>
  );
}
