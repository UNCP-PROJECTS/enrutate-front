import {
  Bell,
  Bus,
  CalendarClock,
  LayoutDashboard,
  MapPin,
  ScanSearch,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import type { Rol } from './tipos';

export interface Vista {
  id: string;
  texto: string;
  /** Una línea: para qué sirve la sección. Aparece en el encabezado y en la ayuda del menú. */
  ayuda: string;
  roles: Rol[];
  icono: LucideIcon;
}

const TODOS: Rol[] = ['Administrador', 'Despachador', 'Fiscalizador'];

/** Siete secciones, una por función. Operan los tres roles con el control del paradero (03, sección 7). */
export const VISTAS: Vista[] = [
  { id: 'despacho', texto: 'Despacho', ayuda: 'Cola y salidas del paradero inicial, en vivo.', roles: TODOS, icono: LayoutDashboard },
  { id: 'paraderos', texto: 'Paraderos', ayuda: 'Control, pasos y bitácora de cada paradero.', roles: TODOS, icono: MapPin },
  { id: 'programacion', texto: 'Programación', ayuda: 'Ventana de la ruta, parámetros y vueltas por fecha.', roles: TODOS, icono: CalendarClock },
  { id: 'alertas', texto: 'Alertas', ayuda: 'Retrasos, documentos y planes que requieren atención.', roles: TODOS, icono: Bell },
  { id: 'flota', texto: 'Flota', ayuda: 'Vehículos, documentos, turnos del día y bloqueos.', roles: TODOS, icono: Bus },
  { id: 'conductores', texto: 'Conductores', ayuda: 'Licencias, turnos y sanciones de cada conductor.', roles: TODOS, icono: UserRound },
  { id: 'trazabilidad', texto: 'Trazabilidad', ayuda: 'Qué pasó con una unidad, un conductor o un paradero.', roles: TODOS, icono: ScanSearch },
];
