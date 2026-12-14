// Cliente HTTP de cn_servicies: token, renovación y errores. Solo lo usa cliente.js.
import { club } from "../club.js";
import { crearAlmacenTokens, crearRenovador } from "./sesion.js";

const base = (import.meta.env.VITE_API_URL ?? "http://localhost:8080/api/v1").replace(/\/+$/, "");
// Las imágenes llegan como rutas absolutas de la API ("/api/v1/images/x.png"): les falta el origen.
export const urlApi = (ruta) => new URL(ruta, new URL(base, globalThis.location?.href)).href;
export const clubSlug = import.meta.env.VITE_CLUB_SLUG || club.slug;

// `message` de la API viene en español y se puede enseñar tal cual (contratos-api §1).
export class ErrorApi extends Error {
  constructor(mensaje, { estado = 0, codigo = null, campos = null, espera = null } = {}) {
    super(mensaje.replace(/\.$/, "")); // las pantallas ponen su propio punto
    this.estado = estado; // 0 = no hubo respuesta
    this.codigo = codigo;
    this.campos = campos;
    this.espera = espera; // segundos, de Retry-After
  }
}

// Acceder a localStorage puede lanzar si el navegador lo bloquea.
const localDelNavegador = () => {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
};

export const tokens = crearAlmacenTokens(localDelNavegador(), `cn:${clubSlug}:tokens`);
export const aTokens = (r) => ({ acceso: r.accessToken, refresco: r.refreshToken });

let alCaducar = () => {};
export const fijarAlCaducar = (funcion) => { alCaducar = funcion; };

const locks = globalThis.navigator?.locks;
const renovar = crearRenovador({
  leer: tokens.leer,
  guardar: tokens.guardar,
  pedirRefresco: async (refreshToken) =>
    aTokens(await pedir("/auth/refresh", { method: "POST", cuerpo: { refreshToken }, publica: true })),
  bloquear: locks ? (tarea) => locks.request(`${tokens.clave}:renovar`, tarea) : undefined,
});

// Varias peticiones pueden recibir 401 a la vez: todas esperan a la misma renovación.
let renovando = null;
const renovarUnaVez = (acceso) => {
  renovando ??= renovar(acceso).finally(() => { renovando = null; });
  return renovando;
};

async function errorDe(respuesta) {
  const cuerpo = await respuesta.json().catch(() => null);
  const campos = cuerpo?.errors ? Object.values(cuerpo.errors).join(". ") : "";
  const mensaje = cuerpo?.message ?? `Error ${respuesta.status} del servidor`;
  return new ErrorApi(campos ? `${mensaje}: ${campos}` : mensaje, {
    estado: respuesta.status,
    codigo: cuerpo?.code,
    campos: cuerpo?.errors,
    espera: Number(respuesta.headers.get("Retry-After")) || null,
  });
}

// `publica`: sin token y sin renovar. `archivo`: devuelve el cuerpo como Blob (CSV, JSON para descargar).
export async function pedir(ruta, { method = "GET", cuerpo, publica = false, archivo = false, reintento = false } = {}) {
  const acceso = publica ? null : tokens.leer()?.acceso;
  let respuesta;
  try {
    respuesta = await fetch(base + ruta, {
      method,
      headers: {
        ...(cuerpo === undefined ? {} : { "Content-Type": "application/json" }),
        ...(acceso ? { Authorization: `Bearer ${acceso}` } : {}),
      },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi("No se ha podido conectar con el servidor");
  }

  if (respuesta.status === 401 && !publica) {
    if (!reintento && acceso && (await renovarUnaVez(acceso))) {
      return pedir(ruta, { method, cuerpo, archivo, reintento: true });
    }
    // Si los tokens ya son otros, los puso otra pestaña: no se tocan.
    if (tokens.leer()?.acceso === acceso) tokens.guardar(null);
    if (!tokens.leer()) alCaducar();
    throw new ErrorApi("La sesión ha caducado. Vuelve a entrar", { estado: 401 });
  }
  if (!respuesta.ok) throw await errorDe(respuesta);
  if (archivo) return respuesta.blob();
  if (respuesta.status === 204) return null;
  const texto = await respuesta.text();
  return texto ? JSON.parse(texto) : null;
}

const MAXIMO_PAGINAS = 50;

// Todas las páginas de un listado. La API recorta `size` a 100.
export async function pedirTodo(ruta, parametros = {}, opciones = {}) {
  const todo = [];
  for (let page = 0; page < MAXIMO_PAGINAS; page += 1) {
    const pagina = await pedir(`${ruta}?${new URLSearchParams({ ...parametros, page, size: 100 })}`, opciones);
    todo.push(...pagina.content);
    if (page + 1 >= pagina.totalPages) break;
  }
  return todo;
}
