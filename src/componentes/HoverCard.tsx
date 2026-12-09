import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Átomo: muestra una tarjeta con más información al pasar el cursor o al enfocar el elemento con el teclado.
 * La tarjeta se dibuja en el cuerpo de la página, así no la recorta el contenedor con desplazamiento.
 * `className` y `estilo` posicionan el disparador (por ejemplo, un icono sobre una línea).
 */
export function HoverCard({
  contenido,
  children,
  className = '',
  estilo,
}: {
  contenido: ReactNode;
  children: ReactNode;
  className?: string;
  estilo?: CSSProperties;
}) {
  const ancla = useRef<HTMLSpanElement>(null);
  const [posicion, setPosicion] = useState<{ x: number; y: number; abajo: boolean } | null>(null);

  const abrir = () => {
    const r = ancla.current?.getBoundingClientRect();
    if (!r) return;
    const abajo = r.top < 260; // cerca del borde superior, la tarjeta va debajo para no salirse de la pantalla
    setPosicion({ x: r.left + r.width / 2, y: abajo ? r.bottom + 8 : r.top - 8, abajo });
  };

  return (
    <span
      ref={ancla}
      tabIndex={0}
      onMouseEnter={abrir}
      onMouseLeave={() => setPosicion(null)}
      onFocus={abrir}
      onBlur={() => setPosicion(null)}
      aria-describedby={posicion ? 'tarjeta-flotante' : undefined}
      style={estilo}
      className={`inline-flex cursor-default rounded-full outline-none focus-visible:ring-2 focus-visible:ring-acento ${className}`}
    >
      {children}
      {posicion &&
        createPortal(
          <div
            id="tarjeta-flotante"
            role="tooltip"
            style={{ left: posicion.x, top: posicion.y }}
            className={`pointer-events-none fixed z-50 w-80 -translate-x-1/2 rounded-xl bg-white p-4 text-xs shadow-xl ring-1 ring-linea ${
              posicion.abajo ? '' : '-translate-y-full'
            }`}
          >
            {contenido}
          </div>,
          document.body,
        )}
    </span>
  );
}
