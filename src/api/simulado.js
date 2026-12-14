// Repositorio falso: mismos nombres y misma forma de respuesta que tendrá el real,
// con una latencia pequeña para que la interfaz tenga que gestionar la espera.
import { club } from "../datos/club.js";
import { grupos, horarios, tecnicos } from "../datos/grupos.js";
import { temporadasIniciales, cierresIniciales, horariosDesdeSemana, generarSesiones, informeDemo, csvDemo, sinPasarLista } from "../datos/calendario.js";
import { categoriasGrupo, nivelesGrupo, diasSemana, fechaIso, sumarDias } from "../dominio.js";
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

// --- Temporadas, grupos y calendario: copias vivas hasta recargar ---
let temporadas = temporadasIniciales();
let temporadaElegida = null;
const activa = () => temporadas.find((t) => t.activa) ?? null;
const deTrabajo = () => temporadas.find((t) => t.id === temporadaElegida) ?? activa();

// La temporada anterior tiene los mismos grupos, con otros ids: sus atletas eran otros.
const anterior = temporadas.find((t) => !t.activa);
let gruposVivos = [
  ...grupos.map((g) => ({ ...g, temporada: activa().id })),
  ...grupos.map((g) => ({ ...g, id: `a${g.id}`, temporada: anterior.id })),
];
let horariosVivos = {
  ...horariosDesdeSemana(horarios, activa().inicio),
  ...Object.fromEntries(
    Object.entries(horariosDesdeSemana(horarios, anterior.inicio)).map(([g, lista]) => [`a${g}`, lista.map((h) => ({ ...h, id: `a${h.id}` }))])
  ),
};
let cierres = cierresIniciales();
// Lo que se ha cancelado o reactivado a mano, por id de sesión.
let cambios = {};
let siguienteId = 1;
// Con guion: "g-1" nunca coincide con los ids de los datos de ejemplo ("g1").
const nuevoId = (prefijo) => `${prefijo}-${siguienteId++}`;

const falla = (mensaje) => Promise.reject(new Error(mensaje));
const nombreTecnico = (id) => tecnicos.find((t) => t.id === id)?.nombre ?? "Sin técnico";
const grupoVisible = (g) => ({
  ...g,
  descripcion: categoriasGrupo[g.categoria],
  nivel: nivelesGrupo[g.codigoNivel],
  tecnico: nombreTecnico(g.tecnicoId),
  miembros: atletasVivos.filter((a) => a.grupo === g.id).length,
});
const gruposDe = (temporada) => gruposVivos.filter((g) => g.temporada === temporada?.id);

const franja = (h) => `${h.inicio}–${h.fin}`;
const semanaDe = (lista) => {
  const semana = {};
  [...lista].sort((a, b) => a.inicio.localeCompare(b.inicio)).forEach((h) => {
    semana[h.dia] = semana[h.dia] ? `${semana[h.dia]} / ${franja(h)}` : franja(h);
  });
  return semana;
};

const sesionesEntre = (desde, hasta, temporada = deTrabajo()) =>
  generarSesiones({ grupos: gruposDe(temporada), horarios: horariosVivos, temporada, desde, hasta, cierres, cambios });

// Móviles con la app y vínculos de la zona de familias.
let moviles = { 6: [{ id: "m1", nombre: "iPhone de Marcos", alta: new Date(Date.now() - 40 * 864e5).toISOString(), ultimoUso: new Date(Date.now() - 2 * 36e5).toISOString() }] };
let misVinculos = [{ id: 6, nombre: "Marcos Vilar", tipo: "tutor" }];
// Las claves generadas desde las fichas se pueden canjear en la zona de familias, una vez.
const clavesEmitidas = new Map();
// Sin 0/O ni 1/I/L, como los códigos de la API.
const ALFABETO_CODIGO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
let siguienteComentario = comentariosIniciales.length + 1;
// Hace el papel del token: el repositorio sabe quién comenta sin que la pantalla lo diga.
let usuarioActual = null;

