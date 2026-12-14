import { useCallback, useEffect, useState } from "react";
import { api, mensajeDeError } from "../api/cliente";
import type { Categoria } from "../api/tipos";

interface EstadoConsulta<T> {
  datos: T | null;
  error: string | null;
}

/**
 * Pide datos al servidor (GET) y los vuelve a pedir si cambia la ruta.
 * Reemplaza el useEffect + api.get + setError que antes se repetia en cada pantalla.
 */
export function useConsulta<T>(ruta: string) {
  const [estado, setEstado] = useState<EstadoConsulta<T>>({ datos: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    // Si la ruta cambia antes de que llegue la respuesta, se ignora la respuesta vieja
    let vigente = true;
    api
      .get<T>(ruta)
      .then((datos) => vigente && setEstado({ datos, error: null }))
      .catch((error) => vigente && setEstado({ datos: null, error: mensajeDeError(error) }));
    return () => {
      vigente = false;
    };
  }, [ruta, version]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  return { ...estado, recargar };
}

/** Las 5 opciones principales con sus niveles y el progreso del usuario. */
export function useCategorias() {
  const { datos, error } = useConsulta<{ categorias: Categoria[] }>("/categorias");
  return { categorias: datos?.categorias ?? null, error };
}
