import { useEffect, useState } from "react";
import { QrCode } from "lucide-react";
import { repo } from "../api/index.js";

const reloj = (ms) => {
  const segundos = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;
};

// Código de un solo uso para activar la app en un móvil. Caduca a los 15 minutos y solo se ve
// esta vez: vive en el estado de la pantalla y en ningún otro sitio.
export default function ActivacionApp({ atleta, nombre, alActivar }) {
  const [codigo, setCodigo] = useState(null);
  const [ahora, setAhora] = useState(() => Date.now());
  const [error, setError] = useState(null);
  const [generando, setGenerando] = useState(false);

  const restante = codigo ? new Date(codigo.caduca).getTime() - ahora : 0;
  const caducado = codigo && restante <= 0;

  useEffect(() => {
    if (!codigo || caducado) return undefined;
    const temporizador = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(temporizador);
  }, [codigo, caducado]);

  const generar = async () => {
    setGenerando(true);
    setError(null);
    try {
      setCodigo(await repo.generarActivacion(atleta));
      setAhora(Date.now());
      alActivar?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setGenerando(false);
    }
  };

  return (
    <div className="clave">
      <p className="clave__titulo">
        <QrCode size={15} strokeWidth={2.2} /> App del atleta
      </p>
      <p className="clave__texto">
        Instala la app en el móvil de {nombre} y escribe este código al abrirla. Sirve para un solo móvil.
      </p>

      {codigo && !caducado && (
        <>
          <div className="clave__valor">
            <code className="codigo-app">{codigo.codigo}</code>
          </div>
          <p className="clave__texto" aria-live="polite">Caduca en {reloj(restante)}. Si generas otro, este deja de valer.</p>
        </>
      )}
      {caducado && <p className="clave__texto">El código ha caducado sin usarse. Genera otro cuando tengas el móvil a mano.</p>}
      {error && <p className="acceso__error" role="alert">{error}.</p>}

      <button type="button" className="boton boton--fantasma" onClick={generar} disabled={generando}>
        <QrCode size={15} strokeWidth={2.2} />
        {generando ? "Generando…" : codigo ? "Generar otro código" : "Activar la app en un móvil"}
      </button>
    </div>
  );
}
