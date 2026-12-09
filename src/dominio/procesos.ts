import {
  AlarmClock,
  Ban,
  BellRing,
  CheckCheck,
  CircleCheck,
  FastForward,
  FileClock,
  Hourglass,
  IdCard,
  Layers,
  LogIn,
  MapPin,
  OctagonExclamationPoint,
  Send,
  StretchHorizontal,
  TriangleExclamationPoint,
  UserX,
  type LucideIcon,
} from 'lucide-react';
import type { Estado } from './tipos';

/** Procesos que sigue el sistema, con su icono, su regla y una frase que los explica. */
export const PROCESOS = {
  llegada: { etiqueta: 'Llegada', icono: LogIn, regla: 'RN-07', texto: 'La unidad llega al paradero inicial.' },
  retencion: {
    etiqueta: 'Retención',
    icono: Hourglass,
    regla: 'RN-06 y RN-08',
    texto: 'Espera hasta su hora mínima de salida.',
  },
  despacho: {
    etiqueta: 'Despacho',
    icono: Send,
    regla: 'RN-09 y RN-10',
    texto: 'Sale y su intervalo se mide con la unidad anterior.',
  },
  paso: {
    etiqueta: 'Paso por punto',
    icono: MapPin,
    regla: 'RN-12 y RN-13',
    texto: 'Se registra su hora real en cada punto de control.',
  },
  alerta: {
    etiqueta: 'Alerta',
    icono: BellRing,
    regla: 'RN-14 a RN-19',
    texto: 'Se crea por retraso, adelanto, agrupamiento o no apta.',
  },
  atencion: {
    etiqueta: 'Atención',
    icono: CheckCheck,
    regla: 'RN-20',
    texto: 'El despachador la marca como atendida, con usuario y hora.',
  },
};

/** Tipos de alerta (RF-19): etiqueta e icono de cada uno. */
export const ALERTA_TIPO: Record<string, { etiqueta: string; icono: LucideIcon }> = {
  retraso: { etiqueta: 'Retraso', icono: AlarmClock },
  adelanto: { etiqueta: 'Adelanto', icono: FastForward },
  agrupamiento: { etiqueta: 'Agrupamiento', icono: Layers },
  excesivo: { etiqueta: 'Intervalo excesivo', icono: StretchHorizontal },
  documento: { etiqueta: 'Documento', icono: FileClock },
  licencia: { etiqueta: 'Licencia', icono: IdCard },
  no_apta: { etiqueta: 'No apta', icono: Ban },
  suspension: { etiqueta: 'Suspensión', icono: UserX },
};

/** Estado de un punto del recorrido (RF-17): el icono acompaña siempre al texto. */
export const ESTADO_ICONO: Record<Estado, LucideIcon> = {
  ok: CircleCheck,
  aviso: TriangleExclamationPoint,
  critica: OctagonExclamationPoint,
};
