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
