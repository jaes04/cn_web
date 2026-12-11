import { useState } from "react";
import { UserPlus, Save } from "lucide-react";
import { repo } from "../api/index.js";
import { categoria, esMenor, generos } from "../dominio.js";
import Dialogo from "./Dialogo.jsx";
import ClaveVinculacion from "./ClaveVinculacion.jsx";

const formatoCertificado = /^(0[1-9]|1[0-2])\/\d{4}$/;
const licencias = ["Tramitada", "Pendiente", "No aplica"];

// Sin `atleta` es un alta; con `atleta` edita sus datos.
export default function FormularioAtleta({ atleta = null, grupos, alCerrar, alGuardar }) {
  const editando = atleta !== null;
  const [campos, setCampos] = useState({
    nombre: atleta?.nombre ?? "",
    anio: atleta ? String(atleta.anio) : "",
    genero: atleta?.genero ?? "",
    grupo: atleta?.grupo ?? grupos[0]?.id ?? "",
    licencia: atleta?.licencia ?? "Pendiente",
    certificado: atleta && formatoCertificado.test(atleta.certificado) ? atleta.certificado : "",
    tutor: atleta?.tutor ?? "",
  });
  const [clave, setClave] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const anio = Number(campos.anio);
  const anioValido = anio >= 1930 && anio <= 2022;
  const menor = anioValido && esMenor(anio);

  const cambiar = (e) => setCampos((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const guardar = async (e) => {
    e.preventDefault();
    if (!anioValido) {
      setError("El año de nacimiento no es válido.");
      return;
    }
    if (campos.certificado && !formatoCertificado.test(campos.certificado)) {
      setError("La validez del certificado va como MM/AAAA, por ejemplo 06/2027.");
      return;
    }
    setError(null);
    setGuardando(true);
    const datos = {
      nombre: campos.nombre.trim(),
      anio,
      genero: campos.genero,
      grupo: campos.grupo,
      certificado: campos.certificado || null,
      tutor: menor ? campos.tutor.trim() : null,
    };
    try {
      const resultado = editando
        ? await repo.actualizarAtleta(atleta.id, { ...datos, licencia: campos.licencia })
        : await repo.darAltaAtleta({ ...datos, clave: clave?.clave ?? null });
      alGuardar(resultado, clave);
    } catch {
      setError(editando ? "No se pudieron guardar los cambios. Inténtalo de nuevo." : "No se pudo dar de alta al atleta. Inténtalo de nuevo.");
      setGuardando(false);
    }
  };

  return (
    <Dialogo
      titulo={editando ? "Editar datos del atleta" : "Alta de atleta"}
      subtitulo={editando ? atleta.nombre : "La licencia federativa queda pendiente hasta tramitarla."}
      alCerrar={alCerrar}
    >
      <form className="formulario" onSubmit={guardar}>
        <label className="campo">
          Nombre y apellidos
          <input name="nombre" value={campos.nombre} onChange={cambiar} required autoFocus />
        </label>

        <div className="campos-fila">
          <label className="campo">
            Año de nacimiento
            <input name="anio" type="number" inputMode="numeric" min="1930" max="2022" value={campos.anio} onChange={cambiar} required />
            {anioValido && <span className="campo__ayuda">Categoría {categoria(anio)}</span>}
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
          Grupo
          <select name="grupo" value={campos.grupo} onChange={cambiar}>
            {grupos.map((g) => (
              <option key={g.id} value={g.id}>{g.nombre} · {g.descripcion}</option>
            ))}
          </select>
        </label>

        <div className={editando ? "campos-fila" : undefined}>
          <label className="campo">
            Certificado médico válido hasta <span className="campo__ayuda">Opcional · MM/AAAA</span>
            <input name="certificado" value={campos.certificado} onChange={cambiar} placeholder="06/2027" />
          </label>
          {editando && (
            <label className="campo">
              Licencia federativa
              <select name="licencia" value={campos.licencia} onChange={cambiar}>
                {licencias.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </label>
          )}
        </div>

        {menor && (
          <label className="campo">
            Tutor legal que da el consentimiento
            <input name="tutor" value={campos.tutor} onChange={cambiar} required />
            <span className="campo__ayuda">Es menor de edad: sin el tutor no se pueden tratar sus datos.</span>
          </label>
        )}

        {!editando && <ClaveVinculacion tipo="atleta" clave={clave} alGenerar={setClave} />}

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
