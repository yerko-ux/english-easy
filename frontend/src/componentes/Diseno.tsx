import { Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useSesion } from "../sesion/SesionContexto";

export function Cargando({ texto = "Loading…" }: { texto?: string }) {
  return <p className="cargando">{texto}</p>;
}

/** Envuelve las pantallas que requieren sesion: si no hay, manda al login. */
export function RutaProtegida() {
  const { usuario, cargando } = useSesion();
  const ubicacion = useLocation();
  if (cargando) return <Cargando />;
  if (!usuario) return <Navigate to="/entrar" replace state={{ desde: ubicacion.pathname }} />;
  return <Outlet />;
}

/** Cabecera con el menu + el contenido de la pantalla actual. */
export function Diseno() {
  const { usuario, salir } = useSesion();
  const navegar = useNavigate();

  async function cerrarSesion() {
    await salir();
    navegar("/entrar");
  }

  return (
    <div className="app">
      <header className="cabecera">
        <NavLink to="/" className="logo">
          🦉 English <span>Easy</span>
        </NavLink>
        {usuario && (
          <nav className="menu">
            <NavLink to="/" end>
              📚 Practice
            </NavLink>
            <NavLink to="/songs">🎵 Songs</NavLink>
            <NavLink to="/questions">❓ Questions</NavLink>
            <NavLink to="/competencias">🏆 Competitions</NavLink>
            <span className="usuario-chip" title="Logged in">
              👤 {usuario.nombreUsuario}
            </span>
            <button className="boton-enlace" onClick={cerrarSesion}>
              Log out
            </button>
          </nav>
        )}
      </header>
      <main>
        <Outlet />
      </main>
      {/* La version ayuda en las pruebas: "lo vi en la v1.0.0" */}
      <footer className="pie">English Easy v{__VERSION_APP__}</footer>
    </div>
  );
}
