import { useEffect, useState } from "react";

// Hook mínimo para no repetir el trío cargando / datos / error en cada pantalla.
export function usarDatos(consulta, dependencias = []) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let vigente = true;
    setDatos(null);
    setError(null);
    consulta()
      .then((resultado) => vigente && setDatos(resultado))
      .catch((e) => vigente && setError(e));
    return () => { vigente = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencias);

  return { datos, error, cargando: !datos && !error };
}
