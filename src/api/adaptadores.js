// De las respuestas de cn_servicies a las formas que usan las pantallas. Funciones puras.
import { fechaIso, categoriasGrupo, nivelesGrupo, letraDia } from "../dominio.js";

export { fechaIso };

// "18:30:00" -> "18:30"
const hora = (h) => h.slice(0, 5);
const franja = (s) => `${hora(s.startTime)}–${hora(s.endTime)}`;

const dos = (n) => String(n).padStart(2, "0");
const aFecha = (iso) => new Date(`${iso}T12:00`);
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// --- Usuario ---

const nombresRol = [
  ["ROLE_ADMIN", "Administración"],
  ["ROLE_TECHNICAL_STAFF", "Técnico"],
  ["ROLE_EDITOR", "Comunicación"],
];

export const usuarioDesdeApi = (u) => ({
  id: u.id,
  nombre: u.username,
  correo: u.email,
  rol: nombresRol.find(([r]) => u.roles.includes(r))?.[1] ?? "Familia",
  // Asignar grupos es solo de administración.
  admin: u.roles.includes("ROLE_ADMIN"),
  perfil: u.roles.some((r) => r === "ROLE_ADMIN" || r === "ROLE_TECHNICAL_STAFF") ? "tecnico" : "familia",
});

// --- Grupos y horarios ---

export const grupoDesdeApi = (g) => ({
  id: g.id,
  nombre: g.name,
  temporada: g.seasonId,
  descripcion: categoriasGrupo[g.category] ?? g.category,
  nivel: nivelesGrupo[g.level] ?? g.level,
  tecnico: g.coachUsername ?? "Sin técnico",
  // Para el formulario de edición.
  categoria: g.category,
  codigoNivel: g.level,
  plazas: g.maxSlots ?? null,
  miembros: g.memberCount ?? 0,
  tecnicoId: g.coachId ?? null,
  ayudantes: (g.assistantCoaches ?? []).map((a) => a.id),
});

// `assistantCoachIds` sustituye a los que hubiera: se manda siempre la lista entera.
export const grupoHaciaApi = (d, temporada) => ({
  seasonId: temporada,
  name: d.nombre.trim(),
  category: d.categoria,
  level: d.codigoNivel,
  maxSlots: d.plazas === "" || d.plazas == null ? null : Number(d.plazas),
  coachId: d.tecnicoId || null,
  assistantCoachIds: d.ayudantes ?? [],
});

export const temporadaDesdeApi = (t) => ({ id: t.id, nombre: t.name, inicio: t.startDate, fin: t.endDate, activa: t.active });
export const temporadaHaciaApi = (d) => ({ name: d.nombre.trim(), startDate: d.inicio, endDate: d.fin });

const letras = { MONDAY: "L", TUESDAY: "M", WEDNESDAY: "X", THURSDAY: "J", FRIDAY: "V", SATURDAY: "S", SUNDAY: "D" };
const diasApi = Object.fromEntries(Object.entries(letras).map(([api, letra]) => [letra, api]));
const modalidadDe = (m) => (m === "DRYLAND" ? "seco" : "agua");
const modalidadHaciaApi = (m) => (m === "seco" ? "DRYLAND" : "SWIMMING");

export const horarioDesdeApi = (h) => ({
  id: h.id,
  dia: letras[h.dayOfWeek],
  inicio: hora(h.startTime),
  fin: hora(h.endTime),
  modalidad: modalidadDe(h.modality),
  desde: h.validFrom,
  hasta: h.validUntil ?? null,
});

export const horarioHaciaApi = (d) => ({
  dayOfWeek: diasApi[d.dia],
  startTime: `${d.inicio}:00`,
  endTime: `${d.fin}:00`,
  modality: modalidadHaciaApi(d.modalidad),
  validFrom: d.desde,
  validUntil: d.hasta || null,
});

