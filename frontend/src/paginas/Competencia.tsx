import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, mensajeDeError } from "../api/cliente";
import type { DetalleCompetencia } from "../api/tipos";
import FichaCompetencia from "../componentes/competencia/FichaCompetencia";
import PartidaCompetencia, { type DatosPartida } from "../componentes/competencia/PartidaCompetencia";
import TablaRanking from "../componentes/competencia/TablaRanking";
import { Cargando } from "../componentes/Diseno";
import Mensaje from "../componentes/Mensaje";
import { useConsulta } from "../hooks/useConsulta";
import { useSesion } from "../sesion/SesionContexto";
import { medalla } from "../utilidades/formato";

// Una competencia: su ficha, el boton para jugar y el ranking.
export default function Competencia() {
  const { codigo = "" } = useParams();
  const { usuario } = useSesion();
  const { datos: detalle, error, recargar } = useConsulta<DetalleCompetencia>(`/competencias/${codigo}`);
  const [partida, setPartida] = useState<DatosPartida | null>(null);
  const [errorJuego, setErrorJuego] = useState<string | null>(null);

  async function jugar() {
    setErrorJuego(null);
    try {
      setPartida(await api.post<DatosPartida>(`/competencias/${codigo}/iniciar`));
    } catch (e) {
      setErrorJuego(mensajeDeError(e));
    }
  }

  function alTerminar() {
    setPartida(null);
    recargar(); // ranking actualizado
  }

  if (error) return <Mensaje tipo="mal" texto={error} />;
  if (!detalle) return <Cargando />;
  if (partida) return <PartidaCompetencia codigo={codigo} partida={partida} onTerminar={alTerminar} />;

  const yo = detalle.ranking.find((fila) => fila.nombre_usuario === usuario?.nombreUsuario);

  return (
    <>
      <Link to="/competencias" className="volver">
        ← Competitions
      </Link>
      <section className="tarjeta">
        <FichaCompetencia detalle={detalle} />
        {errorJuego && <Mensaje tipo="mal" texto={errorJuego} />}

        {detalle.miEstado === "terminado" && yo ? (
          <Mensaje
            tipo="bien"
            texto={`${medalla(yo.puesto)} You placed #${yo.puesto} with ${yo.aciertos} of ${detalle.total} correct answers.`}
          />
        ) : (
          <div className="aviso-juego">
            <p>
              Answer the {detalle.total} exercises. <b>You get only one try for each one</b> and there are no hints. The
              most correct answers wins; in a tie, the fastest player wins.
            </p>
            <button className="boton boton-verde" onClick={jugar}>
              {detalle.miEstado === "jugando" ? "Continue where I left off ▶" : "Play! ▶"}
            </button>
          </div>
        )}
      </section>

      <section className="tarjeta">
        <h2>Ranking</h2>
        <TablaRanking filas={detalle.ranking} total={detalle.total} miNombre={usuario?.nombreUsuario} />
      </section>
    </>
  );
}
