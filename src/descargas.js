// Guarda un archivo en el equipo. El nombre lo pone la web: la API lo manda en
// Content-Disposition, pero CORS no deja leer esa cabecera desde otro dominio.
export function guardarArchivo(contenido, nombre, tipo = "application/octet-stream") {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// "Grupo 1" -> "grupo-1", para nombres de archivo.
export const enNombreDeArchivo = (texto) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
