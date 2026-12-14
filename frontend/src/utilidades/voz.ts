// Todo lo relacionado con audio usa la Web Speech API del navegador:
//  - speechSynthesis      -> la computadora HABLA (lee la palabra en ingles)
//  - SpeechRecognition    -> la computadora ESCUCHA el microfono
// No necesita librerias, pero el reconocimiento solo funciona en Chrome o Edge
// (Chrome manda el audio a los servidores de Google: necesita internet).

/** Lee una palabra en voz alta con acento en ingles. */
export function pronunciar(texto: string, lento = false): void {
  speechSynthesis.cancel(); // corta cualquier audio anterior
  const locucion = new SpeechSynthesisUtterance(texto);
  locucion.lang = "en-US";
  locucion.rate = lento ? 0.55 : 0.9;

  const vozInglesa = speechSynthesis.getVoices().find((voz) => voz.lang.startsWith("en"));
  if (vozInglesa) {
    locucion.voice = vozInglesa;
  }
  speechSynthesis.speak(locucion);
}

// TypeScript no trae los tipos de SpeechRecognition, asi que declaramos
// solo lo que usamos.
interface ResultadoReconocido extends ArrayLike<{ transcript: string }> {
  isFinal: boolean;
}
export interface EventoResultado {
  resultIndex: number;
  results: ArrayLike<ResultadoReconocido>;
}
export interface Reconocedor {
  lang: string;
  maxAlternatives: number;
  interimResults: boolean;
  continuous: boolean;
  onstart: (() => void) | null;
  onresult: ((evento: EventoResultado) => void) | null;
  onerror: ((evento: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
export type ConstructorReconocedor = new () => Reconocedor;

function obtenerReconocedor(): ConstructorReconocedor | undefined {
  const ventana = window as unknown as {
    SpeechRecognition?: ConstructorReconocedor;
    webkitSpeechRecognition?: ConstructorReconocedor;
  };
  return ventana.SpeechRecognition ?? ventana.webkitSpeechRecognition;
}

// Brave trae SpeechRecognition, pero bloquea el servicio de Google que lo hace
// funcionar: siempre falla con error "network". Mejor avisar desde el inicio.
function esBrave(): boolean {
  return (navigator as unknown as { brave?: unknown }).brave !== undefined;
}

export function reconocimientoDisponible(): boolean {
  return obtenerReconocedor() !== undefined && !esBrave();
}

const mensajesDeError: Record<string, string> = {
  "not-allowed": "I can't use the microphone. Allow it with the padlock icon in the address bar.",
  "no-speech": "I didn't hear anything. Get closer to the microphone and try again.",
  "audio-capture": "No microphone found.",
  network:
    "Couldn't reach the speech service. Use Google Chrome or Microsoft Edge (not Brave or Opera), check your internet and turn off any VPN.",
};

/** Tiempos (en milisegundos) que deciden cuando dejar de escuchar. */
export const TIEMPOS = {
  // si no llega texto nuevo en 1,5 s, se da por terminado (deja dudar un poco entre palabras)
  silencioParaTerminar: 1500,
  maximoEscuchando: 8000, // nunca escuchar mas de 8 s
};

export interface OpcionesEscucha {
  /** El microfono ya esta grabando: recien ahora conviene hablar. */
  alEmpezar?: () => void;
  /** Texto provisional mientras la persona habla ("I play soc..."). */
  alOirParcial?: (texto: string) => void;
  maximoEscuchando?: number;
  silencioParaTerminar?: number;
  continuous?: boolean;
}

export interface Escucha {
  /** Frases que entendio, de la mas probable a la menos. Lista vacia = nada. */
  resultado: Promise<string[]>;
  /** Terminar ya (la persona toco el boton otra vez). */
  detener: () => void;
}

/**
 * Escucha el microfono una vez.
 * Chrome espera un silencio largo antes de entregar el resultado final; para no
 * hacer esperar al estudiante, se pide el texto provisional y, cuando deja de
 * llegar texto nuevo, se detiene el reconocimiento (Chrome entrega el final enseguida).
 * `Constructor` se puede reemplazar en las pruebas por un reconocedor falso.
 */
export function escucharMicrofono(
  opciones: OpcionesEscucha = {},
  Constructor: ConstructorReconocedor | undefined = obtenerReconocedor(),
): Escucha {
  if (!Constructor) {
    return {
      resultado: Promise.reject(new Error("Your browser can't recognize speech. Use Google Chrome or Microsoft Edge.")),
      detener: () => {},
    };
  }

  const reconocedor = new Constructor();
  reconocedor.lang = "en-US";
  reconocedor.maxAlternatives = 10; // muchas opciones para ser flexibles al corregir
  reconocedor.interimResults = true; // texto provisional mientras habla
  reconocedor.continuous = opciones.continuous ?? false;

  let finales: string[] = [];
  let ultimaParcial = "";
  let temporizadorSilencio: ReturnType<typeof setTimeout> | undefined;
  let temporizadorMaximo: ReturnType<typeof setTimeout> | undefined;
  const detener = () => reconocedor.stop();

  const resultado = new Promise<string[]>((resolver, rechazar) => {
    reconocedor.onstart = () => {
      opciones.alEmpezar?.();
      temporizadorMaximo = setTimeout(detener, opciones.maximoEscuchando ?? TIEMPOS.maximoEscuchando);
    };

    reconocedor.onresult = (evento) => {
      const parciales: string[] = [];
      for (let i = evento.resultIndex; i < evento.results.length; i++) {
        const opcionesDeEsteTramo = evento.results[i]!;
        if (opcionesDeEsteTramo.isFinal) {
          if (opciones.continuous) {
            finales.push(opcionesDeEsteTramo[0]!.transcript.trim());
          } else {
            finales = Array.from({ length: opcionesDeEsteTramo.length }, (_, k) =>
              opcionesDeEsteTramo[k]!.transcript.trim(),
            );
          }
        } else {
          parciales.push(opcionesDeEsteTramo[0]!.transcript);
        }
      }
      if (parciales.length > 0) {
        ultimaParcial = parciales.join(" ").trim();
        opciones.alOirParcial?.(ultimaParcial);
      }
      // Cada vez que llega texto se reinicia la cuenta del silencio
      clearTimeout(temporizadorSilencio);
      temporizadorSilencio = setTimeout(detener, opciones.silencioParaTerminar ?? TIEMPOS.silencioParaTerminar);
    };

    reconocedor.onerror = (evento) => {
      // Si ya habia texto, no es un error para el estudiante: se usa lo entendido
      if ((evento.error === "aborted" || evento.error === "no-speech") && (finales.length || ultimaParcial)) return;
      rechazar(new Error(mensajesDeError[evento.error] ?? "Microphone error."));
    };

    reconocedor.onend = () => {
      clearTimeout(temporizadorSilencio);
      clearTimeout(temporizadorMaximo);
      // Si Chrome no llego a entregar el final, se usa el ultimo texto provisional
      resolver(finales.length > 0 ? (opciones.continuous ? [finales.join(" ")] : finales) : ultimaParcial ? [ultimaParcial] : []);
    };
  });

  reconocedor.start();
  return { resultado, detener };
}
