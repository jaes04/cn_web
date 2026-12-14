// Reglas pequeñas del dominio, en un solo sitio para que no se dupliquen en las pantallas.
// La temporada empieza en septiembre: en marzo de 2027 todavía es la 2026/27.
export const anioTemporada = (hoy = new Date()) => (hoy.getMonth() >= 8 ? hoy.getFullYear() : hoy.getFullYear() - 1);

export const categoria = (anio) => {
  const edad = anioTemporada() - anio;
  if (edad >= 25) return "Máster";
  if (edad >= 17) return "Absoluta";
  if (edad >= 15) return "Júnior";
  if (edad >= 13) return "Infantil";
  if (edad >= 11) return "Alevín";
  return "Benjamín";
};

// De menor a mayor edad, para ordenar los filtros.
export const categorias = ["Benjamín", "Alevín", "Infantil", "Júnior", "Absoluta", "Máster"];

export const generos = ["Femenino", "Masculino"];

// Años cumplidos hoy. `nacimiento`: "2015-04-17".
export const edad = (nacimiento, hoy = new Date()) => {
  const [anio, mes, dia] = nacimiento.split("-").map(Number);
  const cumplidos = hoy.getFullYear() - anio;
  const sinCumplir = hoy.getMonth() + 1 < mes || (hoy.getMonth() + 1 === mes && hoy.getDate() < dia);
  return sinCumplir ? cumplidos - 1 : cumplidos;
};

export const esMenor = (nacimiento) => edad(nacimiento) < 18;

// Por debajo de los 14 años consiente el tutor (LOPDGDD, art. 7): sin él no hay alta.
export const necesitaConsentimiento = (nacimiento) => edad(nacimiento) < 14;

// Avisa cuando el certificado ("MM/AAAA") ya ha caducado o caduca en los próximos tres meses.
export const certificadoPronto = (cert, hoy = new Date()) => {
  const [, mes, anio] = /^(\d{2})\/(\d{4})$/.exec(cert) ?? [];
  if (!mes) return false;
  return anio * 12 + Number(mes) - (hoy.getFullYear() * 12 + hoy.getMonth() + 1) <= 3;
};

// Las altas de atletas y tutores solo las hace el cuerpo técnico.
export const esCuerpoTecnico = (usuario) => usuario?.perfil === "tecnico";

export const nombreGrupo =(grupos, id) => grupos.find((g) => g.id === id)?.nombre ?? "";

// presente -> ausente -> justificada -> tarde -> sin marcar
export const siguienteEstado = { undefined: "presente", presente: "ausente", ausente: "justificada", justificada: "tarde", tarde: undefined };

// El mínimo de la API; el resto de motivos los da ella en su mensaje.
export const CONTRASENA_MINIMA = 12;

// --- Bloque 3: temporadas, grupos, calendario e informes ---

// Los enumerados de la API, con el texto que se enseña. Los usan los formularios y los dos repositorios.
export const categoriasGrupo = {
  PREBENJAMIN: "Prebenjamín", BENJAMIN: "Benjamín", ALEVIN: "Alevín", INFANTIL: "Infantil",
  JUNIOR: "Júnior", ABSOLUTO: "Absoluto", MASTER: "Máster",
};
export const nivelesGrupo = { INICIACION: "Iniciación", PERFECCIONAMIENTO: "Perfeccionamiento", COMPETICION: "Competición" };

// Sin texto libre: la API no tiene dónde guardarlo (contratos-api §3).
export const motivosCancelacion = {
  HOLIDAY: "Festivo", POOL_CLOSURE: "Cierre de la piscina", WEATHER: "Meteorología",
  COACH_UNAVAILABLE: "Sin técnico disponible", COMPETITION: "Competición", OTHER: "Otro motivo",
};

export const modalidades = { agua: "Agua", seco: "Seco" };

// Lunes primero, como en la piscina.
export const diasSemana = ["L", "M", "X", "J", "V", "S", "D"];
export const nombresDia = { L: "Lunes", M: "Martes", X: "Miércoles", J: "Jueves", V: "Viernes", S: "Sábado", D: "Domingo" };

const dos = (n) => String(n).padStart(2, "0");
// "2026-12-14" en hora local; toISOString daría el día anterior de madrugada.
export const fechaIso = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const deIso = (iso) => new Date(`${iso}T12:00`);
export const sumarDias = (iso, n) => {
  const d = deIso(iso);
  d.setDate(d.getDate() + n);
  return fechaIso(d);
};
// Letra del día de una fecha: "2026-12-14" -> "L".
export const letraDia = (iso) => diasSemana[(deIso(iso).getDay() + 6) % 7];

// "2026/2027" de la temporada que empieza ese año.
export const nombreTemporada = (anio) => `${anio}/${anio + 1}`;

// 0.8254 -> "83 %". Sin sesiones la API manda null.
export const porcentaje = (tasa) => (tasa == null ? "—" : `${Math.round(tasa * 100)} %`);

// Las semanas (de lunes a domingo) que cubren un mes. `mes`: "2026-12".
export function semanasDelMes(mes) {
  const primero = deIso(`${mes}-01`);
  const inicio = sumarDias(`${mes}-01`, -((primero.getDay() + 6) % 7));
  const semanas = [];
  for (let dia = inicio; dia.slice(0, 7) <= mes; ) {
    const semana = Array.from({ length: 7 }, (_, i) => sumarDias(dia, i));
    semanas.push(semana);
    dia = sumarDias(dia, 7);
  }
  return semanas;
}

// Un cierre afecta a una fecha si cae entre sus dos días, ambos incluidos.
export const cierreDe = (cierres, fecha) => cierres.find((c) => c.inicio <= fecha && fecha <= c.fin) ?? null;
