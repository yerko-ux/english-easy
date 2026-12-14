import { useEffect, useRef, useState } from "react";
import { escucharMicrofono, reconocimientoDisponible } from "../utilidades/voz";
import { porcentajeLetra } from "./logicaKaraoke";

// La eliminacion del canal central solo reduce voces mezcladas al centro.
// No sustituye una pista instrumental profesional.
export interface MotorAudio {
  contexto: AudioContext;
  normal: GainNode;
  vozReducida: GainNode;
}

export function crearMotorAudio(audio: HTMLAudioElement): MotorAudio {
  const contexto = new AudioContext();
  const origen = contexto.createMediaElementSource(audio);
  const normal = contexto.createGain();
  origen.connect(normal);
  normal.connect(contexto.destination);
  const separador = contexto.createChannelSplitter(2);
  const izquierdo = contexto.createGain();
  const derecho = contexto.createGain();
  const suma = contexto.createGain();
  const vozReducida = contexto.createGain();
  izquierdo.gain.value = 0.8;
  derecho.gain.value = -0.8;
  vozReducida.gain.value = 0;
  origen.connect(separador);
  separador.connect(izquierdo, 0);
  separador.connect(derecho, 1);
  izquierdo.connect(suma);
  derecho.connect(suma);
  suma.connect(vozReducida);
  vozReducida.connect(contexto.destination);
  return { contexto, normal, vozReducida };
}

/** Reintenta escuchar tras silencios largos sin mover ni parar la musica. */
export function useMicrofono(textoEsperado: string) {
  const [encendido, setEncendido] = useState(false);
  const [escuchado, setEscuchado] = useState("");
  const [estimacion, setEstimacion] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const habilitado = useRef(false);
  const ejecutando = useRef(false);
  const detener = useRef<() => void>(() => {});
  const textoRef = useRef(textoEsperado);
  textoRef.current = textoEsperado;

  useEffect(() => () => {
    habilitado.current = false;
    detener.current();
  }, []);

  async function bucle() {
    if (ejecutando.current) return;
    ejecutando.current = true;
    while (habilitado.current) {
      try {
        const escucha = escucharMicrofono({
          maximoEscuchando: 12_000,
          silencioParaTerminar: 2_500,
          alOirParcial: setEscuchado,
        });
        detener.current = escucha.detener;
        const frases = await escucha.resultado;
        if (!habilitado.current) break;
        const transcripcion = frases[0]?.trim() ?? "";
        if (transcripcion) {
          setEscuchado(transcripcion);
          setEstimacion(porcentajeLetra(textoRef.current, transcripcion));
        }
      } catch (e) {
        const mensaje = e instanceof Error ? e.message : "Microphone error.";
        if (!mensaje.includes("didn't hear") && !mensaje.includes("no-speech")) {
          setError(mensaje);
          habilitado.current = false;
          setEncendido(false);
        }
      }
      if (habilitado.current) await new Promise((resolver) => setTimeout(resolver, 350));
    }
    ejecutando.current = false;
  }

  function cambiar() {
    if (habilitado.current) {
      habilitado.current = false;
      detener.current();
      setEncendido(false);
      return;
    }
    if (!reconocimientoDisponible()) {
      setError("Use Chrome or Edge and allow microphone access.");
      return;
    }
    setError(null);
    setEstimacion(null);
    habilitado.current = true;
    setEncendido(true);
    void bucle();
  }

  return { encendido, escuchado, estimacion, error, cambiar };
}
