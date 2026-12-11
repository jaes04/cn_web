import { useState } from "react";
import { KeyRound } from "lucide-react";
import { repo } from "../api/index.js";

const explicacion = {
  atleta: "El atleta la introduce en su cuenta para quedar asociado a esta ficha.",
  tutor: "El tutor la introduce en su cuenta para ver al atleta que tiene a cargo.",
};

const fechaCaducidad = (fecha) =>
  new Date(fecha).toLocaleDateString("es-ES", { day: "numeric", month: "long" });

// La clave la genera el repositorio (el backend en modo api), nunca la pantalla.
// `atleta` es el id de una ficha ya creada; en un alta todavía no existe.
export default function ClaveVinculacion({ tipo, atleta = null, clave, alGenerar }) {
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState(null);
  const [copiada, setCopiada] = useState(false);

  const generar = async () => {
    setGenerando(true);
    setError(null);
    try {
      alGenerar(await repo.generarClave(tipo, atleta));
      setCopiada(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setGenerando(false);
    }
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(clave.clave);
      setCopiada(true);
    } catch {
      // Sin permiso de portapapeles la clave sigue a la vista para copiarla a mano.
    }
  };

  return (
    <div className="clave">
      <p className="clave__titulo">
        <KeyRound size={15} strokeWidth={2.2} /> Clave de vinculación
      </p>
      <p className="clave__texto">{explicacion[tipo]}</p>

      {clave && (
        <>
          <div className="clave__valor">
            <code>{clave.clave}</code>
            <button type="button" className="enlace" onClick={copiar}>
              {copiada ? "Copiada" : "Copiar"}
            </button>
          </div>
          <p className="clave__texto">Caduca el {fechaCaducidad(clave.caduca)}. Si generas otra, esta deja de valer.</p>
        </>
      )}

      {error && <p className="acceso__error" role="alert">{error}.</p>}

      <button type="button" className="boton boton--fantasma" onClick={generar} disabled={generando}>
        <KeyRound size={15} strokeWidth={2.2} />
        {generando ? "Generando…" : clave ? "Generar otra clave" : "Generar clave"}
      </button>
    </div>
  );
}
