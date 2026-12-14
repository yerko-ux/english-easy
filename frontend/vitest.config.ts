import { defineConfig } from "vitest/config";

// Pruebas de la logica del frontend que no necesita pantalla (por ejemplo, el microfono)
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
