import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { repo } from "../api/index.js";
import { CONTRASENA_MINIMA } from "../dominio.js";
import Escudo from "../componentes/Escudo.jsx";
import { tokenRestablecer } from "../restablecer.js";

export default function Restablecer({ club }) {
  const navegar = useNavigate();
  const [campos, setCampos] = useState({ contrasena: "", repetir: "" });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [hecho, setHecho] = useState(false);

  const cambiar = (e) => setCampos((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const volver = () => navegar("/", { replace: true });

  const enviar = async (e) => {
    e.preventDefault();
    if (campos.contrasena.length < CONTRASENA_MINIMA) {
      setError(`La contraseña debe tener al menos ${CONTRASENA_MINIMA} caracteres.`);
      return;
    }
    if (campos.contrasena !== campos.repetir) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setError(null);
    setEnviando(true);
    try {
      await repo.restablecerContrasena(tokenRestablecer, campos.contrasena);
      setHecho(true);
    } catch (e) {
      setError(`${e.message}.`);
      setEnviando(false);
    }
  };

  return (
    <main className="acceso">
      <div className="acceso__contenido">
        <div className="acceso__marca">
          <Escudo />
          <span>{club.nombre}</span>
        </div>

        <div className="acceso__caja">
          <h1 className="acceso__titulo">{hecho ? "Contraseña cambiada" : "Elige una contraseña nueva"}</h1>

          {!tokenRestablecer || hecho ? (
            <>
              <p className="acceso__sub">
                {hecho
                  ? "Ya puedes entrar con tu contraseña nueva."
                  : "Este enlace no es válido. Pide otro desde la pantalla de acceso."}
              </p>
              <button className="boton boton--agua boton--ancho acceso__volver" onClick={volver}>Ir al acceso</button>
            </>
          ) : (
            <form className="formulario acceso__volver" onSubmit={enviar}>
              <label className="campo">
                Contraseña nueva
                <input name="contrasena" type="password" value={campos.contrasena} onChange={cambiar} autoComplete="new-password" required />
                <span className="campo__ayuda">Al menos {CONTRASENA_MINIMA} caracteres</span>
              </label>
              <label className="campo">
                Confirmar contraseña
                <input name="repetir" type="password" value={campos.repetir} onChange={cambiar} autoComplete="new-password" required />
              </label>
              <p className="campo__ayuda">
                Al cambiarla se cerrará tu sesión en todos los navegadores y se desactivará la app en los móviles que
                activaste con esta cuenta: habrá que activarla otra vez.
              </p>
              {error && <p className="acceso__error" role="alert">{error}</p>}
              <button className="boton boton--agua boton--ancho" type="submit" disabled={enviando}>
                <KeyRound size={17} strokeWidth={2.2} />
                {enviando ? "Un momento…" : "Cambiar la contraseña"}
              </button>
              <button type="button" className="enlace acceso__enlace" onClick={volver}>Volver al acceso</button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
