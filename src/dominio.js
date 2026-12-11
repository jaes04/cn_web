// Reglas pequeñas del dominio, en un solo sitio para que no se dupliquen en las pantallas.
const ANIO_TEMPORADA = 2026;

export const categoria = (anio) => {
  const edad = ANIO_TEMPORADA - anio;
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

// Avisa cuando el certificado caduca dentro de los próximos tres meses.
export const certificadoPronto = (cert) => ["10/2026", "11/2026", "12/2026"].includes(cert);

// Las altas de atletas y tutores solo las hace el cuerpo técnico.
export const esCuerpoTecnico = (usuario) => usuario?.perfil === "tecnico";

export const nombreGrupo =(grupos, id) => grupos.find((g) => g.id === id)?.nombre ?? "";

// presente -> ausente -> justificada -> tarde -> sin marcar
export const siguienteEstado = { undefined: "presente", presente: "ausente", ausente: "justificada", justificada: "tarde", tarde: undefined };

// El mínimo de la API; el resto de motivos los da ella en su mensaje.
export const CONTRASENA_MINIMA = 12;
