
import { Navigate } from "react-router-dom";
import { useSesion } from "../useSesion.js";

export default function ExigirAdmin({ children }) {
  const { usuario, cargando } = useSesion();

  if (cargando) return null;

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (usuario.rol !== "ADMINISTRADOR") {
    return <Navigate to="/perfil" replace />;
  }

  return children;
}
