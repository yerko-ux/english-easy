import { useEffect, useMemo, useRef, useState } from "react";
import { useSesion } from "../sesion/SesionContexto";
import { CANCIONES, type CancionKaraoke } from "./datosKaraoke";
import { crearMarcas, textoParaNivel, type Dificultad } from "./logicaKaraoke";
import { crearMotorAudio, useMicrofono, type MotorAudio } from "./useKaraokeAudio";

type NivelesSuperados = Record<string, Dificultad[]>;

export const NIVELES: { id: Dificultad; nombre: string; ayuda: string }[] = [
  { id: "basic", nombre: "Easy", ayuda: "Sing one line at a time." },
  { id: "intermediate", nombre: "Medium", ayuda: "Sing an entire verse at a time." },
  { id: "advanced", nombre: "Hard", ayuda: "Sing without prompts. Try reducing the singer's voice." },
];

export function permisoNivel(nivel: Dificultad, terminados: Dificultad[]): boolean {
  return nivel === "basic" || (nivel === "intermediate" && terminados.includes("basic")) ||
    (nivel === "advanced" && terminados.includes("intermediate"));
}

function leerGuardado<T>(clave: string, valorInicial: T): T {
  try {
    return JSON.parse(localStorage.getItem(clave) ?? "null") as T ?? valorInicial;
  } catch {
    return valorInicial;
  }
}

export function useReproductorKaraoke() {
  const { usuario } = useSesion();
  const claveProgreso = `english-easy-karaoke-v2-${usuario?.id ?? "local"}`;
  const [progreso, setProgreso] = useState<NivelesSuperados>(() => leerGuardado(claveProgreso, {}));
  const [idCancion, setIdCancion] = useState(CANCIONES[0]!.id);
  const [personalizada, setPersonalizada] = useState<CancionKaraoke | null>(null);
  const [nivel, setNivel] = useState<Dificultad>("basic");
  const [tiempo, setTiempo] = useState(0);
  const [duracion, setDuracion] = useState(CANCIONES[0]!.duracion);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [termino, setTermino] = useState(false);
  const [mostrarEnDificil, setMostrarEnDificil] = useState(false);
  const [vozReducida, setVozReducida] = useState(false);
  const [errorAudio, setErrorAudio] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const motorRef = useRef<MotorAudio | null>(null);
  const cancion = idCancion === "custom" ? personalizada ?? CANCIONES[0]! :
    CANCIONES.find((opcion) => opcion.id === idCancion) ?? CANCIONES[0]!;
  const marcas = useMemo(() => crearMarcas(cancion), [cancion]);
  const actual = textoParaNivel(cancion, marcas, tiempo, nivel);
  const microfono = useMicrofono(actual.texto);
  const nivelesHechos = progreso[cancion.id] ?? [];

  useEffect(() => () => {
    const motor = motorRef.current;
    if (motor) void motor.contexto.close();
  }, []);

  function aplicarVozReducida(reducir: boolean) {
    const audio = audioRef.current;
    if (!audio) return;
    if (!reducir && !motorRef.current) {
      setVozReducida(false);
      return;
    }
    try {
      const motor = motorRef.current ?? crearMotorAudio(audio);
      motorRef.current = motor;
      motor.normal.gain.value = reducir ? 0 : 1;
      motor.vozReducida.gain.value = reducir ? 1 : 0;
      void motor.contexto.resume();
      setVozReducida(reducir);
    } catch {
      setErrorAudio("Vocal reduction is not available in this browser.");
    }
  }

  function cambiarCancion(id: string, nueva?: CancionKaraoke) {
    audioRef.current?.pause();
    if (nueva) setPersonalizada(nueva);
    setIdCancion(id);
    setNivel("basic");
    setTiempo(0);
    setDuracion(nueva?.duracion ?? CANCIONES.find((opcion) => opcion.id === id)?.duracion ?? 180);
    setTermino(false);
    setMostrarEnDificil(false);
    setErrorAudio(null);
    aplicarVozReducida(false);
  }

  function cambiarNivel(nuevo: Dificultad) {
    if (!permisoNivel(nuevo, nivelesHechos)) return;
    audioRef.current?.pause();
    if (audioRef.current) audioRef.current.currentTime = 0;
    setTiempo(0);
    setTermino(false);
    setNivel(nuevo);
    setMostrarEnDificil(false);
    aplicarVozReducida(false);
  }

  function buscar(segundo: number) {
    if (!audioRef.current) return;
    const destino = Math.max(0, Math.min(duracion, segundo));
    audioRef.current.currentTime = destino;
    setTiempo(destino);
    setTermino(false);
  }

  async function reproducir() {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      if (motorRef.current) await motorRef.current.contexto.resume();
      await audio.play();
      setErrorAudio(null);
    } catch {
      setErrorAudio("Audio could not play. Check the file and click Play again.");
    }
  }

  function alTerminar() {
    setReproduciendo(false);
    setTermino(true);
    const actualizado: NivelesSuperados = {
      ...progreso,
      [cancion.id]: Array.from(new Set([...nivelesHechos, nivel])),
    };
    setProgreso(actualizado);
    localStorage.setItem(claveProgreso, JSON.stringify(actualizado));
  }


  return {
    idCancion, personalizada, cancion, nivel, tiempo, duracion, reproduciendo,
    termino, mostrarEnDificil, setMostrarEnDificil, vozReducida, errorAudio,
    audioRef, marcas, actual, microfono, nivelesHechos,
    cambiarCancion, cambiarNivel, buscar, reproducir, alTerminar,
    aplicarVozReducida, setTiempo, setDuracion, setReproduciendo,
  };
}
