import { Link, Route, Routes } from "react-router-dom";
import ExigirPerfil from "./components/ExigirPerfil.jsx";
import CompletarPerfil from "./pages/CompletarPerfil.jsx";
import Inicio from "./pages/Inicio.jsx";
import Login from "./pages/Login.jsx";
import Registro from "./pages/Registro.jsx";
import PaginaPrincipal from "./pages/PaginaPrincipal.jsx";
import Catalogo from "./pages/Catalogo.jsx";
import ExigirSesion from "./components/ExigirSesion.jsx";
import Perfil from "./pages/Perfil.jsx";
import Favoritos from "./pages/Favoritos.jsx";
import Carrito from "./pages/Carrito.jsx";
import ExigirAdmin from "./components/ExigirAdmin.jsx";
import PanelAdministracion from "./pages/PanelAdministracion.jsx";
import Promociones from "./pages/Promociones.jsx";
import CrearPromocion from "./pages/CrearPromocion.jsx";
import CrearCombo from "./pages/CrearCombo.jsx";
import CrearCupon from "./pages/CrearCupon.jsx";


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
      <Route path="/principal" element={<PaginaPrincipal />} />
      <Route path="/productos" element={<Catalogo />} />
      <Route
        path="/perfil"
        element={
          <ExigirSesion>
            <Perfil />
          </ExigirSesion>
        }

      />
      <Route
        path="/favoritos"
        element={
          <ExigirSesion>
            <Favoritos />
          </ExigirSesion>
        }

      />
      <Route
        path="/carrito"
        element={
          <ExigirSesion>
            <Carrito />
          </ExigirSesion>
        }

      />
      <Route
        path="/admin"
        element={
        <ExigirAdmin>
          <PanelAdministracion />
        </ExigirAdmin>
        }

      />
      <Route
        path="/admin/promociones"
        element={
        <ExigirAdmin>
          <Promociones />
        </ExigirAdmin>
        }

      />
      <Route
        path="/admin/promociones/crear"
        element={
        <ExigirAdmin>
          <CrearPromocion />
        </ExigirAdmin>
      }

      />
      <Route
        path="/admin/promociones/combos"
        element={
        <ExigirAdmin>
          <CrearCombo />
        </ExigirAdmin>
      }

      />
      <Route
        path="/admin/promociones/cupones"
        element={
          <ExigirAdmin>
            <CrearCupon />
          </ExigirAdmin>
        }

      />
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
