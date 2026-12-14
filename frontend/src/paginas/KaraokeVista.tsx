import { useEffect, useState, type ChangeEvent } from "react";
import type { CancionKaraoke } from "./datosKaraoke";
import {
  cancionPersonalizada, formatoTiempo, palabrasResaltadas, textoParaNivel,
  type Dificultad, type MarcaLetra,
} from "./logicaKaraoke";

export function BarraTiempo({
  tiempo, duracion, marcas, onBuscar,
}: { tiempo: number; duracion: number; marcas: MarcaLetra[]; onBuscar: (segundo: number) => void }) {
  const primera = marcas[0]?.inicio ?? 0;
  const porcentaje = (tiempo / Math.max(1, duracion)) * 100;
  return (
    <div className="karaoke-linea-tiempo">
      <div className="karaoke-tiempos">
        <span>{formatoTiempo(tiempo)}</span>
        <strong>🎤 First line: {formatoTiempo(primera)}</strong>
        <span>{formatoTiempo(duracion)} · {formatoTiempo(duracion - tiempo)} left</span>
      </div>
      <div className="karaoke-regla">
        <input
          type="range" min={0} max={Math.max(1, duracion)} step={0.1} value={Math.min(tiempo, duracion)}
          style={{ background: `linear-gradient(to right, var(--verde) ${porcentaje}%, var(--borde) ${porcentaje}%)` }}
          aria-label="Song timeline: drag to rewind or fast-forward"
          onChange={(evento) => onBuscar(Number(evento.target.value))}
        />
        {marcas.filter((marca) => marca.linea === 0).map((marca) => (
          <button
            key={`${marca.estrofa}-${marca.inicio}`}
            type="button"
            className="karaoke-marca"
            style={{ left: `${(marca.inicio / Math.max(1, duracion)) * 100}%` }}
            title={`Start of section ${marca.estrofa + 1}: ${formatoTiempo(marca.inicio)}`}
            aria-label={`Jump to verse ${marca.estrofa + 1}`}
            onClick={() => onBuscar(marca.inicio)}
          />
        ))}
      </div>
      <div className="karaoke-leyenda"><span><i /> Verse starts</span><span>Drag to replay a line</span></div>
    </div>
  );
}

function LineaIluminada({ marca, tiempo, activa }: { marca: MarcaLetra; tiempo: number; activa: boolean }) {
  return (
    <span className={`karaoke-linea-palabras ${activa ? "es-activa" : ""}`}>
      {palabrasResaltadas(marca, activa ? tiempo : -1).map((palabra, indice) => (
        <span key={indice} className={`karaoke-palabra karaoke-palabra-${activa ? palabra.estado : "pending"}`}>
          {palabra.texto}{" "}
        </span>
      ))}
    </span>
  );
}

