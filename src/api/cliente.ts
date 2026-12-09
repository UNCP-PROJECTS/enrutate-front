import type {
  Alerta,
  AccionFila,
  Asignacion,
  Conductor,
  Documento,
  FilaPrograma,
  Flota,
  ParaderoDetalle,
  ParaderoResumen,
  PuntoControl,
  Ruta,
  Sancion,
  Tablero,
  Trazabilidad,
  Vehiculo,
  Ventana,
  Yo,
} from '../dominio/tipos';

const RAIZ = '/api';
const CLAVE_TOKEN = 'despacho.token';
let token = localStorage.getItem(CLAVE_TOKEN) ?? '';

export class ErrorApi extends Error {
  readonly estado: number;

  constructor(estado: number, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.estado = estado;
  }
}

export const haySesion = (): boolean => token !== '';

export function cerrarSesion(): void {
  token = '';
  localStorage.removeItem(CLAVE_TOKEN);
}

export function mensajeDe(error: unknown): string {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado.';
}

function textoDeError(cuerpo: unknown): string {
  if (cuerpo && typeof cuerpo === 'object') {
    const datos = cuerpo as Record<string, unknown>;
    if (typeof datos.detail === 'string') return datos.detail;
    const partes: string[] = [];
    for (const [campo, valor] of Object.entries(datos)) {
      const texto = Array.isArray(valor) ? valor.join(' ') : String(valor);
      partes.push(campo === 'non_field_errors' ? texto : `${campo}: ${texto}`);
    }
    return partes.join(' · ');
  }
  return 'No se pudo completar la operación.';
}

async function pedir<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const cabeceras: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) cabeceras.Authorization = `Token ${token}`;
  const respuesta = await fetch(RAIZ + ruta, { ...opciones, headers: cabeceras });
  if (respuesta.status === 401 && token) {
    cerrarSesion();
    location.hash = 'login';
  }
  if (!respuesta.ok) {
    const cuerpo: unknown = await respuesta.json().catch(() => null);
    throw new ErrorApi(respuesta.status, textoDeError(cuerpo));
  }
  if (respuesta.status === 204) return undefined as T;
  return (await respuesta.json()) as T;
}

const enviar = (metodo: 'POST' | 'PATCH' | 'DELETE', cuerpo?: object): RequestInit => ({
  method: metodo,
  body: cuerpo ? JSON.stringify(cuerpo) : undefined,
});

export async function iniciarSesion(usuario: string, clave: string): Promise<void> {
  try {
    const { token: nuevo } = await pedir<{ token: string }>(
      '/auth/token/',
      enviar('POST', { username: usuario, password: clave }),
    );
    token = nuevo;
    localStorage.setItem(CLAVE_TOKEN, nuevo);
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === 400) {
      throw new ErrorApi(400, 'Usuario o contraseña incorrectos.');
    }
    throw error;
  }
}

export const yo = () => pedir<Yo>('/yo/');
export const rutas = () => pedir<Ruta[]>('/rutas/');
export const puntos = () => pedir<PuntoControl[]>('/puntos-control/');

/** Despacho: el paradero inicial, en tiempo real. */
export const tablero = (ruta: number) => pedir<Tablero>(`/tablero/?ruta=${ruta}`);

/** Programación: las vueltas de una fecha, con las previstas por el horario y la rotación de ese día. */
export const programacion = (ruta: number, fecha: string) =>
  pedir<FilaPrograma[]>(`/programacion/?ruta=${ruta}&fecha=${fecha}`);
/** Copia los turnos a los siete días siguientes que aún no los tienen (RN-38). */
export const generarProgramacion = (ruta: number) =>
  pedir<{ generados: string[]; ya_tenian: string[] }>(`/programacion/generar/?ruta=${ruta}`, enviar('POST'));
