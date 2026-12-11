// Espera y error, en el mismo sitio para las cuatro pantallas.
export function Cargando({ que = "los datos" }) {
  return <p className="cargando">Cargando {que}…</p>;
}

export function Fallo({ error }) {
  return (
    <p className="fallo">
      No se pudieron cargar los datos: {error.message}.
    </p>
  );
}
