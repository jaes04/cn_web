// El club de este despliegue: su carpeta en clubes/, que elige VITE_CLUB.
export { club } from "@club/club.js";

const archivos = import.meta.glob("@club/imagenes/**/*.{svg,png,webp}", { eager: true, query: "?url", import: "default" });

// imagen("menu/panel") -> su dirección, sea .svg, .png o .webp. Si no está, undefined.
export const imagen = (nombre) =>
  Object.entries(archivos).find(([ruta]) => ruta.replace(/\.\w+$/, "").endsWith(`/imagenes/${nombre}`))?.[1];
