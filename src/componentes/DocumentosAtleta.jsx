import { useEffect, useState } from "react";
import { FileText, Eye, Download } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import Dialogo from "./Dialogo.jsx";
import Etiqueta from "./Etiqueta.jsx";

// Documentos de la ficha del atleta. Los pendientes se listan, pero no hay archivo que abrir.
export default function DocumentosAtleta({ atleta }) {
  const [abierto, setAbierto] = useState(null);
  const { datos: documentos, error, cargando } = usarDatos(() => repo.listarDocumentos(atleta.id), [atleta.id]);

  return (
    <section className="documentos">
      <h3 className="documentos__titulo">
        <FileText size={15} strokeWidth={2.2} /> Documentos
      </h3>

      {cargando && <p className="documentos__vacio">Cargando documentos…</p>}
      {error && <p className="documentos__vacio documentos__vacio--fallo">No se pudieron cargar: {error.message}.</p>}
      {documentos?.length === 0 && <p className="documentos__vacio">Sin documentos registrados.</p>}

      {documentos?.length > 0 && (
        <ul className="documentos__lista">
          {documentos.map((d) => (
            <li key={d.id} className="documento">
              <div className="documento__texto">
                <p className="documento__nombre">{d.nombre}</p>
                <p className="documento__detalle">{d.soloEstado ? "Según lo anotado por el club" : d.fecha ? `Entregado el ${d.fecha}` : "Falta que lo entreguen"}</p>
              </div>
              {d.soloEstado ? (
                <Etiqueta tono={d.enRegla ? "neutro" : "aviso"}>{d.estado}</Etiqueta>
              ) : d.estado === "Entregado" ? (
                <button type="button" className="enlace documento__ver" onClick={() => setAbierto(d)}>
                  <Eye size={15} strokeWidth={2.2} /> Ver
                </button>
              ) : (
                <Etiqueta tono="aviso">Pendiente</Etiqueta>
              )}
            </li>
          ))}
        </ul>
      )}

      {abierto && <VisorDocumento documento={abierto} atleta={atleta} alCerrar={() => setAbierto(null)} />}
    </section>
  );
}

function VisorDocumento({ documento, atleta, alCerrar }) {
  const [archivo, setArchivo] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let vigente = true;
    let url = null;
    repo
      .abrirDocumento(documento.id)
      .then((abierto) => {
        url = abierto.url;
        if (vigente) setArchivo(abierto);
        else URL.revokeObjectURL(url);
      })
      .catch((e) => vigente && setError(e));
    // La URL local ocupa memoria hasta que se libera: se suelta al cerrar el visor.
    return () => {
      vigente = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [documento.id]);

  const esImagen = archivo?.tipo.startsWith("image/");

  return (
    <Dialogo titulo={documento.nombre} subtitulo={`${atleta.nombre} · entregado el ${documento.fecha}`} alCerrar={alCerrar} amplio>
      {!archivo && !error && <p className="cargando">Abriendo el documento…</p>}
      {error && <p className="fallo">No se pudo abrir el documento: {error.message}.</p>}
      {archivo && (
        <>
          <div className="visor">
            {esImagen ? (
              <img src={archivo.url} alt={documento.nombre} />
            ) : (
              // Un HTML se muestra sin permiso para ejecutar nada; un PDF necesita el visor del navegador.
              <iframe src={archivo.url} title={documento.nombre} sandbox={archivo.tipo.includes("html") ? "" : undefined} />
            )}
          </div>
          <div className="dialogo__acciones">
            <a className="boton boton--fantasma" href={archivo.url} download={documento.nombre}>
              <Download size={15} strokeWidth={2.2} /> Descargar
            </a>
            <button type="button" className="boton boton--agua" onClick={alCerrar}>Cerrar</button>
          </div>
        </>
      )}
    </Dialogo>
  );
}
