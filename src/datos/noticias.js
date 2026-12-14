// Noticias inventadas del club de ejemplo. Nombres ficticios, como en el resto de datos.
import piscina from "./imagenes/piscina.svg";
import podio from "./imagenes/podio.svg";
import { haceDias } from "./fechas.js";

export const noticias = [
  {
    id: 1,
    imagenes: [piscina],
    titulo: "Cambio de horario del Grupo 5 a partir del mes que viene",
    fecha: haceDias(3),
    categoria: "Aviso",
    autor: "Nuria Cano",
    resumen: "Los lunes y miércoles el Grupo 5 pasa a entrenar de 20:30 a 22:00 por la nueva franja del ayuntamiento.",
    cuerpo: [
      "La Piscina Municipal Norte ha reorganizado las franjas de uso de clubes para la temporada. A partir del mes que viene, el Grupo 5 entrenará los lunes y miércoles de 20:30 a 22:00.",
      "Los días de entrenamiento se mantienen. Si el nuevo horario te impide venir, háblalo con Nuria antes de final de mes para buscar una alternativa.",
    ],
  },
  {
    id: 2,
    titulo: "Abierto el plazo para renovar la plaza en el club",
    fecha: haceDias(6),
    categoria: "Club",
    autor: "Secretaría del club",
    resumen: "Hasta final de mes para renovar plaza en todos los grupos. Las plazas libres del Grupo 4 se asignan por orden de llegada.",
    cuerpo: [
      "Ya puedes renovar la inscripción desde la secretaría del club o en la oficina de la piscina, de lunes a jueves de 17:00 a 20:00.",
      "Para los menores hace falta el consentimiento firmado del tutor legal y la fecha de validez del certificado médico. Del certificado solo guardamos esa fecha.",
      "Las renovaciones fuera de plazo quedan sujetas a las plazas que queden libres en cada grupo.",
    ],
  },
  {
    id: 3,
    titulo: "Charla para familias: descanso y alimentación en temporada",
    fecha: haceDias(9),
    categoria: "Club",
    autor: "Marta Ibáñez",
    resumen: "El último jueves del mes a las 19:00 en la sala de la piscina, pensada para las familias de los grupos 2 y 3.",
    cuerpo: [
      "Hablaremos de cómo encajar los entrenamientos con el colegio, de las horas de sueño y de qué comer antes y después de nadar.",
      "La entrada es libre. Mientras dure la charla, los nadadores del Grupo 3 tendrán sesión en el agua con Diego.",
    ],
  },
  {
    id: 4,
    imagenes: [podio, piscina],
    titulo: "Seis podios en el Trofeo del club",
    fecha: haceDias(13),
    categoria: "Competición",
    autor: "Marta Ibáñez",
    resumen: "El Grupo 1 cerró el trofeo con dos oros, un récord del club en 200 estilos y tres mínimas autonómicas.",
    cuerpo: [
      "Naiara Solís bajó el récord del club en 200 estilos y Lucía Arribas ganó el 100 espalda. Hugo Peral fue segundo en el 50 libre.",
      "En el Grupo 2, Marcos Vilar y Sara Quintela consiguieron la mínima para el Autonómico. Enhorabuena a todos y gracias a las familias que ayudaron en la organización.",
    ],
  },
  {
    id: 5,
    titulo: "Convocatoria para el Autonómico",
    fecha: haceDias(18),
    categoria: "Competición",
    autor: "Marta Ibáñez",
    resumen: "Publicada la lista provisional de nadadores con mínima. Hay que confirmar la asistencia antes de final de mes.",
    cuerpo: [
      "La lista provisional está en el tablón de la piscina. Si tu hijo o hija aparece, confirma su asistencia con Marta antes de final de mes.",
      "El club se encarga de la inscripción y del desplazamiento en autobús. Las licencias pendientes deben estar tramitadas antes de esa fecha.",
    ],
  },
];

// Comentarios de partida para que las noticias no parezcan recién estrenadas.
export const comentariosIniciales = [
  { id: 1, noticia: 1, autor: "Rafa Benítez", texto: "¿Los viernes seguimos igual o también cambia?", fecha: `${haceDias(3)}T20:14:00` },
  { id: 2, noticia: 1, autor: "Nuria Cano", texto: "El Grupo 5 no tiene sesión los viernes, solo cambian lunes y miércoles.", fecha: `${haceDias(3)}T21:02:00` },
  { id: 3, noticia: 2, autor: "Ana Vilar", texto: "¿El consentimiento del tutor se puede entregar firmado en PDF o tiene que ser en papel?", fecha: `${haceDias(6)}T18:40:00` },
  { id: 4, noticia: 3, autor: "Belén Casal", texto: "Allí estaremos. ¿Se puede venir con los hermanos pequeños?", fecha: `${haceDias(8)}T10:25:00` },
  { id: 5, noticia: 4, autor: "Sonia Montes", texto: "¡Enhorabuena a todo el grupo!", fecha: `${haceDias(13)}T19:10:00` },
  { id: 6, noticia: 4, autor: "Eva Sampedro", texto: "Qué buen ambiente hubo en la grada. Gracias a los técnicos por la organización.", fecha: `${haceDias(12)}T08:55:00` },
];
