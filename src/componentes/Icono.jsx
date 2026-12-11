import { imagen } from "../club.js";

// Icono del menú, de la carpeta del club. Toma el color del texto.
export default function Icono({ nombre }) {
  const url = imagen(`menu/${nombre}`);
  return url ? <span className="icono" style={{ "--dibujo": `url("${url}")` }} aria-hidden="true" /> : null;
}
