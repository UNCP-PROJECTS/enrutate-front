import { useEffect, useState, type ReactNode } from 'react';
import { Bus, LogOut } from 'lucide-react';
import type { Yo } from '../dominio/tipos';
import { VISTAS } from '../dominio/reglas';
import { horaLima } from '../dominio/hora';
import { Icono } from '../ui/Icono';

/** Reloj en hora de Lima: la hora real que usa el servidor. */
function RelojLima() {
  const [hora, setHora] = useState(horaLima());
  useEffect(() => {
    const id = window.setInterval(() => setHora(horaLima()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="font-mono text-lg font-semibold tabular-nums">{hora}</span>;
}

/** Organismo: estructura de la aplicación. Secciones por rol, encabezado con la hora real y pie con la sesión. */
export function AppShell({
  yo,
  vista,
  titulo,
  alertasActivas,
  onSalir,
  children,
}: {
  yo: Yo;
  vista: string;
  titulo: string;
  alertasActivas: number;
  onSalir: () => void;
  children: ReactNode;
}) {
  const visibles = VISTAS.filter((v) => v.roles.some((r) => yo.roles.includes(r)));
  const actual = VISTAS.find((v) => v.id === vista);

  return (
    <div className="flex min-h-full flex-col md:flex-row">
      <aside className="bg-tinta text-papel md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0">
        <div className="flex items-center gap-2 px-5 pt-5 pb-2 text-sm font-semibold">
          <Icono icono={Bus} className="size-5" />
          Monitoreo de flota
        </div>
        <nav aria-label="Secciones" className="flex gap-1 overflow-x-auto px-2 pb-3 md:flex-col md:pb-5">
          {visibles.map((v) => (
            <a
              key={v.id}
              href={`#${v.id}`}
              title={v.ayuda}
              aria-current={vista === v.id ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-md px-3 py-2 text-sm ${
                vista === v.id ? 'bg-white/15 font-semibold' : 'text-papel/85 hover:bg-white/10'
              }`}
            >
              <Icono icono={v.icono} className="size-4" />
              <span className="flex-1">{v.texto}</span>
              {v.id === 'alertas' && alertasActivas > 0 && (
                <span className="rounded-full bg-critica px-2 text-xs font-semibold text-white">{alertasActivas}</span>
              )}
            </a>
          ))}
        </nav>
        <div className="px-5 pb-5 text-xs text-papel/75">
          <p className="font-semibold text-papel">{yo.usuario}</p>
          <p>{yo.roles.join(', ')}</p>
          <button type="button" onClick={onSalir} className="mt-2 inline-flex items-center gap-1.5 underline underline-offset-2 hover:text-white">
            <Icono icono={LogOut} className="size-3.5" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-linea bg-white px-6 py-3">
          <div>
            <p className="text-xs text-niebla">Ruta demo A · sentido ida · operación en tiempo real</p>
            <p className="text-sm font-medium">Hora de Lima · el servidor fija la hora de cada registro</p>
          </div>
          <RelojLima />
        </header>
        <main className="flex-1 space-y-6 p-6">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-balance">{titulo}</h1>
            {actual && <p className="text-sm text-niebla">{actual.ayuda}</p>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
