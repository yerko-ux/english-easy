import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { ResumenCompetencia } from "../api/tipos";
import FormularioCrearCompetencia from "../componentes/competencia/FormularioCrearCompetencia";
import FormularioUnirse from "../componentes/competencia/FormularioUnirse";
import TablaMisCompetencias from "../componentes/competencia/TablaMisCompetencias";
import Mensaje from "../componentes/Mensaje";
import { useCategorias, useConsulta } from "../hooks/useConsulta";

// Crear una competencia, unirse con un codigo y ver las propias.
export default function Competencias() {
  const navegar = useNavigate();
  const { categorias, error: errorCategorias } = useCategorias();
  const { datos: mias, error: errorMias } = useConsulta<{ competencias: ResumenCompetencia[] }>("/competencias");
  const [error, setError] = useState<string | null>(null);
  const irA = (codigo: string) => navegar(`/competencias/${codigo}`);

  const mensajeError = error ?? errorCategorias ?? errorMias;

  return (
    <>
      <h1 className="titulo">🏆 Competitions</h1>
      {mensajeError && <Mensaje tipo="mal" texto={mensajeError} />}

      <div className="dos-columnas">
        <FormularioCrearCompetencia
          categorias={(categorias ?? []).filter((c) => c.disponible)}
          onCreada={irA}
          onError={setError}
        />
        <FormularioUnirse onCodigo={irA} onError={setError} />
      </div>

      <section className="tarjeta">
        <h2>My competitions</h2>
        {mias ? <TablaMisCompetencias competencias={mias.competencias} /> : <p className="cargando">Loading…</p>}
      </section>
    </>
  );
}
