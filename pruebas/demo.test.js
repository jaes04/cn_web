import test from "node:test";
import assert from "node:assert/strict";
import { anioTemporada, certificadoPronto } from "../src/dominio.js";
import { dentroDeMeses, haceDias } from "../src/datos/fechas.js";
import { proximasDe, sesionDe } from "../src/datos/sesiones.js";
import { atletas } from "../src/datos/atletas.js";
import { cabeceras } from "../cabeceras.js";

test("la temporada cambia en septiembre", () => {
  assert.equal(anioTemporada(new Date(2027, 7, 31)), 2026);
  assert.equal(anioTemporada(new Date(2027, 8, 1)), 2027);
});

test("el certificado avisa caducado o a tres meses, también al cambiar de año", () => {
  const hoy = new Date(2026, 11, 11);
  assert.equal(certificadoPronto("11/2026", hoy), true);
  assert.equal(certificadoPronto("03/2027", hoy), true);
  assert.equal(certificadoPronto("04/2027", hoy), false);
  assert.equal(certificadoPronto("Sin entregar", hoy), false);
});

test("las fechas de la demo salen de hoy", () => {
  assert.equal(haceDias(3, new Date(2027, 0, 2)), "2026-12-30");
  assert.equal(dentroDeMeses(2, new Date(2026, 11, 31)), "02/2027");
  assert.equal(sesionDe(new Date(2026, 8, 14)).dia, "Lunes, 14 de septiembre");
  // Siempre hay avisos que enseñar, sin que todos lo sean.
  const avisos = atletas.filter((a) => certificadoPronto(a.certificado)).length;
  assert.ok(avisos > 0 && avisos < atletas.length);
});

test("la demo tiene sesión y próximas cualquier día de la semana", () => {
  for (let d = 7; d < 14; d++) {
    const hoy = new Date(2026, 11, d);
    assert.match(sesionDe(hoy).hora, /^\d\d:\d\d–/);
    assert.equal(proximasDe(hoy).length, 3);
  }
  assert.deepEqual(proximasDe(new Date(2026, 11, 7)).map((s) => `${s.dia} ${s.hora} ${s.grupo}`), [
    "Hoy 21:00 g5", "Martes 17:00 g4", "Martes 17:30 g3",
  ]);
});

test("la web solo puede conectarse a sí misma y a su API", () => {
  assert.match(cabeceras(), /connect-src 'self';/);
  assert.match(cabeceras("https://api.example.com/api/v1"), /connect-src 'self' https:\/\/api\.example\.com;/);
});
