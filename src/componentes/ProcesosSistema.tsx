import { PROCESOS } from '../dominio/procesos';
import { Metrica } from './Metrica';

/** Organismo: los seis procesos del sistema con su cifra actual. Cada etapa se ve sin abrir nada. */
export function ProcesosSistema({
  porLlegar,
  retenidas,
  despachadas,
  enRuta,
  activas,
  atendidas,
}: {
  porLlegar: number;
  retenidas: number;
  despachadas: number;
  enRuta: number;
  activas: number;
  atendidas: number;
}) {
  const p = PROCESOS;
  const nota = (proceso: { texto: string; regla: string }) => `${proceso.texto} (${proceso.regla})`;
  return (
    <section aria-label="Procesos del sistema" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <Metrica icono={p.llegada.icono} etiqueta={p.llegada.etiqueta} valor={porLlegar} nota={nota(p.llegada)} />
      <Metrica icono={p.retencion.icono} etiqueta={p.retencion.etiqueta} valor={retenidas} nota={nota(p.retencion)} />
      <Metrica icono={p.despacho.icono} etiqueta={p.despacho.etiqueta} valor={despachadas} nota={nota(p.despacho)} />
      <Metrica icono={p.paso.icono} etiqueta={p.paso.etiqueta} valor={enRuta} nota={nota(p.paso)} />
      <Metrica icono={p.alerta.icono} etiqueta={p.alerta.etiqueta} valor={activas} nota={nota(p.alerta)} />
      <Metrica icono={p.atencion.icono} etiqueta={p.atencion.etiqueta} valor={atendidas} nota={nota(p.atencion)} />
    </section>
  );
}
