import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { cabeceras } from "./cabeceras.js";

const raiz = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(async ({ mode }) => {
  // VITE_CLUB elige la carpeta de clubes/ con los colores, el nombre y las imágenes.
  const env = loadEnv(mode, raiz);
  const carpeta = new URL(`./clubes/${env.VITE_CLUB || "cn-jaes"}/`, import.meta.url);
  if (!existsSync(new URL("club.js", carpeta))) {
    throw new Error(`No existe la carpeta del club: ${fileURLToPath(carpeta)}. Revisa VITE_CLUB.`);
  }
  const { club } = await import(new URL("club.js", carpeta));

  return {
    plugins: [
      react(),
      { name: "titulo-del-club", transformIndexHtml: (html) => html.replaceAll("%CLUB%", env.VITE_CLUB_NOMBRE || club.nombre) },
      {
        name: "cabeceras",
        apply: "build",
        generateBundle() {
          const urlApi = env.VITE_MODO === "api" ? env.VITE_API_URL : null;
          this.emitFile({ type: "asset", fileName: "_headers", source: cabeceras(urlApi) });
        },
      },
    ],
    resolve: { alias: { "@club": fileURLToPath(carpeta).replace(/[\\/]$/, "") } },
    server: { port: 5174, open: true },
    build: { outDir: "dist", sourcemap: false },
  };
});
