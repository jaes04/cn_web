import { club as elegido } from "../club.js";
import { anioTemporada } from "../dominio.js";

// Cada club tiene su propio dominio: aquí no hay selector, solo el de este despliegue.
export const club = { id: 1, ...elegido, temporada: `${anioTemporada()}/${String(anioTemporada() + 1).slice(2)}` };
