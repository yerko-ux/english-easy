import pg from "pg";
import { PGlite, type Transaction } from "@electric-sql/pglite";

/**
 * Lo unico que el resto del backend conoce de la base de datos.
 * Gracias a esta interfaz, el mismo codigo funciona con:
 *   - PostgreSQL real (pg)           -> cuando hay DATABASE_URL
 *   - PostgreSQL embebido (PGlite)   -> pruebas automaticas y modo sin instalacion
 */
export interface BaseDatos {
  /** Consulta parametrizada: los valores van en `parametros` ($1, $2...), NUNCA concatenados. */
  consultar<Fila>(sql: string, parametros?: unknown[]): Promise<Fila[]>;
  /** Ejecuta varias consultas como una sola unidad: o se guardan todas o ninguna. */
  transaccion<T>(trabajo: (bd: BaseDatos) => Promise<T>): Promise<T>;
  /** Ejecuta un script SQL completo (varias sentencias, sin parametros). */
  ejecutarScript(sql: string): Promise<void>;
  cerrar(): Promise<void>;
}

// ---------------- PostgreSQL real ----------------

type ClientePg = pg.Pool | pg.PoolClient;

function adaptarClientePg(cliente: ClientePg): Pick<BaseDatos, "consultar" | "ejecutarScript"> {
  return {
    async consultar<Fila>(sql: string, parametros: unknown[] = []) {
      const resultado = await cliente.query(sql, parametros);
      return resultado.rows as Fila[];
    },
    async ejecutarScript(sql: string) {
      await cliente.query(sql);
    },
  };
}

export function conectarPostgres(url: string, maxConexiones = 10): BaseDatos {
  // Pool: reutiliza conexiones abiertas en vez de abrir una por cada peticion
  const pool = new pg.Pool({ connectionString: url, max: maxConexiones });
  return {
    ...adaptarClientePg(pool),
    async transaccion(trabajo) {
      const cliente = await pool.connect();
      try {
        await cliente.query("BEGIN");
        const enTransaccion: BaseDatos = {
          ...adaptarClientePg(cliente),
          transaccion: (t) => t(enTransaccion), // transacciones anidadas: se reutiliza la misma
          cerrar: async () => {},
        };
        const resultado = await trabajo(enTransaccion);
        await cliente.query("COMMIT");
        return resultado;
      } catch (error) {
        await cliente.query("ROLLBACK");
        throw error;
      } finally {
        cliente.release();
      }
    },
    cerrar: () => pool.end(),
  };
}

// ---------------- PostgreSQL embebido (PGlite) ----------------

function adaptarPglite(cliente: PGlite | Transaction): Pick<BaseDatos, "consultar" | "ejecutarScript"> {
  return {
    async consultar<Fila>(sql: string, parametros: unknown[] = []) {
      const resultado = await cliente.query<Fila>(sql, parametros);
      return resultado.rows;
    },
    async ejecutarScript(sql: string) {
      await cliente.exec(sql);
    },
  };
}

/** carpeta = undefined -> base en memoria (se borra al terminar; ideal para pruebas). */
export function crearPglite(carpeta?: string): BaseDatos {
  const db = new PGlite(carpeta);
  return {
    ...adaptarPglite(db),
    transaccion(trabajo) {
      return db.transaction((tx) => {
        const enTransaccion: BaseDatos = {
          ...adaptarPglite(tx),
          transaccion: (t) => t(enTransaccion),
          cerrar: async () => {},
        };
        return trabajo(enTransaccion);
      });
    },
    cerrar: () => db.close(),
  };
}
