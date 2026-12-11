import { useState } from "react";
import { Check, X } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import { siguienteEstado } from "../dominio.js";
import { Cargando, Fallo } from "../componentes/Estado.jsx";

export default function Asistencia({ asistencia, setAsistencia }) {
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState(null);

  const { datos, error, cargando } = usarDatos(() =>
    Promise.all([repo.obtenerSesionActual(), repo.listarGrupos()]).then(
      ([sesion, grupos]) => ({ sesion, grupos })
    )
  );

  if (cargando) return <Cargando que="la lista" />;
  if (error) return <Fallo error={error} />;

  const { sesion, grupos } = datos;
  const grupo = grupos.find((g) => g.id === sesion.grupo);
  if (!grupo) return <p className="cargando">Hoy no hay ninguna sesión en la que pasar lista.</p>;

  const nadadores = sesion.atletas;
  const marcas = asistencia.sesion === sesion.id ? asistencia.marcas : sesion.marcas;
  const pendientes = nadadores.filter((a) => !marcas[a.id]).length;
  const inicial = { sesion: sesion.id, marcas: sesion.marcas, guardadas: sesion.marcas };
  // Siempre a partir de lo último: dos toques seguidos no se pisan.
  const cambiarMarcas = (cambio) =>
    setAsistencia((prev) => {
      const actual = prev.sesion === sesion.id ? prev : inicial;
      return { ...actual, marcas: cambio(actual.marcas, actual.guardadas) };
    });

  const alternar = (id) => {
    setGuardado(false);
    cambiarMarcas((prev, guardadas) => {
      const copia = { ...prev };
      // Una marca ya guardada se cambia, pero la API no la deja quitar.
      const nuevo = siguienteEstado[prev[id]] ?? (prev[id] && guardadas[id] ? "presente" : undefined);
      if (nuevo) copia[id] = nuevo;
      else delete copia[id];
      return copia;
    });
  };

  const marcarRestantes = () => {
    setGuardado(false);
    cambiarMarcas((prev) => {
      const copia = { ...prev };
      nadadores.forEach((a) => {
        if (!copia[a.id]) copia[a.id] = "presente";
      });
      return copia;
    });
  };

  const guardar = async () => {
    setGuardando(true);
    setErrorGuardar(null);
    try {
      const guardadas = await repo.guardarAsistencia(sesion.id, marcas);
      setAsistencia({ sesion: sesion.id, marcas: guardadas, guardadas });
      setGuardado(true);
    } catch (e) {
      setErrorGuardar(e.message);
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

      <p className="pista">Toca a un nadador para cambiar su estado: presente → ausente → justificada → tarde.</p>

      <div className="bloque">
        <div className="bloque__grupo">
          <strong>{grupo.nombre}</strong>
          <span>{sesion.hora}</span>
        </div>
        <div className="bloque__agua">
          {nadadores.map((a) => {
            const estado = marcas[a.id];
            return (
              <button key={a.id} className={`nadador ${estado ? `nadador--${estado}` : ""}`} onClick={() => alternar(a.id)} disabled={guardando}>
                <span className="nadador__nombre">{a.nombre}</span>
                <span className="nadador__estado">
                  {estado === "presente" && <Check size={16} strokeWidth={3} />}
                  {estado === "ausente" && <X size={16} strokeWidth={3} />}
                  {estado === "justificada" && "Just."}
                  {estado === "tarde" && "Tarde"}
                  {!estado && "—"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {errorGuardar && <p className="acceso__error" role="alert">No se pudo guardar la lista: {errorGuardar}.</p>}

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
