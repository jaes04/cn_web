import { useState } from "react";
import { Download, AlertTriangle, ClipboardX } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import { fechaIso, deIso, porcentaje, nombreGrupo } from "../dominio.js";
import { guardarArchivo, enNombreDeArchivo } from "../descargas.js";
import { Cargando, Fallo } from "../componentes/Estado.jsx";
import Cuerda from "../componentes/Cuerda.jsx";
import Desplegable from "../componentes/Desplegable.jsx";
import Etiqueta from "../componentes/Etiqueta.jsx";

const fechaCorta = (iso) => deIso(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
// Por debajo de esto la fila se marca.
const ASISTENCIA_BAJA = 0.7;

// De principio de temporada a hoy, o la temporada entera si ya terminó.
const rangoInicial = (temporada) => {
  const hoy = fechaIso(new Date());
  if (!temporada) return { desde: `${hoy.slice(0, 7)}-01`, hasta: hoy };
  return { desde: temporada.inicio, hasta: hoy < temporada.fin ? hoy : temporada.fin };
};

export default function Informes({ temporada }) {
  const { datos: grupos, error: errorGrupos } = usarDatos(() => repo.listarGrupos());
  const { datos: pendientes } = usarDatos(() => repo.pendientesDeRegistrar().catch(() => null));
  const [elegido, setElegido] = useState(null);
  const [rango, setRango] = useState(() => rangoInicial(temporada));

  const cabecera = (
    <div className="cabecera">
      <div>
        <h1 className="titulo">Informes de asistencia</h1>
        <p className="subtitulo">Quién viene, quién falta y qué sesiones quedan sin registrar</p>
      </div>
    </div>
  );

  if (errorGrupos) return <>{cabecera}<Fallo error={errorGrupos} /></>;
  if (!grupos) return <>{cabecera}<Cargando que="los grupos" /></>;
  if (grupos.length === 0) return <>{cabecera}<p className="vacio">Esta temporada no tiene grupos de los que sacar informes.</p></>;

  const grupo = elegido ?? grupos[0].id;
  const rangoValido = rango.desde && rango.hasta && rango.desde <= rango.hasta;

  return (
    <>
      {cabecera}

      {pendientes?.total > 0 && (
        <div className="pendientes" role="status">
          <p className="pendientes__titulo">
            <ClipboardX size={16} strokeWidth={2.2} />
            {pendientes.total === 1 ? "1 sesión de los últimos 30 días" : `${pendientes.total} sesiones de los últimos 30 días`} sin la lista completa
          </p>
          <ul>
            {pendientes.sesiones.slice(0, 5).map((s) => (
              <li key={s.id}>
                {fechaCorta(s.fecha)} · {s.grupo} · {s.sinMarcar == null ? "nadie pasó lista" : `${s.sinMarcar} sin marcar`}
              </li>
            ))}
          </ul>
          {pendientes.sesiones.length > 5 && <p className="apagado">Y {pendientes.sesiones.length - 5} más.</p>}
        </div>
      )}

      <div className="barra-filtros">
        <Desplegable
          etiqueta="Grupo del informe"
          valor={grupo}
          alCambiar={setElegido}
          opciones={grupos.map((g) => ({ valor: g.id, texto: g.nombre }))}
        />
        <label className="rango">
          Desde
          <input type="date" value={rango.desde} onChange={(e) => setRango({ ...rango, desde: e.target.value })} />
        </label>
        <label className="rango">
          Hasta
          <input type="date" value={rango.hasta} onChange={(e) => setRango({ ...rango, hasta: e.target.value })} />
        </label>
      </div>

      <Cuerda />

      {rangoValido ? (
        <Informe key={`${grupo}-${rango.desde}-${rango.hasta}`} grupo={grupo} nombre={nombreGrupo(grupos, grupo)} {...rango} />
      ) : (
        <p className="fallo">La fecha de inicio tiene que ser anterior a la de fin.</p>
      )}
    </>
  );
}

function Informe({ grupo, nombre, desde, hasta }) {
  const { datos: informe, error, cargando } = usarDatos(() => repo.informeGrupo(grupo, desde, hasta));
  const [descargando, setDescargando] = useState(false);
  const [errorDescarga, setErrorDescarga] = useState(null);

  const descargar = async () => {
    setDescargando(true);
    setErrorDescarga(null);
    try {
      const { contenido, tipo } = await repo.exportarAsistencia(grupo, desde, hasta);
      guardarArchivo(contenido, `asistencia-${enNombreDeArchivo(nombre)}-${desde}-${hasta}.csv`, tipo);
    } catch (e) {
      setErrorDescarga(e.message);
    } finally {
      setDescargando(false);
    }
  };

  if (cargando) return <Cargando que="el informe" />;
  if (error) return <Fallo error={error} />;

  return (
    <>
      <div className="resumen">
        <div>
          <span className="cifra">{informe.sesiones}</span>
          <span className="cifra__pie">sesiones celebradas</span>
        </div>
        <div>
          <span className="cifra">{porcentaje(informe.tasa)}</span>
          <span className="cifra__pie">asistencia del grupo</span>
        </div>
        <div>
          <span className="cifra">{informe.rachas.length}</span>
          <span className="cifra__pie">con 3 o más faltas seguidas</span>
        </div>
        <button className="boton boton--fantasma resumen__boton" onClick={descargar} disabled={descargando}>
          <Download size={16} strokeWidth={2.2} /> {descargando ? "Preparando…" : "Descargar para Excel"}
        </button>
      </div>
      {errorDescarga && <p className="acceso__error" role="alert">No se pudo descargar: {errorDescarga}.</p>}

      {informe.rachas.length > 0 && (
        <section className="bloque-informe">
          <h2 className="seccion">Faltas seguidas</h2>
          <ul className="avisos">
            {informe.rachas.map((r) => (
              <li key={r.id} className="aviso">
                <AlertTriangle size={16} strokeWidth={2.2} className="aviso__icono" />
                <span>
                  <strong>{r.nombre}</strong> lleva {r.ausencias} sesiones sin venir
                  {r.ultima ? `; vino por última vez el ${fechaCorta(r.ultima)}` : "; no ha venido en todo el periodo"}.
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="tabla-ancha">
        <table className="tabla tabla--informe">
          <thead>
            <tr>
              <th>Atleta</th>
              <th>Sesiones</th>
              <th>Presente</th>
              <th>Tarde</th>
              <th>Ausente</th>
              <th>Justificada</th>
              <th>Sin marcar</th>
              <th>Asistencia</th>
            </tr>
          </thead>
          <tbody>
            {informe.atletas.length === 0 && (
              <tr><td className="vacio" colSpan={8}>Nadie estuvo en el grupo en esas fechas.</td></tr>
            )}
            {informe.atletas.map((a) => (
              <tr key={a.id}>
                <td className="td--nombre">{a.nombre}</td>
                <td className="td--num">{a.sesiones}</td>
                <td className="td--num">{a.presente}</td>
                <td className="td--num">{a.tarde}</td>
                <td className="td--num">{a.ausente}</td>
                <td className="td--num">{a.justificada}</td>
                <td className="td--num">{a.sinMarcar || <span className="apagado">0</span>}</td>
                <td className="td--num">
                  {a.tasa != null && a.tasa < ASISTENCIA_BAJA ? <Etiqueta tono="aviso">{porcentaje(a.tasa)}</Etiqueta> : porcentaje(a.tasa)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="nota">«Tarde» cuenta como asistencia; «Sin marcar», como falta.</p>

      {informe.sinLista.length > 0 && (
        <p className="nota">
          A {informe.sinLista.length === 1 ? "una sesión" : `${informe.sinLista.length} sesiones`} no se les pasó lista ({informe.sinLista.map(fechaCorta).join(", ")}). No cuentan como falta de nadie.
        </p>
      )}
    </>
  );
}
