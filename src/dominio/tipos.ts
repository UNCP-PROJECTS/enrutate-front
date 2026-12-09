export type Rol = 'Administrador' | 'Despachador' | 'Fiscalizador';
export type Tono = 'ok' | 'aviso' | 'critica' | 'neutro';
export type Estado = 'ok' | 'aviso' | 'critica';

export interface Yo {
  usuario: string;
  roles: Rol[];
}

export interface Ruta {
  id: number;
  nombre: string;
  inicio_servicio: string;
  fin_servicio: string;
  headway_min: number;
  tiempo_vuelta_min: number;
  vueltas_min: number;
  vueltas_max: number;
  umbral_consideracion_min: number;
  umbral_automatico_min: number;
}

export interface PuntoControl {
  id: number;
  ruta: number;
  sentido: string;
  orden: number;
  nombre: string;
  tiempo_desde_anterior_min: number;
}

export interface Vehiculo {
  id: number;
  codigo_interno: string;
  placa: string;
  capacidad: number;
  ruta: number | null;
  activa: boolean;
  bloqueo_motivo: string;
}

export interface Documento {
  id: number;
  unidad: number;
  tipo: 'soat' | 'revision_tecnica';
  numero: string;
  emisor: string;
  inicio: string;
  vencimiento: string;
}

export interface Conductor {
  id: number;
  codigo: string;
  dni: string;
  nombres: string;
  licencia_numero: string;
  licencia_categoria: string;
  licencia_emision: string;
  licencia_vencimiento: string;
  licencia_activa: boolean;
  suspendido_hasta: string | null;
}

export interface Asignacion {
  id: number;
  unidad: number;
  unidad_codigo: string;
  conductor: number;
  conductor_nombre: string;
  fecha: string;
  turno: number;
}

export interface Alerta {
  id: number;
  clave: string;
  tipo: string;
  severidad: 'aviso' | 'critica';
  mensaje: string;
  accion: string;
  estado: 'activa' | 'atendida';
  creada: string;
  unidad: string | null;
  punto: string | null;
  atendida_por: string | null;
  atendida_en: string | null;
}

export interface Sancion {
  id: number;
  conductor: number | null;
  unidad: number | null;
  tipo: 'leve' | 'grave' | 'muy_grave';
  motivo: string;
  fecha: string;
  estado: 'vigente' | 'anulada';
  anulacion_motivo: string;
  registrada_por_nombre: string | null;
}

export interface TurnoFlota {
  turno: number;
  conductor: { id: number; codigo: string; nombres: string } | null;
  motivo: string | null;
}

export interface Flota {
  id: number;
  codigo_interno: string;
  placa: string;
  capacidad: number;
  bloqueo_motivo: string;
  soat: string | null;
  soat_vigente: boolean;
  revision_tecnica: string | null;
  revision_vigente: boolean;
  turnos: TurnoFlota[];
  motivo: string | null;
}

/** Una vuelta: sus horas, su conductor y su estado en el momento de la consulta. */
export interface FilaSalida {
  id: number;
  vuelta: number;
  unidad: string;
  conductor: string | null;
  programada: string;
  llegada: string;
  hms: string;
  salida: string | null;
  lista: boolean;
  faltan_min: number;
  desvio_salida_min: number | null;
  origen: string;
  estado: string;
  motivo: string;
  /** Hora a la que sale sola si nadie la despacha antes (RN-15). Solo en cola. */
  automatico_en: string | null;
}

export interface SalidaHoy extends FilaSalida {
  intervalo_min: number | null;
  desvio_intervalo_min: number | null;
}

export interface EnCamino {
  id: number;
  unidad: string;
  vuelta: number;
  eta: string;
  minutos: number;
  /** Hora a la que se registra sola el paso si nadie lo registra antes (RN-15). */
  automatico_en?: string | null;
}

export interface NoApta {
  id: number;
  unidad: string;
  motivo: string;
  programada: string;
}

export interface EnRuta {
  unidad: string;
  punto_orden: number;
  punto: string;
  retraso_min: number;
  estado: Estado;
  texto: string;
}

