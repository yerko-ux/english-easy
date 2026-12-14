import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// La version se escribe en un solo lugar: el package.json de la raiz
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

export default defineConfig({
  plugins: [react()],
  define: {
    __VERSION_APP__: JSON.stringify(version),
  },
  server: {
    port: 5173,
    // Las peticiones a /api se reenvian al backend. Para el navegador todo viene
    // del mismo origen (localhost:5173), asi la cookie de sesion funciona sin CORS.
    proxy: {
      "/api": "http://localhost:3000",
    },
  },
});