// Horarios de un grupo -> { L: "18:30–20:00", ... }. Dos el mismo día van en la misma casilla.
export const semanaDesdeApi = (lista) => {
  const semana = {};
  [...lista]
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .forEach((h) => {
      const dia = letras[h.dayOfWeek];
      semana[dia] = semana[dia] ? `${semana[dia]} / ${franja(h)}` : franja(h);
    });
  return semana;
};

export const diasDe = (horarios) => {
  const base = ["L", "M", "X", "J", "V", "S"];
  return Object.values(horarios).some((s) => s.D) ? [...base, "D"] : base;
};

// --- Sesiones y asistencia ---

const asistencias = { PRESENT: "presente", ABSENT: "ausente", EXCUSED: "justificada", LATE: "tarde" };
const asistenciasHaciaApi = Object.fromEntries(Object.entries(asistencias).map(([api, web]) => [web, api]));

// Lista de la API -> { [idAtleta]: estado }, solo los marcados.
export const marcasDesdeApi = (lista) =>
  Object.fromEntries(lista.athletes.filter((a) => a.status).map((a) => [a.athleteId, asistencias[a.status]]));

export const marcasHaciaApi = (marcas) => ({
  entries: Object.entries(marcas).map(([athleteId, estado]) => ({ athleteId, status: asistenciasHaciaApi[estado] })),
});

// La sesión que se enseña en el panel: la que está en marcha; si no, la próxima de hoy; si no, la
// última de hoy. Sin ninguna hoy, null: la lista nunca se pasa en el día equivocado por descuido.
export function elegirSesion(sesiones, ahora = new Date()) {
  const hoy = fechaIso(ahora);
  const reloj = `${dos(ahora.getHours())}:${dos(ahora.getMinutes())}:${dos(ahora.getSeconds())}`;
  const validas = sesiones
    .filter((s) => s.status !== "CANCELLED")
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
  const deHoy = validas.filter((s) => s.date === hoy);
  const enCurso = deHoy.find((s) => s.startTime <= reloj && reloj < s.endTime);
  const actual = enCurso ?? deHoy.find((s) => s.startTime > reloj) ?? deHoy.at(-1) ?? null;
  const proximas = validas.filter(
    (s) => s.id !== actual?.id && (s.date > hoy || (s.date === hoy && s.startTime > reloj))
  );
  return { actual, enCurso: Boolean(enCurso), proximas: proximas.slice(0, 4) };
}

export const sesionDesdeApi = (s, enCurso, lista) => ({
  id: s.id,
  grupo: s.groupId,
  enCurso,
  hora: franja(s),
  piscina: null,
  dia: mayuscula(aFecha(s.date).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })),
  // Quien estaba en el grupo ese día, según la API.
  atletas: lista.athletes.map((a) => ({ id: a.athleteId, nombre: a.athleteName })),
  marcas: marcasDesdeApi(lista),
});

export const proximaDesdeApi = (s, hoy = fechaIso(new Date())) => ({
  grupo: s.groupId,
  hora: hora(s.startTime),
  dia: s.date === hoy ? "Hoy" : mayuscula(aFecha(s.date).toLocaleDateString("es-ES", { weekday: "long" })),
  nota: s.modality === "DRYLAND" ? "En seco" : "",
});

// --- Atletas ---

const estadosPapel = {
  VALID: "En regla", EXPIRING_SOON: "Caduca pronto", EXPIRED: "Caducado", MISSING: "Pendiente", NOT_REQUIRED: "No aplica",
};
const avisosCertificado = {
  EXPIRING_SOON: "caduca pronto", EXPIRED: "está caducado", MISSING: "está sin entregar",
};

