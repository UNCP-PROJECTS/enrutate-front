import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCheck, OctagonExclamationPoint, TriangleExclamationPoint } from 'lucide-react';
import * as api from '../api/cliente';
import { Combobox, type Opcion } from '../componentes/Combobox';
import { Tabla, type Columna } from '../componentes/Tabla';
import { horaISO } from '../dominio/hora';
import { ALERTA_TIPO } from '../dominio/procesos';
import type { Alerta } from '../dominio/tipos';
import { Boton } from '../ui/Boton';
import { Icono } from '../ui/Icono';
import { Pill } from '../ui/Pill';

type Filtro = 'todas' | 'activas' | 'atendidas';

const FILTROS: { id: Filtro; texto: string }[] = [
  { id: 'todas', texto: 'Todas' },
  { id: 'activas', texto: 'Activas' },
  { id: 'atendidas', texto: 'Atendidas' },
];

/** Sección: alertas operativas (RF-19 y RF-20). Cada alerta muestra todos sus datos. */
export function AlertasPage() {
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [filtro, setFiltro] = useState<Filtro>('activas');
  const [buscar, setBuscar] = useState('');
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      setAlertas(await api.alertas());
      setError(null);
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  }, []);

  useEffect(() => {
    void cargar();
    const id = window.setInterval(() => void cargar(), 5000);
    return () => window.clearInterval(id);
  }, [cargar]);

  const atender = async (alerta: Alerta) => {
    try {
      await api.atender(alerta.id);
      setError(null);
    } catch (e) {
      setError(api.mensajeDe(e));
    }
    await cargar();
  };

  const cuenta = (f: Filtro) => (f === 'todas' ? alertas.length : alertas.filter((a) => a.estado === (f === 'activas' ? 'activa' : 'atendida')).length);
  const porEstado = filtro === 'todas' ? alertas : alertas.filter((a) => a.estado === (filtro === 'activas' ? 'activa' : 'atendida'));
  const texto = buscar.trim().toLowerCase();
  const lista = texto
    ? porEstado.filter((a) => [a.unidad, a.punto, a.mensaje].some((campo) => (campo ?? '').toLowerCase().includes(texto)))
    : porEstado;

  /** Recomendaciones para buscar: las unidades y paraderos que tienen alertas hoy. */
  const recomendaciones = useMemo(() => {
    const unicas = new Map<string, Opcion<string>>();
    for (const a of alertas) {
      if (a.unidad && !unicas.has(a.unidad)) unicas.set(a.unidad, { valor: a.unidad, etiqueta: a.unidad, detalle: 'unidad' });
      if (a.punto && !unicas.has(a.punto)) unicas.set(a.punto, { valor: a.punto, etiqueta: a.punto, detalle: 'paradero' });
    }
    return [...unicas.values()];
  }, [alertas]);

  const columnas: Columna<Alerta>[] = [
    { titulo: 'Hora', render: (a) => <span className="font-mono text-xs">{horaISO(a.creada)}</span> },
    {
      titulo: 'Severidad',
      render: (a) => (
        <Pill tono={a.severidad}>
          <Icono icono={a.severidad === 'critica' ? OctagonExclamationPoint : TriangleExclamationPoint} className="size-3.5" />
          {a.severidad === 'critica' ? 'Crítica' : 'Aviso'}
        </Pill>
      ),
    },
    {
      titulo: 'Tipo',
      render: (a) => {
        const tipo = ALERTA_TIPO[a.tipo];
        return tipo ? <span className="inline-flex items-center gap-1.5"><Icono icono={tipo.icono} className="size-3.5" />{tipo.etiqueta}</span> : a.tipo;
      },
    },
    { titulo: 'Unidad', render: (a) => a.unidad ?? '—' },
    { titulo: 'Paradero', render: (a) => a.punto ?? '—' },
    { titulo: 'Mensaje', render: (a) => a.mensaje },
    { titulo: 'Acción sugerida', render: (a) => a.accion },
    {
      titulo: 'Estado',
      render: (a) => (a.estado === 'activa' ? <Pill tono="critica">Activa</Pill> : <Pill tono="ok">Atendida</Pill>),
    },
    {
      titulo: 'Atendida por',
      render: (a) => (a.atendida_por ? `${a.atendida_por} · ${a.atendida_en ? horaISO(a.atendida_en) : ''}` : '—'),
    },
    {
      titulo: '',
      render: (a) =>
        a.estado === 'activa' ? (
          <Boton variante="secundario" onClick={() => void atender(a)}>
            <Icono icono={CheckCheck} className="size-4" />
            Marcar atendida
          </Boton>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="rounded-md bg-critica/10 px-3 py-2 text-sm text-critica">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtro de alertas">
          {FILTROS.map((f) => (
            <Boton key={f.id} variante={filtro === f.id ? 'primario' : 'secundario'} aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>
              {f.texto} ({cuenta(f.id)})
            </Boton>
          ))}
        </div>
        <div className="w-full sm:w-80">
          <Combobox<string>
            etiqueta="Buscar por unidad, paradero o texto"
            libre
            opciones={recomendaciones}
            valor={buscar || null}
            onCambiar={setBuscar}
            placeholder="Por ejemplo U-05, Punto 2 o retraso"
            vacio="Escribe el texto que quieras buscar."
          />
        </div>
      </div>
      <Tabla columnas={columnas} filas={lista} claveFila={(a) => a.id} vacio="No hay alertas en este filtro." />
    </div>
  );
}
