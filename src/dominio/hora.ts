/** Hora de Lima (UTC−5 todo el año, RNF-06). El servidor fija la hora de cada registro. */
export const ZONA = 'America/Lima';

/** Fecha de hoy en Lima, como «2026-12-08». */
export const hoyISO = (): string => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date());

export const horaLima = (): string =>
  new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: ZONA }).format(new Date());

/** 615 → 10:15 */
export const aHora = (minutos: number): string =>
  `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;

/** Minutos desde medianoche de una hora «HH:MM» o «HH:MM:SS». */
export const minutosDe = (hora: string): number => {
  const [horas, minutos] = hora.split(':').map(Number);
  return horas * 60 + minutos;
};

/** Hora de una fecha ISO, en hora de Lima. */
export const horaISO = (iso: string): string =>
  new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: ZONA }).format(new Date(iso));