// `pendiente`: su fila del informe de documentación, que solo trae a quien tiene algo sin resolver
// y está en un grupo de la temporada. Fuera de los grupos la API no dice nada: "Sin datos".
export function atletaDesdeApi(a, { grupo = null, tutor = null, pendiente = null, hayInforme = true } = {}) {
  const nombre = `${a.firstName} ${a.lastName}`;
  const papel = (campo) => {
    if (!grupo || !hayInforme) return "Sin datos";
    return pendiente ? estadosPapel[pendiente[campo]] : "En regla";
  };
  const aviso = grupo && pendiente ? avisosCertificado[pendiente.medicalCertificate] : null;
  return {
    id: a.id,
    nombre,
    nombrePila: a.firstName,
    apellidos: a.lastName,
    nacimiento: a.birthDate,
    documento: a.dni ?? null,
    anio: Number(a.birthDate.slice(0, 4)),
    genero: a.gender === "FEMALE" ? "Femenino" : "Masculino",
    grupo,
    licencia: papel("licenseApplication"),
    certificado: papel("medicalCertificate"),
    avisoCertificado: aviso ? `El certificado médico de ${nombre} ${aviso}` : null,
    tutor: tutor ?? "Sin registrar",
  };
}

// Lo que se deja vacío no se manda.
const sinVacios = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v != null));

const parentescos = { Madre: "MOTHER", Padre: "FATHER", "Tutor legal": "LEGAL_GUARDIAN", Otro: "OTHER" };
// Nunca ONLINE_FORM desde aquí: registraría la IP de quien teclea, no la de quien consiente.
const evidencias = { papel: "PAPER_FORM", correo: "EMAIL" };

export const tutorHaciaApi = ({ tutor, parentesco }) => ({
  guardian: sinVacios({
    firstName: tutor.nombre, lastName: tutor.apellidos, dni: tutor.documento, email: tutor.correo, phone: tutor.telefono,
  }),
  relationship: parentescos[parentesco],
});

// El consentimiento solo va en el alta: en una edición la API lo rechaza.
export const atletaHaciaApi = (d) => ({
  firstName: d.nombrePila,
  lastName: d.apellidos,
  birthDate: d.nacimiento,
  gender: d.genero === "Femenino" ? "FEMALE" : "MALE",
  dni: d.documento || null,
  ...(d.consentimiento && {
    guardianConsent: {
      ...tutorHaciaApi(d.consentimiento),
      evidenceType: evidencias[d.consentimiento.evidencia],
      decisionDate: d.consentimiento.fecha,
      dataProcessing: d.consentimiento.datos,
      image: d.consentimiento.imagen,
    },
  }),
});

// La API no guarda archivos: solo si cada papel está en regla.
export const documentosDesdeApi = (certificado, entregas) =>
  [
    { id: "certificado", nombre: "Certificado médico", codigo: certificado.status },
    { id: "licencia", nombre: "Solicitud de licencia", codigo: entregas.LICENSE_APPLICATION },
    { id: "identidad", nombre: "Documento de identidad", codigo: entregas.IDENTITY_DOCUMENT },
  ].map(({ codigo, ...d }) => ({
    ...d,
    estado: estadosPapel[codigo] ?? "Sin datos",
    enRegla: codigo === "VALID" || codigo === "NOT_REQUIRED",
  }));

// --- Claves ---

export const claveDesdeApi = (c) => ({
  tipo: c.type === "TUTOR" ? "tutor" : "atleta",
  atleta: c.athleteId,
  clave: c.key,
  caduca: c.expiresAt,
});

// --- Noticias ---

// `content` llega sin sanear y puede traer HTML: se enseña siempre como texto.
export function parrafos(contenido) {
  let texto = contenido ?? "";
  if (/<[a-z/!][^>]*>/i.test(texto)) {
    const conSaltos = texto.replace(/<br\s*\/?>|<\/(p|div|li|h[1-6])>/gi, "\n");
    const documento = new DOMParser().parseFromString(conSaltos, "text/html");
    documento.querySelectorAll("script, style").forEach((e) => e.remove());
    texto = documento.body.textContent;
  }
  return texto.split(/\n+/).map((p) => p.trim()).filter(Boolean);
}

