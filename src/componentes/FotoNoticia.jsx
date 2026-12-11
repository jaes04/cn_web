import { useState } from "react";

// Foto de una noticia, siempre en vertical 4:5. Si no carga, no deja hueco.
export default function FotoNoticia({ url, alt }) {
  const [rota, setRota] = useState(false);
  if (rota) return null;
  return <img className="noticia__foto" src={url} alt={alt} loading="lazy" onError={() => setRota(true)} />;
}
