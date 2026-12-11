import { useState } from "react";
import { Check, X } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import { siguienteEstado } from "../dominio.js";
import { Cargando, Fallo } from "../componentes/Estado.jsx";

export default function Asistencia({ asistencia, setAsistencia }) {
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(false);

  const { datos, error, cargando } = usarDatos(() =>
    Promise.all([repo.obtenerSesionActual(), repo.listarGrupos(), repo.listarAtletas()]).then(
      ([sesion, grupos, atletas]) => ({ sesion, grupos, atletas })
    )
  );

  if (cargando) return <Cargando que="la lista" />;
  if (error) return <Fallo error={error} />;

  const { sesion, grupos, atletas } = datos;
  const grupo = grupos.find((g) => g.id === sesion.grupo);
  const nadadores = atletas.filter((a) => a.grupo === sesion.grupo);
  const pendientes = nadadores.filter((a) => !asistencia[a.id]).length;

  const alternar = (id) => {
    setGuardado(false);
    setAsistencia((prev) => {
      const copia = { ...prev };
      const nuevo = siguienteEstado[prev[id]];
      if (nuevo) copia[id] = nuevo;
      else delete copia[id];
      return copia;
    });
  };

  const marcarRestantes = () => {
    setGuardado(false);
    setAsistencia((prev) => {
      const copia = { ...prev };
      nadadores.forEach((a) => {
        if (!copia[a.id]) copia[a.id] = "presente";
      });
      return copia;
    });
  };

  const guardar = async () => {
    setGuardando(true);
    try {
      await repo.guardarAsistencia(asistencia);
      setGuardado(true);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <div className="cabecera">
        <div>
          <h1 className="titulo">Lista de {grupo.nombre}</h1>
          <p className="subtitulo">{sesion.dia} · {sesion.hora} · {grupo.tecnico}</p>
        </div>
        <div className="filtros">
          <button className="boton boton--fantasma" onClick={marcarRestantes}>
            Marcar presentes los que faltan
          </button>
          <button className="boton boton--agua" onClick={guardar} disabled={guardando || pendientes === nadadores.length}>
            {guardando ? "Guardando…" : "Guardar la lista"}
          </button>
        </div>
      </div>

      <p className="pista">Toca a un nadador para cambiar su estado: presente → ausente → justificada.</p>

      <div className="bloque">
        <div className="bloque__grupo">
          <strong>{grupo.nombre}</strong>
          <span>{sesion.hora}</span>
        </div>
        <div className="bloque__agua">
          {nadadores.map((a) => {
            const estado = asistencia[a.id];
            return (
              <button key={a.id} className={`nadador ${estado ? `nadador--${estado}` : ""}`} onClick={() => alternar(a.id)}>
                <span className="nadador__nombre">{a.nombre}</span>
                <span className="nadador__estado">
                  {estado === "presente" && <Check size={16} strokeWidth={3} />}
                  {estado === "ausente" && <X size={16} strokeWidth={3} />}
                  {estado === "justificada" && "Just."}
                  {!estado && "—"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {guardado ? (
        <p className="guardado">
          <Check size={15} strokeWidth={3} /> Lista guardada.{pendientes > 0 && ` Quedan ${pendientes} sin marcar.`}
        </p>
      ) : (
        <p className="nota">Quedan {pendientes} nadadores sin marcar.</p>
      )}
    </>
  );
}
