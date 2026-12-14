// Pruebas del microfono con un reconocedor FALSO que imita a Chrome.
// (El microfono real no se puede probar automaticamente: necesita una persona hablando.)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TIEMPOS, escucharMicrofono, type EventoResultado, type Reconocedor } from "./voz";

/** Imita el SpeechRecognition de Chrome: las pruebas deciden cuando "habla" la persona. */
class ReconocedorFalso implements Reconocedor {
  static ultimo: ReconocedorFalso;
  lang = "";
  maxAlternatives = 1;
  interimResults = false;
  continuous = false;
  onstart: (() => void) | null = null;
  onresult: ((evento: EventoResultado) => void) | null = null;
  onerror: ((evento: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  detenido = false;
  /** Lo que Chrome entrega como final cuando se le pide detenerse (null = nada). */
  finalAlDetener: string[] | null = null;

  constructor() {
    ReconocedorFalso.ultimo = this;
  }
  start() {
    setTimeout(() => this.onstart?.(), 300); // el microfono tarda en encenderse
  }
  stop() {
    if (this.detenido) return;
    this.detenido = true;
    if (this.finalAlDetener) this.emitir(this.finalAlDetener, true);
    this.onend?.();
  }
  /** Simula que Chrome entendio algo (provisional o final). */
  emitir(alternativas: string[], esFinal: boolean) {
    const tramo = Object.assign(
      alternativas.map((transcript) => ({ transcript })),
      { isFinal: esFinal },
    );
    this.onresult?.({ resultIndex: 0, results: [tramo] });
  }
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("escucharMicrofono", () => {
  it("avisa cuando el microfono esta listo (recien ahi conviene hablar)", () => {
    const alEmpezar = vi.fn();
    escucharMicrofono({ alEmpezar }, ReconocedorFalso);
    expect(alEmpezar).not.toHaveBeenCalled(); // todavia se esta encendiendo
    vi.advanceTimersByTime(300);
    expect(alEmpezar).toHaveBeenCalledOnce();
  });

  it("usa ingles, varias alternativas y texto provisional", () => {
    escucharMicrofono({}, ReconocedorFalso);
    const r = ReconocedorFalso.ultimo;
    expect([r.lang, r.maxAlternatives, r.interimResults, r.continuous]).toEqual(["en-US", 10, true, false]);
  });

  it("muestra lo que va entendiendo mientras la persona habla", () => {
    const alOirParcial = vi.fn();
    escucharMicrofono({ alOirParcial }, ReconocedorFalso);
    vi.advanceTimersByTime(300);
    ReconocedorFalso.ultimo.emitir(["I pla"], false);
    ReconocedorFalso.ultimo.emitir(["I play socc"], false);
    expect(alOirParcial).toHaveBeenLastCalledWith("I play socc");
  });

  it("NO espera a Chrome: tras un silencio corto termina solo y entrega el resultado", async () => {
    const escucha = escucharMicrofono({}, ReconocedorFalso);
    const r = ReconocedorFalso.ultimo;
    r.finalAlDetener = ["I play soccer", "I play soccer."];
    vi.advanceTimersByTime(300);
    r.emitir(["I play soccer"], false);

    vi.advanceTimersByTime(TIEMPOS.silencioParaTerminar - 1);
    expect(r.detenido).toBe(false); // todavia dentro del margen
    vi.advanceTimersByTime(1);
    expect(r.detenido).toBe(true);
    await expect(escucha.resultado).resolves.toEqual(["I play soccer", "I play soccer."]);
  });

  it("si Chrome se corta sin entregar el final, usa el ultimo texto provisional", async () => {
    const escucha = escucharMicrofono({}, ReconocedorFalso);
    vi.advanceTimersByTime(300);
    ReconocedorFalso.ultimo.emitir(["eight"], false);
    vi.advanceTimersByTime(TIEMPOS.silencioParaTerminar);
    await expect(escucha.resultado).resolves.toEqual(["eight"]);
  });

  it("la persona puede terminar antes tocando el boton otra vez", async () => {
    const escucha = escucharMicrofono({}, ReconocedorFalso);
    ReconocedorFalso.ultimo.finalAlDetener = ["eat"];
    vi.advanceTimersByTime(300);
    escucha.detener();
    await expect(escucha.resultado).resolves.toEqual(["eat"]);
  });

  it("nunca escucha mas del maximo aunque haya ruido constante", async () => {
    const escucha = escucharMicrofono({}, ReconocedorFalso);
    vi.advanceTimersByTime(300);
    vi.advanceTimersByTime(TIEMPOS.maximoEscuchando);
    expect(ReconocedorFalso.ultimo.detenido).toBe(true);
    await expect(escucha.resultado).resolves.toEqual([]);
  });

  it("si no hubo voz, explica el problema en ingles simple", async () => {
    const escucha = escucharMicrofono({}, ReconocedorFalso);
    ReconocedorFalso.ultimo.onerror?.({ error: "no-speech" });
    await expect(escucha.resultado).rejects.toThrow(/didn't hear anything/);
  });

  it("si ya habia texto, un corte del microfono no es un error", async () => {
    const escucha = escucharMicrofono({}, ReconocedorFalso);
    const r = ReconocedorFalso.ultimo;
    vi.advanceTimersByTime(300);
    r.emitir(["run"], false);
    r.onerror?.({ error: "aborted" });
    r.onend?.();
    await expect(escucha.resultado).resolves.toEqual(["run"]);
  });

  it("sin reconocimiento de voz (Firefox), pide usar Chrome o Edge", async () => {
    vi.stubGlobal("window", {}); // una ventana sin SpeechRecognition
    await expect(escucharMicrofono().resultado).rejects.toThrow(/Chrome or Microsoft Edge/);
  });
});
