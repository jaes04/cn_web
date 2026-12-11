import { imagen } from "../club.js";

// El nombre del club va siempre al lado: el escudo es decorativo.
export default function Escudo() {
  const url = imagen("escudo");
  return url ? <img className="escudo" src={url} alt="" /> : null;
}
