// Repositorio real contra cn_servicies. Mismas funciones y misma forma de respuesta que el
// simulado, así que cambiar de uno a otro no toca ni una pantalla. Contrato: ../api/docs/contratos-api.md.
import { pedir, pedirTodo, tokens, aTokens, fijarAlCaducar, clubSlug, urlApi } from "./http.js";
import { club } from "../club.js";
import {
  usuarioDesdeApi, grupoDesdeApi, semanaDesdeApi, diasDe, fechaIso, elegirSesion, sesionDesdeApi, proximaDesdeApi,
  marcasDesdeApi, marcasHaciaApi, atletaDesdeApi, documentosDesdeApi, claveDesdeApi, atletaHaciaApi, tutorHaciaApi, noticiaDesdeApi, comentarioDesdeApi,
  temporadaDesdeApi, temporadaHaciaApi, grupoHaciaApi, horarioDesdeApi, horarioHaciaApi, sesionCalendarioDesdeApi,
  cierreDesdeApi, cierreHaciaApi, informeDesdeApi, pendientesDesdeApi, movilDesdeApi, vinculoDesdeApi, activacionDesdeApi,
} from "./adaptadores.js";

const id = encodeURIComponent;
const rutaNoticias = `/clubs/${id(clubSlug)}/posts/published`;

// Un 404 aquí es una respuesta válida: no hay.
const oNada = (promesa) => promesa.catch((e) => { if (e.estado === 404) return null; throw e; });

const temporadaActiva = () => oNada(pedir("/seasons/active"));

// La que se ha elegido en el menú; hasta entonces, la activa.
let temporadaElegida = null;
const temporadaDeTrabajo = async () => temporadaElegida ?? (await temporadaActiva())?.id ?? null;

