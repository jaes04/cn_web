import { useState } from "react";
import { Trash2, Plus } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import { categoriasGrupo, nivelesGrupo, modalidades, diasSemana, nombresDia, fechaIso } from "../dominio.js";
import Dialogo from "./Dialogo.jsx";

const vacio = { nombre: "", categoria: "ALEVIN", codigoNivel: "INICIACION", plazas: "", tecnicoId: "", ayudantes: [] };

// Alta y edición de un grupo, con sus horarios. Solo administración.
// `grupo`: null para uno nuevo. `temporada`: la que se está mirando, para la vigencia de los horarios.
export default function GestionGrupo({ grupo, temporada, alCerrar }) {
  const [datos, setDatos] = useState(() =>
    grupo
      ? { nombre: grupo.nombre, categoria: grupo.categoria, codigoNivel: grupo.codigoNivel, plazas: grupo.plazas ?? "", tecnicoId: grupo.tecnicoId ?? "", ayudantes: grupo.ayudantes }
      : vacio
  );
  // El grupo recién creado: a partir de ahí ya se le pueden poner horarios.
  const [guardado, setGuardado] = useState(grupo);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [borrar, setBorrar] = useState(false);

  const { datos: tecnicos, error: errorTecnicos } = usarDatos(() => repo.listarTecnicos());

  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));
  const alternarAyudante = (id) =>
    setDatos((d) => ({ ...d, ayudantes: d.ayudantes.includes(id) ? d.ayudantes.filter((a) => a !== id) : [...d.ayudantes, id] }));

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      // El principal no puede ser también ayudante: se quita de la lista sin preguntar.
      const limpio = { ...datos, ayudantes: datos.ayudantes.filter((a) => a !== datos.tecnicoId) };
      const resultado = await repo.guardarGrupo(guardado, limpio);
      if (guardado) alCerrar();
      else setGuardado(resultado);
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  };

  const borrarGrupo = async () => {
    setEnviando(true);
    try {
      await repo.borrarGrupo(guardado.id);
      alCerrar();
    } catch (e) {
      setError(e.message);
      setEnviando(false);
    }
  };

  return (
    <Dialogo
      titulo={grupo ? `Editar ${grupo.nombre}` : guardado ? `${guardado.nombre} creado` : "Nuevo grupo"}
      subtitulo={temporada ? `Temporada ${temporada.nombre}` : null}
      alCerrar={alCerrar}
    >
      <form className="formulario" onSubmit={enviar}>
        <label className="campo">
          Nombre
          <input value={datos.nombre} onChange={cambiar("nombre")} required placeholder="Grupo 6" />
        </label>
        <div className="campos-fila">
          <label className="campo">
            Categoría
            <select value={datos.categoria} onChange={cambiar("categoria")}>
              {Object.entries(categoriasGrupo).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </select>
          </label>
          <label className="campo">
            Nivel
            <select value={datos.codigoNivel} onChange={cambiar("codigoNivel")}>
              {Object.entries(nivelesGrupo).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </select>
          </label>
        </div>
        <div className="campos-fila">
          <label className="campo">
            Plazas
            <input type="number" min="1" value={datos.plazas} onChange={cambiar("plazas")} placeholder="Sin límite" />
            <span className="campo__ayuda">Solo avisa: no impide más altas.</span>
          </label>
          <label className="campo">
            Técnico principal
            <select value={datos.tecnicoId} onChange={cambiar("tecnicoId")}>
              <option value="">Sin técnico</option>
              {tecnicos?.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
          </label>
        </div>

        {tecnicos && tecnicos.length > 1 && (
          <fieldset className="consentimiento">
            <legend>Ayudantes</legend>
            {tecnicos.filter((t) => t.id !== datos.tecnicoId).map((t) => (
              <label key={t.id} className="casilla">
                <input type="checkbox" checked={datos.ayudantes.includes(t.id)} onChange={() => alternarAyudante(t.id)} />
                {t.nombre}
              </label>
            ))}
          </fieldset>
        )}
        {errorTecnicos && <p className="acceso__error">No se pudo cargar el personal técnico: {errorTecnicos.message}.</p>}
        {error && <p className="acceso__error" role="alert">{error}.</p>}

        <div className="dialogo__acciones">
          {guardado && !borrar && (
            <button type="button" className="boton boton--fantasma boton--peligro" onClick={() => setBorrar(true)}>
              <Trash2 size={15} strokeWidth={2.2} /> Borrar grupo
            </button>
          )}
          <button type="submit" className="boton boton--agua" disabled={enviando}>
            {enviando ? "Guardando…" : guardado ? "Guardar cambios" : "Crear grupo"}
          </button>
        </div>

        {borrar && (
          <div className="confirmar" role="alert">
            <p>Sus atletas se quedan sin este grupo y deja de salir en el calendario. Las sesiones pasadas se conservan.</p>
            <div className="dialogo__acciones">
              <button type="button" className="boton boton--fantasma" onClick={() => setBorrar(false)}>No, mantenerlo</button>
              <button type="button" className="boton boton--agua boton--rojo" onClick={borrarGrupo} disabled={enviando}>Sí, borrar el grupo</button>
            </div>
          </div>
        )}
      </form>

      {guardado && <Horarios grupo={guardado.id} temporada={temporada} />}
    </Dialogo>
  );
}

// La vigencia de un horario nuevo empieza hoy, o al empezar la temporada si aún no ha empezado.
const desdeDe = (temporada) => {
  const hoy = fechaIso(new Date());
  if (!temporada) return hoy;
  if (hoy < temporada.inicio) return temporada.inicio;
  return hoy > temporada.fin ? temporada.inicio : hoy;
};

function Horarios({ grupo, temporada }) {
  const [version, setVersion] = useState(0);
  const [nuevo, setNuevo] = useState({ dia: "L", inicio: "18:00", fin: "19:00", modalidad: "agua" });
  const [quitar, setQuitar] = useState(null);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const { datos: horarios, error: errorCarga } = usarDatos(() => repo.listarHorariosDe(grupo), [grupo, version]);

  const cambiar = (campo) => (e) => setNuevo((n) => ({ ...n, [campo]: e.target.value }));

  const hacer = async (accion) => {
    setEnviando(true);
    setError(null);
    try {
      await accion();
      setQuitar(null);
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  };

  const ordenados = [...(horarios ?? [])].sort(
    (a, b) => diasSemana.indexOf(a.dia) - diasSemana.indexOf(b.dia) || a.inicio.localeCompare(b.inicio)
  );

  return (
    <section className="horarios">
      <h3 className="documentos__titulo">Horario semanal</h3>
      {errorCarga && <p className="acceso__error">No se pudieron cargar los horarios: {errorCarga.message}.</p>}
      {horarios && ordenados.length === 0 && <p className="documentos__vacio">Todavía no tiene horario.</p>}
      <ul className="documentos__lista">
        {ordenados.map((h) => (
          <li key={h.id} className="documento">
            <div className="documento__texto">
              <p className="documento__nombre">{nombresDia[h.dia]} · {h.inicio}–{h.fin}</p>
              <p className="campo__ayuda">{modalidades[h.modalidad]} · desde el {new Date(`${h.desde}T12:00`).toLocaleDateString("es-ES")}</p>
            </div>
            {quitar === h.id ? (
              <button type="button" className="enlace enlace--peligro" disabled={enviando} onClick={() => hacer(() => repo.borrarHorario(grupo, h.id))}>
                Confirmar
              </button>
            ) : (
              <button type="button" className="enlace" onClick={() => setQuitar(h.id)}>Quitar</button>
            )}
          </li>
        ))}
      </ul>
      {quitar && (
        <p className="aviso-texto">Al quitarlo se borran sus sesiones futuras, también las canceladas. Las ya celebradas se quedan.</p>
      )}

      <form
        className="horario-nuevo"
        onSubmit={(e) => {
          e.preventDefault();
          hacer(() => repo.crearHorario(grupo, { ...nuevo, desde: desdeDe(temporada) }));
        }}
      >
        <label className="campo">
          Día
          <select value={nuevo.dia} onChange={cambiar("dia")}>
            {diasSemana.map((d) => <option key={d} value={d}>{nombresDia[d]}</option>)}
          </select>
        </label>
        <label className="campo">
          Empieza
          <input type="time" value={nuevo.inicio} onChange={cambiar("inicio")} required />
        </label>
        <label className="campo">
          Termina
          <input type="time" value={nuevo.fin} onChange={cambiar("fin")} required />
        </label>
        <label className="campo">
          Dónde
          <select value={nuevo.modalidad} onChange={cambiar("modalidad")}>
            {Object.entries(modalidades).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
          </select>
        </label>
        <button type="submit" className="boton boton--fantasma" disabled={enviando}>
          <Plus size={15} strokeWidth={2.2} /> Añadir
        </button>
      </form>
      {error && <p className="acceso__error" role="alert">{error}.</p>}
      <p className="campo__ayuda">Las sesiones de las próximas semanas se crean solas a partir del horario.</p>
    </section>
  );
}
