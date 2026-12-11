import { useState } from "react";
import { UserPlus, Save } from "lucide-react";
import { repo } from "../api/index.js";
import { fechaIso } from "../api/adaptadores.js";
import { categoria, generos, necesitaConsentimiento } from "../dominio.js";
import Dialogo from "./Dialogo.jsx";
import CamposTutor, { limpiar, parentescos, PATRON_DOCUMENTO, tutorVacio } from "./CamposTutor.jsx";

// Sin `atleta` es un alta; con `atleta` edita sus datos. Solo administración asigna grupos.
export default function FormularioAtleta({ atleta = null, grupos, admin, alCerrar, alGuardar }) {
  const editando = atleta !== null;
  const hoy = fechaIso(new Date());
  const [campos, setCampos] = useState({
    nombrePila: atleta?.nombrePila ?? "",
    apellidos: atleta?.apellidos ?? "",
    nacimiento: atleta?.nacimiento ?? "",
    genero: atleta?.genero ?? "",
    documento: atleta?.documento ?? "",
    grupo: atleta?.grupo ?? "",
  });
  const [tutor, setTutor] = useState(tutorVacio);
  const [parentesco, setParentesco] = useState(parentescos[0]);
  // La imagen no se preselecciona: hay que contestar sí o no.
  const [permiso, setPermiso] = useState({ evidencia: "papel", fecha: hoy, datos: false, imagen: "" });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const conFecha = campos.nacimiento >= "1920-01-01" && campos.nacimiento <= hoy;
  // En una edición no se piden: los consentimientos no se cambian desde la ficha.
  const pideTutor = !editando && conFecha && necesitaConsentimiento(campos.nacimiento);

  const cambiar = (e) => setCampos((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const cambiarPermiso = (e) => {
    const { name, value, type, checked } = e.target;
    setPermiso((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const guardar = async (e) => {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    const datos = limpiar(campos);
    if (pideTutor) {
      datos.consentimiento = { tutor: limpiar(tutor), parentesco, ...permiso, imagen: permiso.imagen === "si" };
    }
    try {
      alGuardar(editando ? await repo.actualizarAtleta(atleta, datos) : await repo.darAltaAtleta(datos));
    } catch (e) {
      setError(`${editando ? "No se pudieron guardar los cambios" : "No se pudo dar de alta al atleta"}: ${e.message}.`);
      setGuardando(false);
    }
  };

  return (
    <Dialogo
      titulo={editando ? "Editar datos del atleta" : "Alta de atleta"}
      subtitulo={editando ? atleta.nombre : null}
      alCerrar={alCerrar}
    >
      <form className="formulario" onSubmit={guardar}>
        <div className="campos-fila">
          <label className="campo">
            Nombre
            <input name="nombrePila" value={campos.nombrePila} onChange={cambiar} required autoFocus />
          </label>
          <label className="campo">
            Apellidos
            <input name="apellidos" value={campos.apellidos} onChange={cambiar} required />
          </label>
        </div>

        <div className="campos-fila">
          <label className="campo">
            Fecha de nacimiento
            <input name="nacimiento" type="date" min="1920-01-01" max={hoy} value={campos.nacimiento} onChange={cambiar} required />
            {conFecha && <span className="campo__ayuda">Categoría {categoria(Number(campos.nacimiento.slice(0, 4)))}</span>}
          </label>
          <label className="campo">
            Género
            <select name="genero" value={campos.genero} onChange={cambiar} required>
              <option value="" disabled>Elige</option>
              {generos.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </label>
        </div>

        <label className="campo">
          DNI, NIE o pasaporte (opcional)
          <input name="documento" value={campos.documento} onChange={cambiar} pattern={PATRON_DOCUMENTO} title="Entre 5 y 20 letras o números" />
        </label>

        {admin ? (
          <label className="campo">
            Grupo
            <select name="grupo" value={campos.grupo} onChange={cambiar}>
              {!atleta?.grupo && <option value="">Sin grupo por ahora</option>}
              {grupos.map((g) => (
                <option key={g.id} value={g.id}>{g.nombre} · {g.descripcion}</option>
              ))}
            </select>
          </label>
        ) : (
          !editando && (
            <p className="campo__ayuda">
              El grupo lo asigna la administración del club. Hasta que esté en uno de los tuyos no lo verás en tu lista.
            </p>
          )
        )}

        {pideTutor && (
          <fieldset className="consentimiento">
            <legend>Consentimiento del tutor</legend>
            <p className="campo__ayuda">Tiene menos de 14 años: sin el consentimiento de su tutor no se puede dar de alta.</p>
            <CamposTutor tutor={tutor} parentesco={parentesco} alCambiarTutor={setTutor} alCambiarParentesco={setParentesco} />
            <div className="campos-fila">
              <label className="campo">
                Cómo lo ha dado
                <select name="evidencia" value={permiso.evidencia} onChange={cambiarPermiso}>
                  <option value="papel">Hoja firmada</option>
                  <option value="correo">Por correo</option>
                </select>
              </label>
              <label className="campo">
                Fecha
                <input name="fecha" type="date" max={hoy} value={permiso.fecha} onChange={cambiarPermiso} required />
              </label>
            </div>
            <label className="campo">
              ¿Autoriza publicar su imagen?
              <select name="imagen" value={permiso.imagen} onChange={cambiarPermiso} required>
                <option value="" disabled>Elige</option>
                <option value="si">Sí</option>
                <option value="no">No</option>
              </select>
            </label>
            <label className="casilla">
              <input name="datos" type="checkbox" checked={permiso.datos} onChange={cambiarPermiso} required />
              <span>El tutor consiente que el club trate los datos del menor.</span>
            </label>
          </fieldset>
        )}

        {error && <p className="acceso__error" role="alert">{error}</p>}

        <div className="dialogo__acciones">
          <button type="button" className="boton boton--fantasma" onClick={alCerrar}>Cancelar</button>
          <button type="submit" className="boton boton--agua" disabled={guardando}>
            {editando ? <Save size={16} strokeWidth={2.2} /> : <UserPlus size={16} strokeWidth={2.2} />}
            {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Dar de alta"}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}
