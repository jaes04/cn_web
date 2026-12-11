import { useEffect, useRef } from "react";
import { X } from "lucide-react";

// Ventana modal sobre <dialog>: el navegador ya gestiona el foco, Escape y el fondo.
export default function Dialogo({ titulo, subtitulo, alCerrar, children }) {
  const ref = useRef(null);

  useEffect(() => {
    // Sin close() al desmontar: en StrictMode dispararía onClose y cerraría la ventana nada más abrirla.
    if (!ref.current.open) ref.current.showModal();
  }, []);

  return (
    <dialog ref={ref} className="dialogo" onClose={alCerrar} aria-labelledby="dialogo-titulo">
      <div className="dialogo__cabecera">
        <div>
          <h2 id="dialogo-titulo" className="dialogo__titulo">{titulo}</h2>
          {subtitulo && <p className="acceso__sub">{subtitulo}</p>}
        </div>
        <button type="button" className="dialogo__cerrar" onClick={alCerrar} aria-label="Cerrar">
          <X size={18} strokeWidth={2.2} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
