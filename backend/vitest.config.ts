import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["pruebas/**/*.test.ts"],
    testTimeout: 30_000, // crear la base en memoria y calcular hashes toma unos segundos
    hookTimeout: 30_000,
  },
});
