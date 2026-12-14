import type { BaseDatos } from "../../bd/baseDatos.js";

// Todo el SQL del modulo de usuarios vive aqui (el servicio no conoce SQL).

export interface FilaUsuario {
  id: number;
  nombre_usuario: string;
  contrasena_hash: string;
}

export function crearRepositorioAuth(bd: BaseDatos) {
  return {
    /** Lanza el error 23505 de PostgreSQL si el nombre ya existe (indice UNIQUE). */
    async crearUsuario(nombreUsuario: string, contrasenaHash: string): Promise<FilaUsuario> {
      const [fila] = await bd.consultar<FilaUsuario>(
        `INSERT INTO usuario (nombre_usuario, contrasena_hash)
         VALUES ($1, $2)
         RETURNING id, nombre_usuario, contrasena_hash`,
        [nombreUsuario, contrasenaHash],
      );
      return fila!;
    },

    /** Busca sin importar mayusculas ("Ana" = "ana"). */
    async buscarPorNombre(nombreUsuario: string): Promise<FilaUsuario | undefined> {
      const [fila] = await bd.consultar<FilaUsuario>(
        `SELECT id, nombre_usuario, contrasena_hash
         FROM usuario
         WHERE lower(nombre_usuario) = lower($1)`,
        [nombreUsuario],
      );
      return fila;
    },
  };
}
