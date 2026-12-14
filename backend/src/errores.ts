/**
 * Error "esperado" que se convierte en una respuesta HTTP con su codigo.
 * Ejemplo: throw new ErrorHttp(404, "La competencia no existe.")
 */
export class ErrorHttp extends Error {
  constructor(
    public readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "ErrorHttp";
  }
}

/** PostgreSQL usa el codigo 23505 cuando se viola una restriccion UNIQUE. */
export function esViolacionUnica(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}
