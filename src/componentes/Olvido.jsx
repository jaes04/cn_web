import { useState } from "react";
import { Mail } from "lucide-react";
import { repo } from "../api/index.js";

// Pide el correo de recuperación. El texto es el mismo exista o no la cuenta: no se revela.
export default function Olvido({ alVolver }) {
  const [correo, setCorreo] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);

  const enviar = async (e) => {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await repo.pedirRecuperacion(correo.trim());
      setEnviado(true);
    } catch (e) {
      setError(`${e.message}.`);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <h1 className="acceso__titulo">Recuperar la contraseña</h1>
      {enviado ? (
        <p className="acceso__sub" role="status">
          Si hay una cuenta con ese correo, te hemos enviado un enlace. Vale 30 minutos. Si no te llega, pregunta en el club.
        </p>
      ) : (
        <form className="formulario acceso__volver" onSubmit={enviar}>
          <label className="campo">
            Correo electrónico
            <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} autoComplete="email" required autoFocus />
          </label>
          {error && <p className="acceso__error" role="alert">{error}</p>}
          <button className="boton boton--agua boton--ancho" type="submit" disabled={enviando}>
            <Mail size={17} strokeWidth={2.2} />
            {enviando ? "Un momento…" : "Enviarme el enlace"}
          </button>
        </form>
      )}
      <button type="button" className="enlace acceso__enlace" onClick={alVolver}>Volver al acceso</button>
    </>
  );
}
