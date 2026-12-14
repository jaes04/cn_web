import test from "node:test";
import assert from "node:assert/strict";
import { semanasDelMes, letraDia, cierreDe, porcentaje, sumarDias } from "../src/dominio.js";
import {
  grupoHaciaApi, horarioDesdeApi, horarioHaciaApi, sesionCalendarioDesdeApi, cierreHaciaApi, informeDesdeApi, pendientesDesdeApi, vinculoDesdeApi,
} from "../src/api/adaptadores.js";
import { temporadasIniciales, cierresIniciales, horariosDesdeSemana, generarSesiones, informeDemo, csvDemo } from "../src/datos/calendario.js";
import { grupos, horarios } from "../src/datos/grupos.js";
import { atletas } from "../src/datos/atletas.js";

test("el mes se pinta en semanas de lunes a domingo", () => {
  const semanas = semanasDelMes("2026-12");
  assert.equal(semanas[0][0], "2026-11-30");
  assert.equal(semanas.at(-1)[6], "2027-01-03");
  assert.ok(semanas.every((s) => s.length === 7 && letraDia(s[0]) === "L"));
  assert.equal(sumarDias("2026-12-31", 1), "2027-01-01");
});

test("un cierre incluye sus dos días", () => {
  const cierres = [{ id: "c", inicio: "2026-12-24", fin: "2026-12-26" }];
  assert.equal(cierreDe(cierres, "2026-12-26")?.id, "c");
  assert.equal(cierreDe(cierres, "2026-12-27"), null);
  assert.equal(porcentaje(0.8254), "83 %");
  assert.equal(porcentaje(null), "—");
});

test("grupo, horario y cierre van a la API con sus nombres", () => {
  const grupo = grupoHaciaApi({ nombre: " Grupo 6 ", categoria: "ALEVIN", codigoNivel: "INICIACION", plazas: "", tecnicoId: "", ayudantes: [] }, "t1");
  assert.deepEqual(grupo, { seasonId: "t1", name: "Grupo 6", category: "ALEVIN", level: "INICIACION", maxSlots: null, coachId: null, assistantCoachIds: [] });
  const horario = horarioHaciaApi({ dia: "X", inicio: "18:00", fin: "19:30", modalidad: "seco", desde: "2026-09-15", hasta: "" });
  assert.deepEqual(horario, { dayOfWeek: "WEDNESDAY", startTime: "18:00:00", endTime: "19:30:00", modality: "DRYLAND", validFrom: "2026-09-15", validUntil: null });
  assert.deepEqual(horarioDesdeApi({ id: "h", ...horario }), { id: "h", dia: "X", inicio: "18:00", fin: "19:30", modalidad: "seco", desde: "2026-09-15", hasta: null });
  assert.equal(cierreHaciaApi({ inicio: "2026-12-08", fin: "2026-12-08", motivo: "HOLIDAY", modalidad: "" }).modality, null);
});

test("sesiones, informes y vínculos de la API", () => {
  const sesion = sesionCalendarioDesdeApi({
    id: "s", groupId: "g", date: "2026-12-14", startTime: "18:00:00", endTime: "19:00:00", modality: "SWIMMING", status: "CANCELLED", cancellationReason: "HOLIDAY", oneOff: false,
  });
  assert.equal(sesion.estado, "cancelada");
  assert.equal(sesion.dia, "L");
  const informe = informeDesdeApi(
    {
      from: "2026-09-01", to: "2026-12-14", sessions: 20, attendanceRate: 0.85,
      athletes: [{ athleteId: "a", athleteName: null, sessions: 20, present: 16, late: 1, absent: 2, excused: 1, unrecorded: 0, attendanceRate: 0.85 }],
      sessionsWithoutRoster: [{ date: "2026-10-02" }],
    },
    [{ athleteId: "a", athleteName: null, consecutiveAbsences: 4, lastAttendedOn: null }]
  );
  assert.equal(informe.atletas[0].nombre, "Atleta suprimido");
  assert.deepEqual(informe.sinLista, ["2026-10-02"]);
  assert.equal(informe.rachas[0].ausencias, 4);
  const pendientes = pendientesDesdeApi({
    total: 2,
    sessionsWithoutRoster: [{ sessionId: "1", date: "2026-12-01", groupName: "G1" }],
    incompleteRosters: [{ sessionId: "2", date: "2026-12-03", groupName: "G2", unrecorded: 2 }],
  });
  assert.deepEqual(pendientes.sesiones.map((s) => s.id), ["2", "1"]);
  assert.deepEqual(vinculoDesdeApi({ athleteId: "a", athleteFullName: "Ana Pérez", type: "TUTOR" }), { id: "a", nombre: "Ana Pérez", tipo: "tutor" });
});

test("la demo genera sesiones, cancela los festivos y saca informes creíbles", () => {
  const hoy = new Date(2026, 11, 14);
  const [temporada] = temporadasIniciales(hoy);
  const cierres = cierresIniciales(hoy);
  const sesiones = generarSesiones({
    grupos, horarios: horariosDesdeSemana(horarios, temporada.inicio), temporada, desde: "2026-11-30", hasta: "2027-01-03", cierres, hoy: "2026-12-14",
  });
  // El 8 de diciembre es festivo: nada se celebra.
  const dia8 = sesiones.filter((s) => s.fecha === "2026-12-08");
  assert.ok(dia8.length > 0 && dia8.every((s) => s.estado === "cancelada" && s.motivo === "HOLIDAY"));
  assert.ok(sesiones.some((s) => s.estado === "celebrada") && sesiones.some((s) => s.estado === "prevista"));
  // Nunca hay sesiones en domingo con estos horarios.
  assert.ok(sesiones.every((s) => s.dia !== "D"));

  const todas = generarSesiones({
    grupos, horarios: horariosDesdeSemana(horarios, temporada.inicio), temporada, desde: temporada.inicio, hasta: "2026-12-13", cierres, hoy: "2026-12-14",
  });
  const informe = informeDemo({ sesiones: todas.filter((s) => s.grupo === "g2"), atletas: atletas.filter((a) => a.grupo === "g2"), desde: temporada.inicio, hasta: "2026-12-13" });
  assert.ok(informe.tasa > 0.6 && informe.tasa < 0.95);
  assert.ok(informe.rachas.length > 0, "alguien lleva varias faltas seguidas");
  const csv = csvDemo(informe, "Grupo 2");
  assert.ok(csv.startsWith("﻿Grupo;Atleta;"));
  assert.match(csv, /;\d+,\d{2}\r\n/);
});