// Sin temporada no hay grupos que enseñar: pedirlos sin filtro los traería de todos los años.
const gruposDe = (temporada) => (temporada ? pedir(`/groups?seasonId=${id(temporada)}`) : Promise.resolve([]));
const gruposDeTemporada = async () => gruposDe(await temporadaDeTrabajo());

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
    // Hoy se entrena en la temporada activa, se esté mirando la que se esté mirando.
    const grupos = await gruposDe((await temporadaActiva())?.id);
    const listas = await porGrupo(grupos, (g) => pedir(`/groups/${g}/sessions?from=${fechaIso(hoy)}&to=${fechaIso(hasta)}`));
    const { actual, enCurso, proximas } = elegirSesion(listas.flat());
    const siguientes = proximas.map((s) => proximaDesdeApi(s));
    if (!actual) return { id: null, proximas: siguientes };
    const lista = await pedir(`/sessions/${actual.id}/roster`);
    return { ...sesionDesdeApi(actual, enCurso, lista), proximas: siguientes };
  },
  guardarAsistencia: async (sesion, marcas) =>
    marcasDesdeApi(await pedir(`/sessions/${id(sesion)}/attendance`, { method: "PUT", cuerpo: marcasHaciaApi(marcas) })),

  // --- Temporadas ---
  listarTemporadas: async () =>
    (await pedir("/seasons")).map(temporadaDesdeApi).sort((a, b) => b.inicio.localeCompare(a.inicio)),
  elegirTemporada: (temporada) => { temporadaElegida = temporada; },
  crearTemporada: async (datos) => temporadaDesdeApi(await pedir("/seasons", { method: "POST", cuerpo: temporadaHaciaApi(datos) })),
  activarTemporada: async (temporada) => temporadaDesdeApi(await pedir(`/seasons/${id(temporada)}/activation`, { method: "POST" })),
  // Copia los grupos, sus técnicos y sus plazas; no los atletas.
  copiarGrupos: async (desde, hacia) =>
    (await pedir("/groups/duplication", { method: "POST", cuerpo: { fromSeasonId: desde, toSeasonId: hacia } })).length,

  // --- Gestión de grupos y horarios (administración) ---
  listarTecnicos: async () => {
    const [tecnicos, admins] = await Promise.all([
      pedirTodo("/users", { role: "ROLE_TECHNICAL_STAFF", blocked: false, sort: "username" }),
      pedirTodo("/users", { role: "ROLE_ADMIN", blocked: false, sort: "username" }),
    ]);
    const todos = new Map([...tecnicos, ...admins].map((u) => [u.id, { id: u.id, nombre: u.username }]));
    return [...todos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  },
  guardarGrupo: async (grupo, datos) => {
    const cuerpo = grupoHaciaApi(datos, grupo?.temporada ?? (await temporadaDeTrabajo()));
    const respuesta = grupo
      ? await pedir(`/groups/${id(grupo.id)}`, { method: "PUT", cuerpo })
      : await pedir("/groups", { method: "POST", cuerpo });
    return grupoDesdeApi(respuesta);
  },
  borrarGrupo: (grupo) => pedir(`/groups/${id(grupo)}`, { method: "DELETE" }),
  listarHorariosDe: async (grupo) =>
    (await pedir(`/groups/${id(grupo)}/schedules`)).map(horarioDesdeApi),
  crearHorario: async (grupo, datos) =>
    horarioDesdeApi(await pedir(`/groups/${id(grupo)}/schedules`, { method: "POST", cuerpo: horarioHaciaApi(datos) })),
  // Borra también sus sesiones futuras; las celebradas se quedan.
  borrarHorario: (grupo, horario) => pedir(`/groups/${id(grupo)}/schedules/${id(horario)}`, { method: "DELETE" }),

  // --- Calendario ---
  listarCalendario: async (desde, hasta) => {
    const grupos = await gruposDeTemporada();
    const [listas, cierres] = await Promise.all([
      porGrupo(grupos, (g) => pedir(`/groups/${g}/sessions?from=${desde}&to=${hasta}`)),
      pedir(`/closures?from=${desde}&to=${hasta}`),
    ]);
    return { sesiones: listas.flat().map(sesionCalendarioDesdeApi), cierres: cierres.map(cierreDesdeApi) };
  },
  cancelarSesion: async (sesion, motivo) =>
    sesionCalendarioDesdeApi(await pedir(`/sessions/${id(sesion)}/cancellation?reason=${id(motivo)}`, { method: "POST" })),
  reactivarSesion: async (sesion) =>
    sesionCalendarioDesdeApi(await pedir(`/sessions/${id(sesion)}/reactivation`, { method: "POST" })),
  // Devuelve cuántas sesiones ha cancelado: un error de fechas puede tumbar muchas.
  crearCierre: async (datos) => {
    const cierre = await pedir("/closures", { method: "POST", cuerpo: cierreHaciaApi(datos) });
    return { cierre: cierreDesdeApi(cierre), canceladas: cierre.cancelledSessions ?? 0 };
  },
  borrarCierre: (cierre) => pedir(`/closures/${id(cierre)}`, { method: "DELETE" }),

  // --- Informes ---
  informeGrupo: async (grupo, desde, hasta) => {
    const rango = `from=${desde}&to=${hasta}`;
    const [informe, rachas] = await Promise.all([
      pedir(`/reports/attendance/group/${id(grupo)}?${rango}`),
      pedir(`/reports/attendance/group/${id(grupo)}/gaps?${rango}`),
    ]);
    return informeDesdeApi(informe, rachas);
  },
  pendientesDeRegistrar: async () => pendientesDesdeApi(await pedir("/reports/attendance/pending")),
  // Separador ";" y coma decimal: abre bien en Excel en español.
  exportarAsistencia: async (grupo, desde, hasta) => ({
    contenido: await pedir(`/reports/attendance/group/${id(grupo)}/export?from=${desde}&to=${hasta}`, { archivo: true }),
    tipo: "text/csv",
  }),

  // --- Datos de un atleta ---
  exportarAtleta: async (atleta) => ({
    contenido: await pedir(`/athletes/${id(atleta)}/export`, { archivo: true }),
    tipo: "application/json",
  }),
  // `via`: "familia" (con vínculo) o "admin" (cualquier atleta del club).
  listarMoviles: async (atleta, via) =>
    (await pedir(`${via === "familia" ? "/me" : ""}/athletes/${id(atleta)}/app-devices`)).map(movilDesdeApi),
  desactivarMovil: (atleta, movil, via) =>
    pedir(`${via === "familia" ? "/me" : ""}/athletes/${id(atleta)}/app-devices/${id(movil)}`, { method: "DELETE" }),

  // --- Zona de familias ---
  listarMisAtletas: async () => (await pedir("/athlete-links/my-athletes")).map(vinculoDesdeApi),
  canjearClave: async (clave) =>
    vinculoDesdeApi(await pedir("/athlete-links/redeem", { method: "POST", cuerpo: { key: clave.trim() } })),
  // El código solo se entrega esta vez: no se guarda en ningún sitio.
  generarActivacion: async (atleta) =>
    activacionDesdeApi(await pedir(`/me/athletes/${id(atleta)}/app-activation`, { method: "POST" })),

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
    temporadaElegida = null;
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
