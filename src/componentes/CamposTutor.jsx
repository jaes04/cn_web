export const parentescos = ["Madre", "Padre", "Tutor legal", "Otro"];
export const tutorVacio = { nombre: "", apellidos: "", documento: "", correo: "", telefono: "" };
// Formato que admite la API para DNI, NIE y pasaporte.
export const PATRON_DOCUMENTO = "\\s*[A-Za-z0-9]{5,20}\\s*";

export const limpiar = (campos) =>
  Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]));

// Datos del tutor: los mismos en el alta de un menor de 14 años y en la de un tutor.
export default function CamposTutor({ tutor, parentesco, alCambiarTutor, alCambiarParentesco }) {
  const cambiar = (e) => alCambiarTutor({ ...tutor, [e.target.name]: e.target.value });

  return (
    <>
      <div className="campos-fila">
        <label className="campo">
          Nombre del tutor
          <input name="nombre" value={tutor.nombre} onChange={cambiar} required />
        </label>
        <label className="campo">
          Apellidos del tutor
          <input name="apellidos" value={tutor.apellidos} onChange={cambiar} required />
        </label>
      </div>
      <div className="campos-fila">
        <label className="campo">
          Parentesco
          <select value={parentesco} onChange={(e) => alCambiarParentesco(e.target.value)}>
            {parentescos.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>
        <label className="campo">
          DNI, NIE o pasaporte
          <input name="documento" value={tutor.documento} onChange={cambiar} pattern={PATRON_DOCUMENTO} title="Entre 5 y 20 letras o números" required />
        </label>
      </div>
      <div className="campos-fila">
        <label className="campo">
          Correo electrónico
          <input name="correo" type="email" value={tutor.correo} onChange={cambiar} required />
        </label>
        <label className="campo">
          Teléfono (opcional)
          <input name="telefono" type="tel" value={tutor.telefono} onChange={cambiar} />
        </label>
      </div>
    </>
  );
}
