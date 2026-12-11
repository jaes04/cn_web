import { useState } from "react";
import { ChevronDown, MessageCircle } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import { Cargando, Fallo } from "../componentes/Estado.jsx";
import Etiqueta from "../componentes/Etiqueta.jsx";
import Cuerda from "../componentes/Cuerda.jsx";
import FotoNoticia from "../componentes/FotoNoticia.jsx";
import Comentarios from "../componentes/Comentarios.jsx";

const tonos = { Aviso: "aviso", Competición: "agua", Club: "neutro" };

// Mediodía para que la zona horaria no mueva la fecha al día anterior.
const fechaLarga = (fecha) =>
  new Date(`${fecha}T12:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long" });

export default function Noticias({ club }) {
  const [filtro, setFiltro] = useState("todas");
  const [abierta, setAbierta] = useState(null);
  // Comentarios publicados desde que se cargó la lista, para que el contador no se quede atrás.
  const [sumados, setSumados] = useState({});

  const { datos, error, cargando } = usarDatos(() => repo.listarNoticias());

  if (cargando) return <Cargando que="las noticias" />;
  if (error) return <Fallo error={error} />;

  const noticias = [...datos].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const categorias = [...new Set(noticias.map((n) => n.categoria).filter(Boolean))];
  const lista = noticias.filter((n) => filtro === "todas" || n.categoria === filtro);

  const sumarComentario = (id) => setSumados((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));

  return (
    <>
      <div className="cabecera">
        <div>
          <h1 className="titulo">Noticias</h1>
          <p className="subtitulo">Lo que {club.nombre} publica para nadadores y familias</p>
        </div>
        {categorias.length > 0 && <div className="filtros">
          <div className="desplegable">
            <select value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Filtrar por categoría">
              <option value="todas">Todas las categorías</option>
              {categorias.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <ChevronDown size={15} strokeWidth={2.2} />
          </div>
        </div>}
      </div>

      <Cuerda />

      <ul className="noticias">
        {lista.map((n, i) => {
          const estaAbierta = abierta === n.id;
          const total = n.totalComentarios + (sumados[n.id] ?? 0);
          return (
            <li key={n.id} className={i === 0 && filtro === "todas" ? "noticia noticia--destacada" : "noticia"}>
              {n.imagenes?.length > 0 && <FotoNoticia url={n.imagenes[0]} alt={`Imagen de «${n.titulo}»`} />}
              <div className="noticia__texto">
              <p className="noticia__meta">
                {n.categoria && <Etiqueta tono={tonos[n.categoria] ?? "neutro"}>{n.categoria}</Etiqueta>}
                <span>{fechaLarga(n.fecha)}</span>
                {total > 0 && (
                  <span className="noticia__contador">
                    <MessageCircle size={13} strokeWidth={2.2} /> {total}
                  </span>
                )}
              </p>
              <h2 className="noticia__titulo">{n.titulo}</h2>
              <p className="noticia__resumen">{n.resumen}</p>

              {estaAbierta && (
                <div className="noticia__cuerpo">
                  {n.imagenes?.length > 1 && (
                    <div className="noticia__galeria">
                      {n.imagenes.slice(1).map((url, j) => (
                        <FotoNoticia key={url} url={url} alt={`Imagen ${j + 2} de «${n.titulo}»`} />
                      ))}
                    </div>
                  )}
                  {n.cuerpo.map((parrafo, j) => (
                    <p key={j}>{parrafo}</p>
                  ))}
                  <p className="noticia__firma">Publicada por {n.autor}</p>
                  <Comentarios noticia={n.id} alComentar={() => sumarComentario(n.id)} />
                </div>
              )}

              <button className="enlace noticia__leer" onClick={() => setAbierta(estaAbierta ? null : n.id)} aria-expanded={estaAbierta}>
                {estaAbierta ? "Cerrar" : total > 0 ? "Leer la noticia y los comentarios" : "Leer la noticia"}
              </button>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
