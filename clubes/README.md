# Un club, una carpeta

Todo lo que cambia de un club a otro está en su carpeta:

```
clubes/cn-jaes/
  colores.css        colores, letra y redondeo de los bordes
  club.js            nombre, localidad e identificador en la API
  imagenes/
    escudo           logo, en el menú y en el acceso
    pestana          icono de la pestaña del navegador
    menu/            panel, atletas, grupos, asistencia, calendario, informes, noticias y familia
```

## Crear otro club

1. Copia la carpeta `cn-jaes` con el nombre del club, por ejemplo `cn-ejemplo`.
2. Cambia sus colores, sus datos y sus imágenes.
3. Pon `VITE_CLUB=cn-ejemplo` en `.env` (o en las variables de Cloudflare Pages).

## Imágenes

Valen `.svg`, `.png` y `.webp`. El nombre tiene que ser el mismo, sin dos archivos con el mismo nombre.

- **escudo**: se ve con sus colores, encima de `--panel`.
- **menu/**: de un solo color y con el fondo transparente. La web los pinta del color del texto.

## Colores

Los comentarios de `colores.css` dicen dónde se ve cada uno. Con un color claro, por ejemplo amarillo,
pon oscuro el texto que va encima (`--sobre-panel`, `--sobre-principal`) y también `--enlace`.
