interface Props {
  indice: number;
  hechos: boolean[]; // un valor por ejercicio: true = ya dominado
  onIr: (nuevoIndice: number) => void;
}

// Botones ◀ ▶ y una fila de puntos (uno por ejercicio).
// Verde = ya dominado; se puede saltar haciendo clic en un punto.
export default function Navegacion({ indice, hechos, onIr }: Props) {
  return (
    <div className="navegacion">
      <button className="boton boton-flecha" onClick={() => onIr(indice - 1)} aria-label="Previous">
        ◀
      </button>
      <div className="puntos">
        {hechos.map((hecho, i) => {
          let clase = "punto";
          if (hecho) clase += " punto-hecho";
          if (i === indice) clase += " punto-actual";
          return <button key={i} className={clase} onClick={() => onIr(i)} aria-label={`Exercise ${i + 1}`} />;
        })}
      </div>
      <button className="boton boton-flecha" onClick={() => onIr(indice + 1)} aria-label="Next">
        ▶
      </button>
    </div>
  );
}
