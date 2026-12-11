// Repositorio real contra cn_servicies. Mismas funciones que el simulado,
// así que cambiar de uno a otro no toca ni una pantalla.
const base = import.meta.env.VITE_API_URL ?? "http://localhost:8080/api";
// Cada despliegue lleva el slug de su club. Lo que va sin token (el club, sus noticias, el
// acceso y el registro) lo manda: sin él el backend no sabe de qué club es la petición.
const clubSlug = import.meta.env.VITE_CLUB_SLUG;

// El token se guarda en memoria a propósito: la maqueta no persiste credenciales.
let token = null;
export const fijarToken = (valor) => { token = valor; };

async function pedir(ruta, opciones = {}) {
  const respuesta = await fetch(`${base}${ruta}`, {
    ...opciones,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opciones.headers,
    },
  });
  if (!respuesta.ok) {
    throw new Error(`${respuesta.status} al pedir ${ruta}`);
  }
  return respuesta.json();
}

export const repositorioApi = {
  obtenerClub: () => pedir(`/clubs/${clubSlug}`),
  listarGrupos: () => pedir("/grupos"),
  listarHorarios: () => pedir("/horarios"),
  listarAtletas: () => pedir("/atletas"),
  obtenerAtleta: (id) => pedir(`/atletas/${id}`),
  listarDocumentos: (atleta) => pedir(`/atletas/${atleta}/documentos`),
  // El archivo no es JSON: se pide aparte y se entrega como URL local, igual que el simulado.
  abrirDocumento: async (id) => {
    const respuesta = await fetch(`${base}/documentos/${id}/archivo`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!respuesta.ok) throw new Error(`${respuesta.status} al pedir el documento ${id}`);
    const archivo = await respuesta.blob();
    return { url: URL.createObjectURL(archivo), tipo: archivo.type };
  },
  darAltaAtleta: (datos) => pedir("/atletas", { method: "POST", body: JSON.stringify(datos) }),
  actualizarAtleta: (id, datos) => pedir(`/atletas/${id}`, { method: "PUT", body: JSON.stringify(datos) }),
  darAltaTutor: (datos) => pedir("/tutores", { method: "POST", body: JSON.stringify(datos) }),
  generarClave: (tipo, atleta = null) =>
    pedir("/vinculaciones/claves", { method: "POST", body: JSON.stringify({ tipo, atleta }) }),
  obtenerSesionActual: () => pedir("/sesiones/actual"),
  obtenerAsistencia: () => pedir("/asistencias/actual"),
  guardarAsistencia: (marcas) =>
    pedir("/asistencias/actual", { method: "PUT", body: JSON.stringify(marcas) }),
  listarNoticias: () => pedir(`/clubs/${clubSlug}/noticias`),
  listarComentarios: (noticia) => pedir(`/noticias/${noticia}/comentarios`),
  // El autor lo pone el backend a partir del token.
  comentar: (noticia, texto) =>
    pedir(`/noticias/${noticia}/comentarios`, { method: "POST", body: JSON.stringify({ texto }) }),

  // El backend responde { token, usuario }; hacia las pantallas solo sale el usuario.
  iniciarSesion: async (credenciales) => {
    const { token: nuevo, usuario } = await pedir("/auth/login", {
      method: "POST",
      body: JSON.stringify({ ...credenciales, clubSlug }),
    });
    fijarToken(nuevo);
    return usuario;
  },
  crearCuenta: async (datos) => {
    const { token: nuevo, usuario } = await pedir("/auth/registro", {
      method: "POST",
      body: JSON.stringify({ ...datos, clubSlug }),
    });
    fijarToken(nuevo);
    return usuario;
  },
  cerrarSesion: async () => {
    fijarToken(null);
    return { cerrada: true };
  },
};
