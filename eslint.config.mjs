// Reglas de calidad de codigo para backend y frontend.
// Ejecutar con:  npm run lint
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

export default tseslint.config(
  { ignores: ["**/node_modules", "**/dist", "**/datos-locales", "docs", ".herramientas"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["backend/**/*.ts", "scripts/**/*.mjs", "*.mjs"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["frontend/**/*.{ts,tsx}"],
    languageOptions: { globals: globals.browser },
    plugins: { "react-hooks": reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    rules: {
      // Variables sin usar son error, salvo las que empiezan con _ (parametros obligatorios)
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      eqeqeq: "error",
      "no-console": "off",
      "no-duplicate-imports": "error",
      "no-var": "error",
      "prefer-const": "error",
    },
  },
  {
    // Guardas contra "bad smells" en el codigo de la app (las pruebas pueden ser mas largas)
    files: ["backend/src/**/*.ts", "frontend/src/**/*.{ts,tsx}", "scripts/**/*.mjs"],
    ignores: ["**/*.test.*"],
    rules: {
      // Archivo gigante (Large Class): mas de 250 lineas de codigo -> dividirlo
      "max-lines": ["error", { max: 250, skipBlankLines: true, skipComments: true }],
      // Lista larga de parametros (Long Parameter List): mas de 4 -> usar un objeto
      "max-params": ["error", 4],
      // Codigo con demasiados if anidados (Arrow Code)
      "max-depth": ["error", 3],
      // Funciones con demasiados caminos posibles: dificiles de entender y probar
      complexity: ["error", 12],
    },
  },
);
