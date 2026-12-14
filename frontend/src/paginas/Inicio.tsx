import { useState } from "react";
import { Link } from "react-router-dom";
import type { Categoria } from "../api/tipos";
import { Cargando } from "../componentes/Diseno";
import Mensaje from "../componentes/Mensaje";
import { useCategorias } from "../hooks/useConsulta";
import { useSesion } from "../sesion/SesionContexto";

/** Porcentaje dominado de una categoria (todas sus modalidades y niveles). */
function porcentaje(categoria: Categoria): number {
  let dominados = 0;
  let total = 0;
  for (const nivel of categoria.niveles) {
    for (const modalidad of categoria.modalidades) {
      dominados += nivel.dominados[modalidad] ?? 0;
      total += nivel.total;
    }
  }
  return total === 0 ? 0 : Math.round((dominados / total) * 100);
}

function TarjetaOpcion({ categoria, onProximamente }: { categoria: Categoria; onProximamente: () => void }) {
  if (!categoria.disponible) {
    return (
      <button className="opcion-principal opcion-bloqueada" onClick={onProximamente}>
        <span className="opcion-icono">{categoria.icono}</span>
        <strong>{categoria.nombre}</strong>
        <span className="etiqueta">Coming soon</span>
      </button>
    );
  }
  const avance = porcentaje(categoria);
  return (
    <Link to={`/practicar/${categoria.codigo}`} className="opcion-principal">
      <span className="opcion-icono">{categoria.icono}</span>
      <strong>{categoria.nombre}</strong>
      <small>{categoria.descripcion}</small>
      <div className="barra barra-chica" title={`${avance}% mastered`}>
        <div className="barra-relleno" style={{ width: `${avance}%` }} />
      </div>
    </Link>
  );
}

export default function Inicio() {
  const { usuario } = useSesion();
  const { categorias, error } = useCategorias();
  const [avisoProximamente, setAvisoProximamente] = useState(false);

  if (error) return <Mensaje tipo="mal" texto={error} />;
  if (!categorias) return <Cargando />;

  return (
    <>
      <h1 className="titulo">Hi, {usuario?.nombreUsuario}! What shall we practice today?</h1>
      <div className="grilla-opciones">
        {categorias.filter((categoria) => categoria.codigo !== "canciones").map((categoria) => (
          <TarjetaOpcion key={categoria.codigo} categoria={categoria} onProximamente={() => setAvisoProximamente(true)} />
        ))}
        <Link to="/questions" className="opcion-principal">
          <span className="opcion-icono">❓</span>
          <strong>Build Questions</strong>
          <small>Learn to form natural English questions step by step.</small>
          <span className="etiqueta">3 difficulty levels</span>
        </Link>
        <Link to="/songs" className="opcion-principal">
          <span className="opcion-icono">🎵</span>
          <strong>Karaoke Practice</strong>
          <small>Practice lyrics, pronunciation, and rhythm with your favorite songs.</small>
          <span className="etiqueta">Add your songs</span>
        </Link>
      </div>
      {avisoProximamente && <Mensaje tipo="info" texto="Keep practicing and come back soon!" />}
    </>
  );
}
