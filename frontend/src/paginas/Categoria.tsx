import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Cargando } from "../componentes/Diseno";
import Mensaje from "../componentes/Mensaje";
import { useCategorias } from "../hooks/useConsulta";
import { INFO_MODALIDAD } from "../utilidades/formato";

// Una opcion principal: se elige el nivel (libre) y luego la modalidad.
export default function Categoria() {
  const { categoria: codigo } = useParams();
  const { categorias, error } = useCategorias();
  const [nivelElegido, setNivelElegido] = useState("basico");

  if (error) return <Mensaje tipo="mal" texto={error} />;
  if (!categorias) return <Cargando />;
  const categoria = categorias.find((c) => c.codigo === codigo);
  if (!categoria) return <Mensaje tipo="mal" texto="That option doesn't exist." />;

  const nivel = categoria.niveles.find((n) => n.codigo === nivelElegido) ?? categoria.niveles[0]!;

  return (
    <section className="tarjeta">
      <Link to="/" className="volver">
        ← Main menu
      </Link>
      <h1 className="titulo">
        {categoria.icono} {categoria.nombre}
      </h1>

      <div className="pestanas">
        {categoria.niveles.map((n) => (
          <button
            key={n.codigo}
            className={n.codigo === nivel.codigo ? "pestana activa" : "pestana"}
            onClick={() => setNivelElegido(n.codigo)}
          >
            {n.nombre}
            <small>{n.total} exercises</small>
          </button>
        ))}
      </div>

      <div className="lista-modalidades">
        {categoria.modalidades.map((modalidad) => {
          const info = INFO_MODALIDAD[modalidad];
          const dominados = nivel.dominados[modalidad] ?? 0;
          return (
            <Link
              key={modalidad}
              to={`/practicar/${categoria.codigo}/${nivel.codigo}/${modalidad}`}
              className="tarjeta-modalidad"
            >
              <span className="opcion-icono">{info.icono}</span>
              <div>
                <strong>{info.nombre}</strong>
                <small>{info.descripcion}</small>
                <div className="barra barra-chica">
                  <div
                    className="barra-relleno"
                    style={{ width: `${(dominados / Math.max(nivel.total, 1)) * 100}%` }}
                  />
                </div>
              </div>
              <span className="contador">
                {dominados}/{nivel.total}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
