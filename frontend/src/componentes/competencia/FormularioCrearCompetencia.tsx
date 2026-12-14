import { useState, type FormEvent } from "react";
import { api, mensajeDeError } from "../../api/cliente";
import type { Categoria, Modo } from "../../api/tipos";
import { NOMBRE_MODO } from "../../utilidades/formato";

const CANTIDADES = [5, 10, 15];
const MODOS = Object.keys(NOMBRE_MODO) as Modo[];

interface Props {
  categorias: Categoria[];
  onCreada: (codigo: string) => void;
  onError: (mensaje: string) => void;
}

/** Elegir opcion, nivel, modo y cantidad; el servidor devuelve el codigo para compartir. */
export default function FormularioCrearCompetencia({ categorias, onCreada, onError }: Props) {
  const [categoria, setCategoria] = useState("flashcards");
  const [nivel, setNivel] = useState("basico");
  const [modo, setModo] = useState<Modo>("mixto");
  const [cantidad, setCantidad] = useState(10);
  const [creando, setCreando] = useState(false);

  const niveles = categorias.find((c) => c.codigo === categoria)?.niveles ?? [];

  async function crear(evento: FormEvent) {
    evento.preventDefault();
    setCreando(true);
    try {
      const { codigo } = await api.post<{ codigo: string }>("/competencias", { categoria, nivel, modo, cantidad });
      onCreada(codigo);
    } catch (e) {
      onError(mensajeDeError(e));
      setCreando(false);
    }
  }

  return (
    <form className="tarjeta formulario" onSubmit={crear}>
      <h2>Create a competition</h2>
      <label>
        Category
        <select className="campo" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          {categorias.map((c) => (
            <option key={c.codigo} value={c.codigo}>
              {c.icono} {c.nombre}
            </option>
          ))}
        </select>
      </label>
      <label>
        Level
        <select className="campo" value={nivel} onChange={(e) => setNivel(e.target.value)}>
          {niveles.map((n) => (
            <option key={n.codigo} value={n.codigo}>
              {n.nombre}
            </option>
          ))}
        </select>
      </label>
      <GrupoDeBotones titulo="Mode" opciones={MODOS} elegida={modo} texto={(m) => NOMBRE_MODO[m]} onElegir={setModo} />
      <GrupoDeBotones
        titulo="Number of exercises"
        opciones={CANTIDADES}
        elegida={cantidad}
        texto={String}
        onElegir={setCantidad}
      />
      <button className="boton boton-verde" type="submit" disabled={creando}>
        {creando ? "Creating…" : "Create and get code"}
      </button>
    </form>
  );
}

interface PropsGrupo<T> {
  titulo: string;
  opciones: T[];
  elegida: T;
  texto: (opcion: T) => string;
  onElegir: (opcion: T) => void;
}

/** Fila de botones donde se elige una sola opcion. */
function GrupoDeBotones<T extends string | number>({ titulo, opciones, elegida, texto, onElegir }: PropsGrupo<T>) {
  return (
    <fieldset className="grupo-botones">
      <legend>{titulo}</legend>
      {opciones.map((opcion) => (
        <button
          type="button"
          key={opcion}
          className={opcion === elegida ? "pestana activa" : "pestana"}
          onClick={() => onElegir(opcion)}
        >
          {texto(opcion)}
        </button>
      ))}
    </fieldset>
  );
}
