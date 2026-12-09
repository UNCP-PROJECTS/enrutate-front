import type { CampoFormulario } from '../componentes/Formulario';

/**
 * Los campos de cada entidad se definen una sola vez. Alta y cambio usan la misma lista, así un dato nuevo aparece en
 * los dos sitios a la vez.
 */

export const CAMPOS_VEHICULO: CampoFormulario[] = [
  { nombre: 'codigo_interno', etiqueta: 'Código interno', requerido: true, ayuda: 'Por ejemplo U-14. Es el nombre que ven los paraderos.' },
  { nombre: 'placa', etiqueta: 'Placa', requerido: true, ayuda: 'Formato de la placa del vehículo.' },
  { nombre: 'capacidad', etiqueta: 'Capacidad (pasajeros)', tipo: 'number', sugerencias: ['60', '70', '80', '90'] },
  { nombre: 'activa', etiqueta: 'Activa en la flota', tipo: 'checkbox', ayuda: 'Si no está activa, sale del plan de vueltas.' },
];

export const CAMPOS_DOCUMENTO: CampoFormulario[] = [
  {
    nombre: 'tipo', etiqueta: 'Documento', tipo: 'select', requerido: true,
    opciones: [
      { valor: 'soat', texto: 'SOAT', detalle: 'Seguro obligatorio' },
      { valor: 'revision_tecnica', texto: 'Revisión técnica', detalle: 'Inspección técnica vehicular' },
    ],
  },
  { nombre: 'numero', etiqueta: 'Número', requerido: true },
  { nombre: 'emisor', etiqueta: 'Emisor', requerido: true, sugerencias: ['Demostración', 'SUTRAN', 'MTC', 'Aseguradora'] },
  { nombre: 'inicio', etiqueta: 'Fecha de emisión', tipo: 'date', requerido: true },
  { nombre: 'vencimiento', etiqueta: 'Fecha de vencimiento', tipo: 'date', requerido: true },
];

export const CAMPO_MOTIVO_BLOQUEO: CampoFormulario[] = [
  {
    nombre: 'motivo',
    etiqueta: 'Motivo del bloqueo',
    requerido: true,
    sugerencias: ['Frenos', 'Falla mecánica', 'Documentación pendiente', 'Accidente', 'Revisión técnica vencida'],
    ayuda: 'La unidad sale del plan de hoy: sus vueltas pendientes se reparten entre las demás.',
  },
];

export const CAMPOS_CONDUCTOR: CampoFormulario[] = [
  { nombre: 'codigo', etiqueta: 'Código', requerido: true, ayuda: 'Por ejemplo C-30.' },
  { nombre: 'dni', etiqueta: 'DNI', requerido: true },
  { nombre: 'nombres', etiqueta: 'Nombres y apellidos', requerido: true },
  { nombre: 'licencia_numero', etiqueta: 'Número de licencia', requerido: true },
  { nombre: 'licencia_categoria', etiqueta: 'Categoría', requerido: true, sugerencias: ['A-IIIa', 'A-IIIb', 'A-IIIc'] },
  { nombre: 'licencia_emision', etiqueta: 'Fecha de emisión', tipo: 'date', requerido: true },
  { nombre: 'licencia_vencimiento', etiqueta: 'Fecha de vencimiento', tipo: 'date', requerido: true },
  { nombre: 'licencia_activa', etiqueta: 'Licencia activa', tipo: 'checkbox' },
];

export const CAMPOS_SANCION: CampoFormulario[] = [
  {
    nombre: 'tipo', etiqueta: 'Tipo', tipo: 'select', requerido: true,
    opciones: [
      { valor: 'leve', texto: 'Leve' },
      { valor: 'grave', texto: 'Grave' },
      { valor: 'muy_grave', texto: 'Muy grave', detalle: 'Suspende la habilitación' },
    ],
  },
  {
    nombre: 'motivo', etiqueta: 'Motivo', requerido: true,
    sugerencias: ['Exceso de velocidad', 'No respetar el paradero', 'Uso del celular al conducir', 'Maltrato al pasajero', 'Llegada tarde reiterada'],
    ayuda: 'Describe el hecho. Puedes elegir una recomendación o escribir el tuyo.',
  },
  { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date', requerido: true },
];

export const CAMPO_MOTIVO_ANULACION: CampoFormulario[] = [
  {
    nombre: 'motivo', etiqueta: 'Motivo de la anulación', requerido: true,
    sugerencias: ['Error de registro', 'Sanción duplicada', 'Decisión de la autoridad'],
  },
];
