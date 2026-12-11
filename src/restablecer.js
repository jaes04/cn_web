// El enlace del correo trae el token en el fragmento (#token=…). Se lee una vez, al cargar, y se
// borra enseguida de la barra de direcciones y del historial.
export const RUTA_RESTABLECER = "/restablecer-contrasena";

export const tokenRestablecer =
  window.location.pathname === RUTA_RESTABLECER
    ? new URLSearchParams(window.location.hash.slice(1)).get("token")
    : null;

if (tokenRestablecer) window.history.replaceState(window.history.state, "", RUTA_RESTABLECER);
