import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bus, MapPin, UserRound } from 'lucide-react';
import * as api from '../api/cliente';
import { Combobox, type Opcion } from '../componentes/Combobox';
import { VisorTrazabilidad } from '../componentes/VisorTrazabilidad';
import { fechaES } from '../dominio/formato';
import { hoyISO } from '../dominio/hora';
import type { Conductor, PuntoControl, Trazabilidad, Vehiculo } from '../dominio/tipos';
import { Icono } from '../ui/Icono';

type Tipo = 'unidad' | 'conductor' | 'paradero';

const TIPOS: { id: Tipo; texto: string; articulo: string; icono: typeof Bus; ayuda: string }[] = [
  { id: 'unidad', texto: 'Unidad', articulo: 'una', icono: Bus, ayuda: 'Escribe el código (U-01) o la placa. Te sugerimos coincidencias.' },
  { id: 'conductor', texto: 'Conductor', articulo: 'un', icono: UserRound, ayuda: 'Escribe el código (C-01), el nombre o el DNI.' },
  { id: 'paradero', texto: 'Paradero', articulo: 'un', icono: MapPin, ayuda: 'Escribe el nombre del paradero o su orden.' },
];

/**
 * Sección de trazabilidad (RF-23 y RF-25): elige una unidad, un conductor o un paradero y revisa su día con un solo
 * visor. Los buscadores sugieren coincidencias mientras se escribe, sin obligar a recorrer una lista.
 */
export function TrazabilidadPage() {
  const [tipo, setTipo] = useState<Tipo>('unidad');
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
  const [conductores, setConductores] = useState<Conductor[]>([]);
  const [paraderos, setParaderos] = useState<PuntoControl[]>([]);
  const [elegido, setElegido] = useState<number | null>(null);
  const [fecha, setFecha] = useState(hoyISO());
  const [datos, setDatos] = useState<Trazabilidad | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.vehiculos(), api.conductores(), api.puntos()])
      .then(([v, c, p]) => {
        setVehiculos(v);
        setConductores(c);
        setParaderos(p.filter((x) => x.sentido === 'ida'));
      })
      .catch((e) => setError(api.mensajeDe(e)));
  }, []);

  const opciones: Opcion<number>[] = useMemo(() => {
    if (tipo === 'unidad') {
      return vehiculos.map((u) => ({ valor: u.id, etiqueta: u.codigo_interno, detalle: `placa ${u.placa} · ${u.capacidad} pasajeros` }));
    }
    if (tipo === 'conductor') {
      return conductores.map((c) => ({ valor: c.id, etiqueta: `${c.codigo} · ${c.nombres}`, detalle: `DNI ${c.dni}` }));
    }
    return paraderos.map((p) => ({ valor: p.id, etiqueta: p.nombre, detalle: `orden ${p.orden}` }));
  }, [tipo, vehiculos, conductores, paraderos]);

  const cambiarTipo = (nuevo: Tipo) => {
    setTipo(nuevo);
    setElegido(null);
    setDatos(null);
  };

  const cargar = useCallback(async () => {
    if (elegido === null) return;
    try {
      setDatos(await api.trazabilidad(tipo, elegido, fecha));
      setError(null);
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  }, [tipo, elegido, fecha]);

  useEffect(() => {
    void cargar();
    const id = window.setInterval(() => void cargar(), 5000);
    return () => window.clearInterval(id);
  }, [cargar]);

  const ayuda = TIPOS.find((t) => t.id === tipo)?.ayuda;

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="rounded-md bg-critica/10 px-3 py-2 text-sm text-critica">
          {error}
        </p>
      )}

      <section className="grid gap-4 rounded-xl bg-white p-5 ring-1 ring-linea lg:grid-cols-[auto_1fr_auto] lg:items-end">
        <fieldset className="space-y-1.5">
          <legend className="text-xs font-medium text-niebla">¿Qué quieres revisar?</legend>
          <div className="inline-flex rounded-md bg-papel p-1 ring-1 ring-linea">
            {TIPOS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tipo === t.id}
                onClick={() => cambiarTipo(t.id)}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-acento ${
                  tipo === t.id ? 'bg-white text-tinta shadow-sm ring-1 ring-linea' : 'text-niebla hover:text-tinta'
                }`}
              >
                <Icono icono={t.icono} className="size-4" />
                {t.texto}
              </button>
            ))}
          </div>
        </fieldset>

        <Combobox<number>
          key={tipo}
          etiqueta={`Buscar ${TIPOS.find((t) => t.id === tipo)?.texto.toLowerCase()}`}
          opciones={opciones}
          valor={elegido}
          onCambiar={setElegido}
          ayuda={ayuda}
          placeholder="Escribe para buscar…"
        />

        <div className="space-y-1.5">
          <label htmlFor="fecha-traza" className="block text-xs font-medium text-niebla">
            Fecha
          </label>
          <input
            id="fecha-traza"
            type="date"
            value={fecha}
            max={hoyISO()}
            onChange={(e) => setFecha(e.target.value)}
            className="w-full rounded-md bg-white px-3 py-2 text-sm ring-1 ring-linea outline-none focus-visible:ring-2 focus-visible:ring-acento lg:w-48"
          />
          <p className="text-xs text-niebla">{fecha === hoyISO() ? 'Hoy, en vivo' : `Día ${fechaES(fecha)}`}</p>
        </div>
      </section>

      {elegido === null || !datos ? (
        <section className="rounded-xl bg-white p-8 text-center ring-1 ring-linea">
          <p className="text-sm font-medium">
            Elige {TIPOS.find((t) => t.id === tipo)?.articulo} {TIPOS.find((t) => t.id === tipo)?.texto.toLowerCase()} para ver su día.
          </p>
          <p className="mt-1 text-xs text-niebla">Empieza a escribir y aparecerán las coincidencias.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {opciones.slice(0, 6).map((o) => (
              <button
                key={o.valor}
                type="button"
                onClick={() => setElegido(o.valor)}
                className="rounded-full bg-papel px-3 py-1 text-xs font-medium ring-1 ring-linea transition outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-acento"
              >
                {o.etiqueta}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <VisorTrazabilidad datos={datos} />
      )}
    </div>
  );
}
