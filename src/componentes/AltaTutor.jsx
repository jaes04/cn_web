import { useState } from "react";
import { UserPlus } from "lucide-react";
import { repo } from "../api/index.js";
import { esMenor, nombreGrupo } from "../dominio.js";
import Dialogo from "./Dialogo.jsx";
import ClaveVinculacion from "./ClaveVinculacion.jsx";

const parentescos = ["Madre", "Padre", "Tutor legal"];

export default function AltaTutor({ atletas, grupos, alCerrar, alGuardar }) {
  const menores = atletas.filter((a) => esMenor(a.anio)).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const [campos, setCampos] = useState({ nombre: "", parentesco: parentescos[0], atleta: "" });
  const [clave, setClave] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const cambiar = (e) => setCampos((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const guardar = async (e) => {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    try {
      const tutor = await repo.darAltaTutor({
        nombre: campos.nombre.trim(),
        parentesco: campos.parentesco,
        atleta: menores.find((a) => String(a.id) === campos.atleta).id,
        clave: clave?.clave ?? null,
      });
      alGuardar(tutor, clave);
    } catch (e) {
      setError(`No se pudo dar de alta al tutor: ${e.message}.`);
      setGuardando(false);
    }
  };

  return (
    <Dialogo titulo="Alta de tutor" subtitulo="Queda registrado como quien da el consentimiento del menor." alCerrar={alCerrar}>
      <form className="formulario" onSubmit={guardar}>
        <label className="campo">
          Nombre y apellidos
          <input name="nombre" value={campos.nombre} onChange={cambiar} required autoFocus />
        </label>

        <div className="campos-fila">
          <label className="campo">
            Parentesco
            <select name="parentesco" value={campos.parentesco} onChange={cambiar}>
              {parentescos.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="campo">
            Atleta a cargo
            <select name="atleta" value={campos.atleta} onChange={cambiar} required>
              <option value="" disabled>Elige un atleta</option>
              {menores.map((a) => (
                <option key={a.id} value={a.id}>{a.nombre} · {nombreGrupo(grupos, a.grupo)}</option>
              ))}
            </select>
          </label>
        </div>

        <ClaveVinculacion tipo="tutor" clave={clave} alGenerar={setClave} />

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
