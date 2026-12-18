import { Navigate } from "react-router-dom";
import { useSesion } from "../useSesion.js";

export default function ExigirSesion({ children }) {
  const { usuario, cargando } = useSesion();

  if (cargando) return null;

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  return children;
}