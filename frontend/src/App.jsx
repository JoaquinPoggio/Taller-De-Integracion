import { Link, Route, Routes } from "react-router-dom";
import ExigirPerfil from "./components/ExigirPerfil.jsx";
import CompletarPerfil from "./pages/CompletarPerfil.jsx";
import Inicio from "./pages/Inicio.jsx";
import Login from "./pages/Login.jsx";
import Registro from "./pages/Registro.jsx";

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ExigirPerfil>
            <Inicio />
          </ExigirPerfil>
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/completar-perfil" element={<CompletarPerfil />} />
      <Route
        path="*"
        element={
          <main className="contenedor">
            <h1>Página no encontrada</h1>
            <Link to="/">Volver al inicio</Link>
          </main>
        }
      />
    </Routes>
  );
}
