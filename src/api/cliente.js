// Repositorio real contra cn_servicies. Mismas funciones y misma forma de respuesta que el
// simulado, así que cambiar de uno a otro no toca ni una pantalla. Contrato: ../api/docs/contratos-api.md.
import { pedir, pedirTodo, tokens, aTokens, fijarAlCaducar, clubSlug, urlApi } from "./http.js";
import { club } from "../club.js";
import {
  usuarioDesdeApi, grupoDesdeApi, semanaDesdeApi, diasDe, fechaIso, elegirSesion, sesionDesdeApi, proximaDesdeApi,
  marcasDesdeApi, marcasHaciaApi, atletaDesdeApi, documentosDesdeApi, claveDesdeApi, atletaHaciaApi, tutorHaciaApi, noticiaDesdeApi, comentarioDesdeApi,
} from "./adaptadores.js";

const id = encodeURIComponent;
const rutaNoticias = `/clubs/${id(clubSlug)}/posts/published`;

// Un 404 aquí es una respuesta válida: no hay.
const oNada = (promesa) => promesa.catch((e) => { if (e.estado === 404) return null; throw e; });

const temporadaActiva = () => oNada(pedir("/seasons/active"));

// Sin temporada activa no hay grupos que enseñar: pedirlos sin filtro los traería de todos los años.
const gruposDeTemporada = async () => {
  const temporada = await temporadaActiva();
  return temporada ? pedir(`/groups?seasonId=${temporada.id}`) : [];
};

const porGrupo = async (grupos, consulta) => Promise.all(grupos.map((g) => consulta(g.id)));

// El grupo va en otra petición. Si falla, la ficha ya está guardada: se avisa en vez de dar error,
// que invitaría a repetir el alta.
const conGrupo = async (ficha, antes, despues) => {
  const atleta = { id: ficha.id, nombre: `${ficha.firstName} ${ficha.lastName}`, aviso: null };
  if (!despues || despues === antes) return atleta;
  const cuerpo = { athleteIds: [ficha.id], joinedOn: fechaIso(new Date()), ...(antes && { replacesGroupId: antes }) };
  try {
    await pedir(`/groups/${id(despues)}/athletes`, { method: "POST", cuerpo });
  } catch (e) {
    atleta.aviso = `No se le pudo asignar el grupo: ${e.message}.`;
  }
  return atleta;
};

const abrirSesion = async (ruta, cuerpo) => {
  tokens.guardar(aTokens(await pedir(ruta, { method: "POST", cuerpo: { clubSlug, ...cuerpo }, publica: true })));
  try {
    return usuarioDesdeApi(await pedir("/users/me"));
  } catch (e) {
    tokens.guardar(null);
    throw e;
  }
};

