import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, siExpiraLaSesion } from "../api/cliente";
import type { Usuario } from "../api/tipos";

interface ValorSesion {
  usuario: Usuario | null;
  cargando: boolean;
  entrar: (nombreUsuario: string, contrasena: string) => Promise<void>;
  registrar: (nombreUsuario: string, contrasena: string) => Promise<void>;
  salir: () => Promise<void>;
}

const SesionContexto = createContext<ValorSesion | null>(null);

/** Guarda quien inicio sesion y lo comparte con todas las pantallas. */
export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  // Al abrir la app: ¿ya habia una sesion (cookie) valida?
  useEffect(() => {
    api
      .get<{ usuario: Usuario }>("/auth/yo")
      .then((datos) => setUsuario(datos.usuario))
      .catch(() => setUsuario(null))
      .finally(() => setCargando(false));
    siExpiraLaSesion(() => setUsuario(null));
  }, []);

  const entrar = useCallback(async (nombreUsuario: string, contrasena: string) => {
    const datos = await api.post<{ usuario: Usuario }>("/auth/entrar", { nombreUsuario, contrasena });
    setUsuario(datos.usuario);
  }, []);

  const registrar = useCallback(async (nombreUsuario: string, contrasena: string) => {
    const datos = await api.post<{ usuario: Usuario }>("/auth/registro", { nombreUsuario, contrasena });
    setUsuario(datos.usuario);
  }, []);

  const salir = useCallback(async () => {
    await api.post("/auth/salir");
    setUsuario(null);
  }, []);

  const valor = useMemo(
    () => ({ usuario, cargando, entrar, registrar, salir }),
    [usuario, cargando, entrar, registrar, salir],
  );
  return <SesionContexto.Provider value={valor}>{children}</SesionContexto.Provider>;
}

export function useSesion(): ValorSesion {
  const valor = useContext(SesionContexto);
  if (!valor) throw new Error("useSesion debe usarse dentro de <ProveedorSesion>");
  return valor;
}
