// Temporadas, sesiones, cierres e informes de la demo. Todo sale de hoy y de los horarios, así que
// la demo no envejece. Funciones puras: el estado (lo que se cancela, se borra o se crea) vive en simulado.js.
import { anioTemporada, nombreTemporada, fechaIso, sumarDias, letraDia, cierreDe } from "../dominio.js";

export const temporadasIniciales = (hoy = new Date()) => {
  const anio = anioTemporada(hoy);
  return [
    { id: "t-actual", nombre: nombreTemporada(anio), inicio: `${anio}-09-01`, fin: `${anio + 1}-08-31`, activa: true },
    { id: "t-anterior", nombre: nombreTemporada(anio - 1), inicio: `${anio - 1}-09-01`, fin: `${anio}-08-31`, activa: false },
  ];
};

// Festivos de la temporada activa: siempre hay alguno que enseñar en diciembre y enero.
export const cierresIniciales = (hoy = new Date()) => {
  const anio = anioTemporada(hoy);
  return [
    { id: "c1", inicio: `${anio}-10-12`, fin: `${anio}-10-12`, motivo: "HOLIDAY", modalidad: null },
    { id: "c2", inicio: `${anio}-12-08`, fin: `${anio}-12-08`, motivo: "HOLIDAY", modalidad: null },
    { id: "c3", inicio: `${anio}-12-24`, fin: `${anio}-12-26`, motivo: "POOL_CLOSURE", modalidad: null },
    { id: "c4", inicio: `${anio + 1}-01-01`, fin: `${anio + 1}-01-01`, motivo: "HOLIDAY", modalidad: null },
    { id: "c5", inicio: `${anio + 1}-01-06`, fin: `${anio + 1}-01-06`, motivo: "HOLIDAY", modalidad: null },
  ];
};

// "18:30–20:00" de los datos -> horarios con id, como los de la API.
export const horariosDesdeSemana = (semanas, desde) =>
  Object.fromEntries(
    Object.entries(semanas).map(([grupo, semana]) => [
      grupo,
      Object.entries(semana).map(([dia, franja]) => {
        const [inicio, fin] = franja.split("–");
        return { id: `${grupo}-${dia}-${inicio}`, dia, inicio, fin, modalidad: "agua", desde, hasta: null };
      }),
    ])
  );

// Lo que el calendario enseña: el estado que se ha tocado a mano manda; si no, un cierre la cancela;
// si no, celebrada o prevista según la fecha.
export function generarSesiones({ grupos, horarios, temporada, desde, hasta, cierres, cambios = {}, hoy = fechaIso(new Date()) }) {
  const sesiones = [];
  const inicio = desde > temporada.inicio ? desde : temporada.inicio;
  const fin = hasta < temporada.fin ? hasta : temporada.fin;
  for (let fecha = inicio; fecha <= fin; fecha = sumarDias(fecha, 1)) {
    const dia = letraDia(fecha);
    grupos.forEach((g) => {
      (horarios[g.id] ?? [])
        .filter((h) => h.dia === dia && h.desde <= fecha && (!h.hasta || fecha <= h.hasta))
        .forEach((h) => {
          const id = `${g.id}_${fecha}_${h.inicio}`;
          const cierre = cierreDe(cierres.filter((c) => !c.modalidad || c.modalidad === h.modalidad), fecha);
          const base = cierre
            ? { estado: "cancelada", motivo: cierre.motivo }
            : { estado: fecha < hoy ? "celebrada" : "prevista", motivo: null };
          sesiones.push({ id, grupo: g.id, fecha, dia, inicio: h.inicio, fin: h.fin, modalidad: h.modalidad, suelta: false, ...base, ...cambios[id] });
        });
    });
  }
  return sesiones.sort((a, b) => `${a.fecha}${a.inicio}`.localeCompare(`${b.fecha}${b.inicio}`));
}

// Un número estable a partir de un texto: la misma demo da siempre los mismos informes.
const huella = (texto) => [...texto].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// A una de cada diecisiete sesiones nadie le pasó lista.
export const sinPasarLista = (sesion) => huella(`${sesion.grupo}${sesion.fecha}`) % 17 === 0;

// Hay quien lleva cuatro sesiones sin venir: para que las rachas tengan algo que enseñar.
const enRacha = (atleta) => atleta.id % 7 === 2;

function marcaDe(atleta, sesion, ultimas) {
  if (enRacha(atleta) && ultimas.includes(sesion.id)) return "ausente";
  const n = huella(`${atleta.id}${sesion.fecha}`) % 100;
  if (n < 76) return "presente";
  if (n < 83) return "tarde";
  if (n < 92) return "ausente";
  if (n < 97) return "justificada";
  return null;
}

// Lo mismo que GET /reports/attendance/group y /gaps, con las sesiones celebradas del rango.
export function informeDemo({ sesiones, atletas, desde, hasta }) {
  const celebradas = sesiones.filter((s) => s.estado === "celebrada" && s.fecha >= desde && s.fecha <= hasta);
  const conLista = celebradas.filter((s) => !sinPasarLista(s));
  const ultimas = conLista.slice(-4).map((s) => s.id);

  const filas = atletas.map((a) => {
    const marcas = conLista.map((s) => marcaDe(a, s, ultimas));
    const cuenta = (m) => marcas.filter((x) => x === m).length;
    const fila = {
      id: a.id, nombre: a.nombre, sesiones: marcas.length,
      presente: cuenta("presente"), tarde: cuenta("tarde"), ausente: cuenta("ausente"),
      justificada: cuenta("justificada"), sinMarcar: cuenta(null),
    };
    fila.tasa = fila.sesiones ? Math.round(((fila.presente + fila.tarde) / fila.sesiones) * 10000) / 10000 : null;
    // Ausencias seguidas al final del rango, y la última vez que vino.
    let seguidas = 0;
    for (let i = marcas.length - 1; i >= 0 && (marcas[i] === "ausente" || marcas[i] === null); i -= 1) seguidas += 1;
    const ultimaVez = conLista.findLast((s, i) => marcas[i] === "presente" || marcas[i] === "tarde");
    return { fila, seguidas, ultima: ultimaVez?.fecha ?? null };
  });

  const posibles = filas.reduce((t, { fila }) => t + fila.sesiones, 0);
  const vino = filas.reduce((t, { fila }) => t + fila.presente + fila.tarde, 0);
  return {
    desde, hasta,
    sesiones: conLista.length,
    tasa: posibles ? Math.round((vino / posibles) * 10000) / 10000 : null,
    atletas: filas.map(({ fila }) => fila).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
    sinLista: celebradas.filter(sinPasarLista).map((s) => s.fecha),
    rachas: filas
      .filter(({ seguidas }) => seguidas >= 3)
      .map(({ fila, seguidas, ultima }) => ({ id: fila.id, nombre: fila.nombre, ausencias: seguidas, ultima })),
  };
}

// El CSV de la API: separador ";", coma decimal y BOM, para Excel en español.
export function csvDemo(informe, grupo) {
  const cabecera = ["Grupo", "Atleta", "Sesiones", "Presente", "Tarde", "Ausente", "Justificada", "Sin marcar", "Asistencia (%)"];
  const filas = informe.atletas.map((a) => [
    grupo, a.nombre, a.sesiones, a.presente, a.tarde, a.ausente, a.justificada, a.sinMarcar,
    a.tasa == null ? "" : (a.tasa * 100).toFixed(2).replace(".", ","),
  ]);
  return `﻿${[cabecera, ...filas].map((f) => f.join(";")).join("\r\n")}\r\n`;
}
