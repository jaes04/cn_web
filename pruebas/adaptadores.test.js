import test from "node:test";
import assert from "node:assert/strict";
import {
  atletaDesdeApi, atletaHaciaApi, diasDe, documentosDesdeApi, elegirSesion, fechaIso, marcasDesdeApi, marcasHaciaApi,
  noticiaDesdeApi, semanaDesdeApi, usuarioDesdeApi,
} from "../src/api/adaptadores.js";
import { edad, necesitaConsentimiento } from "../src/dominio.js";

const sesion = (id, date, startTime, endTime, status = "SCHEDULED") => ({ id, date, startTime, endTime, status });
const ahora = new Date(2026, 11, 11, 18, 30);

test("elige la sesión en marcha y deja fuera las canceladas", () => {
  const r = elegirSesion([
    sesion("cancelada", "2026-12-11", "18:00:00", "19:00:00", "CANCELLED"),
    sesion("ya", "2026-12-11", "18:00:00", "19:30:00"),
    sesion("luego", "2026-12-11", "20:00:00", "21:00:00"),
  ], ahora);
  assert.equal(r.actual.id, "ya");
  assert.equal(r.enCurso, true);
  assert.deepEqual(r.proximas.map((s) => s.id), ["luego"]);
});

test("sin ninguna en marcha, la próxima de hoy; si no, la última", () => {
  const antes = sesion("antes", "2026-12-11", "16:00:00", "17:00:00");
  const luego = sesion("luego", "2026-12-11", "20:00:00", "21:00:00");
  assert.equal(elegirSesion([antes, luego], ahora).actual.id, "luego");
  assert.equal(elegirSesion([antes], ahora).actual.id, "antes");
});

test("nunca elige la sesión de otro día", () => {
  const r = elegirSesion([sesion("mañana", "2026-12-12", "09:00:00", "10:00:00")], ahora);
  assert.equal(r.actual, null);
  assert.equal(r.proximas.length, 1);
});

test("la fecha es la local, también de madrugada", () => {
  assert.equal(fechaIso(new Date(2026, 6, 1, 0, 30)), "2026-07-01");
});

test("la asistencia va y vuelve sin perder los que llegan tarde", () => {
  const marcas = marcasDesdeApi({ athletes: [{ athleteId: "x", status: "LATE" }, { athleteId: "y", status: null }] });
  assert.deepEqual(marcas, { x: "tarde" });
  assert.deepEqual(marcasHaciaApi(marcas), { entries: [{ athleteId: "x", status: "LATE" }] });
});

test("junta dos horarios del mismo día y enseña el domingo solo si hace falta", () => {
  const semana = semanaDesdeApi([
    { dayOfWeek: "SUNDAY", startTime: "11:00:00", endTime: "12:00:00" },
    { dayOfWeek: "SUNDAY", startTime: "09:00:00", endTime: "10:00:00" },
  ]);
  assert.deepEqual(semana, { D: "09:00–10:00 / 11:00–12:00" });
  assert.equal(diasDe({ g: semana }).length, 7);
  assert.equal(diasDe({ g: {} }).length, 6);
});

test("de quien no está en ningún grupo no se dice que esté en regla", () => {
  const ficha = { id: "x", firstName: "Ana", lastName: "Pérez", birthDate: "2015-04-17", gender: "FEMALE", dni: null };
  assert.equal(atletaDesdeApi(ficha).certificado, "Sin datos");
  assert.equal(atletaDesdeApi(ficha, { grupo: "g" }).certificado, "En regla");
  const a = atletaDesdeApi(ficha, { grupo: "g", pendiente: { medicalCertificate: "MISSING", licenseApplication: "VALID" } });
  assert.equal(a.certificado, "Pendiente");
  assert.match(a.avisoCertificado, /Ana Pérez está sin entregar/);
});

test("documentos: solo el estado", () => {
  const d = documentosDesdeApi({ status: "EXPIRED" }, { LICENSE_APPLICATION: "VALID", IDENTITY_DOCUMENT: "NOT_REQUIRED" });
  assert.deepEqual(d.map((x) => [x.estado, x.enRegla]), [["Caducado", false], ["En regla", true], ["No aplica", true]]);
});

test("el perfil sale de los roles", () => {
  const u = (roles) => usuarioDesdeApi({ id: "1", username: "x", email: "x@example.com", roles });
  assert.equal(u(["ROLE_USER", "ROLE_TECHNICAL_STAFF"]).perfil, "tecnico");
  assert.equal(u(["ROLE_USER"]).perfil, "familia");
  assert.equal(u(["ROLE_EDITOR"]).perfil, "familia");
});

test("noticia: párrafos y resumen del principio", () => {
  const n = noticiaDesdeApi({ id: "1", title: "T", content: "Uno.\n\nDos.", publishedAt: "2026-12-01T10:00:00", createdAt: "2026-11-01T10:00:00" });
  assert.deepEqual(n.cuerpo, ["Uno.", "Dos."]);
  assert.equal(n.resumen, "Uno.");
  assert.equal(n.fecha, "2026-12-01");
  assert.deepEqual(n.imagenes, []);
  const conFoto = noticiaDesdeApi({ id: "1", title: "T", content: "", createdAt: "2026-11-01T10:00:00", imageUrls: ["/i.png"] }, (r) => `http://api${r}`);
  assert.deepEqual(conFoto.imagenes, ["http://api/i.png"]);
});

test("la edad cuenta el cumpleaños, no solo el año", () => {
  const hoy = new Date(2026, 11, 11);
  assert.equal(edad("2012-12-11", hoy), 14);
  assert.equal(edad("2012-12-12", hoy), 13);
  assert.equal(necesitaConsentimiento("1990-01-01"), false);
});

test("alta de un menor de 14: consentimiento completo, también con un no a la imagen", () => {
  const datos = {
    nombrePila: "Ana", apellidos: "Pérez", nacimiento: "2018-04-17", genero: "Femenino", documento: "",
    consentimiento: {
      tutor: { nombre: "Marta", apellidos: "Gil", documento: "12345678Z", correo: "m@example.com", telefono: "" },
      parentesco: "Madre", evidencia: "papel", fecha: "2026-12-01", datos: true, imagen: false,
    },
  };
  assert.deepEqual(atletaHaciaApi(datos), {
    firstName: "Ana", lastName: "Pérez", birthDate: "2018-04-17", gender: "FEMALE", dni: null,
    guardianConsent: {
      guardian: { firstName: "Marta", lastName: "Gil", dni: "12345678Z", email: "m@example.com" },
      relationship: "MOTHER", evidenceType: "PAPER_FORM", decisionDate: "2026-12-01", dataProcessing: true, image: false,
    },
  });
  assert.equal("guardianConsent" in atletaHaciaApi({ ...datos, consentimiento: undefined }), false);
});
