export const grupos = [
  { id: "g1", nombre: "Grupo 1", descripcion: "Absoluto", tecnico: "Marta Ibáñez", nivel: "Competición" },
  { id: "g2", nombre: "Grupo 2", descripcion: "Infantil", tecnico: "Marta Ibáñez", nivel: "Competición" },
  { id: "g3", nombre: "Grupo 3", descripcion: "Alevín", tecnico: "Diego Serrano", nivel: "Iniciación" },
  { id: "g4", nombre: "Grupo 4", descripcion: "Benjamín", tecnico: "Diego Serrano", nivel: "Escuela" },
  { id: "g5", nombre: "Grupo 5", descripcion: "Máster", tecnico: "Nuria Cano", nivel: "Adultos" },
];

export const dias = ["L", "M", "X", "J", "V", "S"];

export const horarios = {
  g1: { L: "18:30–20:30", X: "18:30–20:30", V: "18:30–20:30", S: "09:00–11:00" },
  g2: { L: "18:30–20:00", M: "18:30–20:00", X: "18:30–20:00", J: "18:30–20:00", V: "18:30–20:00", S: "09:00–10:30" },
  g3: { M: "17:30–19:00", J: "17:30–19:00", S: "10:00–11:30" },
  g4: { M: "17:00–18:00", J: "17:00–18:00" },
  g5: { L: "21:00–22:30", X: "21:00–22:30" },
};
