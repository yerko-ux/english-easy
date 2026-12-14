import { useState } from "react";
import { mensajeDeError } from "../../api/cliente";
import type { EntradaRespuesta, Ejercicio as DatosEjercicio, ResultadoRespuesta } from "../../api/tipos";
import Mensaje from "../Mensaje";
import Enunciado from "./Enunciado";
import { EntradaSegunModalidad } from "./Entradas";

// Un ejercicio de cualquier modalidad. Lo usan la practica y la competencia.
// El padre le pone key={...} para que cada ejercicio nuevo empiece "limpio".

interface Props {
  ejercicio: DatosEjercicio;
  /** Envia la respuesta al servidor y devuelve la evaluacion. */
  responder: (entrada: EntradaRespuesta) => Promise<ResultadoRespuesta>;
  /** Solo en practica: pista y mostrar respuesta. En competencia no hay ayudas. */
  ayudas?: {
    pista: () => Promise<string>;
  };
  /** Competencia: despues de responder ya no se puede reintentar. */
  unSoloIntento?: boolean;
  onSiguiente: () => void;
  textoSiguiente?: string;
}

type Fase = "respondiendo" | "enviando" | "resuelto";

interface Retro {
  tipo: "bien" | "mal" | "info";
  texto: string;
  palabras?: string[];
}

/** Que mostrar despues de responder y si se puede volver a intentar. */
function interpretar(r: ResultadoRespuesta, unSoloIntento: boolean): { retro: Retro; fase: Fase } {
  const acierto = r.resultado !== "incorrecto";
  if (acierto) return { retro: { tipo: "bien", texto: r.mensaje, palabras: r.palabrasFallidas }, fase: "resuelto" };
  if (!unSoloIntento)
    return { retro: { tipo: "mal", texto: r.mensaje, palabras: r.palabrasFallidas }, fase: "respondiendo" };
  // En competencia no hay segundo intento: en vez de "vuelve a intentarlo" se muestra la respuesta
  return { retro: { tipo: "mal", texto: `Incorrect. The answer was: "${r.respuestaCorrecta}"` }, fase: "resuelto" };
}

function PalabrasFallidas({ palabras = [] }: { palabras?: string[] }) {
  if (palabras.length === 0) return null;
  return (
    <div className="palabras-fallidas">
      {palabras.map((palabra) => (
        <span key={palabra}>{palabra}</span>
      ))}
    </div>
  );
}

export default function Ejercicio({ ejercicio, responder, ayudas, unSoloIntento = false, ...props }: Props) {
  const [fase, setFase] = useState<Fase>("respondiendo");
  const [retro, setRetro] = useState<Retro | null>(null);
  const [pista, setPista] = useState<string | null>(null);
  const mostrarError = (error: unknown) => setRetro({ tipo: "mal", texto: mensajeDeError(error) });

  async function enviar(entrada: EntradaRespuesta) {
    setFase("enviando");
    try {
      const resultado = interpretar(await responder(entrada), unSoloIntento);
      setRetro(resultado.retro);
      setFase(resultado.fase);
    } catch (error) {
      mostrarError(error);
      setFase("respondiendo");
    }
  }

  async function verPista() {
    if (ayudas) setPista(await ayudas.pista().catch((error) => mensajeDeError(error)));
  }

  return (
    <div className="ejercicio">
      <Enunciado ejercicio={ejercicio} />
      <EntradaSegunModalidad
        ejercicio={ejercicio}
        deshabilitado={fase !== "respondiendo"}
        conError={retro?.tipo === "mal"}
        onEnviar={enviar}
        onError={(texto) => setRetro({ tipo: "mal", texto })}
      />

      {ayudas && fase !== "resuelto" && (
        <div className="fila">
          <button className="boton boton-borde" onClick={verPista}>
            💡 Hint
          </button>
        </div>
      )}
      {pista && <p className="pista">{pista}</p>}

      {retro && (
        <Mensaje
          tipo={retro.tipo}
          texto={retro.texto}
          onSiguiente={fase === "resuelto" ? props.onSiguiente : undefined}
          textoSiguiente={props.textoSiguiente}
        >
          <PalabrasFallidas palabras={retro.palabras} />
        </Mensaje>
      )}
    </div>
  );
}
