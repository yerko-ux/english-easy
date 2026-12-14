import { useState } from "react";
import type { DetalleCompetencia } from "../../api/tipos";
import { NOMBRE_MODO } from "../../utilidades/formato";

/** Codigo para compartir (se copia con un clic) y datos de la competencia. */
export default function FichaCompetencia({ detalle }: { detalle: DetalleCompetencia }) {
  const [copiado, setCopiado] = useState(false);

  async function copiarCodigo() {
    try {
      await navigator.clipboard.writeText(detalle.codigo);
      setCopiado(true);
    } catch {
      setCopiado(false); // el navegador no dio permiso: el codigo igual se ve en pantalla
    }
  }

  return (
    <div className="cabecera-competencia">
      <div>
        <p className="ayuda">Code to share</p>
        <button className="codigo-grande" onClick={copiarCodigo} title="Copy code">
          {detalle.codigo} {copiado ? "✓" : "📋"}
        </button>
      </div>
      <dl className="datos-competencia">
        <dt>Category</dt>
        <dd>
          {detalle.categoria} · {detalle.nivel}
        </dd>
        <dt>Mode</dt>
        <dd>{NOMBRE_MODO[detalle.modo]}</dd>
        <dt>Exercises</dt>
        <dd>{detalle.total}</dd>
        <dt>Created by</dt>
        <dd>{detalle.creador}</dd>
      </dl>
    </div>
  );
}
