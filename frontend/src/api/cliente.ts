// Unico lugar donde el frontend habla con el backend (fetch).
// Vite redirige /api al servidor (ver vite.config.ts), asi que la cookie de
// sesion viaja sola: el frontend nunca toca el token.

export class ErrorApi extends Error {
  constructor(
    public readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

let alExpirarSesion: () => void = () => {};

/** El contexto de sesion se registra aqui para enterarse cuando el servidor responde 401. */
export function siExpiraLaSesion(accion: () => void): void {
  alExpirarSesion = accion;
}

async function pedir<T>(metodo: "GET" | "POST", ruta: string, cuerpo?: unknown): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: cuerpo === undefined ? undefined : { "Content-Type": "application/json" },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ErrorApi(0, "Can't connect to the server.");
  }

  if (respuesta.status === 204) return undefined as T;
  const datos: { error?: string } | null = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    if (respuesta.status === 401 && !ruta.startsWith("/auth/")) alExpirarSesion();
    if (!datos) throw new ErrorApi(respuesta.status, "Can't connect to the server. Is the app running?");
    throw new ErrorApi(respuesta.status, datos.error ?? "Something went wrong.");
  }
  return datos as T;
}

export const api = {
  get: <T>(ruta: string) => pedir<T>("GET", ruta),
  post: <T>(ruta: string, cuerpo?: unknown) => pedir<T>("POST", ruta, cuerpo),
};

/** Mensaje legible de cualquier error (para mostrarlo en pantalla). */
export function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : "Unexpected error.";
}
