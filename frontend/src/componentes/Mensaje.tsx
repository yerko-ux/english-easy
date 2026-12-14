import type { ReactNode } from "react";

// Recuadro de retroalimentacion: verde (bien), rojo (mal) o azul (info).
// Si recibe onSiguiente, muestra el boton para continuar.

interface Props {
  tipo: "bien" | "mal" | "info";
  texto: string;
  children?: ReactNode;
  onSiguiente?: () => void;
  textoSiguiente?: string;
}

export default function Mensaje({ tipo, texto, children, onSiguiente, textoSiguiente = "Next →" }: Props) {
  return (
    <div className={`mensaje mensaje-${tipo}`} role="status">
      <div className="mensaje-cuerpo">
        <span>{texto}</span>
        {children}
      </div>
      {onSiguiente && (
        <button className="boton boton-chico boton-blanco" onClick={onSiguiente} autoFocus>
          {textoSiguiente}
        </button>
      )}
    </div>
  );
}
