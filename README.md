# cn-demo

Demostración navegable del sistema de gestión de clubes de natación.
Datos de ejemplo, sin backend.

## Local

```bash
npm install
cp .env.example .env
npm run dev
```

## Publicar en Cloudflare Pages

1. Sube el repositorio a GitHub como **privado**.
2. En Cloudflare Pages, *Create a project* → *Connect to Git* → elige el repositorio.
3. Build command: `npm run build` · Output directory: `dist` · Framework preset: Vite.
4. Variables de entorno del proyecto: `VITE_MODO=demo`. No pongas `VITE_API_URL` en producción.
5. Despliega. `public/_redirects` ya resuelve las rutas internas del SPA.

`robots.txt` y la etiqueta `noindex` evitan que la demo aparezca en buscadores.
Si vas a enseñarla a clubes distintos, conviene protegerla con Cloudflare Access
antes de repartir la dirección.

## Probar contra la API real

```bash
VITE_MODO=api VITE_API_URL=http://localhost:8080/api npm run dev
```
