// `tecnicoId`: uno de los técnicos de abajo. `categoria` y `codigoNivel`: los enumerados de la API.
export const tecnicos = [
  { id: "u1", nombre: "Marta Ibáñez" },
  { id: "u2", nombre: "Diego Serrano" },
  { id: "u3", nombre: "Nuria Cano" },
];

export const grupos = [
  { id: "g1", nombre: "Grupo 1", categoria: "ABSOLUTO", codigoNivel: "COMPETICION", plazas: 12, tecnicoId: "u1", ayudantes: [] },
  { id: "g2", nombre: "Grupo 2", categoria: "INFANTIL", codigoNivel: "COMPETICION", plazas: 14, tecnicoId: "u1", ayudantes: ["u2"] },
  { id: "g3", nombre: "Grupo 3", categoria: "ALEVIN", codigoNivel: "INICIACION", plazas: 12, tecnicoId: "u2", ayudantes: [] },
  { id: "g4", nombre: "Grupo 4", categoria: "BENJAMIN", codigoNivel: "INICIACION", plazas: 10, tecnicoId: "u2", ayudantes: [] },
  { id: "g5", nombre: "Grupo 5", categoria: "MASTER", codigoNivel: "PERFECCIONAMIENTO", plazas: null, tecnicoId: "u3", ayudantes: [] },
];

export const dias = ["L", "M", "X", "J", "V", "S"];

export const horarios = {
  g1: { L: "18:30–20:30", X: "18:30–20:30", V: "18:30–20:30", S: "09:00–11:00" },
  g2: { L: "18:30–20:00", M: "18:30–20:00", X: "18:30–20:00", J: "18:30–20:00", V: "18:30–20:00", S: "09:00–10:30" },
  g3: { M: "17:30–19:00", J: "17:30–19:00", S: "10:00–11:30" },
  g4: { M: "17:00–18:00", J: "17:00–18:00" },
  g5: { L: "21:00–22:30", X: "21:00–22:30" },
};
