import { useState } from "react";
import { Smartphone } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";

const cuando = (instante) =>
  new Date(instante).toLocaleDateString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// Los móviles con la app de un atleta. `via`: "familia" (quien tiene vínculo) o "admin".
// `version`: súbela para volver a pedir la lista, por ejemplo tras dar un código.
export default function Moviles({ atleta, via, version = 0 }) {
  const [propia, setPropia] = useState(0);
  const [quitar, setQuitar] = useState(null);
  const [error, setError] = useState(null);
  const { datos: moviles, error: errorCarga } = usarDatos(() => repo.listarMoviles(atleta, via), [atleta, via, version, propia]);

  const desactivar = async (movil) => {
    setError(null);
    try {
      await repo.desactivarMovil(atleta, movil, via);
      setQuitar(null);
      setPropia((v) => v + 1);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="documentos">
      <p className="documentos__titulo">
        <Smartphone size={15} strokeWidth={2.2} /> Móviles con la app
      </p>
      {errorCarga && <p className="documentos__vacio documentos__vacio--fallo">No se pudieron cargar: {errorCarga.message}.</p>}
      {moviles?.length === 0 && <p className="documentos__vacio">Ninguno. La app se activa con un código de un solo uso.</p>}
      <ul className="documentos__lista">
        {moviles?.map((m) => (
          <li key={m.id} className="documento">
            <div className="documento__texto">
              {/* Lo escribe quien activa la app: siempre como texto. */}
              <p className="documento__nombre">{m.nombre || "Móvil sin nombre"}</p>
              <p className="campo__ayuda">
                Activado el {cuando(m.alta)}
                {m.ultimoUso && ` · usado por última vez el ${cuando(m.ultimoUso)}`}
              </p>
            </div>
            {quitar === m.id ? (
              <button type="button" className="enlace enlace--peligro" onClick={() => desactivar(m.id)}>Confirmar</button>
            ) : (
              <button type="button" className="enlace" onClick={() => setQuitar(m.id)}>Desactivar</button>
            )}
          </li>
        ))}
      </ul>
      {quitar && <p className="campo__ayuda">Ese móvil dejará de ver los datos al momento. Para volver a usarlo hará falta otro código.</p>}
      {error && <p className="acceso__error" role="alert">{error}.</p>}
    </div>
  );
}
