import type { Ejercicio } from "../../api/tipos";
import { pronunciar } from "../../utilidades/voz";

// Parte superior del ejercicio: la consigna y lo que hay que mirar/escuchar.

function consigna(ejercicio: Ejercicio): string {
  const conDibujo = ejercicio.imagen !== null || ejercicio.emoji !== null;
  switch (ejercicio.modalidad) {
    case "escritura":
      if (ejercicio.pregunta) return "Listen to the answer and type it in English:";
      return conDibujo ? "What is it? Type the English word:" : "Listen and type what you hear:";
    case "pronunciacion":
      return ejercicio.pregunta ? "Answer out loud in English:" : "Read out loud in English:";
    case "listening":
      return "Listen and choose the exact English phrase:";
  }
}

const EMOJI_BY_WORD: Record<string, string> = {
  play: "⚽", eat: "🍽️", read: "📖", learn: "🧠", teach: "🧑‍🏫", practice: "✍️", sleep: "😴",
  write: "📝", sing: "🎤", speak: "🗣️", think: "💭", call: "📞", run: "🏃", talk: "💬",
  dance: "💃", listen: "👂", swim: "🏊", cook: "🍳", drink: "🥤", walk: "🚶", drive: "🚗",
  climb: "🧗", paint: "🎨", cry: "😢", laugh: "😂", ride: "🚴", build: "🏗️", fix: "🔧",
  grow: "🌱", travel: "🧳", wait: "⏳", buy: "🛒", send: "📨", win: "🏆", sneeze: "🤧", whisper: "🤫",
};

export default function Enunciado({ ejercicio }: { ejercicio: Ejercicio }) {
  const palabra = ejercicio.textoEn?.trim().toLowerCase().replace(/[.!?].*$/, "") ?? "";
  const emoji = ejercicio.emoji ?? EMOJI_BY_WORD[palabra] ?? "✨";
  return (
    <>
      <p className="consigna">{consigna(ejercicio)}</p>

      {ejercicio.emoji !== null || ejercicio.imagen !== null ? (
        <div className="marco-imagen">
          <span className="emoji-grande" role="img" aria-label="Picture clue">{emoji}</span>
        </div>
      ) : null}

      {ejercicio.pregunta && (
        <div className="globo-pregunta">
          <button
            className="boton-icono"
            onClick={() => pronunciar(ejercicio.pregunta!.en)}
            aria-label="Listen to the question"
          >
            🔊
          </button>
          <div>
            <strong>{ejercicio.pregunta.en}</strong>

          </div>
        </div>
      )}


    </>
  );
}
