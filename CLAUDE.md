# Web de cn_servicies

La web de **cn_servicies**, el sistema de gestión de clubes de natación (antes, la maqueta
`cn-demo`). Jorge decidió el 11/12/2026 que esta es la web definitiva. Sigue teniendo un modo
demo, que se enseña en reuniones con clubes.

Este repositorio **no** contiene backend y no debe contenerlo nunca.

## Qué es y qué no es

- Sí: pantallas reales, navegables, con datos de ejemplo creíbles.
- Sí: la interfaz de `cn_servicies` contra la API real.
- No: no se copian aquí entidades, DTOs ni lógica de negocio del backend.
- No: no se guardan datos reales de ningún club, socio o menor. Todos los nombres son inventados.

## Arranque

```bash
npm install
cp .env.example .env
npm run dev          # http://localhost:5174
```

## Dos modos

Los controla `VITE_MODO` en `.env`:

- `demo` (por defecto): `src/api/simulado.js` devuelve los datos de `src/datos/` con una
  latencia falsa. Sin backend, sin red. Es el modo con el que se despliega.
- `api`: `src/api/cliente.js` llama a `VITE_API_URL`, que incluye `/api/v1`. En local, `npm run api`
  (usa `.env.api`).

El contrato de la API es `../api/docs/contratos-api.md`: no se inventan rutas. `http.js` lleva el
token, la renovación y los errores; `sesion.js`, los tokens; `adaptadores.js` traduce las respuestas
a las formas de las pantallas. Se prueban con `npm test`.

`src/api/index.js` elige uno y exporta `repo`. **Las pantallas importan `repo` y nunca hacen
`fetch` directo.** Si añades una consulta, va en los dos repositorios con el mismo nombre y la
misma forma de respuesta, o el modo demo se rompe y no te enteras hasta la reunión.

Recuerda: las variables nuevas de `.env.example` hay que copiarlas a mano al `.env` de cada
entorno y a las variables de Cloudflare Pages.

## Estructura

```
src/
  api/          repo (simulado | real), cliente HTTP, sesión, adaptadores + hook usarDatos
  datos/        datos de ejemplo, solo los usa el repositorio simulado
  dominio.js    reglas pequeñas: categoría por año, menor de edad, ciclo de asistencia
  componentes/  piezas compartidas (Lateral, Cuerda, Etiqueta, Estado, Desplegable, Dialogo, Notificacion,
                Comentarios, FormularioAtleta, AltaTutor, ClaveVinculacion, DocumentosAtleta,
                GestionGrupo, Temporadas, ActivacionApp, Moviles)
  paginas/      Acceso, Panel, Atletas, Grupos, Asistencia, Calendario, Informes, Noticias, Familia
  descargas.js  guarda en el equipo los CSV y JSON que devuelve el repo
  estilos/      base.css, todos los estilos
  club.js       el club elegido y sus imágenes
clubes/<club>/  colores.css, club.js e imagenes/: lo que cambia de un club a otro (ver clubes/README.md)
```

Cada club tiene su propio dominio, así que la interfaz es de **un solo club** y no hay
selector de club: `VITE_CLUB` elige la carpeta de `clubes/` de cada despliegue. `VITE_CLUB_SLUG`,
`VITE_CLUB_NOMBRE` y `VITE_CLUB_LOCALIDAD` la corrigen en local (`.env.api`). Lo que va sin token manda el slug: `listarNoticias` en la ruta, `iniciarSesion` y
`crearCuenta` en el cuerpo.

La temporada que se mira la elige el lateral (`repo.elegirTemporada`); al cambiarla, las pantallas
vuelven a cargar. El panel y la asistencia usan siempre la **activa**: hoy se entrena en esa.

## Convenciones

- `.jsx` para componentes, `.js` para lógica. Componentes en PascalCase, resto en camelCase.
- **Todo el código en español**: nombres de variables, funciones, clases CSS y comentarios.
  Se mantienen en inglés solo los términos técnicos del framework (`useState`, `props`, `fetch`).
- Términos del dominio en español y siempre iguales a los del backend: `Atleta`, `Grupo`,
  `Horario`, `Sesion`, `Asistencia`, `Club`.
- Nada de librerías de componentes ni de CSS. Los estilos van en `base.css` con las variables
  de `clubes/<club>/colores.css`, nunca con colores sueltos: si no, no cambian al cambiar de club.
- En modo demo, sin `localStorage` ni `sessionStorage`: el estado vive en React y se pierde al
  recargar, a propósito, para que cada demo empiece limpia. En modo api, `localStorage` guarda
  **solo los tokens** (`src/api/sesion.js`): la API obliga a compartirlos entre pestañas.
- El escudo y los iconos del menú salen de la carpeta del club; los demás, de `lucide-react`.

## Diseño

La identidad es de piscina, no de panel corporativo: azulejo y agua, con el corcho de calle
(`--acento`) reservado para detalles. Dos gestos propios que no se tocan sin hablarlo:

1. El panel abre con **la sesión que está ocurriendo ahora** y el botón de pasar lista, no con
   una rejilla de métricas.
2. La asistencia se organiza **por grupo, con su horario**, no como una tabla. Los grupos se
   llaman `Grupo 1`, `Grupo 2`… y no se muestran calles de la piscina.

## Límites para trabajar aquí

- No añadas pantallas nuevas sin que Jorge las haya pedido; el guion de la demo es corto a propósito.
- No metas datos personales reales en `src/datos/`, ni siquiera para probar.
- No toques la paleta ni el armazón de navegación sin consultarlo.
