export default function Etiqueta({ tono = "neutro", children }) {
  return <span className={`etiqueta etiqueta--${tono}`}>{children}</span>;
}
