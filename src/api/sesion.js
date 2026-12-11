// Tokens de la sesión y su renovación (contratos-api §2). Sin fetch: se prueba en Node.
//
// El refresh token rota en cada uso y presentar uno ya usado revoca la sesión entera. Por eso
// los tokens viven en localStorage, compartidos entre pestañas, y solo renueva una a la vez.

// El token se guarda aquí y solo aquí. `almacen` es localStorage; si el navegador lo niega,
// la sesión dura hasta recargar.
export function crearAlmacenTokens(almacen, clave) {
  let enMemoria = null;
  return {
    clave,
    leer() {
      try {
        return JSON.parse(almacen.getItem(clave));
      } catch {
        return enMemoria;
      }
    },
    guardar(tokens) {
      enMemoria = tokens;
      try {
        if (tokens) almacen.setItem(clave, JSON.stringify(tokens));
        else almacen.removeItem(clave);
      } catch {
        // Sin localStorage queda la copia en memoria.
      }
    },
  };
}

// Devuelve renovar(accesoUsado) -> true si ya hay un token de acceso nuevo, false si la sesión
// ha terminado. Un fallo de red o del servidor no la termina: se propaga y los tokens siguen.
export function crearRenovador({ leer, guardar, pedirRefresco, bloquear = (tarea) => tarea() }) {
  return (accesoUsado) =>
    bloquear(async () => {
      const guardados = leer();
      if (!guardados?.refresco) return false;
      // Otra petición u otra pestaña ya renovó.
      if (guardados.acceso !== accesoUsado) return true;
      try {
        const nuevos = await pedirRefresco(guardados.refresco);
        // Si entretanto se cerró la sesión, no se resucita.
        if (leer()?.refresco !== guardados.refresco) return Boolean(leer());
        guardar(nuevos);
        return true;
      } catch (e) {
        if (e.estado !== 401 && e.estado !== 403) throw e;
        if (leer()?.refresco === guardados.refresco) guardar(null);
        return false;
      }
    });
}
