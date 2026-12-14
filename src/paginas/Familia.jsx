import { useState, useCallback } from "react";
import { KeyRound } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import { Cargando, Fallo } from "../componentes/Estado.jsx";
import Cuerda from "../componentes/Cuerda.jsx";
import ActivacionApp from "../componentes/ActivacionApp.jsx";
import Moviles from "../componentes/Moviles.jsx";
import Notificacion from "../componentes/Notificacion.jsx";

const relacion = { tutor: "Eres su tutor", atleta: "Es tu propia ficha" };

// Zona de familias: los nadadores a los que da acceso la cuenta, y su app.
export default function Familia() {
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState(null);
  const cerrarAviso = useCallback(() => setAviso(null), []);
  const { datos: vinculos, error, cargando } = usarDatos(() => repo.listarMisAtletas(), [version]);

  return (
    <>
      <div className="cabecera">
        <div>
          <h1 className="titulo">Mi familia</h1>
          <p className="subtitulo">Los nadadores a los que tienes acceso y su app en el móvil</p>
        </div>
      </div>

      <Cuerda />

      <Canjear alCanjear={(vinculo) => { setVersion((v) => v + 1); setAviso({ titulo: `Ya tienes acceso a ${vinculo.nombre}`, detalle: null }); }} />

      {cargando && <Cargando que="tus nadadores" />}
      {error && <Fallo error={error} />}
      {vinculos?.length === 0 && (
        <p className="vacio">Todavía no tienes ningún nadador. Pide al club la clave de tu hijo o de tu ficha y escríbela arriba.</p>
      )}

      <div className="familia">
        {vinculos?.map((v) => (
          <Nadador key={v.id} vinculo={v} />
        ))}
      </div>

      {aviso && <Notificacion titulo={aviso.titulo} detalle={aviso.detalle} alCerrar={cerrarAviso} />}
    </>
  );
}

function Nadador({ vinculo }) {
  // El móvil aparece cuando la app canjea el código, no antes: la lista se vuelve a pedir a mano.
  const [version, setVersion] = useState(0);
  return (
    <article className="ficha familia__ficha">
      <h2 className="ficha__nombre">{vinculo.nombre}</h2>
      <p className="ficha__sub">{relacion[vinculo.tipo]}</p>
      <ActivacionApp atleta={vinculo.id} nombre={vinculo.nombre.split(" ")[0]} />
      <Moviles atleta={vinculo.id} via="familia" version={version} />
      <button type="button" className="enlace familia__refrescar" onClick={() => setVersion((n) => n + 1)}>
        Actualizar la lista de móviles
      </button>
    </article>
  );
}

function Canjear({ alCanjear }) {
  const [clave, setClave] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const vinculo = await repo.canjearClave(clave);
      setClave("");
      alCanjear(vinculo);
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="canjear" onSubmit={enviar}>
      <label className="campo">
        ¿Te ha dado el club una clave?
        <input
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          placeholder="Escribe la clave"
          autoComplete="off"
          spellCheck="false"
          required
        />
        <span className="campo__ayuda">Sirve una sola vez y caduca a los tres días. Con ella verás a ese nadador aquí.</span>
      </label>
      <button type="submit" className="boton boton--agua" disabled={enviando || !clave.trim()}>
        <KeyRound size={16} strokeWidth={2.2} /> {enviando ? "Comprobando…" : "Añadir"}
      </button>
      {error && <p className="acceso__error" role="alert">{error}.</p>}
    </form>
  );
}
