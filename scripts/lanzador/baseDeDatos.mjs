// Asistente de base de datos: se ejecuta la primera vez (o con CAMBIAR_BASE_DE_DATOS.bat).
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { amarillo, crearConsola, paso, rojo, verde } from "./consola.mjs";
import { algoEscuchaEn } from "./sistema.mjs";
import { RAIZ, construirUrlPostgres, contenidoEnv } from "./utilidades.mjs";

export const ARCHIVO_ENV = join(RAIZ, "backend", ".env");
export const BASE_APP = "aprende_verbos";
export const ROL_APP = "aprende_verbos_app";
const PUERTO_POSTGRES = 5432;
const INTENTOS = 3;

/** Convierte los errores tecnicos de PostgreSQL en mensajes que se entienden. */
export function explicarErrorPostgres(error) {
  const porCodigo = {
    "28P01": "Usuario o contrasena incorrectos.",
    28000: "Ese usuario no tiene permiso para conectarse.",
    ECONNREFUSED: "PostgreSQL no responde en ese puerto. ¿Esta encendido? ¿El puerto es el correcto?",
    ETIMEDOUT: "PostgreSQL tardo demasiado en responder.",
  };
  return porCodigo[error?.code] ?? `No pude conectarme (${error?.message ?? "error desconocido"}).`;
}

async function conectar(url) {
  const { default: pg } = await import("pg");
  const cliente = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
  await cliente.connect();
  return cliente;
}

/**
 * Ejecuta una sentencia que no admite parametros ($1), como CREATE ROLE.
 * format() de PostgreSQL escapa los valores: %I = identificador, %L = texto.
 */
async function ejecutarConFormato(cliente, plantilla, valores) {
  const marcadores = valores.map((_, i) => `$${i + 1}::text`).join(", ");
  const { rows } = await cliente.query(`SELECT format('${plantilla}', ${marcadores}) AS sql`, valores);
  await cliente.query(rows[0].sql);
}

/**
 * Principio de minimo privilegio: la app NO usa el superusuario "postgres".
 * Se crea un usuario propio, duenio solo de su base de datos, y la contrasena
 * de postgres no se guarda en ningun archivo.
 *   admin     = cliente conectado como superusuario (a la base "postgres")
 *   conectarA = funcion que abre una conexion de administrador a otra base
 */
export async function prepararUsuarioDeLaApp({ admin, conectarA, base, rol, clave }) {
  const { rows: roles } = await admin.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [rol]);
  await ejecutarConFormato(
    admin,
    roles.length ? "ALTER ROLE %I WITH LOGIN PASSWORD %L" : "CREATE ROLE %I WITH LOGIN PASSWORD %L",
    [rol, clave],
  );

  const { rows: bases } = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [base]);
  await ejecutarConFormato(admin, bases.length ? "ALTER DATABASE %I OWNER TO %I" : "CREATE DATABASE %I OWNER %I", [
    base,
    rol,
  ]);
  // Nadie mas (salvo el duenio y los administradores) puede conectarse a esta base
  await ejecutarConFormato(admin, "REVOKE ALL ON DATABASE %I FROM PUBLIC", [base]);

  // Si la base ya existia con tablas de antes, pasan a ser del usuario de la app
  const enBase = await conectarA(base);
  try {
    const { rows: objetos } = await enBase.query(
      `SELECT format('ALTER %s %I OWNER TO %I', CASE c.relkind WHEN 'v' THEN 'VIEW' ELSE 'TABLE' END, c.relname, $1::text) AS sql
       FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relkind IN ('r', 'v') AND pg_get_userbyid(c.relowner) <> $1
       UNION ALL
       SELECT format('ALTER FUNCTION %I(%s) OWNER TO %I', p.proname, pg_get_function_identity_arguments(p.oid), $1::text)
       FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
       WHERE n.nspname = 'public' AND pg_get_userbyid(p.proowner) <> $1`,
      [rol],
    );
    for (const { sql } of objetos) await enBase.query(sql);
  } finally {
    await enBase.end();
  }
}

