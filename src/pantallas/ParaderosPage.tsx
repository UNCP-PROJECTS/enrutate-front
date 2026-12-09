import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, MapPin, Send } from 'lucide-react';
import * as api from '../api/cliente';
import { Tabla, type Columna } from '../componentes/Tabla';
import { signoES } from '../dominio/formato';
import type { AccionFila, EnCamino, FilaSalida, ParaderoDetalle, ParaderoResumen, PasoFila } from '../dominio/tipos';
import { Boton } from '../ui/Boton';
import { Icono } from '../ui/Icono';
import { Pill } from '../ui/Pill';

const celda = 'font-mono tabular-nums';

/** Sección: cada paradero con su control, sus unidades en camino, sus pasos y su bitácora (RF-23, RF-25). */
export function ParaderosPage({ rutaId, usuario }: { rutaId: number; usuario: string }) {
  const [lista, setLista] = useState<ParaderoResumen[]>([]);
  const [elegido, setElegido] = useState<number | null>(null);
  const [detalle, setDetalle] = useState<ParaderoDetalle | null>(null);
  const [general, setGeneral] = useState<AccionFila[]>([]);
  const [alcance, setAlcance] = useState<'paradero' | 'todos'>('paradero');
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      const paraderos = await api.paraderos();
      setLista(paraderos);
      const id = elegido ?? paraderos[0]?.id ?? null;
      setElegido(id);
      if (id !== null) setDetalle(await api.paradero(id));
      if (alcance === 'todos') setGeneral(await api.acciones());
      setError(null);
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  }, [elegido, alcance]);

  useEffect(() => {
    void cargar();
    const id = window.setInterval(() => void cargar(), 5000);
    return () => window.clearInterval(id);
  }, [cargar, rutaId]);

  const ejecutar = async (accion: () => Promise<unknown>) => {
    setAviso(null);
    try {
      await accion();
    } catch (e) {
      setAviso(api.mensajeDe(e));
    }
    await cargar();
  };

  if (!detalle) return <p className="text-sm text-niebla">{error ?? 'Cargando los paraderos…'}</p>;

  const controlo = detalle.control?.usuario === usuario;
  const inicial = detalle.punto.orden === 0;

  const columnasEnCamino: Columna<EnCamino>[] = [
    { titulo: 'Vuelta', render: (c) => <span className={celda}>{c.vuelta}</span> },
    { titulo: 'Unidad', render: (c) => <span className="font-semibold">{c.unidad}</span> },
    { titulo: 'Llega', render: (c) => <span className={celda}>{c.eta}</span> },
    { titulo: 'En', render: (c) => <span className={celda}>{c.minutos} min</span> },
    {
      titulo: 'Registro automático',
      render: (c) => (c.automatico_en ? <span className={celda}>{c.automatico_en}</span> : <span className="text-niebla">—</span>),
    },
    {
      titulo: '',
      render: (c) =>
        inicial ? null : (
          <Boton disabled={!controlo} variante="secundario" onClick={() => void ejecutar(() => api.registrarPaso(c.id, detalle.punto.id))}>
            <Icono icono={MapPin} className="size-4" />
            Registrar paso
          </Boton>
        ),
    },
  ];

  const columnasCola: Columna<FilaSalida>[] = [
    { titulo: 'Vuelta', render: (c) => <span className={celda}>{c.vuelta}</span> },
    { titulo: 'Unidad', render: (c) => <span className="font-semibold">{c.unidad}</span> },
    { titulo: 'Conductor', render: (c) => c.conductor ?? '—' },
    { titulo: 'Llegó', render: (c) => <span className={celda}>{c.llegada}</span> },
    { titulo: 'Hora mínima', render: (c) => <span className={celda}>{c.hms}</span> },
    {
      titulo: 'Sale sola a las',
      render: (c) => (c.automatico_en ? <span className={celda}>{c.automatico_en}</span> : <span className="text-niebla">—</span>),
    },
    { titulo: 'Estado', render: (c) => (c.lista ? <Pill tono="ok">Lista</Pill> : <Pill tono="aviso">Retenida</Pill>) },
    {
      titulo: '',
      render: (c) => (
        <Boton disabled={!c.lista || !controlo} onClick={() => void ejecutar(() => api.despachar(c.id))}>
          <Icono icono={Send} className="size-4" />
          Despachar ahora
        </Boton>
      ),
    },
  ];

  const columnasPasos: Columna<PasoFila>[] = [
    { titulo: 'Vuelta', render: (p) => <span className={celda}>{p.vuelta}</span> },
    { titulo: 'Unidad', render: (p) => <span className="font-semibold">{p.unidad}</span> },
    { titulo: 'Programado', render: (p) => <span className={celda}>{p.programada}</span> },
    { titulo: 'Real', render: (p) => <span className={celda}>{p.real}</span> },
    { titulo: 'Desvío', render: (p) => <span className={celda}>{signoES(p.retraso_min)} min</span> },
    {
      titulo: 'Registró',
      render: (p) =>
        p.origen === 'manual' ? (
          <Pill tono="ok">{p.usuario ?? 'manual'}</Pill>
        ) : (
          <Pill tono="aviso">Automático</Pill>
        ),
    },
  ];

  const bitacora = alcance === 'paradero' ? detalle.bitacora : general;
  const columnasBitacora: Columna<AccionFila>[] = [
    { titulo: 'Fecha y hora', render: (a) => <span className="font-mono text-xs">{a.fecha}</span> },
    { titulo: 'Usuario', render: (a) => <span className="font-semibold">{a.usuario}</span> },
    { titulo: 'Rol', render: (a) => a.rol || '—' },
    { titulo: 'Acción', render: (a) => a.tipo },
    { titulo: 'Origen', render: (a) => <Pill tono={a.origen === 'automatico' ? 'aviso' : 'neutro'}>{a.origen === 'automatico' ? 'Sistema' : 'Usuario'}</Pill> },
    { titulo: 'Paradero', render: (a) => a.paradero ?? '—' },
    { titulo: 'Unidad', render: (a) => a.unidad ?? '—' },
    { titulo: 'Detalle', render: (a) => a.detalle || '—' },
  ];

  return (
    <div className="space-y-6">
      {(aviso || error) && (
        <p role="alert" className="rounded-md bg-critica/10 px-3 py-2 text-sm text-critica">
          {aviso ?? error}
        </p>
      )}

      <nav aria-label="Paraderos" className="grid gap-2 md:grid-cols-3 xl:grid-cols-6">
        {lista.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p.id === detalle.punto.id}
            onClick={() => {
              setElegido(p.id);
              void api.paradero(p.id).then(setDetalle).catch((e) => setError(api.mensajeDe(e)));
            }}
            className={`rounded-lg px-3 py-2 text-left text-sm ring-1 ring-linea ${
              p.id === detalle.punto.id ? 'bg-acento text-white' : 'bg-white text-tinta hover:bg-papel'
            }`}
          >
            <span className="block font-semibold">
              {p.orden}. {p.nombre}
            </span>
            <span className={`block text-xs ${p.id === detalle.punto.id ? 'text-white/80' : 'text-niebla'}`}>
              {p.controla ? `controla ${p.controla}` : 'sin control'}
            </span>
          </button>
        ))}
      </nav>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 ring-1 ring-linea">
        <p className="text-sm">
          <span className="font-semibold">{detalle.punto.nombre}.</span>{' '}
          {detalle.control
            ? `Controlado por ${detalle.control.usuario} desde las ${detalle.control.desde}${controlo ? ' (tú)' : ''}.`
            : 'Sin control. Tómalo para operarlo: cada acción queda con tu usuario.'}
        </p>
        {controlo ? (
          <Boton variante="secundario" onClick={() => void ejecutar(() => api.liberarControl(detalle.punto.id))}>
            Liberar control
          </Boton>
        ) : (
          <Boton onClick={() => void ejecutar(() => api.tomarControl(detalle.punto.id))}>Tomar control</Boton>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">
          En camino a este paradero <span className={`${celda} text-niebla`}>({detalle.en_camino.length})</span>
        </h2>
        <Tabla columnas={columnasEnCamino} filas={detalle.en_camino} claveFila={(c) => c.id} vacio="Ninguna unidad en camino." />
      </section>

      {inicial && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">
            Cola <span className={`${celda} text-niebla`}>({detalle.cola.length})</span>
          </h2>
          <Tabla columnas={columnasCola} filas={detalle.cola} claveFila={(c) => c.id} vacio="Ninguna unidad en cola." />
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-base font-semibold">
          Pasos registrados hoy <span className={`${celda} text-niebla`}>({detalle.pasos.length})</span>
        </h2>
        <Tabla columnas={columnasPasos} filas={detalle.pasos} claveFila={(p) => p.id} vacio="Ninguna unidad ha pasado por este paradero hoy." />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Icono icono={ClipboardList} className="size-4 text-acento" />
            Bitácora
          </h2>
          <div className="flex gap-2" role="group" aria-label="Alcance de la bitácora">
            <Boton variante={alcance === 'paradero' ? 'primario' : 'secundario'} aria-pressed={alcance === 'paradero'} onClick={() => setAlcance('paradero')}>
              Este paradero
            </Boton>
            <Boton variante={alcance === 'todos' ? 'primario' : 'secundario'} aria-pressed={alcance === 'todos'} onClick={() => setAlcance('todos')}>
              Todos los paraderos
            </Boton>
          </div>
        </div>
        <Tabla columnas={columnasBitacora} filas={bitacora} claveFila={(a) => a.id} vacio="Sin acciones registradas." />
      </section>
    </div>
  );
}
