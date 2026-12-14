import { horarios } from "./grupos.js";

const letras = ["D", "L", "M", "X", "J", "V", "S"];
const notas = { g1: "Series de fondo", g3: "Test de 400", g5: "Cierra Nuria" };
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const nombreDia = (d, opciones) => mayuscula(d.toLocaleDateString("es-ES", opciones));

// En la demo el Grupo 2 siempre está en el agua, sea el día que sea y la hora que sea.
const GRUPO = "g2";
const horaDe = (hoy) => horarios[GRUPO][letras[hoy.getDay()]] ?? horarios[GRUPO].L;

export const sesionDe = (hoy = new Date()) => ({
  id: "demo",
  grupo: GRUPO,
  hora: horaDe(hoy),
  piscina: "Piscina Municipal Norte",
  dia: nombreDia(hoy, { weekday: "long", day: "numeric", month: "long" }),
});

// Las tres siguientes de los demás grupos, según sus horarios.
export function proximasDe(hoy = new Date()) {
  const todas = [];
  for (let n = 0; n < 7; n++) {
    const dia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n);
    Object.entries(horarios).forEach(([grupo, semana]) => {
      const inicio = semana[letras[dia.getDay()]]?.slice(0, 5);
      if (!inicio || grupo === GRUPO || (n === 0 && inicio <= horaDe(hoy).slice(0, 5))) return;
      todas.push({ n, grupo, hora: inicio, dia: n === 0 ? "Hoy" : nombreDia(dia, { weekday: "long" }), nota: notas[grupo] ?? "" });
    });
  }
  return todas
    .sort((a, b) => a.n - b.n || a.hora.localeCompare(b.hora))
    .slice(0, 3)
    .map(({ n, ...sesion }) => sesion);
}

// Estado de partida para que la demo no arranque con la lista vacía.
export const asistenciaInicial = { 6: "presente", 7: "ausente", 10: "presente" };
