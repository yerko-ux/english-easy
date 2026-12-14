import { Link } from "react-router-dom";
import type { ResumenCompetencia } from "../../api/tipos";
import { NOMBRE_MODO, medalla } from "../../utilidades/formato";

/** Competencias que el usuario creo o jugo, con su puesto. */
export default function TablaMisCompetencias({ competencias }: { competencias: ResumenCompetencia[] }) {
  if (competencias.length === 0) {
    return <p className="ayuda">You haven't created or played any competitions yet.</p>;
  }
  return (
    <table className="tabla">
      <thead>
        <tr>
          <th>Code</th>
          <th>Category</th>
          <th>Mode</th>
          <th>Players</th>
          <th>My place</th>
        </tr>
      </thead>
      <tbody>
        {competencias.map((c) => (
          <tr key={c.codigo}>
            <td>
              <Link to={`/competencias/${c.codigo}`} className="codigo">
                {c.codigo}
              </Link>
            </td>
            <td>
              {c.categoria} · {c.nivel}
            </td>
            <td>{NOMBRE_MODO[c.modo]}</td>
            <td>{c.participantes}</td>
            <td>{c.miPuesto ? `${medalla(c.miPuesto)} (${c.misAciertos}/${c.total})` : "Not played"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