export const repositorioApi = {
  // La API no tiene ruta del club: sale de su carpeta en clubes/.
  obtenerClub: async () => ({
    nombre: import.meta.env.VITE_CLUB_NOMBRE || club.nombre,
    localidad: import.meta.env.VITE_CLUB_LOCALIDAD ?? club.localidad,
    temporada: "",
  }),

  listarGrupos: async () => (await gruposDeTemporada()).map(grupoDesdeApi),
  listarHorarios: async () => {
    const grupos = await gruposDeTemporada();
    const hoy = fechaIso(new Date());
    const listas = await porGrupo(grupos, (g) => pedir(`/groups/${g}/schedules?date=${hoy}`));
    const horarios = Object.fromEntries(grupos.map((g, i) => [g.id, semanaDesdeApi(listas[i])]));
    return { horarios, dias: diasDe(horarios) };
  },

  listarAtletas: async () => {
    const grupos = await gruposDeTemporada();
    const [fichas, miembros, tutores, informe] = await Promise.all([
      pedirTodo("/athletes", { sort: "lastName" }),
      porGrupo(grupos, (g) => pedir(`/groups/${g}/athletes`)),
      pedirTodo("/guardians", { sort: "lastName" }),
      pedir("/reports/documents/pending"),
    ]);
    // Quien está en varios grupos sale con el primero: la pantalla solo enseña uno.
    const grupoDe = new Map();
    miembros.flat().forEach((m) => grupoDe.has(m.athleteId) || grupoDe.set(m.athleteId, m.groupId));
    const tutorDe = new Map();
    tutores.forEach((t) => t.athletes.forEach((a) => {
      const otros = tutorDe.get(a.athleteId);
      const nombre = `${t.firstName} ${t.lastName}`;
      tutorDe.set(a.athleteId, otros ? `${otros}, ${nombre}` : nombre);
    }));
    const pendienteDe = new Map(informe.athletes.map((p) => [p.athleteId, p]));
    return fichas.map((f) =>
      atletaDesdeApi(f, {
        grupo: grupoDe.get(f.id) ?? null,
        tutor: tutorDe.get(f.id),
        pendiente: pendienteDe.get(f.id) ?? null,
        hayInforme: informe.seasonId !== null,
      })
    );
  },

  listarDocumentos: async (atleta) => {
    const [certificado, entregas] = await Promise.all([
      pedir(`/medical-certificates/athlete/${id(atleta)}/status`),
      pedir(`/document-deliveries/athlete/${id(atleta)}/status`),
    ]);
    return documentosDesdeApi(certificado, entregas);
  },
  darAltaAtleta: async (datos) => {
    const ficha = await pedir("/athletes", { method: "POST", cuerpo: atletaHaciaApi(datos) });
    return conGrupo(ficha, null, datos.grupo);
  },
  // `atleta`: la ficha tal como está ahora.
  actualizarAtleta: async (atleta, datos) => {
    const ficha = await pedir(`/athletes/${id(atleta.id)}`, { method: "PUT", cuerpo: atletaHaciaApi(datos) });
    return conGrupo(ficha, atleta.grupo, datos.grupo);
  },
  darAltaTutor: async (atleta, datos) => {
    const tutor = await pedir(`/athletes/${id(atleta)}/guardians`, { method: "POST", cuerpo: tutorHaciaApi(datos) });
    return { nombre: `${tutor.firstName} ${tutor.lastName}` };
  },
  generarClave: async (tipo, atleta) => {
    const cuerpo = { type: tipo === "tutor" ? "TUTOR" : "ATHLETE" };
    return claveDesdeApi(await pedir(`/athlete-links/${id(atleta)}/key`, { method: "POST", cuerpo }));
  },

  // La API no tiene "sesión actual": se busca entre las de los próximos siete días.
  obtenerSesionActual: async () => {
    const hoy = new Date();
    const hasta = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 7);
    const grupos = await gruposDeTemporada();
    const listas = await porGrupo(grupos, (g) => pedir(`/groups/${g}/sessions?from=${fechaIso(hoy)}&to=${fechaIso(hasta)}`));
    const { actual, enCurso, proximas } = elegirSesion(listas.flat());
    const siguientes = proximas.map((s) => proximaDesdeApi(s));
    if (!actual) return { id: null, proximas: siguientes };
    const lista = await pedir(`/sessions/${actual.id}/roster`);
    return { ...sesionDesdeApi(actual, enCurso, lista), proximas: siguientes };
  },
  guardarAsistencia: async (sesion, marcas) =>
    marcasDesdeApi(await pedir(`/sessions/${id(sesion)}/attendance`, { method: "PUT", cuerpo: marcasHaciaApi(marcas) })),

  listarNoticias: async () =>
    (await pedirTodo(rutaNoticias, { sort: "publishedAt,desc" }, { publica: true })).map((n) => noticiaDesdeApi(n, urlApi)),
  listarComentarios: async (noticia) => (await pedirTodo(`/posts/${id(noticia)}/comments`)).map(comentarioDesdeApi),
  // El autor lo pone el backend a partir del token.
  comentar: async (noticia, texto) =>
    comentarioDesdeApi(await pedir(`/posts/${id(noticia)}/comments`, { method: "POST", cuerpo: { content: texto } })),

  iniciarSesion: ({ usuario, contrasena }) => abrirSesion("/auth/login", { username: usuario, password: contrasena }),
  crearCuenta: ({ usuario, correo, contrasena }) =>
    abrirSesion("/auth/signup", { username: usuario, email: correo, password: contrasena }),
  pedirRecuperacion: (email) =>
    pedir("/auth/password-reset", { method: "POST", cuerpo: { clubSlug, email }, publica: true }),
  restablecerContrasena: (token, newPassword) =>
    pedir("/auth/password-reset/confirm", { method: "POST", cuerpo: { token, newPassword }, publica: true }),
  // Al arrancar: quién hay dentro, o null.
  restaurarSesion: async () => {
    if (!tokens.leer()) return null;
    try {
      return usuarioDesdeApi(await pedir("/users/me"));
    } catch (e) {
      if (e.estado === 401) return null;
      throw e;
    }
  },
  // Revoca la sesión en el servidor; si no se puede, al menos se olvida aquí.
  cerrarSesion: async () => {
    await pedir("/auth/logout", { method: "POST" }).catch(() => {});
    tokens.guardar(null);
    return { cerrada: true };
  },
  // Avisa cuando la sesión termina sola o se cierra en otra pestaña. Devuelve cómo dejar de avisar.
  alCaducarSesion: (avisar) => {
    const otraPestana = (e) => { if ((e.key === tokens.clave || e.key === null) && !tokens.leer()) avisar(); };
    fijarAlCaducar(avisar);
    window.addEventListener("storage", otraPestana);
    return () => {
      fijarAlCaducar(() => {});
      window.removeEventListener("storage", otraPestana);
    };
  },
};
