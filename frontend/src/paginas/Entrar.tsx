import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { mensajeDeError } from "../api/cliente";
import Mensaje from "../componentes/Mensaje";
import { useSesion } from "../sesion/SesionContexto";

type Modo = "entrar" | "registro";

// Lo que cambia entre "Iniciar sesion" y "Crear cuenta" esta en un solo lugar
const TEXTOS: Record<Modo, { pestana: string; titulo: string; boton: string; autocompletar: string }> = {
  entrar: {
    pestana: "Log in",
    titulo: "Welcome back! 👋",
    boton: "Log in",
    autocompletar: "current-password",
  },
  registro: {
    pestana: "Sign up",
    titulo: "Create your account",
    boton: "Create account",
    autocompletar: "new-password",
  },
};

interface PropsCampo {
  etiqueta: string;
  valor: string;
  onCambio: (valor: string) => void;
  tipo?: "text" | "password";
  autocompletar: string;
  ayuda?: string;
  ejemplo?: string;
}

function Campo({ etiqueta, valor, onCambio, tipo = "text", autocompletar, ayuda, ejemplo }: PropsCampo) {
  return (
    <label>
      {etiqueta}
      <input
        className="campo"
        type={tipo}
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        autoComplete={autocompletar}
        placeholder={ejemplo}
        required
      />
      {ayuda && <small>{ayuda}</small>}
    </label>
  );
}

export default function Entrar() {
  const { usuario, entrar, registrar } = useSesion();
  const navegar = useNavigate();
  const destino = (useLocation().state as { desde?: string } | null)?.desde ?? "/";

  const [modo, setModo] = useState<Modo>("entrar");
  const [nombreUsuario, setNombreUsuario] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const esRegistro = modo === "registro";
  const textos = TEXTOS[modo];

  if (usuario) return <Navigate to={destino} replace />;

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (esRegistro && contrasena !== confirmacion) {
      setError("Passwords don't match.");
      return;
    }
    setError(null);
    setEnviando(true);
    try {
      await (esRegistro ? registrar : entrar)(nombreUsuario.trim(), contrasena);
      navegar(destino, { replace: true });
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setEnviando(false);
    }
  }

  function cambiarModo(nuevo: Modo) {
    setModo(nuevo);
    setError(null);
  }

  return (
    <section className="tarjeta tarjeta-angosta">
      <h1 className="titulo">{textos.titulo}</h1>
      <div className="pestanas">
        {(Object.keys(TEXTOS) as Modo[]).map((m) => (
          <button key={m} className={m === modo ? "pestana activa" : "pestana"} onClick={() => cambiarModo(m)}>
            {TEXTOS[m].pestana}
          </button>
        ))}
      </div>

      <form className="formulario" onSubmit={enviar}>
        <Campo
          etiqueta="Username"
          valor={nombreUsuario}
          onCambio={setNombreUsuario}
          autocompletar="username"
          ejemplo="e.g. ana_2026"
          ayuda={esRegistro ? "3 to 20 letters, numbers or _ (no spaces)." : undefined}
        />
        <Campo
          etiqueta="Password"
          tipo="password"
          valor={contrasena}
          onCambio={setContrasena}
          autocompletar={textos.autocompletar}
          ayuda={esRegistro ? "At least 8 characters." : undefined}
        />
        {esRegistro && (
          <Campo
            etiqueta="Repeat password"
            tipo="password"
            valor={confirmacion}
            onCambio={setConfirmacion}
            autocompletar="new-password"
          />
        )}
        {error && <Mensaje tipo="mal" texto={error} />}
        <button className="boton boton-verde" type="submit" disabled={enviando}>
          {enviando ? "Just a moment…" : textos.boton}
        </button>
      </form>
    </section>
  );
}
