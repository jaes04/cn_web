import test from "node:test";
import assert from "node:assert/strict";
import { crearAlmacenTokens, crearRenovador } from "../src/api/sesion.js";

const viejos = { acceso: "a1", refresco: "r1" };
const nuevos = { acceso: "a2", refresco: "r2" };

function montar(pedirRefresco, inicial = viejos) {
  let guardados = inicial;
  const guardar = (t) => { guardados = t; };
  return { renovar: crearRenovador({ leer: () => guardados, guardar, pedirRefresco }), guardar, ver: () => guardados };
}

test("renueva y guarda el par nuevo", async () => {
  const s = montar(async () => nuevos);
  assert.equal(await s.renovar("a1"), true);
  assert.deepEqual(s.ver(), nuevos);
});

test("si otra pestaña ya renovó, no gasta el refresh token", async () => {
  const s = montar(() => assert.fail("no debía pedir"), nuevos);
  assert.equal(await s.renovar("a1"), true);
});

test("un fallo de red no cierra la sesión", async () => {
  const s = montar(async () => { throw Object.assign(new Error("red"), { estado: 0 }); });
  await assert.rejects(s.renovar("a1"), /red/);
  assert.deepEqual(s.ver(), viejos);
});

test("un rechazo del servidor sí la cierra", async () => {
  for (const estado of [401, 403]) {
    const s = montar(async () => { throw Object.assign(new Error("no"), { estado }); });
    assert.equal(await s.renovar("a1"), false);
    assert.equal(s.ver(), null);
  }
});

test("no resucita una sesión cerrada mientras renovaba", async () => {
  const s = montar(async () => { s.guardar(null); return nuevos; });
  assert.equal(await s.renovar("a1"), false);
  assert.equal(s.ver(), null);
});

test("sin localStorage la sesión vive en memoria", () => {
  const a = crearAlmacenTokens(null, "k");
  a.guardar(viejos);
  assert.deepEqual(a.leer(), viejos);
});
