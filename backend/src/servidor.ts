import { crearApp } from "./app.js";
import { conectarBaseDatos } from "./bd/conectar.js";
import { config } from "./config.js";

async function iniciar(): Promise<void> {
  const bd = await conectarBaseDatos();
  const servidor = crearApp(bd).listen(config.puerto, () => {
    console.log(`Servidor escuchando en http://localhost:${config.puerto}`);
  });

  // Ctrl + C: cerrar el servidor y la base de datos ordenadamente
  const apagar = () => {
    servidor.close(() => void bd.cerrar().finally(() => process.exit(0)));
  };
  process.on("SIGINT", apagar);
  process.on("SIGTERM", apagar);
}

iniciar().catch((error: unknown) => {
  console.error("No se pudo iniciar el servidor:", error instanceof Error ? error.message : error);
  process.exit(1);
});