export const repositorioSimulado = {
  obtenerClub: () => espera(club),
  listarGrupos: () => espera(gruposDe(deTrabajo()).map(grupoVisible)),
  listarHorarios: () => {
    const lista = gruposDe(deTrabajo());
    const semanas = Object.fromEntries(lista.map((g) => [g.id, semanaDe(horariosVivos[g.id] ?? [])]));
    const conDomingo = Object.values(semanas).some((s) => s.D);
    return espera({ horarios: semanas, dias: conDomingo ? diasSemana : diasSemana.slice(0, 6) });
  },
  // En otra temporada los grupos son otros: las fichas salen sin grupo.
  listarAtletas: () => espera(deTrabajo()?.activa ? atletasVivos : atletasVivos.map((a) => ({ ...a, grupo: null }))),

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
  generarClave: (tipo, atleta) => {
    const clave = {
      tipo,
      atleta,
      clave: `${tipo === "tutor" ? "TUT" : "ATL"}-${trozo()}-${trozo()}`,
      caduca: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    };
    clavesEmitidas.set(clave.clave, clave);
    return espera(clave, 250);
  },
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

  // --- Temporadas ---
  listarTemporadas: () => espera([...temporadas].sort((a, b) => b.inicio.localeCompare(a.inicio))),
  elegirTemporada: (temporada) => { temporadaElegida = temporada; },
  crearTemporada: ({ nombre, inicio, fin }) => {
    if (!nombre.trim() || !inicio || !fin) return falla("Faltan el nombre o las fechas");
    if (fin < inicio) return falla("La fecha de fin no puede ser anterior a la de inicio");
    if (temporadas.some((t) => t.nombre === nombre.trim())) return falla("Ya existe una temporada con ese nombre");
    if (temporadas.some((t) => t.inicio <= fin && inicio <= t.fin)) return falla("Las fechas se solapan con otra temporada");
    const temporada = { id: nuevoId("t"), nombre: nombre.trim(), inicio, fin, activa: false };
    temporadas = [...temporadas, temporada];
    return espera(temporada, 300);
  },
  activarTemporada: (id) => {
    temporadas = temporadas.map((t) => ({ ...t, activa: t.id === id }));
    return espera(temporadas.find((t) => t.id === id), 300);
  },
  copiarGrupos: (desde, hacia) => {
    if (gruposVivos.some((g) => g.temporada === hacia)) return falla("La temporada destino ya tiene grupos");
    const copias = gruposVivos.filter((g) => g.temporada === desde).map((g) => ({ ...g, id: nuevoId("g"), temporada: hacia }));
    gruposVivos = [...gruposVivos, ...copias];
    return espera(copias.length, 300);
  },

  // --- Gestión de grupos y horarios ---
  listarTecnicos: () => espera(tecnicos),
  guardarGrupo: (grupo, datos) => {
    const temporada = grupo?.temporada ?? deTrabajo().id;
    const nombre = datos.nombre.trim();
    if (!nombre) return falla("El grupo necesita un nombre");
    if (gruposVivos.some((g) => g.temporada === temporada && g.nombre === nombre && g.id !== grupo?.id)) {
      return falla("Ya existe un grupo con ese nombre en esa temporada");
    }
    if (datos.tecnicoId && datos.ayudantes?.includes(datos.tecnicoId)) {
      return falla("El entrenador principal no puede figurar también como ayudante");
    }
    const ficha = {
      id: grupo?.id ?? nuevoId("g"),
      temporada,
      nombre,
      categoria: datos.categoria,
      codigoNivel: datos.codigoNivel,
      plazas: datos.plazas === "" || datos.plazas == null ? null : Number(datos.plazas),
      tecnicoId: datos.tecnicoId || null,
      ayudantes: datos.ayudantes ?? [],
    };
    gruposVivos = grupo ? gruposVivos.map((g) => (g.id === grupo.id ? ficha : g)) : [...gruposVivos, ficha];
    return espera(grupoVisible(ficha), 300);
  },
  borrarGrupo: (id) => {
    gruposVivos = gruposVivos.filter((g) => g.id !== id);
    atletasVivos = atletasVivos.map((a) => (a.grupo === id ? { ...a, grupo: null } : a));
    return espera(null, 250);
  },
  listarHorariosDe: (grupo) => espera(horariosVivos[grupo] ?? []),
  crearHorario: (grupo, datos) => {
    if (!datos.inicio || !datos.fin || datos.fin <= datos.inicio) return falla("La hora de fin tiene que ser posterior a la de inicio");
    const solapa = (horariosVivos[grupo] ?? []).some((h) => h.dia === datos.dia && datos.inicio < h.fin && h.inicio < datos.fin);
    if (solapa) return falla("El horario solapa con otro del mismo grupo ese día");
    const horario = { id: nuevoId("h"), dia: datos.dia, inicio: datos.inicio, fin: datos.fin, modalidad: datos.modalidad, desde: datos.desde, hasta: null };
    horariosVivos = { ...horariosVivos, [grupo]: [...(horariosVivos[grupo] ?? []), horario] };
    return espera(horario, 300);
  },
  // Como en la API: las sesiones pasadas se quedan; aquí, porque se calculan desde los horarios,
  // desaparecen también. En una demo no se nota.
  borrarHorario: (grupo, id) => {
    horariosVivos = { ...horariosVivos, [grupo]: (horariosVivos[grupo] ?? []).filter((h) => h.id !== id) };
    return espera(null, 250);
  },

  // --- Calendario ---
  listarCalendario: (desde, hasta) =>
    espera({ sesiones: sesionesEntre(desde, hasta), cierres: cierres.filter((c) => c.inicio <= hasta && desde <= c.fin) }),
  cancelarSesion: (id, motivo) => {
    cambios = { ...cambios, [id]: { estado: "cancelada", motivo } };
    return espera(cambios[id], 250);
  },
  reactivarSesion: (id) => {
    const fecha = id.split("_")[1];
    cambios = { ...cambios, [id]: { estado: fecha < fechaIso(new Date()) ? "celebrada" : "prevista", motivo: null } };
    return espera(cambios[id], 250);
  },
  // Cancela las sesiones desde hoy y cuenta cuántas.
  crearCierre: ({ inicio, fin, motivo, modalidad }) => {
    if (!inicio || !fin || fin < inicio) return falla("Revisa las fechas del cierre");
    const hoy = fechaIso(new Date());
    const afectadas = sesionesEntre(inicio > hoy ? inicio : hoy, fin, activa())
      .filter((s) => s.estado !== "cancelada" && (!modalidad || s.modalidad === modalidad));
    const cierre = { id: nuevoId("c"), inicio, fin, motivo, modalidad: modalidad || null };
    cierres = [...cierres, cierre];
    return espera({ cierre, canceladas: afectadas.length }, 350);
  },
  // Borrar un cierre no reactiva nada: sus sesiones siguen canceladas.
  borrarCierre: (id) => {
    const cierre = cierres.find((c) => c.id === id);
    if (cierre) {
      sesionesEntre(cierre.inicio, cierre.fin, activa())
        .filter((s) => s.estado === "cancelada" && !cambios[s.id])
        .forEach((s) => { cambios = { ...cambios, [s.id]: { estado: "cancelada", motivo: s.motivo } }; });
    }
    cierres = cierres.filter((c) => c.id !== id);
    return espera(null, 250);
  },

  // --- Informes ---
  informeGrupo: (grupo, desde, hasta) =>
    espera(informeDemo({ sesiones: sesionesEntre(desde, hasta).filter((s) => s.grupo === grupo), atletas: atletasVivos.filter((a) => a.grupo === grupo), desde, hasta }), 300),
  pendientesDeRegistrar: () => {
    const hoy = fechaIso(new Date());
    const sesiones = sesionesEntre(sumarDias(hoy, -30), sumarDias(hoy, -1), activa())
      .filter((s) => s.estado === "celebrada" && sinPasarLista(s))
      .map((s) => ({ id: s.id, fecha: s.fecha, grupo: gruposVivos.find((g) => g.id === s.grupo)?.nombre, sinMarcar: null }))
      .reverse();
    return espera({ total: sesiones.length, sesiones });
  },
  exportarAsistencia: (grupo, desde, hasta) => {
    const nombre = gruposVivos.find((g) => g.id === grupo)?.nombre ?? "";
    const informe = informeDemo({ sesiones: sesionesEntre(desde, hasta).filter((s) => s.grupo === grupo), atletas: atletasVivos.filter((a) => a.grupo === grupo), desde, hasta });
    return espera({ contenido: csvDemo(informe, nombre), tipo: "text/csv;charset=utf-8" }, 300);
  },

  // --- Datos de un atleta ---
  exportarAtleta: (atleta) => {
    const ficha = atletasVivos.find((a) => a.id === atleta);
    const datos = {
      generatedAt: new Date().toISOString(),
      scope: "FULL",
      athlete: { id: ficha.id, firstName: ficha.nombrePila, lastName: ficha.apellidos, birthDate: ficha.nacimiento, gender: ficha.genero === "Femenino" ? "FEMALE" : "MALE", dni: ficha.documento },
      guardians: ficha.tutor ? [{ fullName: ficha.tutor }] : [],
      groups: ficha.grupo ? [{ groupName: gruposVivos.find((g) => g.id === ficha.grupo)?.nombre }] : [],
      appDevices: moviles[atleta] ?? [],
      notIncluded: ["Datos de ejemplo: en la demo no hay historial real que exportar."],
    };
    return espera({ contenido: `${JSON.stringify(datos, null, 2)}\n`, tipo: "application/json" }, 300);
  },
  listarMoviles: (atleta) => espera(moviles[atleta] ?? []),
  desactivarMovil: (atleta, movil) => {
    moviles = { ...moviles, [atleta]: (moviles[atleta] ?? []).filter((m) => m.id !== movil) };
    return espera(null, 250);
  },

  // --- Zona de familias ---
  listarMisAtletas: () => espera(misVinculos),
  canjearClave: (texto) => {
    const clave = clavesEmitidas.get(texto.trim().toUpperCase());
    if (!clave || new Date(clave.caduca) < new Date()) return falla("La clave no existe, ya se ha usado o ha caducado");
    if (misVinculos.some((v) => v.id === clave.atleta)) return falla("Ya tienes acceso a ese atleta");
    clavesEmitidas.delete(clave.clave);
    const vinculo = { id: clave.atleta, nombre: atletasVivos.find((a) => a.id === clave.atleta)?.nombre, tipo: clave.tipo };
    misVinculos = [...misVinculos, vinculo];
    return espera(vinculo, 350);
  },
  generarActivacion: () => {
    const codigo = Array.from(crypto.getRandomValues(new Uint32Array(8)), (n) => ALFABETO_CODIGO[n % ALFABETO_CODIGO.length]).join("");
    return espera({ codigo, caduca: new Date(Date.now() + 15 * 60 * 1000).toISOString() }, 300);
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
