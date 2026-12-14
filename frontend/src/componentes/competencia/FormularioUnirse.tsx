import { useState, type FormEvent } from "react";

const FORMATO_CODIGO = /^[A-Z0-9]{6}$/;

interface Props {
  onCodigo: (codigo: string) => void;
  onError: (mensaje: string) => void;
}

/** Escribir el codigo que compartio otro usuario ("k7p2qx" tambien vale). */
export default function FormularioUnirse({ onCodigo, onError }: Props) {
  const [codigo, setCodigo] = useState("");

  function unirse(evento: FormEvent) {
    evento.preventDefault();
    const limpio = codigo.trim().toUpperCase();
    if (FORMATO_CODIGO.test(limpio)) onCodigo(limpio);
    else onError("The code has 6 letters or numbers, for example K7P2QX.");
  }

  return (
    <form className="tarjeta formulario" onSubmit={unirse}>
      <h2>Join with a code</h2>
      <p className="ayuda">Ask the person who created the competition for the code.</p>
      <input
        className="campo campo-codigo"
        value={codigo}
        onChange={(e) => setCodigo(e.target.value)}
        placeholder="K7P2QX"
        maxLength={6}
        aria-label="Competition code"
      />
      <button className="boton boton-azul" type="submit">
        Join competition
      </button>
    </form>
  );
}
