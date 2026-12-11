// Estado de los papeles de ejemplo. El club guarda el papel; aquí solo consta si está en regla.
export const documentosDe = (atleta) =>
  [
    { id: "certificado", nombre: "Certificado médico", enRegla: atleta.certificado !== "Sin entregar" },
    { id: "licencia", nombre: "Solicitud de licencia", enRegla: atleta.licencia !== "Pendiente", noAplica: atleta.licencia === "No aplica" },
    // Una de cada tres familias todavía no lo ha traído.
    { id: "identidad", nombre: "Documento de identidad", enRegla: atleta.id % 3 !== 0 },
  ].map(({ noAplica, ...d }) => ({ ...d, estado: noAplica ? "No aplica" : d.enRegla ? "En regla" : "Pendiente" }));
