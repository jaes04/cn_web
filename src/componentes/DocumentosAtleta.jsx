import { FileText } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import Etiqueta from "./Etiqueta.jsx";

// Papeles del atleta: solo si están en regla. Los archivos no se suben, los guarda el club.
export default function DocumentosAtleta({ atleta }) {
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
              </div>
              <Etiqueta tono={d.enRegla ? "neutro" : "aviso"}>{d.estado}</Etiqueta>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