export function Escenario({
  cancion, nivel, marcas, tiempo, mostrarEnDificil, completado,
}: {
  cancion: CancionKaraoke; nivel: Dificultad; marcas: MarcaLetra[];
  tiempo: number; mostrarEnDificil: boolean; completado: boolean;
}) {
  const visual: Dificultad = nivel === "advanced" && mostrarEnDificil ? "basic" : nivel;
  const actual = textoParaNivel(cancion, marcas, tiempo, visual);
  const marca = marcas[actual.indice];
  const intro = Math.max(0, (marcas[0]?.inicio ?? 0) - tiempo);
  const oculto = nivel === "advanced" && !mostrarEnDificil;
  const mostrarEstrofa = visual === "intermediate" && marca;
  const estrofa = mostrarEstrofa ? marcas.filter((opcion) => opcion.estrofa === marca.estrofa) : [];
  const proxima = marcas[actual.indice + 1];
  const descanso = marca && proxima && proxima.inicio - marca.finVoz > 4 && tiempo > marca.finVoz + 1;

  let contenido;
  if (completado) {
    contenido = <span>🎉 Great job! Song complete.</span>;
  } else if (intro > 0) {
    contenido = <span>🎶 Get ready · First line in {Math.ceil(intro)}s</span>;
  } else if (oculto) {
    contenido = <span>🎤 Sing from memory!</span>;
  } else if (descanso) {
    contenido = <span>🎶 Music break</span>;
  } else if (mostrarEstrofa) {
    contenido = <div className={`karaoke-parrafo ${estrofa.length > 6 ? "verso-largo" : ""}`}>
      {estrofa.map((linea) => <div key={`${linea.estrofa}-${linea.linea}`}>
        <LineaIluminada marca={linea} tiempo={tiempo} activa={linea === marca} />
      </div>)}
    </div>;
  } else if (marca) {
    contenido = <LineaIluminada marca={marca} tiempo={tiempo} activa />;
  } else {
    contenido = <span>🎶 Get ready to sing!</span>;
  }

  const detalle = completado ? "Well done!" : intro > 0 ? "Listen for the singer." : oculto ? "Show lyrics if you need help."
    : descanso ? `Next: ${proxima?.texto ?? "End of song"}`
      : nivel === "intermediate" ? "Follow the highlighted line." : `Next: ${proxima?.texto ?? "End of song"}`;

  return (
    <div className="karaoke-escenario" aria-label="Karaoke lyrics">
      <div className="karaoke-escenario-etiqueta">
        <span>{cancion.titulo} · {cancion.artista}</span>
        <strong>{intro > 0 ? "INTRO" : descanso ? "MUSIC" : actual.etiqueta}</strong>
      </div>
      <div className={`karaoke-linea-principal ${mostrarEstrofa ? "modo-parrafo" : ""}`} aria-live="off">
        {contenido}
      </div>
      <div className="karaoke-siguiente">{detalle}</div>
    </div>
  );
}

export function PanelPersonalizado({ onCrear }: { onCrear: (cancion: CancionKaraoke) => void }) {
  const [titulo, setTitulo] = useState("");
  const [letra, setLetra] = useState("");
  const [archivo, setArchivo] = useState<string | null>(null);
  const [bpm, setBpm] = useState(100);
  const [intro, setIntro] = useState(8);
  const [duracion, setDuracion] = useState(180);

  useEffect(() => () => {
    if (archivo) URL.revokeObjectURL(archivo);
  }, [archivo]);

  function elegirArchivo(evento: ChangeEvent<HTMLInputElement>) {
    const elegido = evento.target.files?.[0];
    setArchivo(elegido ? URL.createObjectURL(elegido) : null);
  }

  return (
    <details className="karaoke-personalizado">
      <summary>＋ Add your own song</summary>
      <div className="karaoke-formulario">
        <label>Title<input className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} /></label>
        <label>Lyrics (blank line between verses)
          <textarea className="campo" rows={5} value={letra} onChange={(e) => setLetra(e.target.value)} />
        </label>
        <label>Audio or MP4<input className="campo" type="file" accept="audio/*,video/mp4" onChange={elegirArchivo} /></label>
        <div className="karaoke-form-fila">
          <label>BPM<input className="campo" type="number" min={40} max={220} value={bpm} onChange={(e) => setBpm(Number(e.target.value) || 100)} /></label>
          <label>Intro (s)<input className="campo" type="number" min={0} value={intro} onChange={(e) => setIntro(Number(e.target.value) || 0)} /></label>
        </div>
        {archivo && <audio src={archivo} preload="metadata" onLoadedMetadata={(e) => setDuracion(e.currentTarget.duration)} />}
        <button
          className="boton boton-verde boton-chico" type="button"
          disabled={!archivo || !letra.trim() || !titulo.trim()}
          onClick={() => archivo && onCrear(cancionPersonalizada({ titulo, letra, audio: archivo, duracion, bpm, intro }))}
        >Use my song</button>
      </div>
    </details>
  );
}
