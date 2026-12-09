import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Icono } from '../ui/Icono';

/**
 * Organismo: ventana modal sobre el diálogo nativo. Escape y el foco los maneja el navegador; un clic fuera del
 * contenido la cierra. El contenido se desmonta al cerrar, así cada apertura empieza con datos frescos.
 */
export function Modal({
  abierto,
  titulo,
  subtitulo,
  acciones,
  onCerrar,
  children,
}: {
  abierto: boolean;
  titulo: string;
  subtitulo?: string;
  acciones?: ReactNode;
  onCerrar: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  // Sin limpieza que cierre el diálogo: en desarrollo React repite el efecto y un cierre aquí dispararía onCerrar
  // y desmontaría el modal al abrirse. Al desmontarse, el elemento sale de la página y el navegador lo quita de la capa superior.
  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (abierto && !dialogo.open) dialogo.showModal();
    if (!abierto && dialogo.open) dialogo.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onClose={onCerrar}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
      className="m-auto max-h-[92vh] w-[min(64rem,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-papel p-0 text-tinta shadow-2xl backdrop:bg-tinta/40"
    >
      {abierto && (
        <div className="flex max-h-[92vh] flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-linea bg-white px-6 py-4">
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold">{titulo}</h2>
              {subtitulo && <p className="text-sm text-niebla">{subtitulo}</p>}
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              {acciones}
              <button
                type="button"
                onClick={onCerrar}
                aria-label="Cerrar"
                className="rounded-md p-2 text-niebla outline-none hover:bg-papel hover:text-tinta focus-visible:ring-2 focus-visible:ring-acento"
              >
                <Icono icono={X} className="size-5" />
              </button>
            </div>
          </header>
          <div className="overflow-y-auto p-6">{children}</div>
        </div>
      )}
    </dialog>
  );
}
