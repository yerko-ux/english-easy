import { useState } from "react";
import { api } from "../../api/cliente";
import type { EjercicioCompetencia, EntradaRespuesta, ResultadoCompetencia } from "../../api/tipos";
import Ejercicio from "../ejercicio/Ejercicio";

export interface DatosPartida {
  total: number;
  respondidas: number;
  ejercicios: EjercicioCompetencia[]; // solo los que faltan (si retoma, ya respondio algunos)
}

interface Props {
  codigo: string;
  partida: DatosPartida;
  onTerminar: () => void;
}

/** Juego de una competencia: un ejercicio tras otro, un solo intento, sin ayudas. */
export default function PartidaCompetencia({ codigo, partida, onTerminar }: Props) {
  const [indice, setIndice] = useState(0);
  const [progreso, setProgreso] = useState({ respondidas: partida.respondidas, aciertos: 0 });

  const ejercicio = partida.ejercicios[indice]!;
  const yaRespondidosAntes = partida.total - partida.ejercicios.length;
  const esElUltimo = indice + 1 >= partida.ejercicios.length;

  async function responder(entrada: EntradaRespuesta) {
    const r = await api.post<ResultadoCompetencia>(`/competencias/${codigo}/responder`, {
      orden: ejercicio.orden,
      ...entrada,
    });
    setProgreso({ respondidas: r.respondidas, aciertos: r.aciertos });
    return r;
  }

  function siguiente() {
    if (esElUltimo) onTerminar();
    else setIndice(indice + 1);
  }

  return (
    <section className="tarjeta">
      <div className="encabezado-leccion">
        <h1 className="titulo-chico">
          🏆 {codigo} · Exercise {yaRespondidosAntes + indice + 1} of {partida.total}
        </h1>
        <span className="contador">✓ {progreso.aciertos}</span>
      </div>
      <div className="barra">
        <div className="barra-relleno" style={{ width: `${(progreso.respondidas / partida.total) * 100}%` }} />
      </div>
      <Ejercicio
        key={ejercicio.orden}
        ejercicio={ejercicio}
        responder={responder}
        unSoloIntento
        onSiguiente={siguiente}
        textoSiguiente={esElUltimo ? "See results 🏁" : "Next →"}
      />
    </section>
  );
}
