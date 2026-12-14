import request from "supertest";
import type { Express } from "express";
import { crearApp } from "../src/app.js";
import { crearPglite, type BaseDatos } from "../src/bd/baseDatos.js";
import { aplicarMigraciones } from "../src/bd/migraciones.js";

/** Base PostgreSQL en memoria con las migraciones reales (esquema + datos) + la app conectada a ella. */
export async function crearEntorno(): Promise<{ bd: BaseDatos; app: Express }> {
  const bd = crearPglite();
  await aplicarMigraciones(bd);
  return { bd, app: crearApp(bd) };
}

/** Registra un usuario y devuelve un "navegador" que conserva su cookie de sesion. */
export async function usuarioConSesion(app: Express, nombreUsuario: string) {
  const agente = request.agent(app);
  const respuesta = await agente.post("/api/auth/registro").send({ nombreUsuario, contrasena: "clave-segura-123" });
  if (respuesta.status !== 201) {
    throw new Error(`No se pudo registrar ${nombreUsuario}: ${JSON.stringify(respuesta.body)}`);
  }
  return agente;
}

/** Respuesta correcta de un item, leida directamente de la base (solo para pruebas). */
export async function textoDelItem(bd: BaseDatos, itemId: number): Promise<{ texto_en: string; texto_es: string }> {
  const [fila] = await bd.consultar<{ texto_en: string; texto_es: string }>(
    "SELECT texto_en, texto_es FROM item WHERE id = $1",
    [itemId],
  );
  return fila!;
}
