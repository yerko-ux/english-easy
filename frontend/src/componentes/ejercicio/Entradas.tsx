import { useEffect, useRef, useState, type FormEvent } from "react";
import { escucharMicrofono, pronunciar, reconocimientoDisponible } from "../../utilidades/voz";
import type { EntradaRespuesta, Ejercicio } from "../../api/tipos";

// Three response methods: type, speak, or choose. The server evaluates answers.

interface PropsBase {
  deshabilitado: boolean;
}

export function EntradaEscritura({
  deshabilitado,
  error,
  onEnviar,
}: PropsBase & { error: boolean; onEnviar: (texto: string) => void }) {
  const [texto, setTexto] = useState("");

  function enviar(evento: FormEvent) {
    evento.preventDefault(); // evita que el formulario recargue la pagina
    if (texto.trim() !== "") onEnviar(texto);
  }

  return (
    <form className="fila" onSubmit={enviar}>
      <input
        className={`campo ${error ? "campo-error" : ""}`}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Type in English…"
        aria-label="Your answer in English"
        autoFocus
        autoComplete="off"
        spellCheck={false}
        disabled={deshabilitado}
      />
      <button className="boton boton-verde" type="submit" disabled={deshabilitado || texto.trim() === ""}>
        Check
      </button>
    </form>
  );
}

export function BotonesAudio({ texto }: { texto: string }) {
  return (
    <div className="fila">
      <button className="boton boton-azul" onClick={() => pronunciar(texto)}>
        🔊 Listen
      </button>
      <button className="boton boton-azul" onClick={() => pronunciar(texto, true)}>
        🐢 Slow
      </button>
    </div>
  );
}

interface PropsPronunciacion extends PropsBase {
  texto: string;
  onEnviar: (transcripciones: string[]) => void;
  onError: (mensaje: string) => void;
}

export function EntradaPronunciacion({ texto, deshabilitado, onEnviar, onError }: PropsPronunciacion) {
  // idle -> preparing -> listening
  const [estado, setEstado] = useState<"inactivo" | "preparando" | "escuchando">("inactivo");
  const [parcial, setParcial] = useState("");
  const detenerEscucha = useRef<() => void>(() => {});

  // Play the target first so the learner can hear it.
  useEffect(() => {
    pronunciar(texto);
  }, [texto]);

  // Stop the microphone when the exercise changes.
  useEffect(() => () => detenerEscucha.current(), []);

  if (!reconocimientoDisponible()) {
    return (
      <div className="mensaje mensaje-mal">
        Your browser can't use the microphone. Open this page in <b>Google Chrome</b> or <b>Microsoft Edge</b>.
      </div>
    );
  }

  async function hablar() {
    if (estado !== "inactivo") {
      detenerEscucha.current(); // segundo toque: terminar ya
      return;
    }
    speechSynthesis.cancel(); // que el microfono no escuche a los parlantes
    setParcial("");
    setEstado("preparando");
    const escucha = escucharMicrofono({ alEmpezar: () => setEstado("escuchando"), alOirParcial: setParcial });
    detenerEscucha.current = escucha.detener;
    try {
      onEnviar(await escucha.resultado);
    } catch (error) {
      onError(error instanceof Error ? error.message : "Microphone error.");
    } finally {
      setEstado("inactivo");
    }
  }

  const textoBoton = { inactivo: "Tap and speak", preparando: "Wait…", escuchando: "Speak now! (tap to finish)" };

  return (
    <>
      <p className="texto-a-leer">{texto}</p>
      <BotonesAudio texto={texto} />
      <button
        className={`boton-microfono ${estado === "escuchando" ? "grabando" : ""}`}
        onClick={hablar}
        disabled={deshabilitado}
      >
        🎤<span>{textoBoton[estado]}</span>
      </button>
      {estado !== "inactivo" && parcial && <p className="lo-que-oigo">I hear: “{parcial}”</p>}
    </>
  );
}

export function EntradaListening({
  audio,
  opciones,
  deshabilitado,
  onEnviar,
}: PropsBase & { audio: string; opciones: string[]; onEnviar: (opcion: string) => void }) {
  const [elegida, setElegida] = useState<string | null>(null);

  // Al aparecer el ejercicio, se reproduce el audio una vez
  useEffect(() => {
    pronunciar(audio);
  }, [audio]);

  return (
    <>
      <BotonesAudio texto={audio} />
      <div className="opciones">
        {opciones.map((opcion) => (
          <button
            key={opcion}
            className={`opcion ${elegida === opcion ? "opcion-elegida" : ""}`}
            disabled={deshabilitado}
            onClick={() => {
              setElegida(opcion);
              onEnviar(opcion);
            }}
          >
            {opcion}
          </button>
        ))}
      </div>
    </>
  );
}

interface PropsSegunModalidad {
  ejercicio: Ejercicio;
  deshabilitado: boolean;
  conError: boolean;
  onEnviar: (entrada: EntradaRespuesta) => void;
  onError: (mensaje: string) => void;
}

/** Elige la forma de responder segun la modalidad del ejercicio. */
export function EntradaSegunModalidad({ ejercicio, deshabilitado, conError, onEnviar, onError }: PropsSegunModalidad) {
  const { modalidad, textoEn, opciones } = ejercicio;
  if (modalidad === "escritura") {
    return (
      <>
        {textoEn && <BotonesAudio texto={textoEn} />}
        <EntradaEscritura
          deshabilitado={deshabilitado}
          error={conError}
          onEnviar={(respuesta) => onEnviar({ respuesta })}
        />
      </>
    );
  }
  if (!textoEn) return null;
  if (modalidad === "pronunciacion") {
    return (
      <EntradaPronunciacion
        texto={textoEn}
        deshabilitado={deshabilitado}
        onEnviar={(transcripciones) => onEnviar({ transcripciones })}
        onError={onError}
      />
    );
  }
  return (
    <EntradaListening
      audio={textoEn}
      opciones={opciones ?? []}
      deshabilitado={deshabilitado}
      onEnviar={(respuesta) => onEnviar({ respuesta })}
    />
  );
}
