import { useNavigate } from "react-router-dom";
import { Clock, ClipboardCheck, AlertTriangle, ShieldCheck } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import { nombreGrupo, certificadoPronto } from "../dominio.js";
import { Cargando, Fallo } from "../componentes/Estado.jsx";
import Cuerda from "../componentes/Cuerda.jsx";

export default function Panel({ asistencia }) {
  const navegar = useNavigate();
  const { datos, error, cargando } = usarDatos(() =>
    Promise.all([repo.obtenerSesionActual(), repo.listarGrupos(), repo.listarAtletas()]).then(
      ([sesion, grupos, atletas]) => ({ sesion, grupos, atletas })
    )
  );

  if (cargando) return <Cargando que="la sesión de hoy" />;
  if (error) return <Fallo error={error} />;

  const { sesion, grupos, atletas } = datos;
  const grupo = grupos.find((g) => g.id === sesion.grupo);
  const convocados = sesion.atletas ?? [];
  const marcas = asistencia.sesion === sesion.id ? asistencia.marcas : sesion.marcas ?? {};
  const marcados = convocados.filter((a) => marcas[a.id]).length;
  const ausentes = convocados.filter((a) => marcas[a.id] === "ausente").length;

  const aviso = (a, texto) => ({ atleta: a.id, nombre: a.nombre, texto });
  const avisos = [
    ...atletas.filter((a) => certificadoPronto(a.certificado)).map((a) => aviso(a, `Certificado médico de ${a.nombre} válido hasta ${a.certificado}`)),
    ...atletas.filter((a) => a.avisoCertificado).map((a) => aviso(a, a.avisoCertificado)),
    ...atletas.filter((a) => a.licencia === "Pendiente").map((a) => aviso(a, `Licencia federativa de ${a.nombre} sin tramitar`)),
  ];

  return (
    <>
      {grupo ? (
      <div className="ahora">
        <div>
          <p className="ahora__cuando">
            <Clock size={15} strokeWidth={2.4} /> {sesion.dia} · {sesion.hora}
          </p>
          <h1 className="ahora__titulo">{sesion.enCurso ? `${grupo.nombre} está en el agua` : `${grupo.nombre}, sesión de hoy`}</h1>
          <p className="ahora__lugar">
            {[sesion.piscina, grupo.descripcion, grupo.tecnico].filter(Boolean).join(" · ")}
          </p>
          <button className="boton boton--claro" onClick={() => navegar("/asistencia")}>
            <ClipboardCheck size={17} strokeWidth={2.2} />
            {marcados === 0 ? "Pasar lista" : `Seguir pasando lista (${marcados}/${convocados.length})`}
          </button>
        </div>
        <div className="ahora__conteo">
          <div>
            <span className="cifra">{convocados.length}</span>
            <span className="cifra__pie">convocados</span>
          </div>
          <div>
            <span className="cifra">{ausentes}</span>
            <span className="cifra__pie">ausencias hoy</span>
          </div>
        </div>
      </div>
      ) : (
        <div className="cabecera">
          <h1 className="titulo">Hoy no hay sesiones</h1>
        </div>
      )}

      <Cuerda />

      <div className="doble">
        <section>
          <h2 className="seccion">Requiere una gestión</h2>
          <ul className="avisos">
            {avisos.map((a) => (
              <li key={a.texto} className="aviso">
                <AlertTriangle size={16} strokeWidth={2.2} className="aviso__icono" />
                <span>{a.texto}</span>
                <button className="enlace" aria-label={`Ver la ficha de ${a.nombre}`} onClick={() => navegar("/atletas", { state: { atleta: a.atleta } })}>
                  Ver ficha
                </button>
              </li>
            ))}
          </ul>
          {avisos.length === 0 && <p className="pista">Todo al día.</p>}
          <p className="nota">
            <ShieldCheck size={14} strokeWidth={2.2} /> Del certificado médico solo se guarda la fecha de validez, nunca
            el contenido clínico.
          </p>
        </section>

        <section>
          <h2 className="seccion">Siguientes sesiones</h2>
          <ul className="proximas">
            {sesion.proximas.map((p, i) => (
              <li key={i}>
                <span className="proximas__hora">{p.hora}</span>
                <span className="proximas__grupo">{nombreGrupo(grupos, p.grupo)}</span>
                <span className="proximas__dia">{p.dia}</span>
                <span className="proximas__nota">{p.nota}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