/** Ventana de representación: dónde debería estar cada unidad y qué pasa en cada paradero (RF-17). */
export const ventana = (ruta: number) => pedir<Ventana>(`/ventana/?ruta=${ruta}`);
/** Trazabilidad de una unidad, un conductor o un paradero, en una fecha (RF-23, RF-25). */
export const trazabilidad = (tipo: 'unidad' | 'conductor' | 'paradero', id: number, fecha: string) =>
  pedir<Trazabilidad>(`/trazabilidad/?tipo=${tipo}&id=${id}&fecha=${fecha}`);

/** Paraderos: vista integral y control. */
export const paraderos = () => pedir<ParaderoResumen[]>('/paraderos/');
export const paradero = (id: number, todos = false) =>
  pedir<ParaderoDetalle>(`/paraderos/${id}/${todos ? '?todos=1' : ''}`);
export const tomarControl = (id: number) => pedir<ParaderoDetalle>(`/paraderos/${id}/tomar-control/`, enviar('POST'));
export const liberarControl = (id: number) => pedir<ParaderoDetalle>(`/paraderos/${id}/liberar-control/`, enviar('POST'));

export const despachar = (salida: number) => pedir<unknown>(`/salidas/${salida}/despachar/`, enviar('POST'));
export const registrarPaso = (salida: number, punto: number) =>
  pedir<unknown>('/pasos/', enviar('POST', { salida, punto }));

/** Alertas. */
export const alertas = () => pedir<Alerta[]>('/alertas/');
export const atender = (alerta: number) =>
  pedir<Alerta>(`/alertas/${alerta}/`, { method: 'PATCH', body: JSON.stringify({ estado: 'atendida' }) });

/** Bitácora general. */
export const acciones = (usuario = '') =>
  pedir<AccionFila[]>(`/acciones/${usuario ? `?usuario=${encodeURIComponent(usuario)}` : ''}`);

/** Flota: vehículos con su checklist y sus turnos del día. */
export const flota = () => pedir<Flota[]>('/flota/');
export const vehiculos = () => pedir<Vehiculo[]>('/unidades/');
export const documentos = () => pedir<Documento[]>('/documentos/');
export const bloquear = (unidad: number, motivo: string) =>
  pedir<Vehiculo>(`/unidades/${unidad}/bloquear/`, enviar('POST', { motivo }));
export const desbloquear = (unidad: number) => pedir<Vehiculo>(`/unidades/${unidad}/desbloquear/`, enviar('POST'));
export const asignaciones = (fecha: string) => pedir<Asignacion[]>(`/asignaciones/?fecha=${fecha}`);

/** Conductores y sanciones. */
export const conductores = () => pedir<Conductor[]>('/conductores/');
export const sanciones = () => pedir<Sancion[]>('/sanciones/');
export const registrarSancion = (conductor: number, tipo: string, motivo: string, fecha: string) =>
  pedir<Sancion>('/sanciones/', enviar('POST', { conductor, tipo, motivo, fecha }));
export const anularSancion = (sancion: number, motivo: string) =>
  pedir<Sancion>(`/sanciones/${sancion}/anular/`, enviar('POST', { motivo }));
/** RN-27: solo el Administrador levanta una suspensión. */
export const levantarSuspension = (conductor: number) =>
  pedir<Conductor>(`/conductores/${conductor}/`, { method: 'PATCH', body: JSON.stringify({ suspendido_hasta: null }) });

/** Alta (id nulo) o cambio de un recurso del catálogo. */
export const guardar = (recurso: string, id: number | null, datos: object) =>
  pedir<unknown>(id === null ? `/${recurso}/` : `/${recurso}/${id}/`, enviar(id === null ? 'POST' : 'PATCH', datos));
export const eliminar = (recurso: string, id: number) => pedir<void>(`/${recurso}/${id}/`, enviar('DELETE'));

/** Vuelve a cargar el día de operación hasta la hora actual. */
export const reiniciarDia = () => pedir<{ ok: boolean }>('/demo/reiniciar/', enviar('POST'));
