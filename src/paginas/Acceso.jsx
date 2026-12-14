import { useEffect, useState } from "react";
import { LogIn, UserPlus } from "lucide-react";
import { repo, modo } from "../api/index.js";
import { CONTRASENA_MINIMA } from "../dominio.js";
import Olvido from "../componentes/Olvido.jsx";
import Escudo from "../componentes/Escudo.jsx";
import Cuerda from "../componentes/Cuerda.jsx";

const camposVacios = { usuario: "", correo: "", contrasena: "", repetir: "", privacidad: false };

export default function Acceso({ club, alEntrar }) {
  const [vista, setVista] = useState("entrar");
  const [campos, setCampos] = useState(camposVacios);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  // Segundos que la API obliga a esperar tras demasiados intentos: insistir no sirve.
  const [espera, setEspera] = useState(null);
  useEffect(() => {
    if (!espera) return undefined;
    const temporizador = setTimeout(() => {
      setEspera(null);
      setError(null);
    }, espera * 1000);
    return () => clearTimeout(temporizador);
  }, [espera]);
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
    if (campos.contrasena.length < CONTRASENA_MINIMA) return `La contraseña debe tener al menos ${CONTRASENA_MINIMA} caracteres.`;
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
        ? await repo.crearCuenta({ usuario: campos.usuario.trim(), correo: campos.correo, contrasena: campos.contrasena })
        : await repo.iniciarSesion({ usuario: campos.usuario.trim(), contrasena: campos.contrasena });
      alEntrar(usuario);
    } catch (e) {
      setError(e.message);
      setEspera(e.espera ?? null);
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
          {vista === "olvido" ? <Olvido alVolver={() => cambiarVista("entrar")} /> : (
          <>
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
              ? "Necesitas un usuario, tu correo y una contraseña."
              : "Entra con tu usuario del club."}
          </p>

          <Cuerda />

          <form className="formulario" onSubmit={enviar}>
            <label className="campo">
              Usuario
              <input name="usuario" value={campos.usuario} onChange={cambiar} autoComplete="username" autoCapitalize="none" required />
            </label>
            {esRegistro && (
              <label className="campo">
                Correo electrónico
                <input name="correo" type="email" value={campos.correo} onChange={cambiar} autoComplete="email" required />
              </label>
            )}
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
              {esRegistro && <span className="campo__ayuda">Al menos {CONTRASENA_MINIMA} caracteres</span>}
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
                    Acepto la política de privacidad de {club.nombre}. Si la cuenta es para un menor de 14 años, la crea su tutor legal.
                  </span>
                </label>
              </>
            )}

            {error && <p className="acceso__error" role="alert">{error}</p>}

            <button className="boton boton--agua boton--ancho" type="submit" disabled={enviando || espera !== null}>
              {esRegistro ? <UserPlus size={17} strokeWidth={2.2} /> : <LogIn size={17} strokeWidth={2.2} />}
              {enviando ? "Un momento…" : esRegistro ? "Crear cuenta" : "Entrar"}
            </button>
            {!esRegistro && (
              <button type="button" className="enlace acceso__enlace" onClick={() => cambiarVista("olvido")}>
                He olvidado mi contraseña
              </button>
            )}
          </form>
          </>
          )}
        </div>

        {modo === "demo" && <p className="acceso__pie">Datos de ejemplo: vale cualquier usuario y contraseña.</p>}
      </div>
    </main>
  );
}
