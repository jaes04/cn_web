// Nombres inventados. Nunca metas aquí datos reales de un club:
// en cuanto el repo sube a internet dejarían de estar bajo tu control.
const fichas = [
  { id: 1, nombre: "Lucía Arribas", anio: 2009, genero: "Femenino", grupo: "g1", licencia: "Tramitada", certificado: "09/2027", tutor: null },
  { id: 2, nombre: "Hugo Peral", anio: 2008, genero: "Masculino", grupo: "g1", licencia: "Tramitada", certificado: "01/2027", tutor: null },
  { id: 3, nombre: "Naiara Solís", anio: 2009, genero: "Femenino", grupo: "g1", licencia: "Tramitada", certificado: "11/2026", tutor: null },
  { id: 4, nombre: "Álvaro Cid", anio: 2007, genero: "Masculino", grupo: "g1", licencia: "Tramitada", certificado: "10/2026", tutor: null },
  { id: 5, nombre: "Elena Ferrer", anio: 2010, genero: "Femenino", grupo: "g1", licencia: "Pendiente", certificado: "06/2027", tutor: "Rosa Ferrer" },

  { id: 6, nombre: "Marcos Vilar", anio: 2012, genero: "Masculino", grupo: "g2", licencia: "Tramitada", certificado: "03/2027", tutor: "Ana Vilar" },
  { id: 7, nombre: "Candela Ruiz", anio: 2012, genero: "Femenino", grupo: "g2", licencia: "Tramitada", certificado: "10/2026", tutor: "Jaime Ruiz" },
  { id: 8, nombre: "Iker Montes", anio: 2011, genero: "Masculino", grupo: "g2", licencia: "Tramitada", certificado: "12/2026", tutor: "Sonia Montes" },
  { id: 9, nombre: "Vega Olmedo", anio: 2012, genero: "Femenino", grupo: "g2", licencia: "Pendiente", certificado: "05/2027", tutor: "Pablo Olmedo" },
  { id: 10, nombre: "Dani Sampedro", anio: 2011, genero: "Masculino", grupo: "g2", licencia: "Tramitada", certificado: "02/2027", tutor: "Eva Sampedro" },
  { id: 11, nombre: "Sara Quintela", anio: 2011, genero: "Femenino", grupo: "g2", licencia: "Tramitada", certificado: "11/2026", tutor: "Luis Quintela" },

  { id: 12, nombre: "Adrián Casal", anio: 2014, genero: "Masculino", grupo: "g3", licencia: "Tramitada", certificado: "04/2027", tutor: "Belén Casal" },
  { id: 13, nombre: "Jimena Torres", anio: 2014, genero: "Femenino", grupo: "g3", licencia: "Tramitada", certificado: "07/2027", tutor: "Óscar Torres" },
  { id: 14, nombre: "Leo Bañares", anio: 2013, genero: "Masculino", grupo: "g3", licencia: "Tramitada", certificado: "10/2026", tutor: "Clara Bañares" },
  { id: 15, nombre: "Aitana Robles", anio: 2013, genero: "Femenino", grupo: "g3", licencia: "Tramitada", certificado: "08/2027", tutor: "Sergio Robles" },

  { id: 16, nombre: "Bruno Lete", anio: 2016, genero: "Masculino", grupo: "g4", licencia: "No aplica", certificado: "05/2027", tutor: "Irene Lete" },
  { id: 17, nombre: "Martina Gual", anio: 2016, genero: "Femenino", grupo: "g4", licencia: "No aplica", certificado: "09/2027", tutor: "Toni Gual" },

  { id: 18, nombre: "Rafa Benítez", anio: 1986, genero: "Masculino", grupo: "g5", licencia: "Tramitada", certificado: "01/2027", tutor: null },
  { id: 19, nombre: "Paula Ínsua", anio: 1991, genero: "Femenino", grupo: "g5", licencia: "Tramitada", certificado: "10/2026", tutor: null },
  { id: 20, nombre: "Chema Duarte", anio: 1979, genero: "Masculino", grupo: "g5", licencia: "Pendiente", certificado: "03/2027", tutor: null },
];

// La ficha completa, con una fecha de nacimiento inventada dentro de su año.
export const atletas = fichas.map((a) => {
  const [nombrePila, ...apellidos] = a.nombre.split(" ");
  const nacimiento = `${a.anio}-${String((a.id % 12) + 1).padStart(2, "0")}-${String((a.id % 27) + 1).padStart(2, "0")}`;
  return { ...a, nombrePila, apellidos: apellidos.join(" "), nacimiento, documento: null };
});
