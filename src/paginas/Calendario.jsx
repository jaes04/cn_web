import { useState, useCallback } from "react";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import { semanasDelMes, cierreDe, motivosCancelacion, modalidades, diasSemana, nombresDia, fechaIso, deIso, nombreGrupo } from "../dominio.js";
import { Cargando, Fallo } from "../componentes/Estado.jsx";
import Cuerda from "../componentes/Cuerda.jsx";
import Desplegable from "../componentes/Desplegable.jsx";
import Dialogo from "../componentes/Dialogo.jsx";
import Etiqueta from "../componentes/Etiqueta.jsx";
import Notificacion from "../componentes/Notificacion.jsx";

const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const nombreMes = (mes) => mayuscula(deIso(`${mes}-01`).toLocaleDateString("es-ES", { month: "long", year: "numeric" }));
const fechaLarga = (iso) => mayuscula(deIso(iso).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }));
const fechaCorta = (iso) => deIso(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
const moverMes = (mes, n) => {
  const d = deIso(`${mes}-01`);
  d.setMonth(d.getMonth() + n);
  return fechaIso(d).slice(0, 7);
};

// El mes de hoy si cae en la temporada; si no, el primero de la temporada.
const mesInicial = (temporada) => {
  const hoy = fechaIso(new Date());
  if (!temporada || (temporada.inicio <= hoy && hoy <= temporada.fin)) return hoy.slice(0, 7);
  return temporada.inicio.slice(0, 7);
};

const estados = { prevista: "Prevista", celebrada: "Celebrada", cancelada: "Cancelada" };

export default function Calendario({ usuario, temporada }) {
  const [mes, setMes] = useState(() => mesInicial(temporada));
  const [grupo, setGrupo] = useState("todos");
  const [version, setVersion] = useState(0);
  // { sesion } | "cierre" | null
  const [ventana, setVentana] = useState(null);
  const [aviso, setAviso] = useState(null);
  const cerrarAviso = useCallback(() => setAviso(null), []);

  const semanas = semanasDelMes(mes);
  const desde = semanas[0][0];
  const hasta = semanas.at(-1)[6];

  const { datos, error, cargando } = usarDatos(
    () => Promise.all([repo.listarCalendario(desde, hasta), repo.listarGrupos()]).then(([calendario, grupos]) => ({ ...calendario, grupos })),
    [mes, version]
  );

  const recargar = (contenido) => {
    setVentana(null);
    setVersion((v) => v + 1);
    if (contenido) setAviso(contenido);
  };

  const cabecera = (
    <div className="cabecera">
      <div>
        <h1 className="titulo">Calendario</h1>
        <p className="subtitulo">Sesiones de cada grupo, festivos y cierres{temporada ? ` · temporada ${temporada.nombre}` : ""}</p>
      </div>
      {usuario.admin && (
        <button className="boton boton--agua" onClick={() => setVentana("cierre")}>
          <Plus size={16} strokeWidth={2.2} /> Nuevo cierre
        </button>
      )}
    </div>
  );

  if (cargando) return <>{cabecera}<Cargando que="el calendario" /></>;
  if (error) return <>{cabecera}<Fallo error={error} /></>;

  const { sesiones, cierres, grupos } = datos;
  const visibles = sesiones.filter((s) => grupo === "todos" || s.grupo === grupo);
  const hoy = fechaIso(new Date());
  const cierresDelMes = cierres.filter((c) => c.inicio.slice(0, 7) <= mes && mes <= c.fin.slice(0, 7));
  const canceladas = visibles.filter((s) => s.estado === "cancelada" && s.fecha.startsWith(mes)).length;

  return (
    <>
      {cabecera}

      <div className="barra-filtros">
        <div className="mes-nav">
          <button className="boton boton--fantasma boton--icono" onClick={() => setMes(moverMes(mes, -1))} aria-label="Mes anterior">
            <ChevronLeft size={16} strokeWidth={2.4} />
          </button>
          <span className="mes-nav__nombre">{nombreMes(mes)}</span>
          <button className="boton boton--fantasma boton--icono" onClick={() => setMes(moverMes(mes, 1))} aria-label="Mes siguiente">
            <ChevronRight size={16} strokeWidth={2.4} />
          </button>
        </div>
        {mes !== hoy.slice(0, 7) && (
          <button className="enlace" onClick={() => setMes(hoy.slice(0, 7))}>Volver a hoy</button>
        )}
        <Desplegable
          etiqueta="Filtrar por grupo"
          valor={grupo}
          alCambiar={setGrupo}
          opciones={[{ valor: "todos", texto: "Todos los grupos" }, ...grupos.map((g) => ({ valor: g.id, texto: g.nombre }))]}
        />
        {canceladas > 0 && <span className="apagado">{canceladas} sesiones canceladas este mes</span>}
      </div>

      <Cuerda />

      <div className="mes">
        {diasSemana.map((d) => (
          <span key={d} className="mes__cabecera">{nombresDia[d].slice(0, 3)}</span>
        ))}
        {semanas.flat().map((fecha) => {
          const cierre = cierreDe(cierres, fecha);
          const delDia = visibles.filter((s) => s.fecha === fecha);
          const clases = ["dia", fecha.slice(0, 7) !== mes && "dia--fuera", fecha === hoy && "dia--hoy", cierre && "dia--cierre"];
          return (
            <div key={fecha} className={clases.filter(Boolean).join(" ")}>
              <span className="dia__numero">
                <span className="dia__semana">{nombresDia[diasSemana[(deIso(fecha).getDay() + 6) % 7]]} </span>
                {deIso(fecha).getDate()}
              </span>
              {cierre && <span className="dia__cierre">{motivosCancelacion[cierre.motivo]}</span>}
              {delDia.map((s) => (
                <button
                  key={s.id}
                  className={`sesion sesion--${s.estado}`}
                  onClick={() => setVentana({ sesion: s })}
                  title={`${nombreGrupo(grupos, s.grupo)} · ${s.inicio}–${s.fin} · ${estados[s.estado]}`}
                >
                  <span className="sesion__hora">{s.inicio}</span> {nombreGrupo(grupos, s.grupo)}
                  {s.modalidad === "seco" && " · seco"}
                </button>
              ))}
            </div>
          );
        })}
      </div>

      <section className="cierres">
        <h2 className="seccion">Festivos y cierres de {nombreMes(mes).toLowerCase()}</h2>
        {cierresDelMes.length === 0 ? (
          <p className="apagado">Ninguno este mes.</p>
        ) : (
          <ul className="avisos">
            {cierresDelMes.map((c) => (
              <Cierre key={c.id} cierre={c} admin={usuario.admin} alBorrar={() => recargar({ titulo: "Cierre borrado", detalle: "Sus sesiones siguen canceladas: reactívalas una a una si hace falta." })} />
            ))}
          </ul>
        )}
      </section>

      {ventana?.sesion && (
        <VentanaSesion sesion={ventana.sesion} grupo={nombreGrupo(grupos, ventana.sesion.grupo)} alCerrar={() => setVentana(null)} alCambiar={recargar} />
      )}
      {ventana === "cierre" && <NuevoCierre alCerrar={() => setVentana(null)} alGuardar={recargar} />}
      {aviso && <Notificacion titulo={aviso.titulo} detalle={aviso.detalle} alCerrar={cerrarAviso} />}
    </>
  );
}

function Cierre({ cierre, admin, alBorrar }) {
  const [confirmar, setConfirmar] = useState(false);
  const [error, setError] = useState(null);
  const dias = cierre.inicio === cierre.fin ? fechaLarga(cierre.inicio) : `Del ${fechaCorta(cierre.inicio)} al ${fechaCorta(cierre.fin)}`;

  const borrar = async () => {
    try {
      await repo.borrarCierre(cierre.id);
      alBorrar();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <li className="aviso">
      <Etiqueta tono="neutro">{motivosCancelacion[cierre.motivo]}</Etiqueta>
      <span>
        {dias}
        {cierre.modalidad && ` · solo ${modalidades[cierre.modalidad].toLowerCase()}`}
        {error && <span className="acceso__error"> {error}.</span>}
      </span>
      {admin && (
        confirmar ? (
          <button className="enlace enlace--peligro" onClick={borrar}>Confirmar</button>
        ) : (
          <button className="enlace" onClick={() => setConfirmar(true)} aria-label="Borrar el cierre">
            <Trash2 size={14} strokeWidth={2.2} />
          </button>
        )
      )}
    </li>
  );
}

function VentanaSesion({ sesion, grupo, alCerrar, alCambiar }) {
  const [motivo, setMotivo] = useState("HOLIDAY");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const hacer = async (accion, titulo) => {
    setEnviando(true);
    setError(null);
    try {
      await accion();
      alCambiar({ titulo, detalle: `${grupo}, ${fechaLarga(sesion.fecha).toLowerCase()} a las ${sesion.inicio}.` });
    } catch (e) {
      setError(e.message);
      setEnviando(false);
    }
  };

  return (
    <Dialogo titulo={`${grupo} · ${sesion.inicio}–${sesion.fin}`} subtitulo={fechaLarga(sesion.fecha)} alCerrar={alCerrar}>
      <dl className="ficha__datos">
        <div><dt>Estado</dt><dd>{estados[sesion.estado]}{sesion.motivo && ` · ${motivosCancelacion[sesion.motivo]}`}</dd></div>
        <div><dt>Dónde</dt><dd>{modalidades[sesion.modalidad]}{sesion.suelta && " · sesión suelta, fuera del horario"}</dd></div>
      </dl>

      {sesion.estado === "cancelada" ? (
        <div className="dialogo__acciones bloque-dialogo">
          <button className="boton boton--agua" disabled={enviando} onClick={() => hacer(() => repo.reactivarSesion(sesion.id), "Sesión reactivada")}>
            Reactivar la sesión
          </button>
        </div>
      ) : (
        <div className="formulario bloque-dialogo">
          <label className="campo">
            Motivo de la cancelación
            <select value={motivo} onChange={(e) => setMotivo(e.target.value)}>
              {Object.entries(motivosCancelacion).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </select>
            <span className="campo__ayuda">La sesión no se borra: queda cancelada y se puede reactivar.</span>
          </label>
          <div className="dialogo__acciones">
            <button className="boton boton--agua boton--rojo" disabled={enviando} onClick={() => hacer(() => repo.cancelarSesion(sesion.id, motivo), "Sesión cancelada")}>
              Cancelar la sesión
            </button>
          </div>
        </div>
      )}
      {error && <p className="acceso__error" role="alert">{error}.</p>}
    </Dialogo>
  );
}

function NuevoCierre({ alCerrar, alGuardar }) {
  const hoy = fechaIso(new Date());
  const [datos, setDatos] = useState({ inicio: hoy, fin: hoy, motivo: "HOLIDAY", modalidad: "" });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));

  const enviar = async (e) => {
    e.preventDefault();
    if (datos.fin < datos.inicio) {
      setError("La fecha de fin no puede ser anterior a la de inicio");
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      const { canceladas } = await repo.crearCierre(datos);
      alGuardar({
        titulo: "Cierre guardado",
        detalle: canceladas === 1 ? "Se ha cancelado 1 sesión." : `Se han cancelado ${canceladas} sesiones.`,
      });
    } catch (e) {
      setError(e.message);
      setEnviando(false);
    }
  };

  return (
    <Dialogo titulo="Nuevo cierre" subtitulo="Un festivo o un cierre de la piscina." alCerrar={alCerrar}>
      <form className="formulario" onSubmit={enviar}>
        <div className="campos-fila">
          <label className="campo">
            Desde
            <input type="date" value={datos.inicio} onChange={cambiar("inicio")} required />
          </label>
          <label className="campo">
            Hasta, incluido
            <input type="date" value={datos.fin} onChange={cambiar("fin")} required />
          </label>
        </div>
        <div className="campos-fila">
          <label className="campo">
            Motivo
            <select value={datos.motivo} onChange={cambiar("motivo")}>
              {Object.entries(motivosCancelacion).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
            </select>
          </label>
          <label className="campo">
            Afecta a
            <select value={datos.modalidad} onChange={cambiar("modalidad")}>
              <option value="">Agua y seco</option>
              <option value="agua">Solo agua</option>
              <option value="seco">Solo seco</option>
            </select>
          </label>
        </div>
        <p className="aviso-texto">
          Cancela todas las sesiones de esos días a partir de hoy. Revisa bien las fechas: si después borras el cierre, las sesiones no se reactivan solas.
        </p>
        {error && <p className="acceso__error" role="alert">{error}.</p>}
        <div className="dialogo__acciones">
          <button type="button" className="boton boton--fantasma" onClick={alCerrar}>Cancelar</button>
          <button type="submit" className="boton boton--agua" disabled={enviando}>{enviando ? "Guardando…" : "Guardar cierre"}</button>
        </div>
      </form>
    </Dialogo>
  );
}
