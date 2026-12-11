import { useState } from "react";
import { Waves, LogIn, UserPlus } from "lucide-react";
import { repo, modo } from "../api/index.js";
import Cuerda from "../componentes/Cuerda.jsx";

const camposVacios = { correo: "", contrasena: "", repetir: "", privacidad: false };

export default function Acceso({ club, alEntrar }) {
  const [vista, setVista] = useState("entrar");
  const [campos, setCampos] = useState(camposVacios);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const esRegistro = vista === "registro";

  const cambiar = (e) => {
    const { name, value, type, checked } = e.target;
    setCampos((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const cambiarVista = (nueva) => {
    setVista(nueva);
    setError(null);
  };

  // Lo que el navegador no comprueba solo con `required` y `type="email"`.
  const comprobar = () => {
    if (!esRegistro) return null;
    if (campos.contrasena.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
    if (campos.contrasena !== campos.repetir) return "Las contraseñas no coinciden.";
    if (!campos.privacidad) return "Para crear la cuenta hay que aceptar la política de privacidad del club.";
    return null;
  };

  const enviar = async (e) => {
    e.preventDefault();
    const fallo = comprobar();
    if (fallo) {
      setError(fallo);
      return;
    }
    setError(null);
    setEnviando(true);
    try {
      const usuario = esRegistro
        ? await repo.crearCuenta({ correo: campos.correo, contrasena: campos.contrasena })
        : await repo.iniciarSesion({ correo: campos.correo, contrasena: campos.contrasena });
      alEntrar(usuario);
    } catch {
      setError(esRegistro ? "No se pudo crear la cuenta. Puede que ese correo ya esté registrado." : "Correo o contraseña incorrectos.");
      setEnviando(false);
    }
  };

  return (
    <main className="acceso">
      <div className="acceso__contenido">
        <div className="acceso__marca">
          <Waves size={24} strokeWidth={2.4} />
          <span>{club.nombre}</span>
        </div>

        <div className="acceso__caja">
          <div className="pestanas" role="tablist">
            <button
              role="tab"
              aria-selected={!esRegistro}
              className={esRegistro ? "pestana" : "pestana pestana--activa"}
              onClick={() => cambiarVista("entrar")}
            >
              Iniciar sesión
            </button>
            <button
              role="tab"
              aria-selected={esRegistro}
              className={esRegistro ? "pestana pestana--activa" : "pestana"}
              onClick={() => cambiarVista("registro")}
            >
              Crear cuenta
            </button>
          </div>

          <h1 className="acceso__titulo">{esRegistro ? "Crea tu cuenta en el club" : "Bienvenido de nuevo"}</h1>
          <p className="acceso__sub">
            {esRegistro
              ? "Solo necesitas tu correo y una contraseña."
              : "Entra con el correo que diste al inscribirte."}
          </p>

          <Cuerda />

          <form className="formulario" onSubmit={enviar}>
            <label className="campo">
              Correo electrónico
              <input name="correo" type="email" value={campos.correo} onChange={cambiar} autoComplete="email" required />
            </label>
            <label className="campo">
              Contraseña
              <input
                name="contrasena"
                type="password"
                value={campos.contrasena}
                onChange={cambiar}
                autoComplete={esRegistro ? "new-password" : "current-password"}
                required
              />
            </label>
            {esRegistro && (
              <>
                <label className="campo">
                  Confirmar contraseña
                  <input name="repetir" type="password" value={campos.repetir} onChange={cambiar} autoComplete="new-password" required />
                </label>
                <label className="casilla">
                  <input name="privacidad" type="checkbox" checked={campos.privacidad} onChange={cambiar} />
                  <span>
                    Acepto la política de privacidad de {club.nombre}. Si la cuenta es para un menor, la crea su tutor legal.
                  </span>
                </label>
              </>
            )}

            {error && <p className="acceso__error" role="alert">{error}</p>}

            <button className="boton boton--agua boton--ancho" type="submit" disabled={enviando}>
              {esRegistro ? <UserPlus size={17} strokeWidth={2.2} /> : <LogIn size={17} strokeWidth={2.2} />}
              {enviando ? "Un momento…" : esRegistro ? "Crear cuenta" : "Entrar"}
            </button>
          </form>
        </div>

        {modo === "demo" && <p className="acceso__pie">Datos de ejemplo: vale cualquier correo y contraseña.</p>}
      </div>
    </main>
  );
}
