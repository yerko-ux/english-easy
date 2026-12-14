import { Link } from "react-router-dom";
import Mensaje from "../componentes/Mensaje";
import { pronunciar } from "../utilidades/voz";
import { CANCIONES } from "./datosKaraoke";
import { BarraTiempo, Escenario, PanelPersonalizado } from "./KaraokeVista";
import { NIVELES, permisoNivel, type useReproductorKaraoke } from "./useReproductorKaraoke";
import type { Dificultad } from "./logicaKaraoke";

type Control = ReturnType<typeof useReproductorKaraoke>;

function Dificultades({ control }: { control: Control }) {
  return (
    <div className="karaoke-niveles" aria-label="Difficulty">
      {NIVELES.map((opcion) => (
        <button
          key={opcion.id} type="button"
          className={`boton boton-chico ${control.nivel === opcion.id ? "boton-azul" : "boton-borde"}`}
          disabled={!permisoNivel(opcion.id, control.nivelesHechos)}
          title={permisoNivel(opcion.id, control.nivelesHechos) ? opcion.ayuda : "Finish the previous level to unlock"}
          onClick={() => control.cambiarNivel(opcion.id)}
        >
          {control.nivelesHechos.includes(opcion.id) ? "✓ " : ""}{opcion.nombre}
          {!permisoNivel(opcion.id, control.nivelesHechos) && " 🔒"}
        </button>
      ))}
      <span className="karaoke-nivel-ayuda">{NIVELES.find((opcion) => opcion.id === control.nivel)?.ayuda}</span>
    </div>
  );
}

function ControlesAudio({ control }: { control: Control }) {
  return (
    <div className="karaoke-botones">
      <button className="boton boton-borde" onClick={() => control.buscar(control.tiempo - 10)}>↶ 10s</button>
      <button className="boton boton-verde karaoke-play" onClick={() => void control.reproducir()}>
        {control.reproduciendo ? "⏸ Pause" : "▶ Play"}
      </button>
      <button className="boton boton-borde" onClick={() => control.buscar(control.tiempo + 10)}>10s ↷</button>
      <button className="boton boton-borde" onClick={() => {
        control.buscar(0);
        control.audioRef.current?.pause();
      }}>↺ Restart</button>
      {control.nivel === "advanced" && (
        <>
          <button className="boton boton-azul" onClick={() => control.aplicarVozReducida(!control.vozReducida)}>
            {control.vozReducida ? "🎤 Original vocals" : "🎼 Reduce vocals"}
          </button>
          <button className="boton boton-borde" onClick={() => control.setMostrarEnDificil((valor) => !valor)}>
            {control.mostrarEnDificil ? "Hide lyrics" : "Show lyrics"}
          </button>
        </>
      )}
    </div>
  );
}

function ControlesMicrofono({ control }: { control: Control }) {
  const mic = control.microfono;
  return (
    <div className="karaoke-microfono">
      <button
        className={`boton ${mic.encendido ? "boton-azul" : "boton-borde"}`}
        aria-pressed={mic.encendido} onClick={mic.cambiar}
      >{mic.encendido ? "🎙 Mic ON · Turn off" : "🎤 Turn mic on"}</button>
      <div className="karaoke-voz">
        <strong>{mic.encendido ? "Listening continuously" : "Mic off · Music controls work independently"}</strong>
        <small>{mic.escuchado ? `Heard: "${mic.escuchado}"` : "Long intros won't turn the mic off."}</small>
        {mic.estimacion !== null && <small>Latest lyric match: ~{mic.estimacion}%</small>}
      </div>
      {control.nivel !== "advanced" && control.actual.texto && (
        <button className="boton boton-borde boton-chico" onClick={() => pronunciar(control.actual.texto, true)}>
          🐢 Hear line
        </button>
      )}
    </div>
  );
}

function mensajeLogro(nivel: Dificultad): string {
  if (nivel === "basic") return "Medium is unlocked.";
  if (nivel === "intermediate") return "Hard is unlocked.";
  return "All levels completed!";
}

function Opciones({ control }: { control: Control }) {
  return (
    <details className="karaoke-opciones">
      <summary>Options</summary>
      <PanelPersonalizado onCrear={(nueva) => control.cambiarCancion("custom", nueva)} />
      <small>Headphones help the microphone hear your voice clearly. Vocal reduction may not remove the singer completely.</small>
    </details>
  );
}

export function KaraokeInterfaz({ control }: { control: Control }) {
  return (
    <section className="tarjeta karaoke-pagina">
      <div className="karaoke-cabecera">
        <Link to="/" className="volver">← Main menu</Link>
        <h1 className="titulo">🎵 Karaoke Practice</h1>
        <select
          className="campo karaoke-selector" aria-label="Choose song"
          value={control.idCancion} onChange={(e) => control.cambiarCancion(e.target.value)}
        >
          {CANCIONES.map((opcion) => <option key={opcion.id} value={opcion.id}>{opcion.titulo} — {opcion.artista}</option>)}
          {control.personalizada && <option value="custom">{control.personalizada.titulo} — My song</option>}
        </select>
      </div>
      <div className="karaoke-contenido">
        <div className="karaoke-central">
          <Dificultades control={control} />
          <Escenario
            cancion={control.cancion} nivel={control.nivel} marcas={control.marcas} tiempo={control.tiempo}
            mostrarEnDificil={control.mostrarEnDificil} completado={control.termino}
          />
          <BarraTiempo tiempo={control.tiempo} duracion={control.duracion} marcas={control.marcas} onBuscar={control.buscar} />
          <ControlesAudio control={control} />
          <ControlesMicrofono control={control} />
          {control.errorAudio && <Mensaje tipo="mal" texto={control.errorAudio} />}
          {control.microfono.error && <Mensaje tipo="mal" texto={control.microfono.error} />}
          {control.termino && <div className="karaoke-logro">🎉 {mensajeLogro(control.nivel)}</div>}
          <Opciones control={control} />
        </div>
      </div>
      <audio
        ref={control.audioRef} src={control.cancion.audio} preload="metadata"
        onLoadedMetadata={(e) => control.setDuracion(e.currentTarget.duration)}
        onTimeUpdate={(e) => control.setTiempo(e.currentTarget.currentTime)}
        onPlay={() => control.setReproduciendo(true)}
        onPause={() => control.setReproduciendo(false)}
        onEnded={control.alTerminar}
      />
    </section>
  );
}