/** Pide los datos de PostgreSQL (hasta 3 intentos). Devuelve la URL del usuario de la app, o null. */
async function pedirConexionPostgres(consola) {
  for (let intento = 1; intento <= INTENTOS; intento++) {
    const usuario = await consola.preguntar("Usuario administrador de PostgreSQL [postgres]: ", {
      porDefecto: "postgres",
    });
    const contrasena = await consola.preguntar("Contrasena de PostgreSQL (no se vera al escribir): ", { oculto: true });
    const puerto = await consola.preguntar(`Puerto [${PUERTO_POSTGRES}]: `, { porDefecto: String(PUERTO_POSTGRES) });

    if (contrasena === "") {
      console.log(
        rojo(`✗ Escribe la contrasena que elegiste al instalar PostgreSQL. (intento ${intento} de ${INTENTOS})`),
      );
      continue;
    }
    const urlAdmin = (base) => construirUrlPostgres({ usuario, contrasena, puerto, base });
    let admin;
    try {
      admin = await conectar(urlAdmin("postgres"));
    } catch (error) {
      console.log(rojo(`✗ ${explicarErrorPostgres(error)} (intento ${intento} de ${INTENTOS})`));
      continue;
    }

    try {
      const clave = randomBytes(24).toString("hex");
      await prepararUsuarioDeLaApp({
        admin,
        conectarA: (base) => conectar(urlAdmin(base)),
        base: BASE_APP,
        rol: ROL_APP,
        clave,
      });
      console.log(verde(`✓ Conexion correcta. Base "${BASE_APP}" lista.`));
      console.log(verde(`✓ La app usara su propio usuario "${ROL_APP}" (sin permisos de administrador).`));
      console.log(verde("  La contrasena de postgres NO se guarda en ningun archivo."));
      return construirUrlPostgres({ usuario: ROL_APP, contrasena: clave, puerto, base: BASE_APP });
    } catch (error) {
      // Si el usuario indicado no puede crear usuarios, se usa el mismo (funciona, pero con mas permisos)
      console.log(amarillo(`! No pude crear un usuario propio para la app (${error.message}).`));
      console.log(amarillo(`  Se usara el usuario "${usuario}".`));
      return urlAdmin(BASE_APP);
    } finally {
      await admin.end().catch(() => {});
    }
  }
  console.log(amarillo("Se usara la base integrada. Puedes cambiarlo luego con CAMBIAR_BASE_DE_DATOS.bat"));
  return null;
}

/** Pregunta que base usar y escribe backend/.env */
export async function configurarBaseDatos() {
  paso("Configuracion de la base de datos (solo se hace una vez)");
  const consola = crearConsola();
  try {
    let urlBaseDatos = null;
    if (await algoEscuchaEn(PUERTO_POSTGRES)) {
      console.log("Encontre PostgreSQL en esta computadora. ¿Donde guardamos los datos?");
      console.log("  1) En PostgreSQL (recomendado para la entrega: se ve en pgAdmin)");
      console.log("  2) En la base integrada (no necesita contrasena)");
      const opcion = await consola.preguntar("Escribe 1 o 2 y presiona Enter [1]: ", { porDefecto: "1" });
      if (opcion !== "2") urlBaseDatos = await pedirConexionPostgres(consola);
    } else {
      console.log("No encontre PostgreSQL encendido en esta computadora.");
      console.log("Se usara la base integrada (tambien es PostgreSQL, guardado dentro del proyecto).");
    }

    writeFileSync(ARCHIVO_ENV, contenidoEnv({ urlBaseDatos, jwtSecreto: randomBytes(32).toString("hex") }));
    console.log(verde("✓ Configuracion guardada en backend/.env"));
  } finally {
    consola.cerrar();
  }
}
