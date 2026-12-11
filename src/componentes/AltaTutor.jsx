import { useState } from "react";
import { UserPlus } from "lucide-react";
import { repo } from "../api/index.js";
import { esMenor, nombreGrupo } from "../dominio.js";
import Dialogo from "./Dialogo.jsx";
import ClaveVinculacion from "./ClaveVinculacion.jsx";
import CamposTutor, { limpiar, parentescos, tutorVacio } from "./CamposTutor.jsx";

export default function AltaTutor({ atletas, grupos, alCerrar, alGuardar }) {
  const menores = atletas.filter((a) => esMenor(a.nacimiento)).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const [elegido, setElegido] = useState("");
  const [tutor, setTutor] = useState(tutorVacio);
  const [parentesco, setParentesco] = useState(parentescos[0]);
  // Tras guardar, la misma ventana ofrece la clave: antes no hay vínculo que dar.
  const [creado, setCreado] = useState(null);
  const [clave, setClave] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  // Los id son números en la demo y textos en la API; el <select> solo da textos.
  const atleta = menores.find((a) => String(a.id) === elegido);

  const guardar = async (e) => {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    try {
      setCreado(await repo.darAltaTutor(atleta.id, { tutor: limpiar(tutor), parentesco }));
    } catch (e) {
      setError(`No se pudo dar de alta al tutor: ${e.message}.`);
      setGuardando(false);
    }
  };

  if (creado) {
    const terminar = () => alGuardar(creado, atleta);
    return (
      <Dialogo titulo="Tutor dado de alta" subtitulo={`${creado.nombre} es tutor de ${atleta.nombre}.`} alCerrar={terminar}>
        <div className="formulario">
          <ClaveVinculacion tipo="tutor" atleta={atleta.id} clave={clave} alGenerar={setClave} />
          <div className="dialogo__acciones">
            <button type="button" className="boton boton--agua" onClick={terminar}>Listo</button>
          </div>
        </div>
      </Dialogo>
    );
  }

  return (
    <Dialogo titulo="Alta de tutor" subtitulo="Queda vinculado al atleta que tiene a cargo." alCerrar={alCerrar}>
      <form className="formulario" onSubmit={guardar}>
        <label className="campo">
          Atleta a cargo
          <select value={elegido} onChange={(e) => setElegido(e.target.value)} required autoFocus>
            <option value="" disabled>Elige un atleta</option>
            {menores.map((a) => (
              <option key={a.id} value={a.id}>{[a.nombre, nombreGrupo(grupos, a.grupo)].filter(Boolean).join(" · ")}</option>
            ))}
          </select>
        </label>

        <CamposTutor tutor={tutor} parentesco={parentesco} alCambiarTutor={setTutor} alCambiarParentesco={setParentesco} />

        {error && <p className="acceso__error" role="alert">{error}</p>}

        <div className="dialogo__acciones">
          <button type="button" className="boton boton--fantasma" onClick={alCerrar}>Cancelar</button>
          <button type="submit" className="boton boton--agua" disabled={guardando}>
            <UserPlus size={16} strokeWidth={2.2} />
            {guardando ? "Guardando…" : "Dar de alta"}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}
