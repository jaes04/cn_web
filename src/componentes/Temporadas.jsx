import { useState } from "react";
import { repo } from "../api/index.js";
import { nombreTemporada } from "../dominio.js";
import Dialogo from "./Dialogo.jsx";
import Etiqueta from "./Etiqueta.jsx";

const fecha = (iso) => new Date(`${iso}T12:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });

// La siguiente a la más reciente: de septiembre a agosto.
const siguiente = (temporadas) => {
  const anio = temporadas.length ? Number(temporadas[0].inicio.slice(0, 4)) + 1 : new Date().getFullYear();
  return { nombre: nombreTemporada(anio), inicio: `${anio}-09-01`, fin: `${anio + 1}-08-31` };
};

// Crear, activar y preparar temporadas: el trabajo de septiembre. Solo administración.
// `temporadas`: de la más reciente a la más antigua.
export default function Temporadas({ temporadas, alCambiar, alCerrar }) {
  const [nueva, setNueva] = useState(() => siguiente(temporadas));
  const [copia, setCopia] = useState({ desde: temporadas[1]?.id ?? "", hacia: temporadas[0]?.id ?? "" });
  const [activar, setActivar] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const hacer = async (accion, exito) => {
    setEnviando(true);
    setError(null);
    setMensaje(null);
    try {
      const resultado = await accion();
      await alCambiar();
      setMensaje(exito(resultado));
      return resultado ?? true;
    } catch (e) {
      setError(e.message);
      return null;
    } finally {
      setEnviando(false);
    }
  };

  const crear = async (e) => {
    e.preventDefault();
    const creada = await hacer(() => repo.crearTemporada(nueva), (t) => `Temporada ${t.nombre} creada. Sigue sin activar.`);
    if (!creada) return;
    setNueva((n) => siguiente([{ inicio: n.inicio }]));
    // Lo siguiente suele ser copiarle los grupos de la más reciente.
    if (temporadas[0]) setCopia({ desde: temporadas[0].id, hacia: creada.id });
  };

  const nombre = (id) => temporadas.find((t) => t.id === id)?.nombre;

  return (
    <Dialogo titulo="Temporadas" subtitulo="Cada temporada tiene sus grupos, sus horarios y su calendario." alCerrar={alCerrar}>
      <ul className="documentos__lista">
        {temporadas.map((t) => (
          <li key={t.id} className="documento">
            <div className="documento__texto">
              <p className="documento__nombre">{t.nombre}</p>
              <p className="campo__ayuda">{fecha(t.inicio)} – {fecha(t.fin)}</p>
            </div>
            {t.activa ? (
              <Etiqueta tono="agua">Activa</Etiqueta>
            ) : activar === t.id ? (
              <button
                type="button"
                className="enlace"
                disabled={enviando}
                onClick={() => hacer(() => repo.activarTemporada(t.id), () => `${t.nombre} es ahora la temporada activa.`).then(() => setActivar(null))}
              >
                Confirmar
              </button>
            ) : (
              <button type="button" className="enlace" onClick={() => setActivar(t.id)}>Activar</button>
            )}
          </li>
        ))}
      </ul>
      {activar && (
        <p className="aviso-texto">
          Al activar {nombre(activar)} deja de estarlo la actual: el panel, la asistencia y los avisos pasan a esa temporada para todo el club.
        </p>
      )}

      <form className="formulario bloque-dialogo" onSubmit={crear}>
        <h3 className="documentos__titulo">Nueva temporada</h3>
        <label className="campo">
          Nombre
          <input value={nueva.nombre} onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })} required />
        </label>
        <div className="campos-fila">
          <label className="campo">
            Empieza
            <input type="date" value={nueva.inicio} onChange={(e) => setNueva({ ...nueva, inicio: e.target.value })} required />
          </label>
          <label className="campo">
            Termina
            <input type="date" value={nueva.fin} onChange={(e) => setNueva({ ...nueva, fin: e.target.value })} required />
          </label>
        </div>
        <div className="dialogo__acciones">
          <button type="submit" className="boton boton--fantasma" disabled={enviando}>Crear temporada</button>
        </div>
      </form>

      {temporadas.length > 1 && (
        <form
          className="formulario bloque-dialogo"
          onSubmit={(e) => {
            e.preventDefault();
            hacer(() => repo.copiarGrupos(copia.desde, copia.hacia), (n) => `${n} grupos copiados a ${nombre(copia.hacia)}, con sus técnicos y sus plazas. Faltan los horarios y los atletas.`);
          }}
        >
          <h3 className="documentos__titulo">Copiar los grupos de otra temporada</h3>
          <p className="campo__ayuda">Copia nombre, categoría, nivel, plazas y técnicos. No copia horarios ni atletas. Solo a una temporada que aún no tenga grupos.</p>
          <div className="campos-fila">
            <label className="campo">
              De
              <select value={copia.desde} onChange={(e) => setCopia({ ...copia, desde: e.target.value })}>
                {temporadas.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
              </select>
            </label>
            <label className="campo">
              A
              <select value={copia.hacia} onChange={(e) => setCopia({ ...copia, hacia: e.target.value })}>
                {temporadas.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
              </select>
            </label>
          </div>
          <div className="dialogo__acciones">
            <button type="submit" className="boton boton--fantasma" disabled={enviando || copia.desde === copia.hacia}>Copiar grupos</button>
          </div>
        </form>
      )}

      {mensaje && <p className="guardado" role="status">{mensaje}</p>}
      {error && <p className="acceso__error" role="alert">{error}.</p>}
    </Dialogo>
  );
}
