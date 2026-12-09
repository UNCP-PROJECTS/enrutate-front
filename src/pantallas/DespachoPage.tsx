import { useCallback, useEffect, useState } from 'react';
import { Ban, CircleCheck, Clock, Hourglass, Send } from 'lucide-react';
import * as api from '../api/cliente';
import { LineaSalidas } from '../componentes/LineaSalidas';
import { ProcesosSistema } from '../componentes/ProcesosSistema';
import { Tabla, type Columna } from '../componentes/Tabla';
import { signoES, numES } from '../dominio/formato';
import { minutosDe } from '../dominio/hora';
import type { Alerta, FilaSalida, NoApta, ParaderoResumen, SalidaHoy, Tablero } from '../dominio/tipos';
import { Boton } from '../ui/Boton';
import { Icono } from '../ui/Icono';
import { Pill } from '../ui/Pill';

const ORIGEN: Record<string, { texto: string; tono: 'neutro' | 'aviso' | 'ok' }> = {
  manual: { texto: 'Manual', tono: 'ok' },
  automatico: { texto: 'Automático', tono: 'aviso' },
};

const celda = 'font-mono tabular-nums';

/** Sección: despacho del paradero inicial, en tiempo real (RF-11 a RF-14). */
export function DespachoPage({ rutaId, usuario }: { rutaId: number; usuario: string }) {
  const [datos, setDatos] = useState<Tablero | null>(null);
  const [paraderos, setParaderos] = useState<ParaderoResumen[]>([]);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      const [t, p, a] = await Promise.all([api.tablero(rutaId), api.paraderos(), api.alertas()]);
      setDatos(t);
      setParaderos(p);
      setAlertas(a);
      setError(null);
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  }, [rutaId]);

  useEffect(() => {
    void cargar();
    const id = window.setInterval(() => void cargar(), 5000);
    return () => window.clearInterval(id);
  }, [cargar]);

  const ejecutar = async (accion: () => Promise<unknown>) => {
    setAviso(null);
    try {
      await accion();
    } catch (e) {
      setAviso(api.mensajeDe(e));
    }
    await cargar();
  };

  if (!datos) return <p className="text-sm text-niebla">{error ?? 'Cargando el despacho…'}</p>;

  const inicial = paraderos.find((p) => p.orden === 0);
  const controlo = inicial?.controla === usuario;
  const activas = alertas.filter((a) => a.estado === 'activa').length;
  const atendidas = alertas.filter((a) => a.estado === 'atendida').length;

  const columnasCola: Columna<FilaSalida>[] = [
    { titulo: 'Vuelta', render: (c) => <span className={celda}>{c.vuelta}</span> },
    { titulo: 'Unidad', render: (c) => <span className="font-semibold">{c.unidad}</span> },
    { titulo: 'Conductor', render: (c) => c.conductor ?? <span className="text-critica">sin conductor</span> },
    { titulo: 'Llegó', render: (c) => <span className={celda}>{c.llegada}</span> },
    { titulo: 'Hora mínima', render: (c) => <span className={celda}>{c.hms}</span> },
    { titulo: 'Faltan', render: (c) => (c.lista ? 'ya puede salir' : <span className={celda}>{c.faltan_min} min</span>) },
    {
      titulo: 'Sale sola a las',
      render: (c) => (c.automatico_en ? <span className={celda}>{c.automatico_en}</span> : <span className="text-niebla">—</span>),
    },
    {
      titulo: 'Estado',
      render: (c) =>
        c.lista ? (
          <Pill tono="ok">
            <Icono icono={CircleCheck} className="size-3.5" />
            Lista
          </Pill>
        ) : (
          <Pill tono="aviso">
            <Icono icono={Hourglass} className="size-3.5" />
            Retenida
          </Pill>
        ),
    },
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

  const columnasSalidas: Columna<SalidaHoy>[] = [
    { titulo: 'Vuelta', render: (s) => <span className={celda}>{s.vuelta}</span> },
    { titulo: 'Unidad', render: (s) => <span className="font-semibold">{s.unidad}</span> },
    { titulo: 'Conductor', render: (s) => s.conductor ?? '—' },
    { titulo: 'Programada', render: (s) => <span className={celda}>{s.programada}</span> },
    { titulo: 'Hora mínima', render: (s) => <span className={celda}>{s.hms}</span> },
    { titulo: 'Salió', render: (s) => <span className={celda}>{s.salida ?? '—'}</span> },
    { titulo: 'Desvío salida', render: (s) => (s.desvio_salida_min === null ? '—' : <span className={celda}>{signoES(s.desvio_salida_min)} min</span>) },
    { titulo: 'Intervalo', render: (s) => (s.intervalo_min === null ? 'primera salida' : <span className={celda}>{numES(s.intervalo_min)} min</span>) },
    { titulo: 'Desvío intervalo', render: (s) => (s.desvio_intervalo_min === null ? '—' : <span className={celda}>{signoES(s.desvio_intervalo_min)} min</span>) },
    {
      titulo: 'Origen',
      render: (s) => {
        const o = ORIGEN[s.origen] ?? { texto: s.origen, tono: 'neutro' as const };
        return <Pill tono={o.tono}>{o.texto}</Pill>;
      },
    },
  ];

  const columnasEnCamino: Columna<FilaSalida & { eta: string; minutos: number }>[] = [
    { titulo: 'Vuelta', render: (c) => <span className={celda}>{c.vuelta}</span> },
    { titulo: 'Unidad', render: (c) => <span className="font-semibold">{c.unidad}</span> },
    { titulo: 'Conductor', render: (c) => c.conductor ?? '—' },
    { titulo: 'Llega a la cola', render: (c) => <span className={celda}>{c.eta}</span> },
    { titulo: 'En', render: (c) => <span className={celda}>{c.minutos} min</span> },
  ];

  const columnasNoAptas: Columna<NoApta>[] = [
    { titulo: 'Unidad', render: (n) => <span className="font-semibold">{n.unidad}</span> },
    { titulo: 'Programada', render: (n) => <span className={celda}>{n.programada}</span> },
    { titulo: 'Motivo', render: (n) => n.motivo },
  ];

  return (
    <div className="space-y-6">
      {(aviso || error) && (
        <p role="alert" className="rounded-md bg-critica/10 px-3 py-2 text-sm text-critica">
          {aviso ?? error}
        </p>
      )}

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 ring-1 ring-linea">
        <p className="text-sm">
          {controlo ? (
            <>
              <span className="font-semibold">Controlas el paradero inicial.</span> Puedes despachar las unidades listas. Si no
              despachas, cada unidad sale sola a su hora de registro automático.
            </>
          ) : inicial?.controla ? (
            <>
              <span className="font-semibold">Controla el paradero inicial:</span> {inicial.controla}. Cada unidad sale sola a su
              hora de registro automático, igual que en los demás paraderos.
            </>
          ) : (
            <>
              <span className="font-semibold">Nadie controla el paradero inicial.</span> Cada unidad sale sola a su hora de registro
              automático. Toma el control para despachar antes.
            </>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          {inicial &&
            (controlo ? (
              <Boton variante="secundario" onClick={() => void ejecutar(() => api.liberarControl(inicial.id))}>
                Liberar control
              </Boton>
            ) : (
              <Boton onClick={() => void ejecutar(() => api.tomarControl(inicial.id))}>Tomar control</Boton>
            ))}
        </div>
      </section>

      <ProcesosSistema
        porLlegar={datos.resumen.en_camino}
        retenidas={datos.cola.filter((c) => !c.lista).length}
        despachadas={datos.resumen.despachadas}
        enRuta={datos.en_ruta.length}
        activas={activas}
        atendidas={atendidas}
      />

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Icono icono={Clock} className="size-4 text-acento" />
          Línea de salidas · hora actual {datos.ahora}
        </h2>
        <LineaSalidas ahora={minutosDe(datos.ahora)} cola={datos.cola} salidas={datos.salidas} />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">
          En la cola del paradero inicial <span className={`${celda} text-niebla`}>({datos.cola.length})</span>
        </h2>
        <Tabla columnas={columnasCola} filas={datos.cola} claveFila={(c) => c.id} vacio="Ninguna unidad en cola." />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">
          Salidas de hoy <span className={`${celda} text-niebla`}>({datos.salidas.length})</span>
        </h2>
        <Tabla columnas={columnasSalidas} filas={datos.salidas} claveFila={(s) => s.id} vacio="Todavía no ha salido ninguna unidad hoy." />
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          En camino a la cola <span className={`${celda} text-niebla`}>({datos.en_camino.length})</span>
        </h2>
        <Tabla columnas={columnasEnCamino} filas={datos.en_camino} claveFila={(c) => c.id} vacio="Ninguna unidad en camino." />
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Icono icono={Ban} className="size-4 text-acento" />
          No aptas hoy <span className={`${celda} text-niebla`}>({datos.no_aptas.length})</span>
        </h2>
        <Tabla columnas={columnasNoAptas} filas={datos.no_aptas} claveFila={(n) => n.id} vacio="Ninguna unidad no apta." />
      </section>
    </div>
  );
}
