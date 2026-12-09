import { useState } from 'react';
import { Lock, LockOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import * as api from '../api/cliente';
import { CAMPO_MOTIVO_BLOQUEO, CAMPOS_DOCUMENTO, CAMPOS_VEHICULO } from '../dominio/campos';
import { fechaES } from '../dominio/formato';
import { hoyISO } from '../dominio/hora';
import type { Asignacion, Conductor, Documento, Flota, Vehiculo } from '../dominio/tipos';
import { Boton } from '../ui/Boton';
import { Icono } from '../ui/Icono';
import { Pill } from '../ui/Pill';
import { Combobox } from './Combobox';
import { FichaDatos } from './FichaDatos';
import { Formulario } from './Formulario';
import { Modal } from './Modal';
import { PastillaVencimiento } from './PastillaVencimiento';
import { Pestanas } from './Pestanas';
import { Tabla, type Columna } from './Tabla';

type Pestana = 'datos' | 'documentos' | 'turnos' | 'bloqueo';

const ETIQUETA_DOCUMENTO: Record<Documento['tipo'], string> = { soat: 'SOAT', revision_tecnica: 'Revisión técnica' };

/**
 * Ficha de un vehículo: todos sus datos, sus documentos, sus turnos de hoy y su bloqueo. Sirve para dar de alta,
 * ver y cambiar. Alta y cambio usan la misma lista de campos (dominio/campos.ts).
 */
export function ModalVehiculo({
  unidad,
  flota,
  documentos,
  conductores,
  turnos,
  esAdministrador,
  puedeBloquear,
  onCerrar,
  onCambio,
}: {
  /** Null para dar de alta un vehículo nuevo. */
  unidad: Vehiculo | null;
  flota: Flota | undefined;
  documentos: Documento[];
  conductores: Conductor[];
  turnos: Asignacion[];
  esAdministrador: boolean;
  puedeBloquear: boolean;
  onCerrar: () => void;
  onCambio: () => void;
}) {
  const [pestana, setPestana] = useState<Pestana>('datos');
  const [editando, setEditando] = useState(unidad === null);
  const [documentoEnEdicion, setDocumentoEnEdicion] = useState<Documento | 'nuevo' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const hoy = hoyISO();

  const docs = unidad ? documentos.filter((d) => d.unidad === unidad.id) : [];
  const turnoDe = (numero: number) => turnos.find((a) => a.turno === numero);

  /** Ejecuta una acción, muestra su error y refresca los datos de la página. */
  const ejecutar = async (accion: () => Promise<unknown>, mensajeOk?: string) => {
    setError(null);
    setAviso(null);
    try {
      await accion();
      if (mensajeOk) setAviso(mensajeOk);
      onCambio();
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  };

  const guardarDatos = async (datos: Record<string, unknown>) => {
    await api.guardar('unidades', unidad?.id ?? null, datos);
    onCambio();
    if (unidad) {
      setEditando(false);
      setAviso('Datos guardados.');
    } else {
      onCerrar();
    }
  };

  const eliminar = async () => {
    if (!unidad) return;
    if (!window.confirm(`¿Eliminar el vehículo ${unidad.codigo_interno}? Se borran también sus documentos. No se puede deshacer.`)) return;
    try {
      await api.eliminar('unidades', unidad.id);
      onCambio();
      onCerrar();
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  };

  const guardarDocumento = async (datos: Record<string, unknown>) => {
    if (!unidad) return;
    const id = documentoEnEdicion && documentoEnEdicion !== 'nuevo' ? documentoEnEdicion.id : null;
    await api.guardar('documentos', id, { ...datos, unidad: unidad.id });
    setDocumentoEnEdicion(null);
    onCambio();
    setAviso('Documento guardado.');
  };

  const eliminarDocumento = async (doc: Documento) => {
    if (!window.confirm(`¿Eliminar el documento ${ETIQUETA_DOCUMENTO[doc.tipo]} número ${doc.numero}? No se puede deshacer.`)) return;
    await ejecutar(() => api.eliminar('documentos', doc.id), 'Documento eliminado.');
  };

  /** Cambia el conductor de un turno de hoy: crea, cambia o quita la asignación según el valor. */
  const cambiarTurno = async (numero: number, valor: string) => {
    if (!unidad) return;
    const actual = turnoDe(numero);
    await ejecutar(async () => {
      if (!valor && actual) await api.eliminar('asignaciones', actual.id);
      else if (valor) await api.guardar('asignaciones', actual?.id ?? null, { unidad: unidad.id, conductor: Number(valor), fecha: hoy, turno: numero });
    }, 'Turno actualizado. Si la unidad ya tenía vueltas pendientes, se rehicieron.');
  };

  const bloquear = async (datos: Record<string, unknown>) => {
    if (!unidad) return;
    await api.bloquear(unidad.id, String(datos.motivo ?? ''));
    onCambio();
    setAviso('Unidad bloqueada. Sus vueltas pendientes se reparten entre las demás.');
  };

  const desbloquear = () => unidad && ejecutar(() => api.desbloquear(unidad.id), 'Unidad desbloqueada.');

  const titulo = unidad ? `Vehículo ${unidad.codigo_interno}` : 'Nuevo vehículo';
  const subtitulo = unidad
    ? `Placa ${unidad.placa} · ${flota?.motivo ? `no apta: ${flota.motivo}` : 'apta para salir hoy'}`
    : 'Completa los datos para incorporarlo a la flota.';

  const pestanas: { id: Pestana; texto: string; cuenta?: number }[] = unidad
    ? [
        { id: 'datos', texto: 'Datos' },
        { id: 'documentos', texto: 'Documentos', cuenta: docs.length },
        { id: 'turnos', texto: 'Turnos de hoy' },
        { id: 'bloqueo', texto: 'Bloqueo' },
      ]
    : [{ id: 'datos', texto: 'Datos' }];

  const acciones =
    unidad && esAdministrador && !editando ? (
      <>
        <Boton variante="secundario" onClick={() => setEditando(true)}>
          <Icono icono={Pencil} className="size-4" />
          Editar
        </Boton>
        <Boton variante="fantasma" onClick={() => void eliminar()}>
          <Icono icono={Trash2} className="size-4" />
          Eliminar
        </Boton>
      </>
    ) : undefined;

  const columnasDocumentos: Columna<Documento>[] = [
    { titulo: 'Documento', render: (d) => <span className="font-semibold">{ETIQUETA_DOCUMENTO[d.tipo]}</span> },
    { titulo: 'Número', render: (d) => <span className="font-mono">{d.numero}</span> },
    { titulo: 'Emisor', render: (d) => d.emisor },
    { titulo: 'Emisión', render: (d) => <span className="font-mono">{fechaES(d.inicio)}</span> },
    { titulo: 'Vence', render: (d) => <span className="font-mono">{fechaES(d.vencimiento)}</span> },
    { titulo: 'Estado', render: (d) => <PastillaVencimiento iso={d.vencimiento} hoy={hoy} /> },
    {
      titulo: '',
      render: (d) =>
        esAdministrador ? (
          <div className="flex gap-2">
            <Boton variante="fantasma" onClick={() => setDocumentoEnEdicion(d)}>
              <Icono icono={Pencil} className="size-4" />
              Editar
            </Boton>
            <Boton variante="fantasma" onClick={() => void eliminarDocumento(d)}>
              <Icono icono={Trash2} className="size-4" />
              Eliminar
            </Boton>
          </div>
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
          <section aria-label="Datos del vehículo">
            {editando || !unidad ? (
              <Formulario
                key={`datos-${unidad?.id ?? 'nuevo'}`}
                titulo={unidad ? 'Cambiar los datos' : 'Alta del vehículo'}
                campos={CAMPOS_VEHICULO}
                inicial={
                  unidad
                    ? { codigo_interno: unidad.codigo_interno, placa: unidad.placa, capacidad: unidad.capacidad, activa: unidad.activa }
                    : { activa: true, capacidad: 80 }
                }
                onGuardar={guardarDatos}
                onCancelar={() => (unidad ? setEditando(false) : onCerrar())}
              />
            ) : (
              <FichaDatos
                items={[
                  { etiqueta: 'Código interno', valor: <span className="font-mono">{unidad.codigo_interno}</span> },
                  { etiqueta: 'Placa', valor: <span className="font-mono">{unidad.placa}</span> },
                  { etiqueta: 'Capacidad', valor: `${unidad.capacidad} pasajeros` },
                  { etiqueta: 'En la flota', valor: unidad.activa ? 'Activa' : 'Dada de baja' },
                  {
                    etiqueta: 'Estado de hoy',
                    valor: flota?.motivo ? <Pill tono="critica">No apta · {flota.motivo}</Pill> : <Pill tono="ok">Apta</Pill>,
                  },
                  {
                    etiqueta: 'SOAT',
                    valor: flota?.soat ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-mono">vence {fechaES(flota.soat)}</span>
                        <Pill tono={flota.soat_vigente ? 'ok' : 'critica'}>{flota.soat_vigente ? 'Vigente' : 'No vigente'}</Pill>
                      </span>
                    ) : (
                      <Pill tono="critica">Sin registrar</Pill>
                    ),
                  },
                  {
                    etiqueta: 'Revisión técnica',
                    valor: flota?.revision_tecnica ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-mono">vence {fechaES(flota.revision_tecnica)}</span>
                        <Pill tono={flota.revision_vigente ? 'ok' : 'critica'}>{flota.revision_vigente ? 'Vigente' : 'No vigente'}</Pill>
                      </span>
                    ) : (
                      <Pill tono="critica">Sin registrar</Pill>
                    ),
                  },
                  { etiqueta: 'Bloqueo', valor: unidad.bloqueo_motivo || 'Sin bloqueo' },
                ]}
              />
            )}
          </section>
        )}

        {pestana === 'documentos' && unidad && (
          <section aria-label="Documentos del vehículo" className="space-y-4">
            {documentoEnEdicion ? (
              <Formulario
                key={documentoEnEdicion === 'nuevo' ? 'doc-nuevo' : `doc-${documentoEnEdicion.id}`}
                titulo={documentoEnEdicion === 'nuevo' ? 'Nuevo documento' : 'Cambiar el documento'}
                campos={CAMPOS_DOCUMENTO}
                inicial={documentoEnEdicion === 'nuevo' ? {} : { ...documentoEnEdicion }}
                onGuardar={guardarDocumento}
                onCancelar={() => setDocumentoEnEdicion(null)}
              />
            ) : (
              esAdministrador && (
                <Boton onClick={() => setDocumentoEnEdicion('nuevo')}>
                  <Icono icono={Plus} className="size-4" />
                  Agregar documento
                </Boton>
              )
            )}
            <Tabla columnas={columnasDocumentos} filas={docs} claveFila={(d) => d.id} vacio="Esta unidad no tiene documentos registrados." />
          </section>
        )}

        {pestana === 'turnos' && unidad && (
          <section aria-label="Turnos de hoy" className="space-y-4">
            <p className="text-sm text-niebla">
              Cada unidad necesita un conductor por turno, y un conductor solo puede tener un turno al día. Cambiar un turno de
              hoy rehace las vueltas que aún no han salido.
            </p>
            {[1, 2].map((numero) => {
              const actual = turnoDe(numero);
              const motivo = flota?.turnos.find((t) => t.turno === numero)?.motivo;
              return (
                <div key={numero} className="grid gap-3 rounded-xl bg-white p-4 ring-1 ring-linea lg:grid-cols-[12rem_1fr] lg:items-end">
                  <div>
                    <p className="text-sm font-semibold">Turno {numero}</p>
                    <p className="text-xs text-niebla">vueltas {numero === 1 ? '1 a 4' : '5 a 8'}</p>
                  </div>
                  {esAdministrador ? (
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <Combobox<number>
                          etiqueta=""
                          id={`turno-${unidad.id}-${numero}`}
                          nombreAccesible={`Conductor del turno ${numero} de ${unidad.codigo_interno}`}
                          opciones={conductores.map((c) => ({
                            valor: c.id,
                            etiqueta: `${c.codigo} · ${c.nombres}`,
                            detalle: `licencia hasta ${fechaES(c.licencia_vencimiento)}`,
                          }))}
                          valor={actual ? actual.conductor : null}
                          onCambiar={(v) => void cambiarTurno(numero, String(v))}
                          placeholder="Busca por código o nombre"
                        />
                      </div>
                      {actual && (
                        <Boton variante="fantasma" onClick={() => void cambiarTurno(numero, '')} aria-label={`Quitar el conductor del turno ${numero}`}>
                          Quitar
                        </Boton>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm">
                      {actual ? `${actual.conductor_nombre}` : <span className="text-critica">sin conductor</span>}
                    </p>
                  )}
                  {motivo && <p className="text-xs text-critica lg:col-start-2">{motivo}</p>}
                </div>
              );
            })}
          </section>
        )}

        {pestana === 'bloqueo' && unidad && (
          <section aria-label="Bloqueo de la unidad" className="space-y-4">
            {unidad.bloqueo_motivo ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 ring-1 ring-linea">
                <p className="text-sm">
                  <Pill tono="critica">
                    <Icono icono={Lock} className="size-3.5" />
                    Bloqueada
                  </Pill>{' '}
                  {unidad.bloqueo_motivo}
                </p>
                {puedeBloquear && (
                  <Boton variante="secundario" onClick={() => void desbloquear()}>
                    <Icono icono={LockOpen} className="size-4" />
                    Desbloquear
                  </Boton>
                )}
              </div>
            ) : puedeBloquear ? (
              <Formulario
                key="bloqueo"
                titulo="Bloquear la unidad"
                campos={CAMPO_MOTIVO_BLOQUEO}
                onGuardar={bloquear}
                onCancelar={() => setPestana('datos')}
              />
            ) : (
              <p className="text-sm text-niebla">Sin bloqueo. Solo el Fiscalizador o el Administrador pueden bloquear una unidad.</p>
            )}
          </section>
        )}
      </div>
    </Modal>
  );
}
