import { Link, Route, Routes } from "react-router-dom";
import { Diseno, RutaProtegida } from "./componentes/Diseno";
import Categoria from "./paginas/Categoria";
import Competencia from "./paginas/Competencia";
import Competencias from "./paginas/Competencias";
import Entrar from "./paginas/Entrar";
import Inicio from "./paginas/Inicio";
import Practica from "./paginas/Practica";
import Canciones from "./paginas/Canciones";
import ConstruirPreguntas from "./paginas/ConstruirPreguntas";

// Mapa de pantallas de la app (cada ruta = una pantalla)
export default function App() {
  return (
    <Routes>
      <Route element={<Diseno />}>
        <Route path="/entrar" element={<Entrar />} />

        {/* Todo lo demas requiere haber iniciado sesion */}
        <Route element={<RutaProtegida />}>
          <Route path="/" element={<Inicio />} />
          <Route path="/songs" element={<Canciones />} />
          <Route path="/questions" element={<ConstruirPreguntas />} />
          <Route path="/practicar/:categoria" element={<Categoria />} />
          <Route path="/practicar/:categoria/:nivel/:modalidad" element={<Practica />} />
          <Route path="/competencias" element={<Competencias />} />
          <Route path="/competencias/:codigo" element={<Competencia />} />
        </Route>

        <Route
          path="*"
          element={
            <p className="cargando">
              This page doesn't exist. <Link to="/">Back to home</Link>
            </p>
          }
        />
      </Route>
    </Routes>
  );
}
