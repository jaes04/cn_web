import { useEffect } from "react";
import { CheckCircle2, X } from "lucide-react";

// Aviso breve abajo a la derecha. Se va solo, pero da tiempo a copiar una clave.
export default function Notificacion({ titulo, detalle, alCerrar, duracion = 8000 }) {
  useEffect(() => {
    const temporizador = setTimeout(alCerrar, duracion);
    return () => clearTimeout(temporizador);
  }, [alCerrar, duracion]);

  return (
    <div className="notificacion" role="status">
      <CheckCircle2 size={18} strokeWidth={2.2} className="notificacion__icono" />
      <div className="notificacion__texto">
        <p className="notificacion__titulo">{titulo}</p>
        {detalle && <p>{detalle}</p>}
      </div>
      <button className="notificacion__cerrar" onClick={alCerrar} aria-label="Cerrar aviso">
        <X size={16} strokeWidth={2.2} />
      </button>
    </div>
  );
}
