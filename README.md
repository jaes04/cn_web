# Web de cn_servicies

Web de gestión de clubes de natación. Funciona con datos de ejemplo (demo) o contra la API real.

## Local

```bash
npm install
cp .env.example .env
npm run dev
```

## Cambiar de club

Cada club tiene su carpeta en `clubes/`, con sus colores y sus imágenes: [cómo crear otro](clubes/README.md).

## Publicar en Cloudflare Pages

1. Sube el repositorio a GitHub como **privado**.
2. En Cloudflare Pages, *Create a project* → *Connect to Git* → elige el repositorio.
3. Build command: `npm run build` · Output directory: `dist` · Framework preset: Vite.
4. Variables de entorno del proyecto: `VITE_MODO=demo` y `VITE_CLUB`. No pongas `VITE_API_URL` en producción.
5. Despliega. `public/_redirects` ya resuelve las rutas internas del SPA.

Al compilar se genera `dist/_headers`, con las cabeceras de seguridad (`cabeceras.js`). Si la web tiene
que cargar algo de otra dirección, hay que permitirlo ahí.

`robots.txt` y la etiqueta `noindex` evitan que la demo aparezca en buscadores.
Si vas a enseñarla a clubes distintos, conviene protegerla con Cloudflare Access
antes de repartir la dirección.

## Probar contra la API real

```bash
npm run api     # usa .env.api: API en localhost:8080, club cn-demo
npm test        # pruebas de la sesión y de la traducción de datos
```

La API tiene que autorizar la web en su `CORS_ALLOWED_ORIGINS` (en local, `http://localhost:5174`).