export interface PuntoRuta {
  orden: number;
  nombre: string;
  minutos: number;
}

export interface Tablero {
  ruta: { id: number; nombre: string };
  sentido: string;
  ahora: string;
  headway_min: number;
  resumen: { en_camino: number; en_cola: number; despachadas: number; no_aptas: number };
  cola: FilaSalida[];
  en_camino: (FilaSalida & { eta: string; minutos: number })[];
  salidas: SalidaHoy[];
  no_aptas: NoApta[];
  en_ruta: EnRuta[];
  puntos: PuntoRuta[];
}

/** Una vuelta de la programación: existente (con id) o prevista por el horario y la rotación (sin id). */
export interface FilaPrograma extends Omit<FilaSalida, 'id'> {
  id: number | null;
  previsto: boolean;
}

export type EstadoUnidad = 'en_ruta' | 'en_paradero' | 'no_apta' | 'terminada' | 'fuera_de_turno' | 'retirada' | 'reserva';

export interface VentanaConductor {
  turno: number;
  codigo: string;
  nombres: string;
  licencia_activa: boolean;
  licencia_vence: string;
  suspendido_hasta: string | null;
  sanciones_vigentes: number;
}

/** Dónde debería estar una unidad en este momento según el horario, con lo ocurrido en vivo encima. */
export interface VentanaUnidad {
  codigo: string;
  conductores: VentanaConductor[];
  documentos: Record<string, string | null>;
  estado: EstadoUnidad;
  fase: 'ida' | 'regreso' | null;
  vuelta: number | null;
  programada: string | null;
  sale: string | null;
  llega: string | null;
  orden: number | null;
  paradero: string | null;
  minutos: number | null;
  restan: number | null;
  desvio_min: number | null;
  fuente: 'previsto' | 'vivo';
  retenida: boolean;
  lista: boolean;
  motivo: string | null;
}

export interface VentanaPaso {
  unidad: string;
  vuelta: number;
  hora: string;
  minutos: number;
  real: boolean;
  retraso_min: number | null;
}

export interface VentanaParadero {
  orden: number;
  nombre: string;
  minutos: number;
  en_espera?: number;
  proximos: VentanaPaso[];
  recientes: VentanaPaso[];
}

export interface Ventana {
  ahora: string;
  fecha: string;
  version: number;
  tiempo_vuelta_min: number;
  headway_min: number;
  linea: PuntoRuta[];
  paraderos: VentanaParadero[];
  unidades: VentanaUnidad[];
}

/** Trazabilidad: lo que pasó con una unidad, un conductor o un paradero, en una fecha. Una sola forma para el visor. */
export interface EventoTraza {
  hora: string | null;
  momento: number | null;
  tipo: 'salida' | 'paso' | 'prevista' | 'no_apta' | 'alerta' | 'bitacora' | 'turno' | 'documento' | 'sancion' | 'control' | 'licencia' | 'suspension';
  titulo: string;
  detalle: string;
  tono: Tono;
  usuario: string | null;
  origen: string | null;
}

export interface Trazabilidad {
  tipo: 'unidad' | 'conductor' | 'paradero';
  titulo: string;
  subtitulo: string;
  fecha: string;
  resumen: { etiqueta: string; valor: string }[];
  eventos: EventoTraza[];
}

export interface AccionFila {
  id: number;
  fecha: string;
  usuario: string;
  rol: string;
  tipo: string;
  origen: string;
  paradero: string | null;
  unidad: string | null;
  detalle: string;
}

export interface PasoFila {
  id: number;
  unidad: string;
  vuelta: number;
  programada: string;
  real: string;
  retraso_min: number;
  origen: string;
  usuario: string | null;
}

export interface ParaderoResumen {
  id: number;
  orden: number;
  nombre: string;
  controla: string | null;
}

export interface ParaderoDetalle {
  punto: { id: number; orden: number; nombre: string };
  control: { usuario: string; desde: string } | null;
  en_camino: EnCamino[];
  cola: FilaSalida[];
  pasos: PasoFila[];
  bitacora: AccionFila[];
}
