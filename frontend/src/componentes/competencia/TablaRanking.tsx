import type { FilaRanking } from "../../api/tipos";
import { formatearTiempo, medalla } from "../../utilidades/formato";

interface Props {
  filas: FilaRanking[];
  total: number;
  miNombre?: string;
}

/** Ranking de una competencia: puesto, usuario, aciertos y tiempo. */
export default function TablaRanking({ filas, total, miNombre }: Props) {
  if (filas.length === 0) {
    return <p className="ayuda">Nobody has played yet. Share the code with your classmates!</p>;
  }
  return (
    <table className="tabla tabla-ranking">
      <thead>
        <tr>
          <th>Place</th>
          <th>User</th>
          <th>Correct</th>
          <th>Time</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((fila) => (
          <tr key={fila.nombre_usuario} className={fila.nombre_usuario === miNombre ? "fila-mia" : undefined}>
            <td className="puesto">{medalla(fila.puesto)}</td>
            <td>{fila.nombre_usuario}</td>
            <td>
              <strong>{fila.aciertos}</strong>/{total}
            </td>
            <td>{fila.terminado ? formatearTiempo(fila.milisegundos) : `playing (${fila.respondidas}/${total})`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