export function noticiaDesdeApi(n, urlApi = (ruta) => ruta) {
  const cuerpo = parrafos(n.content);
  const primero = cuerpo[0] ?? "";
  return {
    id: n.id,
    titulo: n.title,
    fecha: (n.publishedAt ?? n.createdAt).slice(0, 10),
    categoria: null,
    autor: n.authorUsername ?? "el club",
    resumen: primero.length > 180 ? `${primero.slice(0, 180).trimEnd()}…` : primero,
    cuerpo,
    imagenes: (n.imageUrls ?? []).map(urlApi),
    totalComentarios: 0,
  };
}

export const comentarioDesdeApi = (c) => ({
  id: c.id,
  noticia: c.postId,
  autor: c.authorUsername ?? "Cuenta borrada",
  texto: c.content,
  fecha: c.createdAt,
});

// --- Calendario ---

const estadosSesion = { SCHEDULED: "prevista", DONE: "celebrada", CANCELLED: "cancelada" };

export const sesionCalendarioDesdeApi = (s) => ({
  id: s.id,
  grupo: s.groupId,
  fecha: s.date,
  dia: letraDia(s.date),
  inicio: hora(s.startTime),
  fin: hora(s.endTime),
  modalidad: modalidadDe(s.modality),
  estado: estadosSesion[s.status] ?? s.status,
  motivo: s.cancellationReason ?? null,
  suelta: Boolean(s.oneOff),
});

export const cierreDesdeApi = (c) => ({
  id: c.id,
  inicio: c.startDate,
  fin: c.endDate,
  motivo: c.reason,
  modalidad: c.modality ? modalidadDe(c.modality) : null,
});

// `modalidad` null: cierra agua y seco.
export const cierreHaciaApi = (d) => ({
  startDate: d.inicio,
  endDate: d.fin,
  reason: d.motivo,
  modality: d.modalidad ? modalidadHaciaApi(d.modalidad) : null,
});

// --- Informes ---

const filaInforme = (a) => ({
  id: a.athleteId,
  nombre: a.athleteName ?? "Atleta suprimido",
  sesiones: a.sessions,
  presente: a.present,
  tarde: a.late,
  ausente: a.absent,
  justificada: a.excused,
  sinMarcar: a.unrecorded,
  tasa: a.attendanceRate,
});

// El informe del grupo y sus rachas de ausencias, juntos.
export const informeDesdeApi = (informe, rachas = []) => ({
  desde: informe.from,
  hasta: informe.to,
  sesiones: informe.sessions,
  tasa: informe.attendanceRate,
  atletas: informe.athletes.map(filaInforme).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
  // A nadie se le pasó lista: no cuentan como falta, se enseñan aparte.
  sinLista: informe.sessionsWithoutRoster.map((s) => s.date).sort(),
  rachas: rachas.map((r) => ({
    id: r.athleteId,
    nombre: r.athleteName ?? "Atleta suprimido",
    ausencias: r.consecutiveAbsences,
    ultima: r.lastAttendedOn ?? null,
  })),
});

export const pendientesDesdeApi = (p) => ({
  total: p.total,
  sesiones: [
    ...p.sessionsWithoutRoster.map((s) => ({ id: s.sessionId, fecha: s.date, grupo: s.groupName, sinMarcar: null })),
    ...p.incompleteRosters.map((s) => ({ id: s.sessionId, fecha: s.date, grupo: s.groupName, sinMarcar: s.unrecorded })),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha)),
});

// --- App del atleta ---

// Las fechas de los móviles llevan zona (UTC), a diferencia del resto: van tal cual a new Date().
export const movilDesdeApi = (m) => ({ id: m.id, nombre: m.deviceName, alta: m.createdAt, ultimoUso: m.lastSeenAt ?? null });

export const vinculoDesdeApi = (v) => ({
  id: v.athleteId,
  nombre: v.athleteFullName,
  tipo: v.type === "TUTOR" ? "tutor" : "atleta",
});

export const activacionDesdeApi = (a) => ({ codigo: a.code, caduca: a.expiresAt });
