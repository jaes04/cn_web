// Documentos de ejemplo. Se derivan de cada atleta para que las altas nuevas también tengan los suyos.
// Del certificado médico no hay documento a propósito: del informe solo consta la fecha de validez.
import { categoria, esMenor } from "../dominio.js";

export const documentosDe = (atleta) => {
  const docs = [
    { clave: "inscripcion", nombre: "Hoja de inscripción 2026/27", fecha: "01/09/2026", entregado: true },
  ];
  if (esMenor(atleta.anio)) {
    docs.push({ clave: "consentimiento", nombre: "Consentimiento del tutor legal", fecha: "01/09/2026", entregado: Boolean(atleta.tutor) });
  }
  // Una de cada tres familias todavía no ha devuelto la autorización firmada.
  docs.push({ clave: "imagen", nombre: "Autorización de uso de imagen", fecha: "01/09/2026", entregado: atleta.id % 3 !== 0 });
  if (atleta.licencia !== "No aplica") {
    docs.push({ clave: "licencia", nombre: "Licencia federativa", fecha: "08/09/2026", entregado: atleta.licencia === "Tramitada" });
  }
  return docs.map(({ entregado, fecha, ...d }) => ({
    ...d,
    id: `${atleta.id}-${d.clave}`,
    atleta: atleta.id,
    estado: entregado ? "Entregado" : "Pendiente",
    fecha: entregado ? fecha : null,
  }));
};

// Los nombres de las altas los teclea alguien: se escapan antes de meterlos en el HTML.
const escapar = (texto) =>
  String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const cuerpos = {
  inscripcion: (a, club, grupo) => `
    <p>Datos de la inscripción en <strong>${escapar(club.nombre)}</strong> para la temporada ${escapar(club.temporada)}.</p>
    <dl>
      <dt>Atleta</dt><dd>${escapar(a.nombre)}</dd>
      <dt>Año de nacimiento</dt><dd>${a.anio}</dd>
      <dt>Categoría</dt><dd>${categoria(a.anio)}</dd>
      <dt>Grupo</dt><dd>${escapar(grupo)}</dd>
    </dl>`,
  consentimiento: (a) => `
    <p><strong>${escapar(a.tutor)}</strong>, como tutor legal de <strong>${escapar(a.nombre)}</strong>, consiente que el club
    trate sus datos para gestionar la inscripción, los entrenamientos y las competiciones.</p>
    <p>Del certificado médico solo se registra la fecha de validez; el informe no se guarda.</p>`,
  imagen: (a) => `
    <p>Se autoriza la publicación de fotografías y vídeos de <strong>${escapar(a.nombre)}</strong> tomados en
    entrenamientos y competiciones, en la web y los canales del club.</p>
    <p>La autorización puede retirarse en cualquier momento comunicándolo al club.</p>`,
  licencia: (a, club) => `
    <dl>
      <dt>Titular</dt><dd>${escapar(a.nombre)}</dd>
      <dt>Club</dt><dd>${escapar(club.nombre)}</dd>
      <dt>Número</dt><dd>GU-2026-${String(a.id).padStart(4, "0")}</dd>
      <dt>Válida</dt><dd>Temporada ${escapar(club.temporada)}</dd>
    </dl>`,
};

// Página que hace de archivo en modo demo. Colores copiados de tokens.css: las variables no llegan al iframe.
export const archivoDeEjemplo = (documento, atleta, club, grupo) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>${escapar(documento.nombre)}</title>
<style>
  body { margin: 0; padding: 36px 40px; font: 15px/1.55 ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif; color: #16303C; background: #fff; position: relative; overflow: hidden; }
  body::after { content: "DOCUMENTO DE EJEMPLO"; position: fixed; top: 45%; left: 50%; transform: translate(-50%, -50%) rotate(-24deg); font-size: 44px; font-weight: 700; color: #DCEEF3; white-space: nowrap; z-index: -1; }
  header { border-bottom: 3px solid #0E7C9B; padding-bottom: 12px; margin-bottom: 22px; }
  header p { margin: 0; color: #6B8592; font-size: 13px; }
  h1 { margin: 2px 0 0; font-size: 22px; color: #0E2430; letter-spacing: -0.015em; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 8px 20px; margin: 18px 0; }
  dt { color: #6B8592; font-size: 13px; }
  dd { margin: 0; font-weight: 560; }
  footer { margin-top: 34px; padding-top: 12px; border-top: 1px solid #DDE3E4; color: #6B8592; font-size: 13px; }
</style></head><body>
  <header><p>${escapar(club.nombre)} · ${escapar(club.localidad)}</p><h1>${escapar(documento.nombre)}</h1></header>
  ${cuerpos[documento.clave](atleta, club, grupo)}
  <footer>Firmado el ${documento.fecha}</footer>
</body></html>`;
