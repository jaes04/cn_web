// Repositorio falso: mismos nombres y misma forma de respuesta que tendrá el real,
// con una latencia pequeña para que la interfaz tenga que gestionar la espera.
import { club } from "../datos/club.js";
import { grupos, horarios, dias } from "../datos/grupos.js";
import { atletas } from "../datos/atletas.js";
import { sesionDe, proximasDe, asistenciaInicial } from "../datos/sesiones.js";
import { noticias, comentariosIniciales } from "../datos/noticias.js";
import { documentosDe } from "../datos/documentos.js";

const espera = (valor, ms = 180) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(valor)), ms));

let asistencia = { ...asistenciaInicial };
// Copia viva para que las altas aparezcan en todas las pantallas hasta recargar.
let atletasVivos = structuredClone(atletas);

const fichaDesdeFormulario = ({ consentimiento, ...datos }) => ({
  ...datos,
  nombre: `${datos.nombrePila} ${datos.apellidos}`,
  anio: Number(datos.nacimiento.slice(0, 4)),
});

// Sin letras ni números que se confundan al dictarla (0/O, 1/I).
const ALFABETO_CLAVE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const trozo = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => ALFABETO_CLAVE[n % ALFABETO_CLAVE.length]).join("");
let comentarios = [...comentariosIniciales];
let siguienteComentario = comentariosIniciales.length + 1;
// Hace el papel del token: el repositorio sabe quién comenta sin que la pantalla lo diga.
let usuarioActual = null;

export const repositorioSimulado = {
  obtenerClub: () => espera(club),
  listarGrupos: () => espera(grupos),
  listarHorarios: () => espera({ horarios, dias }),
  listarAtletas: () => espera(atletasVivos),

  listarDocumentos: (atleta) => {
    const ficha = atletasVivos.find((a) => a.id === Number(atleta));
    return espera(ficha ? documentosDe(ficha) : []);
  },
  darAltaAtleta: (datos) => {
    const atleta = {
      ...fichaDesdeFormulario(datos),
      id: Math.max(...atletasVivos.map((a) => a.id)) + 1,
      licencia: "Pendiente",
      certificado: "Sin entregar",
      tutor: datos.consentimiento ? `${datos.consentimiento.tutor.nombre} ${datos.consentimiento.tutor.apellidos}` : null,
    };
    atletasVivos = [...atletasVivos, atleta];
    return espera(atleta, 350);
  },
  actualizarAtleta: (atleta, datos) => {
    const actualizado = { ...atletasVivos.find((a) => a.id === atleta.id), ...fichaDesdeFormulario(datos) };
    atletasVivos = atletasVivos.map((a) => (a.id === atleta.id ? actualizado : a));
    return espera(actualizado, 350);
  },
  darAltaTutor: (atleta, { tutor }) => {
    const nombre = `${tutor.nombre} ${tutor.apellidos}`;
    atletasVivos = atletasVivos.map((a) => (a.id === atleta ? { ...a, tutor: a.tutor ? `${a.tutor}, ${nombre}` : nombre } : a));
    return espera({ nombre }, 350);
  },
  // tipo: "atleta" | "tutor"; atleta: id de la ficha. Caduca a las 72 horas.
  generarClave: (tipo, atleta) =>
    espera(
      {
        tipo,
        atleta,
        clave: `${tipo === "tutor" ? "TUT" : "ATL"}-${trozo()}-${trozo()}`,
        caduca: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      },
      250
    ),
  obtenerSesionActual: () => {
    const sesion = sesionDe();
    return espera({
      ...sesion,
      enCurso: true,
      atletas: atletasVivos.filter((a) => a.grupo === sesion.grupo).map(({ id, nombre }) => ({ id, nombre })),
      marcas: asistencia,
      proximas: proximasDe(),
    });
  },
  // Devuelve las marcas tal como han quedado guardadas.
  guardarAsistencia: (sesion, marcas) => {
    asistencia = { ...marcas };
    return espera(asistencia, 320);
  },
  listarNoticias: () =>
    espera(noticias.map((n) => ({ ...n, totalComentarios: comentarios.filter((c) => c.noticia === n.id).length }))),
  listarComentarios: (noticia) => espera(comentarios.filter((c) => c.noticia === noticia)),
  comentar: (noticia, texto) => {
    if (!usuarioActual) return Promise.reject(new Error("Hace falta iniciar sesión para comentar"));
    const comentario = { id: siguienteComentario++, noticia, autor: usuarioActual.nombre, texto, fecha: new Date().toISOString() };
    comentarios = [...comentarios, comentario];
    return espera(comentario, 300);
  },

  // En demo cualquier usuario entra; la sesión vive en React y se pierde al recargar.
  iniciarSesion: () => {
    usuarioActual = { id: 1, nombre: "Marta Ibáñez", correo: null, rol: "Técnica", perfil: "tecnico", admin: true };
    return espera(usuarioActual, 400);
  },
  crearCuenta: ({ usuario, correo }) => {
    usuarioActual = { id: 2, nombre: usuario, correo, rol: "Familia", perfil: "familia" };
    return espera(usuarioActual, 400);
  },
  pedirRecuperacion: () => espera(null, 400),
  restablecerContrasena: () => espera(null, 400),
  restaurarSesion: () => Promise.resolve(null),
  alCaducarSesion: () => () => {},
  cerrarSesion: () => {
    usuarioActual = null;
    return espera({ cerrada: true }, 120);
  },
};
