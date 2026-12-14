import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/cliente";
import type { EntradaRespuesta, Ejercicio as DatosEjercicio, Leccion, ResultadoRespuesta } from "../api/tipos";
import { Cargando } from "../componentes/Diseno";
import Ejercicio from "../componentes/ejercicio/Ejercicio";
import Mensaje from "../componentes/Mensaje";
import { useConsulta } from "../hooks/useConsulta";
import { useNavegacion } from "../hooks/useNavegacion";
import { INFO_MODALIDAD } from "../utilidades/formato";

/** Pista y "Mostrar respuesta" de un ejercicio (solo existen en practica). */
function ayudasPara(ejercicio: DatosEjercicio) {
  const datos = { itemId: ejercicio.itemId, modalidad: ejercicio.modalidad };
  return {
    pista: async () =>
      (await api.get<{ pista: string }>(`/practica/pista?itemId=${datos.itemId}&modalidad=${datos.modalidad}`)).pista,
  };
}

// Leccion de practica: ejercicios de una categoria + nivel + modalidad.
export default function Practica() {
  const { categoria, nivel, modalidad } = useParams();
  const { datos: leccion, error } = useConsulta<Leccion>(`/practica/${categoria}/${nivel}/${modalidad}`);
  const [nuevosDominados, setNuevosDominados] = useState<Set<number>>(new Set());
  const navegacion = useNavegacion(leccion?.ejercicios.length ?? 0);

  if (error) return <Mensaje tipo="mal" texto={error} />;
  if (!leccion) return <Cargando />;

  // Dominados = los que ya venian del servidor + los que acerto en esta sesion
  const dominados = new Set([...leccion.dominados, ...nuevosDominados]);
  const ejercicio = leccion.ejercicios[navegacion.indice]!;
  const total = leccion.ejercicios.length;
  const info = INFO_MODALIDAD[leccion.modalidad.codigo];

  async function responder(entrada: EntradaRespuesta) {
    const resultado = await api.post<ResultadoRespuesta>("/practica/responder", {
      itemId: ejercicio.itemId,
      modalidad: ejercicio.modalidad,
      ...entrada,
    });
    if (resultado.resultado !== "incorrecto") {
      setNuevosDominados((anterior) => new Set(anterior).add(ejercicio.itemId));
    }
    return resultado;
  }

  return (
    <section className="tarjeta">
      <Link to={`/practicar/${categoria}`} className="volver">
        ← {leccion.categoria.nombre}
      </Link>
      <div className="selector-dificultad" aria-label="Choose difficulty">
        {[{ codigo: "basico", label: "Basic" }, { codigo: "medio", label: "Intermediate" }, { codigo: "avanzado", label: "Advanced" }].map((opcion) => (
          <Link key={opcion.codigo} className={`boton boton-chico ${nivel === opcion.codigo ? "boton-azul" : "boton-borde"}`} to={`/practicar/${categoria}/${opcion.codigo}/${modalidad}`}>
            {opcion.label}
          </Link>
        ))}
      </div>
      <div className="encabezado-leccion">
        <h1 className="titulo-chico">
          {info.icono} {info.nombre} · {leccion.nivel.nombre}
        </h1>
        <span className="contador">
          {dominados.size}/{total}
        </span>
      </div>
      <div className="barra">
        <div className="barra-relleno" style={{ width: `${(dominados.size / total) * 100}%` }} />
      </div>

      {dominados.size === total && (
        <Mensaje tipo="bien" texto="🎉 Level complete! Try another mode or the next level." />
      )}

      <Ejercicio
        key={`${ejercicio.itemId}-${ejercicio.modalidad}`}
        ejercicio={ejercicio}
        responder={responder}
        ayudas={ayudasPara(ejercicio)}
        onSiguiente={navegacion.siguiente}
      />

      <p className="ayuda progreso-secuencial">Exercise {Math.min(navegacion.indice + 1, total)} of {total} · Complete each exercise to unlock the next one.</p>
    </section>
  );
}
