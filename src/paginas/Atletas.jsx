import { useState, useMemo, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { Search, ChevronLeft, ShieldCheck, UserPlus, Pencil, Download } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import { categoria, categorias, generos, esMenor, necesitaConsentimiento, certificadoPronto, nombreGrupo, esCuerpoTecnico } from "../dominio.js";
import { Cargando, Fallo } from "../componentes/Estado.jsx";
import Desplegable from "../componentes/Desplegable.jsx";
import Etiqueta from "../componentes/Etiqueta.jsx";
import Cuerda from "../componentes/Cuerda.jsx";
import FormularioAtleta from "../componentes/FormularioAtleta.jsx";
import AltaTutor from "../componentes/AltaTutor.jsx";
import ClaveVinculacion from "../componentes/ClaveVinculacion.jsx";
import DocumentosAtleta from "../componentes/DocumentosAtleta.jsx";
import Notificacion from "../componentes/Notificacion.jsx";
import Moviles from "../componentes/Moviles.jsx";
import { guardarArchivo, enNombreDeArchivo } from "../descargas.js";

const filtrosIniciales = { grupo: "todos", categoria: "todas", anio: "todos", genero: "todos" };

export default function Atletas({ usuario }) {
  const [busqueda, setBusqueda] = useState("");
  const [filtros, setFiltros] = useState(filtrosIniciales);
  // Al llegar desde un aviso del panel se abre la ficha de ese atleta.
  const [seleccion, setSeleccion] = useState(useLocation().state?.atleta ?? null);
  // "atleta" | "tutor" | "editar" | null
  const [ventana, setVentana] = useState(null);
  // Última clave generada desde cada ficha, por atleta y tipo.
  const [claves, setClaves] = useState({});
  const [aviso, setAviso] = useState(null);
  // Sube tras cada alta para volver a pedir la lista.
  const [version, setVersion] = useState(0);

  const { datos, error, cargando } = usarDatos(
    () => Promise.all([repo.listarAtletas(), repo.listarGrupos()]).then(([atletas, grupos]) => ({ atletas, grupos })),
    [version]
  );

  const cerrarAviso = useCallback(() => setAviso(null), []);
  const tecnico = esCuerpoTecnico(usuario);

  const lista = useMemo(() => {
    if (!datos) return [];
    return datos.atletas.filter(
      (a) =>
        a.nombre.toLowerCase().includes(busqueda.toLowerCase()) &&
        (filtros.grupo === "todos" || a.grupo === filtros.grupo) &&
        (filtros.categoria === "todas" || categoria(a.anio) === filtros.categoria) &&
        (filtros.anio === "todos" || a.anio === Number(filtros.anio)) &&
        (filtros.genero === "todos" || a.genero === filtros.genero)
    );
  }, [datos, busqueda, filtros]);

  const cambiarFiltro = (clave) => (valor) => setFiltros((prev) => ({ ...prev, [clave]: valor }));
  const hayFiltros = busqueda !== "" || Object.keys(filtrosIniciales).some((k) => filtros[k] !== filtrosIniciales[k]);
  const quitarFiltros = () => {
    setBusqueda("");
    setFiltros(filtrosIniciales);
  };

  if (cargando) return <Cargando que="los atletas" />;
  if (error) return <Fallo error={error} />;

  const { atletas, grupos } = datos;
  const atleta = atletas.find((a) => a.id === seleccion);
  // Solo se ofrecen categorías y años que tengan algún atleta.
  const categoriasConAtletas = categorias.filter((c) => atletas.some((a) => categoria(a.anio) === c));
  const anios = [...new Set(atletas.map((a) => a.anio))].sort((a, b) => b - a);

  const trasGuardar = (contenido) => {
    setVentana(null);
    setVersion((v) => v + 1);
    setAviso(contenido);
  };

  const edicionGuardada = (actualizado) =>
    trasGuardar({ titulo: `Datos de ${actualizado.nombre} guardados`, detalle: actualizado.aviso });

  // Se abre su ficha: ahí están la clave y los papeles que faltan.
  const altaAtletaGuardada = (nuevo) => {
    setSeleccion(nuevo.id);
    trasGuardar({ titulo: `Alta completada: ${nuevo.nombre}`, detalle: nuevo.aviso });
  };

  // Para atender una solicitud de acceso o portabilidad: todos sus datos en un archivo.
  const exportar = async (ficha) => {
    try {
      const { contenido, tipo } = await repo.exportarAtleta(ficha.id);
      guardarArchivo(contenido, `atleta-${enNombreDeArchivo(ficha.nombre)}.json`, tipo);
      setAviso({ titulo: `Datos de ${ficha.nombre} descargados`, detalle: "Contienen datos personales: guárdalos solo mientras atiendes la solicitud." });
    } catch (e) {
      setAviso({ titulo: "No se pudieron exportar los datos", detalle: e.message });
    }
  };

  const altaTutorGuardada = (tutor, menor) =>
    trasGuardar({ titulo: `${tutor.nombre} es tutor de ${menor.nombre}`, detalle: null });

  return (
    <>
      <div className="cabecera">
        <div>
          <h1 className="titulo">Atletas</h1>
          <p className="subtitulo">{lista.length} de {atletas.length} inscritos en la temporada</p>
        </div>
        <div className="filtros">
          <div className="buscador">
            <Search size={16} strokeWidth={2.2} />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre"
              aria-label="Buscar atleta por nombre"
            />
          </div>
          {tecnico && (
            <>
              <button className="boton boton--agua" onClick={() => setVentana("atleta")}>
                <UserPlus size={16} strokeWidth={2.2} /> Alta de atleta
              </button>
              <button className="boton boton--fantasma" onClick={() => setVentana("tutor")}>
                <UserPlus size={16} strokeWidth={2.2} /> Alta de tutor
              </button>
            </>
          )}
        </div>
      </div>

      <div className="barra-filtros">
        <Desplegable
          etiqueta="Filtrar por grupo"
          valor={filtros.grupo}
          alCambiar={cambiarFiltro("grupo")}
          opciones={[{ valor: "todos", texto: "Todos los grupos" }, ...grupos.map((g) => ({ valor: g.id, texto: g.nombre }))]}
        />
        <Desplegable
          etiqueta="Filtrar por categoría"
          valor={filtros.categoria}
          alCambiar={cambiarFiltro("categoria")}
          opciones={[{ valor: "todas", texto: "Todas las categorías" }, ...categoriasConAtletas.map((c) => ({ valor: c, texto: c }))]}
        />
        <Desplegable
          etiqueta="Filtrar por año de nacimiento"
          valor={filtros.anio}
          alCambiar={cambiarFiltro("anio")}
          opciones={[{ valor: "todos", texto: "Todos los años" }, ...anios.map((n) => ({ valor: String(n), texto: String(n) }))]}
        />
        <Desplegable
          etiqueta="Filtrar por género"
          valor={filtros.genero}
          alCambiar={cambiarFiltro("genero")}
          opciones={[{ valor: "todos", texto: "Todos los géneros" }, ...generos.map((g) => ({ valor: g, texto: g }))]}
        />
        {hayFiltros && (
          <button className="enlace" onClick={quitarFiltros}>Quitar filtros</button>
        )}
      </div>

      <Cuerda />

      <div className={atleta ? "listado listado--conficha" : "listado"}>
        <table className="tabla">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Nac.</th>
              <th>Categoría</th>
              <th>Grupo</th>
              <th>Cert. médico</th>
            </tr>
          </thead>
          <tbody>
            {lista.length === 0 && (
              <tr>
                <td className="vacio" colSpan={5}>
                  Ningún atleta coincide con la búsqueda y los filtros. Prueba a quitar alguno.
                </td>
              </tr>
            )}
            {lista.map((a) => (
              <tr
                key={a.id}
                onClick={() => setSeleccion(a.id)}
                onKeyDown={(e) => e.key === "Enter" && setSeleccion(a.id)}
                className={a.id === seleccion ? "fila--activa" : ""}
                tabIndex={0}
              >
                <td className="td--nombre">{a.nombre}</td>
                <td className="td--num">{a.anio}</td>
                <td>{categoria(a.anio)}</td>
                <td>{nombreGrupo(grupos, a.grupo)}</td>
                <td className="td--num">
                  {certificadoPronto(a.certificado) || a.avisoCertificado ? <Etiqueta tono="aviso">{a.certificado}</Etiqueta> : <span className="apagado">{a.certificado}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {atleta && (
          <aside className="ficha">
            <button className="ficha__cerrar" onClick={() => setSeleccion(null)}>
              <ChevronLeft size={16} strokeWidth={2.4} /> Volver al listado
            </button>
            <h2 className="ficha__nombre">{atleta.nombre}</h2>
            <p className="ficha__sub">
              {[categoria(atleta.anio), nombreGrupo(grupos, atleta.grupo)].filter(Boolean).join(" · ")}
            </p>

            {tecnico && (
              <div className="ficha__acciones">
                <button className="boton boton--fantasma" onClick={() => setVentana("editar")}>
                  <Pencil size={15} strokeWidth={2.2} /> Editar datos
                </button>
                <button className="boton boton--fantasma" onClick={() => exportar(atleta)}>
                  <Download size={15} strokeWidth={2.2} /> Exportar datos
                </button>
              </div>
            )}

            <dl className="ficha__datos">
              <div><dt>Fecha de nacimiento</dt><dd>{new Date(`${atleta.nacimiento}T12:00`).toLocaleDateString("es-ES")}</dd></div>
              <div><dt>Género</dt><dd>{atleta.genero}</dd></div>
              <div><dt>Licencia federativa</dt><dd>{atleta.licencia}</dd></div>
              <div><dt>{/\d/.test(atleta.certificado) ? "Certificado médico válido hasta" : "Certificado médico"}</dt><dd>{atleta.certificado}</dd></div>
              {esMenor(atleta.nacimiento) && (
                <div><dt>Tutor legal</dt><dd>{atleta.tutor ?? "Sin registrar"}</dd></div>
              )}
            </dl>

            <DocumentosAtleta key={`documentos-${atleta.id}`} atleta={atleta} />

            {usuario.admin && <Moviles key={`moviles-${atleta.id}`} atleta={atleta.id} via="admin" />}

            {tecnico &&
              (esMenor(atleta.nacimiento) ? ["atleta", "tutor"] : ["atleta"]).map((tipo) => (
                <ClaveVinculacion
                  key={`${atleta.id}-${tipo}`}
                  tipo={tipo}
                  atleta={atleta.id}
                  clave={claves[`${atleta.id}-${tipo}`] ?? null}
                  alGenerar={(nueva) => setClaves((prev) => ({ ...prev, [`${atleta.id}-${tipo}`]: nueva }))}
                />
              ))}

            <p className="nota">
              <ShieldCheck size={14} strokeWidth={2.2} />
              {necesitaConsentimiento(atleta.nacimiento)
                ? "Tiene menos de 14 años: sus datos solo se tratan con el consentimiento de su tutor."
                : "Desde los 14 años puede consentir por sí mismo el tratamiento de sus datos."}
            </p>
          </aside>
        )}
      </div>

      {ventana === "atleta" && (
        <FormularioAtleta admin={usuario.admin} grupos={grupos} alCerrar={() => setVentana(null)} alGuardar={altaAtletaGuardada} />
      )}
      {ventana === "editar" && atleta && (
        <FormularioAtleta admin={usuario.admin} key={atleta.id} atleta={atleta} grupos={grupos} alCerrar={() => setVentana(null)} alGuardar={edicionGuardada} />
      )}
      {ventana === "tutor" && (
        <AltaTutor atletas={atletas} grupos={grupos} alCerrar={() => setVentana(null)} alGuardar={altaTutorGuardada} />
      )}
      {aviso && <Notificacion titulo={aviso.titulo} detalle={aviso.detalle} alCerrar={cerrarAviso} />}
    </>
  );
}
