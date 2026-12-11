import { useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import { Cargando, Fallo } from "./Estado.jsx";

const fechaCorta = (fecha) =>
  new Date(fecha).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// Comentarios de una noticia. El autor lo pone el repositorio a partir de la sesión, no la pantalla.
export default function Comentarios({ noticia, alComentar }) {
  const [texto, setTexto] = useState("");
  const [nuevos, setNuevos] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState(null);

  const { datos, error, cargando } = usarDatos(() => repo.listarComentarios(noticia), [noticia]);

  if (cargando) return <Cargando que="los comentarios" />;
  if (error) return <Fallo error={error} />;

  const lista = [...datos, ...nuevos];

  const enviar = async (e) => {
    e.preventDefault();
    const limpio = texto.trim();
    if (!limpio) return;
    setEnviando(true);
    setErrorEnvio(null);
    try {
      const comentario = await repo.comentar(noticia, limpio);
      setNuevos((prev) => [...prev, comentario]);
      setTexto("");
      alComentar();
    } catch {
      setErrorEnvio("No se pudo publicar el comentario. Inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="comentarios">
      <h3 className="comentarios__titulo">
        <MessageCircle size={15} strokeWidth={2.2} />
        {lista.length === 1 ? "1 comentario" : `${lista.length} comentarios`}
      </h3>

      {lista.length === 0 ? (
        <p className="comentarios__vacio">Todavía no hay comentarios. Escribe el primero.</p>
      ) : (
        <ul className="comentarios__lista">
          {lista.map((c) => (
            <li key={c.id} className="comentario">
              <p className="comentario__cabeza">
                <strong>{c.autor}</strong>
                <span>{fechaCorta(c.fecha)}</span>
              </p>
              <p className="comentario__texto">{c.texto}</p>
            </li>
          ))}
        </ul>
      )}

      <form className="comentarios__formulario" onSubmit={enviar}>
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Escribe un comentario para el club…"
          aria-label="Escribe un comentario"
          maxLength={500}
          rows={2}
        />
        <button className="boton boton--agua" type="submit" disabled={enviando || !texto.trim()}>
          <Send size={15} strokeWidth={2.2} />
          {enviando ? "Publicando…" : "Publicar"}
        </button>
      </form>
      {errorEnvio && <p className="acceso__error" role="alert">{errorEnvio}</p>}
    </section>
  );
}
