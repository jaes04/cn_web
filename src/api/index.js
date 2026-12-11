import { repositorioSimulado } from "./simulado.js";
import { repositorioApi } from "./cliente.js";

export const modo = import.meta.env.VITE_MODO === "api" ? "api" : "demo";

// Un único punto de entrada. Las pantallas importan `repo`, nunca fetch directo.
export const repo = modo === "api" ? repositorioApi : repositorioSimulado;
