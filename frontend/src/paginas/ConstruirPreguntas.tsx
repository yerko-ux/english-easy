import { useState } from "react";
import { Link } from "react-router-dom";
import Mensaje from "../componentes/Mensaje";

type Difficulty = "basic" | "intermediate" | "advanced";
interface Challenge {
  prompt: string;
  pattern: string;
  example: string;
  answer: string;
}

const CHALLENGES: Record<Difficulty, Challenge[]> = {
  basic: [
    { prompt: "Ask someone about their name.", pattern: "Question word + be + subject", example: "What is your name?", answer: "What is your name?" },
    { prompt: "Ask whether someone likes coffee.", pattern: "Do + subject + base verb + ...?", example: "Do you like tea?", answer: "Do you like coffee?" },
    { prompt: "Ask about a person's age.", pattern: "How old + be + subject?", example: "How old is your brother?", answer: "How old are you?" },
    { prompt: "Ask where someone lives.", pattern: "Where + do/does + subject + base verb?", example: "Where does she work?", answer: "Where do you live?" },
  ],
  intermediate: [
    { prompt: "Ask what someone did yesterday.", pattern: "What + did + subject + base verb?", example: "What did they watch?", answer: "What did you do yesterday?" },
    { prompt: "Ask how often someone exercises.", pattern: "How often + do/does + subject + base verb?", example: "How often does he cook?", answer: "How often do you exercise?" },
    { prompt: "Ask what someone is doing right now.", pattern: "What + am/is/are + subject + verb-ing?", example: "What are they studying?", answer: "What are you doing right now?" },
    { prompt: "Ask whether someone has ever visited London.", pattern: "Have/Has + subject + past participle?", example: "Have you ever tried sushi?", answer: "Have you ever visited London?" },
  ],
  advanced: [
    { prompt: "Ask politely where the nearest station is.", pattern: "Could you tell me + embedded question", example: "Could you tell me where the museum is?", answer: "Could you tell me where the nearest station is?" },
    { prompt: "Ask what someone would do if they won the lottery.", pattern: "What + would + subject + base verb + if ...?", example: "What would you buy if you had more money?", answer: "What would you do if you won the lottery?" },
    { prompt: "Ask how long someone has been learning English.", pattern: "How long + have/has + subject + been + verb-ing?", example: "How long has she been working here?", answer: "How long have you been learning English?" },
    { prompt: "Ask indirectly whether the store is open.", pattern: "Do you know + if/whether + subject + verb?", example: "Do you know if they serve lunch?", answer: "Do you know if the store is open?" },
  ],
};

const LEVELS: { id: Difficulty; label: string }[] = [
  { id: "basic", label: "Basic" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
];

function normalize(value: string) {
  return value.toLowerCase().replace(/[?!.,']/g, "").replace(/\s+/g, " ").trim();
}

export default function ConstruirPreguntas() {
  const [level, setLevel] = useState<Difficulty>("basic");
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(false);
  const challenge = CHALLENGES[level][index]!;
  const total = CHALLENGES[level].length;

  function changeLevel(next: Difficulty) {
    setLevel(next);
    setIndex(0);
    setAnswer("");
    setChecked(false);
    setCorrect(false);
  }

  function checkAnswer() {
    const isCorrect = normalize(answer) === normalize(challenge.answer);
    setChecked(true);
    setCorrect(isCorrect);
  }

  function next() {
    if (!correct) return;
    setIndex((current) => Math.min(current + 1, total - 1));
    setAnswer("");
    setChecked(false);
    setCorrect(false);
  }

  return (
    <section className="tarjeta">
      <Link to="/" className="volver">← Main menu</Link>
      <h1 className="titulo">❓ Build Questions</h1>
      <p className="ayuda">Learn to create questions directly in English. Read the pattern, understand the example, and build your own question.</p>
      <div className="selector-dificultad" aria-label="Choose difficulty">
        {LEVELS.map((item) => (
          <button key={item.id} className={`boton boton-chico ${level === item.id ? "boton-azul" : "boton-borde"}`} onClick={() => changeLevel(item.id)}>{item.label}</button>
        ))}
      </div>
      <div className="barra"><div className="barra-relleno" style={{ width: `${((index + (correct ? 1 : 0)) / total) * 100}%` }} /></div>
      <div className="encabezado-leccion"><h2>{LEVELS.find((item) => item.id === level)?.label} practice</h2><span className="contador">{index + 1}/{total}</span></div>
      <div className="question-lesson-card">
        <p className="consigna">{challenge.prompt}</p>
        <div className="question-pattern"><strong>Question pattern</strong><span>{challenge.pattern}</span></div>
        <div className="question-pattern question-example"><strong>Example</strong><span>{challenge.example}</span></div>
      </div>
      <label className="question-input-label" htmlFor="question-answer">Write your question in English</label>
      <form className="fila" onSubmit={(event) => { event.preventDefault(); checkAnswer(); }}>
        <input id="question-answer" className="campo" value={answer} onChange={(event) => { setAnswer(event.target.value); setChecked(false); setCorrect(false); }} placeholder="Type your question…" autoComplete="off" />
        <button className="boton boton-verde" type="submit" disabled={!answer.trim()}>Check</button>
      </form>
      {checked && (correct ? <Mensaje tipo="bien" texto="Excellent! Your question is correct." onSiguiente={index < total - 1 ? next : undefined} textoSiguiente="Next question →" /> : <Mensaje tipo="mal" texto="Not quite. Review the pattern and try again. The next question unlocks after a correct answer." />)}
      {correct && index === total - 1 && <Mensaje tipo="bien" texto="🎉 You completed this difficulty. Choose another level above or return to the main menu." />}
      <p className="ayuda progreso-secuencial">You must answer correctly to unlock the next question. Use the difficulty buttons to jump to another level at any time.</p>
    </section>
  );
}
