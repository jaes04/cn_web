import { ChevronDown } from "lucide-react";

// Select con la flecha del proyecto. `opciones`: [{ valor, texto }].
export default function Desplegable({ valor, alCambiar, etiqueta, opciones }) {
  return (
    <div className="desplegable">
      <select value={valor} onChange={(e) => alCambiar(e.target.value)} aria-label={etiqueta}>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>{o.texto}</option>
        ))}
      </select>
      <ChevronDown size={15} strokeWidth={2.2} />
    </div>
  );
}
