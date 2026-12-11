// Repositorio falso: mismos nombres y misma forma de respuesta que tendrá el real,
// con una latencia pequeña para que la interfaz tenga que gestionar la espera.
import { club } from "../datos/club.js";
import { grupos, horarios, dias } from "../datos/grupos.js";
import { atletas } from "../datos/atletas.js";
import { sesionActual, proximasSesiones, asistenciaInicial } from "../datos/sesiones.js";
import { noticias, comentariosIniciales } from "../datos/noticias.js";
import { documentosDe, archivoDeEjemplo } from "../datos/documentos.js";

const espera = (valor, ms = 180) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(valor)), ms));

let asistencia = { ...asistenciaInicial };
// Copia viva para que las altas aparezcan en todas las pantallas hasta recargar.
let atletasVivos = structuredClone(atletas);
let tutores = [];

// Sin letras ni números que se confundan al dictarla (0/O, 1/I).
const ALFABETO_CLAVE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const trozo = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => ALFABETO_CLAVE[n % ALFABETO_CLAVE.length]).join("");
let comentarios = [...comentariosIniciales];
let siguienteComentario = comentariosIniciales.length + 1;
// Hace el papel del token: el repositorio sabe quién comenta sin que la pantalla lo diga.
let usuarioActual = null;

// Sin nombre en el registro, se firma con lo que va antes de la arroba, nunca con el correo entero.
const firma = (usuario) => usuario.nombre ?? usuario.correo.split("@")[0];

export const repositorioSimulado = {
  obtenerClub: () => espera(club),
  listarGrupos: () => espera(grupos),
  listarHorarios: () => espera({ horarios, dias }),
  listarAtletas: () => espera(atletasVivos),
  obtenerAtleta: (id) => espera(atletasVivos.find((a) => a.id === Number(id)) ?? null),

  listarDocumentos: (atleta) => {
    const ficha = atletasVivos.find((a) => a.id === Number(atleta));
    return espera(ficha ? documentosDe(ficha) : []);
  },
  // Devuelve { url, tipo }: una URL local al archivo que la pantalla libera al cerrar el visor.
  abrirDocumento: (id) => {
    const [atleta] = id.split("-");
    const ficha = atletasVivos.find((a) => a.id === Number(atleta));
    const documento = ficha && documentosDe(ficha).find((d) => d.id === id);
    if (!documento || documento.estado !== "Entregado") return Promise.reject(new Error("Documento no disponible"));
    const grupo = grupos.find((g) => g.id === ficha.grupo)?.nombre ?? "";
    const tipo = "text/html";
    const url = URL.createObjectURL(new Blob([archivoDeEjemplo(documento, ficha, club, grupo)], { type: tipo }));
    return espera({ url, tipo }, 300);
  },

  darAltaAtleta: (datos) => {
    const atleta = {
      ...datos,
      id: Math.max(...atletasVivos.map((a) => a.id)) + 1,
      licencia: "Pendiente",
      certificado: datos.certificado ?? "Sin entregar",
    };
    atletasVivos = [...atletasVivos, atleta];
    return espera(atleta, 350);
  },
  actualizarAtleta: (id, datos) => {
    const actualizado = { ...atletasVivos.find((a) => a.id === id), ...datos, certificado: datos.certificado ?? "Sin entregar" };
    atletasVivos = atletasVivos.map((a) => (a.id === id ? actualizado : a));
    return espera(actualizado, 350);
  },
  darAltaTutor: (datos) => {
    const tutor = { ...datos, id: tutores.length + 1 };
    tutores = [...tutores, tutor];
    atletasVivos = atletasVivos.map((a) => (a.id === datos.atleta ? { ...a, tutor: datos.nombre } : a));
    return espera(tutor, 350);
  },
  // tipo: "atleta" | "tutor"; atleta: id de la ficha si ya existe. Caduca a los 7 días.
  generarClave: (tipo, atleta = null) =>
    espera(
      {
        tipo,
        atleta,
        clave: `${tipo === "tutor" ? "TUT" : "ATL"}-${trozo()}-${trozo()}`,
        caduca: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
      250
    ),
  obtenerSesionActual: () => espera({ ...sesionActual, proximas: proximasSesiones }),
  obtenerAsistencia: () => espera(asistencia),
  guardarAsistencia: (marcas) => {
    asistencia = { ...marcas };
    return espera({ guardada: true, total: Object.keys(asistencia).length }, 320);
  },
  listarNoticias: () =>
    espera(noticias.map((n) => ({ ...n, totalComentarios: comentarios.filter((c) => c.noticia === n.id).length }))),
  listarComentarios: (noticia) => espera(comentarios.filter((c) => c.noticia === noticia)),
  comentar: (noticia, texto) => {
    if (!usuarioActual) return Promise.reject(new Error("Hace falta iniciar sesión para comentar"));
    const comentario = { id: siguienteComentario++, noticia, autor: firma(usuarioActual), texto, fecha: new Date().toISOString() };
    comentarios = [...comentarios, comentario];
    return espera(comentario, 300);
  },

  // En demo cualquier correo entra; la sesión vive en React y se pierde al recargar.
  iniciarSesion: ({ correo }) => {
    usuarioActual = { id: 1, nombre: "Marta Ibáñez", correo, rol: "Técnica", perfil: "tecnico" };
    return espera(usuarioActual, 400);
  },
  crearCuenta: ({ correo }) => {
    usuarioActual = { id: 2, nombre: null, correo, rol: "Familia", perfil: "familia" };
    return espera(usuarioActual, 400);
  },
  cerrarSesion: () => {
    usuarioActual = null;
    return espera({ cerrada: true }, 120);
  },
};
