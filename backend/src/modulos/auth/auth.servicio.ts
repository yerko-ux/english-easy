import bcrypt from "bcryptjs";
import type { BaseDatos } from "../../bd/baseDatos.js";
import { ErrorHttp, esViolacionUnica } from "../../errores.js";
import type { UsuarioSesion } from "../../middlewares/autenticacion.js";
import { crearRepositorioAuth, type FilaUsuario } from "./auth.repositorio.js";

// Costo de bcrypt: cada +1 duplica el tiempo de calculo (frena ataques de fuerza bruta)
const COSTO_HASH = 10;

// Hash de una contrasena cualquiera: se usa cuando el usuario NO existe para que
// la respuesta tarde lo mismo y no se pueda adivinar que usuarios estan registrados.
const HASH_FALSO = bcrypt.hashSync("contrasena-que-nadie-usa", COSTO_HASH);

const aSesion = (fila: FilaUsuario): UsuarioSesion => ({ id: fila.id, nombreUsuario: fila.nombre_usuario });

export function crearServicioAuth(bd: BaseDatos) {
  const repositorio = crearRepositorioAuth(bd);

  return {
    async registrar(nombreUsuario: string, contrasena: string): Promise<UsuarioSesion> {
      const hash = await bcrypt.hash(contrasena, COSTO_HASH);
      try {
        return aSesion(await repositorio.crearUsuario(nombreUsuario, hash));
      } catch (error) {
        // La restriccion UNIQUE de la base es la que garantiza que no haya duplicados
        if (esViolacionUnica(error)) {
          throw new ErrorHttp(409, "That username is already taken.");
        }
        throw error;
      }
    },

    async iniciarSesion(nombreUsuario: string, contrasena: string): Promise<UsuarioSesion> {
      const fila = await repositorio.buscarPorNombre(nombreUsuario);
      const correcta = await bcrypt.compare(contrasena, fila?.contrasena_hash ?? HASH_FALSO);
      if (!fila || !correcta) {
        throw new ErrorHttp(401, "Wrong username or password.");
      }
      return aSesion(fila);
    },
  };
}
