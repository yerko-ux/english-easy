// Reglas de diseno de la base de datos que se revisan automaticamente.
// Si alguien agrega una tabla sin seguirlas, estas pruebas fallan.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { crearPglite, type BaseDatos } from "../src/bd/baseDatos.js";
import { aplicarMigraciones } from "../src/bd/migraciones.js";

let bd: BaseDatos;

beforeAll(async () => {
  bd = crearPglite();
  await aplicarMigraciones(bd);
});
afterAll(() => bd.cerrar());

describe("reglas de diseno de la base de datos", () => {
  it("toda clave foranea tiene un indice que empieza por esa columna", async () => {
    const sinIndice = await bd.consultar<{ tabla: string; columna: string }>(`
      SELECT c.conrelid::regclass::text AS tabla, a.attname AS columna
      FROM pg_constraint c
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
      WHERE c.contype = 'f'
        AND NOT EXISTS (SELECT 1 FROM pg_index i
                        WHERE i.indrelid = c.conrelid AND i.indkey[0] = c.conkey[1])`);
    expect(sinIndice).toEqual([]);
  });

  it("toda tabla tiene clave primaria", async () => {
    const sinClave = await bd.consultar<{ tabla: string }>(`
      SELECT t.tablename AS tabla
      FROM pg_tables t
      WHERE t.schemaname = 'public'
        AND NOT EXISTS (SELECT 1 FROM pg_constraint c
                        WHERE c.conrelid = ('public.' || t.tablename)::regclass AND c.contype = 'p')`);
    expect(sinClave).toEqual([]);
  });

  it("los nombres de tablas y columnas estan en minusculas y snake_case", async () => {
    const malNombrados = await bd.consultar<{ nombre: string }>(`
      SELECT table_name || '.' || column_name AS nombre
      FROM information_schema.columns
      WHERE table_schema = 'public' AND (table_name || column_name) !~ '^[a-z0-9_]+$'`);
    expect(malNombrados).toEqual([]);
  });

  it("la regla de acierto esta en un solo lugar: la funcion es_acierto()", async () => {
    const filas = await bd.consultar<{ resultado: string; acierto: boolean }>(`
      SELECT r AS resultado, es_acierto(r) AS acierto
      FROM unnest(ARRAY['perfecto', 'aceptable', 'incorrecto', 'revelado']) AS r`);
    expect(filas).toEqual([
      { resultado: "perfecto", acierto: true },
      { resultado: "aceptable", acierto: true },
      { resultado: "incorrecto", acierto: false },
      { resultado: "revelado", acierto: false },
    ]);
  });
});
